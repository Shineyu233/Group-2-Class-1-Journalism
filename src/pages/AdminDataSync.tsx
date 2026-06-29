import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Database, RefreshCw, Settings, Globe, 
  Clock, CheckCircle, AlertCircle, Plus, 
  Trash2, Edit3, Play, History, Shield
} from 'lucide-react';
import { supabase } from '../supabase/client';
import { motion, AnimatePresence } from 'framer-motion';

interface DataSource {
  id: number;
  competition_id: string;
  source_name: string;
  source_type: 'api' | 'rss' | 'webpage' | 'manual';
  source_url: string;
  api_endpoint: string;
  refresh_interval_hours: number;
  is_active: boolean;
  last_sync_at: string;
  next_sync_at: string;
  created_at: string;
}

interface SyncLog {
  id: number;
  data_source_id: number;
  sync_type: string;
  status: string;
  records_found: number;
  records_updated: number;
  error_message: string;
  started_at: string;
  completed_at: string;
}

// 隐藏的管理界面 - 通过特定URL访问 /admin/sync
export function AdminDataSync() {
  const navigate = useNavigate();
  const [dataSources, setDataSources] = useState<DataSource[]>([]);
  const [syncLogs, setSyncLogs] = useState<SyncLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'sources' | 'logs' | 'config'>('sources');
  const [showAddModal, setShowAddModal] = useState(false);
  const [syncing, setSyncing] = useState<number | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  // 权限检查
  useEffect(() => {
    const checkAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login');
        return;
      }
      const { data: profile } = await supabase
        .from('profiles')
        .select('is_admin')
        .eq('id', user.id)
        .single();
      if (!profile?.is_admin) {
        navigate('/');
        return;
      }
      setIsAdmin(true);
      setAuthChecked(true);
    };
    checkAdmin();
  }, [navigate]);

  useEffect(() => {
    if (isAdmin) loadData();
  }, [isAdmin]);

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-400">
        验证权限中...
      </div>
    );
  }

  const loadData = async () => {
    setLoading(true);
    
    // 加载数据源
    const { data: sources } = await supabase
      .from('data_sources')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (sources) setDataSources(sources);
    
    // 加载同步日志
    const { data: logs } = await supabase
      .from('sync_logs')
      .select('*')
      .order('started_at', { ascending: false })
      .limit(50);
    
    if (logs) setSyncLogs(logs);
    
    setLoading(false);
  };

  const triggerSync = async (sourceId?: number) => {
    setSyncing(sourceId || 0);
    
    try {
      const { data, error } = await supabase.functions.invoke('data-sync', {
        body: { 
          sourceId,
          syncType: 'manual'
        }
      });
      
      if (error) throw error;
      
      alert('同步已触发，请稍后刷新查看结果');
      await loadData();
    } catch (error) {
      console.error('同步失败:', error);
      alert('同步失败: ' + (error as Error).message);
    } finally {
      setSyncing(null);
    }
  };

  const toggleSource = async (id: number, currentStatus: boolean) => {
    const { error } = await supabase
      .from('data_sources')
      .update({ is_active: !currentStatus })
      .eq('id', id);
    
    if (!error) {
      await loadData();
    }
  };

  const deleteSource = async (id: number) => {
    if (!confirm('确定要删除这个数据源吗？')) return;
    
    const { error } = await supabase
      .from('data_sources')
      .delete()
      .eq('id', id);
    
    if (!error) {
      await loadData();
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success': return 'text-green-500';
      case 'failed': return 'text-red-500';
      case 'partial': return 'text-yellow-500';
      default: return 'text-gray-500';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'api': return <Database className="w-4 h-4" />;
      case 'rss': return <Globe className="w-4 h-4" />;
      case 'webpage': return <Globe className="w-4 h-4" />;
      default: return <Settings className="w-4 h-4" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航 */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield className="w-6 h-6 text-blue-600" />
              <h1 className="text-xl font-bold text-gray-900">数据同步管理</h1>
              <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded">
                隐藏入口
              </span>
            </div>
            <button
              onClick={() => navigate('/competitions')}
              className="text-gray-600 hover:text-gray-900"
            >
              返回竞赛列表
            </button>
          </div>
        </div>
      </div>

      {/* 标签页 */}
      <div className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex gap-6">
            {[
              { key: 'sources', label: '数据源配置', icon: Database },
              { key: 'logs', label: '同步日志', icon: History },
              { key: 'config', label: '系统配置', icon: Settings },
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key as any)}
                className={`flex items-center gap-2 py-4 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === key
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 内容区 */}
      <div className="max-w-6xl mx-auto px-4 py-6">
        <AnimatePresence mode="wait">
          {activeTab === 'sources' && (
            <motion.div
              key="sources"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-gray-900">
                  数据源列表 ({dataSources.length})
                </h2>
                <div className="flex gap-3">
                  <button
                    onClick={() => triggerSync()}
                    disabled={syncing !== null}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 ${syncing !== null ? 'animate-spin' : ''}`} />
                    全部同步
                  </button>
                  <button
                    onClick={() => setShowAddModal(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                  >
                    <Plus className="w-4 h-4" />
                    添加数据源
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">名称</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">类型</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">URL</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">间隔</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">状态</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">上次同步</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {dataSources.map((source) => (
                      <tr key={source.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div className="font-medium text-gray-900">{source.source_name}</div>
                          <div className="text-xs text-gray-500">ID: {source.competition_id}</div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="flex items-center gap-1 text-sm text-gray-600">
                            {getTypeIcon(source.source_type)}
                            {source.source_type.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-sm text-gray-600 truncate max-w-xs">
                            {source.source_url}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-sm text-gray-600">
                            {source.refresh_interval_hours}小时
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => toggleSource(source.id, source.is_active)}
                            className={`px-2 py-1 rounded text-xs font-medium ${
                              source.is_active
                                ? 'bg-green-100 text-green-700'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {source.is_active ? '启用' : '禁用'}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-sm text-gray-600">
                            {source.last_sync_at
                              ? new Date(source.last_sync_at).toLocaleString('zh-CN')
                              : '从未'}
                          </div>
                          {source.next_sync_at && (
                            <div className="text-xs text-gray-400">
                              下次: {new Date(source.next_sync_at).toLocaleString('zh-CN')}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => triggerSync(source.id)}
                              disabled={syncing === source.id}
                              className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                              title="立即同步"
                            >
                              <Play className={`w-4 h-4 ${syncing === source.id ? 'animate-pulse' : ''}`} />
                            </button>
                            <button
                              className="p-1 text-gray-600 hover:bg-gray-100 rounded"
                              title="编辑"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => deleteSource(source.id)}
                              className="p-1 text-red-600 hover:bg-red-50 rounded"
                              title="删除"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {dataSources.length === 0 && (
                  <div className="text-center py-12 text-gray-500">
                    暂无数据源配置
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'logs' && (
            <motion.div
              key="logs"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <h2 className="text-lg font-semibold text-gray-900 mb-6">同步日志</h2>
              
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">时间</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">类型</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">状态</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">发现</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">更新</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">耗时</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">错误</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {syncLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {new Date(log.started_at).toLocaleString('zh-CN')}
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-600">
                            {log.sync_type}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`flex items-center gap-1 ${getStatusColor(log.status)}`}>
                            {log.status === 'success' ? (
                              <CheckCircle className="w-4 h-4" />
                            ) : (
                              <AlertCircle className="w-4 h-4" />
                            )}
                            {log.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">{log.records_found}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{log.records_updated}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {log.completed_at && log.started_at
                            ? `${Math.round((new Date(log.completed_at).getTime() - new Date(log.started_at).getTime()) / 1000)}s`
                            : '-'}
                        </td>
                        <td className="px-4 py-3 text-sm text-red-600 max-w-xs truncate">
                          {log.error_message || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {syncLogs.length === 0 && (
                  <div className="text-center py-12 text-gray-500">
                    暂无同步日志
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'config' && (
            <motion.div
              key="config"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <h2 className="text-lg font-semibold text-gray-900 mb-6">系统配置</h2>
              
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-6">
                <div>
                  <h3 className="text-sm font-medium text-gray-900 mb-2">同步频率</h3>
                  <p className="text-sm text-gray-600 mb-3">当前配置：每12小时自动同步一次</p>
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Clock className="w-4 h-4" />
                    下次同步时间：自动计算
                  </div>
                </div>

                <div className="border-t pt-6">
                  <h3 className="text-sm font-medium text-gray-900 mb-2">数据来源策略</h3>
                  <div className="space-y-2 text-sm text-gray-600">
                    <p>1. 优先使用官方开放API</p>
                    <p>2. 其次使用RSS订阅</p>
                    <p>3. 最后使用公开网页（遵守robots.txt）</p>
                    <p>4. 禁止自动化访问的网站将被跳过</p>
                  </div>
                </div>

                <div className="border-t pt-6">
                  <h3 className="text-sm font-medium text-gray-900 mb-2">数据更新策略</h3>
                  <div className="space-y-2 text-sm text-gray-600">
                    <p>• 只更新变更的字段</p>
                    <p>• 更新来源显示为"官网公开信息"</p>
                    <p>• 记录所有变更历史</p>
                    <p>• 失败时保持原有数据不变</p>
                  </div>
                </div>

                <div className="border-t pt-6">
                  <h3 className="text-sm font-medium text-gray-900 mb-2">安全与合规</h3>
                  <div className="space-y-2 text-sm text-gray-600">
                    <p>• 遵守目标网站的robots.txt</p>
                    <p>• 请求间隔随机化（2-8秒）</p>
                    <p>• 只获取公开可访问的数据</p>
                    <p>• 不存储用户账号密码</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 添加数据源弹窗 */}
      {showAddModal && (
        <AddDataSourceModal
          onClose={() => setShowAddModal(false)}
          onSuccess={loadData}
        />
      )}
    </div>
  );
}

// 添加数据源弹窗
function AddDataSourceModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [formData, setFormData] = useState({
    competition_id: '',
    source_name: '',
    source_type: 'api' as const,
    source_url: '',
    api_endpoint: '',
    refresh_interval_hours: 12,
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    
    const { error } = await supabase
      .from('data_sources')
      .insert([{
        ...formData,
        is_active: true,
        next_sync_at: new Date(Date.now() + formData.refresh_interval_hours * 60 * 60 * 1000).toISOString(),
      }]);
    
    setSaving(false);
    
    if (!error) {
      onSuccess();
      onClose();
    } else {
      alert('保存失败: ' + error.message);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4">
        <div className="px-6 py-4 border-b">
          <h3 className="text-lg font-semibold text-gray-900">添加数据源</h3>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">竞赛ID</label>
            <input
              type="text"
              value={formData.competition_id}
              onChange={(e) => setFormData({ ...formData, competition_id: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="例如: 1, 2, 3..."
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">数据源名称</label>
            <input
              type="text"
              value={formData.source_name}
              onChange={(e) => setFormData({ ...formData, source_name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="例如: 数学建模竞赛官网"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">数据源类型</label>
            <select
              value={formData.source_type}
              onChange={(e) => setFormData({ ...formData, source_type: e.target.value as any })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="api">API接口</option>
              <option value="rss">RSS订阅</option>
              <option value="webpage">公开网页</option>
              <option value="manual">手动维护</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">数据源URL</label>
            <input
              type="url"
              value={formData.source_url}
              onChange={(e) => setFormData({ ...formData, source_url: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="https://..."
              required
            />
          </div>
          
          {formData.source_type === 'api' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">API端点（可选）</label>
              <input
                type="text"
                value={formData.api_endpoint}
                onChange={(e) => setFormData({ ...formData, api_endpoint: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="/api/v1/competition"
              />
            </div>
          )}
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">同步间隔（小时）</label>
            <input
              type="number"
              min="1"
              max="168"
              value={formData.refresh_interval_hours}
              onChange={(e) => setFormData({ ...formData, refresh_interval_hours: parseInt(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? '保存中...' : '保存'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
