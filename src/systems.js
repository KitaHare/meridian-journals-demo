// 两个独立系统：期刊展示平台（官网 + 官网管理端）与投审稿系统（登录、工作台、系统管理）。
// 各自的账号、邮箱、存储、日志和备份分开；必要信息只通过「系统接口」交换。演示放在同一页面内，便于走通流程。

const subRoutes = ['desk', 'office', 'submission', 'invitation', 'review'];
const inSub = () => subRoutes.includes(route[0]) || (route[0] === 'preview-journal' && previewSide === 'sub');
const sysKey = () => (inSub() ? 'sub' : 'site');
const adminName = () => (inSub() ? 'Owen Blake' : 'Grace Liu');
const roleSets = {
  site: ['Content administrator', 'Platform administrator'],
  sub: ['Editor-in-chief', 'Managing editor', 'Academic editor', 'Production editor', 'System administrator'],
};
const sysRoles = () => roleSets[sysKey()];

// ———————————————————— 两个后台 ————————————————————
const adminAreas = {
  admin: {
    title: ['期刊展示平台管理端', 'Website administration'],
    tabs: [
      ['', '期刊', 'Journals'],
      ['pages', '网站内容', 'Website content'],
      ['access', '期刊编辑权限', 'Journal page access'],
      ['import', '历史论文导入', 'Article import'],
      ['people', '人员', 'People'],
      ['mail', '邮件与存储', 'Email & storage'],
      ['logs', '日志', 'Logs'],
      ['backup', '数据备份', 'Backups'],
      ['interfaces', '系统接口', 'Interfaces'],
    ],
  },
  office: {
    title: ['投审稿系统管理', 'Submission system administration'],
    tabs: [
      ['settings', '投稿与评审设置', 'Submission settings'],
      ['guides', '作者指南', 'Author guidelines'],
      ['people', '人员与角色', 'People & roles'],
      ['pool', '审稿人候选库', 'Reviewer pool'],
      ['mail', '邮件与存储', 'Email & storage'],
      ['calendar', '提醒日历', 'Reminders'],
      ['logs', '日志', 'Logs'],
      ['backup', '数据备份', 'Backups'],
      ['interfaces', '系统接口', 'Interfaces'],
    ],
  },
};
function adminPage() {
  const area = route[0],
    A = adminAreas[area],
    other = area === 'admin' ? 'office' : 'admin',
    tab = route[1] || (area === 'office' ? 'settings' : ''),
    on = tab === 'journal' ? '' : tab,
    known = A.tabs.some(([k]) => k === on);
  const views = { settings: adminSettings, people: adminPeople, logs: adminLogs, calendar: schedulePage, pool: () => poolPage(true) };
  const body = !known
    ? empty(
        lang('此页面不在本系统', 'This page is not in this system'),
        adminAreas[other].tabs.some(([k]) => k === tab) ? lang('该功能在另一个系统的后台：', 'You can find it in the other system: ') + lang(...adminAreas[other].title) : '',
        link(area, lang('返回', 'Back'), 'btn outline'),
      )
    : (manageTab(tab) ?? (views[tab] || adminJournals)());
  return `<div class="admin"><div class="admin-head between"><div class="flex">${logo}<strong>${lang(...A.title)}</strong></div><div class="row"><span class="muted small desktop">${adminName()}</span>${btn('language', icon('Languages') + lang('English', '中文'), 'btn sm outline')}</div></div><nav class="tabs admin-tabs">${A.tabs.map(([k, a, b]) => link(area + (k ? '/' + k : ''), lang(a, b), k === on ? 'on' : '')).join('')}</nav><div class="admin-content">${mobile() ? `<div class="callout">${lang('管理后台仅支持 PC 端，请使用电脑浏览器打开。', 'Administration is available on desktop only.')}</div>` : body}</div></div>`;
}

// ———————————————————— 投审稿系统登录页 #/submission ————————————————————
function submissionPage() {
  const j = resolveJournal(query.get('journal') || '').j,
    keep = j?.live && j.open ? j : null,
    mode = ['register', 'forgot'].includes(query.get('mode')) ? query.get('mode') : 'signin';
  const title = { register: 'Create an account', forgot: 'Reset your password' }[mode] || (keep ? 'Sign in to submit' : 'Sign in');
  const side = signedIn
    ? `<h2>You are signed in</h2><p>${esc(authorMe.name || authorMe.email)}</p><div class="actions">${keep ? btn('start:' + keep.id, 'Submit to ' + esc(keep.name)) : link('desk/author', 'Go to my manuscripts ' + arrow, 'btn')}${btn('signOut', 'Sign out', 'btn outline')}</div>`
    : `<h2>${title}</h2>${signInForm(keep ? keep.id : -1, mode)}`;
  const spaces = [
    ['desk/author', 'PenLine', 'Author'],
    ['desk/reviewer', 'ClipboardCheck', 'Reviewer'],
    ['desk/editor', 'FilePenLine', 'Editor'],
    ['desk/production', 'BookOpen', 'Production'],
    ['office', 'Settings2', 'System administration'],
  ];
  return `<div class="entry"><header class="entry-head between">${link('submission', `${logo}<span>Meridian<small>Submission Center</small></span>`, 'brand')}${link('', icon('Globe', 16) + ' Journal website ' + jump)}</header><main class="entry-main"><section><h1>Submit, review and follow manuscripts</h1><ul class="entry-list"><li>${icon('PenLine', 18)}<span><b>Authors</b> submit manuscripts, upload revisions, read decisions and check proofs.</span></li><li>${icon('ClipboardCheck', 18)}<span><b>Reviewers</b> reply and submit reviews with the link in the invitation email. No sign-in is needed.</span></li><li>${icon('FilePenLine', 18)}<span><b>Editors</b> assign, invite, decide and look after the journals they manage.</span></li></ul><p>${link('desk/author/guidelines', 'Author guidelines ' + arrow)}</p></section><section class="panel stack">${side}</section></main>
  <div class="entry-demo" lang="zh-CN"><b>演示：直接打开工作台</b><div class="row">${spaces.map(([to, ic, t]) => link(to, icon(ic, 16) + ' ' + t, 'btn outline sm')).join('')}</div></div></div>`;
}
const signPath = (id, mode = '') => {
  const q = new URLSearchParams();
  if (journals[id]) q.set('journal', journals[id].slug);
  if (mode && mode !== 'signin') q.set('mode', mode);
  return 'submission' + (q.size ? '?' + q : '');
};

// ———————————————————— 演示导航中的系统标识 ————————————————————
function demoSystems(key) {
  const area = key === 'admin' ? 'admin' : key === 'office' ? 'office' : inSub() ? 'submission' : ['design', 'mobile'].includes(key) ? 'none' : '';
  return `<span class="demo-systems">${[
    ['', '期刊官网'],
    ['admin', '官网管理端'],
    ['submission', '投审稿系统'],
    ['office', '投审稿系统管理'],
  ]
    .map(([to, t]) => `<a href="#/${to}" ${area === to ? 'aria-current="page"' : ''}>${t}</a>`)
    .join('')}</span>`;
}
