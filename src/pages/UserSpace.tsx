import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User, Users, Heart, MessageCircle, Share2, Trophy,
  Calendar, MapPin, GraduationCap, Link2, ArrowLeft,
  Grid3X3, List, Bell, Bookmark, Activity as ActivityIcon,
  BadgeCheck
} from 'lucide-react';
import { useFollowStatus, useFollowing, useFollowers, useUserActivities, Activity } from '../hooks/useFollow';
import { supabase } from '../supabase/client';

interface UserProfile {
  id: string;
  nickname: string;
  avatar: string;
  school: string;
  campus: string;
  city: string;
  major: string;
  grade: string;
  bio: string;
  skills: string[];
  followersCount: number;
  followingCount: number;
  isOfficial?: boolean;
  officialTitle?: string;
}

// 获取用户资料
async function getUserProfile(userId: string): Promise<UserProfile | null> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) throw error;

    // 获取关注数
    const { count: followersCount } = await supabase
      .from('user_follows')
      .select('*', { count: 'exact' })
      .eq('following_id', userId);

    const { count: followingCount } = await supabase
      .from('user_follows')
      .select('*', { count: 'exact' })
      .eq('follower_id', userId);

    return {
      ...data,
      followersCount: followersCount || 0,
      followingCount: followingCount || 0
    };
  } catch (error) {
    console.error('获取用户资料失败:', error);
    return null;
  }
}

// 动态项组件
const ActivityItem = ({ activity }: { activity: Activity }) => {
  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'follow': return <Users className="w-4 h-4" />;
      case 'post': return <MessageCircle className="w-4 h-4" />;
      case 'join_team': return <Users className="w-4 h-4" />;
      case 'share': return <Share2 className="w-4 h-4" />;
      case 'like': return <Heart className="w-4 h-4" />;
      default: return <ActivityIcon className="w-4 h-4" />;
    }
  };

  const getActivityText = (type: string, targetType: string) => {
    switch (type) {
      case 'follow': return '关注了';
      case 'post': return '发布了';
      case 'join_team': return '加入了';
      case 'share': return '分享了';
      case 'like': return '点赞了';
      default: return '进行了';
    }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-100 p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
          {activity.user.avatar ? (
            <img src={activity.user.avatar} alt={activity.user.nickname} className="w-full h-full rounded-full object-cover" />
          ) : (
            <User className="w-5 h-5" />
          )}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-medium text-gray-900">{activity.user.nickname}</span>
            <span className="text-gray-500 text-sm">{getActivityText(activity.activityType, activity.targetType)}</span>
            <span className="text-blue-600 text-sm font-medium">{activity.content.title || activity.targetType}</span>
          </div>
          {activity.content.description && (
            <p className="text-gray-600 text-sm mb-2">{activity.content.description}</p>
          )}
          <div className="flex items-center gap-4 text-xs text-gray-400">
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {new Date(activity.createdAt).toLocaleString('zh-CN')}
            </span>
          </div>
        </div>
        <div className="text-gray-400">
          {getActivityIcon(activity.activityType)}
        </div>
      </div>
    </div>
  );
};

// 用户卡片组件
const UserCard = ({ user, showFollowButton = true }: { user: any; showFollowButton?: boolean }) => {
  const navigate = useNavigate();
  const { isFollowing, loading, toggle } = useFollowStatus(user.id);

  return (
    <div className="bg-white rounded-xl border border-gray-100 p-4 hover:shadow-md transition-shadow">
      <div className="flex items-center gap-3">
        <div
          className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 cursor-pointer"
          onClick={() => navigate(`/user/${user.id}`)}
        >
          {user.avatar ? (
            <img src={user.avatar} alt={user.nickname} className="w-full h-full rounded-full object-cover" />
          ) : (
            <User className="w-6 h-6" />
          )}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-1">
            <h4
              className="font-medium text-gray-900 cursor-pointer hover:text-blue-600"
              onClick={() => navigate(`/user/${user.id}`)}
            >
              {user.nickname}
            </h4>
            {user.isOfficial && (
              <BadgeCheck className="w-4 h-4 text-blue-500" />
            )}
          </div>
          <p className="text-sm text-gray-500 flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            {user.school}
          </p>
          {user.major && (
            <p className="text-xs text-gray-400">{user.major}</p>
          )}
        </div>
        {showFollowButton && (
          <button
            onClick={toggle}
            disabled={loading}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              isFollowing
                ? 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {isFollowing ? '已关注' : '关注'}
          </button>
        )}
      </div>
    </div>
  );
};

export function UserSpace() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'activities' | 'following' | 'followers'>('activities');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isCurrentUser, setIsCurrentUser] = useState(false);
  const [loading, setLoading] = useState(true);

  const { isFollowing, toggle: toggleFollow } = useFollowStatus(userId || '');
  const { activities, loading: activitiesLoading } = useUserActivities(userId || '');
  const { following, loading: followingLoading } = useFollowing(userId || '');
  const { followers, loading: followersLoading } = useFollowers(userId || '');

  useEffect(() => {
    loadUserProfile();
  }, [userId]);

  const loadUserProfile = async () => {
    if (!userId) return;
    
    setLoading(true);
    const data = await getUserProfile(userId);
    setProfile(data);
    
    // 检查是否是当前用户
    const { data: { user } } = await supabase.auth.getUser();
    setIsCurrentUser(user?.id === userId);
    setLoading(false);
  };

  if (loading || !profile) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* 顶部导航 */}
      <div className="bg-white border-b sticky top-16 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="w-5 h-5 mr-1" />
            返回
          </button>
        </div>
      </div>

      {/* 用户信息卡片 */}
      <div className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="flex items-start gap-6">
            {/* 头像 */}
            <div className="w-24 h-24 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 flex-shrink-0">
              {profile.avatar ? (
                <img src={profile.avatar} alt={profile.nickname} className="w-full h-full rounded-full object-cover" />
              ) : (
                <User className="w-12 h-12" />
              )}
            </div>

            {/* 信息 */}
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-bold text-gray-900">{profile.nickname}</h1>
                  {profile.isOfficial && (
                    <div className="flex items-center gap-1">
                      <BadgeCheck className="w-6 h-6 text-blue-500" />
                      {profile.officialTitle && (
                        <span className="px-2 py-0.5 bg-blue-100 text-blue-600 text-xs rounded-full">
                          {profile.officialTitle}
                        </span>
                      )}
                    </div>
                  )}
                </div>
                {!isCurrentUser && (
                  <button
                    onClick={toggleFollow}
                    className={`px-6 py-2 rounded-full font-medium transition-colors ${
                      isFollowing
                        ? 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {isFollowing ? '已关注' : '关注'}
                  </button>
                )}
              </div>

              <p className="text-gray-600 mb-4">{profile.bio || '这个人很懒，还没有写简介'}</p>

              <div className="flex flex-wrap gap-4 text-sm text-gray-500 mb-4">
                <span className="flex items-center gap-1">
                  <GraduationCap className="w-4 h-4" />
                  {profile.school}
                </span>
                {profile.campus && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    {profile.campus}
                  </span>
                )}
                {profile.major && (
                  <span className="flex items-center gap-1">
                    <Bookmark className="w-4 h-4" />
                    {profile.major}
                  </span>
                )}
                {profile.grade && (
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {profile.grade}
                  </span>
                )}
              </div>

              {/* 技能标签 */}
              {profile.skills && profile.skills.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {profile.skills.map((skill) => (
                    <span
                      key={skill}
                      className="px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-sm"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              )}

              {/* 统计 */}
              <div className="flex gap-6 mt-6 pt-6 border-t">
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-900">{profile.followersCount}</div>
                  <div className="text-sm text-gray-500">粉丝</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-900">{profile.followingCount}</div>
                  <div className="text-sm text-gray-500">关注</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-900">{activities.length}</div>
                  <div className="text-sm text-gray-500">动态</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tab 导航 */}
      <div className="bg-white border-b sticky top-28 z-10">
        <div className="max-w-4xl mx-auto px-4">
          <div className="flex gap-8">
            {[
              { id: 'activities', label: '动态', icon: ActivityIcon },
              { id: 'following', label: '关注', icon: Users },
              { id: 'followers', label: '粉丝', icon: Heart },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 py-4 font-medium transition-colors relative ${
                  activeTab === tab.id ? 'text-blue-600' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
                {activeTab === tab.id && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600"
                  />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 内容区 */}
      <div className="max-w-4xl mx-auto px-4 py-6">
        <AnimatePresence mode="wait">
          {/* 动态 */}
          {activeTab === 'activities' && (
            <motion.div
              key="activities"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              {activitiesLoading ? (
                <div className="text-center py-12 text-gray-500">加载中...</div>
              ) : activities.length > 0 ? (
                <div className="space-y-4">
                  {activities.map((activity) => (
                    <ActivityItem key={activity.id} activity={activity} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <ActivityIcon className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">暂无动态</p>
                  {isCurrentUser && (
                    <p className="text-gray-400 text-sm mt-2">参与竞赛、发布组队或分享经验，动态会显示在这里</p>
                  )}
                </div>
              )}
            </motion.div>
          )}

          {/* 关注 */}
          {activeTab === 'following' && (
            <motion.div
              key="following"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              {followingLoading ? (
                <div className="text-center py-12 text-gray-500">加载中...</div>
              ) : following.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {following.map((user) => (
                    <UserCard key={user.id} user={user} showFollowButton={!isCurrentUser} />
              ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">暂无关注</p>
              </div>
            )}
          </motion.div>
        )}

        {/* 粉丝 */}
        {activeTab === 'followers' && (
          <motion.div
            key="followers"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            {followersLoading ? (
              <div className="text-center py-12 text-gray-500">加载中...</div>
            ) : followers.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {followers.map((user) => (
                  <UserCard key={user.id} user={user} showFollowButton={!isCurrentUser} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Heart className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">暂无粉丝</p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  </div>
);
}
