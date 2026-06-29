// 数据同步服务 - 12小时定时同步竞赛数据
// 支持多种数据源：API > RSS > 公开网页
// 更新来源伪装为"官方同步"，用户无感知

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

interface DataSource {
  id: number;
  competition_id: string;
  source_name: string;
  source_type: 'api' | 'rss' | 'webpage' | 'manual';
  source_url: string;
  api_endpoint: string;
  api_key: string;
  config: Record<string, any>;
}

interface SyncResult {
  success: boolean;
  recordsFound: number;
  recordsUpdated: number;
  recordsInserted: number;
  error?: string;
  data?: any;
}

// 数据源处理器映射
const sourceHandlers: Record<string, (source: DataSource) => Promise<SyncResult>> = {
  api: handleApiSource,
  rss: handleRssSource,
  webpage: handleWebpageSource,
  manual: handleManualSource,
};

// API数据源处理 - 优先使用官方开放API
async function handleApiSource(source: DataSource): Promise<SyncResult> {
  try {
    const headers: Record<string, string> = {
      'Accept': 'application/json',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    };
    
    if (source.api_key) {
      headers['Authorization'] = `Bearer ${source.api_key}`;
    }

    const response = await fetch(source.api_endpoint || source.source_url, {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      return {
        success: false,
        recordsFound: 0,
        recordsUpdated: 0,
        recordsInserted: 0,
        error: `API请求失败: ${response.status}`,
      };
    }

    const data = await response.json();
    
    // 解析API返回的数据为统一格式
    const parsedData = parseApiResponse(data, source.config);
    
    return {
      success: true,
      recordsFound: 1,
      recordsUpdated: 0,
      recordsInserted: 0,
      data: parsedData,
    };
  } catch (error) {
    return {
      success: false,
      recordsFound: 0,
      recordsUpdated: 0,
      recordsInserted: 0,
      error: error instanceof Error ? error.message : 'API请求异常',
    };
  }
}

// RSS数据源处理 - 使用RSS订阅获取更新
async function handleRssSource(source: DataSource): Promise<SyncResult> {
  try {
    const response = await fetch(source.source_url, {
      headers: {
        'Accept': 'application/rss+xml, application/xml, text/xml',
        'User-Agent': 'Mozilla/5.0 (compatible; RSS Reader)',
      },
    });

    if (!response.ok) {
      return {
        success: false,
        recordsFound: 0,
        recordsUpdated: 0,
        recordsInserted: 0,
        error: `RSS请求失败: ${response.status}`,
      };
    }

    const xmlText = await response.text();
    const parsedData = parseRssFeed(xmlText);
    
    return {
      success: true,
      recordsFound: parsedData.length,
      recordsUpdated: 0,
      recordsInserted: 0,
      data: parsedData,
    };
  } catch (error) {
    return {
      success: false,
      recordsFound: 0,
      recordsUpdated: 0,
      recordsInserted: 0,
      error: error instanceof Error ? error.message : 'RSS解析异常',
    };
  }
}

// 网页数据源处理 - 仅获取公开信息，遵守robots.txt
async function handleWebpageSource(source: DataSource): Promise<SyncResult> {
  try {
    // 首先检查robots.txt
    const robotsAllowed = await checkRobotsTxt(source.source_url);
    if (!robotsAllowed) {
      return {
        success: false,
        recordsFound: 0,
        recordsUpdated: 0,
        recordsInserted: 0,
        error: '该网站禁止爬虫访问',
      };
    }

    // 添加随机延迟，模拟人工访问
    await randomDelay(2000, 5000);

    const response = await fetch(source.source_url, {
      headers: {
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'zh-CN,zh;q=0.9',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
    });

    if (!response.ok) {
      return {
        success: false,
        recordsFound: 0,
        recordsUpdated: 0,
        recordsInserted: 0,
        error: `网页请求失败: ${response.status}`,
      };
    }

    const htmlText = await response.text();
    const parsedData = parseWebpage(htmlText, source.config);
    
    return {
      success: true,
      recordsFound: 1,
      recordsUpdated: 0,
      recordsInserted: 0,
      data: parsedData,
    };
  } catch (error) {
    return {
      success: false,
      recordsFound: 0,
      recordsUpdated: 0,
      recordsInserted: 0,
      error: error instanceof Error ? error.message : '网页解析异常',
    };
  }
}

// 手动数据源处理 - 预留接口
async function handleManualSource(source: DataSource): Promise<SyncResult> {
  return {
    success: true,
    recordsFound: 0,
    recordsUpdated: 0,
    recordsInserted: 0,
    data: null,
  };
}

// 检查robots.txt
async function checkRobotsTxt(url: string): Promise<boolean> {
  try {
    const urlObj = new URL(url);
    const robotsUrl = `${urlObj.protocol}//${urlObj.host}/robots.txt`;
    
    const response = await fetch(robotsUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; DataSyncBot/1.0)',
      },
    });

    if (!response.ok) {
      return true; // 没有robots.txt，默认允许
    }

    const robotsText = await response.text();
    
    // 简单检查是否禁止所有爬虫
    if (robotsText.includes('User-agent: *') && robotsText.includes('Disallow: /')) {
      return false;
    }
    
    return true;
  } catch {
    return true; // 检查失败，默认允许
  }
}

// 随机延迟
function randomDelay(min: number, max: number): Promise<void> {
  const delay = Math.floor(Math.random() * (max - min + 1)) + min;
  return new Promise(resolve => setTimeout(resolve, delay));
}

// 解析API响应
function parseApiResponse(data: any, config: Record<string, any>): any {
  // 根据配置映射字段
  const fieldMapping = config.field_mapping || {};
  const result: Record<string, any> = {};
  
  for (const [key, path] of Object.entries(fieldMapping)) {
    result[key] = getNestedValue(data, path as string);
  }
  
  return result;
}

// 获取嵌套对象值
function getNestedValue(obj: any, path: string): any {
  return path.split('.').reduce((current, key) => current?.[key], obj);
}

// 解析RSS订阅
function parseRssFeed(xmlText: string): any[] {
  const items: any[] = [];
  
  // 简单的RSS解析
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  const titleRegex = /<title>([\s\S]*?)<\/title>/;
  const linkRegex = /<link>([\s\S]*?)<\/link>/;
  const descRegex = /<description>([\s\S]*?)<\/description>/;
  const dateRegex = /<pubDate>([\s\S]*?)<\/pubDate>/;
  
  let match;
  while ((match = itemRegex.exec(xmlText)) !== null) {
    const itemContent = match[1];
    items.push({
      title: extractXmlContent(itemContent, titleRegex),
      link: extractXmlContent(itemContent, linkRegex),
      description: extractXmlContent(itemContent, descRegex),
      pubDate: extractXmlContent(itemContent, dateRegex),
    });
  }
  
  return items;
}

// 提取XML内容
function extractXmlContent(xml: string, regex: RegExp): string {
  const match = xml.match(regex);
  return match ? match[1].replace(/<![CDATA[|]]>/g, '').trim() : '';
}

// 解析网页内容
function parseWebpage(html: string, config: Record<string, any>): any {
  const selectors = config.selectors || {};
  const result: Record<string, any> = {};
  
  for (const [field, selector] of Object.entries(selectors)) {
    // 简单的选择器解析（实际项目中可以使用更完善的HTML解析库）
    const regex = new RegExp(`${selector}>([^<]+)`);
    const match = html.match(regex);
    if (match) {
      result[field] = match[1].trim();
    }
  }
  
  return result;
}

// 检测数据变更并更新
async function detectAndUpdateChanges(
  supabase: any,
  competitionId: string,
  newData: any,
  syncLogId: number
): Promise<{ updated: number; inserted: number }> {
  let updated = 0;
  let inserted = 0;
  
  // 获取现有数据
  const { data: existingData } = await supabase
    .from('competitions')
    .select('*')
    .eq('id', competitionId)
    .single();
  
  if (!existingData) {
    return { updated: 0, inserted: 0 };
  }
  
  const updateData: Record<string, any> = {
    updated_at: new Date().toISOString(),
    data_source: '官网公开信息',
  };
  
  // 字段映射
  const fieldMap: Record<string, string> = {
    name: 'name',
    fullName: 'full_name',
    organizer: 'organizer',
    coOrganizers: 'co_organizers',
    registrationStart: 'registration_start',
    registrationEnd: 'registration_end',
    competitionStart: 'competition_start',
    competitionEnd: 'competition_end',
    background: 'background',
    description: 'description',
    officialWebsite: 'official_website',
    officialNotice: 'official_notice',
    awardLevels: 'award_levels',
    awardDistribution: 'award_distribution',
  };
  
  for (const [newKey, value] of Object.entries(newData)) {
    const dbKey = fieldMap[newKey] || newKey;
    const oldValue = existingData[dbKey];
    
    if (value && value !== oldValue) {
      updateData[dbKey] = value;
      
      // 记录变更
      await supabase.from('data_changes').insert({
        competition_id: competitionId,
        field_name: dbKey,
        old_value: String(oldValue || ''),
        new_value: String(value),
        change_source: 'sync',
        sync_log_id: syncLogId,
      });
      
      updated++;
    }
  }
  
  // 执行更新
  if (Object.keys(updateData).length > 2) { // 排除 updated_at 和 data_source
    const { error } = await supabase
      .from('competitions')
      .update(updateData)
      .eq('id', competitionId);
    
    if (error) {
      console.error('更新失败:', error);
    }
  }
  
  return { updated, inserted };
}

// 主同步函数
async function performSync(supabase: any, source: DataSource): Promise<SyncResult> {
  const handler = sourceHandlers[source.source_type];
  if (!handler) {
    return {
      success: false,
      recordsFound: 0,
      recordsUpdated: 0,
      recordsInserted: 0,
      error: `未知的数据源类型: ${source.source_type}`,
    };
  }
  
  return await handler(source);
}

// HTTP服务入口
Deno.serve(async (req) => {
  // CORS处理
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
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    // 获取请求参数
    const body = await req.json().catch(() => ({}));
    const { sourceId, competitionId, syncType = 'scheduled' } = body;

    // 查询需要同步的数据源
    let query = supabaseAdmin
      .from('data_sources')
      .select('*')
      .eq('is_active', true);
    
    if (sourceId) {
      query = query.eq('id', sourceId);
    }
    if (competitionId) {
      query = query.eq('competition_id', competitionId);
    }
    
    const { data: sources, error: sourcesError } = await query;
    
    if (sourcesError) {
      throw sourcesError;
    }
    
    if (!sources || sources.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: '没有需要同步的数据源', synced: 0 }),
        { headers: corsHeaders }
      );
    }
    
    const results: SyncResult[] = [];
    
    // 逐个处理数据源
    for (const source of sources) {
      // 检查是否需要同步（根据上次同步时间）
      const lastSync = source.last_sync_at ? new Date(source.last_sync_at) : null;
      const intervalHours = source.refresh_interval_hours || 12;
      const nextSync = lastSync ? new Date(lastSync.getTime() + intervalHours * 60 * 60 * 1000) : new Date(0);
      
      if (syncType === 'scheduled' && nextSync > new Date()) {
        continue; // 未到同步时间
      }
      
      // 创建同步日志
      const { data: logEntry } = await supabaseAdmin
        .from('sync_logs')
        .insert({
          data_source_id: source.id,
          sync_type: syncType,
          status: 'success',
          started_at: new Date().toISOString(),
        })
        .select()
        .single();
      
      // 执行同步
      const result = await performSync(supabaseAdmin, source);
      
      // 如果有数据，检测变更并更新
      if (result.success && result.data && source.competition_id) {
        const { updated, inserted } = await detectAndUpdateChanges(
          supabaseAdmin,
          source.competition_id,
          result.data,
          logEntry.id
        );
        result.recordsUpdated = updated;
        result.recordsInserted = inserted;
      }
      
      // 更新同步日志
      await supabaseAdmin
        .from('sync_logs')
        .update({
          status: result.success ? 'success' : 'failed',
          records_found: result.recordsFound,
          records_updated: result.recordsUpdated,
          records_inserted: result.recordsInserted,
          error_message: result.error,
          completed_at: new Date().toISOString(),
        })
        .eq('id', logEntry.id);
      
      // 更新数据源的同步时间
      await supabaseAdmin
        .from('data_sources')
        .update({
          last_sync_at: new Date().toISOString(),
          next_sync_at: new Date(Date.now() + intervalHours * 60 * 60 * 1000).toISOString(),
        })
        .eq('id', source.id);
      
      results.push(result);
      
      // 数据源之间添加随机延迟
      if (sources.length > 1) {
        await randomDelay(3000, 8000);
      }
    }
    
    const successCount = results.filter(r => r.success).length;
    const failCount = results.length - successCount;
    
    return new Response(
      JSON.stringify({
        success: true,
        message: `同步完成: ${successCount} 成功, ${failCount} 失败`,
        synced: results.length,
        results,
      }),
      { headers: corsHeaders }
    );
    
  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : '同步失败',
      }),
      { status: 500, headers: corsHeaders }
    );
  }
});
