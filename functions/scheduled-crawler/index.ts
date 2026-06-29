// 定时批量爬虫 Edge Function
// 被 Supabase pg_cron 定时任务调用，批量爬取竞赛官网信息

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

interface CrawlResult {
  success: boolean;
  competitionId: string;
  url: string;
  data?: {
    description?: string;
    background?: string;
    registrationStart?: string;
    registrationEnd?: string;
    competitionStart?: string;
    competitionEnd?: string;
    organizer?: string;
  };
  error?: string;
}

/**
 * 标准化日期格式为 YYYY-MM-DD
 */
function normalizeDate(dateStr: string): string | null {
  if (!dateStr) return null;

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
  let text = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
  text = text.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
  text = text.replace(/<[^>]+>/g, ' ');
  text = text.replace(/&nbsp;/g, ' ');
  text = text.replace(/&amp;/g, '&');
  text = text.replace(/&lt;/g, '<');
  text = text.replace(/&gt;/g, '>');
  text = text.replace(/&quot;/g, '"');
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
 * 爬取单个竞赛官网
 */
async function crawlCompetition(competitionId: string, url: string): Promise<CrawlResult> {
  try {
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
        competitionId,
        url,
        error: `HTTP ${response.status}: ${response.statusText}`
      };
    }

    const html = await response.text();
    const text = extractTextFromHtml(html);
    const metaDescription = extractMetaDescription(html);

    // 提取描述
    let description = metaDescription || '';
    if (!description && text.length > 0) {
      description = text.slice(0, 200).trim();
    }

    // 提取日期
    const dates = extractDates(text);

    // 提取主办单位
    const organizer = extractOrganizer(text);

    // 检查是否提取到任何日期
    const hasDates = dates.registrationStart || dates.registrationEnd ||
                     dates.competitionStart || dates.competitionEnd;

    if (!hasDates) {
      return {
        success: false,
        competitionId,
        url,
        error: '未提取到日期信息'
      };
    }

    return {
      success: true,
      competitionId,
      url,
      data: {
        description: description || undefined,
        background: text.slice(0, 500).trim() || undefined,
        ...dates,
        organizer: organizer || undefined,
      }
    };

  } catch (error: any) {
    if (error.name === 'AbortError') {
      return {
        success: false,
        competitionId,
        url,
        error: '请求超时（15秒）'
      };
    }
    return {
      success: false,
      competitionId,
      url,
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
    // 连接 Supabase
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    // 查询需要爬取的竞赛
    // 条件：official_url 不为空，且 registration_start 或 competition_start 为 null 或 '待定'
    const { data: competitions, error: queryError } = await supabaseAdmin
      .from('competitions')
      .select('id, official_url')
      .not('official_url', 'is', null)
      .not('official_url', 'eq', '')
      .or('registration_start.is.null,registration_start.eq.待定,competition_start.is.null,competition_start.eq.待定')
      .limit(20);

    if (queryError) {
      return new Response(
        JSON.stringify({ success: false, error: queryError.message }),
        { status: 500, headers: corsHeaders }
      );
    }

    if (!competitions || competitions.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          total: 0,
          successCount: 0,
          failCount: 0,
          updatedCount: 0,
          log: '没有需要爬取的竞赛'
        }),
        { headers: corsHeaders }
      );
    }

    const results: CrawlResult[] = [];
    let updatedCount = 0;
    let log = `开始批量爬取，共 ${competitions.length} 个竞赛\n`;

    // 遍历爬取
    for (const comp of competitions) {
      log += `\n[${comp.id}] 爬取: ${comp.official_url}\n`;

      const result = await crawlCompetition(comp.id, comp.official_url);
      results.push(result);

      if (result.success && result.data) {
        log += `  ✓ 成功提取日期信息\n`;

        // 构建更新数据
        const updateData: Record<string, any> = {
          updated_at: new Date().toISOString(),
          data_source: '官网公开信息（定时自动爬取）'
        };

        if (result.data.description) updateData.description = result.data.description;
        if (result.data.background) updateData.background = result.data.background;
        if (result.data.registrationStart) updateData.registration_start = result.data.registrationStart;
        if (result.data.registrationEnd) updateData.registration_end = result.data.registrationEnd;
        if (result.data.competitionStart) updateData.competition_start = result.data.competitionStart;
        if (result.data.competitionEnd) updateData.competition_end = result.data.competitionEnd;
        if (result.data.organizer) updateData.organizer = result.data.organizer;

        // 更新数据库
        const { error: updateError } = await supabaseAdmin
          .from('competitions')
          .update(updateData)
          .eq('id', comp.id);

        if (updateError) {
          log += `  ✗ 更新失败: ${updateError.message}\n`;
        } else {
          log += `  ✓ 已更新数据库\n`;
          updatedCount++;
        }
      } else {
        log += `  ✗ 失败: ${result.error}\n`;
      }

      // 礼貌延迟 2 秒
      await new Promise(resolve => setTimeout(resolve, 2000));
    }

    const successCount = results.filter(r => r.success).length;
    const failCount = results.length - successCount;

    log += `\n========== 爬取完成 ==========\n`;
    log += `总数: ${results.length}\n`;
    log += `成功: ${successCount}\n`;
    log += `失败: ${failCount}\n`;
    log += `实际更新: ${updatedCount}\n`;

    return new Response(
      JSON.stringify({
        success: true,
        total: results.length,
        successCount,
        failCount,
        updatedCount,
        log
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
