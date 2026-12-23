// 责任编辑工作台（参考 1221 指南 Part 5）：首页数据、稿件查询、编辑端投稿、参考文献核对、
// 出版进度、刊物排期、特刊、出版信息、刊物人员、显示与邮件。责任编辑只看所负责期刊。

const myJournals = () => journals.filter((j) => editorJournals.includes(j.id) && !j.archived);
const myJ = (j) => editorJournals.includes(j);
const rolesOf = (a) => a.roles || [a.role];
const isAcademic = () => !rolesOf(me()).some((r) => ['Managing editor', 'Editor-in-chief'].includes(r));
const jSelect = (id, value, all = true) =>
  `<select id="${id}" aria-label="${lang('期刊', 'Journal')}">${all ? opt('', lang('全部负责期刊', 'All my journals'), value) : ''}${myJournals()
    .map((j) => opt(j.id, j.name, value))
    .join('')}</select>`;

// ———————————————————— 菜单：按工作分组；学术编辑只看稿件、期刊主页与人员查询 ————————————————————
function editorMenu() {
  const full = !isAcademic(),
    m = (tab, zhName, en, ic, show = true) => show && [tab, lang(zhName, en), ic];
  return [
    [lang('编辑工作台', 'Editor workspace'), [m('', '首页', 'Overview', 'LayoutDashboard')]],
    [
      lang('稿件', 'Manuscripts'),
      [
        m('process', '稿件查询与处理', 'Process manuscripts', 'ClipboardList'),
        m('queue', '审稿进度', 'Manuscript queue', 'Files'),
        m('invitations', '审稿邀请', 'Reviewer invitations', 'Mail'),
        m('decisions', '编辑决定', 'Decisions', 'FileCheck2'),
        m('submit', '编辑端投稿', 'Submit for an author', 'FilePlus2', full),
        m('references', '参考文献核对', 'Reference check', 'ScanSearch', full),
        m('production', '出版进度', 'Publication progress', 'Layers', full),
      ],
    ],
    [
      lang('期刊', 'Journal'),
      [
        m('journal', '期刊主页', 'Journal page', 'PanelsTopLeft'),
        m('special', '特刊', 'Special issues', 'Sparkles', full),
        m('schedule', '刊物排期', 'Issue schedule', 'CalendarDays', full),
        m('publishing', '出版信息', 'Publishing information', 'BookOpen', full),
      ],
    ],
    [
      lang('人员与设置', 'People & settings'),
      [
        m('board', '编委邀审', 'Editorial board', 'UserRoundCheck'),
        m('pool', '审稿人候选库', 'Reviewer pool', 'UsersRound'),
        m('staff', '刊物人员', 'Journal staff', 'UserRound', full),
        m('settings', '显示与邮件', 'Display & email', 'Settings', full),
      ],
    ],
  ].map(([t, items]) => [t, items.filter(Boolean)]);
}
const editorTabs = () => editorMenu().flatMap(([, items]) => items.map((x) => x[0]));
const mobileEditorTabs = ['', 'process', 'queue', 'invitations', 'messages'];
function managingTab(tab) {
  return {
    '': overviewPage,
    process: processPage,
    submit: submitForPage,
    references: referencesPage,
    production: progressPage,
    journal: editorJournalPage,
    special: specialPage,
    schedule: issuePage,
    publishing: publishingPage,
    staff: staffPage,
    settings: editorSettingsPage,
  }[tab]?.();
}

// ———————————————————— 首页：当日数据、处理数量、趋势 ————————————————————
let homeJ = '',
  trendDays = 14,
  trendTable = false;
const trendSeries = [
  ['sub', '投稿', 'Submissions', '#1b8a5a'],
  ['acc', '录用', 'Accepted', '#2f6fc4'],
  ['rej', '拒稿', 'Rejected', '#c77a12'],
  ['wit', '撤稿', 'Withdrawn', '#b0457f'],
];
// 样例历史数据：按期刊固定生成，刷新后不变；本次演示中的操作会叠加到当天。
const history30 = journals.map((j) => {
  let seed = (j.id + 3) * 7919;
  const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  return Array.from({ length: 30 }, (_, k) => {
    const busy = [0, 6].includes(addDays(new Date(), k - 29).getDay()) ? 0.35 : 1;
    return { sub: Math.round(rnd() * 4 * busy), acc: Math.round(rnd() * 1.6 * busy), rej: Math.round(rnd() * 1.9 * busy), wit: rnd() > 0.9 ? 1 : 0 };
  });
});
const homeSeed = journals.map((j) => ({
  sub: 214 + j.id * 37,
  paid: 96 + j.id * 11,
  unpaid: 7 + (j.id % 3),
  special: 38 + j.id * 5,
  board: 24 + j.id * 2,
  today: { paid: (j.id + 1) % 3, unpaid: j.id % 2, special: j.id === 1 ? 1 : 0, board: 0 },
}));
function countNow(j) {
  const s = submissions.filter((x) => x.j === j),
    bills = production.filter((p) => p.j === j && p.bill);
  return {
    sub: s.length,
    acc: s.filter((x) => ['Accepted', 'Published'].includes(x.status)).length,
    rej: s.filter((x) => x.status === 'Rejected').length,
    wit: s.filter((x) => x.status === 'Withdrawn').length,
    paid: bills.filter((p) => cleared(p)).length,
    unpaid: bills.filter((p) => !cleared(p)).length,
    special: s.filter((x) => x.special).length,
    board: (journals[j].members || []).length,
  };
}
let countStart = null;
const liveChange = (j, k) => countNow(j)[k] - (countStart?.[j]?.[k] ?? countNow(j)[k]);
const homeJournals = () => (homeJ === '' ? myJournals().map((j) => j.id) : [+homeJ]);
const total = (list, f) => list.reduce((n, x) => n + f(x), 0);
function trendData() {
  const ids = homeJournals();
  return Array.from({ length: trendDays }, (_, k) => {
    const at = 30 - trendDays + k,
      row = { date: addDays(new Date(), at - 29) };
    for (const [key] of trendSeries) row[key] = total(ids, (j) => history30[j][at][key] + (at === 29 ? Math.max(0, liveChange(j, key)) : 0));
    return row;
  });
}
const progressTabs = [
  ['', '全部', 'All', () => true],
  ['new', '新投稿', 'New submissions', (s) => s.status === 'Initial check'],
  ['active', '处理中', 'Under processing', (s) => !['Initial check', 'Accepted', 'Published', 'Rejected', 'Withdrawn'].includes(s.status)],
  ['final', '出版准备', 'Finalizing', (s) => s.status === 'Accepted'],
  ['published', '已发表', 'Published', (s) => s.status === 'Published'],
  ['closed', '拒稿与归档', 'Rejected & archived', (s) => ['Rejected', 'Withdrawn'].includes(s.status)],
];
function overviewPage() {
  const ids = homeJournals(),
    day = trendData().at(-1);
  const tile = (name, today, all, act) =>
    `<div class="stat"><span>${name}</span><b>${today}</b><small>${lang('累计', 'Total')} ${all}</small>${act || ''}</div>`;
  const live = (k) => total(ids, (j) => liveChange(j, k)),
    seed = (k) => total(ids, (j) => homeSeed[j][k]),
    today = (k) => Math.max(0, total(ids, (j) => homeSeed[j].today[k]) + live(k));
  const list = submissions.filter((s) => ids.includes(s.j));
  return `${workTitle(
    lang('首页', 'Overview'),
    jSelect('home-j', homeJ),
    lang('所负责期刊的当日数据。', 'Today’s figures for the journals you manage.') + ' ' + today1(),
  )}<section class="stat-row">${tile(lang('今日投稿', 'Submissions today'), day.sub, seed('sub') + live('sub'))}${tile(lang('今日付款', 'Paid today'), today('paid'), seed('paid') + live('paid'))}${tile(lang('今日待付款', 'Unpaid today'), today('unpaid'), seed('unpaid') + live('unpaid'))}${tile(lang('今日特刊投稿', 'Special issue papers today'), today('special'), seed('special') + live('special'))}${tile(lang('编委变动', 'Editorial board changes'), Math.abs(live('board')), total(ids, (j) => (journals[j].members || []).length))}</section>
  <section class="panel stack"><h2>${lang('稿件处理', 'Process manuscripts')}</h2><div class="count-row">${progressTabs
    .slice(1)
    .map(([k, z, en, f]) => btn('msTab:' + k, `<b>${list.filter(f).length}</b><span>${lang(z, en)}</span>`, 'count-link'))
    .join('')}</div></section>
  <section class="panel stack"><div class="between"><h2>${lang('每日趋势', 'Daily trend')}</h2><div class="row"><div class="seg">${[14, 30].map((n) => btn('trend:' + n, n + lang(' 天', ' days'), n === trendDays ? 'on' : '')).join('')}</div>${btn('trendTable', trendTable ? lang('看图', 'Show chart') : lang('看表格', 'Show table'), 'link')}</div></div>
  <div class="legend">${trendSeries.map(([, z, en, c]) => `<span><i style="background:${c}"></i>${lang(z, en)}</span>`).join('')}</div>${
    trendTable
      ? `<div class="table-wrap trend-table"><table class="admin-table"><thead><tr><th>${lang('日期', 'Date')}</th>${trendSeries.map(([, z, en]) => `<th>${lang(z, en)}</th>`).join('')}</tr></thead><tbody>${trendData()
          .reverse()
          .map((r) => `<tr><td>${fmt(r.date)}</td>${trendSeries.map(([k, z, en]) => `<td data-label="${lang(z, en)}">${r[k]}</td>`).join('')}</tr>`)
          .join('')}</tbody></table></div>`
      : `<div id="trend" class="trend"></div>`
  }<p class="muted small">${lang('历史数据为样例；本次演示中的投稿、录用等操作会计入当天。', 'Earlier figures are samples. Actions in this demo are added to today.')}</p></section>`;
}
const today1 = () => `<b>${today()}</b>`;
// 折线图：宽度按容器实际像素绘制，文字不缩放。
function paintTrend() {
  const box = $('#trend');
  if (!box) return;
  const data = trendData(),
    W = Math.max(300, box.clientWidth),
    H = 250,
    m = { l: 34, r: W > 560 ? 104 : 14, t: 12, b: 28 };
  const max = Math.max(4, ...data.flatMap((d) => trendSeries.map(([k]) => d[k]))),
    stepY = Math.ceil(max / 4),
    top = stepY * 4;
  const x = (i) => m.l + ((W - m.l - m.r) * i) / (data.length - 1),
    y = (v) => H - m.b - ((H - m.t - m.b) * v) / top;
  const short = (d) => (lang(1, 0) ? d.getMonth() + 1 + '/' + d.getDate() : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }));
  const every = Math.ceil(data.length / (W > 700 ? 7 : 4));
  // 末端直接标注：相近的标签上下错开。
  const ends = trendSeries.map(([k, z, en, c]) => ({ name: lang(z, en), c, v: data.at(-1)[k], y: y(data.at(-1)[k]) })).sort((a, b) => a.y - b.y);
  ends.forEach((e, i) => i && (e.y = Math.max(e.y, ends[i - 1].y + 16)));
  const over = Math.max(0, ends.at(-1).y - (H - m.b + 4));
  ends.forEach((e) => (e.y -= over));
  box.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="${lang('每日趋势折线图', 'Daily trend line chart')}">${[0, 1, 2, 3, 4].map((n) => `<line x1="${m.l}" x2="${W - m.r}" y1="${y(n * stepY)}" y2="${y(n * stepY)}" class="grid"/><text x="${m.l - 8}" y="${y(n * stepY) + 4}" text-anchor="end">${n * stepY}</text>`).join('')}${data.map((d, i) => (i % every === 0 || i === data.length - 1 ? (i !== data.length - 1 && data.length - 1 - i < every * 0.7 ? '' : `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${short(d.date)}</text>`) : '')).join('')}<line class="cross" y1="${m.t}" y2="${H - m.b}" hidden/>${trendSeries
    .map(([k, , , c]) => `<path d="${data.map((d, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(d[k]).toFixed(1)).join('')}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(data.length - 1)}" cy="${y(data.at(-1)[k])}" r="4" fill="${c}" stroke="#fff" stroke-width="2"/>`)
    .join('')}${W > 560 ? ends.map((e) => `<text x="${W - m.r + 12}" y="${e.y + 4}" class="end">${e.name} ${e.v}</text>`).join('') : ''}</svg><div class="tip" hidden></div>`;
  const cross = $('.cross', box),
    tip = $('.tip', box);
  box.onpointermove = (e) => {
    const px = e.clientX - box.getBoundingClientRect().left,
      i = Math.min(data.length - 1, Math.max(0, Math.round(((px - m.l) / (W - m.l - m.r)) * (data.length - 1))));
    cross.removeAttribute('hidden');
    cross.setAttribute('x1', x(i));
    cross.setAttribute('x2', x(i));
    tip.hidden = false;
    tip.innerHTML = `<b>${fmt(data[i].date)}</b>${trendSeries.map(([k, z, en, c]) => `<span><i style="background:${c}"></i>${lang(z, en)}<em>${data[i][k]}</em></span>`).join('')}`;
    tip.style.left = Math.min(W - 170, Math.max(0, x(i) + (x(i) > W - 200 ? -170 : 14))) + 'px';
  };
  box.onpointerleave = () => {
    cross.setAttribute('hidden', '');
    tip.hidden = true;
  };
}
addEventListener('resize', () => paintTrend());

// ———————————————————— 稿件查询：组合条件，点「查询」生效 ————————————————————
const blankQuery = () => ({ j: '', id: '', title: '', author: '', email: '', status: '', special: '', type: '', source: '', editor: '', result: '', stage: '', from: '', to: '' });
let msQuery = blankQuery(),
  msTab = '',
  msPage = 0;
const editorPrefs = { showTitle: true, showSI: true, pageSize: 10, signature: '' };
const manuscriptStatuses = ['Initial check', 'In review', 'Revision required', 'Revision received', 'Files requested', 'Decision draft', 'Awaiting sign-off', 'Accepted', 'Published', 'Rejected', 'Withdrawal requested', 'Withdrawn'];
function msMatches(s) {
  const q = msQuery,
    has = (text, key) => !q[key].trim() || String(text || '').toLowerCase().includes(q[key].trim().toLowerCase()),
    at = Date.parse(s.date);
  return (
    myJ(s.j) &&
    (q.j === '' || s.j === +q.j) &&
    has(s.id, 'id') &&
    has(s.title, 'title') &&
    has([s.authors, ...(s.people || []).map((p) => p.name)].join(' '), 'author') &&
    has((s.people || []).map((p) => p.email).join(' '), 'email') &&
    (!q.status || s.status === q.status) &&
    (!q.special || (q.special === 'none' ? !s.special : s.special === q.special)) &&
    (!q.type || (s.type || 'Research article') === q.type) &&
    (!q.source || (s.source || 'Direct submission') === q.source) &&
    (!q.editor || (s.handler || 'Unassigned') === q.editor) &&
    resultMatch(s, q.result) &&
    stageMatch(s, q.stage) &&
    (!q.from || at >= Date.parse(q.from)) &&
    (!q.to || at <= Date.parse(q.to) + 86399999)
  );
}
function processPage() {
  const q = msQuery,
    js = myJournals(),
    en = (list) => list.map((v) => [v, lang(words[v] || v, v)]),
    specials = [...new Set(js.flatMap((j) => specialIssues(j.id)).concat(submissions.filter((s) => myJ(s.j) && s.special).map((s) => s.special)))],
    types = [...new Set(js.flatMap((j) => articleTypes(j.id)))],
    editors = [...new Set(submissions.filter((s) => myJ(s.j)).map((s) => s.handler || 'Unassigned'))],
    any = lang('不限', 'Any'),
    n = Object.values(q).filter(Boolean).length;
  const more = ['type', 'source', 'result', 'stage', 'from', 'to'].some((k) => q[k]);
  return `${workTitle(
    lang('稿件查询与处理', 'Process manuscripts'),
    btn('mineOnly', icon('UserRound', 16) + (q.editor === me().name ? lang('显示全部', 'Show all') : lang('只看我负责的', 'Assigned to me')), 'btn outline' + (q.editor === me().name ? ' on-state' : '')),
    lang('当前账号 ', 'Signed in as ') + esc(me().name) + lang('。可同时使用多个条件。', '. Combine any of the conditions below.'),
  )}<form class="panel ms-search" data-form="msSearch"><div class="filter-grid">${selectField(lang('期刊', 'Journal'), 'j', [['', any], ...js.map((j) => [j.id, j.name])], q.j)}${input(lang('稿号', 'Manuscript ID'), 'id', q.id)}${input(lang('标题', 'Title'), 'title', q.title)}${input(lang('作者', 'Author'), 'author', q.author)}${input(lang('作者邮箱', 'Author email'), 'email', q.email)}${selectField(lang('状态', 'Status'), 'status', [['', any], ...en(manuscriptStatuses)], q.status)}${selectField(lang('特刊', 'Special issue'), 'special', [['', any], ['none', lang('非特刊', 'Not in a special issue')], ...specials], q.special)}${selectField(lang('负责编辑', 'Assigned editor'), 'editor', [['', any], ...editors], q.editor)}</div>
  <details class="more-fields" ${more ? 'open' : ''}><summary>${lang('更多条件', 'More conditions')}</summary><div class="filter-grid">${selectField(lang('文章类型', 'Article type'), 'type', [['', any], ...en(types)], q.type)}${selectField(lang('投稿渠道', 'Source'), 'source', [['', any], ...en(sources)], q.source)}${selectField(lang('处理结果', 'Decision result'), 'result', en2(resultOpts), q.result)}${selectField(lang('当前进度', 'Current stage'), 'stage', en2(stages), q.stage)}${input(lang('投稿日期从', 'Submitted from'), 'from', q.from, '', 'type="date"')}${input(lang('投稿日期到', 'Submitted to'), 'to', q.to, '', 'type="date"')}</div></details>
  <div class="actions end">${n ? `<span class="muted small">${lang('已用 ' + n + ' 个条件', n + (n === 1 ? ' condition' : ' conditions') + ' in use')}</span>` : ''}${btn('msReset', lang('重置', 'Reset'), 'btn outline sm')}<button class="btn sm">${icon('Search', 15)} ${lang('查询', 'Search')}</button></div></form><div id="ms-region">${processRegion()}</div>`;
}
const en2 = (list) => list.map(([k, t]) => [k, lang(words[t] || t, t)]);
function processRegion() {
  const base = submissions.map((s, i) => ({ s, i })).filter(({ s }) => msMatches(s)),
    test = progressTabs.find((t) => t[0] === msTab)[3],
    list = base.filter(({ s }) => test(s)),
    pages = Math.max(1, Math.ceil(list.length / editorPrefs.pageSize));
  msPage = Math.min(msPage, pages - 1);
  const shown = list.slice(msPage * editorPrefs.pageSize, (msPage + 1) * editorPrefs.pageSize),
    H = [
      ['ID', lang('稿号', 'Manuscript ID')],
      editorPrefs.showTitle && ['T', lang('标题与作者', 'Title & authors')],
      ['S', lang('状态', 'Status')],
      editorPrefs.showSI && ['SI', lang('特刊', 'Special issue')],
      ['E', lang('负责编辑', 'Assigned editor')],
      ['P', lang('账单 / 校样', 'Invoice / proof')],
      ['D', lang('投稿日期', 'Submitted')],
      ['A', ''],
    ].filter(Boolean);
  const cell = {
    ID: ({ s }) => `<b class="nowrap">${esc(s.id)}</b><small class="muted block">${esc(journals[s.j].code)} · V${s.v}</small>`,
    T: ({ s }) => `${esc(s.title)}<small class="muted block">${esc(s.authors)}</small>`,
    S: ({ s }) => status(s.status) + (s.unconfirmed ? `<small class="warn-text block">${lang('等作者确认', 'Waiting for the author')}</small>` : ''),
    SI: ({ s }) => esc(s.special || '—'),
    E: ({ s }) => esc(s.handler || lang('未分配', 'Unassigned')),
    P: ({ s }) => {
      const p = liveProduction(s);
      return p ? `${status(p.bill?.status || '—')}<small class="muted block">${lang(words[p.proof] || p.proof || '—', p.proof || '—')}</small>` : '—';
    },
    D: ({ s }) => `<span class="nowrap">${esc(s.date)}</span>`,
    A: ({ s, i }) =>
      `<span class="row-acts">${btn('details:' + i, lang('查看', 'View'), 'link')}${canInvite(s) ? btn('assignEditor:' + i, lang('分配', 'Assign'), 'link desktop') + btn('inviteFor:' + i, lang('邀审', 'Invite'), 'link desktop') : ''}</span>`,
  };
  return `<div class="tabs queue-tabs">${progressTabs.map(([k, z, en, f]) => btn('msTab:' + k, `${lang(z, en)} <span>${base.filter(({ s }) => f(s)).length}</span>`, k === msTab ? 'on' : '')).join('')}</div>
  <div class="between table-tools"><span class="muted small">${lang('共 ' + list.length + ' 篇', list.length + (list.length === 1 ? ' manuscript' : ' manuscripts'))}</span><span class="row desktop">${toggle('showTitle', lang('显示标题', 'Show title'))}${toggle('showSI', lang('显示特刊', 'Show special issue'))}</span></div>
  <div class="panel table-wrap ms-table">${
    shown.length
      ? `<table class="admin-table"><thead><tr>${H.map(([, t]) => `<th>${t}</th>`).join('')}</tr></thead><tbody>${shown.map((r) => `<tr>${H.map(([k, t]) => `<td data-label="${t || lang('操作', 'Actions')}">${cell[k](r)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
      : empty(lang('没有符合条件的稿件', 'No matching manuscripts'), lang('请调整条件或点「重置」。', 'Change the conditions or reset the search.'), btn('msReset', lang('重置', 'Reset'), 'btn outline'))
  }</div>${pages > 1 ? `<div class="row pager">${btn('msPage:' + (msPage - 1), lang('上一页', 'Previous'), 'btn outline sm', msPage ? '' : 'disabled')}<span class="small">${msPage + 1} / ${pages}</span>${btn('msPage:' + (msPage + 1), lang('下一页', 'Next'), 'btn outline sm', msPage < pages - 1 ? '' : 'disabled')}</div>` : ''}`;
}
const toggle = (key, label) => `<label class="check small"><input type="checkbox" data-pref="${key}" ${editorPrefs[key] ? 'checked' : ''}>${label}</label>`;
function refreshProcess() {
  const r = $('#ms-region');
  if (!r) return render(false);
  r.innerHTML = processRegion();
  localize(r);
}

// ———————————————————— 编辑端投稿：替作者提交，作者确认后才进入外审 ————————————————————
let submitForJ = '';
function submitForPage() {
  const js = myJournals().filter((j) => j.live && j.open);
  if (!js.some((j) => j.id === submitForJ)) submitForJ = js[0]?.id ?? '';
  const done = submissions.map((s, i) => ({ s, i })).filter(({ s }) => s.byEditor && myJ(s.j));
  if (submitForJ === '') return workTitle(lang('编辑端投稿', 'Submit for an author')) + empty(lang('负责的期刊目前不收稿', 'None of your journals is open for submissions'));
  return `${workTitle(lang('编辑端投稿', 'Submit for an author'), '', lang('作者把稿件发到邮箱或约稿时使用。提交后系统给通讯作者发确认邮件；作者确认声明后才能送外审。', 'Use this for papers sent by email or invited papers. The corresponding author receives a confirmation email, and review can start only after they confirm.'))}
  <form class="panel stack" data-form="submitFor"><div class="two">${`<label class="field">${lang('期刊', 'Journal')}<select id="submit-j" name="j">${js.map((j) => opt(j.id, j.name, submitForJ)).join('')}</select></label>`}${selectField(lang('文章类型', 'Article type'), 'type', en1(articleTypes(submitForJ)))}${selectField(lang('投稿渠道', 'Source'), 'source', en1(sources), 'Invited by an editor')}${selectField(lang('特刊', 'Special issue'), 'special', [['', lang('非特刊', 'Not for a special issue')], ...specialIssues(submitForJ)])}</div>
  ${input(lang('标题', 'Title'), 'title', '', '', 'required')}${area(lang('摘要', 'Abstract'), 'abstract', '', '', 'required rows="4"')}${input(lang('关键词', 'Keywords'), 'keys', '', lang('用逗号分隔', 'Separate with commas'), 'required')}
  <h3>${lang('通讯作者', 'Corresponding author')}</h3><div class="two">${input(lang('姓名', 'Full name'), 'name', '', '', 'required')}${input(lang('邮箱', 'Email'), 'email', '', 'name@institution.org', 'type="email" required')}${input(lang('机构', 'Institution'), 'aff', '', '', 'required')}${input(lang('电话（选填）', 'Telephone (optional)'), 'phone')}</div>
  ${area(lang('其他作者（选填，每行一位：姓名, 邮箱, 机构）', 'Other authors (optional, one per line: name, email, institution)'), 'others', '', 'Alex Rivera, alex@example.org, Northfield University', 'rows="3"')}
  <div class="two">${upload(lang('稿件（DOCX 或 PDF）', 'Main manuscript · DOCX or PDF'), 'main', '.docx,.pdf', false, true)}${upload(lang('审稿用 PDF（选填）', 'Review copy · PDF (optional)'), 'review', '.pdf')}</div>
  ${input(lang('代投说明', 'Reason for submitting for the author'), 'reason', '', lang('例：作者 12 月 20 日邮件投稿', 'e.g. Sent to the office by email on 20 December'), 'required')}
  <div class="actions end"><button class="btn">${lang('提交并通知作者', 'Submit & notify the author')}</button></div></form>
  <h2 class="admin-sub">${lang('已代投的稿件', 'Submitted by editors')}</h2><div class="panel table-wrap">${
    done.length
      ? `<table class="admin-table"><thead><tr><th>${lang('稿号', 'Manuscript ID')}</th><th>${lang('标题', 'Title')}</th><th>${lang('通讯作者', 'Corresponding author')}</th><th>${lang('代投人', 'Submitted by')}</th><th>${lang('作者确认', 'Author confirmation')}</th><th></th></tr></thead><tbody>${done
          .map(
            ({ s, i }) =>
              `<tr><td><b>${esc(s.id)}</b></td><td data-label="${lang('标题', 'Title')}">${esc(s.title)}</td><td data-label="${lang('通讯作者', 'Corresponding author')}">${esc(s.correspondent)}</td><td data-label="${lang('代投人', 'Submitted by')}">${esc(s.byEditor)}</td><td data-label="${lang('作者确认', 'Author confirmation')}">${s.unconfirmed ? `<span class="badge amber">${lang('待确认', 'Waiting')}</span>` : `<span class="badge green">${lang('已确认', 'Confirmed')}</span>`}</td><td class="nowrap">${s.unconfirmed ? btn('confirmMail:' + i, lang('查看确认邮件', 'Open the email'), 'link') : btn('details:' + i, lang('查看', 'View'), 'link')}</td></tr>`,
          )
          .join('')}</tbody></table>`
      : `<p class="muted">${lang('暂无。', 'None yet.')}</p>`
  }</div>`;
}
const en1 = (list) => list.map((v) => [v, lang(words[v] || v, v)]);
function submitForAuthor(f, d, fd) {
  const j = journals[+d.j],
    keys = d.keys.split(/[,;，]/).filter((k) => k.trim()),
    others = d.others
      .split('\n')
      .filter((x) => x.trim())
      .map((line) => {
        const [name, email = '', ...aff] = line.split(/[,，]/).map((x) => x.trim());
        return { name, email, aff: aff.join(', ') };
      });
  if (keys.length < 3 || keys.length > 6) return toast(lang('请填写 3–6 个关键词', 'Enter 3–6 keywords'));
  const wrong = others.find((p) => !p.name || !/^\S+@\S+\.\S+$/.test(p.email) || !p.aff);
  if (wrong) return toast(lang('其他作者请按「姓名, 邮箱, 机构」填写：', 'Use “name, email, institution” for: ') + (wrong.name || '—'));
  const people = [{ name: d.name.trim(), email: d.email.trim(), aff: d.aff.trim(), phone: d.phone }, ...others];
  if (new Set(people.map((p) => normEmail(p.email))).size !== people.length) return toast(lang('作者邮箱不能重复', 'Each author needs a different email address.'));
  const main = fd.get('main'),
    review = fd.get('review');
  if (!cfg(j.id).formats.toLowerCase().includes(main.name.split('.').pop().toLowerCase())) return toast(lang('稿件格式不符合该刊要求', 'This journal does not accept the file format'));
  const history = [{ time: stamp(), text: 'V1 submitted by ' + me().name + ' for the author · ' + d.reason }],
    m = {
      id: newManuscriptId(j),
      j: j.id,
      title: d.title.trim(),
      authors: people.map((p) => p.name).join(', '),
      status: 'Initial check',
      unconfirmed: true,
      byEditor: me().name,
      date: today(),
      time: stamp() + ' UTC+8',
      v: 1,
      history,
      authorHistory: [{ time: stamp(), text: 'V1 submitted by the editorial office' }],
      people,
      correspondent: people[0].name,
      versions: [{ v: 1, files: [review?.size ? review : main] }],
      letters: [],
      files: [main.name],
      type: d.type,
      source: d.source,
      special: d.special,
      abstract: d.abstract,
      keys: d.keys,
    };
  mine.push(m);
  submissions.unshift({ ...m, reviewers: [], due: fmt(workDays(1)), handler: me().name });
  selected = 0;
  record('email', 'EMAIL_AUTHOR_CONFIRM · ' + m.id, people[0].email);
  render(false);
  toast(lang('已提交 · 等待作者确认', 'Submitted · waiting for the author to confirm') + ' · ' + m.id);
}
const newManuscriptId = (j) => (j.code === 'IDM' ? 'iDM' : j.code) + '-' + new Date().getFullYear() + '-' + String(101 + mine.length).padStart(4, '0');
// 作者确认：从邮件或「我的稿件」确认声明；视为首次正式投稿，作者随后进入候选库。
function authorConfirmForm(i) {
  const m = mine[i];
  modal(
    'Confirm your submission',
    `<form class="stack" data-form="authorConfirm" data-i="${i}"><h3>${esc(m.title)}</h3><p>${esc(m.id)} · ${esc(journals[m.j].name)} · submitted for you by ${esc(m.byEditor)}</p><p class="muted">${esc(m.authors)}</p>${declarations.map(([k, t]) => checkField(t, 'd-' + k, true)).join('')}<div class="actions end">${btn('close', 'Not now', 'btn outline')}<button class="btn">Confirm submission</button></div></form>`,
  );
}
function authorConfirm(i) {
  const m = mine[i];
  syncMs(m.id, { unconfirmed: false }, 'Submission confirmed by the corresponding author');
  addToPool(m.people, { id: m.id, j: m.j, title: m.title, keys: m.keys, date: today() });
  record('email', 'EMAIL_SUBMISSION_CONFIRM · ' + m.id, m.people[0].email);
  notifyCoauthors(m, 'submitted');
  dialog.close();
  render(false);
  toast('Submission confirmed · ' + m.id);
}

// ———————————————————— 参考文献核对：从稿件提取文献并与数据库比对（演示为样例结果） ————————————————————
const refStates = {
  ok: ['一致', 'Matched', 'green'],
  diff: ['信息不一致', 'Details differ', 'amber'],
  none: ['未找到', 'Not found', 'amber'],
  dup: ['重复', 'Duplicate', 'amber'],
  retracted: ['已撤回', 'Retracted', 'red'],
};
const refDatabases = ['Crossref', 'PubMed', lang2('撤稿数据库', 'Retraction records')];
function lang2(a, b) {
  return { toString: () => lang(a, b) };
}
const refChecks = {};
function extractRefs(s) {
  const seed = [...s.id].reduce((n, c) => n + c.charCodeAt(0), 0);
  const list = Array.from({ length: 6 + (seed % 3) }, (_, k) => {
    const a = articles[(seed + k * 5) % articles.length];
    return { text: `${a.authors}. ${a.title}. ${journals[a.j].name}, ${a.date.slice(-4)}.`, doi: '10.5555/sample.' + ((seed * (k + 3)) % 9000), state: 'ok', note: '' };
  });
  const at = seed % 5,
    year = list[at].text.match(/(\d{4})\.$/)[1];
  list[at].text = list[at].text.replace(/\d{4}\.$/, '2024.');
  Object.assign(list[at], { state: 'diff', note: lang2('年份：稿件写 2024，数据库为 ' + year, 'Year: 2024 in the manuscript, ' + year + ' in the database') });
  Object.assign(list[(at + 2) % list.length], { state: 'none', doi: '', note: lang2('三个来源均未检索到', 'No record in the three sources') });
  if (seed % 3 === 0) Object.assign(list[(at + 4) % list.length], { state: 'retracted', note: lang2('原文已撤回，请作者说明或删除', 'The article was retracted. Ask the author to explain or remove it') });
  return list;
}
const refProblems = (c) => c.list.filter((r) => r.state !== 'ok' && !r.seen).length;
refChecks['JMS-2026-014'] = { at: '18 Dec 2026 10:20:31', list: null };
function refCheckOf(s) {
  const c = refChecks[s.id];
  if (c && !c.list) c.list = extractRefs(s);
  return c;
}
let refJ = '';
function referencesPage() {
  const rows = submissions.map((s, i) => ({ s, i })).filter(({ s }) => myJ(s.j) && (refJ === '' || s.j === +refJ) && !['Rejected', 'Withdrawn', 'Published'].includes(s.status));
  return `${workTitle(lang('参考文献核对', 'Reference check'), jSelect('ref-j', refJ), lang('从稿件中提取参考文献，与 Crossref、PubMed 和撤稿记录比对。本演示显示样例结果，未连接真实数据库。', 'References are read from the manuscript and compared with Crossref, PubMed and retraction records. This demo shows sample results and is not connected to real databases.'))}<div class="panel table-wrap"><table class="admin-table"><thead><tr><th>${lang('稿号', 'Manuscript ID')}</th><th>${lang('标题', 'Title')}</th><th>${lang('文献数', 'References')}</th><th>${lang('待处理', 'To resolve')}</th><th>${lang('最近核对', 'Last check')}</th><th></th></tr></thead><tbody>${rows
    .map(({ s, i }) => {
      const c = refCheckOf(s);
      return `<tr><td><b class="nowrap">${esc(s.id)}</b></td><td data-label="${lang('标题', 'Title')}">${esc(s.title)}</td><td data-label="${lang('文献数', 'References')}">${c ? c.list.length : '—'}</td><td data-label="${lang('待处理', 'To resolve')}">${c ? `<span class="badge ${refProblems(c) ? 'amber' : 'green'}">${refProblems(c)}</span>` : '—'}</td><td data-label="${lang('最近核对', 'Last check')}">${c ? esc(c.at) : lang('未核对', 'Not checked')}</td><td class="nowrap">${c ? btn('refOpen:' + i, lang('查看结果', 'View results'), 'link') : btn('refRun:' + i, lang('开始核对', 'Check'), 'btn outline sm')}</td></tr>`;
    })
    .join('')}</tbody></table></div>`;
}
function refResult(i) {
  const s = submissions[i],
    c = refCheckOf(s);
  modal(
    lang('参考文献核对 · ', 'Reference check · ') + esc(s.id),
    `<div class="stack"><p><b>${esc(s.title)}</b><br><small class="muted">${esc(c.at)} · ${refDatabases.map(String).join(' · ')}</small></p><div class="row">${Object.entries(refStates)
      .map(([k, [z, en, color]]) => {
        const n = c.list.filter((r) => r.state === k).length;
        return n ? `<span class="badge ${color}">${lang(z, en)} ${n}</span>` : '';
      })
      .join('')}</div><ol class="ref-list">${c.list
      .map(
        (r, k) =>
          `<li class="${r.state !== 'ok' && !r.seen ? 'issue' : ''}"><div class="between"><p>${esc(r.text)}${r.doi ? ` <small class="muted">doi:${esc(r.doi)}</small>` : ''}</p><span class="badge ${refStates[r.state][2]}">${lang(...refStates[r.state])}</span></div>${r.note ? `<div class="between small"><span>${esc(String(r.note))}</span>${r.seen ? `<span class="muted">${lang('已处理', 'Resolved')} · ${esc(r.seen)}</span>` : btn('refSeen:' + i + ':' + k, lang('标记已处理', 'Mark as resolved'), 'link')}</div>` : ''}</li>`,
      )
      .join('')}</ol><div class="actions end">${btn('refCsv:' + i, icon('Download', 15) + lang(' 导出', ' Export'), 'btn outline')}${btn('refRun:' + i, lang('重新核对', 'Check again'), 'btn outline')}${btn('refAuthor:' + i, icon('Mail', 15) + lang(' 把问题发给作者', ' Send issues to the author'), 'btn', refProblems(c) ? '' : 'disabled')}</div></div>`,
    true,
  );
}

// ———————————————————— 出版进度：只看不改 ————————————————————
let progressTab = '';
const progressStages = [
  ['', '全部', 'All'],
  ['check', '二次核对', 'Double check'],
  ['language', '语言编辑', 'Language editing'],
  ['layout', '排版', 'Layout'],
  ['final', '定稿', 'Finalizing'],
  ['published', '已发表', 'Published'],
  ['closed', '拒稿与归档', 'Rejected & archived'],
];
const progressOf = (p) =>
  p.published ? 'published' : p.closed ? 'closed' : p.proof === 'Approved' ? 'final' : p.proofV ? 'layout' : p.prepStage || 'check';
function progressPage() {
  const all = production.filter((p) => myJ(p.j)),
    list = all.filter((p) => !progressTab || progressOf(p) === progressTab);
  return `${workTitle(lang('出版进度', 'Publication progress'), `<span class="badge">${icon('Eye', 13)} ${lang('只能查看', 'View only')}</span>`, lang('录用稿件由出版编辑处理，这里只显示进度。', 'Accepted papers are handled by the production editor. This page only shows their progress.'))}<div class="tabs queue-tabs">${progressStages.map(([k, z, en]) => btn('pgTab:' + k, `${lang(z, en)} <span>${all.filter((p) => !k || progressOf(p) === k).length}</span>`, k === progressTab ? 'on' : '')).join('')}</div><div class="panel table-wrap">${
    list.length
      ? `<table class="admin-table even"><thead><tr><th>${lang('稿号', 'Manuscript ID')}</th><th>${lang('标题与作者', 'Title & authors')}</th><th>${lang('阶段', 'Stage')}</th><th>${lang('作者校样', 'Author proof')}</th><th>${lang('账单', 'Invoice')}</th><th>${lang('卷期', 'Volume / issue')}</th></tr></thead><tbody>${list
          .map((p) => {
            const st = progressStages.find((x) => x[0] === progressOf(p)),
              a = p.published && articles.find((x) => x.id === p.publicId);
            return `<tr><td><b class="nowrap">${esc(p.id)}</b></td><td data-label="${lang('标题', 'Title')}">${a ? link('article/' + a.id, esc(p.title)) : esc(p.title)}<small class="muted block">${esc(p.authors)}</small></td><td data-label="${lang('阶段', 'Stage')}"><span class="badge blue">${lang(st[1], st[2])}</span></td><td data-label="${lang('作者校样', 'Author proof')}">${lang(words[p.proof] || p.proof, p.proof)}</td><td data-label="${lang('账单', 'Invoice')}">${lang(words[p.bill?.status] || '—', p.bill?.status || '—')}</td><td data-label="${lang('卷期', 'Volume / issue')}">${a?.volume ? esc(a.volume + ' / ' + a.issue) : planOf(p.id) ? esc(planOf(p.id).volume + ' / ' + planOf(p.id).issue) + ' · ' + lang('计划', 'planned') : '—'}</td></tr>`;
          })
          .join('')}</tbody></table>`
      : `<p class="muted">${lang('该阶段暂无稿件。', 'No papers at this stage.')}</p>`
  }</div>`;
}

// ———————————————————— 刊物排期 ————————————————————
const monthEnd = (n) => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth() + n + 1, 0);
};
const issuePlans = [
  { j: 1, volume: 8, issue: 5, date: iso(monthEnd(0)), target: 10, note: '', papers: ['JMS-2026-009'], state: 'production' },
  { j: 1, volume: 9, issue: 1, date: iso(monthEnd(2)), target: 12, note: 'Thermal Materials 2027', papers: [], state: 'collecting' },
  { j: 0, volume: 7, issue: 1, date: iso(monthEnd(1)), target: 8, note: '', papers: [], state: 'collecting' },
  { j: 2, volume: 5, issue: 1, date: iso(monthEnd(3)), target: 8, note: '', papers: [], state: 'planned' },
];
const planStates = { planned: ['计划中', 'Planned', ''], collecting: ['组稿中', 'Collecting papers', 'blue'], production: ['出版中', 'In production', 'amber'], done: ['已出刊', 'Published', 'green'] };
const planOf = (id) => issuePlans.find((p) => p.papers.includes(id));
let planJ = '';
function issuePage() {
  const list = issuePlans.map((p, k) => ({ p, k })).filter(({ p }) => myJ(p.j) && (planJ === '' || p.j === +planJ)).sort((a, b) => a.p.date.localeCompare(b.p.date));
  return `${workTitle(lang('刊物排期', 'Issue schedule'), jSelect('plan-j', planJ) + btn('planEdit:new', icon('Plus', 16) + lang(' 新增一期', ' New issue'), 'btn'), lang('安排每期的出刊日期、目标篇数和入选稿件。排期供编辑部内部使用；官网卷期由出版编辑在发表时确定。', 'Plan the date, target and papers of each issue. The plan is internal; the volume and issue on the website are set by the production editor.'))}<div class="panel table-wrap"><table class="admin-table"><thead><tr><th>${lang('期刊', 'Journal')}</th><th>${lang('卷期', 'Volume / issue')}</th><th>${lang('计划出刊', 'Planned date')}</th><th>${lang('稿件', 'Papers')}</th><th>${lang('状态', 'Status')}</th><th>${lang('备注', 'Note')}</th><th></th></tr></thead><tbody>${
    list
      .map(({ p, k }) => {
        const late = p.state !== 'done' && p.date < iso(new Date());
        return `<tr><td><b>${esc(journals[p.j].code)}</b></td><td data-label="${lang('卷期', 'Volume / issue')}">${lang(`第 ${p.volume} 卷第 ${p.issue} 期`, `Volume ${p.volume}, Issue ${p.issue}`)}</td><td data-label="${lang('计划出刊', 'Planned date')}" class="${late ? 'warn-text' : ''}">${fmt(new Date(p.date + 'T12:00'))}${late ? ' · ' + lang('已过期', 'overdue') : ''}</td><td data-label="${lang('稿件', 'Papers')}"><div class="mini-meter"><span style="width:${Math.min(100, (100 * p.papers.length) / p.target)}%"></span></div><small class="muted">${p.papers.length} / ${p.target}</small></td><td data-label="${lang('状态', 'Status')}"><span class="badge ${planStates[p.state][2]}">${lang(...planStates[p.state])}</span></td><td data-label="${lang('备注', 'Note')}">${esc(p.note || '—')}</td><td>${btn('planEdit:' + k, lang('编辑', 'Edit'), 'link')}</td></tr>`;
      })
      .join('') || `<tr><td colspan="7" class="muted">${lang('暂无排期', 'No issues planned')}</td></tr>`
  }</tbody></table></div>`;
}
function planForm(k) {
  const isNew = k === 'new',
    p = isNew ? { j: planJ === '' ? myJournals()[0].id : +planJ, volume: '', issue: '', date: iso(monthEnd(2)), target: 10, note: '', papers: [], state: 'planned' } : issuePlans[+k],
    ready = submissions.filter((s) => s.j === p.j && s.status === 'Accepted' && (!planOf(s.id) || planOf(s.id) === p));
  modal(
    isNew ? lang('新增一期', 'New issue') : lang('编辑排期', 'Edit issue plan'),
    `<form class="stack" data-form="plan" data-k="${k}">${isNew ? selectField(lang('期刊', 'Journal'), 'j', myJournals().map((j) => [j.id, j.name]), p.j) : `<h3>${esc(journals[p.j].name)}</h3>`}<div class="two">${input(lang('卷', 'Volume'), 'volume', p.volume, '', 'type="number" min="1" required')}${input(lang('期', 'Issue'), 'issue', p.issue, '', 'type="number" min="1" required')}${input(lang('计划出刊日期', 'Planned date'), 'date', p.date, '', 'type="date" required')}${input(lang('目标篇数', 'Target number of papers'), 'target', p.target, '', 'type="number" min="1" required')}</div>${selectField(lang('状态', 'Status'), 'state', Object.entries(planStates).map(([v, t]) => [v, lang(...t)]), p.state)}${
      isNew
        ? `<p class="muted small">${lang('保存后可再选入稿件。', 'You can add papers after saving.')}</p>`
        : `<fieldset class="pick-list plain"><legend>${lang('已录用、可排入本期的稿件', 'Accepted papers that can go into this issue')}</legend>${ready.map((s) => `<label class="check"><input type="checkbox" name="papers" value="${esc(s.id)}" ${p.papers.includes(s.id) ? 'checked' : ''}><span>${esc(s.id)} · ${esc(s.title)}</span></label>`).join('') || `<p class="muted small">${lang('暂无已录用稿件。', 'No accepted papers yet.')}</p>`}</fieldset>`
    }${input(lang('备注', 'Note'), 'note', p.note)}<div class="actions end">${isNew ? '' : btn('planRm:' + k, lang('删除', 'Delete'), 'textbtn danger-text')}${btn('close', lang('取消', 'Cancel'), 'btn outline')}<button class="btn">${lang('保存', 'Save')}</button></div></form>`,
  );
}

// ———————————————————— 特刊：申请、审核、征稿与关闭 ————————————————————
const specialStates = { proposed: ['待审核', 'Proposed', 'amber'], open: ['征稿中', 'Open for papers', 'green'], closed: ['已截止', 'Closed', ''], declined: ['未通过', 'Declined', 'red'] };
const specials = [];
for (const j of journals)
  for (const title of specialIssues(j.id))
    specials.push({ j: j.id, title, editor: (j.members || [])[0]?.name || 'Editorial Office', email: '', scope: '', deadline: iso(addDays(new Date(), 90 + j.id * 20)), target: 10, state: 'open', by: 'Editorial Office', note: '' });
specials.push({ j: 1, title: 'Machine Learning for Ceramics', editor: 'Lucia Ferrari', email: 'lucia.ferrari@example.org', scope: 'Data-driven design, property prediction and process control for ceramic materials.', deadline: iso(addDays(new Date(), 210)), target: 12, state: 'proposed', by: 'Lucia Ferrari', note: '' });
let spJ = '';
const spCount = (x) => submissions.filter((s) => s.j === x.j && s.special === x.title).length;
function specialPage() {
  const list = specials.map((x, k) => ({ x, k })).filter(({ x }) => myJ(x.j) && (spJ === '' || x.j === +spJ));
  return `${workTitle(lang('特刊', 'Special issues'), jSelect('sp-j', spJ) + btn('spNew', icon('Plus', 16) + lang(' 新增申请', ' New proposal'), 'btn'), lang('登记特刊申请并审核。通过后，作者投稿时可以选择该特刊；截止后不再显示。', 'Record and review proposals. An approved special issue appears in the submission form until it is closed.'))}<div class="paper-list panel-list">${
    list
      .map(({ x, k }) => {
        const st = specialStates[x.state];
        return `<div class="between"><div class="grow"><small class="muted">${esc(journals[x.j].name)} · ${lang('截稿 ', 'Deadline ')}${fmt(new Date(x.deadline + 'T12:00'))}</small><h3>${esc(x.title)}</h3><p class="muted">${lang('客座编辑 ', 'Guest editor ')}${esc(x.editor)} · ${lang('来稿 ', 'Papers ')}${spCount(x)} / ${x.target}</p>${x.note ? `<p class="small">${lang('审核意见：', 'Review note: ')}${esc(x.note)}</p>` : ''}</div><span class="badge ${st[2]}">${lang(st[0], st[1])}</span><div class="actions">${x.state === 'proposed' ? btn('spReview:' + k, lang('审核', 'Review'), 'btn sm') : x.state === 'open' ? btn('spPapers:' + k, lang('查看来稿', 'View papers'), 'link') + btn('spClose:' + k, lang('截止征稿', 'Close'), 'btn outline sm') : ''}</div></div>`;
      })
      .join('') || `<p class="muted">${lang('暂无特刊。', 'No special issues.')}</p>`
  }</div>`;
}
const setSpecials = (j) => (cfg(j).specials = specials.filter((x) => x.j === j && x.state === 'open').map((x) => x.title).join(', '));

// ———————————————————— 出版信息：只看不改 ————————————————————
function publishingPage() {
  const rows = myJournals().map((j) => {
    const list = visible().filter((a) => a.j === j.id),
      issues = new Map();
    for (const a of list) if (a.volume && a.issue) issues.set(a.volume + '/' + a.issue, (issues.get(a.volume + '/' + a.issue) || 0) + 1);
    return { j, list, issues: [...issues].sort((x, y) => y[0].localeCompare(x[0], 'en', { numeric: true })) };
  });
  return `${workTitle(lang('出版信息', 'Publishing information'), `<span class="badge">${icon('Eye', 13)} ${lang('只能查看', 'View only')}</span>`, lang('来自期刊官网。期刊资料由官网管理端维护，卷期由出版编辑维护。', 'Read from the journal website. Journal records are kept by the website administrators; volumes and issues by the production editor.'))}<div class="stack">${rows
    .map(
      ({ j, list, issues }) =>
        `<section class="panel stack"><div class="between"><div><h2>${esc(j.name)}</h2><p class="muted small">${esc(j.code)}${j.issn ? ' · ISSN ' + esc(j.issn) : ''} · ${esc(j.subject)}</p></div><div class="row"><span class="badge ${j.live ? 'green' : ''}">${j.live ? lang('官网展示中', 'On the website') : lang('未展示', 'Not shown')}</span><span class="badge ${j.open ? 'blue' : 'amber'}">${j.open ? lang('收稿中', 'Open') : lang('暂停收稿', 'Paused')}</span>${link(jHref(j), lang('打开官网 ', 'Open website ') + jump)}</div></div><div class="table-wrap"><table class="admin-table even"><thead><tr><th>${lang('卷期', 'Volume / issue')}</th><th>${lang('文章数', 'Articles')}</th></tr></thead><tbody>${issues.map(([k, n]) => `<tr><td>${lang(`第 ${k.split('/')[0]} 卷第 ${k.split('/')[1]} 期`, `Volume ${k.split('/')[0]}, Issue ${k.split('/')[1]}`)}</td><td data-label="${lang('文章数', 'Articles')}">${n}</td></tr>`).join('') || `<tr><td colspan="2" class="muted">${lang('尚无卷期', 'No issues yet')}</td></tr>`}</tbody></table></div><p class="muted small">${lang(`共 ${list.length} 篇已发表文章`, `${list.length} published articles`)}</p></section>`,
    )
    .join('')}</div>`;
}

// ———————————————————— 刊物人员：添加、修改、移除（仅限负责的期刊） ————————————————————
const staffRoles = ['Managing editor', 'Academic editor', 'Production editor'];
const isChief = (a) => rolesOf(a).includes('Editor-in-chief');
let staffJ = '';
const scopeCodes = (a) => journals.filter((j) => scopeIncludes(a, j.id)).map((j) => j.code);
const staffList = () =>
  accounts.map((a, k) => ({ a, k })).filter(({ a }) => a.sys !== 'site' && a.active && rolesOf(a).some((r) => ['Editor-in-chief', ...staffRoles].includes(r)) && myJournals().some((j) => (staffJ === '' || j.id === +staffJ) && scopeIncludes(a, j.id)));
function staffPage() {
  return `${workTitle(lang('刊物人员', 'Journal staff'), jSelect('staff-j', staffJ) + btn('staffEdit:new', icon('UserRoundPlus', 16) + lang(' 添加人员', ' Add person'), 'btn'), lang('维护所负责期刊的编辑和出版人员。编委在「期刊主页」维护；主编和系统管理员在系统管理后台维护。', 'Editors and production staff of your journals. The editorial board is edited on the journal page; the editor-in-chief and system administrators are managed in the system administration.'))}<div class="panel table-wrap"><table class="admin-table"><thead><tr><th>${lang('姓名', 'Name')}</th><th>${lang('邮箱', 'Email')}</th><th>${lang('角色', 'Role')}</th><th>${lang('期刊', 'Journals')}</th><th>${lang('在处理稿件', 'Open manuscripts')}</th><th></th></tr></thead><tbody>${staffList()
    .map(
      ({ a, k }) =>
        `<tr><td><b>${esc(a.name)}</b>${a === me() ? ` <small class="muted">${lang('（我）', '(you)')}</small>` : ''}</td><td data-label="${lang('邮箱', 'Email')}">${esc(a.email)}</td><td data-label="${lang('角色', 'Role')}">${esc(rolesOf(a).map((r) => lang(roleNames[r], r)).join(' / '))}</td><td data-label="${lang('期刊', 'Journals')}">${esc(scopeCodes(a).filter((c) => myJournals().some((j) => j.code === c)).join(', '))}</td><td data-label="${lang('在处理稿件', 'Open manuscripts')}">${openWork(a).length || '—'}</td><td class="nowrap">${a === me() || isChief(a) ? '' : btn('staffEdit:' + k, lang('修改', 'Edit'), 'link') + ' &nbsp; ' + btn('staffRm:' + k, lang('移除', 'Remove'), 'link danger-text')}</td></tr>`,
    )
    .join('')}</tbody></table></div>`;
}
const openWork = (a, js = editorJournals) => submissions.filter((s) => s.handler === a.name && js.includes(s.j) && !['Published', 'Rejected', 'Withdrawn', 'Accepted'].includes(s.status));
function staffForm(k) {
  const isNew = k === 'new',
    a = isNew ? { name: '', email: '', role: 'Academic editor', scope: '' } : accounts[+k];
  modal(
    isNew ? lang('添加人员', 'Add person') : lang('修改人员', 'Edit person'),
    `<form class="stack" data-form="staff" data-k="${k}">${input(lang('姓名', 'Name'), 'name', a.name, '', 'required')}${input(lang('邮箱', 'Email'), 'email', a.email, '', 'type="email" required' + (isNew ? '' : ' readonly'))}<fieldset class="stack"><legend>${lang('角色', 'Role')}</legend>${staffRoles.map((r) => `<label class="check"><input type="checkbox" name="r" value="${r}" ${rolesOf(a).includes(r) ? 'checked' : ''}>${lang(roleNames[r], r)}</label>`).join('')}</fieldset><fieldset class="stack"><legend>${lang('期刊（仅显示您负责的）', 'Journals (yours only)')}</legend>${myJournals().map((j) => `<label class="check"><input type="checkbox" name="scope" value="${esc(j.code)}" ${!isNew && scopeIncludes(a, j.id) ? 'checked' : ''}>${esc(j.name)}</label>`).join('')}</fieldset><p class="muted small">${isNew ? lang('保存后系统发送开通邮件。期刊主页的编辑权限由官网管理端开通。', 'An account email is sent after saving. Permission to edit the journal page is granted by the website administrators.') : lang('不会影响此人在其他期刊的权限。', 'Their access to other journals does not change.')}</p><div class="actions end">${btn('close', lang('取消', 'Cancel'), 'btn outline')}<button class="btn">${lang('保存', 'Save')}</button></div></form>`,
  );
}
function saveStaff(f, d, fd) {
  const k = f.dataset.k,
    roles = fd.getAll('r'),
    codes = fd.getAll('scope');
  if (!roles.length || !codes.length) return feedback(lang('请选择角色和期刊。', 'Choose at least one role and one journal.'));
  let a = k === 'new' ? accounts.find((x) => x.sys !== 'site' && normEmail(x.email) === normEmail(d.email)) : accounts[+k];
  if (k === 'new' && a?.active) return feedback(lang('该邮箱已有账号，请在列表中修改。', 'This email already has an account. Edit it in the list.'));
  const mineCodes = myJournals().map((j) => j.code),
    keep = a ? scopeCodes(a).filter((c) => !mineCodes.includes(c)) : [];
  const lost = a ? journals.filter((j) => mineCodes.includes(j.code) && !codes.includes(j.code)).map((j) => j.id) : [];
  if (a && openWork(a, lost).length) return feedback(lang('此人在取消的期刊中还有稿件，请先改派。', 'This person still handles manuscripts in a journal you are removing. Reassign them first.'));
  const patch = { name: d.name.trim(), roles, role: roles[0], scope: [...keep, ...codes].join(', '), active: true };
  if (a) Object.assign(a, patch);
  else {
    a = { ...patch, email: d.email.trim(), sys: 'sub' };
    accounts.push(a);
    record('email', 'Account invitation', a.email);
  }
  record('action', 'Journal staff updated: ' + a.name + ' · ' + codes.join(', '), me().name);
  dialog.close();
  render(false);
  toast(lang('已保存', 'Saved'));
}
function removeStaff(k) {
  const a = accounts[k],
    left = openWork(a);
  if (left.length) return modal(lang('先改派稿件', 'Reassign manuscripts first'), `<p>${esc(a.name)} ${lang(`还有 ${left.length} 篇在处理的稿件：`, `still handles ${left.length} manuscripts: `)}${left.map((s) => esc(s.id)).join(', ')}</p><div class="actions end">${btn('msEditor:' + k, lang('查看这些稿件', 'Show these manuscripts'), 'btn')}</div>`);
  confirmBox(lang('移除此人？', 'Remove this person?'), `${esc(a.name)} · ${lang('将不能再访问您负责的期刊，处理记录保留。', 'will no longer have access to your journals. Past records are kept.')}`, 'staffRmOk:' + k, lang('移除', 'Remove'));
}

// ———————————————————— 显示与邮件 ————————————————————
function editorSettingsPage() {
  const codes = myJournals().map((j) => j.code.toUpperCase()),
    mails = logs.map((l, k) => ({ l, k })).filter(({ l }) => l.kind === 'email' && codes.some((c) => l.what.toUpperCase().includes(' ' + c + '-')));
  return `${workTitle(lang('显示与邮件', 'Display & email'))}<div class="two-col"><form class="panel stack" data-form="editorPrefs"><h2>${lang('界面显示', 'Display')}</h2>${selectField(lang('界面语言', 'Language'), 'lang', [['zh', '中文'], ['en', 'English']], editorChinese ? 'zh' : 'en')}${selectField(lang('稿件列表每页篇数', 'Manuscripts per page'), 'pageSize', [5, 10, 20, 50], editorPrefs.pageSize)}${checkField(lang('稿件列表显示标题与作者', 'Show title and authors in the list'), 'showTitle', false, editorPrefs.showTitle)}${checkField(lang('稿件列表显示特刊', 'Show special issue in the list'), 'showSI', false, editorPrefs.showSI)}<div class="actions end"><button class="btn">${lang('保存', 'Save')}</button></div></form>
  <form class="panel stack" data-form="editorSign"><h2>${lang('邮件署名', 'Email signature')}</h2>${area(lang('英文署名（用于审稿邀请和决定信）', 'Used in review invitations and decision letters'), 'signature', editorPrefs.signature || me().name + '\nManaging Editor', '', 'rows="4"')}<p class="muted small">${lang('邮件统一用英文。邮件模板和发信邮箱由系统管理员维护。', 'Templates and the sending address are managed by the system administrators.')}</p><div class="actions end"><button class="btn">${lang('保存', 'Save')}</button></div></form></div>
  <h2 class="admin-sub">${lang('所负责期刊的邮件记录', 'Emails for your journals')}</h2><div class="panel table-wrap"><table class="admin-table"><thead><tr><th>${lang('时间（UTC+8）', 'Time (UTC+8)')}</th><th>${lang('内容', 'Email')}</th><th>${lang('收件人', 'Recipient')}</th><th>${lang('结果', 'Result')}</th><th></th></tr></thead><tbody>${
    mails
      .slice(0, 30)
      .map(({ l, k }) => `<tr><td class="nowrap">${esc(l.time)}</td><td data-label="${lang('内容', 'Email')}">${esc(l.what)}</td><td data-label="${lang('收件人', 'Recipient')}">${esc(l.who)}</td><td data-label="${lang('结果', 'Result')}"><span class="badge ${l.status === 'Failed' ? 'red' : 'green'}">${lang({ Failed: '失败', Sent: '成功', Resent: '已重发' }[l.status] || l.status, l.status)}</span></td><td>${l.status === 'Failed' ? btn('resend:' + k, lang('重发', 'Resend'), 'link') : ''}</td></tr>`)
      .join('') || `<tr><td colspan="5" class="muted">${lang('暂无记录', 'No records')}</td></tr>`
  }</tbody></table></div>`;
}
const signatureOf = (name) => (name === me().name && editorPrefs.signature) || name;

// ———————————————————— 分发 ————————————————————
function managingAction(op, id, i, parts) {
  switch (op) {
    case 'trend':
      trendDays = i;
      render(false);
      return true;
    case 'trendTable':
      trendTable = !trendTable;
      render(false);
      return true;
    case 'msTab':
      msTab = id;
      msPage = 0;
      if (route[2] === 'process') refreshProcess();
      else {
        msQuery = { ...blankQuery(), j: homeJ };
        go('desk/editor/process');
      }
      return true;
    case 'msPage':
      msPage = i;
      refreshProcess();
      return true;
    case 'msReset':
      msQuery = blankQuery();
      msTab = '';
      msPage = 0;
      render(false);
      return true;
    case 'mineOnly':
      msQuery.editor = msQuery.editor === me().name ? '' : me().name;
      msPage = 0;
      render(false);
      return true;
    case 'msEditor':
      msQuery = { ...blankQuery(), editor: accounts[i].name };
      msTab = '';
      go('desk/editor/process');
      return true;
    case 'inviteFor':
      selected = i;
      openInvitation(submissions[i]);
      return true;
    case 'confirmMail': {
      const s = submissions[i];
      mailPreview('EMAIL_AUTHOR_CONFIRM', { to: s.people[0].email, recipient: s.people[0].name, manuscript_id: s.id, title: s.title, journal: journals[s.j].name, editor: signatureOf(s.byEditor) }, btn('authorConfirm:' + s.id, lang('演示：以作者身份确认', 'Demo: confirm as the author'), 'btn outline'));
      return true;
    }
    case 'authorConfirm':
      authorConfirmForm(mine.findIndex((m) => m.id === id));
      return true;
    case 'refRun': {
      const s = submissions[i];
      refChecks[s.id] = { at: stamp(), list: extractRefs(s) };
      syncMs(s.id, {}, 'Reference check run by ' + me().name);
      render(false);
      refResult(i);
      return true;
    }
    case 'refOpen':
      refResult(i);
      return true;
    case 'refSeen':
      refCheckOf(submissions[i]).list[+parts[2]].seen = me().name;
      render(false);
      refResult(i);
      return true;
    case 'refCsv': {
      const s = submissions[i];
      csvFile([['No.', 'Reference', 'DOI', 'Result', 'Note', 'Resolved by'], ...refCheckOf(s).list.map((r, k) => [k + 1, r.text, r.doi, refStates[r.state][1], String(r.note), r.seen || ''])], s.id + '-references.csv');
      return true;
    }
    case 'refAuthor': {
      const s = submissions[i];
      record('email', 'Reference corrections requested · ' + s.id, s.people?.[0]?.email || 'Corresponding author');
      syncMs(s.id, {}, 'Reference issues sent to the corresponding author');
      dialog.close();
      toast(lang('已记录邮件 · 演示不发送', 'Email recorded · Demo only'));
      return true;
    }
    case 'pgTab':
      progressTab = id;
      render(false);
      return true;
    case 'planEdit':
      planForm(id);
      return true;
    case 'planRm':
      issuePlans.splice(i, 1);
      render(false);
      toast(lang('已删除', 'Deleted'));
      return true;
    case 'spNew':
      modal(
        lang('新增特刊申请', 'New special issue proposal'),
        `<form class="stack" data-form="special">${selectField(lang('期刊', 'Journal'), 'j', myJournals().map((j) => [j.id, j.name]), spJ)}${input(lang('英文标题', 'Title'), 'title', '', '', 'required')}<div class="two">${input(lang('客座编辑', 'Guest editor'), 'editor', '', '', 'required')}${input(lang('客座编辑邮箱', 'Guest editor email'), 'email', '', '', 'type="email" required')}${input(lang('截稿日期', 'Submission deadline'), 'deadline', iso(addDays(new Date(), 180)), '', 'type="date" required')}${input(lang('预计篇数', 'Expected papers'), 'target', 10, '', 'type="number" min="1" required')}</div>${area(lang('征稿范围（英文）', 'Scope'), 'scope', '', '', 'required')}<div class="actions end">${btn('close', lang('取消', 'Cancel'), 'btn outline')}<button class="btn">${lang('提交申请', 'Submit proposal')}</button></div></form>`,
      );
      return true;
    case 'spReview': {
      const x = specials[i];
      modal(
        lang('审核特刊申请', 'Review proposal'),
        `<form class="stack" data-form="spDecide" data-k="${i}"><h3>${esc(x.title)}</h3><dl class="facts"><dt>${lang('期刊', 'Journal')}</dt><dd>${esc(journals[x.j].name)}</dd><dt>${lang('客座编辑', 'Guest editor')}</dt><dd>${esc(x.editor)} · ${esc(x.email)}</dd><dt>${lang('截稿日期', 'Deadline')}</dt><dd>${fmt(new Date(x.deadline + 'T12:00'))}</dd><dt>${lang('预计篇数', 'Expected papers')}</dt><dd>${x.target}</dd><dt>${lang('征稿范围', 'Scope')}</dt><dd>${esc(x.scope)}</dd></dl>${selectField(lang('结果', 'Result'), 'result', [['open', lang('通过，开始征稿', 'Approve and open for papers')], ['declined', lang('不通过', 'Decline')]])}${area(lang('审核意见（不通过时必填）', 'Review note (required when declining)'), 'note')}<div class="actions end">${btn('close', lang('取消', 'Cancel'), 'btn outline')}<button class="btn">${lang('保存并通知客座编辑', 'Save & notify the guest editor')}</button></div></form>`,
      );
      return true;
    }
    case 'spClose':
      specials[i].state = 'closed';
      setSpecials(specials[i].j);
      record('action', 'Special issue closed: ' + specials[i].title, me().name);
      render(false);
      toast(lang('已截止 · 投稿表单不再显示', 'Closed · no longer shown in the submission form'));
      return true;
    case 'spPapers':
      msQuery = { ...blankQuery(), j: String(specials[i].j), special: specials[i].title };
      msTab = '';
      go('desk/editor/process');
      return true;
    case 'staffEdit':
      staffForm(id);
      return true;
    case 'staffRm':
      removeStaff(i);
      return true;
    case 'staffRmOk': {
      const a = accounts[i],
        rest = scopeCodes(a).filter((c) => !myJournals().some((j) => j.code === c));
      if (rest.length) a.scope = rest.join(', ');
      else Object.assign(a, { active: false, scope: '' });
      record('action', 'Removed from journal staff: ' + a.name, me().name);
      render(false);
      toast(lang('已移除', 'Removed'));
      return true;
    }
  }
  return false;
}
function managingSubmit(f, d, fd) {
  switch (f.dataset.form) {
    case 'msSearch':
      msQuery = { ...blankQuery(), ...d };
      msPage = 0;
      render(false);
      return true;
    case 'submitFor':
      submitForAuthor(f, d, fd);
      return true;
    case 'authorConfirm':
      authorConfirm(+f.dataset.i);
      return true;
    case 'plan': {
      const isNew = f.dataset.k === 'new',
        p = isNew ? { j: +d.j, papers: [] } : issuePlans[+f.dataset.k];
      if (issuePlans.some((x) => x !== p && x.j === p.j && x.volume === +d.volume && x.issue === +d.issue)) return feedback(lang('该卷期已在排期中。', 'This issue is already planned.')), true;
      Object.assign(p, { volume: +d.volume, issue: +d.issue, date: d.date, target: +d.target, state: d.state, note: d.note.trim(), papers: isNew ? [] : fd.getAll('papers') });
      if (isNew) issuePlans.push(p);
      record('action', `Issue plan saved: ${journals[p.j].code} ${p.volume}(${p.issue})`, me().name);
      render(false);
      toast(lang('排期已保存', 'Issue plan saved'));
      return true;
    }
    case 'special': {
      const title = d.title.trim().replace(/,/g, '');
      if (specials.some((x) => x.j === +d.j && x.title.toLowerCase() === title.toLowerCase())) return feedback(lang('已有同名特刊。', 'A special issue with this title already exists.')), true;
      specials.push({ ...d, title, j: +d.j, target: +d.target, state: 'proposed', by: me().name, note: '' });
      record('action', 'Special issue proposed: ' + title, me().name);
      render(false);
      toast(lang('申请已登记', 'Proposal recorded'));
      return true;
    }
    case 'spDecide': {
      const x = specials[+f.dataset.k];
      if (d.result === 'declined' && !d.note.trim()) return feedback(lang('请填写不通过的原因。', 'Give a reason for declining.')), true;
      Object.assign(x, { state: d.result, note: d.note.trim(), reviewedBy: me().name });
      setSpecials(x.j);
      record('email', 'Special issue ' + (x.state === 'open' ? 'approved' : 'declined') + ' · ' + x.title, x.email);
      render(false);
      toast(x.state === 'open' ? lang('已通过 · 作者投稿时可以选择', 'Approved · authors can now choose it') : lang('已记录', 'Recorded'));
      return true;
    }
    case 'staff':
      saveStaff(f, d, fd);
      return true;
    case 'editorPrefs':
      Object.assign(editorPrefs, { pageSize: +d.pageSize, showTitle: fd.has('showTitle'), showSI: fd.has('showSI') });
      editorChinese = d.lang === 'zh';
      msPage = 0;
      render(false);
      toast(lang('已保存', 'Saved'));
      return true;
    case 'editorSign':
      editorPrefs.signature = d.signature.trim();
      toast(lang('已保存', 'Saved'));
      return true;
  }
  return false;
}
document.addEventListener('change', (e) => {
  const t = e.target,
    set = { 'home-j': (v) => (homeJ = v), 'ref-j': (v) => (refJ = v), 'plan-j': (v) => (planJ = v), 'sp-j': (v) => (spJ = v), 'staff-j': (v) => (staffJ = v) }[t.id];
  if (set) {
    set(t.value);
    render(false);
  }
  // 换期刊只更新类型和特刊选项，已填内容和文件保留。
  if (t.id === 'submit-j') {
    submitForJ = +t.value;
    const f = t.form.elements;
    f.type.innerHTML = en1(articleTypes(submitForJ)).map(([v, n]) => opt(v, n)).join('');
    f.special.innerHTML = [['', lang('非特刊', 'Not for a special issue')], ...specialIssues(submitForJ).map((x) => [x, x])].map(([v, n]) => opt(v, n)).join('');
  }
  // 出版端：首版校样发出前标明二次核对或语言编辑，责任编辑在「出版进度」查看。
  if (t.id === 'prep-stage') {
    production[prodIndex].prepStage = t.value;
    syncMs(production[prodIndex].id, {}, 'Production stage: ' + $('option:checked', t).text);
    toast('Stage updated');
  }
  if (t.dataset.pref) {
    editorPrefs[t.dataset.pref] = t.checked;
    refreshProcess();
  }
});

// 样例：两篇稿件投给征稿中的特刊。
for (const [id, special] of [['JMS-2026-014', 'Thermal Materials 2027'], ['JMS-2026-017', 'Architected Metals']])
  for (const m of [...submissions, ...mine]) if (m.id === id) Object.assign(m, { special, source: 'Special issue call for papers' });
// 首页「今日」以打开页面时的数据为起点，加上本次演示中的变化。
countStart = journals.map((j) => countNow(j.id));
