import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Filter, Plus, MapPin, Users, Clock, CheckCircle, X, UserPlus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../supabase/client';
import type { TeamPost, TeamFilter } from '../types';
import { standardizeRole } from '../utils/roleStandards';

export function TeamSquare() {
  const [searchParams, setSearchParams] = useSearchParams();
  const competitionIdFromUrl = searchParams.get('competitionId');
  const competitionNameFromUrl = searchParams.get('competitionName');

  const [filter, setFilter] = useState<TeamFilter>({});
  const [searchKeyword, setSearchKeyword] = useState('');
  const [teamPosts, setTeamPosts] = useState<TeamPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [userTeams, setUserTeams] = useState<string[]>([]);
  const [applyPost, setApplyPost] = useState<TeamPost | null>(null);
  const [applyMessage, setApplyMessage] = useState('');
  const [applySubmitting, setApplySubmitting] = useState(false);
  const [applySuccess, setApplySuccess] = useState(false);
  const [appliedTeams, setAppliedTeams] = useState<string[]>([]);

  // 提交申请
  const handleApply = async () => {
    if (!applyPost || !currentUserId || applySubmitting) return;
    setApplySubmitting(true);
    const { error } = await supabase.from('team_applications').insert({
      team_id: applyPost.id,
      applicant_id: currentUserId,
      message: applyMessage.trim(),
      status: 'pending',
    });
    if (!error) {
      setAppliedTeams(prev => [...prev, applyPost.id]);
      setApplySuccess(true);
      setTimeout(() => {
        setApplyPost(null);
        setApplyMessage('');
        setApplySuccess(false);
      }, 1500);
    }
    setApplySubmitting(false);
  };

  // 获取当前用户
  useEffect(() => {
    const getCurrentUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setCurrentUserId(user.id);
        // 获取用户已加入的队伍
        const { data: members } = await supabase
          .from('team_members')
          .select('team_id')
          .eq('user_id', user.id);
        if (members) {
          setUserTeams(members.map(m => m.team_id));
        }
      }
    };
    getCurrentUser();
  }, []);

  // 获取组队帖子（排除已满员的）
  useEffect(() => {
    const fetchTeamPosts = async () => {
      setLoading(true);
      const { data: posts, error } = await supabase
        .from('team_posts')
        .select(`
          *,
          publisher:profiles(*)
        `)
        .eq('status', 'active')
        .or('is_full.eq.false,is_full.is.null')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('获取组队帖子失败:', error);
      } else if (posts) {
        // 标准化角色描述
        const standardizedPosts = posts.map(post => ({
          ...post,
          neededRoles: post.needed_roles?.map((role: any) => ({
            ...role,
            role: standardizeRole(role.role)
          })) || []
        }));
        setTeamPosts(standardizedPosts);
      }
      setLoading(false);
    };

    fetchTeamPosts();

    // 订阅实时更新
    const subscription = supabase
      .channel('team_posts_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'team_posts' }, fetchTeamPosts)
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // 筛选逻辑
  const filteredPosts = teamPosts.filter((post) => {
    // 排除已满员的队伍
    if (post.current_members >= post.total_members) return false;

    // 排除用户已加入的队伍
    if (currentUserId && userTeams.includes(post.id)) return false;

    // URL参数筛选：竞赛ID或竞赛名称
    if (competitionIdFromUrl && post.competition_id !== competitionIdFromUrl) return false;
    if (competitionNameFromUrl && !post.competition_name?.includes(competitionNameFromUrl)) return false;

    if (filter.category && filter.category !== '全部' && !post.tags?.includes(filter.category)) return false;
    if (filter.urgency && filter.urgency !== '全部' && post.urgency !== filter.urgency) return false;
    if (filter.workMode && filter.workMode !== '全部' && post.work_mode !== filter.workMode) return false;
    if (filter.school && !post.school?.includes(filter.school)) return false;
    if (searchKeyword && !post.competition_name?.includes(searchKeyword) && !post.team_name?.includes(searchKeyword)) return false;
    return true;
  });

  // 清除竞赛筛选
  const clearCompetitionFilter = () => {
    const newParams = new URLSearchParams(searchParams);
    newParams.delete('competitionId');
    newParams.delete('competitionName');
    setSearchParams(newParams);
  };

  const categories = ['全部', '学科竞赛', '创新创业', '文艺体育'];
  const urgencyOptions = ['全部', '即将截止', '长期招募'];
  const workModes = ['全部', '线上协作', '同校线下', '同城线下'];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 搜索筛选区 */}
      <div className="bg-white shadow-sm sticky top-16 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex flex-col gap-4">
            {/* 搜索栏 */}
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="搜索竞赛名称、队伍名称..."
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <Link
                to="/create-team"
                className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-5 h-5" />
                发布组队
              </Link>
            </div>

            {/* 筛选标签 */}
            <div className="flex flex-wrap gap-4 text-sm">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-gray-500" />
                <span className="text-gray-600">筛选:</span>
              </div>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setFilter({ ...filter, category: cat === '全部' ? undefined : cat })}
                  className={`px-3 py-1 rounded-full transition-colors ${
                    filter.category === cat || (cat === '全部' && !filter.category)
                      ? 'bg-blue-100 text-blue-600'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
              {urgencyOptions.map((opt) => (
                <button
                  key={opt}
                  onClick={() => setFilter({ ...filter, urgency: opt === '全部' ? undefined : opt })}
                  className={`px-3 py-1 rounded-full transition-colors ${
                    filter.urgency === opt || (opt === '全部' && !filter.urgency)
                      ? 'bg-orange-100 text-orange-600'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>

            {/* 竞赛筛选状态 */}
            {(competitionIdFromUrl || competitionNameFromUrl) && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">当前筛选：</span>
                <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium flex items-center gap-2">
                  竞赛：{competitionNameFromUrl || '指定竞赛'}
                  <button
                    onClick={clearCompetitionFilter}
                    className="hover:text-blue-900"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </span>
              </div>
            )}

            {/* 统计信息 */}
            <div className="text-xs text-gray-500">
              显示 {filteredPosts.length} 个招募中的队伍
              {currentUserId && userTeams.length > 0 && (
                <span className="ml-2 text-blue-600">
                  （已隐藏您已加入的 {userTeams.length} 个队伍）
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 组队卡片流 */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPosts.map((post, index) => (
            <motion.div
              key={post.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow p-5 cursor-pointer"
            >
              {/* 竞赛名称 */}
              <div className="text-xs text-blue-600 font-medium mb-2">{post.competition_name}</div>

              {/* 队伍名称 */}
              <h3 className="text-lg font-semibold text-gray-900 mb-3">{post.team_name}</h3>

              {/* 角色缺口 - 高亮显示 */}
              <div className="mb-3">
                <div className="text-xs text-gray-500 mb-2">招募角色:</div>
                <div className="flex flex-wrap gap-2">
                  {post.neededRoles?.filter(r => !r.filled).map((role, idx) => (
                    <span key={idx} className="px-2 py-1 bg-red-50 text-red-600 text-xs rounded-md font-medium">
                      {role.role}
                    </span>
                  ))}
                  {post.neededRoles?.filter(r => r.filled).length === post.neededRoles?.length && (
                    <span className="px-2 py-1 bg-green-50 text-green-600 text-xs rounded-md font-medium flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" />
                      人员已满
                    </span>
                  )}
                </div>
              </div>

              {/* 技能要求 */}
              <div className="flex flex-wrap gap-1 mb-3">
                {post.neededRoles?.flatMap(r => r.skills).slice(0, 4).map((skill, idx) => (
                  <span key={idx} className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded">
                    {skill}
                  </span>
                ))}
              </div>

              {/* 发布者信息 */}
              <div className="flex items-center gap-3 py-3 border-t border-gray-100">
                <img src={post.publisher?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${post.publisher_id}`} alt="" className="w-8 h-8 rounded-full" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-900 truncate">{post.publisher?.nickname || '匿名用户'}</div>
                  <div className="text-xs text-gray-500">{post.publisher?.school} · {post.publisher?.grade}</div>
                </div>
              </div>

              {/* 底部信息 */}
              <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t border-gray-100">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {post.current_members}/{post.total_members}人
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {post.work_mode === '线上协作' ? '线上' : post.city}
                  </span>
                </div>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {new Date(post.created_at).toLocaleDateString()}
                </span>
              </div>

              {/* 申请入队按钮 */}
              {currentUserId && currentUserId !== post.publisher_id && !userTeams.includes(post.id) && (
                <button
                  onClick={(e) => { e.stopPropagation(); setApplyPost(post); setApplyMessage(''); setApplySuccess(false); }}
                  disabled={appliedTeams.includes(post.id)}
                  className={`mt-3 w-full flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-colors ${
                    appliedTeams.includes(post.id)
                      ? 'bg-green-50 text-green-600 cursor-default'
                      : 'bg-blue-50 text-blue-600 hover:bg-blue-100'
                  }`}
                >
                  <UserPlus className="w-4 h-4" />
                  {appliedTeams.includes(post.id) ? '已申请' : '申请入队'}
                </button>
              )}
            </motion.div>
          ))}
        </div>

        {filteredPosts.length === 0 && (
          <div className="text-center py-12">
            <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">暂无符合条件的组队信息</p>
            <p className="text-gray-400 text-sm mt-2">您可以发布自己的组队需求</p>
          </div>
        )}
      </div>

      {/* 申请入队弹窗 */}
      <AnimatePresence>
        {applyPost && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
            onClick={() => setApplyPost(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">申请加入队伍</h3>
                <button onClick={() => setApplyPost(null)} className="p-2 hover:bg-gray-100 rounded-full">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-gray-600 mb-4">
                申请加入 <span className="font-medium text-blue-600">{applyPost.team_name}</span>
              </p>
              {applySuccess ? (
                <div className="flex items-center justify-center gap-2 py-6 text-green-600">
                  <CheckCircle className="w-6 h-6" />
                  <span className="font-medium">申请已发送！</span>
                </div>
              ) : (
                <>
                  <textarea
                    value={applyMessage}
                    onChange={e => setApplyMessage(e.target.value)}
                    placeholder="介绍一下自己，或说明你能为队伍贡献什么（可选）"
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none mb-4"
                  />
                  <div className="flex gap-3">
                    <button
                      onClick={() => setApplyPost(null)}
                      className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
                    >
                      取消
                    </button>
                    <button
                      onClick={handleApply}
                      disabled={applySubmitting}
                      className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
                    >
                      {applySubmitting ? '提交中...' : '发送申请'}
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
