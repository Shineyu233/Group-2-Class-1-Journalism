/**
 * 竞赛数据迁移脚本
 * 使用 REST API 将数据导入 Supabase 数据库
 */

const https = require('https');

const SUPABASE_URL = process.env.REACT_APP_SUPABASE_URL || '';
const SUPABASE_KEY = process.env.REACT_APP_SUPABASE_ANON_KEY || '';

// 竞赛数据
const competitionsData = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    name: '全国大学生数学建模竞赛',
    full_name: '全国大学生数学建模竞赛',
    organizer: '中国工业与应用数学学会',
    co_organizers: ['{教育部高等教育司}'],
    undertaker: '各赛区组委会',
    category: '数理科学',
    level: '国家级',
    type: '团队赛',
    grade: 'A类',
    grade_description: '教育部认可的全国性A类学科竞赛',
    applicable_schools: ['{全国高校}'],
    applicable_regions: ['{全国}'],
    applicable_majors: ['{不限专业,数学,计算机,工程类}'],
    applicable_grades: ['{本科,研究生}'],
    registration_start: '2026-09-01',
    registration_end: '2026-09-15',
    competition_start: '2026-09-18',
    competition_end: '2026-09-21',
    description: '全国大学生数学建模竞赛创办于1992年，每年一届，目前已成为全国高校规模最大的基础性学科竞赛。',
    awards: '特等奖（高教社杯）、一等奖、二等奖、三等奖、成功参赛奖',
    prize_money: '高教社杯奖金10000元',
    bonus_points: '国家级一等奖+3分，二等奖+2分，三等奖+1分',
    cover_image: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=400',
    views: 12580,
    team_count: 342,
    status: 'active',
    data_source: '官网公开信息',
    completeness_score: 95,
    process: [{ step: 1, name: '报名注册', description: '通过学校统一组织报名', deadline: '2026-09-15' },
      { step: 2, name: '正式比赛', description: '连续72小时完成建模和论文', deadline: '2026-09-18 至 2026-09-21' },
      { step: 3, name: '赛区评审', description: '各赛区组织专家评审', deadline: '2026-10-15' },
      { step: 4, name: '全国评审', description: '全国组委会最终评审', deadline: '2026-11-20' }]
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    name: '中国大学生计算机设计大赛',
    full_name: '中国大学生计算机设计大赛',
    organizer: '教育部高等学校计算机类专业教学指导委员会',
    co_organizers: ['{教育部高等学校软件工程专业教学指导委员会}'],
    undertaker: '各赛区组委会',
    category: '信息技术',
    level: '国家级',
    type: '团队赛',
    grade: 'A类',
    grade_description: '教育部认可的A类学科竞赛',
    applicable_schools: ['{全国高校}'],
    applicable_regions: ['{全国}'],
    applicable_majors: ['{计算机,软件工程,设计类,数字媒体}'],
    applicable_grades: ['{本科}'],
    registration_start: '2026-03-01',
    registration_end: '2026-04-30',
    competition_start: '2026-07-15',
    competition_end: '2026-08-20',
    description: '中国大学生计算机设计大赛始创于2008年，是教育部认可的A类学科竞赛。',
    awards: '一等奖、二等奖、三等奖',
    bonus_points: '国家级一等奖+3分，二等奖+2分，三等奖+1分',
    cover_image: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=400',
    views: 8900,
    team_count: 256,
    status: 'active',
    data_source: '官网公开信息',
    completeness_score: 88,
    process: [{ step: 1, name: '报名注册', description: '通过大赛官网报名', deadline: '2026-04-30' },
      { step: 2, name: '作品准备', description: '完成作品开发和文档', deadline: '2026-07-01' },
      { step: 3, name: '初赛评审', description: '各赛区初赛评审', deadline: '2026-07-15' },
      { step: 4, name: '决赛答辩', description: '现场答辩和作品展示', deadline: '2026-08-20' }]
  },
  {
    id: '33333333-3333-3333-3333-333333333333',
    name: '全国大学生电子设计竞赛',
    full_name: '全国大学生电子设计竞赛',
    organizer: '教育部高等教育司',
    co_organizers: ['{工业和信息化部人事教育司}'],
    undertaker: '全国大学生电子设计竞赛组委会',
    category: '工程技术',
    level: '国家级',
    type: '团队赛',
    grade: 'A类',
    grade_description: '教育部认可的A类学科竞赛',
    applicable_schools: ['{全国高校}'],
    applicable_regions: ['{全国}'],
    applicable_majors: ['{电子信息,通信工程,自动化,电气工程}'],
    applicable_grades: ['{本科,专科}'],
    registration_start: '2026-06-01',
    registration_end: '2026-06-20',
    competition_start: '2026-07-15',
    competition_end: '2026-07-18',
    description: '全国大学生电子设计竞赛是教育部倡导的大学生学科竞赛之一，面向电子信息类专业学生。',
    awards: '一等奖、二等奖、三等奖',
    bonus_points: '国家级一等奖+3分，二等奖+2分',
    cover_image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=400',
    views: 8500,
    team_count: 280,
    status: 'active',
    data_source: '官网公开信息',
    completeness_score: 90,
    process: [{ step: 1, name: '报名组队', description: '2-3人组队报名', deadline: '2026-06-20' },
      { step: 2, name: '现场比赛', description: '4天3夜封闭式设计制作', deadline: '2026-07-15 至 2026-07-18' },
      { step: 3, name: '作品测试', description: '现场测试验收', deadline: '2026-07-18' },
      { step: 4, name: '综合测评', description: '入围队参加综合测评', deadline: '2026-08-20' }]
  },
  {
    id: '44444444-4444-4444-4444-444444444444',
    name: '"互联网+"大学生创新创业大赛',
    full_name: '中国国际大学生创新大赛（互联网+）',
    organizer: '教育部',
    co_organizers: ['{中央统战部,中央网信办,国家发展改革委}'],
    undertaker: '各省级教育行政部门',
    category: '创新创业',
    level: '国家级',
    type: '团队赛',
    grade: 'A类',
    grade_description: '教育部最高级别创新创业赛事',
    applicable_schools: ['{全国高校}'],
    applicable_regions: ['{全国}'],
    applicable_majors: ['{不限专业}'],
    applicable_grades: ['{本科,研究生,毕业五年内校友}'],
    registration_start: '2026-04-01',
    registration_end: '2026-06-30',
    competition_start: '2026-07-01',
    competition_end: '2026-10-15',
    description: '中国国际大学生创新大赛（原互联网+大赛）是教育部主办的国家级A类赛事，是国内规格最高、影响最大的大学生创新创业赛事。',
    awards: '金奖、银奖、铜奖',
    prize_money: '金奖项目可获得创业扶持资金',
    bonus_points: '国家级金奖+5分，银奖+4分，铜奖+3分',
    cover_image: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=400',
    views: 25000,
    team_count: 800,
    status: 'active',
    data_source: '官网公开信息',
    completeness_score: 95,
    process: [{ step: 1, name: '报名注册', description: '通过大赛官网报名', deadline: '2026-06-30' },
      { step: 2, name: '校级初赛', description: '各高校组织初赛', deadline: '2026-07-15' },
      { step: 3, name: '省级复赛', description: '各省组织复赛', deadline: '2026-09-15' },
      { step: 4, name: '全国总决赛', description: '全国总决赛路演', deadline: '2026-10-15' }]
  },
  {
    id: '55555555-5555-5555-5555-555555555555',
    name: '"挑战杯"学术科技作品竞赛',
    full_name: '"挑战杯"全国大学生课外学术科技作品竞赛',
    organizer: '共青团中央',
    co_organizers: ['{中国科协,教育部,中国社会科学院,全国学联}'],
    undertaker: '各省级团委',
    category: '创新创业',
    level: '国家级',
    type: '团队赛',
    grade: 'A类',
    grade_description: '共青团中央主办的顶级学术科技赛事',
    applicable_schools: ['{全国高校}'],
    applicable_regions: ['{全国}'],
    applicable_majors: ['{不限专业}'],
    applicable_grades: ['{本科,研究生}'],
    registration_start: '2026-09-01',
    registration_end: '2026-10-31',
    competition_start: '2026-12-01',
    competition_end: '2027-06-15',
    description: '"挑战杯"竞赛由共青团中央、中国科协、教育部、中国社会科学院、全国学联共同主办，是国内大学生最关注的学术科技赛事。',
    awards: '特等奖、一等奖、二等奖、三等奖',
    bonus_points: '特等奖+5分，一等奖+4分，二等奖+3分，三等奖+2分',
    cover_image: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=400',
    views: 22000,
    team_count: 650,
    status: 'active',
    data_source: '官网公开信息',
    completeness_score: 95,
    process: [{ step: 1, name: '报名提交', description: '提交作品申报书', deadline: '2026-10-31' },
      { step: 2, name: '校级初赛', description: '各高校初赛', deadline: '2026-12-15' },
      { step: 3, name: '省级复赛', description: '各省复赛', deadline: '2027-05-15' },
      { step: 4, name: '全国决赛', description: '全国决赛答辩', deadline: '2027-06-15' }]
  },
  {
    id: '66666666-6666-6666-6666-666666666666',
    name: '美国大学生数学建模竞赛',
    full_name: '美国大学生数学建模竞赛（MCM/ICM）',
    organizer: 'COMAP',
    co_organizers: ['{SIAM,MAA}'],
    undertaker: '美国数学及其应用联合会',
    category: '数理科学',
    level: '国际级',
    type: '团队赛',
    grade: 'A类',
    grade_description: '全球最具影响力的数学建模竞赛',
    applicable_schools: ['{全球高校}'],
    applicable_regions: ['{全球}'],
    applicable_majors: ['{不限专业}'],
    applicable_grades: ['{本科,研究生}'],
    registration_start: '2026-01-15',
    registration_end: '2026-01-25',
    competition_start: '2026-01-26',
    competition_end: '2026-01-30',
    description: '美国大学生数学建模竞赛是全球最具影响力的数学建模竞赛，每年吸引来自全球20多个国家的数万支队伍参赛。',
    awards: 'Outstanding Winner、Finalist、Meritorious、Honorable Mention、Successful Participant',
    prize_money: 'O奖奖金10000美元',
    bonus_points: '按学校国际竞赛规定加分',
    cover_image: 'https://images.unsplash.com/photo-1509228462048-1566aa76f0e5?w=400',
    views: 15600,
    team_count: 89,
    status: 'active',
    data_source: '官网公开信息',
    completeness_score: 92,
    process: [{ step: 1, name: '注册报名', description: '通过官网注册缴费', deadline: '2026-01-25' },
      { step: 2, name: '比赛开始', description: '下载题目选择赛题', deadline: '2026-01-26' },
      { step: 3, name: '论文撰写', description: '96小时完成建模和论文', deadline: '2026-01-30' },
      { step: 4, name: '结果公布', description: '官网公布获奖名单', deadline: '2026-04-30' }]
  }
];

function makeRequest(path, method, data) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, SUPABASE_URL);
    const options = {
      hostname: url.hostname,
      port: url.port || 443,
      path: url.pathname + url.search,
      method: method,
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      }
    };

    const req = https.request(options, (res) => {
      let responseData = '';
      res.on('data', (chunk) => { responseData += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(responseData);
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve({ data: parsed, status: res.statusCode });
          } else {
            reject(new Error(`HTTP ${res.statusCode}: ${JSON.stringify(parsed)}`));
          }
        } catch (e) {
          resolve({ data: responseData, status: res.statusCode });
        }
      });
    });

    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function migrateCompetitions() {
  console.log('开始迁移竞赛数据...');
  console.log(`准备导入 ${competitionsData.length} 条竞赛数据\n`);

  let successCount = 0;
  let errorCount = 0;

  for (const competition of competitionsData) {
    try {
      const result = await makeRequest('/rest/v1/competitions', 'POST', competition);
      console.log(`✅ 导入成功: ${competition.name}`);
      successCount++;
    } catch (err) {
      console.error(`❌ 导入失败 [${competition.name}]:`, err.message);
      errorCount++;
    }
  }

  console.log('\n========== 迁移完成 ==========');
  console.log(`成功: ${successCount} 条`);
  console.log(`失败: ${errorCount} 条`);
  console.log('==============================');
}

migrateCompetitions().catch(console.error);
