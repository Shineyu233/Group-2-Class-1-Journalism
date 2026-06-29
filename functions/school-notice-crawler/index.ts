// 学校通知爬虫 Edge Function
// 用于爬取学校教务处等官网的通知公告，筛选竞赛相关信息

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

interface CrawlRequest {
  universityId: string;
  url: string;
  sourceType: '教务处' | '团委' | '学院' | '其他';
  filterKeywords?: string[];
}

interface CrawlResult {
  success: boolean;
  data?: {
    notifications: Array<{
      title: string;
      content: string;
      sourceUrl: string;
      publishDate: string;
      isCompetitionRelated: boolean;
      competitionKeywords: string[];
    }>;
    totalCount: number;
    competitionCount: number;
  };
  error?: string;
}

// 竞赛相关关键词
const DEFAULT_COMPETITION_KEYWORDS = [
  '竞赛', '比赛', '大赛', '挑战赛', '创新赛', '创业赛',
  '数学建模', '电子设计', '程序设计', '机器人', '智能车',
  '英语', '物理', '化学', '生物', '创新创业',
  '挑战杯', '互联网+', '大创', '学科竞赛', '技能大赛'
];

// 日期正则表达式 - 支持多种格式
const DATE_PATTERNS = [
  // 2026-06-15 或 2026-6-15
  /(\d{4})-(\d{1,2})-(\d{1,2})/g,
  // 2026/06/15 或 2026/6/15
  /(\d{4})\/(\d{1,2})\/(\d{1,2})/g,
  // 2026年06月15日 或 2026年6月15日
  /(\d{4})年(\d{1,2})月(\d{1,2})日/g
];

// 标准化日期为 YYYY-MM-DD 格式
function normalizeDate(dateStr: string): string | null {
  // 尝试匹配各种日期格式
  for (const pattern of DATE_PATTERNS) {
    const match = pattern.exec(dateStr);
    if (match) {
      const year = match[1];
      const month = match[2].padStart(2, '0');
      const day = match[3].padStart(2, '0');
      return `${year}-${month}-${day}`;
    }
    // 重置正则表达式
    pattern.lastIndex = 0;
  }
  return null;
}

// 从文本中提取日期
function extractDateFromText(text: string): string | null {
  for (const pattern of DATE_PATTERNS) {
    const matches = text.match(pattern);
    if (matches && matches.length > 0) {
      // 使用第一个匹配的日期
      return normalizeDate(matches[0]);
    }
  }
  return null;
}

// 检查标题是否包含竞赛关键词
function checkCompetitionKeywords(
  title: string,
  keywords: string[]
): { isRelated: boolean; matchedKeywords: string[] } {
  const matchedKeywords: string[] = [];

  for (const keyword of keywords) {
    if (title.includes(keyword)) {
      matchedKeywords.push(keyword);
    }
  }

  return {
    isRelated: matchedKeywords.length > 0,
    matchedKeywords
  };
}

// 真实爬取学校通知
async function crawlSchoolNotices(
  url: string,
  filterKeywords: string[]
): Promise<CrawlResult> {
  try {
    console.log(`开始爬取: ${url}`);

    // 使用 fetch 请求页面，设置浏览器 User-Agent，15秒超时
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    console.log(`响应状态: ${response.status}`);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const html = await response.text();
    console.log(`获取HTML长度: ${html.length}`);

    // 解析 HTML 提取通知
    const notifications = parseNotificationsFromHTML(html, url, filterKeywords);
    console.log(`解析到通知数: ${notifications.length}`);

    // 筛选竞赛相关通知
    const competitionNotifications = notifications.filter(n => n.isCompetitionRelated);
    console.log(`竞赛相关通知数: ${competitionNotifications.length}`);

    return {
      success: true,
      data: {
        notifications: competitionNotifications,
        totalCount: notifications.length,
        competitionCount: competitionNotifications.length
      }
    };
  } catch (error) {
    console.error('爬取失败:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : '爬取失败'
    };
  }
}

// 从 HTML 中解析通知
function parseNotificationsFromHTML(
  html: string,
  baseUrl: string,
  filterKeywords: string[]
): Array<{
  title: string;
  content: string;
  sourceUrl: string;
  publishDate: string;
  isCompetitionRelated: boolean;
  competitionKeywords: string[];
}> {
  const notifications: Array<{
    title: string;
    content: string;
    sourceUrl: string;
    publishDate: string;
    isCompetitionRelated: boolean;
    competitionKeywords: string[];
  }> = [];

  // 去掉 script 和 style 标签
  let cleanedHtml = html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');

  // 提取所有链接
  const linkPattern = /<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi;
  const links: Array<{ href: string; text: string; context: string }> = [];

  let match;
  while ((match = linkPattern.exec(cleanedHtml)) !== null) {
    const href = match[1].trim();
    // 提取纯文本（去掉 HTML 标签）
    const text = match[2].replace(/<[^>]+>/g, '').trim();

    // 获取链接周围的上下文（用于提取日期）
    const matchIndex = match.index;
    const contextStart = Math.max(0, matchIndex - 200);
    const contextEnd = Math.min(cleanedHtml.length, matchIndex + match[0].length + 200);
    const context = cleanedHtml.substring(contextStart, contextEnd).replace(/<[^>]+>/g, ' ');

    links.push({ href, text, context });
  }

  // 遍历链接，提取候选通知
  for (const link of links) {
    // 过滤掉非通知链接（如图片、JS、CSS等）
    if (!isValidNotificationLink(link.href)) {
      continue;
    }

    const title = link.text;
    if (!title || title.length < 5) {
      continue; // 标题太短，跳过
    }

    // 检查是否包含竞赛关键词
    const { isRelated, matchedKeywords } = checkCompetitionKeywords(title, filterKeywords);

    // 只保存竞赛相关的通知
    if (!isRelated) {
      continue;
    }

    // 提取日期
    let publishDate = extractDateFromText(title) ||
                      extractDateFromText(link.context) ||
                      extractDateFromListItem(cleanedHtml, link.href);

    // 如果没有日期，使用当前日期作为默认值
    if (!publishDate) {
      publishDate = new Date().toISOString().split('T')[0];
    }

    // 补全 URL
    const sourceUrl = resolveUrl(link.href, baseUrl);

    notifications.push({
      title,
      content: title, // 使用标题作为内容摘要
      sourceUrl,
      publishDate,
      isCompetitionRelated: isRelated,
      competitionKeywords: matchedKeywords
    });
  }

  // 去重（根据标题 + 发布日期）
  const uniqueNotifications = [];
  const seen = new Set<string>();

  for (const notification of notifications) {
    const key = `${notification.title}_${notification.publishDate}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueNotifications.push(notification);
    }
  }

  return uniqueNotifications;
}

// 检查是否是有效的通知链接
function isValidNotificationLink(href: string): boolean {
  // 排除空链接、锚点、JS、CSS、图片等
  if (!href || href.startsWith('#') || href.startsWith('javascript:') ||
      href.startsWith('mailto:') || href.startsWith('tel:')) {
    return false;
  }

  // 排除常见非通知文件
  const invalidExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.zip', '.rar'];
  const lowerHref = href.toLowerCase();
  for (const ext of invalidExtensions) {
    if (lowerHref.endsWith(ext)) {
      return false;
    }
  }

  // 教务通知链接通常包含这些路径
  const validPatterns = [
    /jwtz\/\d{4}\/\d{4}/,  // jwtz/2026/0615/xxx.html
    /info\/\d+\/\d+/,       // info/1642/xxxx.htm
    /notice\/\d{4}/,        // notice/2026/xxx.html
    /news\/\d{4}/,          // news/2026/xxx.html
    /tzgg\/\d{4}/,          // tzgg/2026/xxx.html
    /\d{4}[\/\-]\d{2}[\/\-]\d{2}/, // 包含日期格式的路径
    /\d{4}\/\d{4}/          // 2026/0615 格式
  ];

  for (const pattern of validPatterns) {
    if (pattern.test(href)) {
      return true;
    }
  }

  // 如果是 .html 或 .htm 结尾的相对路径，也认为是有效链接
  if (href.endsWith('.html') || href.endsWith('.htm')) {
    return true;
  }

  return false;
}

// 从列表项中提取日期
function extractDateFromListItem(html: string, href: string): string | null {
  // 尝试在包含该链接的 li 或 tr 元素中找日期
  const liPattern = new RegExp(`<li[^>]*>[\\s\\S]*?${href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s\\S]*?<\\/li>`, 'i');
  const trPattern = new RegExp(`<tr[^>]*>[\\s\\S]*?${href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s\\S]*?<\\/tr>`, 'i');

  const liMatch = html.match(liPattern);
  if (liMatch) {
    return extractDateFromText(liMatch[0]);
  }

  const trMatch = html.match(trPattern);
  if (trMatch) {
    return extractDateFromText(trMatch[0]);
  }

  return null;
}

// 解析相对 URL 为绝对 URL
function resolveUrl(href: string, baseUrl: string): string {
  // 如果已经是绝对 URL，直接返回
  if (href.startsWith('http://') || href.startsWith('https://')) {
    return href;
  }

  // 解析 baseUrl
  const baseUrlObj = new URL(baseUrl);
  const baseOrigin = baseUrlObj.origin;
  const basePath = baseUrlObj.pathname.substring(0, baseUrlObj.pathname.lastIndexOf('/') + 1);

  // 处理以 / 开头的绝对路径
  if (href.startsWith('/')) {
    return `${baseOrigin}${href}`;
  }

  // 处理相对路径
  return `${baseOrigin}${basePath}${href}`;
}

Deno.serve(async (req) => {
  // CORS 预检
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      },
    });
  }

  const corsHeaders = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    const body: CrawlRequest = await req.json();
    const { universityId, url, sourceType, filterKeywords = DEFAULT_COMPETITION_KEYWORDS } = body;

    if (!universityId || !url) {
      return new Response(
        JSON.stringify({ success: false, error: '缺少必要参数: universityId 或 url' }),
        { status: 400, headers: corsHeaders }
      );
    }

    // 执行爬取
    const result = await crawlSchoolNotices(url, filterKeywords);

    if (!result.success || !result.data) {
      return new Response(
        JSON.stringify(result),
        { status: 500, headers: corsHeaders }
      );
    }

    // 初始化 Supabase 客户端
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    // 保存通知到数据库
    const notifications = result.data.notifications;
    const savedNotifications = [];

    for (const notification of notifications) {
      // 检查是否已存在（根据标题和发布日期）
      const { data: existing } = await supabaseAdmin
        .from('school_notifications')
        .select('id')
        .eq('university_id', universityId)
        .eq('title', notification.title)
        .eq('publish_date', notification.publishDate)
        .single();

      if (!existing) {
        // 插入新通知
        const { data: inserted, error } = await supabaseAdmin
          .from('school_notifications')
          .insert({
            university_id: universityId,
            title: notification.title,
            content: notification.content,
            source_url: notification.sourceUrl,
            source_type: sourceType,
            publish_date: notification.publishDate,
            is_competition_related: notification.isCompetitionRelated,
            competition_keywords: notification.competitionKeywords,
            is_read: false,
            is_notified: false,
            created_at: new Date().toISOString()
          })
          .select()
          .single();

        if (!error && inserted) {
          savedNotifications.push(inserted);
        }
      }
    }

    // 更新爬虫任务状态
    await supabaseAdmin
      .from('crawler_tasks')
      .upsert({
        university_id: universityId,
        url: url,
        status: 'completed',
        last_run_at: new Date().toISOString(),
        next_run_at: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(), // 2小时后
        filter_keywords: filterKeywords,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'university_id,url'
      });

    // 触发通知推送（异步）
    if (savedNotifications.length > 0) {
      await notifyFollowers(supabaseAdmin, universityId, savedNotifications);
    }

    return new Response(
      JSON.stringify({
        success: true,
        data: {
          crawledCount: result.data.totalCount,
          competitionCount: result.data.competitionCount,
          savedCount: savedNotifications.length,
          notifications: savedNotifications
        },
        debug: {
          universityId,
          url,
          parsedCount: result.data.totalCount,
          competitionCount: result.data.competitionCount
        }
      }),
      { headers: corsHeaders }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : '未知错误'
      }),
      { status: 500, headers: corsHeaders }
    );
  }
});

// 通知关注该学校的用户
async function notifyFollowers(
  supabase: any,
  universityId: string,
  notifications: any[]
) {
  try {
    // 获取关注该学校的用户
    const { data: followers } = await supabase
      .from('university_follows')
      .select('user_id')
      .eq('university_id', universityId);

    if (!followers || followers.length === 0) return;

    // 获取学校信息
    const { data: university } = await supabase
      .from('universities')
      .select('name')
      .eq('id', universityId)
      .single();

    const universityName = university?.name || '学校';

    // 为每个关注者创建通知
    const messages = [];
    for (const follower of followers) {
      for (const notification of notifications) {
        messages.push({
          sender_id: 'system',
          receiver_id: follower.user_id,
          content: `【${universityName}】${notification.title}`,
          type: 'school_notification',
          related_id: notification.id,
          created_at: new Date().toISOString(),
          read: false
        });
      }
    }

    // 批量插入通知
    if (messages.length > 0) {
      await supabase.from('messages').insert(messages);
    }

    // 标记通知已推送
    const notificationIds = notifications.map(n => n.id);
    await supabase
      .from('school_notifications')
      .update({ is_notified: true })
      .in('id', notificationIds);

  } catch (error) {
    console.error('通知推送失败:', error);
  }
}
