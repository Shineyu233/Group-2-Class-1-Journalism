// ==================== 竞赛详情完整类型定义 ====================

/**
 * 竞赛基础信息
 * 对应模块一：基础信息区
 */
export interface Competition {
  // 核心标识
  id: string;

  // === 基础信息区（必填） ===
  /** 竞赛全称 */
  fullName: string;
  /** 竞赛简称/常用名 */
  name: string;
  /** 主办单位 */
  organizer: string;
  /** 联合主办方（如有） */
  coOrganizers?: string[];
  /** 承办单位 */
  undertaker?: string;

  // 参赛对象
  /** 面向年级（如：大一、大二、本科全年级、研究生等） */
  targetGrades: string[];
  /** 面向专业限制（如：不限专业、计算机类、理工科等） */
  targetMajors: string[];
  /** 面向学校范围 */
  targetSchools: string[];
  /** 面向地区 */
  targetRegions: string[];

  // 时间节点
  /** 报名开始时间 */
  registrationStart: string;
  /** 报名截止时间 */
  registrationEnd: string;
  /** 初赛时间 */
  preliminaryDate?: string;
  /** 复赛时间 */
  semifinalDate?: string;
  /** 决赛时间 */
  finalDate?: string;
  /** 比赛整体开始时间 */
  competitionStart: string;
  /** 比赛整体结束时间 */
  competitionEnd: string;

  // 参赛形式
  /** 参赛形式：个人赛/团队赛 */
  type: '个人赛' | '团队赛';
  /** 团队人数上限（团队赛时必填） */
  teamSizeLimit?: number;
  /** 团队人数下限（团队赛时） */
  teamSizeMin?: number;

  // 奖项设置
  /** 奖项等级设置（如：特等奖、一等奖、二等奖、三等奖） */
  awardLevels: string[];
  /** 各奖项获奖比例或名额 */
  awardDistribution: string;
  /** 奖金设置（如有） */
  prizeMoney?: string;
  /** 证书类型 */
  certificateType?: string;
  /** 综测/学分加分说明 */
  bonusPoints?: string;

  // 赛事级别与含金量
  /** 赛事级别：校级/省级/国家级/国际级 */
  level: '校级' | '省级' | '国家级' | '国际级';
  /** 含金量评级：A类/B类/C类 */
  grade: 'A类' | 'B类' | 'C类';
  /** 评级依据说明 */
  gradeDescription?: string;

  // 分类标签
  /** 竞赛类别（如：学科竞赛、创新创业、艺术设计等） */
  category: string;
  /** 竞赛标签 */
  tags: string[];

  // === 竞赛简介区 ===
  /** 赛事背景与宗旨（200-500字） */
  background: string;
  /** 参赛流程（从报名到决赛的完整路径） */
  process: CompetitionProcessStep[];
  /** 评审标准（评分维度与权重） */
  evaluationCriteria: EvaluationCriterion[];

  // === 历史获奖作品区 ===
  /** 往届获奖作品列表 */
  pastWorks: PastWork[];

  // === 外部链接区 ===
  /** 竞赛官网链接 */
  officialWebsite?: string;
  /** 官方通知/公告链接 */
  officialNotice?: string;
  /** 往届获奖公示链接 */
  pastAwardsNotice?: string;

  // === 关联内容区 ===
  /** 该竞赛下的活跃组队帖子IDs */
  activeTeamIds?: string[];
  /** 参赛经验分享IDs */
  experienceIds?: string[];

  // 统计信息
  /** 浏览量 */
  views: number;
  /** 组队数 */
  teamCount: number;
  /** 封面图片 */
  coverImage: string;
  /** 创建时间 */
  createdAt: string;
  /** 更新时间 */
  updatedAt: string;
  /** 数据来源 */
  dataSource: '官网公开信息' | '教务处公告' | '学生UGC提交' | '人工录入';
  /** 数据完整度评分（0-100） */
  completenessScore?: number;
}

/**
 * 参赛流程步骤
 */
export interface CompetitionProcessStep {
  /** 步骤序号 */
  step: number;
  /** 步骤名称 */
  name: string;
  /** 步骤描述 */
  description: string;
  /** 时间节点 */
  deadline?: string;
}

/**
 * 评审标准维度
 */
export interface EvaluationCriterion {
  /** 维度名称 */
  name: string;
  /** 权重（百分比） */
  weight: number;
  /** 具体说明 */
  description: string;
}

/**
 * 往届获奖作品
 * 对应模块三：历史获奖作品区
 */
export interface PastWork {
  /** 作品ID */
  id: string;
  /** 竞赛ID */
  competitionId: string;
  /** 届次/年份 */
  year: string;
  /** 作品名称 */
  workName: string;
  /** 团队名称 */
  teamName: string;
  /** 获奖等级 */
  awardLevel: string;
  /** 作品简介（100-200字） */
  description: string;
  /** 团队成员 */
  teamMembers?: string[];
  /** 所属学校 */
  school?: string;
  /** 作品展示链接（如有） */
  showcaseUrl?: string;
  /** 作品图片 */
  coverImage?: string;
}

/**
 * 组队帖子类型
 * 对应模块四：关联内容区 - 活跃组队
 */
export interface TeamPost {
  id: string;
  competitionId: string;
  competitionName: string;
  teamName: string;
  school: string;
  campus: string;
  city: string;
  currentMembers: number;
  totalMembers: number;
  neededRoles: RoleRequirement[];
  tags: string[];
  urgency: '即将截止' | '长期招募' | '紧急招募';
  teamStage: '初始组队' | '缺特定角色' | '即将满员';
  workMode: '线上协作' | '同校线下' | '同城线下' | '混合模式';
  description: string;
  publisher: User;
  createdAt: string;
  applications: number;
  /** 角色缺口详情 */
  roleGaps?: string;
}

/**
 * 角色需求
 */
export interface RoleRequirement {
  role: string;
  skills: string[];
  gradePreference: string[];
  filled: boolean;
  /** 需求人数 */
  count?: number;
}

/**
 * 标准角色
 */
export interface RoleStandard {
  id: string;
  category: string;
  roleKey: string;
  roleName: string;
  roleAliases: string[];
  description: string;
}

/**
 * 队伍成员
 */
export interface TeamMember {
  id: string;
  teamId: string;
  userId: string;
  role: string;
  joinedAt: string;
}

/**
 * 用户类型
 */
export interface User {
  id: string;
  avatar: string;
  nickname: string;
  school: string;
  campus: string;
  city: string;
  major: string;
  grade: string;
  skills: string[];
  experience: CompetitionExperience[];
  bio: string;
  /** 是否官方账号 */
  isOfficial?: boolean;
  /** 官方账号认证信息 */
  officialTitle?: string;
}

/**
 * 用户竞赛经历
 */
export interface CompetitionExperience {
  competitionName: string;
  award: string;
  year: string;
}

/**
 * 经验分享类型
 * 对应模块四：关联内容区 - 经验分享
 */
export interface Experience {
  id: string;
  competitionId: string;
  author: User;
  title: string;
  content: string;
  tags: string[];
  likes: number;
  comments: number;
  createdAt: string;
  /** 是否精华帖 */
  isEssence?: boolean;
}

/**
 * 消息类型
 */
export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  createdAt: string;
  read: boolean;
}

/**
 * 申请记录类型
 */
export interface Application {
  id: string;
  teamId: string;
  applicant: User;
  message: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
}

// ==================== 筛选条件类型 ====================

export interface CompetitionFilter {
  category?: string;
  level?: '校级' | '省级' | '国家级' | '国际级';
  type?: '个人赛' | '团队赛';
  grade?: 'A类' | 'B类' | 'C类';
  school?: string;
  region?: string;
  major?: string;
  gradeLimit?: string;
  keyword?: string;
  /** 报名状态筛选 */
  registrationStatus?: '未开始' | '进行中' | '已截止';
}

export interface TeamFilter {
  competitionName?: string;
  category?: string;
  role?: string;
  school?: string;
  city?: string;
  urgency?: string;
  workMode?: string;
  keyword?: string;
}

// ==================== 数据提交类型 ====================

/**
 * 信息补充提交
 */
export interface InfoSubmission {
  /** 补充的信息类型 */
  type: 'basic' | 'background' | 'process' | 'criteria' | 'pastWork' | 'links';
  /** 补充内容 */
  content: string;
  /** 提交者 */
  submitterId: string;
  /** 提交时间 */
  submittedAt: string;
  /** 审核状态 */
  status: 'pending' | 'approved' | 'rejected';
}

/**
 * 往届作品提交
 */
export interface PastWorkSubmission {
  competitionId: string;
  year: string;
  workName: string;
  teamName: string;
  awardLevel: string;
  description: string;
  submitterId: string;
  submitterContact?: string;
  submittedAt: string;
  status: 'pending' | 'approved' | 'rejected';
}

// ==================== 高校专区类型 ====================

/**
 * 高校信息
 */
export interface University {
  id: string;
  name: string;
  shortName: string;
  logo?: string;
  website: string;
  notificationUrl?: string;
  location: string;
  level: '985' | '211' | '双一流' | '普通本科' | '专科';
  type: '综合' | '理工' | '师范' | '财经' | '医药' | '农林' | '民族' | '其他';
  followerCount: number;
  isFollowing: boolean;
  officialAccountId?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * 学校通知
 */
export interface SchoolNotification {
  id: string;
  universityId: string;
  title: string;
  content: string;
  sourceUrl: string;
  sourceType: '教务处' | '团委' | '学院' | '其他';
  publishDate: string;
  isCompetitionRelated: boolean;
  competitionKeywords: string[];
  isRead: boolean;
  isNotified: boolean;
  createdAt: string;
}

/**
 * 校内竞赛进度
 */
export interface SchoolCompetitionProgress {
  id: string;
  universityId: string;
  competitionId: string;
  competitionName: string;
  stage: '报名中' | '校级选拔' | '省赛准备' | '国赛准备' | '已结束';
  registrationCount: number;
  selectedTeams: number;
  coachTeachers: string[];
  trainingPlan?: string;
  nextMilestone?: string;
  nextMilestoneDate?: string;
  updatedAt: string;
}

/**
 * 学校关注关系
 */
export interface UniversityFollow {
  id: string;
  userId: string;
  universityId: string;
  createdAt: string;
}

/**
 * 爬虫任务
 */
export interface CrawlerTask {
  id: string;
  universityId: string;
  url: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  lastRunAt?: string;
  nextRunAt?: string;
  frequency: 'hourly' | 'daily' | 'weekly';
  filterKeywords: string[];
  lastError?: string;
  createdAt: string;
  updatedAt: string;
}
