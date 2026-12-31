import { STEMS, BRANCHES, solarToLunar, mod, addDays, formatDateStr } from './lunar.js';

// 命主专属本命盘（阳男木三局，2004-10-18 真太阳时巳时，甲申年九月初五巳时）
export const NATAL_PROFILE = {
  gender: '男',
  birthSolar: '2004-10-18 09:38 (真太阳时)',
  birthLunar: '甲申年九月初五巳时',
  bazi: '甲申 甲戌 庚午 辛巳',
  bureau: '木三局',
  mingZhu: '武曲',
  shenZhu: '天梁',
  bodyBranchIdx: 3,   // 身宫在卯（夫妻宫）
  laiYinBranchIdx: 10, // 来因宫在戌（交友宫）
  ziDoujunIdx: 9,     // 子年斗君在酉
  natalStem: '甲'
};

// 按地支索引 0(子) ~ 11(亥) 完整编码本命十二宫
export const NATAL_PALACES = [
  {
    idx: 0, gan: '丙', zhi: '子', name: '疾厄宫', daxian: '73~82岁',
    mainStars: [{ name: '破军', bright: '庙', natalHua: '权' }],
    auxStars: [{ name: '左辅', bright: '旺', type: 'ji' }],
    minorStars: ['天贵', '龙池', '天使'],
    selfHua: [],
    baseScore: 76,
    traits: '破军庙权带左辅，爆发力与行动力极强，适合攻坚与运动释放，防急躁磕碰'
  },
  {
    idx: 1, gan: '丁', zhi: '丑', name: '财帛宫', daxian: '83~92岁',
    mainStars: [{ name: '天机', bright: '陷', selfHua: '↓科' }],
    auxStars: [{ name: '天魁', bright: '旺', type: 'ji' }, { name: '陀罗', bright: '庙', type: 'sha' }],
    minorStars: ['天喜', '天才', '月德'],
    selfHua: ['↓科'],
    baseScore: 67,
    traits: '天机逢天魁陀罗，脑力灵活、暗藏贵人，但节奏易拖延或思虑反复'
  },
  {
    idx: 2, gan: '丙', zhi: '寅', name: '子女宫', daxian: '93~102岁',
    mainStars: [
      { name: '紫微', bright: '旺', selfHua: '↑权' },
      { name: '天府', bright: '庙' }
    ],
    auxStars: [
      { name: '右弼', bright: '旺', type: 'ji' },
      { name: '禄存', bright: '庙', type: 'ji' },
      { name: '天马', bright: '旺', type: 'ji' }
    ],
    minorStars: ['凤阁', '天月', '天虚', '年解'],
    selfHua: ['↑权'],
    baseScore: 89,
    traits: '全盘最旺吉宫！紫府禄马配右弼，贵人运、高价值合作与长远财运极佳'
  },
  {
    idx: 3, gan: '丁', zhi: '卯', name: '夫妻宫', isBody: true, daxian: '103~112岁',
    mainStars: [{ name: '太阴', bright: '陷', selfHua: '↓禄↑科' }],
    auxStars: [
      { name: '擎羊', bright: '陷', type: 'sha' },
      { name: '铃星', bright: '利', type: 'sha' }
    ],
    minorStars: ['大耗', '龙德'],
    selfHua: ['↓禄', '↑科'],
    baseScore: 54,
    traits: '身宫所在，太阴落陷逢羊铃大耗，情绪敏感易有波折与冲动花销，宜温柔沟通'
  },
  {
    idx: 4, gan: '戊', zhi: '辰', name: '兄弟宫', daxian: '113~122岁',
    mainStars: [{ name: '贪狼', bright: '庙', selfHua: '↓禄' }],
    auxStars: [{ name: '地劫', bright: '陷', type: 'sha' }],
    minorStars: ['三台', '解神', '蜚廉', '华盖'],
    selfHua: ['↓禄'],
    baseScore: 68,
    traits: '贪狼庙旺具魅力与灵感，但逢地劫自化禄，防一时兴起、预期落差与盲目破财'
  },
  {
    idx: 5, gan: '己', zhi: '巳', name: '命宫', daxian: '3~12岁',
    mainStars: [{ name: '巨门', bright: '旺' }],
    auxStars: [{ name: '文昌', bright: '庙', type: 'ji' }],
    minorStars: ['天刑', '天巫', '天厨', '劫煞', '天德'],
    selfHua: [],
    baseScore: 73,
    traits: '巨门旺配文昌庙，思辨与表达犀利，但天刑同度，说话留三分余地更顺畅'
  },
  {
    idx: 6, gan: '庚', zhi: '午', name: '父母宫', daxian: '13~22岁',
    mainStars: [
      { name: '廉贞', bright: '平', natalHua: '禄', selfHua: '↑忌' },
      { name: '天相', bright: '庙' }
    ],
    auxStars: [{ name: '地空', bright: '庙', type: 'sha' }],
    minorStars: ['旬空'],
    selfHua: ['↑忌'],
    baseScore: 66,
    traits: '廉相有体面与条理，然生禄逢向心忌加双空，易遇计划微调或与权威观点碰撞'
  },
  {
    idx: 7, gan: '辛', zhi: '未', name: '福德宫', daxian: '23~32岁',
    mainStars: [{ name: '天梁', bright: '旺' }],
    auxStars: [
      { name: '天钺', bright: '旺', type: 'ji' },
      { name: '火星', bright: '利', type: 'sha' }
    ],
    minorStars: ['红鸾', '天官', '封诰', '旬空', '寡宿'],
    selfHua: [],
    baseScore: 72,
    traits: '天梁天钺遇难呈祥、有长辈/贵人照拂，但火星寡宿同度，谨防内心焦躁'
  },
  {
    idx: 8, gan: '壬', zhi: '申', name: '田宅宫', daxian: '33~42岁',
    mainStars: [{ name: '七杀', bright: '庙' }],
    auxStars: [],
    minorStars: ['恩光', '截空'],
    selfHua: [],
    baseScore: 77,
    traits: '七杀入庙独坐，果断干练、执行力拉满，对宫紫府禄马拱照，利于破局与断舍离'
  },
  {
    idx: 9, gan: '癸', zhi: '酉', name: '官禄宫', daxian: '43~52岁',
    mainStars: [{ name: '天同', bright: '平', selfHua: '↑权' }],
    auxStars: [{ name: '文曲', bright: '庙', type: 'ji' }],
    minorStars: ['天姚', '天福', '截空', '天空', '咸池', '破碎'],
    selfHua: ['↑权'],
    baseScore: 74,
    traits: '天同配文曲天姚，亲和力与审美在线，利于协调沟通、创意发挥与轻松拿结果'
  },
  {
    idx: 10, gan: '甲', zhi: '戌', name: '交友宫', isLaiYin: true, daxian: '53~62岁',
    mainStars: [{ name: '武曲', bright: '庙', natalHua: '科', selfHua: '↓科' }],
    auxStars: [],
    minorStars: ['八座', '天伤', '天哭', '阴煞'],
    selfHua: ['↓科'],
    baseScore: 75,
    traits: '来因宫武曲庙科，务实高效、重专业口碑与信用，靠硬实力说话最吃香'
  },
  {
    idx: 11, gan: '乙', zhi: '亥', name: '迁移宫', daxian: '63~72岁',
    mainStars: [{ name: '太阳', bright: '陷', natalHua: '忌' }],
    auxStars: [],
    minorStars: ['天寿', '台辅', '孤辰'],
    selfHua: [],
    baseScore: 51,
    traits: '太阳落陷逢生年忌加孤辰，外在压力与劳心感偏重，宜低调蓄力、护眼护心'
  }
];

export const STAR_PALACE_IDX = {
  '破军': 0, '左辅': 0,
  '天机': 1,
  '紫微': 2, '天府': 2, '右弼': 2,
  '太阴': 3,
  '贪狼': 4,
  '巨门': 5, '文昌': 5,
  '廉贞': 6, '天相': 6,
  '天梁': 7,
  '七杀': 8,
  '天同': 9, '文曲': 9,
  '武曲': 10,
  '太阳': 11
};

export const SIHUA_TABLE = {
  '甲': { lu: '廉贞', quan: '破军', ke: '武曲', ji: '太阳' },
  '乙': { lu: '天机', quan: '天梁', ke: '紫微', ji: '太阴' },
  '丙': { lu: '天同', quan: '天机', ke: '文昌', ji: '廉贞' },
  '丁': { lu: '太阴', quan: '天同', ke: '天机', ji: '巨门' },
  '戊': { lu: '贪狼', quan: '太阴', ke: '右弼', ji: '天机' },
  '己': { lu: '武曲', quan: '贪狼', ke: '天梁', ji: '文曲' },
  '庚': { lu: '太阳', quan: '武曲', ke: '太阴', ji: '天同' },
  '辛': { lu: '巨门', quan: '太阳', ke: '文曲', ji: '文昌' },
  '壬': { lu: '天梁', quan: '紫微', ke: '左辅', ji: '武曲' },
  '癸': { lu: '破军', quan: '巨门', ke: '太阴', ji: '贪狼' }
};

function expandSihua(stem, layerLabel) {
  const row = SIHUA_TABLE[stem];
  return {
    stem,
    layer: layerLabel,
    lu: { star: row.lu, palaceIdx: STAR_PALACE_IDX[row.lu], palaceName: NATAL_PALACES[STAR_PALACE_IDX[row.lu]].name },
    quan: { star: row.quan, palaceIdx: STAR_PALACE_IDX[row.quan], palaceName: NATAL_PALACES[STAR_PALACE_IDX[row.quan]].name },
    ke: { star: row.ke, palaceIdx: STAR_PALACE_IDX[row.ke], palaceName: NATAL_PALACES[STAR_PALACE_IDX[row.ke]].name },
    ji: { star: row.ji, palaceIdx: STAR_PALACE_IDX[row.ji], palaceName: NATAL_PALACES[STAR_PALACE_IDX[row.ji]].name }
  };
}

// 计算某日完整四层叠宫、四化分布及五维量化分数
export function computeDailyChart(date) {
  const lunar = solarToLunar(date);
  const daxianStep = Math.max(0, Math.floor((lunar.nominalAge - 3) / 10));
  const daxianIdx = mod(5 + daxianStep, 12);
  const flowYearIdx = lunar.yearBranchIdx;
  const flowYearDoujunIdx = mod(NATAL_PROFILE.ziDoujunIdx + flowYearIdx, 12);
  const flowMonthIdx = mod(flowYearDoujunIdx + lunar.ziweiLunarMonth - 1, 12);
  const flowDayIdx = mod(flowMonthIdx + lunar.lunarDay - 1, 12);

  const daxianPalace = NATAL_PALACES[daxianIdx];
  const flowYearPalace = NATAL_PALACES[flowYearIdx];
  const flowMonthPalace = NATAL_PALACES[flowMonthIdx];
  const flowDayPalace = NATAL_PALACES[flowDayIdx];

  const sihua = {
    natal: expandSihua(NATAL_PROFILE.natalStem, '生年'),
    daxian: expandSihua(daxianPalace.gan, '大限'),
    flowYear: expandSihua(STEMS[lunar.yearStemIdx], '流年'),
    flowMonth: expandSihua(flowMonthPalace.gan, '流月'),
    flowDay: expandSihua(STEMS[lunar.dayStemIdx], '流日')
  };

  // 为每个本命宫位汇总所有叠入的四化标签与能量分值
  const palaceHuaMap = Array.from({ length: 12 }, () => ({ tags: [], delta: 0, luCount: 0, quanCount: 0, keCount: 0, jiCount: 0 }));
  const layerWeights = [
    { obj: sihua.natal, lu: 3, quan: 2, ke: 2, ji: -4 },
    { obj: sihua.daxian, lu: 3, quan: 2, ke: 2, ji: -4 },
    { obj: sihua.flowYear, lu: 4, quan: 3, ke: 3, ji: -5 },
    { obj: sihua.flowMonth, lu: 5, quan: 3, ke: 3, ji: -6 },
    { obj: sihua.flowDay, lu: 11, quan: 7, ke: 6, ji: -14 }
  ];

  for (const lw of layerWeights) {
    const { obj } = lw;
    const apply = (type, item, scoreVal) => {
      const bucket = palaceHuaMap[item.palaceIdx];
      bucket.tags.push({ layer: obj.layer, type, star: item.star });
      bucket.delta += scoreVal;
      if (type === '禄') bucket.luCount++;
      if (type === '权') bucket.quanCount++;
      if (type === '科') bucket.keCount++;
      if (type === '忌') bucket.jiCount++;
    };
    apply('禄', obj.lu, lw.lu);
    apply('权', obj.quan, lw.quan);
    apply('科', obj.ke, lw.ke);
    apply('忌', obj.ji, lw.ji);
  }

  // 对宫冲照效应（流日化忌冲对宫会产生明显波动）
  const dayJiOppositeIdx = mod(sihua.flowDay.ji.palaceIdx + 6, 12);
  palaceHuaMap[dayJiOppositeIdx].delta -= 7;
  const dayLuOppositeIdx = mod(sihua.flowDay.lu.palaceIdx + 6, 12);
  palaceHuaMap[dayLuOppositeIdx].delta += 4;

  // 流日十二宫映射 (逆数)
  const dailyPalaces = {
    ming: NATAL_PALACES[flowDayIdx],
    xiongdi: NATAL_PALACES[mod(flowDayIdx - 1, 12)],
    fuqi: NATAL_PALACES[mod(flowDayIdx - 2, 12)],
    zinv: NATAL_PALACES[mod(flowDayIdx - 3, 12)],
    caibo: NATAL_PALACES[mod(flowDayIdx - 4, 12)],
    jie: NATAL_PALACES[mod(flowDayIdx - 5, 12)],
    qianyi: NATAL_PALACES[mod(flowDayIdx - 6, 12)],
    jiaoyou: NATAL_PALACES[mod(flowDayIdx - 7, 12)],
    guanlu: NATAL_PALACES[mod(flowDayIdx - 8, 12)],
    tianzhai: NATAL_PALACES[mod(flowDayIdx - 9, 12)],
    fude: NATAL_PALACES[mod(flowDayIdx - 10, 12)],
    fumu: NATAL_PALACES[mod(flowDayIdx - 11, 12)]
  };

  function scorePalace(palaceIdx) {
    const base = NATAL_PALACES[palaceIdx].baseScore;
    const hua = palaceHuaMap[palaceIdx];
    // 禄忌交战额外扣减稳定性
    const conflictPenalty = (hua.luCount > 0 && hua.jiCount > 0) ? -4 : 0;
    return base + hua.delta + conflictPenalty;
  }

  function clampScore(val) {
    return Math.max(42, Math.min(96, Math.round(val)));
  }

  // 五大日常维度评分（严格按紫微对应宫职加权：爱情/财富/出行/学习/人际）
  const loveScore = clampScore(scorePalace(dailyPalaces.fuqi.idx) * 0.72 + scorePalace(dailyPalaces.zinv.idx) * 0.28);
  const wealthScore = clampScore(scorePalace(dailyPalaces.caibo.idx) * 0.74 + scorePalace(dailyPalaces.zinv.idx) * 0.16 + scorePalace(dailyPalaces.tianzhai.idx) * 0.10);
  const travelScore = clampScore(scorePalace(dailyPalaces.qianyi.idx) * 0.72 + scorePalace(dailyPalaces.ming.idx) * 0.16 + scorePalace(dailyPalaces.jie.idx) * 0.12);
  const studyScore = clampScore(scorePalace(dailyPalaces.guanlu.idx) * 0.45 + scorePalace(dailyPalaces.ming.idx) * 0.35 + scorePalace(5) * 0.20); // 融合命宫文昌
  const socialScore = clampScore(scorePalace(dailyPalaces.jiaoyou.idx) * 0.56 + scorePalace(dailyPalaces.xiongdi.idx) * 0.30 + scorePalace(dailyPalaces.fumu.idx) * 0.14);
  const healthScore = clampScore(scorePalace(dailyPalaces.jie.idx) * 0.60 + scorePalace(dailyPalaces.fude.idx) * 0.25 + scorePalace(dailyPalaces.ming.idx) * 0.15);

  // 综合分：五维均分与流日命宫底色融合
  const mingScore = clampScore(scorePalace(dailyPalaces.ming.idx));
  const overallScore = clampScore(
    (loveScore + wealthScore + travelScore + studyScore + socialScore) / 5 * 0.78 + mingScore * 0.22
  );

  return {
    lunar,
    daxianStep: daxianStep + 1,
    daxianPalace,
    flowYearPalace,
    flowMonthPalace,
    flowDayPalace,
    sihua,
    palaceHuaMap,
    dailyPalaces,
    scores: {
      overall: overallScore,
      love: loveScore,
      wealth: wealthScore,
      travel: travelScore,
      study: studyScore,
      social: socialScore,
      health: healthScore
    }
  };
}

// 计算周走势（以某日为基准获取所在周或前后共7天）
export function computeWeekStrip(centerDate) {
  const list = [];
  for (let offset = -2; offset <= 4; offset++) {
    const d = addDays(centerDate, offset);
    const chart = computeDailyChart(d);
    const prevChart = computeDailyChart(addDays(d, -1));
    const diff = chart.scores.overall - prevChart.scores.overall;
    list.push({
      date: d,
      dateStr: formatDateStr(d),
      dayNum: d.getDate(),
      weekday: chart.lunar.weekday,
      score: chart.scores.overall,
      diff,
      trend: diff >= 5 ? 'up' : (diff <= -5 ? 'down' : 'flat'),
      chart
    });
  }
  return list;
}

// 计算完整一周（周一至周日）用于“周”视图
export function computeFullWeek(anchorDate) {
  const dow = anchorDate.getDay();
  const mondayOffset = dow === 0 ? -6 : 1 - dow;
  const monday = addDays(anchorDate, mondayOffset);
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(monday, i);
    const chart = computeDailyChart(d);
    days.push({
      date: d,
      dateStr: formatDateStr(d),
      weekday: chart.lunar.weekday,
      dayNum: d.getDate(),
      chart
    });
  }
  const avg = (key) => Math.round(days.reduce((s, x) => s + x.chart.scores[key], 0) / 7);
  const sorted = [...days].sort((a, b) => b.chart.scores.overall - a.chart.scores.overall);
  return {
    rangeLabel: `${days[0].date.getMonth() + 1}月${days[0].dayNum}日 - ${days[6].date.getMonth() + 1}月${days[6].dayNum}日`,
    days,
    scores: {
      overall: avg('overall'),
      love: avg('love'),
      wealth: avg('wealth'),
      travel: avg('travel'),
      study: avg('study'),
      social: avg('social')
    },
    bestDay: sorted[0],
    watchDay: sorted[sorted.length - 1]
  };
}

// 计算整月数据用于“月”视图
export function computeMonthOverview(year, month) {
  const daysInMonth = new Date(year, month, 0).getDate();
  const firstDow = new Date(year, month - 1, 1).getDay();
  const days = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(year, month - 1, d);
    const chart = computeDailyChart(dt);
    days.push({
      day: d,
      dateStr: formatDateStr(dt),
      score: chart.scores.overall,
      lunarDay: chart.lunar.lunarDay,
      lunarText: chart.lunar.lunarText,
      chart
    });
  }
  const midChart = days[Math.min(14, days.length - 1)].chart;
  const avg = (key) => Math.round(days.reduce((s, x) => s + x.chart.scores[key], 0) / days.length);
  return {
    year,
    month,
    firstDow,
    days,
    flowMonthPalace: midChart.flowMonthPalace,
    flowMonthSihua: midChart.sihua.flowMonth,
    scores: {
      overall: avg('overall'),
      love: avg('love'),
      wealth: avg('wealth'),
      career: avg('career'),
      study: avg('study'),
      social: avg('social')
    }
  };
}

// 计算全年12个月走势用于“年”视图
export function computeYearOverview(year) {
  const months = [];
  for (let m = 1; m <= 12; m++) {
    const mid = new Date(year, m - 1, 15);
    const chart = computeDailyChart(mid);
    // 采样每月3天取平均
    const s1 = computeDailyChart(new Date(year, m - 1, 5)).scores;
    const s2 = chart.scores;
    const s3 = computeDailyChart(new Date(year, m - 1, 25)).scores;
    const overall = Math.round((s1.overall + s2.overall + s3.overall) / 3);
    months.push({
      month: m,
      overall,
      flowMonthPalace: chart.flowMonthPalace,
      flowMonthSihua: chart.sihua.flowMonth
    });
  }
  const refChart = computeDailyChart(new Date(year, 5, 15));
  const avgOverall = Math.round(months.reduce((s, x) => s + x.overall, 0) / 12);
  return {
    year,
    avgOverall,
    lunarYearGanZhi: refChart.lunar.yearGanZhi,
    nominalAge: refChart.lunar.nominalAge,
    daxianStep: refChart.daxianStep,
    daxianPalace: refChart.daxianPalace,
    daxianSihua: refChart.sihua.daxian,
    flowYearPalace: refChart.flowYearPalace,
    flowYearSihua: refChart.sihua.flowYear,
    months
  };
}
