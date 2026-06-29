/**
 * 角色标准化工具
 * 统一不同描述方式的角色名称
 */

// 标准角色映射表
export const ROLE_MAPPINGS: Record<string, string> = {
  // 数学建模类
  '建模': '建模手',
  '数学建模': '建模手',
  '模型构建': '建模手',
  '建模师': '建模手',
  'modeler': '建模手',

  // 编程类
  '编程': '编程手',
  '程序': '编程手',
  '码农': '编程手',
  '编程实现': '编程手',
  '代码': '编程手',
  '程序员': '编程手',
  'developer': '编程手',
  'programmer': '编程手',

  // 论文类
  '论文': '论文手',
  '写作': '论文手',
  '文档': '论文手',
  '写手': '论文手',
  'writer': '论文手',

  // 前端类
  '前端': '前端开发',
  'FE': '前端开发',
  'Web开发': '前端开发',
  'web开发': '前端开发',
  'frontend': '前端开发',

  // 后端类
  '后端': '后端开发',
  'BE': '后端开发',
  '服务端': '后端开发',
  'backend': '后端开发',

  // 设计类
  '设计': 'UI设计',
  'UI': 'UI设计',
  '美工': 'UI设计',
  '设计师': 'UI设计',
  'ui设计': 'UI设计',

  // 算法类
  '算法': '算法工程师',
  '算法设计': '算法工程师',
  'algorithm': '算法工程师',

  // 硬件类
  '硬件': '硬件设计',
  '电路设计': '硬件设计',
  'PCB': '硬件设计',
  '硬件工程师': '硬件设计',

  // 嵌入式类
  '嵌入式': '嵌入式开发',
  '单片机': '嵌入式开发',
  'MCU': '嵌入式开发',
  'embedded': '嵌入式开发',

  // 产品类
  '产品': '产品经理',
  'PM': '产品经理',
  '产品策划': '产品经理',

  // 商业类
  '商业': '商业策划',
  '策划': '商业策划',
  'BP': '商业策划',
  '商业计划': '商业策划',

  // 管理类
  '负责人': '队长',
  '组长': '队长',
  'leader': '队长',
  '队长': '队长',

  // 通用
  '成员': '队员',
  '队友': '队员',
  'member': '队员',
};

/**
 * 标准化角色名称
 * @param role 原始角色描述
 * @returns 标准化后的角色名称
 */
export function standardizeRole(role: string): string {
  const normalized = role.trim();

  // 直接匹配
  if (ROLE_MAPPINGS[normalized]) {
    return ROLE_MAPPINGS[normalized];
  }

  // 模糊匹配（包含关系）
  for (const [key, value] of Object.entries(ROLE_MAPPINGS)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return value;
    }
  }

  // 返回原始值（未匹配到）
  return normalized;
}

/**
 * 获取角色的标准分类
 * @param role 角色名称
 * @returns 分类名称
 */
export function getRoleCategory(role: string): string {
  const standardized = standardizeRole(role);

  const categoryMap: Record<string, string> = {
    '建模手': '数学建模',
    '编程手': '数学建模',
    '论文手': '数学建模',
    '前端开发': '程序设计',
    '后端开发': '程序设计',
    'UI设计': '程序设计',
    '算法工程师': '程序设计',
    '硬件设计': '电子设计',
    '嵌入式开发': '电子设计',
    '产品经理': '创新创业',
    '商业策划': '创新创业',
    '队长': '通用',
    '队员': '通用',
  };

  return categoryMap[standardized] || '通用';
}

/**
 * 获取角色的推荐技能
 * @param role 角色名称
 * @returns 技能列表
 */
export function getRoleRecommendedSkills(role: string): string[] {
  const standardized = standardizeRole(role);

  const skillMap: Record<string, string[]> = {
    '建模手': ['MATLAB', 'Python', '数学分析', '优化算法'],
    '编程手': ['Python', 'MATLAB', 'C++', 'Java', '算法'],
    '论文手': ['LaTeX', 'Word', '学术写作', '英语'],
    '前端开发': ['React', 'Vue', 'HTML', 'CSS', 'JavaScript'],
    '后端开发': ['Node.js', 'Python', 'Java', '数据库', 'API设计'],
    'UI设计': ['Figma', 'Sketch', 'PS', 'AI', '交互设计'],
    '算法工程师': ['算法', '数据结构', '机器学习', '深度学习'],
    '硬件设计': ['PCB设计', '电路设计', 'Altium Designer', 'Cadence'],
    '嵌入式开发': ['C语言', '单片机', 'ARM', 'RTOS', '物联网'],
    '产品经理': ['需求分析', '原型设计', '数据分析', '项目管理'],
    '商业策划': ['商业分析', '市场调研', '财务分析', 'PPT制作'],
    '队长': ['团队管理', '沟通协调', '项目管理'],
    '队员': ['学习能力', '团队协作'],
  };

  return skillMap[standardized] || [];
}

/**
 * 验证角色描述是否标准
 * @param role 角色描述
 * @returns 是否标准
 */
export function isStandardRole(role: string): boolean {
  const standardized = standardizeRole(role);
  return standardized !== role.trim() || Object.values(ROLE_MAPPINGS).includes(role.trim());
}

/**
 * 获取所有标准角色列表
 * @returns 标准角色数组
 */
export function getStandardRoles(): string[] {
  return ['建模手', '编程手', '论文手', '前端开发', '后端开发', 'UI设计', '算法工程师',
          '硬件设计', '嵌入式开发', '产品经理', '商业策划', '队长', '队员'];
}
