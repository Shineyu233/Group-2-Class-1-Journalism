import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, Trophy, Users, Calendar, ChevronRight, Clock, MapPin } from 'lucide-react';
import type { Competition, TeamPost } from '../types';

import { competitionsData } from '../data/competitions';

// 使用 competitions.ts 中的数据，保持数据结构一致
const mockCompetitions: Competition[] = competitionsData.slice(0, 6).map(c => ({
  ...c,
  // 确保兼容性字段
  description: c.background?.slice(0, 100) + '...',
  awards: c.awardLevels?.join('、'),
}));

// 保留原有mock数据作为备用
const backupCompetitions: Competition[] = [
  {
    id: '1',
    name: '全国大学生数学建模竞赛',
    organizer: '中国工业与应用数学学会',
    category: '数理科学',
    level: '国家级',
    type: '团队赛',
    grade: 'A类',
    targetSchools: ['全国高校'],
    targetRegions: ['全国'],
    targetMajors: ['数学', '计算机', '工程类'],
    targetGrades: ['本科', '研究生'],
    registrationStart: '2026-09-01',
    registrationEnd: '2026-09-15',
    competitionStart: '2026-09-18',
    competitionEnd: '2026-09-21',
    description: '全国大学生数学建模竞赛是全国高校规模最大的基础性学科竞赛',
    awards: '特等奖、一等奖、二等奖、三等奖',
    pastWorks: [],
    coverImage: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=400',
    views: 12580,
    teamCount: 342
  },
  {
    id: '2',
    name: '中国国际大学生创新大赛（互联网+）',
    organizer: '教育部',
    category: '创新创业',
    level: '国家级',
    type: '团队赛',
    grade: 'A类',
    targetSchools: ['全国高校'],
    targetRegions: ['全国'],
    targetMajors: ['不限专业'],
    targetGrades: ['本科', '研究生'],
    registrationStart: '2026-04-01',
    registrationEnd: '2026-06-30',
    competitionStart: '2026-07-01',
    competitionEnd: '2026-10-15',
    description: '中国国际大学生创新大赛是教育部主办的国家级A类赛事',
    awards: '金奖、银奖、铜奖',
    pastWorks: [],
    coverImage: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=400',
    views: 25000,
    teamCount: 800
  },
  {
    id: '3',
    name: '美国大学生数学建模竞赛',
    organizer: 'COMAP',
    category: '数理科学',
    level: '国际级',
    type: '团队赛',
    grade: 'A类',
    targetSchools: ['全球高校'],
    targetRegions: ['全球'],
    targetMajors: ['不限专业'],
    targetGrades: ['本科', '研究生'],
    registrationStart: '2026-01-15',
    registrationEnd: '2026-01-25',
    competitionStart: '2026-01-26',
    competitionEnd: '2026-01-30',
    description: '美国大学生数学建模竞赛是全球最具影响力的数学建模竞赛',
    awards: 'O奖、F奖、M奖、H奖',
    pastWorks: [],
    coverImage: 'https://images.unsplash.com/photo-1509228462048-1566aa76f0e5?w=400',
    views: 15600,
    teamCount: 89
  }
];

const mockTeams: TeamPost[] = [
  {
    id: '1',
    competitionId: '1',
    competitionName: '全国大学生数学建模竞赛',
    teamName: '数模小分队',
    school: '武汉大学',
    campus: '主校区',
    city: '武汉',
    currentMembers: 2,
    totalMembers: 3,
    neededRoles: [{ role: '建模手', skills: ['MATLAB', 'Python'], gradePreference: ['大二', '大三'], filled: false }],
    tags: ['学科竞赛', '即将截止'],
    urgency: '即将截止',
    teamStage: '缺特定角色',
    workMode: '同校线下',
    description: '已有两名成员，缺一名建模手，欢迎有MATLAB基础的同学加入',
    publisher: {
      id: '1',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=1',
      nickname: '小明',
      school: '武汉大学',
      campus: '主校区',
      city: '武汉',
      major: '数学',
      grade: '大三',
      skills: ['MATLAB', 'Python'],
      experience: [],
      bio: '热爱数学建模'
    },
    createdAt: '2026-06-08',
    applications: 3
  },
  {
    id: '2',
    competitionId: '2',
    competitionName: '中国"互联网+"大学生创新创业大赛',
    teamName: '创新先锋队',
    school: '华中科技大学',
    campus: '主校区',
    city: '武汉',
    currentMembers: 3,
    totalMembers: 5,
    neededRoles: [{ role: '前端开发', skills: ['React', 'Vue'], gradePreference: ['大二', '大三'], filled: false }],
    tags: ['创新创业', '长期招募'],
    urgency: '长期招募',
    teamStage: '缺特定角色',
    workMode: '线上协作',
    description: '项目已立项，缺前端开发同学',
    publisher: {
      id: '2',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=2',
      nickname: '小红',
      school: '华中科技大学',
      campus: '主校区',
      city: '武汉',
      major: '计算机',
      grade: '大二',
      skills: ['Java', 'Python'],
      experience: [],
      bio: '创业爱好者'
    },
    createdAt: '2026-06-07',
    applications: 5
  }
];

export const Home: React.FC = () => {
  const navigate = useNavigate();
  const [searchKeyword, setSearchKeyword] = useState('');

  const handleSearch = () => {
    navigate(`/competitions?keyword=${encodeURIComponent(searchKeyword)}`);
  };

  const getDaysLeft = (endDate: string) => {
    const days = Math.ceil((new Date(endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return days > 0 ? days : 0;
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      {/* Hero区域 */}
      <section className="relative py-20 px-4">
        <div className="max-w-6xl mx-auto text-center">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-bold text-gray-900 mb-4"
          >
            发现竞赛，找到队友
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-lg text-gray-600 mb-8"
          >
            一站式竞赛信息导航与组队匹配平台
          </motion.p>

          {/* 搜索栏 */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="max-w-2xl mx-auto mb-8"
          >
            <div className="flex bg-white rounded-full shadow-lg p-2">
              <input
                type="text"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="搜索学校、专业、地区或竞赛名称..."
                className="flex-1 px-6 py-3 outline-none text-gray-700"
              />
              <button
                onClick={handleSearch}
                className="bg-blue-600 text-white px-8 py-3 rounded-full hover:bg-blue-700 transition flex items-center gap-2"
              >
                <Search size={20} />
                搜索
              </button>
            </div>
          </motion.div>

          {/* 快捷入口 */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex justify-center gap-6"
          >
            <button
              onClick={() => navigate('/competitions')}
              className="flex items-center gap-2 bg-white px-6 py-3 rounded-xl shadow-md hover:shadow-lg transition text-gray-900"
            >
              <Trophy className="text-amber-500 flex-shrink-0" size={24} />
              <span className="font-medium text-gray-900">找竞赛</span>
            </button>
            <button
              onClick={() => navigate('/teams')}
              className="flex items-center gap-2 bg-white px-6 py-3 rounded-xl shadow-md hover:shadow-lg transition text-gray-900"
            >
              <Users className="text-blue-500 flex-shrink-0" size={24} />
              <span className="font-medium text-gray-900">找小组</span>
            </button>
          </motion.div>
        </div>
      </section>

      {/* 即将截止比赛 */}
      <section className="py-12 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Clock className="text-red-500" />
              即将截止报名
            </h2>
            <button
              onClick={() => navigate('/competitions')}
              className="text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              查看更多 <ChevronRight size={16} />
            </button>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {mockCompetitions.map((comp) => (
              <motion.div
                key={comp.id}
                whileHover={{ y: -4 }}
                onClick={() => navigate(`/competition/${comp.id}`)}
                className="bg-white rounded-xl shadow-md overflow-hidden cursor-pointer"
              >
                <div className="h-40 bg-gray-200 relative">
                  <img src={comp.coverImage} alt={comp.name} className="w-full h-full object-cover" />
                  <span className="absolute top-3 right-3 bg-red-500 text-white text-xs px-2 py-1 rounded">
                    {getDaysLeft(comp.registrationEnd)}天截止
                  </span>
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-gray-900 mb-2 line-clamp-1">{comp.name}</h3>
                  <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
                    <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-xs">{comp.grade}</span>
                    <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded text-xs">{comp.level}</span>
                  </div>
                  <p className="text-sm text-gray-500 line-clamp-2">{comp.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 最新组队需求 */}
      <section className="py-12 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Users className="text-blue-500" />
              最新组队需求
            </h2>
            <button
              onClick={() => navigate('/teams')}
              className="text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              查看更多 <ChevronRight size={16} />
            </button>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            {mockTeams.map((team) => (
              <motion.div
                key={team.id}
                whileHover={{ y: -4 }}
                onClick={() => navigate('/teams')}
                className="border border-gray-200 rounded-xl p-5 cursor-pointer hover:shadow-lg transition"
              >
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-semibold text-gray-900">{team.teamName}</h3>
                    <p className="text-sm text-gray-500">{team.competitionName}</p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded ${
                    team.urgency === '即将截止' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                  }`}>
                    {team.urgency}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-sm text-gray-500 mb-3">
                  <span className="flex items-center gap-1">
                    <MapPin size={14} /> {team.school}
                  </span>
                  <span>{team.currentMembers}/{team.totalMembers}人</span>
                </div>
                <div className="flex gap-2">
                  {team.neededRoles.map((role, idx) => (
                    <span key={idx} className="bg-amber-100 text-amber-700 text-xs px-2 py-1 rounded">
                      缺{role.role}
                    </span>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 热门竞赛推荐 */}
      <section className="py-12 px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
            <Calendar className="text-purple-500" />
            热门竞赛推荐
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {mockCompetitions.map((comp) => (
              <motion.div
                key={comp.id}
                whileHover={{ y: -4 }}
                onClick={() => navigate(`/competition/${comp.id}`)}
                className="bg-white rounded-xl shadow-md overflow-hidden cursor-pointer"
              >
                <div className="h-32 bg-gray-200">
                  <img src={comp.coverImage} alt={comp.name} className="w-full h-full object-cover" />
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-gray-900 mb-2">{comp.name}</h3>
                  <div className="flex items-center justify-between text-sm text-gray-500">
                    <span>{comp.views} 浏览</span>
                    <span>{comp.teamCount} 队伍</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
