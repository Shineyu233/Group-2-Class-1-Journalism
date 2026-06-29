import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Users, FileText, Heart, Award, MapPin, BookOpen, Calendar, Edit2, Camera, X, Check, LogOut, Plus, Trash2, Image as ImageIcon, ExternalLink } from 'lucide-react';
import { supabase } from '../supabase/client';
import { decode } from 'base64-arraybuffer';
import type { TeamPost } from '../types';

interface ProfileData {
  id: string;
  username: string;
  email: string;
  avatar_url: string | null;
  bio: string | null;
  school: string | null;
  campus: string | null;
  city: string | null;
  major: string | null;
  grade: string | null;
  skills: string[] | null;
}

interface UserExperience {
  id: string;
  user_id: string;
  competition_name: string;
  award: string;
  year: string;
  certificate_url: string | null;
  description: string | null;
  created_at: string;
}

const mockMyTeams: TeamPost[] = [
  {
    id: '1',
    competitionId: '1',
    competitionName: '全国大学生数学建模竞赛',
    teamName: '数据先锋队',
    school: '武汉大学',
    campus: '珞珈山校区',
    city: '武汉',
    currentMembers: 2,
    totalMembers: 3,
    neededRoles: [{ role: '建模手', skills: ['MATLAB'], gradePreference: ['大二', '大三'], filled: false }],
    tags: ['数学建模', '数据分析'],
    urgency: '即将截止',
    teamStage: '缺特定角色',
    workMode: '同校线下',
    description: '寻找擅长建模的同学',
    publisher: { id: '1', nickname: '竞赛达人', avatar: '' },
    createdAt: '2026-01-15',
    applications: 5
  }
];

const mockApplications = [
  { id: '1', teamName: 'AI创新小队', competition: '人工智能创新大赛', status: 'pending', date: '2026-01-20' },
  { id: '2', teamName: '数据挖掘组', competition: '数据挖掘挑战赛', status: 'accepted', date: '2026-01-18' }
];

type TabType = 'profile' | 'teams' | 'applications' | 'favorites';

interface FavoriteComp {
  id: string;
  competition_id: string;
  competitions: { name: string; organizer: string; level: string } | null;
}

interface ApplicationItem {
  id: string;
  status: string;
  created_at: string;
  message: string | null;
  team_posts: { team_name: string; competition_name: string } | null;
}

interface MyTeamItem {
  id: string;
  team_name: string;
  competition_name: string;
  current_members: number;
  total_members: number;
  work_mode: string;
  urgency: string;
}

export function Profile() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabType>('profile');
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<Partial<ProfileData>>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 真实数据
  const [favorites, setFavorites] = useState<FavoriteComp[]>([]);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [myTeams, setMyTeams] = useState<MyTeamItem[]>([]);
  const [loadingExtras, setLoadingExtras] = useState(false);

  // 参赛经历相关状态
  const [experiences, setExperiences] = useState<UserExperience[]>([]);
  const [loadingExperiences, setLoadingExperiences] = useState(false);
  const [showExperienceForm, setShowExperienceForm] = useState(false);
  const [editingExperience, setEditingExperience] = useState<UserExperience | null>(null);
  const [experienceForm, setExperienceForm] = useState({
    competition_name: '',
    award: '',
    year: new Date().getFullYear().toString(),
    description: '',
    certificate_url: ''
  });
  const [uploadingCertificate, setUploadingCertificate] = useState(false);
  const certificateInputRef = useRef<HTMLInputElement>(null);

  // 获取用户资料
  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login');
        return;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (error) {
        console.error('获取资料失败:', error);
      } else if (data) {
        setProfile(data);
        setEditForm(data);
      }
      setLoading(false);
    };

    fetchProfile();
  }, [navigate]);

  // 获取参赛经历
  useEffect(() => {
    if (profile?.id) {
      fetchExperiences();
      fetchExtras(profile.id);
    }
  }, [profile?.id]);

  const fetchExtras = async (uid: string) => {
    setLoadingExtras(true);
    // 收藏的竞赛
    const { data: favData } = await supabase
      .from('favorites')
      .select('id, competition_id, competitions(name, organizer, level)')
      .eq('user_id', uid);
    if (favData) setFavorites(favData as FavoriteComp[]);

    // 我的申请
    const { data: appData } = await supabase
      .from('team_applications')
      .select('id, status, created_at, message, team_posts(team_name, competition_name)')
      .eq('applicant_id', uid)
      .order('created_at', { ascending: false });
    if (appData) setApplications(appData as ApplicationItem[]);

    // 我的队伍（发布的）
    const { data: teamData } = await supabase
      .from('team_posts')
      .select('id, team_name, competition_name, current_members, total_members, work_mode, urgency')
      .eq('publisher_id', uid)
      .order('created_at', { ascending: false });
    if (teamData) setMyTeams(teamData as MyTeamItem[]);

    setLoadingExtras(false);
  };

  const fetchExperiences = async () => {
    if (!profile) return;
    setLoadingExperiences(true);
    const { data, error } = await supabase
      .from('user_experiences')
      .select('*')
      .eq('user_id', profile.id)
      .order('year', { ascending: false });

    if (error) {
      console.error('获取参赛经历失败:', error);
    } else {
      setExperiences(data || []);
    }
    setLoadingExperiences(false);
  };

  // 保存资料
  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    setMessage('');

    const { error } = await supabase
      .from('profiles')
      .update({
        username: editForm.username,
        bio: editForm.bio,
        school: editForm.school,
        campus: editForm.campus,
        city: editForm.city,
        major: editForm.major,
        grade: editForm.grade,
        skills: editForm.skills,
        updated_at: new Date().toISOString()
      })
      .eq('id', profile.id);

    if (error) {
      setMessage('保存失败: ' + error.message);
    } else {
      setProfile({ ...profile, ...editForm } as ProfileData);
      setMessage('保存成功！');
      setIsEditing(false);
      setTimeout(() => setMessage(''), 2000);
    }
    setSaving(false);
  };

  // 退出登录
  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  // 生成头像URL
  const getAvatarUrl = () => {
    if (profile?.avatar_url) return profile.avatar_url;
    return `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile?.id || 'user'}`;
  };

  // 上传头像
  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;

    if (!file.type.startsWith('image/')) {
      setMessage('请上传图片文件');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setMessage('图片大小不能超过2MB');
      return;
    }

    setUploadingAvatar(true);
    setMessage('');

    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64 = (e.target?.result as string).split(',')[1];
        const fileName = `${profile.id}_${Date.now()}.${file.name.split('.').pop()}`;

        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(`public/${fileName}`, decode(base64), {
            contentType: file.type,
          });

        if (uploadError) {
          setMessage('上传失败: ' + uploadError.message);
          setUploadingAvatar(false);
          return;
        }

        const { data: { publicUrl } } = supabase.storage
          .from('avatars')
          .getPublicUrl(`public/${fileName}`);

        const { error: updateError } = await supabase
          .from('profiles')
          .update({ avatar_url: publicUrl })
          .eq('id', profile.id);

        if (updateError) {
          setMessage('更新头像失败: ' + updateError.message);
        } else {
          setProfile({ ...profile, avatar_url: publicUrl });
          setMessage('头像上传成功！');
          setTimeout(() => setMessage(''), 2000);
        }
        setUploadingAvatar(false);
      };
      reader.readAsDataURL(file);
    } catch (err) {
      setMessage('上传失败，请重试');
      setUploadingAvatar(false);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  // 上传证书
  const handleCertificateUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;

    if (!file.type.startsWith('image/')) {
      setMessage('请上传图片文件');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage('证书图片大小不能超过5MB');
      return;
    }

    setUploadingCertificate(true);
    setMessage('');

    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64 = (e.target?.result as string).split(',')[1];
        const fileName = `${profile.id}_${Date.now()}.${file.name.split('.').pop()}`;

        const { error: uploadError } = await supabase.storage
          .from('certificates')
          .upload(`public/${fileName}`, decode(base64), {
            contentType: file.type,
          });

        if (uploadError) {
          setMessage('上传失败: ' + uploadError.message);
          setUploadingCertificate(false);
          return;
        }

        const { data: { publicUrl } } = supabase.storage
          .from('certificates')
          .getPublicUrl(`public/${fileName}`);

        setExperienceForm({ ...experienceForm, certificate_url: publicUrl });
        setMessage('证书上传成功！');
        setTimeout(() => setMessage(''), 2000);
        setUploadingCertificate(false);
      };
      reader.readAsDataURL(file);
    } catch (err) {
      setMessage('上传失败，请重试');
      setUploadingCertificate(false);
    }
  };

  // 保存参赛经历
  const handleSaveExperience = async () => {
    if (!profile) return;
    if (!experienceForm.competition_name || !experienceForm.award) {
      setMessage('请填写竞赛名称和奖项');
      return;
    }

    setSaving(true);
    setMessage('');

    if (editingExperience) {
      // 更新
      const { error } = await supabase
        .from('user_experiences')
        .update({
          competition_name: experienceForm.competition_name,
          award: experienceForm.award,
          year: experienceForm.year,
          description: experienceForm.description,
          certificate_url: experienceForm.certificate_url || null,
          updated_at: new Date().toISOString()
        })
        .eq('id', editingExperience.id);

      if (error) {
        setMessage('更新失败: ' + error.message);
      } else {
        setMessage('更新成功！');
        setShowExperienceForm(false);
        setEditingExperience(null);
        fetchExperiences();
        setTimeout(() => setMessage(''), 2000);
      }
    } else {
      // 新增
      const { error } = await supabase
        .from('user_experiences')
        .insert({
          user_id: profile.id,
          competition_name: experienceForm.competition_name,
          award: experienceForm.award,
          year: experienceForm.year,
          description: experienceForm.description,
          certificate_url: experienceForm.certificate_url || null
        });

      if (error) {
        setMessage('添加失败: ' + error.message);
      } else {
        setMessage('添加成功！');
        setShowExperienceForm(false);
        fetchExperiences();
        setTimeout(() => setMessage(''), 2000);
      }
    }
    setSaving(false);
  };

  // 删除参赛经历
  const handleDeleteExperience = async (id: string) => {
    if (!confirm('确定要删除这条参赛经历吗？')) return;

    const { error } = await supabase
      .from('user_experiences')
      .delete()
      .eq('id', id);

    if (error) {
      setMessage('删除失败: ' + error.message);
    } else {
      setExperiences(experiences.filter(e => e.id !== id));
      setMessage('删除成功！');
      setTimeout(() => setMessage(''), 2000);
    }
  };

  // 编辑参赛经历
  const startEditExperience = (exp: UserExperience) => {
    setEditingExperience(exp);
    setExperienceForm({
      competition_name: exp.competition_name,
      award: exp.award,
      year: exp.year,
      description: exp.description || '',
      certificate_url: exp.certificate_url || ''
    });
    setShowExperienceForm(true);
  };

  // 添加新参赛经历
  const startAddExperience = () => {
    setEditingExperience(null);
    setExperienceForm({
      competition_name: '',
      award: '',
      year: new Date().getFullYear().toString(),
      description: '',
      certificate_url: ''
    });
    setShowExperienceForm(true);
  };

  const navItems: { key: TabType; label: string; icon: React.ElementType }[] = [
    { key: 'profile', label: '个人资料', icon: User },
    { key: 'teams', label: '我的队伍', icon: Users },
    { key: 'applications', label: '我的申请', icon: FileText },
    { key: 'favorites', label: '我的收藏', icon: Heart }
  ];

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="text-center py-16">
          <p className="text-gray-500">请先登录</p>
          <button
            onClick={() => navigate('/login')}
            className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            去登录
          </button>
        </div>
      </div>
    );
  }

  const renderProfile = () => (
    <div className="space-y-6">
      {/* 个人资料卡片 */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-6 flex-1">
            <div className="relative">
              <img
                src={getAvatarUrl()}
                alt={profile?.username}
                className="w-24 h-24 rounded-full bg-gray-100 object-cover"
              />
              {isEditing && (
                <button
                  onClick={triggerFileInput}
                  disabled={uploadingAvatar}
                  className="absolute bottom-0 right-0 p-2 bg-blue-600 text-white rounded-full hover:bg-blue-700 disabled:opacity-50"
                >
                  {uploadingAvatar ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Camera className="w-4 h-4" />
                  )}
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </div>
            <div className="flex-1">
              {isEditing ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">昵称</label>
                    <input
                      type="text"
                      value={editForm.username || ''}
                      onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">学校</label>
                      <input
                        type="text"
                        value={editForm.school || ''}
                        onChange={(e) => setEditForm({ ...editForm, school: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900"
                        placeholder="如：武汉大学"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">校区</label>
                      <input
                        type="text"
                        value={editForm.campus || ''}
                        onChange={(e) => setEditForm({ ...editForm, campus: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900"
                        placeholder="如：珞珈山校区"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">城市</label>
                      <input
                        type="text"
                        value={editForm.city || ''}
                        onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900"
                        placeholder="如：武汉"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">年级</label>
                      <select
                        value={editForm.grade || ''}
                        onChange={(e) => setEditForm({ ...editForm, grade: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white"
                      >
                        <option value="">选择年级</option>
                        <option value="大一">大一</option>
                        <option value="大二">大二</option>
                        <option value="大三">大三</option>
                        <option value="大四">大四</option>
                        <option value="研究生">研究生</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">专业</label>
                    <input
                      type="text"
                      value={editForm.major || ''}
                      onChange={(e) => setEditForm({ ...editForm, major: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900"
                      placeholder="如：计算机科学与技术"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">个人简介</label>
                    <textarea
                      value={editForm.bio || ''}
                      onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 resize-none"
                      placeholder="介绍一下自己..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">技能标签（用逗号分隔）</label>
                    <input
                      type="text"
                      value={(editForm.skills || []).join(', ')}
                      onChange={(e) => setEditForm({ ...editForm, skills: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900"
                      placeholder="如：Python, 数据分析, React"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <h2 className="text-2xl font-bold text-gray-900">{profile?.username}</h2>
                  <div className="flex flex-wrap gap-4 mt-3 text-sm text-gray-600">
                    {profile?.school && (
                      <span className="flex items-center gap-1"><BookOpen size={16} /> {profile.school}</span>
                    )}
                    {profile?.campus && (
                      <span className="flex items-center gap-1"><MapPin size={16} /> {profile.campus}</span>
                    )}
                    {profile?.city && (
                      <span className="flex items-center gap-1"><MapPin size={16} /> {profile.city}</span>
                    )}
                    {profile?.grade && (
                      <span className="flex items-center gap-1"><Calendar size={16} /> {profile.grade}</span>
                    )}
                    {profile?.major && (
                      <span className="flex items-center gap-1"><BookOpen size={16} /> {profile.major}</span>
                    )}
                  </div>
                  {profile?.bio && (
                    <p className="mt-3 text-gray-700">{profile.bio}</p>
                  )}
                  {profile?.skills && profile.skills.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-4">
                      {profile.skills.map(skill => (
                        <span key={skill} className="px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-sm">{skill}</span>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            {isEditing ? (
              <>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  {saving ? '保存中...' : '保存'}
                </button>
                <button
                  onClick={() => {
                    setIsEditing(false);
                    setEditForm(profile);
                    setMessage('');
                  }}
                  className="flex items-center gap-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  <X className="w-4 h-4" />
                  取消
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setIsEditing(true)}
                  className="flex items-center gap-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  <Edit2 className="w-4 h-4" />
                  编辑资料
                </button>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  <LogOut className="w-4 h-4" />
                  退出登录
                </button>
              </>
            )}
          </div>
        </div>
        {message && (
          <div className={`mt-4 p-3 rounded-lg ${message.includes('成功') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
            {message}
          </div>
        )}
      </div>

      {/* 参赛经历 */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Award size={20} className="text-yellow-500" /> 参赛经历
          </h3>
          <button
            onClick={startAddExperience}
            className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            添加经历
          </button>
        </div>

        {loadingExperiences ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
          </div>
        ) : experiences.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <p>暂无参赛经历</p>
            <p className="text-sm mt-1">点击上方按钮添加你的竞赛获奖经历</p>
          </div>
        ) : (
          <div className="space-y-3">
            {experiences.map((exp) => (
              <div key={exp.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <p className="font-medium text-gray-900">{exp.competition_name}</p>
                    <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded text-xs font-medium">
                      {exp.award}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mt-1">{exp.year}年</p>
                  {exp.description && (
                    <p className="text-sm text-gray-600 mt-1">{exp.description}</p>
                  )}
                  {exp.certificate_url && (
                    <a
                      href={exp.certificate_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 mt-2"
                    >
                      <ImageIcon className="w-4 h-4" />
                      查看证书
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => startEditExperience(exp)}
                    className="p-2 text-gray-600 hover:bg-gray-200 rounded-lg"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteExperience(exp.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 添加/编辑参赛经历表单 */}
        {showExperienceForm && (
          <div className="mt-6 p-4 border border-gray-200 rounded-lg bg-gray-50">
            <h4 className="font-medium text-gray-900 mb-4">
              {editingExperience ? '编辑参赛经历' : '添加参赛经历'}
            </h4>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">竞赛名称 *</label>
                <input
                  type="text"
                  value={experienceForm.competition_name}
                  onChange={(e) => setExperienceForm({ ...experienceForm, competition_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900"
                  placeholder="如：全国大学生数学建模竞赛"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">获奖等级 *</label>
                  <select
                    value={experienceForm.award}
                    onChange={(e) => setExperienceForm({ ...experienceForm, award: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white"
                  >
                    <option value="">选择奖项</option>
                    <option value="国家级一等奖">国家级一等奖</option>
                    <option value="国家级二等奖">国家级二等奖</option>
                    <option value="国家级三等奖">国家级三等奖</option>
                    <option value="省级一等奖">省级一等奖</option>
                    <option value="省级二等奖">省级二等奖</option>
                    <option value="省级三等奖">省级三等奖</option>
                    <option value="校级一等奖">校级一等奖</option>
                    <option value="校级二等奖">校级二等奖</option>
                    <option value="校级三等奖">校级三等奖</option>
                    <option value="优秀奖">优秀奖</option>
                    <option value="参与奖">参与奖</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">年份 *</label>
                  <select
                    value={experienceForm.year}
                    onChange={(e) => setExperienceForm({ ...experienceForm, year: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white"
                  >
                    {Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - i).map(year => (
                      <option key={year} value={year.toString()}>{year}年</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">经历描述</label>
                <textarea
                  value={experienceForm.description}
                  onChange={(e) => setExperienceForm({ ...experienceForm, description: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 resize-none"
                  placeholder="简要描述你的参赛经历..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">证书图片</label>
                <div className="flex items-center gap-3">
                  <input
                    ref={certificateInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleCertificateUpload}
                    className="hidden"
                  />
                  <button
                    onClick={() => certificateInputRef.current?.click()}
                    disabled={uploadingCertificate}
                    className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
                  >
                    {uploadingCertificate ? (
                      <div className="w-4 h-4 border-2 border-gray-600 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <ImageIcon className="w-4 h-4" />
                    )}
                    {uploadingCertificate ? '上传中...' : (experienceForm.certificate_url ? '更换证书' : '上传证书')}
                  </button>
                  {experienceForm.certificate_url && (
                    <a
                      href={experienceForm.certificate_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-blue-600 hover:text-blue-700"
                    >
                      查看已上传证书
                    </a>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-1">支持 JPG、PNG 格式，最大 5MB</p>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleSaveExperience}
                  disabled={saving}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? '保存中...' : '保存'}
                </button>
                <button
                  onClick={() => {
                    setShowExperienceForm(false);
                    setEditingExperience(null);
                    setMessage('');
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  取消
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const renderTeams = () => (
    <div className="space-y-4">
      {loadingExtras && <div className="text-center py-8 text-gray-400">加载中...</div>}
      {!loadingExtras && myTeams.length === 0 && (
        <div className="bg-white rounded-xl shadow-sm p-8 text-center text-gray-400">
          <Users size={32} className="mx-auto mb-2 opacity-40" />
          <p>暂未发布过组队帖</p>
        </div>
      )}
      {myTeams.map(team => (
        <div key={team.id} className="bg-white rounded-xl shadow-sm p-5">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">{team.team_name}</h3>
              <p className="text-sm text-gray-500 mt-1">目标赛事：{team.competition_name}</p>
              <div className="flex gap-2 mt-2">
                <span className="px-2 py-1 bg-blue-50 text-blue-600 rounded text-xs">{team.work_mode}</span>
                <span className="px-2 py-1 bg-orange-50 text-orange-600 rounded text-xs">{team.urgency}</span>
              </div>
            </div>
            <span className="text-sm text-gray-500">{team.current_members}/{team.total_members}人</span>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              onClick={() => navigate(`/teams?teamId=${team.id}`)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
            >管理队伍</button>
          </div>
        </div>
      ))}
    </div>
  );

  const renderApplications = () => (
    <div className="space-y-4">
      {loadingExtras && <div className="text-center py-8 text-gray-400">加载中...</div>}
      {!loadingExtras && applications.length === 0 && (
        <div className="bg-white rounded-xl shadow-sm p-8 text-center text-gray-400">
          <FileText size={32} className="mx-auto mb-2 opacity-40" />
          <p>暂无申请记录</p>
        </div>
      )}
      {applications.map(app => (
        <div key={app.id} className="bg-white rounded-xl shadow-sm p-5">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="font-semibold text-gray-900">{app.team_posts?.team_name || '队伍已删除'}</h3>
              <p className="text-sm text-gray-500">{app.team_posts?.competition_name}</p>
              {app.message && <p className="text-xs text-gray-400 mt-1 italic">"{app.message}"</p>}
              <p className="text-xs text-gray-400 mt-1">申请时间：{new Date(app.created_at).toLocaleDateString()}</p>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
              app.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
              app.status === 'accepted' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            }`}>
              {app.status === 'pending' ? '待处理' : app.status === 'accepted' ? '已通过' : '已拒绝'}
            </span>
          </div>
        </div>
      ))}
    </div>
  );

  const renderFavorites = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-3">收藏的竞赛</h3>
        {loadingExtras && <div className="py-4 text-center text-gray-400">加载中...</div>}
        {!loadingExtras && favorites.length === 0 && (
          <div className="bg-white rounded-xl shadow-sm p-6 text-center text-gray-400">
            <Heart size={28} className="mx-auto mb-2 opacity-40" />
            <p className="text-sm">暂无收藏的竞赛</p>
          </div>
        )}
        <div className="space-y-3">
          {favorites.map(fav => (
            <div
              key={fav.id}
              className="bg-white rounded-xl shadow-sm p-4 flex justify-between items-center cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => navigate(`/competitions/${fav.competition_id}`)}
            >
              <div>
                <h4 className="font-medium text-gray-900">{fav.competitions?.name || '竞赛已删除'}</h4>
                {fav.competitions && (
                  <p className="text-sm text-gray-500">{fav.competitions.organizer} · {fav.competitions.level}</p>
                )}
              </div>
              <Heart size={20} className="text-red-500 fill-red-500 flex-shrink-0" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex gap-6">
        <aside className="w-64 flex-shrink-0">
          <div className="bg-white rounded-xl shadow-sm p-4">
            <nav className="space-y-1">
              {navItems.map(item => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    onClick={() => setActiveTab(item.key)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                      activeTab === item.key ? 'bg-blue-50 text-blue-600' : 'text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <Icon size={20} />
                    <span className="font-medium">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>
        <main className="flex-1">
          {activeTab === 'profile' && renderProfile()}
          {activeTab === 'teams' && renderTeams()}
          {activeTab === 'applications' && renderApplications()}
          {activeTab === 'favorites' && renderFavorites()}
        </main>
      </div>
    </div>
  );
}
