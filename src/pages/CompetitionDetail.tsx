import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar, Users, Trophy, Building2, Clock, MapPin, ChevronLeft,
  MessageCircle, ExternalLink, FileText, Award, GraduationCap,
  Target, Info, Link2, BookOpen, Star, AlertCircle, Plus,
  ChevronRight, Share2, Heart, Eye, UserPlus, Lightbulb, Globe
} from 'lucide-react';
import { supabase, getSupabaseUrl } from '../supabase/client';
import { competitionsData } from '../data/competitions';
import type { Competition, TeamPost, Experience, PastWork } from '../types';

// ==================== 完整Mock数据 ====================

// 国家级竞赛示例（数据完整）
const mockCompetitionFull: Competition = {
  id: '1',
  fullName: '全国大学生数学建模竞赛',
  name: '全国大学生数学建模竞赛',
  organizer: '中国工业与应用数学学会',
  coOrganizers: ['教育部高等教育司', '全国大学生数学建模竞赛组委会'],
  undertaker: '各赛区组委会',
  targetGrades: ['本科', '研究生'],
  targetMajors: ['不限专业', '数学', '计算机', '工程类'],
  targetSchools: ['全国高校'],
  targetRegions: ['全国'],
  registrationStart: '2026-09-01',
  registrationEnd: '2026-09-09',
  preliminaryDate: '2026-09-10',
  semifinalDate: '2026-10-15',
  finalDate: '2026-11-20',
  competitionStart: '2026-09-10',
  competitionEnd: '2026-09-13',
  type: '团队赛',
  teamSizeLimit: 3,
  teamSizeMin: 3,
  awardLevels: ['特等奖（高教社杯）', '一等奖', '二等奖', '三等奖', '成功参赛奖'],
  awardDistribution: '国家级一等奖约1.5%，二等奖约6.5%；省级奖项比例由赛区确定',
  prizeMoney: '高教社杯奖金10000元，一等奖团队奖金2000元',
  certificateType: '国家级获奖证书',
  bonusPoints: '综测加分：国家级一等奖+3分，二等奖+2分，三等奖+1分；省级奖项按学校规定',
  level: '国家级',
  grade: 'A类',
  gradeDescription: '教育部认可的全国性A类学科竞赛，具有极高的学术认可度和社会影响力',
  category: '学科竞赛',
  tags: ['数学建模', 'MATLAB', 'Python', '数据分析'],
  background: '全国大学生数学建模竞赛创办于1992年，每年一届，目前已成为全国高校规模最大的基础性学科竞赛，也是世界上规模最大的数学建模竞赛。竞赛旨在培养学生的创新意识及运用数学方法和计算机技术解决实际问题的能力。竞赛面向全国高等院校的学生，不分专业，每年举办一次。',
  process: [
    { step: 1, name: '报名注册', description: '通过学校统一组织或赛区官网进行报名，每队3人，可跨校组队', deadline: '2026-09-15' },
    { step: 2, name: '赛前培训', description: '各赛区组织赛前培训，包括数学建模方法、论文写作规范等', deadline: '2026-09-18' },
    { step: 3, name: '正式比赛', description: '连续72小时完成建模、求解、验证和论文撰写', deadline: '2026-09-19 至 2026-09-22' },
    { step: 4, name: '论文提交', description: '按规定格式提交电子版论文和支撑材料', deadline: '2026-09-22 20:00' },
    { step: 5, name: '赛区评审', description: '各赛区组织专家评审，推荐国家级奖项候选队', deadline: '2026-10-15' },
    { step: 6, name: '全国评审', description: '全国组委会组织专家进行最终评审，确定获奖名单', deadline: '2026-11-20' }
  ],
  evaluationCriteria: [
    { name: '模型假设的合理性', weight: 15, description: '假设条件是否符合实际，是否必要且充分' },
    { name: '模型建立的正确性', weight: 25, description: '数学模型是否正确反映问题本质' },
    { name: '模型求解的准确性', weight: 20, description: '算法设计是否合理，计算结果是否准确' },
    { name: '结果分析的深入性', weight: 20, description: '对结果的解释、验证和敏感性分析' },
    { name: '论文写作的规范性', weight: 20, description: '结构完整、逻辑清晰、表达准确' }
  ],
  pastWorks: [
    {
      id: 'pw1',
      competitionId: '1',
      year: '2023',
      workName: '基于深度学习的城市交通拥堵预测与优化模型',
      teamName: '智行未来队',
      awardLevel: '国家级一等奖',
      description: '该作品针对城市交通拥堵问题，构建了基于LSTM神经网络的交通流量预测模型，并结合遗传算法提出动态信号灯配时优化方案。模型在真实数据集上验证，预测准确率达到92%以上，为智慧交通建设提供了有效解决方案。',
      teamMembers: ['张明', '李华', '王芳'],
      school: '清华大学',
      showcaseUrl: 'https://example.com/showcase/2023/1'
    },
    {
      id: 'pw2',
      competitionId: '1',
      year: '2023',
      workName: '基于多目标优化的可再生能源电力调度模型',
      teamName: '绿能先锋',
      awardLevel: '国家级二等奖',
      description: '作品建立了风光储联合发电系统的多目标优化调度模型，综合考虑经济性、可靠性和环保性，采用NSGA-II算法求解帕累托最优解集，为新能源电力系统规划提供了决策支持。',
      teamMembers: ['陈强', '刘洋', '赵敏'],
      school: '浙江大学',
      showcaseUrl: 'https://example.com/showcase/2023/2'
    },
    {
      id: 'pw3',
      competitionId: '1',
      year: '2022',
      workName: '基于图神经网络的社交网络舆情传播模型',
      teamName: '数据洞察者',
      awardLevel: '国家级一等奖（高教社杯提名）',
      description: '该作品创新性地将图神经网络应用于舆情传播建模，提出了融合用户影响力、内容情感和传播路径的综合预测模型，在多个真实社交网络数据集上取得了优异的预测效果。',
      teamMembers: ['孙伟', '周婷', '吴磊'],
      school: '北京大学',
      showcaseUrl: 'https://example.com/showcase/2022/1'
    }
  ],
  officialWebsite: 'https://www.mcm.edu.cn',
  officialNotice: 'https://www.mcm.edu.cn/notice/2026',
  pastAwardsNotice: 'https://www.mcm.edu.cn/awards/history',
  activeTeamIds: ['t1', 't2'],
  experienceIds: ['e1', 'e2'],
  views: 12580,
  teamCount: 342,
  coverImage: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=800',
  createdAt: '2026-01-01',
  updatedAt: '2026-09-01',
  dataSource: '官网公开信息',
  completenessScore: 95
};

// 校级竞赛示例（部分数据缺失，用于展示占位提示）
const mockCompetitionSchool: Competition = {
  id: '2',
  fullName: '第十届"创新杯"大学生课外学术科技作品竞赛',
  name: '"创新杯"科技作品竞赛',
  organizer: '校团委',
  coOrganizers: ['教务处', '科技处'],
  undertaker: '校学生会科技部',
  targetGrades: ['大一', '大二', '大三', '大四', '研究生'],
  targetMajors: ['不限专业'],
  targetSchools: ['本校'],
  targetRegions: ['本校'],
  registrationStart: '2026-10-01',
  registrationEnd: '2026-10-31',
  competitionStart: '2026-11-01',
  competitionEnd: '2026-12-15',
  type: '团队赛',
  teamSizeLimit: 5,
  teamSizeMin: 1,
  awardLevels: ['特等奖', '一等奖', '二等奖', '三等奖'],
  awardDistribution: '按参赛作品数量比例评选',
  certificateType: '校级获奖证书',
  bonusPoints: '综测加分按学校规定执行',
  level: '校级',
  grade: 'C类',
  gradeDescription: '校级品牌赛事，是选拔优秀项目参加省级、国家级竞赛的重要平台',
  category: '创新创业',
  tags: ['科技创新', '学术研究', '发明创造'],
  background: '为培养大学生的创新精神和实践能力，选拔优秀作品参加"挑战杯"等高水平竞赛，学校每年举办"创新杯"大学生课外学术科技作品竞赛。',
  process: [
    { step: 1, name: '报名提交', description: '提交作品申报书和作品材料', deadline: '2026-10-31' },
    { step: 2, name: '初赛评审', description: '专家评审组进行材料评审', deadline: '2026-11-15' },
    { step: 3, name: '决赛答辩', description: '入围团队进行现场答辩展示', deadline: '2026-12-15' }
  ],
  evaluationCriteria: [
    { name: '创新性', weight: 30, description: '作品的新颖程度和独创性' },
    { name: '科学性', weight: 25, description: '理论依据的科学性和技术路线的可行性' },
    { name: '实用性', weight: 25, description: '作品的实用价值和应用前景' },
    { name: '展示效果', weight: 20, description: '答辩表现和材料制作质量' }
  ],
  pastWorks: [], // 空数组，测试占位提示
  officialWebsite: '', // 空值，测试占位提示
  officialNotice: 'https://jwxt.example.edu.cn/notice/2026',
  pastAwardsNotice: '', // 空值，测试占位提示
  activeTeamIds: ['t3'],
  experienceIds: [],
  views: 2560,
  teamCount: 45,
  coverImage: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800',
  createdAt: '2026-09-01',
  updatedAt: '2026-09-15',
  dataSource: '教务处公告',
  completenessScore: 65
};

// 省级竞赛示例
const mockCompetitionProvincial: Competition = {
  id: '3',
  fullName: '湖北省大学生电子设计竞赛',
  name: '湖北省电子设计竞赛',
  organizer: '湖北省教育厅',
  coOrganizers: ['湖北省大学生电子设计竞赛组委会'],
  targetGrades: ['本科', '专科'],
  targetMajors: ['电子信息', '通信工程', '自动化', '电气工程'],
  targetSchools: ['湖北省内高校'],
  targetRegions: ['湖北省'],
  registrationStart: '2026-06-01',
  registrationEnd: '2026-06-20',
  preliminaryDate: '2026-07-15',
  finalDate: '2026-08-20',
  competitionStart: '2026-07-15',
  competitionEnd: '2026-07-18',
  type: '团队赛',
  teamSizeLimit: 3,
  teamSizeMin: 2,
  awardLevels: ['一等奖', '二等奖', '三等奖'],
  awardDistribution: '一等奖10%，二等奖20%，三等奖30%',
  certificateType: '省级获奖证书',
  bonusPoints: '省级一等奖综测+2分，二等奖+1.5分，三等奖+1分',
  level: '省级',
  grade: 'B类',
  gradeDescription: '湖北省教育厅主办的高水平学科竞赛，是选拔参加全国大学生电子设计竞赛的重要平台',
  category: '学科竞赛',
  tags: ['电子设计', '嵌入式', '电路设计'],
  background: '湖北省大学生电子设计竞赛是面向全省高校电子信息类专业学生的重要学科竞赛，旨在培养学生的电子设计能力和工程实践能力。',
  process: [
    { step: 1, name: '报名组队', description: '2-3人组队报名', deadline: '2026-06-20' },
    { step: 2, name: '赛前准备', description: '领取器件清单，准备开发环境', deadline: '2026-07-10' },
    { step: 3, name: '现场比赛', description: '4天3夜封闭式设计制作', deadline: '2026-07-15 至 2026-07-18' },
    { step: 4, name: '作品测试', description: '现场测试验收', deadline: '2026-07-18' },
    { step: 5, name: '综合测评', description: '入围队参加综合测评', deadline: '2026-08-20' }
  ],
  evaluationCriteria: [
    { name: '功能完成度', weight: 40, description: '作品实现题目要求的功能指标' },
    { name: '技术指标', weight: 30, description: '性能参数达到设计要求' },
    { name: '创新性', weight: 20, description: '设计思路和实现方法的创新程度' },
    { name: '文档规范', weight: 10, description: '设计报告的质量' }
  ],
  pastWorks: [
    {
      id: 'pw4',
      competitionId: '3',
      year: '2023',
      workName: '基于FPGA的智能交通信号控制系统',
      teamName: '电子先锋',
      awardLevel: '省级一等奖',
      description: '采用FPGA实现自适应交通信号控制，可根据车流量动态调整配时方案。',
      teamMembers: ['张三', '李四'],
      school: '华中科技大学'
    }
  ],
  officialWebsite: 'http://www.nuedc.com.cn',
  officialNotice: 'http://www.nuedc.com.cn/notice',
  pastAwardsNotice: 'http://www.nuedc.com.cn/awards',
  activeTeamIds: ['t4'],
  experienceIds: ['e3'],
  views: 5680,
  teamCount: 128,
  coverImage: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800',
  createdAt: '2026-05-01',
  updatedAt: '2026-06-01',
  dataSource: '官网公开信息',
  completenessScore: 88
};

const mockTeams: TeamPost[] = [
  {
    id: 't1',
    competitionId: '1',
    competitionName: '全国大学生数学建模竞赛',
    teamName: '数模小分队',
    school: '武汉大学',
    campus: '主校区',
    city: '武汉',
    currentMembers: 2,
    totalMembers: 3,
    neededRoles: [{ role: '建模手', skills: ['MATLAB', 'Python'], gradePreference: ['大二', '大三'], filled: false, count: 1 }],
    tags: ['数学建模', '编程'],
    urgency: '即将截止',
    teamStage: '缺特定角色',
    workMode: '同校线下',
    description: '已有两名成员，缺一位擅长建模的同学',
    roleGaps: '缺建模手1人',
    publisher: { id: 'u1', avatar: '', nickname: '小明', school: '武汉大学', campus: '主校区', city: '武汉', major: '数学', grade: '大三', skills: ['MATLAB'], experience: [], bio: '' },
    createdAt: '2026-09-10',
    applications: 5
  },
  {
    id: 't2',
    competitionId: '1',
    competitionName: '全国大学生数学建模竞赛',
    teamName: '数据驱动队',
    school: '华中科技大学',
    campus: '主校区',
    city: '武汉',
    currentMembers: 1,
    totalMembers: 3,
    neededRoles: [
      { role: '编程手', skills: ['Python', 'R'], gradePreference: ['大二', '大三'], filled: false, count: 1 },
      { role: '论文手', skills: ['LaTeX', 'Word'], gradePreference: ['不限'], filled: false, count: 1 }
    ],
    tags: ['数据分析', '机器学习'],
    urgency: '紧急招募',
    teamStage: '初始组队',
    workMode: '混合模式',
    description: '队长是计算机专业，擅长编程和算法，寻找建模和论文写作队友',
    roleGaps: '缺编程手1人、论文手1人',
    publisher: { id: 'u2', avatar: '', nickname: '程序猿', school: '华中科技大学', campus: '主校区', city: '武汉', major: '计算机', grade: '大二', skills: ['Python', 'C++'], experience: [], bio: '' },
    createdAt: '2026-09-08',
    applications: 12
  },
  {
    id: 't3',
    competitionId: '2',
    competitionName: '"创新杯"科技作品竞赛',
    teamName: '创新工作室',
    school: '本校',
    campus: '主校区',
    city: '武汉',
    currentMembers: 3,
    totalMembers: 5,
    neededRoles: [{ role: '硬件设计', skills: ['PCB设计', '单片机'], gradePreference: ['大二', '大三'], filled: false, count: 2 }],
    tags: ['智能硬件', '物联网'],
    urgency: '长期招募',
    teamStage: '缺特定角色',
    workMode: '同校线下',
    description: '已有软件和设计成员，寻找硬件开发队友',
    roleGaps: '缺硬件设计2人',
    publisher: { id: 'u3', avatar: '', nickname: '创客', school: '本校', campus: '主校区', city: '武汉', major: '自动化', grade: '大三', skills: ['Arduino'], experience: [], bio: '' },
    createdAt: '2026-09-20',
    applications: 3
  },
  // 西北民族大学挑战杯组队数据
  {
    id: 't7',
    competitionId: '9',
    competitionName: '"挑战杯"学术科技作品竞赛',
    teamName: '民大创新队',
    school: '西北民族大学',
    campus: '本部',
    city: '兰州',
    currentMembers: 2,
    totalMembers: 4,
    neededRoles: [
      { role: '技术开发', skills: ['React', 'Node.js'], gradePreference: ['大二', '大三'], filled: false, count: 1 },
      { role: '文案撰写', skills: ['文案', 'PPT'], gradePreference: ['不限'], filled: false, count: 1 }
    ],
    tags: ['Web开发', '创新创业'],
    urgency: '即将截止',
    teamStage: '缺特定角色',
    workMode: '同校线下',
    description: '寻找擅长React开发和文案撰写的队友，已有产品设计和UI设计成员',
    roleGaps: '缺技术开发1人、文案撰写1人',
    publisher: { id: 'u7', avatar: '', nickname: '民大创客', school: '西北民族大学', campus: '本部', city: '兰州', major: '计算机', grade: '大三', skills: ['React', 'UI设计'], experience: [], bio: '' },
    createdAt: '2026-11-05',
    applications: 8
  },
  {
    id: 't8',
    competitionId: '9',
    competitionName: '"挑战杯"学术科技作品竞赛',
    teamName: '丝路文化队',
    school: '西北民族大学',
    campus: '本部',
    city: '兰州',
    currentMembers: 3,
    totalMembers: 5,
    neededRoles: [
      { role: '设计师', skills: ['UI设计', '平面设计'], gradePreference: ['不限'], filled: false, count: 1 },
      { role: '视频制作', skills: ['PR', 'AE'], gradePreference: ['不限'], filled: false, count: 1 }
    ],
    tags: ['文化传承', '数字媒体'],
    urgency: '长期招募',
    teamStage: '缺特定角色',
    workMode: '同校线下',
    description: '已有技术开发和市场调研成员，寻找UI设计师和视频制作人员，项目聚焦丝路文化数字化展示',
    roleGaps: '缺设计师1人、视频制作1人',
    publisher: { id: 'u8', avatar: '', nickname: '丝路行者', school: '西北民族大学', campus: '本部', city: '兰州', major: '民族学', grade: '大二', skills: ['调研', '文案'], experience: [], bio: '' },
    createdAt: '2026-11-08',
    applications: 5
  }
];

const mockExperiences: Experience[] = [
  {
    id: 'e1',
    competitionId: '1',
    author: { id: 'u4', avatar: '', nickname: '数模国一学长', school: '清华大学', campus: '', city: '北京', major: '数学', grade: '大四', skills: [], experience: [{ competitionName: '全国大学生数学建模竞赛', award: '国家级一等奖', year: '2023' }], bio: '' },
    title: '国一经验分享：如何准备数学建模竞赛',
    content: '首先要熟悉常见的模型，包括优化模型、预测模型、评价模型等。其次要掌握至少一种编程语言，推荐Python或MATLAB。最后要多看优秀论文，学习写作规范...',
    tags: ['经验分享', '国一', '备赛攻略'],
    likes: 328,
    comments: 45,
    createdAt: '2026-08-15',
    isEssence: true
  },
  {
    id: 'e2',
    competitionId: '1',
    author: { id: 'u5', avatar: '', nickname: '建模小白', school: '武汉大学', campus: '主校区', city: '武汉', major: '计算机', grade: '大三', skills: [], experience: [{ competitionName: '全国大学生数学建模竞赛', award: '省级一等奖', year: '2023' }], bio: '' },
    title: '第一次参加数模，从校赛到国奖的心路历程',
    content: '作为第一次参加数模的小白，我想分享一些踩过的坑和收获。首先是组队很重要，要找互补的队友...',
    tags: ['心路历程', '新手入门'],
    likes: 156,
    comments: 23,
    createdAt: '2026-08-20',
    isEssence: false
  },
  {
    id: 'e3',
    competitionId: '3',
    author: { id: 'u6', avatar: '', nickname: '电子达人', school: '华中科技大学', campus: '', city: '武汉', major: '电子信息', grade: '大四', skills: [], experience: [{ competitionName: '湖北省电子设计竞赛', award: '省级一等奖', year: '2023' }], bio: '' },
    title: '电赛四天三夜：从入门到省一的实战记录',
    content: '电子设计竞赛是四天三夜的封闭式比赛，对体力和脑力都是极大的考验。这里分享我的备赛清单和比赛策略...',
    tags: ['电赛', '实战记录', '备赛清单'],
    likes: 89,
    comments: 15,
    createdAt: '2026-07-10',
    isEssence: true
  }
];

// ==================== 工具函数 ====================

// 计算倒计时
const getCountdown = (endDate: string): string => {
  if (!endDate || endDate === '待定') return '待定';
  const end = new Date(endDate).getTime();
  const now = new Date().getTime();
  const diff = end - now;
  if (diff <= 0) return '已截止';
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
  return `剩余${days}天`;
};

// 格式化日期显示
const formatDate = (dateStr: string | null | undefined): string => {
  if (!dateStr || dateStr === '待定') return '待定';
  return dateStr;
};

// 获取级别颜色
const getLevelColor = (level: string) => {
  const colors: Record<string, string> = {
    '校级': 'bg-gray-100 text-gray-600 border-gray-200',
    '省级': 'bg-blue-100 text-blue-600 border-blue-200',
    '国家级': 'bg-purple-100 text-purple-600 border-purple-200',
    '国际级': 'bg-amber-100 text-amber-600 border-amber-200'
  };
  return colors[level] || 'bg-gray-100 text-gray-600 border-gray-200';
};

// 获取含金量颜色
const getGradeColor = (grade: string) => {
  const colors: Record<string, string> = {
    'A类': 'bg-red-100 text-red-600 border-red-200',
    'B类': 'bg-orange-100 text-orange-600 border-orange-200',
    'C类': 'bg-green-100 text-green-600 border-green-200'
  };
  return colors[grade] || 'bg-gray-100 text-gray-600 border-gray-200';
};

// ==================== 子组件 ====================

// 占位提示组件
const EmptyPlaceholder = ({ title, description, actionText, onAction }: {
  title: string;
  description: string;
  actionText: string;
  onAction?: () => void;
}) => (
  <div className="bg-gray-50 border border-dashed border-gray-300 rounded-xl p-8 text-center">
    <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-3" />
    <h4 className="text-gray-900 font-medium mb-1">{title}</h4>
    <p className="text-gray-500 text-sm mb-4">{description}</p>
    {onAction && (
      <button
        onClick={onAction}
        className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 text-sm font-medium"
      >
        <Plus className="w-4 h-4" />
        {actionText}
      </button>
    )}
  </div>
);

// 信息卡片组件
const InfoCard = ({ icon: Icon, title, children, className = '' }: {
  icon: React.ElementType;
  title: string;
  children: React.ReactNode;
  className?: string;
}) => (
  <div className={`bg-white rounded-xl border border-gray-200 p-5 ${className}`}>
    <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
      <Icon className="w-5 h-5 text-blue-500" />
      {title}
    </h3>
    {children}
  </div>
);

// 标签组件
const Tag = ({ children, color = 'blue' }: { children: React.ReactNode; color?: 'blue' | 'green' | 'purple' | 'orange' | 'gray' }) => {
  const colorMap = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    purple: 'bg-purple-50 text-purple-600',
    orange: 'bg-orange-50 text-orange-600',
    gray: 'bg-gray-100 text-gray-600'
  };
  return (
    <span className={`px-3 py-1 rounded-full text-sm ${colorMap[color]}`}>
      {children}
    </span>
  );
};

// ==================== 主组件 ====================

const tabs = [
  { id: 'intro', label: '赛事介绍', icon: BookOpen },
  { id: 'past', label: '往届作品', icon: Trophy },
  { id: 'teams', label: '组队招募', icon: UserPlus },
  { id: 'experience', label: '经验分享', icon: Lightbulb }
];

export function CompetitionDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('intro');
  const [isLiked, setIsLiked] = useState(false);
  const [competition, setCompetition] = useState<Competition | null>(null);
  const [relatedTeams, setRelatedTeams] = useState<TeamPost[]>([]);
  const [relatedExperiences, setRelatedExperiences] = useState<Experience[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 从数据库加载竞赛数据
  useEffect(() => {
    const fetchCompetition = async () => {
      if (!id) return;
      setLoading(true);
      setError(null);

      try {
        // 获取竞赛详情
        const { data: dbCompetition, error: compError } = await supabase
          .from('competitions')
          .select('*')
          .eq('id', id)
          .single();

        if (compError) {
          console.error('获取竞赛详情失败:', compError);
          // 尝试从本地 mock 数据中查找
          const localCompetition = competitionsData.find(c => c.id === id);
          if (localCompetition) {
            setCompetition(localCompetition);
            setLoading(false);
            return;
          }
          setError('获取竞赛详情失败');
          return;
        }

        if (dbCompetition) {
          // 映射数据库字段到前端字段
          const mapped: Competition = {
            id: dbCompetition.id.toString(),
            name: dbCompetition.name || '',
            fullName: dbCompetition.full_name || dbCompetition.name || '',
            organizer: dbCompetition.organizer || '',
            coOrganizers: Array.isArray(dbCompetition.co_organizers) ? dbCompetition.co_organizers : [],
            undertaker: dbCompetition.undertaker || '',
            targetGrades: Array.isArray(dbCompetition.applicable_grades) ? dbCompetition.applicable_grades : [],
            targetMajors: Array.isArray(dbCompetition.applicable_majors) ? dbCompetition.applicable_majors : [],
            targetSchools: Array.isArray(dbCompetition.applicable_schools) ? dbCompetition.applicable_schools : [],
            targetRegions: Array.isArray(dbCompetition.applicable_regions) ? dbCompetition.applicable_regions : [],
            registrationStart: dbCompetition.registration_start || '',
            registrationEnd: dbCompetition.registration_end || '',
            competitionStart: dbCompetition.competition_start || '',
            competitionEnd: dbCompetition.competition_end || '',
            preliminaryDate: dbCompetition.preliminary_date || '',
            semifinalDate: dbCompetition.semifinal_date || '',
            finalDate: dbCompetition.final_date || '',
            type: dbCompetition.type || '团队赛',
            teamSizeLimit: dbCompetition.team_size_limit || 5,
            teamSizeMin: dbCompetition.team_size_min || 1,
            awardLevels: Array.isArray(dbCompetition.award_levels) ? dbCompetition.award_levels : [],
            awardDistribution: dbCompetition.award_distribution || '',
            certificateType: dbCompetition.certificate_type || '',
            bonusPoints: dbCompetition.bonus_points || '',
            level: dbCompetition.level || '国家级',
            grade: dbCompetition.grade || 'A类',
            gradeDescription: dbCompetition.grade_description || '',
            category: dbCompetition.category || '其他',
            tags: Array.isArray(dbCompetition.tags) ? dbCompetition.tags : [],
            background: dbCompetition.background || dbCompetition.description || '',
            process: Array.isArray(dbCompetition.process) ? dbCompetition.process : [],
            evaluationCriteria: Array.isArray(dbCompetition.evaluation_criteria) ? dbCompetition.evaluation_criteria : [],
            pastWorks: Array.isArray(dbCompetition.past_works) ? dbCompetition.past_works : [],
            officialWebsite: dbCompetition.official_url || '',
            officialNotice: dbCompetition.official_url || '',
            pastAwardsNotice: dbCompetition.past_awards_notice || '',
            activeTeamIds: Array.isArray(dbCompetition.active_team_ids) ? dbCompetition.active_team_ids : [],
            experienceIds: Array.isArray(dbCompetition.experience_ids) ? dbCompetition.experience_ids : [],
            views: dbCompetition.views || 0,
            teamCount: dbCompetition.team_count || 0,
            coverImage: dbCompetition.cover_image || '',
            createdAt: dbCompetition.created_at || '',
            updatedAt: dbCompetition.updated_at || '',
            dataSource: dbCompetition.data_source || '',
            completenessScore: dbCompetition.completeness_score || 0,
          };
          setCompetition(mapped);

          // 获取相关组队帖子
          const { data: teamsData } = await supabase
            .from('team_posts')
            .select('*')
            .eq('competition_id', id)
            .eq('status', 'active')
            .order('created_at', { ascending: false });

          if (teamsData) {
            setRelatedTeams(teamsData.map(t => ({
              id: t.id,
              competitionId: t.competition_id,
              competitionName: mapped.name,
              teamName: t.team_name,
              school: t.school,
              campus: t.campus || '',
              city: t.city,
              currentMembers: t.current_members || 1,
              totalMembers: t.total_members,
              neededRoles: t.needed_roles || [],
              tags: t.tags || [],
              urgency: t.urgency || '长期招募',
              teamStage: t.team_stage || '初始组队',
              workMode: t.work_mode || '线上协作',
              description: t.description || '',
              publisher: { id: t.publisher_id, avatar: '', nickname: '', school: '', campus: '', city: '', major: '', grade: '', skills: [], experience: [], bio: '' },
              createdAt: t.created_at,
              applications: 0
            })));
          }
        }
      } catch (err) {
        console.error('加载数据失败:', err);
        setError('加载数据失败');
      } finally {
        setLoading(false);
      }
    };

    fetchCompetition();
  }, [id]);

  // 处理补充信息
  const handleSubmitInfo = (type: string) => {
    alert(`即将跳转到${type}信息补充页面`);
  };

  // 处理提交往届作品
  const handleSubmitPastWork = () => {
    alert('即将跳转到往届作品提交页面');
  };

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

  // 错误状态
  if (error || !competition) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-4">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">加载失败</h2>
          <p className="text-gray-600 mb-4">{error || '未找到该竞赛信息'}</p>
          <button
            onClick={() => navigate('/competitions')}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
          >
            返回竞赛列表
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* 顶部导航 */}
      <div className="bg-white border-b sticky top-16 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="flex items-center text-gray-600 hover:text-gray-900 transition-colors">
            <ChevronLeft className="w-5 h-5 mr-1" />
            返回
          </button>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsLiked(!isLiked)}
              className={`p-2 rounded-full transition-colors ${isLiked ? 'text-red-500 bg-red-50' : 'text-gray-400 hover:text-gray-600'}`}
            >
              <Heart className={`w-5 h-5 ${isLiked ? 'fill-current' : ''}`} />
            </button>
            <button className="p-2 rounded-full text-gray-400 hover:text-gray-600 transition-colors">
              <Share2 className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* 竞赛封面 */}
      <div className="relative h-72 md:h-96 overflow-hidden">
        <img src={competition.coverImage || 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800'} alt={competition.name} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
          <div className="max-w-6xl mx-auto">
            {/* 标签组 */}
            <div className="flex flex-wrap gap-2 mb-3">
              <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getLevelColor(competition.level)} bg-white/90`}>
                {competition.level}
              </span>
              <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getGradeColor(competition.grade)} bg-white/90`}>
                {competition.grade}
              </span>
              <span className="px-3 py-1 rounded-full text-sm font-medium bg-white/20 backdrop-blur border border-white/30">
                {competition.type}{competition.teamSizeLimit ? `（${competition.teamSizeMin || 1}-${competition.teamSizeLimit}人）` : ''}
              </span>
              <span className="px-3 py-1 rounded-full text-sm font-medium bg-white/20 backdrop-blur border border-white/30">
                {competition.category}
              </span>
            </div>
            {/* 标题 */}
            <h1 className="text-2xl md:text-4xl font-bold mb-2">{competition.fullName || competition.name}</h1>
            {/* 主办信息 */}
            <div className="flex flex-wrap items-center gap-4 text-white/90 text-sm md:text-base">
              <span className="flex items-center gap-1.5">
                <Building2 className="w-4 h-4" />
                主办：{competition.organizer}
              </span>
              <span className="flex items-center gap-1.5">
                <Eye className="w-4 h-4" />
                {(competition.views || 0).toLocaleString()} 浏览
              </span>
              <span className="flex items-center gap-1.5">
                <Users className="w-4 h-4" />
                {competition.teamCount || 0} 个队伍
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* 报名倒计时横幅 */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-4 mb-6 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Clock className="w-6 h-6" />
            <div>
              <span className="text-sm opacity-90">报名截止时间：{formatDate(competition.registrationEnd)}</span>
              <span className="ml-4 font-bold text-lg">{getCountdown(competition.registrationEnd)}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(`/teams?competitionId=${competition.id}&competitionName=${encodeURIComponent(competition.name)}`)}
              className="px-6 py-2 bg-white/20 text-white rounded-lg font-medium hover:bg-white/30 transition-colors border border-white/30"
            >
              找小组
            </button>
            <button
              onClick={() => {
                if (competition.officialWebsite) {
                  window.open(competition.officialWebsite, '_blank');
                } else if (competition.officialNotice) {
                  window.open(competition.officialNotice, '_blank');
                } else {
                  alert('暂无报名链接，请关注官方通知');
                }
              }}
              className="px-6 py-2 bg-white text-blue-600 rounded-lg font-medium hover:bg-blue-50 transition-colors"
            >
              立即报名
            </button>
          </div>
        </div>

        {/* Tab 导航 */}
        <div className="bg-white rounded-xl shadow-sm mb-6 overflow-hidden">
          <div className="flex border-b overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-4 text-center font-medium transition-colors whitespace-nowrap relative flex-1 ${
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

          <div className="p-6">
            <AnimatePresence mode="wait">
              {/* ==================== Tab 1: 赛事介绍 ==================== */}
              {activeTab === 'intro' && (
                <motion.div
                  key="intro"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  {/* 模块一：基础信息区 */}
                  <section>
                    <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <Info className="w-5 h-5 text-blue-500" />
                      基础信息
                    </h2>
                    <div className="grid md:grid-cols-2 gap-4">
                      {/* 主办信息 */}
                      <InfoCard icon={Building2} title="主办单位">
                        <div className="space-y-3">
                          <div>
                            <span className="text-gray-500 text-sm">主办单位</span>
                            <p className="text-gray-900 font-medium">{competition.organizer}</p>
                          </div>
                          {competition.coOrganizers && competition.coOrganizers.length > 0 ? (
                            <div>
                              <span className="text-gray-500 text-sm">联合主办</span>
                              <p className="text-gray-900">{competition.coOrganizers.join('、')}</p>
                            </div>
                          ) : (
                            <EmptyPlaceholder
                              title="暂无联合主办方信息"
                              description="该信息暂缺，如果你了解，欢迎补充"
                              actionText="补充信息"
                              onAction={() => handleSubmitInfo('coOrganizers')}
                            />
                          )}
                          {competition.undertaker && (
                            <div>
                              <span className="text-gray-500 text-sm">承办单位</span>
                              <p className="text-gray-900">{competition.undertaker}</p>
                            </div>
                          )}
                        </div>
                      </InfoCard>

                      {/* 参赛对象 */}
                      <InfoCard icon={GraduationCap} title="参赛对象">
                        <div className="space-y-3">
                          <div>
                            <span className="text-gray-500 text-sm">面向年级</span>
                            <div className="flex flex-wrap gap-2 mt-1">
                              {competition.targetGrades.map(g => <Tag key={g} color="blue">{g}</Tag>)}
                            </div>
                          </div>
                          <div>
                            <span className="text-gray-500 text-sm">专业限制</span>
                            <div className="flex flex-wrap gap-2 mt-1">
                              {competition.targetMajors.map(m => <Tag key={m} color="green">{m}</Tag>)}
                            </div>
                          </div>
                          <div>
                            <span className="text-gray-500 text-sm">学校范围</span>
                            <p className="text-gray-900">{competition.targetSchools.join('、')}</p>
                          </div>
                        </div>
                      </InfoCard>

                      {/* 时间节点 */}
                      <InfoCard icon={Calendar} title="时间节点" className="md:col-span-2">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div className="bg-blue-50 rounded-lg p-3">
                            <span className="text-blue-600 text-xs font-medium">报名开始</span>
                            <p className="text-gray-900 font-semibold">{formatDate(competition.registrationStart)}</p>
                          </div>
                          <div className="bg-red-50 rounded-lg p-3">
                            <span className="text-red-600 text-xs font-medium">报名截止</span>
                            <p className="text-gray-900 font-semibold">{formatDate(competition.registrationEnd)}</p>
                            <p className="text-red-500 text-xs">{getCountdown(competition.registrationEnd)}</p>
                          </div>
                          {competition.preliminaryDate && competition.preliminaryDate !== '待定' && (
                            <div className="bg-gray-50 rounded-lg p-3">
                              <span className="text-gray-600 text-xs font-medium">初赛</span>
                              <p className="text-gray-900 font-semibold">{formatDate(competition.preliminaryDate)}</p>
                            </div>
                          )}
                          {competition.semifinalDate && competition.semifinalDate !== '待定' && (
                            <div className="bg-gray-50 rounded-lg p-3">
                              <span className="text-gray-600 text-xs font-medium">复赛</span>
                              <p className="text-gray-900 font-semibold">{formatDate(competition.semifinalDate)}</p>
                            </div>
                          )}
                          {competition.finalDate && competition.finalDate !== '待定' && (
                            <div className="bg-amber-50 rounded-lg p-3">
                              <span className="text-amber-600 text-xs font-medium">决赛</span>
                              <p className="text-gray-900 font-semibold">{formatDate(competition.finalDate)}</p>
                            </div>
                          )}
                        </div>
                      </InfoCard>

                      {/* 参赛形式 */}
                      <InfoCard icon={Users} title="参赛形式">
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-gray-500">形式</span>
                            <span className="font-medium">{competition.type}</span>
                          </div>
                          {competition.type === '团队赛' && (
                            <>
                              <div className="flex justify-between">
                                <span className="text-gray-500">团队规模</span>
                                <span className="font-medium">{competition.teamSizeMin || 1}-{competition.teamSizeLimit}人</span>
                              </div>
                            </>
                          )}
                        </div>
                      </InfoCard>

                      {/* 奖项设置 */}
                      <InfoCard icon={Trophy} title="奖项设置">
                        <div className="space-y-3">
                          <div>
                            <span className="text-gray-500 text-sm">奖项等级</span>
                            <div className="flex flex-wrap gap-2 mt-1">
                              {competition.awardLevels.map(a => <Tag key={a} color="orange">{a}</Tag>)}
                            </div>
                          </div>
                          <div>
                            <span className="text-gray-500 text-sm">获奖比例</span>
                            <p className="text-gray-900">{competition.awardDistribution}</p>
                          </div>
                          {competition.prizeMoney ? (
                            <div>
                              <span className="text-gray-500 text-sm">奖金设置</span>
                              <p className="text-gray-900">{competition.prizeMoney}</p>
                            </div>
                          ) : (
                            <div className="text-sm text-gray-500">
                              暂无奖金信息
                              <button onClick={() => handleSubmitInfo('prizeMoney')} className="text-blue-600 ml-2 hover:underline">补充</button>
                            </div>
                          )}
                          {competition.certificateType && (
                            <div>
                              <span className="text-gray-500 text-sm">证书类型</span>
                              <p className="text-gray-900">{competition.certificateType}</p>
                            </div>
                          )}
                          {competition.bonusPoints && (
                            <div>
                              <span className="text-gray-500 text-sm">综测/学分加分</span>
                              <p className="text-gray-900">{competition.bonusPoints}</p>
                            </div>
                          )}
                        </div>
                      </InfoCard>

                      {/* 赛事级别与含金量 */}
                      <InfoCard icon={Award} title="赛事级别与含金量" className="md:col-span-2">
                        <div className="flex flex-wrap gap-4">
                          <div className="flex-1 bg-gray-50 rounded-lg p-4">
                            <div className="flex items-center gap-2 mb-2">
                              <span className={`px-2 py-0.5 rounded text-xs font-medium ${getLevelColor(competition.level)}`}>
                                {competition.level}
                              </span>
                              <span className={`px-2 py-0.5 rounded text-xs font-medium ${getGradeColor(competition.grade)}`}>
                                {competition.grade}
                              </span>
                            </div>
                            <p className="text-gray-700 text-sm">{competition.gradeDescription}</p>
                          </div>
                          <div className="flex-1 bg-blue-50 rounded-lg p-4">
                            <div className="flex items-center gap-2 mb-2">
                              <Star className="w-4 h-4 text-blue-500" />
                              <span className="text-blue-900 font-medium">数据完整度</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="flex-1 bg-blue-200 rounded-full h-2">
                                <div
                                  className="bg-blue-500 h-2 rounded-full transition-all"
                                  style={{ width: `${competition.completenessScore || 0}%` }}
                                />
                              </div>
                              <span className="text-blue-700 font-medium">{competition.completenessScore || 0}%</span>
                            </div>
                            <p className="text-blue-600 text-xs mt-1">数据来源：{competition.dataSource}</p>
                          </div>
                        </div>
                      </InfoCard>
                    </div>
                  </section>

                  {/* 模块二：竞赛简介区 */}
                  <section>
                    <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-blue-500" />
                      竞赛简介
                    </h2>
                    <div className="space-y-4">
                      {/* 赛事背景 */}
                      <div className="bg-white rounded-xl border border-gray-200 p-5">
                        <h3 className="font-semibold text-gray-900 mb-3">赛事背景与宗旨</h3>
                        {competition.background ? (
                          <p className="text-gray-700 leading-relaxed">{competition.background}</p>
                        ) : (
                          <EmptyPlaceholder
                            title="暂无赛事背景介绍"
                            description="该信息暂缺，如果你了解比赛的发起背景和宗旨，欢迎补充"
                            actionText="补充背景介绍"
                            onAction={() => handleSubmitInfo('background')}
                          />
                        )}
                      </div>

                      {/* 参赛流程 */}
                      <div className="bg-white rounded-xl border border-gray-200 p-5">
                        <h3 className="font-semibold text-gray-900 mb-4">参赛流程</h3>
                        {competition.process && competition.process.length > 0 ? (
                          <div className="relative">
                            {competition.process.map((step, index) => (
                              <div key={step.step} className="flex gap-4 pb-6 last:pb-0">
                                <div className="flex flex-col items-center">
                                  <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-semibold text-sm">
                                    {step.step}
                                  </div>
                                  {index < competition.process.length - 1 && (
                                    <div className="w-0.5 flex-1 bg-blue-200 my-2" />
                                  )}
                                </div>
                                <div className="flex-1">
                                  <h4 className="font-medium text-gray-900">{step.name}</h4>
                                  <p className="text-gray-600 text-sm mt-1">{step.description}</p>
                                  {step.deadline && step.deadline !== '待定' && (
                                    <p className="text-blue-600 text-xs mt-1 flex items-center gap-1">
                                      <Clock className="w-3 h-3" />
                                      {formatDate(step.deadline)}
                                    </p>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <EmptyPlaceholder
                            title="暂无参赛流程信息"
                            description="该信息暂缺，如果你了解从报名到决赛的完整路径，欢迎补充"
                            actionText="补充流程信息"
                            onAction={() => handleSubmitInfo('process')}
                          />
                        )}
                      </div>

                      {/* 评审标准 */}
                      <div className="bg-white rounded-xl border border-gray-200 p-5">
                        <h3 className="font-semibold text-gray-900 mb-4">评审标准</h3>
                        {competition.evaluationCriteria && competition.evaluationCriteria.length > 0 ? (
                          <div className="space-y-4">
                            {competition.evaluationCriteria.map((criterion) => (
                              <div key={criterion.name}>
                                <div className="flex items-center justify-between mb-1">
                                  <span className="font-medium text-gray-900">{criterion.name}</span>
                                  <span className="text-blue-600 font-semibold">{criterion.weight}%</span>
                                </div>
                                <div className="flex items-center gap-3">
                                  <div className="flex-1 bg-gray-200 rounded-full h-2">
                                    <div
                                      className="bg-blue-500 h-2 rounded-full transition-all"
                                      style={{ width: `${criterion.weight}%` }}
                                    />
                                  </div>
                                </div>
                                <p className="text-gray-500 text-sm mt-1">{criterion.description}</p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <EmptyPlaceholder
                            title="暂无评审标准信息"
                            description="该信息暂缺，如果你了解评分维度与权重，欢迎补充"
                            actionText="补充评审标准"
                            onAction={() => handleSubmitInfo('criteria')}
                          />
                        )}
                      </div>
                    </div>
                  </section>
                </motion.div>
              )}

              {/* ==================== Tab 2: 往届作品 ==================== */}
              {activeTab === 'past' && (
                <motion.div
                  key="past"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                      <Trophy className="w-5 h-5 text-blue-500" />
                      历史获奖作品
                    </h2>
                    <button
                      onClick={handleSubmitPastWork}
                      className="flex items-center gap-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      提交作品
                    </button>
                  </div>

                  {competition.pastWorks && competition.pastWorks.length > 0 ? (
                    <div className="space-y-4">
                      {competition.pastWorks.map((work) => (
                        <div key={work.id} className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow">
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <div className="flex items-center gap-2 mb-2">
                                <span className="px-2 py-0.5 bg-blue-100 text-blue-600 rounded text-xs font-medium">
                                  {work.year}届
                                </span>
                                <span className="px-2 py-0.5 bg-amber-100 text-amber-600 rounded text-xs font-medium">
                                  {work.awardLevel}
                                </span>
                              </div>
                              <h3 className="font-semibold text-gray-900 text-lg">{work.workName}</h3>
                            </div>
                            {work.showcaseUrl && (
                              <a
                                href={work.showcaseUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1 text-blue-600 hover:text-blue-700 text-sm"
                              >
                                <ExternalLink className="w-4 h-4" />
                                查看作品
                              </a>
                            )}
                          </div>
                          <div className="flex items-center gap-4 text-sm text-gray-500 mb-3">
                            <span className="flex items-center gap-1">
                              <Users className="w-4 h-4" />
                              {work.teamName}
                            </span>
                            {work.school && (
                              <span className="flex items-center gap-1">
                                <MapPin className="w-4 h-4" />
                                {work.school}
                              </span>
                            )}
                          </div>
                          <p className="text-gray-700 text-sm leading-relaxed">{work.description}</p>
                          {work.teamMembers && work.teamMembers.length > 0 && (
                            <div className="mt-3 flex items-center gap-2">
                              <span className="text-gray-500 text-sm">团队成员：</span>
                              <div className="flex gap-2">
                                {work.teamMembers.map((member, idx) => (
                                  <span key={idx} className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xs">
                                    {member}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyPlaceholder
                      title="暂未收录往届作品"
                      description="如果你参加过这个比赛并获奖，欢迎提交你的作品信息，帮助更多同学了解比赛"
                      actionText="提交获奖作品"
                      onAction={handleSubmitPastWork}
                    />
                  )}
                </motion.div>
              )}

              {/* ==================== Tab 3: 组队招募 ==================== */}
              {activeTab === 'teams' && (
                <motion.div
                  key="teams"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                      <UserPlus className="w-5 h-5 text-blue-500" />
                      活跃组队
                    </h2>
                    <button
                      onClick={() => navigate('/create-team')}
                      className="flex items-center gap-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      发布组队
                    </button>
                  </div>

                  {relatedTeams.length > 0 ? (
                    <div className="space-y-4">
                      {relatedTeams.map((team) => (
                        <div
                          key={team.id}
                          className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow cursor-pointer"
                          onClick={() => navigate(`/teams?team=${team.id}`)}
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <h3 className="font-semibold text-gray-900">{team.teamName}</h3>
                              <p className="text-gray-500 text-sm mt-1">{team.description}</p>
                            </div>
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              team.urgency === '紧急招募' ? 'bg-red-100 text-red-600' :
                              team.urgency === '即将截止' ? 'bg-orange-100 text-orange-600' :
                              'bg-green-100 text-green-600'
                            }`}>
                              {team.urgency}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 mb-3">
                            <span className="flex items-center gap-1">
                              <MapPin className="w-4 h-4" />
                              {team.school}
                            </span>
                            <span className="flex items-center gap-1">
                              <Users className="w-4 h-4" />
                              {team.currentMembers}/{team.totalMembers}人
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-4 h-4" />
                              {team.createdAt}
                            </span>
                          </div>
                          {team.roleGaps && (
                            <div className="flex items-center gap-2">
                              <span className="text-gray-500 text-sm">招募：</span>
                              <span className="px-2 py-0.5 bg-blue-50 text-blue-600 rounded text-xs">
                                {team.roleGaps}
                              </span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyPlaceholder
                      title="暂无活跃组队"
                      description="该竞赛暂时没有组队帖子，你可以成为第一个发布组队的人"
                      actionText="发布组队"
                      onAction={() => navigate('/create-team')}
                    />
                  )}
                </motion.div>
              )}

              {/* ==================== Tab 4: 经验分享 ==================== */}
              {activeTab === 'experience' && (
                <motion.div
                  key="experience"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                      <Lightbulb className="w-5 h-5 text-blue-500" />
                      参赛经验分享
                    </h2>
                    <button
                      onClick={() => alert('即将跳转到经验分享发布页面')}
                      className="flex items-center gap-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      分享经验
                    </button>
                  </div>

                  {relatedExperiences.length > 0 ? (
                    <div className="space-y-4">
                      {relatedExperiences.map((exp) => (
                        <div
                          key={exp.id}
                          className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow cursor-pointer"
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                {exp.isEssence && (
                                  <span className="px-2 py-0.5 bg-amber-100 text-amber-600 rounded text-xs font-medium">
                                    精华
                                  </span>
                                )}
                                <span className="text-gray-400 text-xs">{exp.createdAt}</span>
                              </div>
                              <h3 className="font-semibold text-gray-900">{exp.title}</h3>
                            </div>
                          </div>
                          <p className="text-gray-600 text-sm line-clamp-2 mb-3">{exp.content}</p>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-xs text-blue-600">
                                {exp.author.nickname[0]}
                              </div>
                              <span className="text-sm text-gray-600">{exp.author.nickname}</span>
                              <span className="text-gray-400">·</span>
                              <span className="text-sm text-gray-500">{exp.author.school}</span>
                            </div>
                            <div className="flex items-center gap-4 text-sm text-gray-500">
                              <span className="flex items-center gap-1">
                                <Heart className="w-4 h-4" />
                                {exp.likes}
                              </span>
                              <span className="flex items-center gap-1">
                                <MessageCircle className="w-4 h-4" />
                                {exp.comments}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyPlaceholder
                      title="暂无经验分享"
                      description="该竞赛暂时没有经验分享，如果你参加过，欢迎分享你的参赛心得"
                      actionText="分享经验"
                      onAction={() => alert('即将跳转到经验分享发布页面')}
                    />
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* 模块五：外部链接区（固定在底部） */}
        <section className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Link2 className="w-5 h-5 text-blue-500" />
              外部链接
            </h2>
            {/* 爬虫按钮 */}
            {competition.officialWebsite && (
              <button
                onClick={async () => {
                  try {
                    const response = await fetch(`${getSupabaseUrl()}/functions/v1/competition-crawler`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        competitionId: competition.id,
                        url: competition.officialWebsite,
                        type: 'all'
                      })
                    });
                    const result = await response.json();
                    if (result.success) {
                      alert(`爬取成功！数据完整度提升至 ${result.completenessScore}%`);
                    } else {
                      alert('爬取失败：' + result.error);
                    }
                  } catch (error) {
                    alert('爬取出错，请稍后重试');
                  }
                }}
                className="flex items-center gap-1 px-3 py-1.5 bg-purple-100 text-purple-600 rounded-lg hover:bg-purple-200 transition-colors text-sm"
              >
                <Globe className="w-4 h-4" />
                自动爬取
              </button>
            )}
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            {/* 竞赛官网 */}
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <ExternalLink className="w-4 h-4 text-blue-500" />
                <span className="font-medium text-gray-900">竞赛官网</span>
              </div>
              {competition.officialWebsite ? (
                <a
                  href={competition.officialWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between w-full px-4 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
                >
                  <span className="text-sm">前往官网查看详情</span>
                  <ChevronRight className="w-4 h-4" />
                </a>
              ) : (
                <div className="text-sm text-gray-500">
                  暂无官网链接
                  <button onClick={() => handleSubmitInfo('officialWebsite')} className="text-blue-600 ml-2 hover:underline">补充</button>
                </div>
              )}
            </div>

            {/* 官方通知 */}
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="w-4 h-4 text-green-500" />
                <span className="font-medium text-gray-900">官方通知</span>
              </div>
              {competition.officialNotice ? (
                <a
                  href={competition.officialNotice}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between w-full px-4 py-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors"
                >
                  <span className="text-sm">查看报名通知</span>
                  <ChevronRight className="w-4 h-4" />
                </a>
              ) : (
                <div className="text-sm text-gray-500">
                  暂无通知链接
                  <button onClick={() => handleSubmitInfo('officialNotice')} className="text-blue-600 ml-2 hover:underline">补充</button>
                </div>
              )}
            </div>

            {/* 往届获奖公示 */}
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                <span className="font-medium text-gray-900">获奖公示</span>
              </div>
              {competition.pastAwardsNotice ? (
                <a
                  href={competition.pastAwardsNotice}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between w-full px-4 py-2 bg-amber-50 text-amber-600 rounded-lg hover:bg-amber-100 transition-colors"
                >
                  <span className="text-sm">查看往届获奖名单</span>
                  <ChevronRight className="w-4 h-4" />
                </a>
              ) : (
                <div className="text-sm text-gray-500">
                  暂无获奖公示链接
                  <button onClick={() => handleSubmitInfo('pastAwardsNotice')} className="text-blue-600 ml-2 hover:underline">补充</button>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
