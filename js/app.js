import { formatDateStr, parseDateStr } from './lunar.js';
import {
  NATAL_PROFILE,
  NATAL_PALACES,
  computeDailyChart,
  computeWeekStrip,
  computeFullWeek,
  computeMonthOverview,
  computeYearOverview
} from './ziwei-engine.js';
import { generateFallbackContent } from './content-generator.js';

const DIM_META = [
  { key: 'love', label: '爱情', barClass: 'bar-love', title: '爱情提醒' },
  { key: 'wealth', label: '财富', barClass: 'bar-wealth', title: '财富提醒' },
  { key: 'travel', label: '出行', barClass: 'bar-travel', title: '出行提醒' },
  { key: 'study', label: '学习', barClass: 'bar-study', title: '学习提醒' },
  { key: 'social', label: '人际', barClass: 'bar-social', title: '人际提醒' }
];

const YEAR_PLAN_NOTES = {
  2026: '步入第3大限【辛未】第一年，流命在父母宫逢廉贞向心忌。核心策略：学会向上管理、多拿结果少顶撞权威，稳稳扎根大平台。',
  2027: '红鸾叠大命，桃花与个人魅力明显升温，但本命巨门禄忌交战，职场与感情保持理性沟通，忌嘴快伤人。',
  2028: '流命七杀入庙，有主动求变、跨界或出差拓展契机；注意控制大额情绪消费。',
  2029: '文书与专业细节打磨年，借人脉口碑打开新窗口，重要合同与方案务必复核两遍。',
  2030: '大官太阳权忌引动，工作强度与外派变动较大，扛住高压就能换来清晰的话语权。',
  2031: '本大限核心硬仗与分水岭，打赢关键项目即可立住行业招牌，严守合规与情绪稳定。',
  2032: '运势明显转顺，得高层与前辈赏识，适合冲刺职级与核心骨干位置。',
  2033: '财运与专业话语权双升，适合考取高阶资质、谈薪与筹备成家计划。',
  2034: '流命踏入豪华紫府禄马子女宫！事业平台跃升、成家置产与喜讯并至。',
  2035: '踏入身宫夫妻宫，感情与生活进入成熟定型期，无缝衔接 33 岁壬申七杀大爆发大限。'
};

const state = {
  todayStr: formatDateStr(new Date()),
  selectedDate: new Date(),
  activeTab: 'day',
  selectedDim: null,
  allDimsExpanded: false,
  activeQaIdx: 0,
  qaOpen: false,
  clothingOpen: false,
  aiCache: new Map(),
  currentChart: null,
  currentContent: null
};

const $ = (id) => document.getElementById(id);

function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add('hidden'), 2200);
}

async function fetchAiDailyJson(dateStr) {
  if (state.aiCache.has(dateStr)) {
    return state.aiCache.get(dateStr);
  }
  try {
    const res = await fetch(`./data/daily/${dateStr}.json?v=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) {
      state.aiCache.set(dateStr, null);
      return null;
    }
    const json = await res.json();
    state.aiCache.set(dateStr, json);
    return json;
  } catch {
    state.aiCache.set(dateStr, null);
    return null;
  }
}

function mergeContent(chart, aiJson) {
  const fallback = generateFallbackContent(chart);
  if (!aiJson) return fallback;
  // 兼容旧版 JSON 中可能出现的 career 键名，无缝映射到当前 5 维
  const safeSpotlightKey = aiJson.spotlightKey === 'career' ? fallback.spotlightKey : (aiJson.spotlightKey || fallback.spotlightKey);
  return {
    ...fallback,
    ...aiJson,
    spotlightKey: safeSpotlightKey,
    source: 'ai',
    scores: { ...fallback.scores, ...(aiJson.scores || {}) },
    banner: { ...fallback.banner, ...(aiJson.banner || {}) },
    details: { ...fallback.details, ...(aiJson.details || {}) },
    clothing: { ...fallback.clothing, ...(aiJson.clothing || {}) },
    oracle: { ...fallback.oracle, ...(aiJson.oracle || {}) },
    quickQuestions: Array.isArray(aiJson.quickQuestions) && aiJson.quickQuestions.length
      ? aiJson.quickQuestions
      : fallback.quickQuestions
  };
}

function renderWeekStrip() {
  const container = $('weekStrip');
  const selectedStr = formatDateStr(state.selectedDate);
  const strip = computeWeekStrip(state.selectedDate);

  container.innerHTML = strip.map((item) => {
    const isSelected = item.dateStr === selectedStr;
    const isToday = item.dateStr === state.todayStr;

    if (isSelected && isToday) {
      return `
        <button class="day-pill active is-today-pill" data-date="${item.dateStr}">
          <span class="today-word">今天</span>
        </button>
      `;
    }

    let bottomHtml = `<span class="dt">${item.dayNum}</span>`;
    if (!isSelected && item.trend === 'down') {
      bottomHtml = `<span class="trend-tag trend-down">下降↓</span>`;
    } else if (!isSelected && item.trend === 'up') {
      bottomHtml = `<span class="trend-tag trend-up">上升↑</span>`;
    }

    return `
      <button class="day-pill ${isSelected ? 'active' : ''}" data-date="${item.dateStr}">
        <span class="wk">${isToday ? '今天' : item.weekday}</span>
        ${bottomHtml}
      </button>
    `;
  }).join('');

  container.querySelectorAll('.day-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectDate(parseDateStr(btn.dataset.date));
    });
  });
}

function renderDimBars(content) {
  const activeKey = state.selectedDim || content.spotlightKey;
  $('dimBars').innerHTML = DIM_META.map((d) => {
    const val = content.scores[d.key] ?? 70;
    const isSel = activeKey === d.key;
    const pct = Math.max(18, Math.min(100, Math.round(((val - 28) / 72) * 100)));
    return `
      <button class="dim-col ${isSel ? 'selected' : ''}" data-dim="${d.key}">
        <div class="bar-track">
          <div class="bar-fill ${d.barClass}" style="height:${pct}%"></div>
        </div>
        <div class="dim-score">${val}</div>
        <div class="dim-label">${d.label} ›</div>
      </button>
    `;
  }).join('');

  $('dimBars').querySelectorAll('.dim-col').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedDim = btn.dataset.dim;
      renderDayCard(state.currentChart, state.currentContent);
    });
  });
}

function renderDayCard(chart, content) {
  $('overallScore').textContent = content.scores.overall;
  $('lunarBadge').textContent = `${chart.lunar.lunarText} · ${chart.lunar.weekday}`;

  renderDimBars(content);

  // 抽卡横幅
  $('bannerTitle').textContent = content.banner.title;
  $('bannerSubtitle').textContent = content.banner.subtitle;
  $('bannerBtnText').textContent = content.banner.btnText || '免费抽卡';

  // 核心白卡头部
  $('ganzhiPill').textContent = `${chart.lunar.yearGanZhi}年 · ${chart.lunar.dayGanZhi}日 · 流日${chart.flowDayPalace.zhi}宫 ›`;
  const badge = $('sourceBadge');
  if (content.source === 'ai') {
    badge.textContent = 'AI 深度定制 ›';
    badge.classList.add('is-ai');
  } else {
    badge.textContent = '紫微引擎实时推演 ›';
    badge.classList.remove('is-ai');
  }

  $('overviewText').textContent = content.overview;

  // 当前高亮维度提醒
  const activeKey = state.selectedDim || content.spotlightKey;
  const meta = DIM_META.find((d) => d.key === activeKey) || DIM_META[1];
  $('spotlightTitle').textContent = meta.title;
  $('spotlightBody').textContent = content.details[activeKey] || content.details.wealth;

  // 全部维度折叠区
  const allPanel = $('allDimsPanel');
  const toggleBtn = $('btnToggleAllDims');
  if (state.allDimsExpanded) {
    allPanel.classList.remove('hidden');
    toggleBtn.textContent = '收起';
    const items = [
      ...DIM_META.map((m) => ({ label: m.label, score: `${content.scores[m.key]}分`, text: content.details[m.key] })),
      { label: '身心与睡眠', score: `${content.scores.health}分`, text: content.details.health }
    ];
    allPanel.innerHTML = items.map((it) => `
      <div class="dim-detail-item">
        <div class="dim-detail-head">
          <span>${it.label}</span>
          <span class="dim-detail-score">${it.score}</span>
        </div>
        <div class="dim-detail-text">${it.text}</div>
      </div>
    `).join('');
  } else {
    allPanel.classList.add('hidden');
    toggleBtn.textContent = '展开全部5维';
  }

  // 建议 / 避免
  $('doText').textContent = (content.doList || []).join('、');
  $('avoidText').textContent = (content.avoidList || []).join('、');

  // 快捷问答
  const qaList = content.quickQuestions || [];
  const qaIdx = Math.min(state.activeQaIdx, Math.max(0, qaList.length - 1));
  const activeQa = qaList[qaIdx];
  $('qaQuestionText').textContent = activeQa ? activeQa.q : '最近财运怎么样？';
  const qaBar = $('quickQaBar');
  const qaBox = $('qaAnswerBox');
  if (state.qaOpen && activeQa) {
    qaBar.classList.add('open');
    qaBox.classList.remove('hidden');
    qaBox.innerHTML = `
      <div class="qa-tabs">
        ${qaList.map((item, idx) => `<button class="qa-chip ${idx === qaIdx ? 'active' : ''}" data-qa-idx="${idx}">${item.q}</button>`).join('')}
      </div>
      <div>${activeQa.a}</div>
    `;
    qaBox.querySelectorAll('.qa-chip').forEach((chip) => {
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        state.activeQaIdx = Number(chip.dataset.qaIdx);
        renderDayCard(state.currentChart, state.currentContent);
      });
    });
  } else {
    qaBar.classList.remove('open');
    qaBox.classList.add('hidden');
  }

  // 底部五色穿衣
  $('clothingSummary').textContent = `今日五色穿衣：${content.clothing.summary}`;
  const cCard = $('clothingCard');
  const cDetail = $('clothingDetail');
  if (state.clothingOpen) {
    cCard.classList.add('open');
    cDetail.classList.remove('hidden');
    cDetail.innerHTML = `
      <div><strong>当日五行：</strong>${content.clothing.element}</div>
      <div style="margin-top:4px;"><strong>宜穿色系：</strong>${content.clothing.good}</div>
      <div style="margin-top:4px;"><strong>少穿色系：</strong>${content.clothing.avoid}</div>
      <div style="margin-top:4px;">${content.clothing.reason}</div>
    `;
  } else {
    cCard.classList.remove('open');
    cDetail.classList.add('hidden');
  }
}

function renderWeekView() {
  const wk = computeFullWeek(state.selectedDate);
  const el = $('viewWeek');
  el.innerHTML = `
    <div class="card summary-hero">
      <div class="summary-top">
        <div>
          <div class="summary-title">本周综合运势 · ${wk.scores.overall}分</div>
          <div class="summary-sub">${wk.rangeLabel}（点击柱条直达当日）</div>
        </div>
      </div>
      <div class="trend-chart-row">
        ${wk.days.map((d) => {
          const s = d.chart.scores.overall;
          const h = Math.max(22, Math.round(((s - 35) / 65) * 78));
          const cls = s >= 78 ? 'high' : (s < 64 ? 'low' : '');
          return `
            <div class="trend-bar-col" data-jump="${d.dateStr}">
              <span class="trend-bar-num">${s}</span>
              <div class="trend-bar-stick ${cls}" style="height:${h}px"></div>
              <span class="trend-bar-lbl">${d.weekday.replace('周', '')}</span>
            </div>
          `;
        }).join('')}
      </div>
      <div class="highlight-chip-row">
        <span class="h-chip">本周高峰：${wk.bestDay.weekday}（${wk.bestDay.chart.scores.overall}分）</span>
        <span class="h-chip">重点稳守：${wk.watchDay.weekday}（${wk.watchDay.chart.scores.overall}分）</span>
      </div>
    </div>

    <div class="card summary-hero">
      <div class="summary-title" style="margin-bottom:10px;">本周五维均分与行动节奏</div>
      <div class="info-list">
        <div><strong>爱情 ${wk.scores.love}分 · 人际 ${wk.scores.social}分：</strong>把重要约会或关键社交优先安排在 <strong>${wk.bestDay.weekday}</strong>，低分日少凑消耗精力的泛社交局。</div>
        <div><strong>财富 ${wk.scores.wealth}分：</strong>本周适合在流日财帛走旺时做复盘与理性消费，避开情绪化冲动买单。</div>
        <div><strong>出行 ${wk.scores.travel}分 · 学习 ${wk.scores.study}分：</strong>远行或重要外出办事尽量安排在高分日，低分出行日提前 10 分钟出门防拥堵；学习借巨门文昌优势，复核细节最稳妥。</div>
      </div>
    </div>
  `;

  el.querySelectorAll('[data-jump]').forEach((node) => {
    node.addEventListener('click', () => {
      switchTab('day');
      selectDate(parseDateStr(node.dataset.jump));
    });
  });
}

function renderMonthView() {
  const y = state.selectedDate.getFullYear();
  const m = state.selectedDate.getMonth() + 1;
  const mo = computeMonthOverview(y, m);
  const selectedStr = formatDateStr(state.selectedDate);

  const blanks = Array.from({ length: mo.firstDow }, () => '<div></div>').join('');
  const cells = mo.days.map((d) => {
    const cls = d.score >= 78 ? 'score-high' : (d.score < 64 ? 'score-low' : 'score-mid');
    return `
      <button class="cal-cell ${d.dateStr === selectedStr ? 'is-selected' : ''}" data-jump="${d.dateStr}">
        <span class="cal-d">${d.day}</span>
        <span class="cal-s ${cls}">${d.score}</span>
      </button>
    `;
  }).join('');

  const el = $('viewMonth');
  el.innerHTML = `
    <div class="card summary-hero">
      <div class="summary-top">
        <div>
          <div class="summary-title">${y}年${m}月运势 · 均分 ${mo.scores.overall}</div>
          <div class="summary-sub">流月命宫叠本命【${mo.flowMonthPalace.gan}${mo.flowMonthPalace.zhi} ${mo.flowMonthPalace.name}】</div>
        </div>
      </div>
      <div class="info-list" style="margin-bottom:10px;">
        <div><strong>流月四化：</strong>禄 ${mo.flowMonthSihua.lu.star}（${mo.flowMonthSihua.lu.palaceName}）· 权 ${mo.flowMonthSihua.quan.star} · 科 ${mo.flowMonthSihua.ke.star} · 忌 ${mo.flowMonthSihua.ji.star}（${mo.flowMonthSihua.ji.palaceName}）</div>
        <div><strong>宫位主题：</strong>${mo.flowMonthPalace.traits}</div>
      </div>
      <div class="month-calendar">
        <div class="cal-head">日</div><div class="cal-head">一</div><div class="cal-head">二</div>
        <div class="cal-head">三</div><div class="cal-head">四</div><div class="cal-head">五</div><div class="cal-head">六</div>
        ${blanks}${cells}
      </div>
    </div>
  `;

  el.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchTab('day');
      selectDate(parseDateStr(btn.dataset.jump));
    });
  });
}

function renderYearView() {
  const y = state.selectedDate.getFullYear();
  const yr = computeYearOverview(y);
  const yearNote = YEAR_PLAN_NOTES[y] || `当前处于第${yr.daxianStep}大限【${yr.daxianPalace.gan}${yr.daxianPalace.zhi} ${yr.daxianPalace.name}】，流年命宫叠本命【${yr.flowYearPalace.name}】。`;

  const el = $('viewYear');
  el.innerHTML = `
    <div class="card summary-hero">
      <div class="summary-top">
        <div>
          <div class="summary-title">${y} ${yr.lunarYearGanZhi}年（${yr.nominalAge}虚岁）</div>
          <div class="summary-sub">第${yr.daxianStep}大限【${yr.daxianPalace.gan}${yr.daxianPalace.zhi} ${yr.daxianPalace.name}】 · 全年均分 ${yr.avgOverall}</div>
        </div>
      </div>
      <div class="info-list">
        <div><strong>流年四化：</strong>禄 ${yr.flowYearSihua.lu.star}（${yr.flowYearSihua.lu.palaceName}）｜权 ${yr.flowYearSihua.quan.star}｜科 ${yr.flowYearSihua.ke.star}｜忌 ${yr.flowYearSihua.ji.star}（${yr.flowYearSihua.ji.palaceName}）</div>
        <div><strong>年度指引：</strong>${yearNote}</div>
      </div>

      <div class="year-months-grid">
        ${yr.months.map((m) => {
          const cls = m.overall >= 76 ? 'score-high' : (m.overall < 66 ? 'score-low' : 'score-mid');
          return `
            <div class="ym-card" data-jump-month="${m.month}">
              <div class="ym-top">
                <span>${m.month}月</span>
                <span class="${cls}">${m.overall}分</span>
              </div>
              <div class="ym-palace">叠${m.flowMonthPalace.name}</div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;

  el.querySelectorAll('[data-jump-month]').forEach((node) => {
    node.addEventListener('click', () => {
      const targetMonth = Number(node.dataset.jumpMonth);
      state.selectedDate = new Date(y, targetMonth - 1, 15);
      switchTab('month');
    });
  });
}

// 渲染传统紫微十二宫方盘（标准顺时针外圈 4x4 布局）
function renderZiweiModal(chart) {
  $('chartModalSub').textContent = `${chart.lunar.solarDate}（${chart.lunar.yearGanZhi}年 ${chart.lunar.lunarText} · ${chart.lunar.dayGanZhi}日）`;

  // 4x4 外圈对应地支索引（上排: 巳5 午6 未7 申8；右列: 酉9 戌10；下排右到左: 亥11 子0 丑1 寅2；左列下到上: 卯3 辰4）
  const gridSlots = [
    { idx: 5, r: 1, c: 1 }, { idx: 6, r: 1, c: 2 }, { idx: 7, r: 1, c: 3 }, { idx: 8, r: 1, c: 4 },
    { idx: 4, r: 2, c: 1 },                                                 { idx: 9, r: 2, c: 4 },
    { idx: 3, r: 3, c: 1 },                                                 { idx: 10, r: 3, c: 4 },
    { idx: 2, r: 4, c: 1 }, { idx: 1, r: 4, c: 2 }, { idx: 0, r: 4, c: 3 }, { idx: 11, r: 4, c: 4 }
  ];

  const cellsHtml = gridSlots.map((slot) => {
    const p = NATAL_PALACES[slot.idx];
    const hua = chart.palaceHuaMap[slot.idx];
    const isDayMing = slot.idx === chart.flowDayPalace.idx;

    const layerTags = [];
    if (slot.idx === chart.daxianPalace.idx) layerTags.push('大限');
    if (slot.idx === chart.flowYearPalace.idx) layerTags.push('流年');
    if (slot.idx === chart.flowMonthPalace.idx) layerTags.push('流月');
    if (isDayMing) layerTags.push('流日');
    if (p.isBody) layerTags.push('身');
    if (p.isLaiYin) layerTags.push('来因');

    const starHtml = [
      ...p.mainStars.map((s) => `<span class="zw-main">${s.name}${s.bright}${s.natalHua ? `[${s.natalHua}]` : ''}</span>`),
      ...p.auxStars.map((s) => `<span class="${s.type === 'ji' ? 'zw-aux' : 'zw-sha'}">${s.name}</span>`)
    ].join('');

    const dayHuaHtml = hua.tags
      .filter((t) => t.layer === '流日' || t.layer === '流月')
      .map((t) => {
        const cls = t.type === '禄' ? 'b-lu' : (t.type === '权' ? 'b-quan' : (t.type === '科' ? 'b-ke' : 'b-ji'));
        return `<span class="zw-badge ${cls}">${t.layer === '流日' ? '日' : '月'}${t.type}</span>`;
      }).join('');

    const layerHtml = layerTags.map((t) => `<span class="zw-badge b-layer">${t}</span>`).join('');

    return `
      <div class="zw-cell ${isDayMing ? 'is-day-ming' : ''}" style="grid-row:${slot.r};grid-column:${slot.c};">
        <div class="zw-stars">${starHtml}</div>
        <div class="zw-badges">${layerHtml}${dayHuaHtml}</div>
        <div class="zw-foot">
          <span class="zw-pname">${p.name}</span>
          <span class="zw-gz">${p.gan}${p.zhi}</span>
        </div>
      </div>
    `;
  }).join('');

  const centerHtml = `
    <div class="zw-center">
      <div class="zw-center-title">阳男 · 木三局</div>
      <div class="zw-center-meta">
        ${NATAL_PROFILE.birthLunar}<br/>
        命主：武曲｜身主：天梁<br/>
        第${chart.daxianStep}大限：${chart.daxianPalace.gan}${chart.daxianPalace.zhi}<br/>
        流日：${chart.lunar.dayGanZhi}日(${chart.flowDayPalace.zhi}宫)
      </div>
    </div>
  `;

  $('ziweiGrid').innerHTML = cellsHtml + centerHtml;

  const fd = chart.sihua.flowDay;
  const fm = chart.sihua.flowMonth;
  $('sihuaSummaryBox').innerHTML = `
    <div><strong>今日流日四化（${fd.stem}干）：</strong>禄 ${fd.lu.star}(${fd.lu.palaceName}) · 权 ${fd.quan.star}(${fd.quan.palaceName}) · 科 ${fd.ke.star}(${fd.ke.palaceName}) · 忌 ${fd.ji.star}(${fd.ji.palaceName})</div>
    <div style="margin-top:4px;"><strong>本月流月四化（${fm.stem}干）：</strong>禄 ${fm.lu.star}(${fm.lu.palaceName}) · 权 ${fm.quan.star} · 科 ${fm.ke.star} · 忌 ${fm.ji.star}(${fm.ji.palaceName})</div>
  `;
}

function renderAiDetailModal(chart, content) {
  const isAi = content.source === 'ai';
  $('aiModalTitle').textContent = isAi ? 'AI 深度定制 · 推演依据' : '紫微引擎 · 实时推演依据';
  $('aiModalSub').textContent = `${chart.lunar.solarDate}（${chart.lunar.yearGanZhi}年 ${chart.lunar.lunarText} · ${chart.lunar.dayGanZhi}日）`;

  const { sihua, dailyPalaces, scores } = chart;
  const sourceNote = isAi
    ? '本日内容由早 7:00 定时任务现场运行专属紫微排盘后，综合大限/流年/流月/流日四层四化交叉共振为您深度定制。'
    : '该日期尚未生成 AI 专属日稿，当前由内置紫微排盘引擎（2000–2090 精准农历 + 您的完整本命十二宫与四化算法）在本地毫秒级实时推演。';

  const dimRows = [
    { name: `爱情（${scores.love}分）`, ref: `流日夫妻 → 叠本命${dailyPalaces.fuqi.name}[${dailyPalaces.fuqi.zhi}] · ${dailyPalaces.fuqi.mainStars.map(s => s.name).join('')}` },
    { name: `财富（${scores.wealth}分）`, ref: `流日财帛 → 叠本命${dailyPalaces.caibo.name}[${dailyPalaces.caibo.zhi}] · ${dailyPalaces.caibo.mainStars.map(s => s.name).join('')}` },
    { name: `出行（${scores.travel}分）`, ref: `流日迁移 → 叠本命${dailyPalaces.qianyi.name}[${dailyPalaces.qianyi.zhi}] · ${dailyPalaces.qianyi.mainStars.map(s => s.name).join('')}` },
    { name: `学习（${scores.study}分）`, ref: `流日命/官 → 叠本命${dailyPalaces.ming.name}[${dailyPalaces.ming.zhi}] · ${dailyPalaces.ming.mainStars.map(s => s.name).join('')}` },
    { name: `人际（${scores.social}分）`, ref: `流日交友 → 叠本命${dailyPalaces.jiaoyou.name}[${dailyPalaces.jiaoyou.zhi}] · ${dailyPalaces.jiaoyou.mainStars.map(s => s.name).join('')}` },
    { name: `身心（${scores.health}分）`, ref: `流日疾厄 → 叠本命${dailyPalaces.jie.name}[${dailyPalaces.jie.zhi}] · ${dailyPalaces.jie.mainStars.map(s => s.name).join('')}` }
  ];

  $('aiModalBody').innerHTML = `
    <div class="ai-info-card">
      <div><strong>当前模式：</strong>${isAi ? '早 7:00 AI 深度定制稿' : '前端紫微算法实时计算'}</div>
      <div style="margin-top:4px;color:#5b6472;">${sourceNote}</div>
    </div>
    <div class="ai-info-card">
      <div><strong>今日四层叠宫：</strong>第${chart.daxianStep}大限[${chart.daxianPalace.gan}${chart.daxianPalace.zhi}] · 流年[${chart.flowYearPalace.zhi}] · 流月[${chart.flowMonthPalace.zhi}] · 流日[${chart.flowDayPalace.zhi}]</div>
      <div style="margin-top:4px;"><strong>流日四化（${sihua.flowDay.stem}干）：</strong>禄 ${sihua.flowDay.lu.star}(${sihua.flowDay.lu.palaceName}) · 权 ${sihua.flowDay.quan.star} · 科 ${sihua.flowDay.ke.star} · 忌 ${sihua.flowDay.ji.star}(${sihua.flowDay.ji.palaceName})</div>
    </div>
    <div class="ai-dim-grid">
      ${dimRows.map((r) => `<div class="ai-dim-row"><span><strong>${r.name}</strong></span><span class="palace-ref">${r.ref}</span></div>`).join('')}
    </div>
  `;
}

function openModal(id) {
  $(id).classList.remove('hidden');
}

function closeModal(id) {
  $(id).classList.add('hidden');
}

function switchTab(tab) {
  state.activeTab = tab;
  document.querySelectorAll('.tab-item').forEach((el) => {
    el.classList.toggle('active', el.dataset.tab === tab);
  });
  $('weekStrip').classList.toggle('hidden', tab !== 'day');
  ['Day', 'Week', 'Month', 'Year'].forEach((name) => {
    $(`view${name}`).classList.toggle('active', name.toLowerCase() === tab);
  });

  if (tab === 'week') renderWeekView();
  if (tab === 'month') renderMonthView();
  if (tab === 'year') renderYearView();
}

async function selectDate(date) {
  state.selectedDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  state.selectedDim = null;
  state.allDimsExpanded = false;
  state.qaOpen = false;
  state.clothingOpen = false;

  const dateStr = formatDateStr(state.selectedDate);
  const chart = computeDailyChart(state.selectedDate);
  state.currentChart = chart;

  renderWeekStrip();
  // 先立即渲染内置引擎兜底，保证零闪烁
  const fallbackContent = generateFallbackContent(chart);
  state.currentContent = fallbackContent;
  renderDayCard(chart, fallbackContent);

  if (state.activeTab === 'week') renderWeekView();
  if (state.activeTab === 'month') renderMonthView();
  if (state.activeTab === 'year') renderYearView();

  // 异步尝试拉取当日 AI 深度 JSON，若有则平滑无缝替换为 AI 深度定制文案
  const aiJson = await fetchAiDailyJson(dateStr);
  if (aiJson && formatDateStr(state.selectedDate) === dateStr) {
    const merged = mergeContent(chart, aiJson);
    state.currentContent = merged;
    renderDayCard(chart, merged);
  }
}

function initEvents() {
  // 加载自定义标题
  const savedTitle = localStorage.getItem('ziwei_app_title') || '今日运势';
  $('appTitleText').textContent = savedTitle;
  $('customTitleInput').value = savedTitle;

  document.querySelectorAll('.tab-item').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  $('btnToday').addEventListener('click', () => {
    switchTab('day');
    selectDate(new Date());
    showToast('已定位至今日运势');
  });

  $('btnProfileTitle').addEventListener('click', () => openModal('modalProfile'));
  $('btnSaveTitle').addEventListener('click', () => {
    const val = $('customTitleInput').value.trim() || '今日运势';
    localStorage.setItem('ziwei_app_title', val);
    $('appTitleText').textContent = val;
    closeModal('modalProfile');
    showToast('标题已更新');
  });

  $('btnDatePicker').addEventListener('click', () => {
    $('nativeDateInput').value = formatDateStr(state.selectedDate);
    openModal('modalDate');
  });
  $('btnJumpToday').addEventListener('click', () => {
    closeModal('modalDate');
    switchTab('day');
    selectDate(new Date());
  });
  $('btnConfirmDate').addEventListener('click', () => {
    const val = $('nativeDateInput').value;
    if (val) {
      closeModal('modalDate');
      switchTab('day');
      selectDate(parseDateStr(val));
    }
  });

  $('btnShare').addEventListener('click', async () => {
    const c = state.currentContent;
    const ch = state.currentChart;
    if (!c || !ch) return;
    const text = `【${$('appTitleText').textContent}】${ch.lunar.solarDate}（${ch.lunar.lunarText} ${ch.lunar.dayGanZhi}日）\n综合分数：${c.scores.overall}分（爱${c.scores.love} 财${c.scores.wealth} 行${c.scores.travel} 学${c.scores.study} 人${c.scores.social}）\n总评：${c.overview}\n建议：${c.doList.join('、')}｜避免：${c.avoidList.join('、')}\n五色穿衣：${c.clothing.summary}`;
    try {
      await navigator.clipboard.writeText(text);
      showToast('今日运势摘要已复制，可直接粘贴分享');
    } catch {
      showToast('复制完成');
    }
  });

  $('btnOpenChart').addEventListener('click', () => {
    if (state.currentChart) renderZiweiModal(state.currentChart);
    openModal('modalChart');
  });

  $('ganzhiPill').addEventListener('click', () => {
    if (state.currentChart) renderZiweiModal(state.currentChart);
    openModal('modalChart');
  });

  $('sourceBadge').addEventListener('click', () => {
    if (state.currentChart && state.currentContent) {
      renderAiDetailModal(state.currentChart, state.currentContent);
      openModal('modalAiDetail');
    }
  });

  $('btnAiToChart').addEventListener('click', () => {
    closeModal('modalAiDetail');
    if (state.currentChart) renderZiweiModal(state.currentChart);
    openModal('modalChart');
  });

  $('btnRefreshAi').addEventListener('click', async () => {
    const dateStr = formatDateStr(state.selectedDate);
    state.aiCache.delete(dateStr);
    const aiJson = await fetchAiDailyJson(dateStr);
    if (aiJson) {
      const merged = mergeContent(state.currentChart, aiJson);
      state.currentContent = merged;
      renderDayCard(state.currentChart, merged);
      renderAiDetailModal(state.currentChart, merged);
      showToast('已刷新为最新 AI 深度定制运势');
    } else {
      showToast('该日期暂无 AI 稿件，当前为紫微引擎实时推演');
    }
  });

  $('btnDrawCard').addEventListener('click', () => {
    const o = state.currentContent.oracle;
    $('oracleFrontSub').textContent = `${state.currentChart.lunar.dayGanZhi}日 · 点击揭晓专属锦囊`;
    $('oracleBackTag').textContent = o.tag;
    $('oracleBackTitle').textContent = o.title;
    $('oracleBackQuote').textContent = `“${o.quote}”`;
    $('oracleBackAction').textContent = o.action;
    $('oracleFlipCard').classList.remove('flipped');
    openModal('modalOracle');
  });

  $('oracleFlipCard').addEventListener('click', () => {
    $('oracleFlipCard').classList.toggle('flipped');
  });

  $('btnToggleAllDims').addEventListener('click', () => {
    state.allDimsExpanded = !state.allDimsExpanded;
    renderDayCard(state.currentChart, state.currentContent);
  });

  $('quickQaBar').addEventListener('click', () => {
    state.qaOpen = !state.qaOpen;
    renderDayCard(state.currentChart, state.currentContent);
  });

  $('clothingCard').addEventListener('click', () => {
    state.clothingOpen = !state.clothingOpen;
    renderDayCard(state.currentChart, state.currentContent);
  });

  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });

  document.querySelectorAll('.modal-backdrop').forEach((bg) => {
    bg.addEventListener('click', (e) => {
      if (e.target === bg) bg.classList.add('hidden');
    });
  });

  // 注册 PWA Service Worker
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

initEvents();
selectDate(new Date());
