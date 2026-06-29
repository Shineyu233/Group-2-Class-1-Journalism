import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabase/client';

export interface FollowUser {
  id: string;
  nickname: string;
  avatar: string;
  school: string;
  major: string;
  bio: string;
  followersCount: number;
  followingCount: number;
  isFollowing: boolean;
}

export interface Activity {
  id: string;
  userId: string;
  user: {
    nickname: string;
    avatar: string;
  };
  activityType: 'follow' | 'post' | 'join_team' | 'share' | 'like';
  targetType: 'user' | 'competition' | 'team' | 'experience';
  targetId: string;
  content: {
    title?: string;
    description?: string;
    image?: string;
  };
  createdAt: string;
}

// 关注/取消关注用户
export async function toggleFollow(targetUserId: string, isFollowing: boolean) {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('请先登录');

    if (isFollowing) {
      // 取消关注
      const { error } = await supabase
        .from('user_follows')
        .delete()
        .eq('follower_id', user.id)
        .eq('following_id', targetUserId);
      
      if (error) throw error;
    } else {
      // 添加关注
      const { error } = await supabase
        .from('user_follows')
        .insert({
          follower_id: user.id,
          following_id: targetUserId
        });
      
      if (error) throw error;

      // 创建关注动态
      await supabase
        .from('user_activities')
        .insert({
          user_id: user.id,
          activity_type: 'follow',
          target_type: 'user',
          target_id: targetUserId,
          content: { action: '关注了' }
        });

      // 创建通知
      await supabase
        .from('user_notifications')
        .insert({
          user_id: targetUserId,
          type: 'follow',
          title: '新粉丝',
          content: '有人关注了你'
        });
    }

    return { success: true };
  } catch (error) {
    console.error('关注操作失败:', error);
    return { success: false, error };
  }
}

// 获取用户关注状态
export function useFollowStatus(targetUserId: string) {
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkFollowStatus();
  }, [targetUserId]);

  const checkFollowStatus = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('user_follows')
        .select('id')
        .eq('follower_id', user.id)
        .eq('following_id', targetUserId)
        .maybeSingle();

      if (error) throw error;
      setIsFollowing(!!data);
    } catch (error) {
      console.error('获取关注状态失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggle = async () => {
    const result = await toggleFollow(targetUserId, isFollowing);
    if (result.success) {
      setIsFollowing(!isFollowing);
    }
    return result;
  };

  return { isFollowing, loading, toggle };
}

// 获取用户的关注列表
export function useFollowing(userId: string) {
  const [following, setFollowing] = useState<FollowUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFollowing();
  }, [userId]);

  const fetchFollowing = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('user_follows')
        .select(`
          following_id,
          profiles:following_id (
            id,
            nickname,
            avatar,
            school,
            major,
            bio
          )
        `)
        .eq('follower_id', userId);

      if (error) throw error;

      const users = data?.map(item => ({
        id: item.profiles.id,
        nickname: item.profiles.nickname,
        avatar: item.profiles.avatar,
        school: item.profiles.school,
        major: item.profiles.major,
        bio: item.profiles.bio,
        followersCount: 0,
        followingCount: 0,
        isFollowing: true
      })) || [];

      setFollowing(users);
    } catch (error) {
      console.error('获取关注列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  return { following, loading, refetch: fetchFollowing };
}

// 获取用户的粉丝列表
export function useFollowers(userId: string) {
  const [followers, setFollowers] = useState<FollowUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFollowers();
  }, [userId]);

  const fetchFollowers = async () => {
    try {
      setLoading(true);
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      
      const { data, error } = await supabase
        .from('user_follows')
        .select(`
          follower_id,
          profiles:follower_id (
            id,
            nickname,
            avatar,
            school,
            major,
            bio
          )
        `)
        .eq('following_id', userId);

      if (error) throw error;

      // 检查当前用户是否关注了这些粉丝
      const followerIds = data?.map(item => item.profiles.id) || [];
      let followingSet = new Set<string>();
      
      if (currentUser && followerIds.length > 0) {
        const { data: followingData } = await supabase
          .from('user_follows')
          .select('following_id')
          .eq('follower_id', currentUser.id)
          .in('following_id', followerIds);
        
        followingSet = new Set(followingData?.map(f => f.following_id) || []);
      }

      const users = data?.map(item => ({
        id: item.profiles.id,
        nickname: item.profiles.nickname,
        avatar: item.profiles.avatar,
        school: item.profiles.school,
        major: item.profiles.major,
        bio: item.profiles.bio,
        followersCount: 0,
        followingCount: 0,
        isFollowing: followingSet.has(item.profiles.id)
      })) || [];

      setFollowers(users);
    } catch (error) {
      console.error('获取粉丝列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  return { followers, loading, refetch: fetchFollowers };
}

// 获取关注用户的动态
export function useFollowingActivities() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchActivities();
  }, []);

  const fetchActivities = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      // 获取关注的人的ID
      const { data: followingData } = await supabase
        .from('user_follows')
        .select('following_id')
        .eq('follower_id', user.id);

      const followingIds = followingData?.map(f => f.following_id) || [];
      if (followingIds.length === 0) {
        setActivities([]);
        setLoading(false);
        return;
      }

      // 获取这些用户的动态
      const { data, error } = await supabase
        .from('user_activities')
        .select(`
          *,
          profiles:user_id (
            nickname,
            avatar
          )
        `)
        .in('user_id', followingIds)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      const formattedActivities = data?.map(item => ({
        id: item.id,
        userId: item.user_id,
        user: {
          nickname: item.profiles.nickname,
          avatar: item.profiles.avatar
        },
        activityType: item.activity_type,
        targetType: item.target_type,
        targetId: item.target_id,
        content: item.content,
        createdAt: item.created_at
      })) || [];

      setActivities(formattedActivities);
    } catch (error) {
      console.error('获取动态失败:', error);
    } finally {
      setLoading(false);
    }
  };

  return { activities, loading, refetch: fetchActivities };
}

// 获取用户的动态
export function useUserActivities(userId: string) {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUserActivities();
  }, [userId]);

  const fetchUserActivities = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('user_activities')
        .select(`
          *,
          profiles:user_id (
            nickname,
            avatar
          )
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      const formattedActivities = data?.map(item => ({
        id: item.id,
        userId: item.user_id,
        user: {
          nickname: item.profiles.nickname,
          avatar: item.profiles.avatar
        },
        activityType: item.activity_type,
        targetType: item.target_type,
        targetId: item.target_id,
        content: item.content,
        createdAt: item.created_at
      })) || [];

      setActivities(formattedActivities);
    } catch (error) {
      console.error('获取用户动态失败:', error);
    } finally {
      setLoading(false);
    }
  };

  return { activities, loading, refetch: fetchUserActivities };
}

// 创建动态
export async function createActivity(
  activityType: string,
  targetType: string,
  targetId: string,
  content: Record<string, any>
) {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('请先登录');

    const { error } = await supabase
      .from('user_activities')
      .insert({
        user_id: user.id,
        activity_type: activityType,
        target_type: targetType,
        target_id: targetId,
        content
      });

    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error('创建动态失败:', error);
    return { success: false, error };
  }
}
