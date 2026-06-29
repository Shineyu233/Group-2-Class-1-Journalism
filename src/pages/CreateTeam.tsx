import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, X, AlertCircle } from 'lucide-react';
import { supabase } from '../supabase/client';
import { standardizeRole, getRoleRecommendedSkills, getStandardRoles } from '../utils/roleStandards';

interface Competition {
  id: string;
  name: string;
  team_size_limit?: number;
}

export const CreateTeam: React.FC = () => {
  const navigate = useNavigate();
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [userTeams, setUserTeams] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');

  const [formData, setFormData] = useState({
    competitionId: '',
    teamName: '',
    school: '',
    campus: '',
    city: '',
    totalMembers: 3,
    description: '',
    workMode: '线上协作' as const,
    urgency: '长期招募' as const,
    teamStage: '初始组队' as const,
  });
  const [roles, setRoles] = useState<{ role: string; skills: string[]; gradePreference: string[]; count: number }[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  // 获取竞赛列表和当前用户
  useEffect(() => {
    const fetchData = async () => {
      // 获取竞赛列表
      const { data: comps } = await supabase
        .from('competitions')
        .select('id, name, team_count');
      if (comps) {
        setCompetitions(comps.map(c => ({ ...c, team_size_limit: 3 })));
      }

      // 获取当前用户
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setCurrentUser(user);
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
    fetchData();
  }, []);

  // 获取选中竞赛的人数限制
  const selectedCompetition = competitions.find(c => c.id === formData.competitionId);
  const maxTeamSize = selectedCompetition?.team_size_limit || 10;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!currentUser) {
      navigate('/login');
      return;
    }

    // 验证竞赛ID不能为空
    if (!formData.competitionId) {
      setError('请选择或输入目标竞赛');
      return;
    }

    // 如果是选择的数据库竞赛，验证用户是否已加入该竞赛的其他队伍
    if (!formData.competitionId.startsWith('custom_')) {
      const { data: existingTeams } = await supabase
        .from('team_posts')
        .select('id')
        .eq('competition_id', formData.competitionId)
        .eq('status', 'active');

      if (existingTeams) {
        const userInCompetition = existingTeams.some(t => userTeams.includes(t.id));
        if (userInCompetition) {
          setError('您已加入该竞赛的其他队伍，不能重复加入');
          return;
        }
      }
    }

    // 验证总人数（自定义竞赛默认10人上限）
    const actualMaxTeamSize = formData.competitionId.startsWith('custom_') ? 10 : maxTeamSize;
    if (formData.totalMembers > actualMaxTeamSize) {
      setError(`该竞赛限制队伍人数最多${actualMaxTeamSize}人`);
      return;
    }

    // 验证角色描述并标准化
    const standardizedRoles = roles.map(r => ({
      ...r,
      role: standardizeRole(r.role),
      filled: false
    }));

    setLoading(true);

    // 创建队伍帖子
    const { data: post, error: postError } = await supabase
      .from('team_posts')
      .insert({
        competition_id: formData.competitionId,
        publisher_id: currentUser.id,
        team_name: formData.teamName,
        school: formData.school,
        campus: formData.campus,
        city: formData.city,
        current_members: 1, // 创建者自己
        total_members: formData.totalMembers,
        needed_roles: standardizedRoles,
        tags: selectedTags,
        urgency: formData.urgency,
        team_stage: formData.teamStage,
        work_mode: formData.workMode,
        description: formData.description,
        status: 'active',
        is_full: false
      })
      .select()
      .single();

    if (postError) {
      setError('创建队伍失败: ' + postError.message);
      setLoading(false);
      return;
    }

    // 将创建者添加为队伍成员
    const { error: memberError } = await supabase
      .from('team_members')
      .insert({
        team_id: post.id,
        user_id: currentUser.id,
        role: '队长'
      });

    if (memberError) {
      setError('添加成员失败: ' + memberError.message);
      setLoading(false);
      return;
    }

    setLoading(false);
    navigate('/teams');
  };

  const addRole = () => {
    setRoles([...roles, { role: '', skills: [], gradePreference: [], count: 1 }]);
  };

  const removeRole = (index: number) => {
    setRoles(roles.filter((_, i) => i !== index));
  };

  const toggleTag = (tag: string) => {
    setSelectedTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
  };

  const tagOptions = ['创新创业', '学科竞赛', '即将截止', '长期招募', '初始组队', '缺特定角色', '线上协作', '同校线下'];
  const gradeOptions = ['大一', '大二', '大三', '大四', '研究生', '不限'];
  const standardRoles = getStandardRoles();

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-3xl mx-auto px-4">
        <button onClick={() => navigate(-1)} className="flex items-center text-gray-600 hover:text-gray-900 mb-6">
          <ArrowLeft className="w-5 h-5 mr-1" /> 返回
        </button>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">发布组队需求</h1>

          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
              <AlertCircle className="w-5 h-5" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 关联竞赛 */}
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">目标竞赛 *</label>
              <div className="space-y-2">
                <select
                  value={formData.competitionId}
                  onChange={(e) => setFormData({ ...formData, competitionId: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 bg-white"
                >
                  <option value="" className="text-gray-900">请选择竞赛（从列表中选择）</option>
                  {competitions.map(c => (
                    <option key={c.id} value={c.id} className="text-gray-900">{c.name}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={formData.competitionId && formData.competitionId.startsWith('custom_') ? formData.competitionId.replace('custom_', '') : ''}
                  onChange={(e) => {
                    const customName = e.target.value.trim();
                    if (customName) {
                      setFormData({ ...formData, competitionId: `custom_${customName}` });
                    } else {
                      setFormData({ ...formData, competitionId: '' });
                    }
                  }}
                  placeholder="或手动输入竞赛名称（如果列表中没有）"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 placeholder-gray-400"
                />
              </div>
              {selectedCompetition && (
                <p className="text-xs text-gray-500 mt-1">
                  该竞赛限制队伍人数：最多{maxTeamSize}人
                </p>
              )}
            </div>

            {/* 队伍名称 */}
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">队伍名称 *</label>
              <input
                type="text"
                value={formData.teamName}
                onChange={(e) => setFormData({ ...formData, teamName: e.target.value })}
                placeholder="给你的队伍起个名字"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 placeholder-gray-400"
                required
              />
            </div>

            {/* 学校信息 */}
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">所在学校 *</label>
                <input
                  type="text"
                  value={formData.school}
                  onChange={(e) => setFormData({ ...formData, school: e.target.value })}
                  placeholder="如：武汉大学"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 placeholder-gray-400"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">校区</label>
                <input
                  type="text"
                  value={formData.campus}
                  onChange={(e) => setFormData({ ...formData, campus: e.target.value })}
                  placeholder="如：信息学部"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 placeholder-gray-400"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">城市 *</label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  placeholder="如：武汉"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 placeholder-gray-400"
                  required
                />
              </div>
            </div>

            {/* 招募设置 */}
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">团队总人数</label>
                <input
                  type="number"
                  min={2}
                  max={maxTeamSize}
                  value={formData.totalMembers}
                  onChange={(e) => setFormData({ ...formData, totalMembers: parseInt(e.target.value) })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                />
                <p className="text-xs text-gray-500 mt-1">最多{maxTeamSize}人</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">工作方式</label>
                <select
                  value={formData.workMode}
                  onChange={(e) => setFormData({ ...formData, workMode: e.target.value as any })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 bg-white"
                >
                  <option value="线上协作" className="text-gray-900">线上协作</option>
                  <option value="同校线下" className="text-gray-900">同校线下</option>
                  <option value="同城线下" className="text-gray-900">同城线下</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">紧急程度</label>
                <select
                  value={formData.urgency}
                  onChange={(e) => setFormData({ ...formData, urgency: e.target.value as any })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 bg-white"
                >
                  <option value="即将截止" className="text-gray-900">即将截止</option>
                  <option value="长期招募" className="text-gray-900">长期招募</option>
                </select>
              </div>
            </div>

            {/* 招募角色 */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-900">招募角色</label>
                <button type="button" onClick={addRole} className="text-blue-600 text-sm flex items-center">
                  <Plus className="w-4 h-4 mr-1" /> 添加角色
                </button>
              </div>
              {roles.map((role, index) => (
                <div key={index} className="bg-gray-50 rounded-lg p-4 mb-3">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex gap-2">
                      <select
                        value={role.role}
                        onChange={(e) => {
                          const newRoles = [...roles];
                          newRoles[index].role = e.target.value;
                          // 自动推荐技能
                          if (e.target.value) {
                            newRoles[index].skills = getRoleRecommendedSkills(e.target.value).slice(0, 3);
                          }
                          setRoles(newRoles);
                        }}
                        className="px-3 py-1 border border-gray-300 rounded text-sm text-gray-900 bg-white"
                      >
                        <option value="" className="text-gray-900">选择标准角色</option>
                        {standardRoles.map(r => <option key={r} value={r} className="text-gray-900">{r}</option>)}
                      </select>
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={role.count}
                        onChange={(e) => {
                          const newRoles = [...roles];
                          newRoles[index].count = parseInt(e.target.value) || 1;
                          setRoles(newRoles);
                        }}
                        placeholder="人数"
                        className="w-16 px-2 py-1 border border-gray-300 rounded text-sm text-gray-900"
                      />
                    </div>
                    <button type="button" onClick={() => removeRole(index)} className="text-red-500">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="text-xs text-gray-600 mb-2">推荐技能（可多选）:</div>
                  <div className="flex flex-wrap gap-2">
                    {getRoleRecommendedSkills(role.role).map(skill => (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => {
                          const newRoles = [...roles];
                          const skills = newRoles[index].skills;
                          newRoles[index].skills = skills.includes(skill) ? skills.filter(s => s !== skill) : [...skills, skill];
                          setRoles(newRoles);
                        }}
                        className={`px-2 py-1 text-xs rounded ${role.skills.includes(skill) ? 'bg-blue-500 text-white' : 'bg-white text-gray-900 border border-gray-300'}`}
                      >
                        {skill}
                      </button>
                    ))}
                  </div>
                  <div className="mt-2">
                    <div className="text-xs text-gray-600 mb-1">年级偏好:</div>
                    <div className="flex flex-wrap gap-2">
                      {gradeOptions.map(grade => (
                        <button
                          key={grade}
                          type="button"
                          onClick={() => {
                            const newRoles = [...roles];
                            const grades = newRoles[index].gradePreference;
                            newRoles[index].gradePreference = grades.includes(grade) ? grades.filter(g => g !== grade) : [...grades, grade];
                            setRoles(newRoles);
                          }}
                          className={`px-2 py-1 text-xs rounded ${role.gradePreference.includes(grade) ? 'bg-green-500 text-white' : 'bg-white text-gray-900 border border-gray-300'}`}
                        >
                          {grade}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* 标签 */}
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">标签</label>
              <div className="flex flex-wrap gap-2">
                {tagOptions.map(tag => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`px-3 py-1 text-sm rounded-full border ${selectedTags.includes(tag) ? 'bg-blue-500 text-white border-blue-500' : 'bg-white text-gray-900 border-gray-300'}`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* 项目描述 */}
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">项目想法与简介</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="介绍一下你们的项目想法、已有进展、对队友的期望..."
                rows={4}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-gray-900 placeholder-gray-400"
              />
            </div>

            {/* 提交按钮 */}
            <div className="flex gap-4 pt-4">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="flex-1 px-6 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? '发布中...' : '发布组队'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
