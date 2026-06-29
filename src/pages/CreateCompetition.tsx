import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, X, AlertCircle, Building2, Upload } from 'lucide-react';
import { supabase } from '../supabase/client';

export const CreateCompetition: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [currentStep, setCurrentStep] = useState(1);

  // 基本信息
  const [basicInfo, setBasicInfo] = useState({
    name: '',
    fullName: '',
    organizer: '',
    coOrganizers: [] as string[],
    undertaker: '',
    category: '信息技术',
    level: '国家级',
    type: '团队赛',
  });

  // 参赛要求
  const [requirements, setRequirements] = useState({
    targetGrades: [] as string[],
    targetMajors: [] as string[],
    targetSchools: ['全国高校'],
    targetRegions: ['全国'],
    teamSizeMin: 1,
    teamSizeLimit: 3,
  });

  // 时间安排
  const [schedule, setSchedule] = useState({
    registrationStart: '',
    registrationEnd: '',
    competitionStart: '',
    competitionEnd: '',
  });

  // 奖项设置
  const [awards, setAwards] = useState({
    awardLevels: [] as string[],
    awardDistribution: '',
    prizeMoney: '',
    certificateType: '',
    bonusPoints: '',
  });

  // 详细介绍
  const [details, setDetails] = useState({
    background: '',
    description: '',
    officialWebsite: '',
    officialNotice: '',
  });

  // 流程步骤
  const [process, setProcess] = useState<{ step: number; name: string; description: string; deadline: string }[]>([]);

  const gradeOptions = ['大一', '大二', '大三', '大四', '研究生'];
  const majorOptions = ['不限专业', '计算机', '软件工程', '数学', '电子信息', '机械工程', '自动化', '经济学', '管理学', '设计类'];
  const categoryOptions = ['数理科学', '信息技术', '语言文学', '创新创业', '艺术设计', '社会科学'];
  const levelOptions = ['国际级', '国家级', '省级'];
  const typeOptions = ['个人赛', '团队赛'];

  const handleSubmit = async () => {
    setError('');
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setError('请先登录');
        setLoading(false);
        return;
      }

      // 获取用户信息
      const { data: profile } = await supabase
        .from('profiles')
        .select('school, is_official')
        .eq('id', user.id)
        .single();

      // 创建竞赛
      const { data: competition, error: compError } = await supabase
        .from('competitions')
        .insert({
          name: basicInfo.name,
          full_name: basicInfo.fullName || basicInfo.name,
          organizer: basicInfo.organizer,
          co_organizers: basicInfo.coOrganizers,
          undertaker: basicInfo.undertaker,
          category: basicInfo.category,
          level: basicInfo.level,
          type: basicInfo.type,
          target_grades: requirements.targetGrades,
          target_majors: requirements.targetMajors,
          target_schools: requirements.targetSchools,
          target_regions: requirements.targetRegions,
          team_size_min: requirements.teamSizeMin,
          team_size_limit: requirements.teamSizeLimit,
          registration_start: schedule.registrationStart,
          registration_end: schedule.registrationEnd,
          competition_start: schedule.competitionStart,
          competition_end: schedule.competitionEnd,
          award_levels: awards.awardLevels,
          award_distribution: awards.awardDistribution,
          prize_money: awards.prizeMoney,
          certificate_type: awards.certificateType,
          bonus_points: awards.bonusPoints,
          background: details.background,
          description: details.description,
          official_website: details.officialWebsite,
          official_notice: details.officialNotice,
          process: process,
          publisher_id: user.id,
          publisher_type: profile?.is_official ? 'official' : 'organization',
          status: 'pending',
          views: 0,
          team_count: 0,
        })
        .select()
        .single();

      if (compError) {
        setError('发布失败: ' + compError.message);
        setLoading(false);
        return;
      }

      setLoading(false);
      navigate('/competitions');
    } catch (err) {
      setError('发布失败，请重试');
      setLoading(false);
    }
  };

  const addProcessStep = () => {
    setProcess([...process, { step: process.length + 1, name: '', description: '', deadline: '' }]);
  };

  const removeProcessStep = (index: number) => {
    setProcess(process.filter((_, i) => i !== index).map((p, i) => ({ ...p, step: i + 1 })));
  };

  const renderStep1 = () => (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold text-gray-900">基本信息</h2>
      
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">竞赛名称 *</label>
        <input
          type="text"
          value={basicInfo.name}
          onChange={(e) => setBasicInfo({ ...basicInfo, name: e.target.value })}
          placeholder="如：全国大学生数学建模竞赛"
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">全称（选填）</label>
        <input
          type="text"
          value={basicInfo.fullName}
          onChange={(e) => setBasicInfo({ ...basicInfo, fullName: e.target.value })}
          placeholder="竞赛完整名称"
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">主办单位 *</label>
        <input
          type="text"
          value={basicInfo.organizer}
          onChange={(e) => setBasicInfo({ ...basicInfo, organizer: e.target.value })}
          placeholder="如：中国工业与应用数学学会"
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">承办单位</label>
        <input
          type="text"
          value={basicInfo.undertaker}
          onChange={(e) => setBasicInfo({ ...basicInfo, undertaker: e.target.value })}
          placeholder="如：各赛区组委会"
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">学科门类</label>
          <select
            value={basicInfo.category}
            onChange={(e) => setBasicInfo({ ...basicInfo, category: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            {categoryOptions.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">竞赛级别</label>
          <select
            value={basicInfo.level}
            onChange={(e) => setBasicInfo({ ...basicInfo, level: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            {levelOptions.map(l => <option key={l} value={l}>{l}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">参赛形式</label>
          <select
            value={basicInfo.type}
            onChange={(e) => setBasicInfo({ ...basicInfo, type: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            {typeOptions.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold text-gray-900">参赛要求</h2>
      
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">适用年级</label>
        <div className="flex flex-wrap gap-2">
          {gradeOptions.map(grade => (
            <button
              key={grade}
              type="button"
              onClick={() => {
                const grades = requirements.targetGrades;
                setRequirements({
                  ...requirements,
                  targetGrades: grades.includes(grade) ? grades.filter(g => g !== grade) : [...grades, grade]
                });
              }}
              className={`px-3 py-1 text-sm rounded-full border ${
                requirements.targetGrades.includes(grade)
                  ? 'bg-blue-500 text-white border-blue-500'
                  : 'bg-white text-gray-600 border-gray-300'
              }`}
            >
              {grade}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">适用专业</label>
        <div className="flex flex-wrap gap-2">
          {majorOptions.map(major => (
            <button
              key={major}
              type="button"
              onClick={() => {
                const majors = requirements.targetMajors;
                setRequirements({
                  ...requirements,
                  targetMajors: majors.includes(major) ? majors.filter(m => m !== major) : [...majors, major]
                });
              }}
              className={`px-3 py-1 text-sm rounded-full border ${
                requirements.targetMajors.includes(major)
                  ? 'bg-blue-500 text-white border-blue-500'
                  : 'bg-white text-gray-600 border-gray-300'
              }`}
            >
              {major}
            </button>
          ))}
        </div>
      </div>

      {basicInfo.type === '团队赛' && (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">最少人数</label>
            <input
              type="number"
              min={1}
              max={10}
              value={requirements.teamSizeMin}
              onChange={(e) => setRequirements({ ...requirements, teamSizeMin: parseInt(e.target.value) })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">最多人数</label>
            <input
              type="number"
              min={1}
              max={10}
              value={requirements.teamSizeLimit}
              onChange={(e) => setRequirements({ ...requirements, teamSizeLimit: parseInt(e.target.value) })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      )}
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold text-gray-900">时间安排</h2>
      
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">报名开始</label>
          <input
            type="date"
            value={schedule.registrationStart}
            onChange={(e) => setSchedule({ ...schedule, registrationStart: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">报名截止</label>
          <input
            type="date"
            value={schedule.registrationEnd}
            onChange={(e) => setSchedule({ ...schedule, registrationEnd: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">比赛开始</label>
          <input
            type="date"
            value={schedule.competitionStart}
            onChange={(e) => setSchedule({ ...schedule, competitionStart: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">比赛结束</label>
          <input
            type="date"
            value={schedule.competitionEnd}
            onChange={(e) => setSchedule({ ...schedule, competitionEnd: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>
    </div>
  );

  const renderStep4 = () => (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold text-gray-900">详细介绍</h2>
      
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">竞赛背景</label>
        <textarea
          value={details.background}
          onChange={(e) => setDetails({ ...details, background: e.target.value })}
          placeholder="介绍竞赛的历史、目的和意义..."
          rows={3}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 resize-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">竞赛说明</label>
        <textarea
          value={details.description}
          onChange={(e) => setDetails({ ...details, description: e.target.value })}
          placeholder="详细介绍竞赛内容、形式、评审标准等..."
          rows={4}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 resize-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">官网链接</label>
        <input
          type="url"
          value={details.officialWebsite}
          onChange={(e) => setDetails({ ...details, officialWebsite: e.target.value })}
          placeholder="https://..."
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">通知公告链接</label>
        <input
          type="url"
          value={details.officialNotice}
          onChange={(e) => setDetails({ ...details, officialNotice: e.target.value })}
          placeholder="https://..."
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
        />
      </div>
    </div>
  );

  const steps = [
    { id: 1, name: '基本信息', render: renderStep1 },
    { id: 2, name: '参赛要求', render: renderStep2 },
    { id: 3, name: '时间安排', render: renderStep3 },
    { id: 4, name: '详细介绍', render: renderStep4 },
  ];

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-3xl mx-auto px-4">
        <button onClick={() => navigate(-1)} className="flex items-center text-gray-600 hover:text-gray-900 mb-6">
          <ArrowLeft className="w-5 h-5 mr-1" /> 返回
        </button>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center gap-3 mb-6">
            <Building2 className="w-6 h-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-900">发布竞赛</h1>
          </div>

          <p className="text-gray-500 text-sm mb-6">
            学校、组织或社会团体可以在此发布竞赛信息。提交后需审核通过方可展示。
          </p>

          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
              <AlertCircle className="w-5 h-5" />
              {error}
            </div>
          )}

          {/* 步骤指示器 */}
          <div className="flex items-center gap-2 mb-6">
            {steps.map((step, index) => (
              <React.Fragment key={step.id}>
                <button
                  onClick={() => setCurrentStep(step.id)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium ${
                    currentStep === step.id
                      ? 'bg-blue-600 text-white'
                      : currentStep > step.id
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {step.id}. {step.name}
                </button>
                {index < steps.length - 1 && <div className="w-8 h-px bg-gray-300" />}
              </React.Fragment>
            ))}
          </div>

          {/* 表单内容 */}
          <div className="mb-6">
            {steps[currentStep - 1].render()}
          </div>

          {/* 按钮 */}
          <div className="flex gap-4 pt-4 border-t">
            {currentStep > 1 && (
              <button
                type="button"
                onClick={() => setCurrentStep(currentStep - 1)}
                className="flex-1 px-6 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                上一步
              </button>
            )}
            {currentStep < steps.length ? (
              <button
                type="button"
                onClick={() => setCurrentStep(currentStep + 1)}
                className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                下一步
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={loading}
                className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                {loading ? '提交中...' : '提交审核'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
