import React, { useState, useEffect, useMemo } from 'react';
import { Search, Filter, Grid3X3, List, Calendar, Trophy, Users, MapPin, Building2, Target, School, MapPinned, Plus } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../supabase/client';
import type { Competition } from '../types';
import { competitionsData, competitionCategories, competitionLevels, competitionTypes, competitionGrades, competitionMajors, competitionGrades_list, competitionRegions } from '../data/competitions';

// 格式化日期显示
const formatDate = (dateStr: string | null | undefined): string => {
  if (!dateStr || dateStr === '待定') return '待定';
  return dateStr;
};

// ==================== 竞赛数据 ====================
const initCompetitions = (): Competition[] => competitionsData;

// 筛选选项 - 使用 competitions.ts 中导出的常量
const categories = competitionCategories;
const levels = competitionLevels;
const types = competitionTypes;
const grades = competitionGrades;
const majors = competitionMajors;
const gradeLimits = competitionGrades_list;
const regions = competitionRegions;

export function CompetitionList() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filter, setFilter] = useState<{ 
    category?: string; 
    level?: string; 
    type?: string; 
    grade?: string; 
    major?: string; 
    gradeLimit?: string;
    region?: string;
  }>({});
  const [searchKeyword, setSearchKeyword] = useState(() => searchParams.get('keyword') || '');
  const [competitions, setCompetitions] = useState<Competition[]>(initCompetitions);
  const [showSearchResults, setShowSearchResults] = useState(() => !!searchParams.get('keyword'));
  const [loading, setLoading] = useState(true);

  // URL keyword 参数变化时同步
  useEffect(() => {
    const kw = searchParams.get('keyword') || '';
    if (kw) {
      setSearchKeyword(kw);
      setShowSearchResults(true);
    }
  }, [searchParams]);

  // 从数据库加载竞赛数据
  useEffect(() => {
    const fetchCompetitions = async () => {
      setLoading(true);
      const { data: dbCompetitions, error } = await supabase
        .from('competitions')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('获取竞赛数据失败:', error);
      } else if (dbCompetitions && dbCompetitions.length > 0) {
        // 合并本地数据和数据库数据
        const mappedCompetitions = dbCompetitions.map(c => {
          // 数据库字段映射到前端字段
          const mapped: Competition = {
            id: c.id.toString(),
            name: c.name || '',
            fullName: c.full_name || c.name || '',
            organizer: c.organizer || '',
            coOrganizers: Array.isArray(c.co_organizers) ? c.co_organizers : [],
            undertaker: c.undertaker || '',
            targetGrades: Array.isArray(c.applicable_grades) ? c.applicable_grades : [],
            targetMajors: Array.isArray(c.applicable_majors) ? c.applicable_majors : [],
            targetSchools: Array.isArray(c.applicable_schools) ? c.applicable_schools : [],
            targetRegions: Array.isArray(c.applicable_regions) ? c.applicable_regions : [],
            registrationStart: c.registration_start || '',
            registrationEnd: c.registration_end || '',
            competitionStart: c.competition_start || '',
            competitionEnd: c.competition_end || '',
            preliminaryDate: c.preliminary_date || '',
            semifinalDate: c.semifinal_date || '',
            finalDate: c.final_date || '',
            type: c.type || '团队赛',
            teamSizeLimit: c.team_size_limit || 5,
            teamSizeMin: c.team_size_min || 1,
            awardLevels: Array.isArray(c.award_levels) ? c.award_levels : [],
            awardDistribution: c.award_distribution || '',
            certificateType: c.certificate_type || '',
            bonusPoints: c.bonus_points || '',
            level: c.level || '国家级',
            grade: c.grade || 'A类',
            gradeDescription: c.grade_description || '',
            category: c.category || '其他',
            tags: Array.isArray(c.tags) ? c.tags : [],
            background: c.background || c.description || '',
            process: Array.isArray(c.process) ? c.process : [],
            evaluationCriteria: Array.isArray(c.evaluation_criteria) ? c.evaluation_criteria : [],
            pastWorks: Array.isArray(c.past_works) ? c.past_works : [],
            officialWebsite: c.official_website || '',
            officialNotice: c.official_notice || '',
            pastAwardsNotice: c.past_awards_notice || '',
            activeTeamIds: Array.isArray(c.active_team_ids) ? c.active_team_ids : [],
            experienceIds: Array.isArray(c.experience_ids) ? c.experience_ids : [],
            views: c.views || 0,
            teamCount: c.team_count || 0,
            coverImage: c.cover_image || '',
            createdAt: c.created_at || '',
            updatedAt: c.updated_at || '',
            dataSource: c.data_source || '',
            completenessScore: c.completeness_score || 0,
          };
          return mapped;
        });
        setCompetitions(() => {
          const map = new Map<string, Competition>();
          [...competitionsData, ...mappedCompetitions].forEach(c => map.set(c.id, c));
          return Array.from(map.values());
        });
      }
      setLoading(false);
    };

    fetchCompetitions();
  }, []);

  // 搜索匹配逻辑
  const searchResults = useMemo(() => {
    if (!searchKeyword.trim()) return { competitions: [], teams: [] };

    const keyword = searchKeyword.toLowerCase();

    // 搜索竞赛
    const matchedCompetitions = competitions.filter(comp => {
      const matchName = comp.name?.toLowerCase().includes(keyword) || false;
      const matchOrganizer = comp.organizer?.toLowerCase().includes(keyword) || false;
      const matchSchool = Array.isArray(comp.targetSchools) && comp.targetSchools.some(s => s?.toLowerCase().includes(keyword));
      const matchRegion = Array.isArray(comp.targetRegions) && comp.targetRegions.some(r => r?.toLowerCase().includes(keyword));

      if (searchType === 'competition') return matchName || matchOrganizer;
      if (searchType === 'school') return matchSchool || matchRegion;
      return matchName || matchOrganizer || matchSchool || matchRegion;
    });

    return { competitions: matchedCompetitions, teams: [] };
  }, [searchKeyword, competitions]);

  const [searchType, setSearchType] = useState<'all' | 'competition' | 'school'>('all');

  // 筛选竞赛
  const filteredCompetitions = useMemo(() => {
    return competitions.filter(comp => {
      if (filter.category && filter.category !== '全部' && comp.category !== filter.category) return false;
      if (filter.level && filter.level !== '全部' && comp.level !== filter.level) return false;
      if (filter.type && filter.type !== '全部' && comp.type !== filter.type) return false;
      if (filter.grade && filter.grade !== '全部' && comp.grade !== filter.grade) return false;
      if (filter.major && filter.major !== '全部' && !(Array.isArray(comp.targetMajors) && comp.targetMajors.includes(filter.major))) return false;
      if (filter.gradeLimit && filter.gradeLimit !== '全部' && !(Array.isArray(comp.targetGrades) && comp.targetGrades.includes(filter.gradeLimit))) return false;
      if (filter.region && filter.region !== '全部' && !(Array.isArray(comp.targetRegions) && comp.targetRegions.includes(filter.region))) return false;
      return true;
    });
  }, [competitions, filter]);

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case 'A类': return 'bg-red-100 text-red-700 border-red-200';
      case 'B类': return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'C类': return 'bg-green-100 text-green-700 border-green-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getLevelColor = (level: string) => {
    switch (level) {
      case '国际级': return 'bg-amber-100 text-amber-700 border-amber-200';
      case '国家级': return 'bg-purple-100 text-purple-700 border-purple-200';
      case '省级': return 'bg-blue-100 text-blue-700 border-blue-200';
      case '校级': return 'bg-gray-100 text-gray-700 border-gray-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const handleSearch = () => {
    if (searchKeyword.trim()) {
      setShowSearchResults(true);
    }
  };

  const clearSearch = () => {
    setSearchKeyword('');
    setShowSearchResults(false);
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="text-center py-12">
          <div className="text-gray-500">加载中...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* 搜索栏 */}
      <div className="mb-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          {/* 搜索类型选择 */}
          <div className="flex gap-2 mb-3">
            {[
              { id: 'all', label: '全部' },
              { id: 'competition', label: '竞赛' },
              { id: 'school', label: '学校' },
            ].map((type) => (
              <button
                key={type.id}
                onClick={() => { setSearchType(type.id as any); setShowSearchResults(false); }}
                className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  searchType === type.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {type.label}
              </button>
            ))}
          </div>
          
          {/* 搜索输入框 */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder={
                searchType === 'school' 
                  ? '搜索学校名称，如：武汉大学、清华大学...' 
                  : '搜索竞赛名称、主办方...'
              }
              value={searchKeyword}
              onChange={(e) => { setSearchKeyword(e.target.value); setShowSearchResults(false); }}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full pl-12 pr-24 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex gap-2">
              {searchKeyword && (
                <button
                  onClick={clearSearch}
                  className="px-3 py-1 text-gray-400 hover:text-gray-600 text-sm"
                >
                  清除
                </button>
              )}
              <button
                onClick={handleSearch}
                className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
              >
                搜索
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 搜索结果展示 */}
      {showSearchResults && searchKeyword && (
        <div className="mb-6 bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">
              "{searchKeyword}" 的搜索结果
            </h2>
            <button
              onClick={clearSearch}
              className="text-gray-500 hover:text-gray-700 text-sm"
            >
              返回全部
            </button>
          </div>
          
          {/* 相关竞赛 */}
          {(searchType === 'all' || searchType === 'competition' || searchType === 'school') && searchResults.competitions.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-medium text-gray-500 mb-3 flex items-center gap-2">
                <Trophy className="w-4 h-4" />
                相关竞赛 ({searchResults.competitions.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {searchResults.competitions.slice(0, 4).map(comp => (
                  <Link
                    key={comp.id}
                    to={`/competition/${comp.id}`}
                    className="flex gap-4 p-4 border border-gray-100 rounded-xl hover:shadow-md transition-shadow"
                  >
                    <div className="w-20 h-20 bg-gray-100 rounded-lg flex-shrink-0 overflow-hidden">
                      <img src={comp.coverImage} alt={comp.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${getLevelColor(comp.level)}`}>
                          {comp.level}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${getGradeColor(comp.grade)}`}>
                          {comp.grade}
                        </span>
                      </div>
                      <h4 className="font-medium text-gray-900 line-clamp-1">{comp.name}</h4>
                      <p className="text-sm text-gray-500">{comp.organizer}</p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                        <span className="flex items-center gap-1">
                          <School className="w-3 h-3" />
                          {comp.targetSchools[0]}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPinned className="w-3 h-3" />
                          {comp.targetRegions[0]}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
          
          {searchResults.competitions.length === 0 && (
            <div className="text-center py-12">
              <Search className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">未找到相关结果</p>
              <p className="text-gray-400 text-sm mt-2">尝试更换关键词或搜索类型</p>
            </div>
          )}
        </div>
      )}

      <div className="flex gap-6">
        {/* 左侧筛选栏 */}
        <div className="w-64 flex-shrink-0">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-100">
              <Filter className="w-4 h-4 text-gray-600" />
              <span className="font-medium text-gray-800">筛选条件</span>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">学科门类</label>
                <select
                  value={filter.category || '全部'}
                  onChange={(e) => setFilter({ ...filter, category: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">适用专业</label>
                <select
                  value={filter.major || '全部'}
                  onChange={(e) => setFilter({ ...filter, major: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {majors.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">参赛年级</label>
                <select
                  value={filter.gradeLimit || '全部'}
                  onChange={(e) => setFilter({ ...filter, gradeLimit: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {gradeLimits.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">地区</label>
                <select
                  value={filter.region || '全部'}
                  onChange={(e) => setFilter({ ...filter, region: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {regions.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">含金量评级</label>
                <select
                  value={filter.grade || '全部'}
                  onChange={(e) => setFilter({ ...filter, grade: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {grades.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">参赛形式</label>
                <select
                  value={filter.type || '全部'}
                  onChange={(e) => setFilter({ ...filter, type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {types.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">竞赛级别</label>
                <select
                  value={filter.level || '全部'}
                  onChange={(e) => setFilter({ ...filter, level: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {levels.map(l => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* 右侧内容区 */}
        <div className="flex-1">
          {/* 工具栏 */}
          <div className="flex items-center justify-between mb-4">
            <span className="text-gray-600 text-sm">共 {filteredCompetitions.length} 个竞赛</span>
            <div className="flex items-center gap-2">
              <Link
                to="/create-competition"
                className="flex items-center gap-1 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-4 h-4" />
                发布竞赛
              </Link>
              <div className="flex items-center gap-2 bg-white rounded-lg border border-gray-200 p-1">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 rounded ${viewMode === 'grid' ? 'bg-blue-50 text-blue-600' : 'text-gray-500'}`}
                >
                  <Grid3X3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 rounded ${viewMode === 'list' ? 'bg-blue-50 text-blue-600' : 'text-gray-500'}`}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* 竞赛列表 */}
          <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 gap-4' : 'space-y-3'}>
            {filteredCompetitions.map(comp => (
              <Link
                key={comp.id}
                to={`/competition/${comp.id}`}
                className={`bg-white rounded-xl border border-gray-100 hover:shadow-lg transition-shadow ${
                  viewMode === 'list' ? 'flex gap-4 p-4' : 'block overflow-hidden'
                }`}
              >
                {viewMode === 'grid' ? (
                  <>
                    <div className="h-40 bg-gray-100 relative">
                      <img src={comp.coverImage} alt={comp.name} className="w-full h-full object-cover" />
                      <div className="absolute top-3 left-3 flex gap-2">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getGradeColor(comp.grade)}`}>
                          {comp.grade}
                        </span>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getLevelColor(comp.level)}`}>
                          {comp.level}
                        </span>
                      </div>
                    </div>
                    <div className="p-4">
                      <h3 className="font-semibold text-gray-800 mb-2 line-clamp-1">{comp.name}</h3>
                      <p className="text-sm text-gray-500 mb-3 flex items-center gap-1">
                        <Building2 className="w-3 h-3" />
                        {comp.organizer}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          报名截止: {formatDate(comp.registrationEnd)}
                        </span>
                        <span className="flex items-center gap-1">
                          {comp.type === '团队赛' ? <Users className="w-3 h-3" /> : <Trophy className="w-3 h-3" />}
                          {comp.type}
                        </span>
                      </div>
                      {comp.completenessScore && comp.completenessScore < 80 && (
                        <div className="mt-2 flex items-center gap-1 text-xs text-amber-600">
                          <Target className="w-3 h-3" />
                          信息完整度 {comp.completenessScore}%
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="w-32 h-24 bg-gray-100 rounded-lg flex-shrink-0 relative overflow-hidden">
                      <img src={comp.coverImage} alt={comp.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold text-gray-900 line-clamp-1">{comp.name}</h3>
                        <div className="flex gap-1 flex-shrink-0">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${getGradeColor(comp.grade)}`}>
                            {comp.grade}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${getLevelColor(comp.level)}`}>
                            {comp.level}
                          </span>
                        </div>
                      </div>
                      <p className="text-sm text-gray-500 mt-1 flex items-center gap-1">
                        <Building2 className="w-3 h-3" />
                        {comp.organizer}
                      </p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          报名: {formatDate(comp.registrationStart)} 至 {formatDate(comp.registrationEnd)}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {comp.targetRegions[0]}
                        </span>
                        <span className="flex items-center gap-1">
                          {comp.type === '团队赛' ? <Users className="w-3 h-3" /> : <Trophy className="w-3 h-3" />}
                          {comp.type}
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </Link>
            ))}
          </div>

          {filteredCompetitions.length === 0 && (
            <div className="text-center py-12">
              <Trophy className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">没有找到符合条件的竞赛</p>
              <button
                onClick={() => { setFilter({}); setSearchKeyword(''); }}
                className="mt-4 text-blue-600 hover:underline"
              >
                清除筛选条件
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
