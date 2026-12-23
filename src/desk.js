// 投审稿系统 · 单页演示状态，刷新即复原。只模拟角色视图，不承担鉴权。
const roles = {
  author: ['Author', 'PenLine'],
  reviewer: ['Reviewer', 'ClipboardCheck'],
  editor: ['Editor', 'FilePenLine'],
  production: ['Production', 'BookOpen'],
};
// 编辑端菜单见 managing.js 的 editorMenu()。
const menus = {
  author: [
    ['', 'My manuscripts', 'Files'],
    ['new', 'New submission', 'FilePlus2'],
    ['billing', 'Billing & proofs', 'FileText'],
    ['guidelines', 'Author Guidelines', 'BookOpenText'],
  ],
  reviewer: [
    ['', 'Review tasks', 'ClipboardList'],
    ['invitations', 'Invitations', 'Mail'],
    ['completed', 'Completed', 'CircleCheck'],
  ],
  production: [
    ['', 'Production queue', 'Layers'],
    ['history', 'Publication history', 'History'],
    ['finance', 'Invoices & waivers', 'FileText'],
  ],
};
// 作者可见意见样例：仅在决定正式签发并勾选释放后才出现在作者端。
const sampleComments = [
  'The methods are clearly described. Please report the uncertainty of the main measurements and explain how samples were selected.',
  'The discussion would benefit from a comparison with recent work on similar systems. Figure 3 needs larger axis labels.',
  'Please clarify whether the results hold across all sample batches and add the raw data to the supplementary material.',
];
const submissions = [
  [
    'JMS-2026-014',
    1,
    'Thermal management in porous ceramic structures',
    'In review',
    1,
    '18 Dec 2026',
    'Mina Chen',
    '24 Nov 2026',
  ],
  [
    'JMS-2026-017',
    1,
    'Additive manufacturing of graded metal lattices',
    'Initial check',
    0,
    '14 Dec 2026',
    'Marco Rossi',
    '11 Dec 2026',
  ],
  [
    'CF-2026-042',
    0,
    'Single-cell mapping of immune signaling pathways',
    'In review',
    2,
    '16 Dec 2026',
    'Nora Li',
    '28 Nov 2026',
  ],
  [
    'ND-2026-031',
    2,
    'Network dynamics during spatial navigation',
    'Decision draft',
    2,
    '15 Dec 2026',
    'James Park',
    '12 Nov 2026',
  ],
  [
    'JMS-2026-013',
    1,
    'Strain engineering in high-temperature alloys',
    'In review',
    1,
    '21 Dec 2026',
    'Rui Zhang',
    '2 Dec 2026',
  ],
  [
    'CF-2026-039',
    0,
    'Collective migration in epithelial cell layers',
    'Decision draft',
    3,
    '19 Dec 2026',
    'Eva Green',
    '4 Nov 2026',
  ],
  [
    'DSL-2026-022',
    4,
    'Graph representations for scientific discovery',
    'Initial check',
    0,
    '16 Dec 2026',
    'Leo Kim',
    '10 Dec 2026',
  ],
  [
    'CF-2026-036',
    0,
    'Signal relay between neighbouring epithelial cells',
    'Withdrawal requested',
    0,
    '18 Dec 2026',
    'Hannah Ortiz',
    '20 Nov 2026',
  ],
].map(([id, j, title, status, reviews, due, authors, date], i) => ({
  id,
  j,
  title,
  status,
  due,
  authors,
  date,
  v: 1,
  history: [{ time: date + ' 10:12:40', text: 'V1 submitted' }],
  letters: [],
  reviewers:
    i === 0
      ? [
          {
            name: 'Elena Carter',
            org: 'Northfield University',
            status: 'Submitted',
            date: '9 Dec 2026',
            publicNote: sampleComments[0],
            recommendation: 'Minor revision',
            conflict: 'No',
            noUpload: true,
            again: 'Yes',
          },
          {
            name: 'Martin Keller',
            org: 'Rhine Research Institute',
            status: 'Accepted',
            date: due,
            reminders: [],
          },
          {
            name: 'Priya Desai',
            org: 'Eastbay University',
            status: 'Cancelled',
            date: '2 Dec 2026',
            note: 'Cancelled automatically after two reviewers accepted',
          },
        ]
      : Array.from({ length: reviews }, (_, n) => ({
          name: ['Noah Stein', 'Alisha Kim', 'Ava Zhang'][n],
          org: ['Westbridge University', 'Rhine Research Institute', 'Lakeview College'][n],
          status: 'Submitted',
          date: '8 Dec 2026',
          publicNote: sampleComments[n],
          recommendation: ['Minor revision', 'Major revision', 'Minor revision'][n % 3],
          conflict: 'No',
          noUpload: true,
          again: 'Yes',
        })),
}));
submissions[4].reviewers.push({
  name: 'Ava Zhang',
  org: 'Lakeview College',
  status: 'Extension requested',
  date: '21 Dec 2026',
  ext: { days: 7, reason: 'Travelling for fieldwork until 20 December.' },
  reminders: [],
});
submissions[7].withdrawReason =
  'The authors found an error in the cell-line records and will resubmit after repeating the experiments.';
const mine = [
  {
    id: 'JMS-2026-011',
    j: 1,
    title: 'Interlayer bonding in ceramic membranes',
    type: 'Research article',
    source: 'Direct submission',
    status: 'Revision required',
    due: '22 Dec 2026',
    v: 1,
    date: '5 Nov 2026',
    history: [
      { time: '5 Nov 2026 09:41:12', text: 'V1 submitted' },
      { time: '22 Nov 2026 16:05:30', text: 'Decision issued: Major revision' },
    ],
    letters: [
      {
        date: '22 Nov 2026',
        type: 'Major revision',
        text: 'Thank you for your submission. The reviewers found the topic relevant but asked for additional experiments and a clearer description of the bonding tests. Please submit your revision within 30 days with a point-by-point response.',
        comments: [sampleComments[0], sampleComments[1]],
      },
    ],
  },
  { ...submissions[0], type: 'Research article', source: 'Invited by an editor', special: 'Thermal Materials 2027' },
  {
    id: 'CF-2026-038',
    j: 0,
    title: 'RNA regulation during early cell differentiation',
    type: 'Short communication',
    source: 'Special issue call for papers',
    special: 'Cell Mechanics',
    status: 'Files requested',
    v: 1,
    due: '20 Dec 2026',
    date: '8 Dec 2026',
    request: 'Please attach your missing declaration of interests.',
    history: [
      { time: '8 Dec 2026 11:20:03', text: 'V1 submitted' },
      { time: '9 Dec 2026 10:02:44', text: 'Returned at technical check: declaration of interests missing' },
    ],
    letters: [],
  },
  // 已结束的样例稿件：用于演示「已发表 / 已拒稿 / 已撤稿」分别筛选。
  {
    id: 'CF-2026-007',
    j: 0,
    title: 'Mapping cellular responses to microenvironmental stress',
    type: 'Research article',
    source: 'Direct submission',
    status: 'Published',
    v: 2,
    date: '3 Aug 2026',
    history: [
      { time: '3 Aug 2026 14:02:10', text: 'V1 submitted' },
      { time: '10 Dec 2026 09:30:00', text: 'Published' },
    ],
    letters: [],
  },
  {
    id: 'ND-2026-019',
    j: 2,
    title: 'Oscillatory coupling during sleep-dependent consolidation',
    type: 'Research article',
    source: 'Transferred from another journal',
    status: 'Rejected',
    v: 1,
    date: '2 Oct 2026',
    history: [
      { time: '2 Oct 2026 10:11:52', text: 'V1 submitted' },
      { time: '6 Nov 2026 16:20:00', text: 'Rejected' },
    ],
    letters: [
      {
        date: '6 Nov 2026',
        type: 'Reject',
        text: 'After careful consideration, we are unable to accept your manuscript for publication in this journal.',
        comments: [],
      },
    ],
  },
  {
    id: 'CF-2026-021',
    j: 0,
    title: 'Cytoskeletal remodelling in migrating fibroblasts',
    type: 'Methods',
    source: 'Direct submission',
    status: 'Withdrawn',
    v: 1,
    date: '12 Aug 2026',
    history: [
      { time: '12 Aug 2026 08:45:31', text: 'V1 submitted' },
      { time: '20 Aug 2026 11:03:12', text: 'Withdrawn' },
    ],
    letters: [],
  },
];
const tasks = [
  {
    id: 'ND-2026-028',
    j: 2,
    title: 'Learning rules in recurrent neural circuits',
    authors: 'Eva Lin, Daniel Woods',
    status: 'Accepted',
    date: '20 Dec 2026',
    org: 'Westbridge University',
  },
  {
    id: 'CF-2026-044',
    j: 0,
    title: 'Imaging the mechanics of cellular adaptation',
    authors: 'Marie Bell, Adam Chen',
    status: 'Invited',
    date: '23 Dec 2026',
    reply: '16 Dec 2026',
    org: 'Lakeside Institute',
  },
];
// 审稿人候选库：由正式投稿自动整理的作者资料，按邮箱合并，同一作者累积多篇文章。
const pool = [
  [
    'Elena Carter',
    'Northfield University',
    'Ceramics',
    1,
    'Grain growth in sintered oxide ceramics',
    'ceramics, sintering, grain growth',
    'JMS-2025-088',
    '14 Mar 2025',
  ],
  [
    'Martin Keller',
    'Rhine Research Institute',
    'Materials science',
    1,
    'Fatigue of additively manufactured lattices',
    'lattices, fatigue, additive manufacturing',
    'JMS-2025-102',
    '2 May 2025',
  ],
  [
    'Priya Desai',
    'Eastbay University',
    'Energy systems',
    1,
    'Thermal storage in phase-change composites',
    'thermal storage, composites',
    'JMS-2026-004',
    '9 Jan 2026',
  ],
  [
    'Aaron Walker',
    'Westbridge University',
    'Biophysics',
    0,
    'Force transmission in migrating cell sheets',
    'cell mechanics, migration',
    'CF-2025-071',
    '18 Jun 2025',
  ],
  [
    'Sophie Lee',
    'Lakeview College',
    'Neuroscience',
    2,
    'Theta rhythms in hippocampal replay',
    'hippocampus, oscillations, memory',
    'ND-2025-044',
    '27 Aug 2025',
  ],
  [
    'Paul Young',
    'Ridgefield Institute',
    'Data science',
    4,
    'Benchmarking graph neural networks for chemistry',
    'graph learning, benchmarks',
    'DSL-2026-003',
    '15 Feb 2026',
  ],
  [
    'Noah Stein',
    'Westbridge University',
    'Immunology',
    0,
    'Cytokine gradients in lymph node niches',
    'immunology, signaling',
    'CF-2026-012',
    '3 Mar 2026',
  ],
].map(([name, org, field, j, title, keys, id, date], n) => ({
  name,
  org,
  field,
  email: name.toLowerCase().replace(' ', '.') + '@example.org',
  phone: '+00 555 01' + String(n * 7 + 10).padStart(2, '0'),
  papers: [{ id, j, title, keys, date }],
}));
pool[3].papers.push({
  id: 'CF-2026-030',
  j: 0,
  title: 'Traction maps of collective cell migration',
  keys: 'traction, migration',
  date: '11 Sep 2026',
});
const production = [
  {
    id: 'JMS-2026-009',
    j: 1,
    title: 'Heat diffusion across thin-film interfaces',
    authors: 'Mina Chen, Jonas Weber',
    aff: 'Institute for Materials Research, Northfield University',
    type: 'Research article',
    abstract:
      'We examine how microstructure affects heat diffusion across thin-film interfaces. Time-resolved measurements reveal differences in transport behavior between ordered and disordered layers. The results suggest a route to tailoring heat flow through the control of interfacial structure.',
    keys: 'heat diffusion, thin films, interfaces',
    date: '12 Dec 2026',
    ready: true,
    checked: true,
    pdfName: 'JMS-2026-009-final.pdf',
  },
  {
    id: 'CF-2026-029',
    j: 0,
    title: 'Membrane tension guides cell polarity',
    authors: 'Nora Li, Hugo Martin',
    aff: 'Lakeside Institute',
    type: 'Research article',
    abstract: 'We examine how membrane tension influences the direction of cell polarity during collective movement.',
    keys: 'membrane tension, polarity, migration',
    date: '15 Dec 2026',
    prepStage: 'language',
    pdfName: '',
  },
  {
    id: 'ND-2026-015',
    j: 2,
    title: 'Sleep spindles and motor learning in adolescents',
    authors: 'James Park, Ada Novak',
    aff: 'Eastbay University',
    type: 'Research article',
    abstract: 'We relate changes in sleep spindles to motor learning over a two-week training period.',
    keys: 'sleep, motor learning, spindles',
    date: '17 Dec 2026',
    prepStage: 'check',
    pdfName: '',
  },
  {
    id: 'JMS-2026-002',
    j: 1,
    title: 'Thermal transport in layered ceramic composites',
    published: true,
    publicId: 1,
    sync: { state: 'ok', at: '8 Dec 2026 10:30:12' },
  },
];
let activeRole = 'editor',
  selected = 0,
  authorTab = '',
  searchText = '',
  queueJ = '',
  queueStatus = '',
  queueDate = '',
  step = 0,
  draft = null,
  reviewIndex = 0,
  prodIndex = 0,
  previewArticle = null,
  actingEIC = false;
const closedReview = ['Declined', 'Cancelled', 'Closed', 'Withdrawn'];
const reports = (s) =>
  new Set(s.reviewers.filter((r) => r.status === 'Submitted').map((r) => r.email || r.name)).size;
const need = (s) =>
  Math.max(threshold(s), s.reviewers.filter((r) => !closedReview.includes(r.status)).length);
function status(s) {
  const color =
    {
      'Initial check': 'blue',
      'In review': 'green',
      'Under review': 'green',
      'Revision required': 'amber',
      'Revision received': 'blue',
      'Decision draft': 'purple',
      'Awaiting sign-off': 'purple',
      'Files requested': 'amber',
      Invited: 'amber',
      Submitted: 'green',
      Accepted: 'green',
      Published: 'green',
      Declined: 'red',
      Rejected: 'red',
      Retracted: 'red',
      'Sync failed': 'red',
      'Awaiting publication': 'amber',
      'Extension requested': 'amber',
      Corrected: 'blue',
      Draft: '',
      Reopened: 'amber',
      Withdrawn: '',
      'In production': 'blue',
      'Withdrawal requested': 'amber',
    }[s] || '';
  return `<span class="badge ${color}">${esc(s)}</span>`;
}
// 右上角：切换工作台。编辑工作台另可切换演示编辑账号（「我负责的」与可见期刊随账号变化）。
function rolePicker() {
  const who =
    activeRole === 'editor' ? me().name : activeRole === 'reviewer' ? reviewerSession.name : activeRole === 'author' ? authorMe.name || authorMe.email : 'Rina Patel';
  const accountsMenu =
    activeRole === 'editor'
      ? `<hr class="pop-rule"><div class="muted small">Editor account (demo)</div>${editorAccounts()
          .map(({ a, k }) =>
            btn(
              'asEditor:' + k,
              `<span class="avatar sm">${esc(initials(a.name))}</span><span class="grow">${esc(a.name)}<small class="muted"> · ${esc((a.roles || [a.role]).join(' / '))}</small></span>${k === editorIndex ? icon('Check', 15) : ''}`,
              k === editorIndex ? 'on' : '',
            ),
          )
          .join('')}`
      : activeRole === 'author'
        ? `<hr class="pop-rule"><div class="muted small">Author account (demo)</div>${demoAuthors
            .map((a, k) =>
              btn(
                'asAuthor:' + k,
                `<span class="avatar sm">${esc(initials(a.name))}</span><span class="grow">${esc(a.name)}<small class="muted"> · ${k ? 'co-author' : 'corresponding author'}</small></span>${normEmail(a.email) === normEmail(authorMe.email) ? icon('Check', 15) : ''}`,
              ),
            )
            .join('')}`
        : '';
  return `<div class="pop-wrap role-picker">${btn('popover', `<span class="avatar">${esc(initials(who))}</span><span class="role-label">${roles[activeRole][0]} workspace</span>${down}`, 'role-button', 'aria-label="Switch workspace" aria-expanded="false"')}<div class="pop"><div class="muted small">Switch workspace</div>${Object.entries(
    roles,
  )
    .map(([r, [t, i]]) =>
      link(
        'desk/' + r,
        icon(i) + t + (activeRole === r ? icon('Check', 15) : ''),
        r === activeRole ? 'on' : '',
      ),
    )
    .join('')}${accountsMenu}<hr class="pop-rule">${btn('signOut', icon('LogOut') + 'Sign out', '')}</div></div>`;
}
function deskPage() {
  const r = (activeRole = roles[route[1]] ? route[1] : 'editor'),
    tab = route[2] || '';
  const nav = (t, name, ic) =>
    link(
      'desk/' + r + (t ? '/' + t : ''),
      icon(ic, 19) + name,
      t === tab || (tab === 'review' && !t) || (tab === 'details' && !t) ? 'on' : '',
    );
  const guideSlug = r === 'author' ? 'instructions' : 'review';
  const editor = r === 'editor',
    groups = editor ? editorMenu() : [[roles[r][0] + ' workspace', menus[r]]],
    hiddenOnPhone = (k) => (editor ? !mobileEditorTabs.includes(k) : ['new', 'billing', 'finance'].includes(k));
  const content =
    mobile() && tab !== 'messages' && tab !== 'new' && hiddenOnPhone(tab)
      ? workTitle(lang('请使用电脑', 'Desktop workspace')) + `<p class="callout">${lang('此功能请在电脑上使用。', 'This action is available on desktop.')}</p>`
      : tab === 'messages'
        ? notifications()
        : r === 'editor'
          ? editorPage(tab)
          : r === 'reviewer'
            ? reviewerPage(tab)
            : r === 'production'
              ? productionPage(tab)
              : authorPage(tab);
  return `<div class="desk">
 <aside class="aside"><div class="desk-brand">${logo}<div><b>Meridian</b><span>Submission Center</span></div></div>
 ${groups
   .map(([title, items]) => [title, items.filter((m) => !mobile() || !hiddenOnPhone(m[0]))])
   .filter(([, items]) => items.length)
   .map(([title, items]) => `<div class="nav-group ${editor ? 'dense' : ''}"><div class="nav-title">${title}</div>${items.map((m) => nav(...m)).join('')}</div>`)
   .join('')}
 <div class="nav-group">${nav('messages', 'Notifications', 'Bell')}${btn('guidelines:' + guideSlug, icon('BookOpenText', 19) + ' Guidelines & policies', '')}${btn('help', icon('CircleHelp', 19) + ' Help center', '')}</div>
 <div class="side-bottom">${link('', icon('Globe', 18) + ' Journal website ' + jump, '')}</div></aside>
 <div class="desk-main"><header class="wtop between"><div class="flex">${btn('sidebar', icon('Menu', 22), 'iconbtn side-menu', 'aria-label="Menu"')}<span class="top-name">Meridian Scientific Press</span><span class="phone">MSP</span></div>
 <div class="flex top-right">${r === 'editor' ? languageButton() : ''}${btn('guidelines:' + guideSlug, icon('CircleHelp', 20), 'iconbtn', 'aria-label="Guidelines and policies" title="Guidelines & policies"')}${link('desk/' + r + '/messages', icon('Bell', 20) + '<i></i>', 'bell iconbtn')}${rolePicker()}</div></header>
 <main class="work">${content}</main></div></div>`;
}
function workTitle(title, actions = '', sub = '') {
  return `<div class="between work-title"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="actions">${actions}</div></div>`;
}
// 系统通知：只显示系统自动消息与邮件记录；不提供站内留言或即时聊天，作者咨询走邮件。
function notifications() {
  const mail = logs.filter((l) => l.kind === 'email').slice(0, 6);
  return (
    workTitle('Notifications', '', 'System notifications only. Questions to the editorial office are sent by email.') +
    `<div class="panel stack">${{ author: ['Revision requested', 'Please upload a response letter with your revised manuscript.'], reviewer: ['Review invitation', 'A new review invitation is available in your workspace.'], editor: ['Review received', 'A reviewer submitted a report for JMS-2026-014.'], production: ['Ready for production', 'The final PDF for JMS-2026-009 is ready to check.'] }[activeRole].map((t, i) => (i ? '<p>' + t + '</p>' : '<h3>' + t + '</h3>')).join('')}${link('desk/' + activeRole + (activeRole === 'reviewer' ? '/invitations' : ''), 'Open workspace ' + arrow)}</div>${
      activeRole === 'editor' && mail.length
        ? `<div class="panel stack log-list"><h3>Recent notifications from this session</h3>${mail.map((l) => `<div class="between"><span>${esc(l.what)}<small class="muted"> · ${esc(l.who)}</small></span><small class="muted">${esc(l.time)}</small></div>`).join('')}<p class="muted small">Demo only · No emails are sent.</p></div>`
        : ''
    }`
  );
}
function filterQueue(stage = queueStatus) {
  return submissions
    .map((s, i) => ({ ...s, i }))
    .filter(
      (s) =>
        editorJournals.includes(s.j) &&
        (!queueJ || s.j === +queueJ) &&
        (!stage || s.status === stage) &&
        (!queueDate || Date.parse(s.date) >= Date.parse(queueDate)) &&
        [s.title, s.id, s.authors].join(' ').toLowerCase().includes(searchText.toLowerCase()),
    );
}
function editorPage(tab) {
  if (tab !== 'messages' && !editorTabs().includes(tab)) return empty(lang('当前角色没有此页面的权限', 'Your role does not include this page'), '', link('desk/editor', lang('返回首页', 'Back to overview'), 'btn outline'));
  const page = managingTab(tab);
  if (page != null) return page;
  if (tab === 'board') return boardPage();
  if (tab === 'pool') return poolPage();
  // 邀审总览与决定页：按稿号、标题或作者姓名检索；检索时保留已选分类。
  if (tab === 'invitations')
    return (
      workTitle(
        'Reviewer invitations',
        '',
        'All invitations go out together. When two reviewers accept, the remaining pending invitations are cancelled; you can still invite more.',
      ) +
      listSearch('invitations') +
      `<div id="list-region">${listRegion('invitations')}</div>`
    );
  if (tab === 'decisions')
    return (
      workTitle('Decisions', '', 'Managing editors draft decisions. Signing follows each journal’s policy.') +
      `<div class="seg" role="group" aria-label="Acting as">${btn('acting:0', 'Managing editor', actingEIC ? '' : 'on')}${btn('acting:1', 'Editor-in-chief · can sign', actingEIC ? 'on' : '')}</div>` +
      listSearch('decisions') +
      `<div id="list-region">${listRegion('decisions')}</div>`
    );
  return (
    workTitle(
      'Manuscript queue',
      btn('filters', icon('SlidersHorizontal', 16) + ' Filters' + (queueDate ? ' (1)' : ''), 'btn outline') +
        btn('invite', icon('UserRoundPlus', 17) + ' Invite reviewers', 'btn desktop', 'id="invite-main"'),
    ) +
    `${queueShortcuts()}<div class="queue-filter"><label class="find">${icon('Search', 18)}<input id="queue-search" type="search" placeholder="Search by title, ID or author" aria-label="Search manuscripts" value="${esc(searchText)}"></label><select id="qj" aria-label="Filter by journal">${opt('', 'All journals', queueJ)}${jOpts(queueJ)}</select></div><div id="queue-content">${queueContent()}</div>`
  );
}
function queueContent() {
  const list = filterQueue();
  if (list.length && !list.some((s) => s.i === selected)) selected = list[0].i;
  const tabs = ['', 'Initial check', 'In review', 'Decision draft']
    .map((s) =>
      btn(
        'qtab:' + s,
        `${s || 'All manuscripts'} <span>${filterQueue(s).length}</span>`,
        queueStatus === s ? 'on' : '',
      ),
    )
    .join('');
  return `<div class="tabs queue-tabs">${tabs}</div>${!list.length ? empty('No matching manuscripts', 'Try another title or journal.', btn('resetQ', 'Clear filters', 'btn outline')) : `<div class="queue-layout"><section class="qtable"><div class="qrow qhead"><span>Manuscript</span><span>Stage</span><span>Reviews</span><span>Deadline</span><span></span></div>${list.map((s) => `<button class="qrow ${selected === s.i ? 'picked' : ''}" data-act="select:${s.i}"><span class="qtitle"><small>${esc(s.id)}${s.v > 1 ? ' · V' + s.v : ''}</small><strong>${esc(s.title)}</strong></span><span>${status(s.status)}</span><span class="review-num">${reports(s)}<span> / ${need(s)}</span></span><span class="deadline">${s.due.replace(' 2026', '')}</span>${icon('ChevronRight', 16)}</button>`).join('')}</section>${reviewerPanel(submissions[selected])}</div>`}`;
}
function reviewerPanel(s) {
  const n = reports(s),
    total = need(s);
  return `<aside class="reviewers panel" id="reviewers"><div class="between"><h2>Reviewer activity</h2>${btn('details:' + selected, icon('SquareArrowOutUpRight', 16), 'iconbtn', 'aria-label="Open manuscript"')}</div><div class="selected-ref">${esc(s.id)} · V${s.v}</div><h3>${esc(s.title)}</h3>
 <div class="between muted small"><span>Reports received</span><strong>${n} of ${total}</strong></div><div class="meter"><span style="width:${Math.min(100, (100 * n) / total)}%"></span></div>
 ${s.reviewers.map(personRow).join('') || '<p class="muted">No reviewers invited yet.</p>'}
 <div class="stack">${canInvite(s) ? btn('invite', icon('UserRoundPlus', 16) + ' Invite reviewers', 'btn outline block desktop') : ''}${btn('details:' + selected, 'View manuscript ' + arrow, 'btn outline block desktop')}</div></aside>`;
}
// 每位专家独立追踪：邀请回复期限、审稿截止、提醒记录和编辑可随时点击的手动催审。
function personRow(r, i) {
  const line =
    {
      Invited: 'Reply by ' + r.date + ' · pending reply',
      Accepted: 'Review due ' + r.date + ' · reminders at −7, −2 and due day',
      'Extension requested': `Due ${r.date} · asked for ${r.ext?.days} more days: “${r.ext?.reason}”`,
      Submitted: 'Report submitted ' + r.date + (r.revisions?.length ? ' · corrected after reopening' : ''),
      Reopened: 'Reopened for correction · resubmit by ' + r.date + ' · “' + (r.reopenReason || '') + '”',
    }[r.status] ||
    r.note ||
    r.date;
  const remind =
    mobile() && r.status !== 'Accepted'
      ? ''
      : btn('remind:' + i, icon('Send', 14) + ' Send reminder', 'link');
  const acts =
    r.status === 'Invited'
      ? [remind, btn('rcancel:' + i, 'Cancel invitation', 'link desktop')]
      : r.status === 'Accepted'
        ? [
            remind,
            btn('rextend:' + i, 'Extend deadline', 'link desktop'),
            btn('rlink:' + i, 'Send new review link', 'link desktop'),
            btn('rcancel:' + i, 'Replace', 'link desktop'),
          ]
        : r.status === 'Extension requested'
          ? [
              btn('rapprove:' + i, 'Approve extension', 'link desktop'),
              btn('rdeny:' + i, 'Decline', 'link desktop'),
              remind,
            ]
          : r.status === 'Submitted' && canInvite(submissions[selected])
            ? [btn('reopen:' + i, icon('RotateCcw', 14) + ' Reopen for correction', 'link desktop')]
            : r.status === 'Reopened'
              ? [btn('unreopen:' + i, 'Cancel reopening', 'link desktop')]
              : [];
  const sent = r.reminders?.length ? `Reminded ${r.reminders.length}× · last ${r.reminders.at(-1)}` : '';
  return `<div class="person"><div class="flex"><span class="avatar av${i % 3}">${esc(initials(r.name))}</span><div class="grow"><h4>${esc(r.name)}</h4><p>${esc(r.org)}</p></div>${status(r.status)}</div><p class="person-line">${esc(line)}</p>${sent ? `<p class="person-line">${icon('Clock3', 13)} ${esc(sent)}</p>` : ''}${acts.length ? `<div class="row person-acts">${acts.join('')}</div>` : ''}${r.status === 'Invited' ? `<div class="demo-reply"><span>Demo</span>${btn('invMail:' + i, icon('Mail', 14) + ' Open invitation email', 'textbtn')}<span class="desktop">· simulate reply</span>${btn('raccept:' + i, 'Accept', 'textbtn desktop')}${btn('rdecline:' + i, 'Decline', 'textbtn desktop')}</div>` : r.status === 'Accepted' ? `<div class="demo-reply desktop"><span>Demo</span>${btn('linkMail:' + i, icon('Mail', 14) + ' Open review-link email', 'textbtn')}</div>` : ''}</div>`;
}
function inviteReviewer() {
  const s = submissions[selected];
  if (!s || !canInvite(s)) return toast('Select an active manuscript first.');
  openInvitation(s);
}
function editorDetail(i, decision = false) {
  const s = submissions[i];
  selected = i;
  const n = countForDecision(s),
    min = threshold(s),
    submitted = s.reviewers.filter((r) => r.status === 'Submitted');
  const head = `<div class="between"><b>${esc(s.id)} · V${s.v}</b>${status(s.status)}</div><h3>${esc(s.title)}</h3><p>${esc(s.authors)}<br>${esc(journals[s.j].name)}</p>`;
  if (decision)
    return modal(
      'Decision draft',
      `<div class="stack">${head}${roundPanel(s)}${s.authorNote ? '<div class="callout">Author response: ' + esc(s.authorNote.note) + '<br>' + esc(s.authorNote.files) + '</div>' : ''}<div class="callout">${n} submitted report${n === 1 ? '' : 's'}${n > reports(s) ? ' from prior round (minor revision)' : ''}. At least ${min} independent reports are required for acceptance.</div><form class="stack" data-form="decision"><label class="field">Decision<select name="choice">${['Request files', 'Minor revision', 'Major revision', 'Reject', 'Accept'].map((v) => `<option value="${v}" ${s.choice === v ? 'selected' : ''} ${v === 'Accept' && n < min && !s.exception ? 'disabled' : ''}>${v}</option>`).join('')}</select></label>${n < min ? `<label class="check"><input type="checkbox" name="exception" ${s.exception ? 'checked' : ''}>Request an exception to accept with fewer than ${min} reports (editor-in-chief approval, recorded)</label><div id="exception-reason" ${s.exception ? '' : 'hidden'}>${area('Reason for the exception', 'reason', s.reason || '', 'Explain why acceptance is justified')}</div>` : ''}${area('Letter to the author', 'letter', s.letter || '', 'Draft your decision letter…')}<fieldset class="stack release"><legend>Release reviewer comments to the author</legend>${submitted.map((r, k) => `<label class="check"><input type="checkbox" name="release" value="${k}" ${!s.release || s.release.includes(String(k)) ? 'checked' : ''}><span><b>Reviewer ${k + 1}</b> · comments to the author<br><small class="muted">${esc((r.publicNote || sampleComments[k % 3]).slice(0, 110))}…</small></span></label>`).join('') || '<p class="muted small">No submitted reports yet.</p>'}<p class="muted small">${icon('LockKeyhole', 14)} Reviewer names and confidential comments are never included.</p></fieldset><div class="actions end">${btn('letter:' + i, icon('Eye', 16) + ' Preview letter', 'btn outline')}<button class="btn">Save decision draft</button></div></form></div>`,
    );
  const latest = s.authorNote
    ? `<div class="callout amber"><b>From the author · ${esc(s.authorNote.time)}</b><br>${esc(s.authorNote.note)}${s.authorNote.files ? '<br>' + icon('FileText', 14) + ' ' + esc(s.authorNote.files) : ''}</div>`
    : '';
  const block =
    s.status === 'Withdrawal requested'
      ? `<div class="callout amber"><b>Withdrawal requested by the author</b><br>${esc(s.withdrawReason || '')}</div><div class="actions desktop">${btn('withdrawOk:' + i, 'Confirm withdrawal', 'btn')}${btn('keep:' + i, 'Keep in process', 'btn outline')}</div>`
      : s.status === 'Initial check' || s.status === 'Revision received'
        ? `<div class="stack initial"><h4>${s.status === 'Initial check' ? 'Initial assessment' : 'Revision check'}</h4><p class="muted small">Return the manuscript for missing files, decline it without review, or send it to reviewers. Every action is logged.</p><div class="actions desktop">${btn('returnFiles:' + i, icon('Undo2', 16) + ' Return for files', 'btn outline')}${btn('deskReject:' + i, 'Decline without review', 'btn outline')}${btn('invite', icon('UserRoundPlus', 16) + ' Send for review')}</div></div>`
        : !canInvite(s)
          ? ''
          : `<div class="actions desktop">${btn('invite', 'Invite reviewers', 'btn outline')}${btn('decision:' + i, 'Draft decision')}</div>`;
  modal(
    'Manuscript details',
    `<div class="stack">${head}<div class="callout">${n} submitted report${n === 1 ? '' : 's'}${n > reports(s) ? ' from prior round (minor revision)' : ''}. At least ${min} independent reports are required for acceptance.</div>${latest}${block}${editorSections(s, i)}${historyList(s)}<p class="phone muted small">Initial checks, invitations and decisions are completed on desktop.</p></div>`,
    true,
  );
}
function historyList(s) {
  return s.history?.length
    ? `<details class="history"><summary>${icon('History', 15)} Activity log (${s.history.length})</summary><ul>${[
        ...s.history,
      ]
        .reverse()
        .map((h) => `<li><small class="muted">${esc(h.time)}</small><span>${esc(h.text)}</span></li>`)
        .join('')}</ul></details>`
    : '';
}
// 编辑只看授权期刊的候选人；管理端看全部。入库即可见；如期刊要求「核准后可邀审」，待核准者可见但不能被邀请。
const editorJournals = [0, 1, 2, 4];
const editorPool = (all = false) => pool.filter((p) => all || manualVisible(p, all) || p.papers.some((x) => editorJournals.includes(x.j)));
function poolPage(all = false) {
  const list = editorPool(all);
  const L = lang;
  return (
    (all
      ? `<h2 class="admin-sub">${L('审稿人候选库', 'Reviewer pool')}</h2><p class="callout">${L('入库规则（已确定）：作者在首次正式投稿后自动进入对应期刊候选库，注册和保存草稿不入库。入库不等于审稿人；受邀人从邮件链接首次接受邀请后，该邮箱才获得审稿人身份。', 'Authors enter the pool after their first formal submission. Being in the pool does not make someone a reviewer; the reviewer role is added when they accept their first invitation.')}</p>`
      : workTitle(
          'Reviewer pool',
          btn('csv:' + (all ? 1 : 0), icon('Download', 16) + ' Export CSV', 'btn outline desktop'),
          `Manual entries and submission authors share one pool, matched by email. Showing candidates with no journal specified and those from your journals: ${editorJournals.map((j) => journals[j].code).join(', ')}.`,
        )) +
    `<div class="panel stack"><div class="between pool-tools">${btn('addCandidate', icon('UserRoundPlus',16) + L(' 手动添加候选人',' Add candidate'))}<label class="find grow">${icon('Search')}<input id="pool" placeholder="${L('按姓名、单位、邮箱、期刊、研究方向、题名或关键词查找', 'Name, institution, email, journal, research area, title or keyword')}"></label>${all ? btn('csv:1', icon('Download', 16) + L(' 导出 CSV', ' Export CSV'), 'btn outline') : ''}</div>${list
      .map((c) => {
        const twins = sameName(c),
          papers = allowedPapers(c, all);
        return `<button class="between candidate" data-act="person:${pool.indexOf(c)}"><div class="grow"><h3>${esc(c.name)}${manualVisible(c, all) ? ' · ' + L('手动添加','Manual') : ''}${c.pending ? ' · ' + L('待核准', 'Pending approval') : ''}</h3><p class="muted">${esc(c.org)} · ${c.field ? esc(c.field) : L('未填写研究方向', 'Research area not provided')}${twins.length ? ' · ' + esc(c.email) : ''}</p>${twins.length ? `<span class="badge amber">${L('同名不同邮箱 · 按不同人员保存', 'Same name · different email')}</span>` : ''}<span hidden>${esc(
          c.email + ' ' + manualSearch(c, all) +
            ' ' +
            papers.map((x) => x.title + ' ' + x.keys + ' ' + journals[x.j].name).join(' '),
        )}</span></div><span class="badge ${hasReviewer(c.email) ? 'green' : ''}">${hasReviewer(c.email) ? L('审稿人', 'Reviewer') : L('候选人', 'Candidate')}</span><span class="muted small">${papers.length} ${L('篇文章', papers.length === 1 ? 'article' : 'articles')}</span>${icon('ChevronRight', 16)}</button>`;
      })
      .join(
        '',
      )}<p class="muted small">${L('候选库仅供内部使用；入库不代表已成为审稿人，仍需编辑邀请、本人用受邀邮箱接受。', 'Internal use only. Being in the pool does not make someone a reviewer; invitations are sent from a manuscript and accepted with the invited email.')}</p></div>`
  );
}
// —— 作者「我的稿件」：稿号/标题检索 + 期刊、专题、文章类型、来源、时间、状态组合筛选 ——
const sources = ['Direct submission', 'Invited by an editor', 'Special issue call for papers', 'Transferred from another journal'];
const authorStages = [
  ['', 'All manuscripts'],
  ['draft', 'Drafts'],
  ['new', 'New submissions'],
  ['review', 'Under review'],
  ['action', 'Action required'],
  ['production', 'In production'],
  ['published', 'Published'],
  ['rejected', 'Rejected'],
  ['withdrawal', 'Withdrawal requested'],
  ['withdrawn', 'Withdrawn'],
];
// 作者端只按作者可见的进度归类：编辑的决定草稿仍显示为审稿中。
function authorStage(s) {
  if (s.isDraft) return 'draft';
  return (
    {
      'Initial check': 'new',
      'Revision required': 'action',
      'Files requested': 'action',
      Accepted: 'production',
      Published: 'published',
      Rejected: 'rejected',
      'Withdrawal requested': 'withdrawal',
      Withdrawn: 'withdrawn',
    }[s.status] || 'review'
  );
}
let authorFilter = { q: '', j: '', special: '', type: '', source: '', from: '', to: '' };
function authorItems() {
  const d = draft && { ...draft, isDraft: true, id: 'Draft', status: 'Draft', title: draft.title || 'Untitled manuscript', date: draft.saved || today(), v: 0 };
  return [...(d ? [d] : []), ...myManuscripts()];
}
function authorMatches(s, skipStage = false) {
  const f = authorFilter,
    t = Date.parse(s.date);
  return (
    (skipStage || !authorTab || authorStage(s) === authorTab) &&
    (!f.q || [s.id, s.title].join(' ').toLowerCase().includes(f.q.trim().toLowerCase())) &&
    (f.j === '' || String(s.j) === f.j) &&
    (!f.special || (f.special === 'none' ? !s.special : s.special === f.special)) &&
    (!f.type || (s.type || 'Research article') === f.type) &&
    (!f.source || (s.source || 'Direct submission') === f.source) &&
    (!f.from || t >= Date.parse(f.from)) &&
    (!f.to || t <= Date.parse(f.to) + 86399999)
  );
}
function authorRegion() {
  const all = authorItems(),
    base = all.filter((s) => authorMatches(s, true)),
    items = base.filter((s) => !authorTab || authorStage(s) === authorTab);
  const tabs = authorStages
    .map(([k, t]) => btn('authorTab:' + k, `${t} <span>${base.filter((s) => !k || authorStage(s) === k).length}</span>`, k === authorTab ? 'on' : ''))
    .join('');
  return `<div class="tabs queue-tabs">${tabs}</div><div class="paper-list">${
    items
      .map((s) =>
        s.isDraft
          ? `<div class="between"><div class="grow"><small>Draft · ${esc(journals[s.j]?.name || 'No journal selected')} · ${esc(s.type)}</small><h3>${esc(s.title)}</h3></div>${status('Draft')}${link('desk/author/new', 'Continue draft ' + arrow, 'btn sm outline')}</div>`
          : `<div class="between"><div class="grow"><small>${esc(s.id)} · V${s.v} · ${esc(journals[s.j].name)} · ${esc(s.type || 'Research article')}${s.special ? ' · ' + esc(s.special) : ''} · ${esc(s.date)}</small><h3>${esc(s.title)}</h3>${canAct(s) ? '' : `<p class="muted small">${icon('Eye', 13)} Co-author · view only · corresponding author ${esc(correspondingOf(s).name)}</p>`}</div>${status(authorStage(s) === 'review' && s.status !== 'In review' ? 'In review' : s.status === 'Accepted' ? 'In production' : s.status)}${canAct(s) ? billingLink(s) : ''}${btn('mine:' + mine.indexOf(s), 'View details ' + icon('ChevronRight', 16), 'link')}</div>`,
      )
      .join('') || empty('No manuscripts match', 'Try another search or clear the filters.', btn('mfClear', 'Clear filters', 'btn outline'))
  }</div>`;
}
function authorFilters() {
  const f = authorFilter,
    specials = [...new Set(live().flatMap((j) => specialIssues(j.id)))],
    types = [...new Set(live().flatMap((j) => articleTypes(j.id)))],
    n = ['j', 'special', 'type', 'source', 'from', 'to'].filter((k) => f[k]).length;
  const sel = (id, label, values, v) =>
    `<label class="field">${label}<select id="${id}">${values.map((x) => (Array.isArray(x) ? opt(x[0], x[1], v) : opt(x, x, v))).join('')}</select></label>`;
  return `<div class="author-filters"><label class="find wide-find">${icon('Search', 18)}<input type="search" id="mine-q" value="${esc(f.q)}" placeholder="Search by manuscript ID or title" aria-label="Search my manuscripts"></label><details class="filter-panel" ${n || !mobile() ? 'open' : ''}><summary>${icon('SlidersHorizontal', 15)} Filters${n ? ' (' + n + ')' : ''}</summary><div class="filter-grid">${sel('mf-j', 'Journal', [['', 'All journals'], ...live().map((j) => [String(j.id), j.name])], f.j)}${sel('mf-special', 'Special issue', [['', 'All'], ['none', 'Not in a special issue'], ...specials], f.special)}${sel('mf-type', 'Article type', [['', 'All types'], ...types], f.type)}${sel('mf-source', 'Source', [['', 'All sources'], ...sources], f.source)}<label class="field">Submitted from<input type="date" id="mf-from" value="${esc(f.from)}"></label><label class="field">Submitted to<input type="date" id="mf-to" value="${esc(f.to)}"></label>${btn('mfClear', 'Clear filters', 'btn outline sm')}</div></details></div>`;
}
function authorPage(tab) {
  if (tab === 'billing') return billingPage(false);
  if (tab === 'new') return submissionForm();
  if (tab === 'guidelines') return guidePage(route[3]);
  const list = myManuscripts(),
    top = list.find((m) => canAct(m)) || list[0];
  return (
    workTitle(
      'My manuscripts',
      btn('contact', icon('Mail', 16) + ' Contact editor', 'btn outline desktop') +
        link('desk/author/new', icon('Plus') + ' New submission', 'btn desktop'),
    ) +
    `${!top ? '' : `<section class="focus-box panel"><div>${status(top.status)}<h2>${esc(top.title)}</h2><p class="muted">${top.id} · ${esc(journals[top.j].name)}</p></div><div><div class="milestones">${['Submitted', 'In review', top.status].map((t, i) => `<span>${icon(i < 2 ? 'CircleCheck' : 'CircleDot', 20)}${t}</span>`).join('')}</div><div class="between"><span class="muted">${top.status === 'Revision required' ? 'Due ' + top.due : 'Version ' + top.v}</span>${btn('mine:' + mine.indexOf(top), 'View details ' + arrow, 'btn sm')}</div></div></section>`}
 ${authorFilters()}<div id="mine-region">${authorRegion()}</div>`
  );
}
// 作者只看到已签发的决定和编辑释放的意见，看不到审稿人身份与保密意见。
function myDetail(i) {
  const s = mine[i],
    mayAct = canAct(s),
    files = mayAct && s.status === 'Files requested',
    revision = mayAct && s.status === 'Revision required',
    canWithdraw = mayAct && !['Withdrawn', 'Withdrawal requested', 'Rejected', 'Published'].includes(s.status);
  const letters = (s.letters || [])
    .map(
      (l, n) =>
        `<details class="letter" open><summary><b>${esc(l.type)}</b> · issued ${esc(l.date)}</summary><p>${esc(l.text)}</p>${l.comments.map((c, k) => `<div class="comment"><small>Reviewer ${k + 1} · comments to the author</small><p>${esc(c).replace(/\n/g, '<br>')}</p>${l.files?.[k] ? btn(['letterFile', i, n, k].join(':'), icon('Download', 15) + ' ' + esc(l.files[k].name), 'link') : ''}</div>`).join('')}</details>`,
    )
    .join('');
  const form = files
    ? `<form data-form="supplement" data-index="${i}" class="stack">${area('Note to the editor', 'note', '', '', 'required')}${input('Attachment (one file)', 'file', '', '', 'type="file" accept=".pdf,.docx" required')}<button class="btn">Submit file</button></form>`
    : revision
      ? mobile()
        ? '<p class="callout">Open the desktop workspace to submit a revision. Files requested by the editor can be sent from your phone.</p>'
        : `<form data-form="supplement" data-index="${i}" class="stack"><h4>Submit revision · V${s.v + 1}</h4>${input('Clean manuscript', 'clean', '', '', 'type="file" accept=".pdf,.docx" required')}${input('Manuscript with tracked changes', 'tracked', '', '', 'type="file" accept=".pdf,.docx" required')}${input('Point-by-point response to reviewers', 'response', '', '', 'type="file" accept=".pdf,.docx" required')}${graphicFields()}${area('Note to the editor', 'note', '', 'Summarize the main changes')}<p class="muted small">V${s.v} and its reviews are kept. All three files are required.</p><button class="btn">Submit revision</button></form>`
      : '';
  modal(
    s.id + ' · V' + s.v,
    `<div class="stack"><div class="between">${status(s.status)}${s.time ? `<small class="muted">Submitted ${esc(s.time)}</small>` : ''}</div><h3>${esc(s.title)}</h3><p>${esc(journals[s.j].name)} · Submitted ${s.date}</p><p class="small muted">${s.people.map((p) => esc(p.name) + (p === correspondingOf(s) ? ' (corresponding author)' : '')).join(' · ')}</p>${mayAct ? '' : viewOnlyNote(s)}${s.unconfirmed && mayAct ? `<div class="callout amber"><b>Please confirm this submission.</b><br>${esc(s.byEditor)} submitted it for you. Review starts after you confirm.</div><div class="actions">${btn('authorConfirm:' + s.id, 'Review & confirm')}</div>` : ''}${files || revision ? `<div class="callout">${esc(s.request || (files ? 'Please attach the requested file.' : 'Please address the reviewer comments and include a response to the reviewers.'))} Due ${s.due}.</div>` : s.status === 'Withdrawal requested' ? '<div class="callout amber">Your withdrawal request is with the editorial office.</div>' : authorState(s)}${authorSchedule(s)}${form}${letters ? `<h4>Decision letters</h4>${letters}` : ''}${historyList({ ...s, history: s.authorHistory || [] })}${mayAct ? billingLink(s) : ''}<div class="actions">${mayAct ? btn('contact:' + i, 'Contact editor', 'link') : ''}${s.time ? btn('receipt:' + i, icon('FileDown', 16) + ' Submission receipt', 'btn outline sm') : ''}${canWithdraw && !mobile() ? btn('withdraw:' + i, 'Request withdrawal', 'textbtn danger-text') : ''}</div></div>`,
  );
}
function newDraft(j = null) {
  draft = {
    j: j ?? '',
    locked: j != null,
    type: 'Research article',
    source: 'Direct submission',
    special: '',
    saved: today(),
    people: [{ ...authorMe }],
    corr: 0,
    title: '',
    abstract: '',
    keys: '',
    files: {},
    decl: [],
    suggested: [],
    excluded: [],
  };
  step = 0;
}
const declarations = [
  [
    'original',
    'All authors approve this submission, and the work is original and not under consideration elsewhere.',
  ],
  ['interests', 'All competing interests have been disclosed.'],
  ['ethics', 'Ethics approval and consent are reported where required.'],
  ['data', 'A data availability statement is included.'],
];
const submissionSteps = ['Journal & type', 'Manuscript', 'Authors', 'Reviewers', 'Files', 'Declarations', 'Review & submit'];
const lastStep = submissionSteps.length - 1;
function submissionForm() {
  if (mobile())
    return (
      workTitle('New submission') +
      '<div class="callout">Use a desktop browser to start a submission. You can track progress and provide requested files on your phone.</div>'
    );
  if (!draft) newDraft();
  const d = draft,
    j = journals[d.j];
  const file = (key, title, accept, req) =>
    `<label class="field">${title}<input type="file" name="${key}" accept="${accept}" ${req && !d.files[key] ? 'required' : ''}>${d.files[key] ? `<small>${esc(d.files[key].name)} selected</small>` : ''}</label>`;
  const steps = submissionSteps;
  const types = articleTypes(d.j);
  const people = d.people
    .map(
      (p, k) =>
        `<div class="author-row"><div class="between"><b>Author ${k + 1}</b><div class="flex">${btn('mvAuthor:' + k + ':-1', icon('ArrowUp', 15), 'iconbtn', k ? 'aria-label="Move up"' : 'disabled aria-label="Move up"')}${btn('mvAuthor:' + k + ':1', icon('ArrowDown', 15), 'iconbtn', k < d.people.length - 1 ? 'aria-label="Move down"' : 'disabled aria-label="Move down"')}${btn('rmAuthor:' + k, icon('Trash2', 15), 'iconbtn', d.people.length > 1 ? 'aria-label="Remove author"' : 'disabled aria-label="Remove author"')}</div></div><div class="two">${input('Full name', 'pn', p.name, '', 'required')}${input('Email', 'pe', p.email, 'name@institution.org', 'type="email" required') + input('Telephone', 'phone', p.phone, 'Include country code', 'type="tel" required')}${input('Affiliation', 'pa', p.aff, '', 'required')}${input('ORCID (optional)', 'po', p.orcid, '0000-0000-0000-0000')}${input('Research area (optional)', 'pr', p.field, 'e.g. thermal transport, ceramics')}</div><label class="check"><input type="radio" name="corr" value="${k}" ${+d.corr === k ? 'checked' : ''}>Corresponding author</label><div class="corr-address" ${+d.corr === k ? '' : 'hidden'}>${input('Correspondence address (optional)', 'address', +d.corr === k ? p.address : '', 'Street, city, postal code, country')}<small class="muted">${icon('LockKeyhole', 13)} Only for the editorial office. Not public and not exported.</small></div></div>`,
    )
    .join('');
  const panels = [
    `<label class="field">Journal<select required name="j" ${d.locked ? 'disabled' : ''}><option value="">Select a journal</option>${jOpts(d.j, true)}</select></label>${d.locked ? `<p class="muted">${icon('LockKeyhole', 15)} &nbsp;Selected on the journal website</p>` : ''}<label class="field">Article type<select name="type">${types.map((t) => opt(t, t, d.type)).join('')}</select></label><div class="two">${selectField('Submission source', 'source', sources, d.source)}${selectField('Special issue', 'special', [['', 'Not for a special issue'], ...specialIssues(d.j)], d.special)}</div>${btn('jguide:' + (d.j === '' ? '' : d.j) + ':formatting', icon('BookOpenText', 16) + ' Requirements for the selected article type', 'link')}`,
    input('Manuscript title', 'title', d.title, 'Enter your full title', 'required') +
      area('Abstract (up to 350 words)', 'abstract', d.abstract, 'Summarize your work', 'required') +
      input('Keywords (3–6)', 'keys', d.keys, 'Separate keywords with commas', 'required'),
    people +
      btn('addAuthor', icon('Plus', 16) + ' Add author', 'btn outline sm') +
      input('Funder and grant number (if applicable)', 'fund', d.fund) +
      `<p class="callout small">${icon('Eye', 15)} Every author can see the progress of this manuscript by signing in with the email entered here. Only the corresponding author can send revisions, pay or withdraw; the others are told by email.</p>`,
    reviewerStep(d),
    `<p class="callout">${icon('Info', 15)} ${esc(j?.name || 'This journal')} accepts ${esc(cfg(d.j).formats)} for the main manuscript, up to ${esc(cfg(d.j).maxSize)} MB per file. ${btn('jguide:' + (d.j === '' ? '' : d.j) + ':formatting', 'File requirements ' + arrow, 'link')}</p>` +
      file('main', 'Main manuscript · ' + cfg(d.j).formats, cfg(d.j).formats.split(/[,\s]+/).filter(Boolean).map((x) => '.' + x.toLowerCase()).join(','), true) +
      file('review', 'Review copy · PDF · without author information', '.pdf', true) +
      '<p class="muted">Omit names and affiliations from this file. In single-anonymous review, the journal still shows the author list separately.</p>' +
      file('titlePage', 'Separate title page (optional)', '.pdf,.docx', false) +
      file('ethicsFile', 'Ethics approval or declaration (if applicable)', '.pdf,.docx', false) +
      graphicFields(d) +
      file('cover', 'Cover letter (recommended)', '.pdf,.docx', false) +
      file('extra', 'Supplementary material (optional)', '.pdf,.docx,.zip', false),
    `<h3>${esc(d.title)}</h3><p>${esc(d.people.map((p) => p.name).join(', '))} · ${esc(j?.name)}</p><p class="muted">${Object.values(
      d.files,
    )
      .map((f) => esc(f.name))
      .join(
        ' · ',
      )}</p><div class="two">${input('Ethics approval number (if applicable)', 'ethicsNo', d.ethicsNo, 'e.g. IRB-2026-041')}${input('Trial registration number (if applicable)', 'trialNo', d.trialNo, 'e.g. NCT01234567')}</div>${btn('jguide:' + (d.j === '' ? '' : d.j) + ':instructions', icon('BookOpenText', 16) + ' Declaration requirements of this journal', 'link')}<label class="field">Use of generative AI<select name="ai" required>${opt('', 'Select an option', d.ai)}${['No generative AI was used', 'Used for language editing only', 'Used for analysis or content (described in Methods)'].map((v) => opt(v, v, d.ai)).join('')}</select></label>${declarations.map(([k, t]) => `<label class="check"><input type="checkbox" name="decl" value="${k}" ${cfg(d.j).decl.includes(k) ? 'required' : ''} ${d.decl.includes(k) ? 'checked' : ''}>${t}</label>`).join('')}`,
  ];
  panels.push(submissionReview(d));
  return (
    workTitle('New submission', btn('draft', 'Save draft', 'btn outline')) +
    `<div class="stepper">${steps.map((t, i) => `<span class="${i <= step ? 'done' : ''}"><b>${i < step ? icon('Check', 15) : i + 1}</b>${t}</span>`).join('')}</div><div class="write-wrap"><form class="panel stack write" data-form="submission"><h2>${steps[step]}</h2>${panels[step]}<div class="between">${step ? btn('prev', 'Back', 'btn outline') : link('desk/author', 'Cancel', 'link')}<button class="btn">${step === lastStep ? 'Submit manuscript' : 'Continue ' + arrow}</button></div></form>${step === lastStep ? '<aside class="panel"><h3>Before submitting</h3><p class="muted">Check each section and the review PDF. Your files stay in this tab.</p></aside>' : stepTips(step, d)}</div>`
  );
}
function captureDraft() {
  const form = $('[data-form="submission"]');
  if (!form || !draft) return;
  const fd = new FormData(form);
  if (fd.has('pn')) {
    const e = fd.getAll('pe'),
      a = fd.getAll('pa'),
      o = fd.getAll('po'),
      r = fd.getAll('pr');
    if (fd.has('corr')) draft.corr = +fd.get('corr');
    // 通讯地址只保存在当前通讯作者名下；更换通讯作者时不沿用上一人的地址。
    draft.people = fd
      .getAll('pn')
      .map((name, k) => ({
        name,
        email: e[k],
        aff: a[k],
        orcid: o[k],
        field: r[k] || '',
        phone: fd.getAll('phone')[k],
        address: k === +draft.corr ? fd.getAll('address')[k] || '' : '',
      }));
  }
  for (const k of ['figures', 'tables']) {
    const files = fd.getAll(k).filter((x) => x.size);
    if (files.length) draft[k] = files;
  }
  capturePrefs(form);
  if ($('[name=decl]', form)) draft.decl = fd.getAll('decl');
  for (const [k, v] of fd) {
    if (['pn', 'pe', 'pa', 'po', 'pr', 'phone', 'address', 'corr', 'decl', 'figures', 'tables'].includes(k) || /^(suggested|excluded)-/.test(k))
      continue;
    if (v instanceof File) {
      if (v.size) draft.files[k] = v;
    } else draft[k] = k === 'j' && v !== '' ? +v : v;
  }
  draft.saved = today();
}
// 审稿工作台：只显示当前登录邮箱的邀请与任务。该邮箱首次接受邀请后才启用本工作台；每篇稿件分别接受，任务绑定受邀版本。
function reviewerPage(tab) {
  const mineOnly = myTasks(),
    who = `Signed in as ${esc(reviewerSession.name)} · ${esc(reviewerSession.email)}`;
  if (!hasReviewer(reviewerSession.email)) {
    const pending = mineOnly.filter((x) => x.status === 'Invited');
    return (
      workTitle('Reviewer workspace', btn('rvSwitch', 'Switch account (demo)', 'btn outline'), who) +
      `<div class="panel stack"><h2>${icon('LockKeyhole', 20)} Not enabled yet</h2><p>The reviewer workspace opens when this account accepts its first review invitation. Being in a journal’s reviewer pool does not enable it.</p>${pending.length ? `<h3>Pending invitations</h3><div class="paper-list">${pending.map((x) => `<div class="between"><div class="grow"><small>${esc(x.id)} · ${esc(journals[x.j].name)}</small><h3>${esc(x.title)}</h3><p class="muted small">Reply by ${esc(x.reply)}</p></div>${btn('openInvite:' + taskToken(x), 'Open invitation ' + arrow, 'btn sm')}</div>`).join('')}</div>` : '<p class="muted">No invitations for this email.</p>'}</div>`
    );
  }
  const list = mineOnly.filter((t) =>
    tab === 'invitations'
      ? t.status === 'Invited'
      : tab === 'completed'
        ? ['Submitted', 'Declined', 'Withdrawn', 'Cancelled'].includes(t.status)
        : ['Accepted', 'Invited', 'Reopened'].includes(t.status),
  );
  return (
    workTitle(
      tab === 'invitations' ? 'Invitations' : tab === 'completed' ? 'Completed reviews' : 'Review tasks',
      btn('rvSwitch', 'Switch account (demo)', 'btn outline desktop'),
      who,
    ) +
    `<div class="paper-list">${
      list
        .map((t) => {
          const i = tasks.indexOf(t);
          return `<div class="between"><div class="grow"><small>${esc(t.id)} · V${t.v || 1} · ${esc(journals[t.j].name)}</small><h3>${esc(t.title)}</h3><p class="muted">${esc(t.authors)} · ${esc(t.org)}</p>${t.status === 'Invited' ? `<p class="muted small">${icon('Clock3', 13)} Please reply by ${esc(t.reply)} · review due ${t.date}</p>` : t.status === 'Accepted' ? `<p class="muted small">${icon('CalendarDays', 13)} Review due ${t.date}</p>` : t.status === 'Reopened' ? `<p class="muted small">${icon('RotateCcw', 13)} Correction requested: ${esc(t.reopenReason || '')} · resubmit by ${esc(t.date)}</p>` : ''}</div>${status(t.status)}<div class="actions">${t.status === 'Invited' ? btn('decline:' + i, 'Decline', 'btn outline sm') + btn('accept:' + i, 'Accept', 'btn sm') : t.status === 'Accepted' ? btn('review:' + i, 'Write review ' + arrow, 'btn sm') : t.status === 'Reopened' ? btn('review:' + i, 'Edit & resubmit ' + arrow, 'btn sm') : ''}</div></div>`;
        })
        .join('') || empty('No tasks to show')
    }</div>`
  );
}
