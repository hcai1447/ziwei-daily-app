// 2000-2090 权威农历数据表 (由 .NET ChineseLunisolarCalendar 精准导出)
// 每项格式: [正月初一距当年1月1日的天数偏移, 闰月月份(0表示无闰月), 各月大小月位掩码(bit i=1表示第i+1个月为30天)]
const LUNAR_BASE_YEAR = 2000;
const LUNAR_DATA = [
  [35,0,1683],[23,4,5419],[42,0,1323],[31,0,2651],[21,2,5466],[39,0,1386],[28,7,6997],[48,0,2980],[37,0,2889],[25,5,6803],
  [44,0,2709],[33,0,1325],[22,4,2733],[40,0,2741],[30,9,5546],[49,0,1490],[38,0,3493],[27,6,7498],[46,0,3402],[35,0,3221],
  [24,4,5422],[42,0,1366],[31,0,2741],[21,2,5554],[40,0,1746],[28,6,3749],[47,0,1829],[36,0,1611],[25,5,3223],[43,0,3243],
  [33,0,1370],[22,3,2774],[41,0,2921],[30,11,5970],[49,0,2898],[38,0,2853],[27,6,6731],[45,0,2635],[34,0,1195],[23,5,1371],
  [42,0,1453],[31,0,2922],[21,2,6994],[40,0,3474],[29,7,7461],[47,0,3365],[36,0,2645],[25,5,5293],[44,0,1206],[32,0,1461],
  [22,3,3498],[41,0,3785],[31,8,7826],[49,0,3730],[38,0,3366],[27,6,2646],[45,0,2647],[34,0,1238],[23,4,1749],[42,0,1877],
  [32,0,1865],[20,3,3731],[39,0,1683],[28,7,5419],[47,0,1323],[35,0,2651],[25,5,5466],[44,0,1386],[33,0,2917],[22,4,5962],
  [41,0,2890],[30,8,6805],[49,0,2709],[37,0,1325],[26,6,2733],[45,0,2741],[35,0,1450],[23,4,2981],[42,0,3493],[32,0,3402],
  [21,3,7317],[39,0,3222],[28,7,6478],[47,0,1366],[36,0,2741],[25,5,5554],[44,0,1746],[33,0,3749],[23,4,3658],[40,0,1611],
  [29,8,3223]
];

export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
export const STEM_ELEMENTS = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];
export const BRANCH_ELEMENTS = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水'];
export const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
export const WEEKDAYS_FULL = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

const LUNAR_MONTH_NAMES = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
const LUNAR_DAY_NAMES = [
  '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'
];

export function mod(a, m) {
  return ((a % m) + m) % m;
}

export function formatDateStr(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateStr(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(date, offset) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset);
}

function utcDays(year, month, day) {
  return Math.floor(Date.UTC(year, month - 1, day) / 86400000);
}

function getNewYearUtcDays(year) {
  const idx = year - LUNAR_BASE_YEAR;
  if (idx < 0 || idx >= LUNAR_DATA.length) {
    throw new Error(`超出支持的农历年份范围 (2000-2090): ${year}`);
  }
  return utcDays(year, 1, 1) + LUNAR_DATA[idx][0];
}

export function solarToLunar(date) {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const targetUtc = utcDays(y, m, d);

  let lunarYear = y;
  let nyUtc = getNewYearUtcDays(lunarYear);
  if (targetUtc < nyUtc) {
    lunarYear -= 1;
    nyUtc = getNewYearUtcDays(lunarYear);
  }

  let diff = targetUtc - nyUtc;
  const [, leapMonth, mask] = LUNAR_DATA[lunarYear - LUNAR_BASE_YEAR];
  const totalMonths = leapMonth > 0 ? 13 : 12;

  let rawMonth = 1;
  for (let i = 0; i < totalMonths; i++) {
    const daysInMonth = (mask & (1 << i)) ? 30 : 29;
    if (diff < daysInMonth) {
      rawMonth = i + 1;
      break;
    }
    diff -= daysInMonth;
  }

  const lunarDay = diff + 1;
  let isLeap = false;
  let lunarMonth = rawMonth;

  if (leapMonth > 0) {
    const leapRawIndex = leapMonth + 1;
    if (rawMonth === leapRawIndex) {
      isLeap = true;
      lunarMonth = leapMonth;
    } else if (rawMonth > leapRawIndex) {
      lunarMonth = rawMonth - 1;
    }
  }

  // 紫微斗数闰月惯例：前15日归本月，16日及以后归下月
  let ziweiLunarMonth = lunarMonth;
  if (isLeap && lunarDay >= 16) {
    ziweiLunarMonth = lunarMonth === 12 ? 1 : lunarMonth + 1;
  }

  // 2004 = 甲申年 (stem=0, branch=8)
  const yearDiff = lunarYear - 2004;
  const yearStemIdx = mod(yearDiff, 10);
  const yearBranchIdx = mod(8 + yearDiff, 12);

  // 五虎遁月干
  const firstMonthStemMap = [2, 4, 6, 8, 0, 2, 4, 6, 8, 0];
  const monthStemIdx = mod(firstMonthStemMap[yearStemIdx] + ziweiLunarMonth - 1, 10);

  // 基准日：2004-10-18 = 庚午日 (stem=6, branch=6)
  const daysFromBirth = targetUtc - utcDays(2004, 10, 18);
  const dayStemIdx = mod(6 + daysFromBirth, 10);
  const dayBranchIdx = mod(6 + daysFromBirth, 12);

  const leapPrefix = isLeap ? '闰' : '';
  const lunarMonthName = `${leapPrefix}${LUNAR_MONTH_NAMES[lunarMonth - 1]}月`;
  const lunarDayName = LUNAR_DAY_NAMES[lunarDay - 1] || `${lunarDay}日`;

  return {
    solarDate: formatDateStr(date),
    year: y,
    month: m,
    day: d,
    weekdayIdx: date.getDay(),
    weekday: WEEKDAYS[date.getDay()],
    weekdayFull: WEEKDAYS_FULL[date.getDay()],
    lunarYear,
    lunarMonth,
    lunarDay,
    isLeap,
    ziweiLunarMonth,
    lunarText: `${lunarMonthName}${lunarDayName}`,
    yearStemIdx,
    yearBranchIdx,
    yearGanZhi: `${STEMS[yearStemIdx]}${BRANCHES[yearBranchIdx]}`,
    monthStemIdx,
    dayStemIdx,
    dayBranchIdx,
    dayGanZhi: `${STEMS[dayStemIdx]}${BRANCHES[dayBranchIdx]}`,
    dayElement: STEM_ELEMENTS[dayStemIdx],
    dayBranchElement: BRANCH_ELEMENTS[dayBranchIdx],
    nominalAge: lunarYear - 2004 + 1
  };
}
