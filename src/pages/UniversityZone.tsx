import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell, Building2, Users, Calendar, ChevronLeft, ExternalLink,
  Trophy, Target, Clock, MapPin, GraduationCap, Filter,
  Search, Plus, RefreshCw, CheckCircle, AlertCircle,
  FileText, TrendingUp, Bookmark, Share2, Eye
} from 'lucide-react';
import { supabase } from '../supabase/client';
import type { University, SchoolNotification, SchoolCompetitionProgress } from '../types';

// ==================== 模拟数据 ====================

const mockUniversity: University = {
  id: 'xbmu',
  name: '西北民族大学',
  shortName: '西北民大',
  logo: 'https://images.unsplash.com/photo-1562774053-701939374585?w=200',
  website: 'https://www.xbmu.edu.cn',
  notificationUrl: 'https://www.xbmu.edu.cn/jwc/jwtz.htm',
  location: '甘肃省兰州市',
  level: '普通本科',
  type: '民族',
  followerCount: 1256,
  isFollowing: false,
  officialAccountId: 'xbmu_official',
  createdAt: '2026-01-01',
  updatedAt: '2026-06-16'
};

// 通知数据 - 初始为空，需要从真实爬取获取
const mockNotifications: SchoolNotification[] = [];

// 竞赛进度数据 - 从数据库加载
const mockCompetitionProgress: SchoolCompetitionProgress[] = [];

// ==================== 组件 ====================

type TabType = 'notifications' | 'progress' | 'info';

export function UniversityZone() {
  const { universityId } = useParams<{ universityId: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabType>('notifications');
  const [isFollowing, setIsFollowing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [university, setUniversity] = useState<University | null>(null);
  const [notifications, setNotifications] = useState<SchoolNotification[]>([]);
  const [progress, setProgress] = useState<SchoolCompetitionProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 从数据库加载学校数据
  useEffect(() => {
    const fetchUniversityData = async () => {
      if (!universityId) return;
      setLoading(true);
      setError(null);

      try {
        // 获取学校信息
        const { data: uniData, error: uniError } = await supabase
          .from('universities')
          .select('*')
          .eq('id', universityId)
          .single();

        if (uniError) {
          console.error('获取学校信息失败:', uniError);
          setUniversity(mockUniversity);
        } else if (uniData) {
          setUniversity({
            id: uniData.id,
            name: uniData.name,
            shortName: uniData.short_name,
            logo: uniData.logo,
            website: uniData.website,
            notificationUrl: uniData.notification_url,
            location: uniData.location,
            level: uniData.level,
            type: uniData.type,
            followerCount: uniData.follower_count || 0,
            isFollowing: false,
            officialAccountId: uniData.official_account_id,
            createdAt: uniData.created_at,
            updatedAt: uniData.updated_at
          });
        }

        // 获取学校通知
        const { data: notifData } = await supabase
          .from('school_notifications')
          .select('*')
          .eq('university_id', universityId)
          .eq('is_competition_related', true)
          .order('publish_date', { ascending: false });

        if (notifData) {
          setNotifications(notifData.map(n => ({
            id: n.id,
            universityId: n.university_id,
            title: n.title,
            content: n.content,
            sourceUrl: n.source_url,
            sourceType: n.source_type,
            publishDate: n.publish_date,
            isCompetitionRelated: n.is_competition_related,
            competitionKeywords: n.competition_keywords || [],
            isRead: n.is_read || false,
            isNotified: n.is_notified || false,
            createdAt: n.created_at
          })));
        }

        // 获取竞赛进度
        const { data: progData } = await supabase
          .from('school_competition_progress')
          .select('*')
          .eq('university_id', universityId)
          .order('updated_at', { ascending: false });

        if (progData) {
          setProgress(progData.map(p => ({
            id: p.id,
            universityId: p.university_id,
            competitionId: p.competition_id,
            competitionName: p.competition_name,
            stage: p.stage,
            registrationCount: p.registration_count || 0,
            selectedTeams: p.selected_teams || 0,
            coachTeachers: p.coach_teachers || [],
            trainingPlan: p.training_plan,
            nextMilestone: p.next_milestone,
            nextMilestoneDate: p.next_milestone_date,
            updatedAt: p.updated_at
          })));
        }
      } catch (err) {
        console.error('加载数据失败:', err);
        setError('加载数据失败');
        setUniversity(mockUniversity);
      } finally {
        setLoading(false);
      }
    };

    fetchUniversityData();
  }, [universityId]);

  // 筛选通知
  const filteredNotifications = notifications.filter(n => {
    const matchesSearch = n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         n.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSource = sourceFilter === 'all' || n.sourceType === sourceFilter;
    return matchesSearch && matchesSource;
  });

  // 关注/取消关注
  const handleFollow = () => {
    setIsFollowing(!isFollowing);
  };

  // 获取 Supabase URL
  const getSupabaseUrl = () => {
    const url = import.meta.env.VITE_SUPABASE_URL;
    return url || '';
  };

  // 刷新数据
  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const supabaseUrl = getSupabaseUrl();
      if (supabaseUrl) {
        await fetch(`${supabaseUrl}/functions/v1/school-notice-crawler`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY || ''}`
          },
          body: JSON.stringify({
            universityId: 'xbmu',
            url: 'https://www.xbmu.edu.cn/jwc/jwtz.htm',
            sourceType: '教务处'
          })
        });
      }
      // 刷新页面数据
      window.location.reload();
    } catch (err) {
      console.error('刷新失败:', err);
    }
    setIsRefreshing(false);
  };

  // 使用真实数据或模拟数据
  const currentUniversity = university || mockUniversity;
  const currentProgress = progress.length > 0 ? progress : mockCompetitionProgress;

  // 加载中状态
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* 返回按钮 */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 transition-colors"
        >
          <ChevronLeft size={20} />
          返回
        </button>

        {/* 学校信息卡片 */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <div className="flex items-start gap-6">
            <div className="w-20 h-20 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center flex-shrink-0">
              <Building2 className="w-10 h-10 text-white" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-gray-900">{currentUniversity.name}</h1>
                <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium">
                  {currentUniversity.level}
                </span>
                <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded text-xs font-medium">
                  {currentUniversity.type}
                </span>
              </div>
              <div className="flex flex-wrap gap-4 text-sm text-gray-600 mb-4">
                <span className="flex items-center gap-1">
                  <MapPin size={14} /> {currentUniversity.location}
                </span>
                <span className="flex items-center gap-1">
                  <Users size={14} /> {currentUniversity.followerCount} 关注
                </span>
                <span className="flex items-center gap-1">
                  <ExternalLink size={14} />
                  <a href={currentUniversity.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                    学校官网
                  </a>
                </span>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleFollow}
                  className={`flex items-center gap-2 px-6 py-2 rounded-lg font-medium transition-colors ${
                    isFollowing
                      ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                >
                  <Bell size={18} />
                  {isFollowing ? '已关注' : '关注学校'}
                </button>
                <button
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                  className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  <RefreshCw size={18} className={isRefreshing ? 'animate-spin' : ''} />
                  刷新
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Tab 导航 */}
        <div className="bg-white rounded-xl shadow-sm p-2 mb-6">
          <div className="flex gap-2">
            {[
              { key: 'notifications', label: '学校通知', icon: Bell, count: filteredNotifications.filter(n => !n.isRead).length },
              { key: 'progress', label: '竞赛进度', icon: TrendingUp },
              { key: 'info', label: '学校信息', icon: Building2 }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key as TabType)}
                  className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors flex-1 justify-center ${
                    activeTab === tab.key
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <Icon size={18} />
                  <span>{tab.label}</span>
                  {tab.count && tab.count > 0 && (
                    <span className="ml-1 px-2 py-0.5 bg-red-500 text-white rounded-full text-xs">
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 内容区域 */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === 'notifications' && (
              <div className="space-y-4">
                {/* 筛选栏 */}
                <div className="bg-white rounded-xl shadow-sm p-4">
                  <div className="flex flex-wrap gap-4">
                    <div className="flex-1 min-w-[200px]">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          placeholder="搜索通知..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full pl-10 pr-4 py-2 bg-gray-100 border-0 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Filter size={16} className="text-gray-500" />
                      <select
                        value={sourceFilter}
                        onChange={(e) => setSourceFilter(e.target.value)}
                        className="px-4 py-2 bg-gray-100 border-0 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="all">全部来源</option>
                        <option value="教务处">教务处</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* 通知列表 */}
                <div className="space-y-3">
                  {filteredNotifications.map((notification) => (
                    <motion.div
                      key={notification.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`bg-white rounded-xl shadow-sm p-5 hover:shadow-md transition-shadow ${
                        !notification.isRead ? 'border-l-4 border-blue-500' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                              notification.sourceType === '教务处' ? 'bg-blue-100 text-blue-700' :
                              notification.sourceType === '团委' ? 'bg-purple-100 text-purple-700' :
                              'bg-gray-100 text-gray-700'
                            }`}>
                              {notification.sourceType}
                            </span>
                            <span className="text-xs text-gray-500">{notification.publishDate}</span>
                            {!notification.isRead && <span className="w-2 h-2 bg-red-500 rounded-full"></span>}
                          </div>
                          <h3 className="font-semibold text-gray-900 mb-2 hover:text-blue-600 cursor-pointer">{notification.title}</h3>
                          <p className="text-sm text-gray-600 line-clamp-2 mb-3">{notification.content}</p>
                          <div className="flex flex-wrap gap-2">
                            {notification.competitionKeywords.map((keyword) => (
                              <span key={keyword} className="px-2 py-0.5 bg-orange-50 text-orange-600 rounded text-xs">{keyword}</span>
                            ))}
                          </div>
                        </div>
                        <a
                          href={notification.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-sm hover:bg-blue-100 transition-colors flex-shrink-0"
                        >
                          <ExternalLink size={14} />
                          查看原文
                        </a>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {filteredNotifications.length === 0 && (
                  <div className="text-center py-12 bg-white rounded-xl shadow-sm">
                    <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">暂无竞赛相关通知</h3>
                    <p className="text-sm text-gray-500 mb-4 max-w-md mx-auto">
                      系统正在自动从西北民族大学教务处爬取最新竞赛通知，请稍后刷新。您也可以点击下方按钮直接访问教务处官网。
                    </p>
                    <a
                      href="https://www.xbmu.edu.cn/jwc/jwtz.htm"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
                    >
                      <ExternalLink size={18} />
                      访问教务处官网
                    </a>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'progress' && (
              <div className="space-y-4">
                {currentProgress.map((prog) => (
                  <motion.div
                    key={prog.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white rounded-xl shadow-sm p-5"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="font-semibold text-gray-900 mb-1">{prog.competitionName}</h3>
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          <Clock size={14} />
                          <span>更新于 {new Date(prog.updatedAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                        prog.stage === '报名中' ? 'bg-green-100 text-green-700' :
                        prog.stage === '校级选拔' ? 'bg-blue-100 text-blue-700' :
                        prog.stage === '省赛准备' ? 'bg-purple-100 text-purple-700' :
                        prog.stage === '国赛准备' ? 'bg-orange-100 text-orange-700' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {prog.stage}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-4 mb-4">
                      <div className="text-center p-3 bg-gray-50 rounded-lg">
                        <div className="text-2xl font-bold text-gray-900">{prog.registrationCount}</div>
                        <div className="text-xs text-gray-500">报名队伍</div>
                      </div>
                      <div className="text-center p-3 bg-gray-50 rounded-lg">
                        <div className="text-2xl font-bold text-gray-900">{prog.selectedTeams}</div>
                        <div className="text-xs text-gray-500">已选拔</div>
                      </div>
                      <div className="text-center p-3 bg-gray-50 rounded-lg">
                        <div className="text-2xl font-bold text-gray-900">{prog.coachTeachers.length}</div>
                        <div className="text-xs text-gray-500">指导教师</div>
                      </div>
                    </div>

                    {prog.trainingPlan && (
                      <div className="mb-4">
                        <h4 className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
                          <Target size={14} /> 培训计划
                        </h4>
                        <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">{prog.trainingPlan}</p>
                      </div>
                    )}

                    {prog.nextMilestone && (
                      <div className="flex items-center gap-2 text-sm">
                        <AlertCircle size={16} className="text-orange-500" />
                        <span className="text-gray-700">下一阶段：<span className="font-medium">{prog.nextMilestone}</span></span>
                        <span className="text-gray-500">({prog.nextMilestoneDate})</span>
                      </div>
                    )}

                    <div className="mt-4 pt-4 border-t border-gray-100">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">指导教师</h4>
                      <div className="flex flex-wrap gap-2">
                        {prog.coachTeachers.map((teacher) => (
                          <span key={teacher} className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm">{teacher}</span>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}

            {activeTab === 'info' && (
              <div className="space-y-4">
                <div className="bg-white rounded-xl shadow-sm p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <Building2 size={20} className="text-blue-500" /> 基本信息
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-gray-600">学校全称</span>
                      <span className="font-medium text-gray-900">{currentUniversity.name}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-gray-600">学校简称</span>
                      <span className="font-medium text-gray-900">{currentUniversity.shortName}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-gray-600">学校类型</span>
                      <span className="font-medium text-gray-900">{currentUniversity.type}院校</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-gray-600">所在地区</span>
                      <span className="font-medium text-gray-900">{currentUniversity.location}</span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-gray-600">关注人数</span>
                      <span className="font-medium text-gray-900">{currentUniversity.followerCount} 人</span>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <ExternalLink size={20} className="text-blue-500" /> 相关链接
                  </h3>
                  <div className="space-y-3">
                    <a href={currentUniversity.website} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                      <span className="text-gray-700">学校官网</span>
                      <ExternalLink size={16} className="text-gray-400" />
                    </a>
                    <a href="https://www.xbmu.edu.cn/jwc/jwtz.htm" target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                      <span className="text-gray-700">教务通知</span>
                      <ExternalLink size={16} className="text-gray-400" />
                    </a>
                  </div>
                </div>

                <div className="bg-blue-50 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-blue-900 mb-2 flex items-center gap-2">
                    <Bell size={20} /> 关注提醒
                  </h3>
                  <p className="text-sm text-blue-700 mb-4">关注学校后，您将收到以下通知：</p>
                  <ul className="space-y-2 text-sm text-blue-700">
                    <li className="flex items-center gap-2"><CheckCircle size={14} /> 新的竞赛通知发布</li>
                    <li className="flex items-center gap-2"><CheckCircle size={14} /> 校内竞赛进度更新</li>
                    <li className="flex items-center gap-2"><CheckCircle size={14} /> 报名截止提醒</li>
                  </ul>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
