// 竞赛信息爬虫 Edge Function
// 用于爬取竞赛官网的缺失信息

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

interface CrawlRequest {
  competitionId: string;
  url: string;
  type: 'official' | 'notice' | 'awards' | 'all';
}

interface CrawlResult {
  success: boolean;
  data?: {
    officialWebsite?: string;
    officialNotice?: string;
    pastAwardsNotice?: string;
    description?: string;
    background?: string;
    registrationStart?: string;
    registrationEnd?: string;
    competitionStart?: string;
    competitionEnd?: string;
    awardLevels?: string[];
    awardDistribution?: string;
    organizer?: string;
    coOrganizers?: string[];
  };
  error?: string;
}

/**
 * 标准化日期格式为 YYYY-MM-DD
 */
function normalizeDate(dateStr: string): string | null {
  if (!dateStr) return null;

  // 清理字符串
  const cleaned = dateStr.trim();

  // 匹配 "2026年3月15日" 格式
  const chineseMatch = cleaned.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
  if (chineseMatch) {
    const [, year, month, day] = chineseMatch;
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }

  // 匹配 "2026-03-15" 格式
  const isoMatch = cleaned.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }

  // 匹配 "2026.03.15" 格式
  const dotMatch = cleaned.match(/(\d{4})\.(\d{1,2})\.(\d{1,2})/);
  if (dotMatch) {
    const [, year, month, day] = dotMatch;
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }

  // 匹配 "2026/3/15" 格式
  const slashMatch = cleaned.match(/(\d{4})\/(\d{1,2})\/(\d{1,2})/);
  if (slashMatch) {
    const [, year, month, day] = slashMatch;
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }

  return null;
}

/**
 * 从 HTML 中提取纯文本
 */
function extractTextFromHtml(html: string): string {
  // 移除 script 和 style 标签及其内容
  let text = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
  text = text.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');

  // 移除所有 HTML 标签
  text = text.replace(/<[^>]+>/g, ' ');

  // 解码 HTML 实体
  text = text.replace(/&nbsp;/g, ' ');
  text = text.replace(/&amp;/g, '&');
  text = text.replace(/&lt;/g, '<');
  text = text.replace(/&gt;/g, '>');
  text = text.replace(/&quot;/g, '"');

  // 合并多个空格和换行
  text = text.replace(/\s+/g, ' ');

  return text.trim();
}

/**
 * 从文本中提取日期信息
 */
function extractDates(text: string): {
  registrationStart?: string;
  registrationEnd?: string;
  competitionStart?: string;
  competitionEnd?: string;
} {
  const result: {
    registrationStart?: string;
    registrationEnd?: string;
    competitionStart?: string;
    competitionEnd?: string;
  } = {};

  // 匹配 "报名开始/启动" 后面的日期
  const regStartMatch = text.match(/报名(?:开始|启动)[：:]\s*(\d{4}[年\-/\.]\d{1,2}[月\-/\.]\d{1,2}[日]?)/i);
  if (regStartMatch) {
    const date = normalizeDate(regStartMatch[1]);
    if (date) result.registrationStart = date;
  }

  // 匹配 "报名截止/结束" 后面的日期
  const regEndMatch = text.match(/报名(?:截止|结束)[：:]\s*(\d{4}[年\-/\.]\d{1,2}[月\-/\.]\d{1,2}[日]?)/i);
  if (regEndMatch) {
    const date = normalizeDate(regEndMatch[1]);
    if (date) result.registrationEnd = date;
  }

  // 匹配 "比赛开始/开赛" 后面的日期
  const compStartMatch = text.match(/比赛(?:开始|开赛)[：:]\s*(\d{4}[年\-/\.]\d{1,2}[月\-/\.]\d{1,2}[日]?)/i);
  if (compStartMatch) {
    const date = normalizeDate(compStartMatch[1]);
    if (date) result.competitionStart = date;
  }

  // 匹配 "比赛结束/闭幕" 后面的日期
  const compEndMatch = text.match(/比赛(?:结束|闭幕)[：:]\s*(\d{4}[年\-/\.]\d{1,2}[月\-/\.]\d{1,2}[日]?)/i);
  if (compEndMatch) {
    const date = normalizeDate(compEndMatch[1]);
    if (date) result.competitionEnd = date;
  }

  // 匹配 "报名时间：2026-03-01 至 2026-03-15" 这种区间格式
  const regRangeMatch = text.match(/报名时间[：:]\s*(\d{4}[年\-/\.]\d{1,2}[月\-/\.]\d{1,2}[日]?)\s*[至~-]\s*(\d{4}[年\-/\.]\d{1,2}[月\-/\.]\d{1,2}[日]?)/i);
  if (regRangeMatch) {
    const startDate = normalizeDate(regRangeMatch[1]);
    const endDate = normalizeDate(regRangeMatch[2]);
    if (startDate) result.registrationStart = startDate;
    if (endDate) result.registrationEnd = endDate;
  }

  // 匹配 "比赛时间：2026-03-01 至 2026-03-15" 这种区间格式
  const compRangeMatch = text.match(/比赛时间[：:]\s*(\d{4}[年\-/\.]\d{1,2}[月\-/\.]\d{1,2}[日]?)\s*[至~-]\s*(\d{4}[年\-/\.]\d{1,2}[月\-/\.]\d{1,2}[日]?)/i);
  if (compRangeMatch) {
    const startDate = normalizeDate(compRangeMatch[1]);
    const endDate = normalizeDate(compRangeMatch[2]);
    if (startDate) result.competitionStart = startDate;
    if (endDate) result.competitionEnd = endDate;
  }

  return result;
}

/**
 * 从 HTML 中提取 meta description
 */
function extractMetaDescription(html: string): string | null {
  const match = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["'][^>]*>/i);
  if (match) return match[1].trim();

  const match2 = html.match(/<meta[^>]*content=["']([^"']*)["'][^>]*name=["']description["'][^>]*>/i);
  if (match2) return match2[1].trim();

  return null;
}

/**
 * 从文本中提取主办单位
 */
function extractOrganizer(text: string): string | null {
  const match = text.match(/主办单位[：:]\s*([^\n。，]+)/i);
  if (match) return match[1].trim();
  return null;
}

/**
 * 真实爬虫逻辑
 */
async function crawlWebsite(url: string, type: string): Promise<CrawlResult> {
  try {
    // 设置 User-Agent 和超时
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      return {
        success: false,
        error: `HTTP ${response.status}: ${response.statusText}`
      };
    }

    const html = await response.text();

    // 提取纯文本
    const text = extractTextFromHtml(html);

    // 提取 meta description
    const metaDescription = extractMetaDescription(html);

    // 提取描述（优先使用 meta description，否则取正文前200字）
    let description = metaDescription || '';
    if (!description && text.length > 0) {
      description = text.slice(0, 200).trim();
    }

    // 提取日期信息
    const dates = extractDates(text);

    // 提取主办单位
    const organizer = extractOrganizer(text);

    // 构建结果
    const result: CrawlResult['data'] = {
      officialWebsite: url,
      description: description || undefined,
      background: text.slice(0, 500).trim() || undefined,
      ...dates,
    };

    if (organizer) {
      result.organizer = organizer;
    }

    return {
      success: true,
      data: result
    };

  } catch (error: any) {
    if (error.name === 'AbortError') {
      return {
        success: false,
        error: '请求超时（15秒）'
      };
    }
    return {
      success: false,
      error: error instanceof Error ? error.message : '爬取失败'
    };
  }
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
    const { competitionId, url, type } = body;

    if (!competitionId || !url) {
      return new Response(
        JSON.stringify({ success: false, error: '缺少必要参数' }),
        { status: 400, headers: corsHeaders }
      );
    }

    // 执行爬取
    const result = await crawlWebsite(url, type);

    if (!result.success) {
      return new Response(
        JSON.stringify(result),
        { status: 500, headers: corsHeaders }
      );
    }

    // 更新数据库
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    // 构建更新数据
    const updateData: Record<string, any> = {
      updated_at: new Date().toISOString(),
      data_source: '官网公开信息（自动爬取）'
    };

    if (result.data?.officialWebsite) updateData.official_url = result.data.officialWebsite;
    if (result.data?.description) updateData.description = result.data.description;
    if (result.data?.background) updateData.background = result.data.background;
    if (result.data?.registrationStart) updateData.registration_start = result.data.registrationStart;
    if (result.data?.registrationEnd) updateData.registration_end = result.data.registrationEnd;
    if (result.data?.competitionStart) updateData.competition_start = result.data.competitionStart;
    if (result.data?.competitionEnd) updateData.competition_end = result.data.competitionEnd;
    if (result.data?.organizer) updateData.organizer = result.data.organizer;

    // 计算完整度评分：official_url、description、registration_start、registration_end、competition_start 五个字段
    const requiredFields = ['official_url', 'description', 'registration_start', 'registration_end', 'competition_start'];
    const { data: existingData } = await supabaseAdmin
      .from('competitions')
      .select(requiredFields.join(','))
      .eq('id', competitionId)
      .single();

    let filledCount = 0;
    for (const field of requiredFields) {
      const hasUpdate = updateData[field] !== undefined && updateData[field] !== null && updateData[field] !== '';
      const hasExisting = existingData && (existingData as any)[field] !== undefined && (existingData as any)[field] !== null && (existingData as any)[field] !== '';
      if (hasUpdate || hasExisting) {
        filledCount++;
      }
    }
    const completenessScore = Math.round((filledCount / requiredFields.length) * 100);
    updateData.completeness_score = completenessScore;

    // 更新竞赛数据
    const { error: updateError } = await supabaseAdmin
      .from('competitions')
      .update(updateData)
      .eq('id', competitionId);

    if (updateError) {
      return new Response(
        JSON.stringify({ success: false, error: updateError.message }),
        { status: 500, headers: corsHeaders }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        data: result.data,
        completenessScore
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
