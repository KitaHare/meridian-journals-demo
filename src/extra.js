// 出版、独立管理入口和设计基准页。
function productionPage(tab) {
  if (tab === 'finance') return billingPage(true);
  if (tab === 'history') return historyPage();
  const pending = production.filter((x) => !x.published && !x.closed && !x.held);
  if (!pending.length)
    return (
      workTitle('Production queue') +
      empty(
        'No articles awaiting publication',
        'This session’s published articles are in your history.',
        link('desk/production/history', 'Publication history ' + arrow),
      )
    );
  if (!pending.includes(production[prodIndex])) prodIndex = production.indexOf(pending[0]);
  const p = production[prodIndex];
  const picker =
    pending.length > 1
      ? `<div class="tabs queue-tabs">${pending.map((x) => btn('prod:' + production.indexOf(x), esc(x.id), x === p ? 'on' : '')).join('')}</div>`
      : '';
  const failed =
    p.sync?.state === 'failed'
      ? `<div class="callout red-callout between"><span><b>Website sync failed · ${esc(p.sync.at)}</b><br>${esc(p.sync.reason)} The article is not public yet; the acceptance decision is unaffected.</span>${btn('retrySync', icon('RefreshCw', 16) + ' Retry', 'btn sm desktop')}</div>`
      : '';
  return (
    workTitle(
      'Production queue',
      '',
      'Accepted ≠ published. Upload the final PDF, check the public details, preview the website page, then confirm.',
    ) +
    picker +
    failed +
    productionBanner(p) +
    `<div class="prod-heading panel"><div class="between"><div class="grow"><small>${p.id} · ${esc(journals[p.j].name)}</small><h2>${esc(p.title)}</h2></div><div class="actions">${status('Accepted')}${status(p.sync?.state === 'failed' ? 'Sync failed' : 'Awaiting publication')}</div></div></div>
 <form class="publication" data-form="production"><section class="panel stack"><h2>Public metadata</h2>${input('Article title', 'title', p.title, '', 'required')}${input('Public authors', 'authors', p.authors, '', 'required')}${input('Affiliations', 'aff', p.aff, '', 'required')}${area('Abstract', 'abstract', p.abstract, '', 'required')}${input('Keywords', 'keys', p.keys, '', 'required')}${productionFields(p)}<div class="two">${input(cfg(p.j).doiGate === 'required' ? 'DOI (required)' : 'DOI (optional)', 'doi', p.doi, '10.xxxx/…', 'pattern="10[.][0-9]{4,9}/[^ ]+"')}<div class="two">${input('Volume', 'volume', p.volume, '', 'type="number" min="1"')}${input('Issue', 'issue', p.issue, '', 'type="number" min="1"')}</div></div><p class="muted small">Volume and issue can stay empty: articles are published one by one and assigned to an issue later without changing their address or DOI.</p></section>
 <aside class="panel stack"><h2>Publication checklist</h2>${qualityChecks(p)}<div class="flex">${icon('FileCheck2', 22)}<span class="muted grow" id="pdf-name">${esc(p.pdfName || 'No final PDF uploaded yet')}</span></div><label class="field desktop">${p.pdfName ? 'Replace final PDF' : 'Upload final PDF'}<input type="file" name="pdf" accept="application/pdf"></label><label class="check"><input type="checkbox" name="checked" ${p.checked ? 'checked' : ''} required>Public metadata and final PDF verified</label><div class="callout" id="preview-state">${p.previewed ? 'Preview checked. Ready to publish.' : 'Preview the public article before publishing. Changes require a new preview.'}</div><button class="btn outline desktop">${icon('Eye')} Preview website</button>${btn('publish', icon('Globe') + ' Confirm & publish', 'btn block desktop', p.previewed ? '' : 'disabled')}<label class="check small desktop demo-check"><input type="checkbox" id="sim-fail" ${simFail ? 'checked' : ''}>Demo: simulate a website sync failure</label><p class="phone muted">Preview and publication are available on desktop.</p></aside></form>`
  );
}
// 已发表文章：同步回执、归卷期、更正（新版本）与撤回，均保留公开说明与历史。
function historyPage() {
  const list = production.filter((x) => x.published);
  return (
    workTitle(
      'Publication history',
      btn('doiCsv', icon('Download', 16) + ' Export DOI metadata', 'btn outline desktop'),
      'Corrections create a new public version. The article address and DOI never change, and nothing is deleted without a public notice.',
    ) +
    `<div class="paper-list">${
      list
        .map((x) => {
          const a = articles.find((a) => a.id === x.publicId),
            k = production.indexOf(x);
          if (!a) return '';
          return `<div class="between"><div class="grow"><small>${esc(x.id)} · ${esc(journals[a.j].name)} · ${a.volume ? `Volume ${esc(a.volume)}, Issue ${esc(a.issue)}` : 'Online first · no issue yet'}${a.doi ? ' · ' + esc(a.doi) : ''}</small><h3>${esc(a.title)}</h3><p class="muted small">${icon('CircleCheck', 13)} Synced to website ${esc(x.sync?.at || '')} · public link #/article/${a.id}${a.versions?.length ? ' · version ' + (a.versions.length + 1) : ''}</p></div>${status(a.retracted ? 'Retracted' : a.versions?.length ? 'Corrected' : 'Published')}<div class="actions">${doiButton(x, k)}${link('article/' + a.id, 'View ' + jump)}${a.retracted ? '' : btn('assign:' + k, 'Volume & issue', 'btn outline sm desktop') + btn('correct:' + k, 'Correct', 'btn outline sm desktop') + btn('retract:' + k, 'Retract', 'btn outline sm desktop')}</div></div>`;
        })
        .join('') ||
      empty(
        'No publications in this session',
        'Open the production queue to preview an accepted article.',
        link('desk/production', 'Production queue ' + arrow),
      )
    }</div>`
  );
}
function saveProduction(f) {
  const p = production[prodIndex],
    fd = new FormData(f);
  for (const key of ['title', 'authors', 'aff', 'abstract', 'keys', 'doi', 'volume', 'issue'])
    p[key] = String(fd.get(key) || '').trim();
  p.approval = fd.has('approval');
  p.checked = fd.has('checked');
  saveMetadata(p, fd);
  const pdf = fd.get('pdf');
  if (pdf?.size) {
    p.pdf = pdf;
    p.pdfName = pdf.name;
  }
}
function publicCopy(p) {
  // 仅显式列出允许在前台展示的字段，不展开私有稿件对象。
  const { j, title, authors, aff, abstract, keys, volume, issue, doi, type, pdf } = p;
  return {
    ...publicFields(p),
    j,
    title,
    authors,
    aff,
    abstract,
    keys,
    volume,
    issue,
    doi,
    type: type || 'Research article',
    pdf,
    date: today(),
  };
}
function previewPage() {
  if (!previewArticle) return deskPageFallback();
  return `<div class="preview-strip between"><b>${icon('Eye')} &nbsp;Private preview · Not published</b>${link('desk/production', 'Return to production ' + arrow, 'btn sm outline')}</div>${articlePage(previewArticle, true)}`;
}
function deskPageFallback() {
  return empty(
    'Preview unavailable',
    'Start a new preview from the production workspace.',
    link('desk/production', 'Production queue', 'btn'),
  );
}
let zh = true;
const lang = (a, b) => (zh ? a : b);
function adminPage() {
  const tab = route[1] || '';
  const tabs = [
    ['', '期刊', 'Journals'],
    ['pages', '网站内容', 'Website content'],
    ['settings', '投稿与评审设置', 'Submission settings'],
    ['people', '人员与角色', 'People & roles'],
    ['logs', '邮件与日志', 'Emails & logs'],
    ['pool', '审稿人候选库', 'Reviewer pool'],
    ['calendar', '提醒日历', 'Reminders'],
    ['backup', '配置快照', 'Snapshots'],
  ];
  const body =
    tab === 'calendar'
      ? schedulePage()
      : tab === 'backup'
        ? backupPage()
        : tab === 'pages'
          ? adminPages()
          : tab === 'settings'
            ? adminSettings()
            : tab === 'people'
              ? adminPeople()
              : tab === 'logs'
                ? adminLogs()
                : tab === 'pool'
                  ? poolPage(true)
                  : adminJournals();
  return `<div class="admin"><div class="admin-head between"><div class="flex">${logo}<strong>${lang('期刊管理', 'Journal administration')}</strong></div>${btn('language', icon('Languages') + lang('English', '中文'), 'btn sm outline')}</div><nav class="tabs admin-tabs">${tabs.map(([k, a, b]) => link('admin' + (k ? '/' + k : ''), lang(a, b), k === tab ? 'on' : '')).join('')}</nav><div class="admin-content">${mobile() ? `<div class="callout">${lang('期刊展示平台管理端仅支持 PC 端，请使用电脑浏览器打开。', 'Administration is available on desktop only.')}</div>` : body}</div></div>`;
}
function adminJournals() {
  return `${workTitle(lang('期刊列表', 'Journals'), btn('addJ', icon('Plus', 17) + lang('新增期刊', 'New journal')), lang('「官网展示」与「接受投稿」分别控制。已有论文的期刊只能封存，不能删除。', 'Website visibility and submissions are controlled separately. Journals with articles can be archived, not deleted.'))}<div class="paper-list panel-list">${journals.map((j) => `<div class="between"><div class="grow"><h3>${esc(j.name)}</h3><p class="muted">${esc(j.code)} · ${esc(j.subject)}${j.issn ? ' · ISSN ' + esc(j.issn) : ''}</p></div><div class="row">${j.archived ? `<span class="badge">${lang('已封存', 'Archived')}</span>` : `<span class="badge ${j.live ? 'green' : ''}">${j.live ? lang('已展示', 'Published') : lang('草稿', 'Draft')}</span><span class="badge ${j.open ? 'blue' : 'amber'}">${j.open ? lang('收稿中', 'Open') : lang('暂停收稿', 'Paused')}</span>`}</div>${btn('editJ:' + j.id, lang('编辑', 'Edit'), 'btn outline sm')}</div>`).join('')}</div>`;
}
function editJ(index) {
  const j = journals[index] || {};
  const check = (name, t) =>
    `<label class="check"><input type="checkbox" name="${name}" ${j[name] ? 'checked' : ''}>${t}</label>`;
  const hasArticles = articles.some((a) => a.j === index);
  modal(
    lang('期刊信息', 'Journal information'),
    `<form class="stack" data-form="editJ" data-index="${index}">${input(lang('英文刊名', 'Journal name'), 'name', j.name, '', 'required')}<div class="two">${input(lang('简称', 'Abbreviation'), 'code', j.code, 'JMS', 'required')}${input(lang('公开短路径', 'URL path'), 'slug', j.slug ?? (j.code || '').toLowerCase(), 'jms')}</div><div class="two">${input(lang('学科', 'Subject'), 'subject', j.subject, '', 'required')}${input('ISSN', 'issn', j.issn)}</div>${input(lang('编辑部联系邮箱', 'Editorial office email'), 'email', j.email, 'editor@example.org', 'type="email"')}${area(lang('期刊简介', 'Description'), 'desc', j.desc, '', 'required')}${area(lang('编委（每行：职务 | 姓名 | 机构 | 国家或地区）', 'Editorial board (one per line: Role | Name | Institution | Country)'), 'board', j.board ?? defaultBoard)}${check('live', lang('在官网展示', 'Publish on website'))}${check('open', lang('接受新投稿', 'Accept submissions'))}${check('featured', lang('首页推荐（最多展示三本）', 'Feature on home page (up to three)'))}<p class="muted small">${lang('修改公开短路径后，旧地址自动跳转。暂停收稿后，已发表论文仍可阅读，在审稿件继续处理。', 'Changing the URL path keeps a redirect from the old address. Pausing submissions keeps published articles available and in-progress manuscripts in process.')}</p><div class="between">${journals[index] && !j.archived ? btn('archiveJ:' + index, lang('封存期刊', 'Archive journal'), 'textbtn danger-text') : '<span></span>'}<button class="btn">${lang('保存更改', 'Save changes')}</button></div>${hasArticles ? `<p class="muted small">${lang('该期刊已有论文，不支持删除。', 'This journal has published articles and cannot be deleted.')}</p>` : ''}</form>`,
  );
}
function adminPages() {
  return `${workTitle(lang('网站内容', 'Website content'), link('', lang('查看官网 ', 'View website ') + jump, 'btn outline'), lang('在固定模板内开关首页模块、调整顺序，并维护作者须知与政策页面。隐藏模块不会删除内容。', 'Turn home page modules on or off, reorder them and maintain the author and policy pages. Hidden modules keep their content.'))}
  <h2 class="admin-sub">${lang('首页模块', 'Home page modules')}</h2><div class="panel module-list">${homeModules.map((m, k) => `<div class="between"><label class="check"><input type="checkbox" data-act="modToggle:${k}" ${m.on ? 'checked' : ''}>${lang(m.zh, m.name)}</label><div class="flex">${btn('modMove:' + k + ':-1', icon('ArrowUp', 15), 'iconbtn', k ? 'aria-label="Up"' : 'disabled aria-label="Up"')}${btn('modMove:' + k + ':1', icon('ArrowDown', 15), 'iconbtn', k < homeModules.length - 1 ? 'aria-label="Down"' : 'disabled aria-label="Down"')}</div></div>`).join('')}</div>
  <h2 class="admin-sub">${lang('作者须知与政策页面', 'Author and policy pages')}</h2><div class="paper-list panel-list">${policyPages.map((p) => `<div class="between"><div class="grow"><h3>${lang(p.zh + ' · ', '')}${esc(p.title)}</h3><p class="muted">${lang('最近发布 ', 'Last published ')}${esc(p.updated)}</p></div><span class="badge ${p.draft ? 'amber' : 'green'}">${p.draft ? lang('有未发布草稿', 'Unpublished draft') : lang('已发布', 'Published')}</span>${link('authors/' + p.slug, lang('官网查看 ', 'View ') + jump)}${btn('pgEdit:' + p.slug, lang('编辑', 'Edit'), 'btn outline sm')}</div>`).join('')}</div>`;
}
function pageEditor(slug) {
  const p = policyOf(slug);
  modal(
    lang('编辑：', 'Edit: ') + esc(p.title),
    `<div class="stack"><p class="muted small">${lang('格式：「## 」小标题、「- 」列表、「1. 」编号、「| 单元格 | 单元格 |」表格、**加粗**。保存草稿不影响官网；预览确认后点「发布」才更新官网。', 'Format: “## ” heading, “- ” list, “1. ” numbered list, “| cell | cell |” table, **bold**. Drafts do not change the website until you publish.')}</p><textarea id="pg-text" class="code-area">${esc(p.draft ?? p.body)}</textarea><div class="actions end">${p.draft ? btn('pgDiscard:' + slug, lang('放弃草稿', 'Discard draft'), 'textbtn') : ''}${btn('pgSave:' + slug, lang('保存草稿', 'Save draft'), 'btn outline')}${btn('pgPrev:' + slug, icon('Eye', 16) + lang('预览', 'Preview'), 'btn outline')}${btn('pgPub:' + slug, lang('发布', 'Publish'))}</div></div>`,
    true,
  );
}
let setJ = 1;
function adminSettings() {
  const c = cfg(setJ);
  return `${workTitle(lang('投稿与评审设置', 'Submission and review settings'), '', lang('规则变更只作用于新进入该阶段的稿件，正在进行的审稿任务不会被改写。', 'Changes apply only to manuscripts entering a stage afterwards; reviews in progress are not changed.'))}<form class="panel stack settings-form" data-form="settings"><label class="field">${lang('期刊', 'Journal')}<select id="set-j">${journals.map((j) => opt(j.id, j.name, setJ)).join('')}</select></label>${input(lang('文章类型（逗号分隔）', 'Article types (comma-separated)'), 'types', c.types, '', 'required')}<div class="two">${input(lang('允许的文件格式', 'Allowed file formats'), 'formats', c.formats)}${input(lang('单个文件上限（MB）', 'Maximum file size (MB)'), 'maxSize', c.maxSize, '', 'type="number" min="1"')}</div><div class="two">${input(lang('邀请回复期限（天）', 'Days to reply to an invitation'), 'reply', c.reply, '', 'type="number" min="3" required')}${input(lang('审稿期限（天）', 'Days to submit a review'), 'review', c.review, '', 'type="number" min="1" required')}</div><div class="two">${input(lang('常规录用最低意见份数', 'Minimum reports before acceptance'), 'min', c.min, '', 'type="number" min="2" required')}<label class="field">${lang('决定签发角色', 'Who signs decisions')}<select name="signer">${['Editor-in-chief', 'Authorized editors'].map((v) => opt(v, lang(v === 'Editor-in-chief' ? '主编' : '授权编辑', v), c.signer)).join('')}</select></label></div><label class="field">${lang('匿名制度', 'Peer review model')}<input value="${lang('单匿名（已确认）：专家可见作者，作者不可见专家', 'Single-anonymous (confirmed)')}" disabled></label>${ruleFields(c)}<fieldset class="stack"><legend>${lang('投稿必填声明', 'Required declarations')}</legend>${declarations.map(([k, t]) => `<label class="check"><input type="checkbox" name="decl" value="${k}" ${c.decl.includes(k) ? 'checked' : ''}>${t}</label>`).join('')}</fieldset><div class="actions end"><button class="btn">${lang('保存设置', 'Save settings')}</button></div></form>`;
}
const roleNames = {
  'Editor-in-chief': '主编',
  'Handling editor': '责任编辑',
  'Production editor': '出版编辑',
  'Content administrator': '期刊内容管理员',
  'Platform administrator': '平台管理员',
};
const accounts = [
  ['Elena Ward', 'e.ward@example.org', 'Editor-in-chief', 'Journal of Materials Systems'],
  ['Mina Chen', 'm.chen@example.org', 'Handling editor', 'CF, JMS, ND, DSL'],
  ['Rina Patel', 'r.patel@example.org', 'Production editor', 'JMS, CF'],
  ['Tom Hale', 't.hale@example.org', 'Content administrator', 'All journals'],
  ['Grace Liu', 'g.liu@example.org', 'Platform administrator', 'Platform'],
].map(([name, email, role, scope]) => ({ name, email, role, scope, active: true }));
function adminPeople() {
  return `${workTitle(lang('人员与角色', 'People & roles'), btn('addAccount', icon('UserRoundPlus', 17) + lang('邀请账号', 'Invite account')), lang('按期刊分配角色。平台管理员默认不能阅读私有稿件和保密评审意见。', 'Roles are assigned per journal. Platform administrators cannot read private manuscripts or confidential reviews by default.'))}<div class="panel table-wrap"><table class="admin-table"><thead><tr><th>${lang('姓名', 'Name')}</th><th>${lang('邮箱', 'Email')}</th><th>${lang('角色', 'Role')}</th><th>${lang('期刊范围', 'Journals')}</th><th>${lang('状态', 'Status')}</th><th></th></tr></thead><tbody>${accounts.map((a, k) => `<tr><td>${esc(a.name)}</td><td>${esc(a.email)}</td><td>${esc((a.roles || [a.role]).map((v) => lang(roleNames[v], v)).join(' / '))}</td><td>${esc(a.scope)}</td><td><span class="badge ${a.active ? 'green' : ''}">${a.active ? lang('启用', 'Active') : lang('已停用', 'Deactivated')}</span></td><td>${btn('permissions:' + k, lang('权限', 'Roles'), 'link')} &nbsp; ${btn('toggleAccount:' + k, a.active ? lang('停用', 'Deactivate') : lang('启用', 'Activate'), 'link')}</td></tr>`).join('')}</tbody></table></div>`;
}
function adminLogs() {
  const rows = (kind) =>
    logs
      .map((l, k) => ({ ...l, k }))
      .filter((l) => l.kind === kind)
      .map(
        (l) =>
          `<tr><td>${esc(l.time)}</td><td>${esc(l.what)}</td><td>${esc(l.who)}</td><td><span class="badge ${l.status === 'Failed' ? 'red' : 'green'}">${esc(lang({ Failed: '失败', Sent: '成功', Done: '完成', Resent: '已重发' }[l.status] || l.status, l.status))}</span></td><td>${l.status === 'Failed' && kind === 'email' ? btn('resend:' + l.k, lang('重发', 'Resend'), 'link') : ''}</td></tr>`,
      )
      .join('') || `<tr><td colspan="5" class="muted">${lang('暂无记录', 'No records')}</td></tr>`;
  const table = (t, kind) =>
    `<h2 class="admin-sub">${t}</h2><div class="panel table-wrap"><table class="admin-table"><thead><tr><th>${lang('时间（UTC+8）', 'Time (UTC+8)')}</th><th>${lang('内容', 'Item')}</th><th>${lang('对象', 'Recipient / by')}</th><th>${lang('结果', 'Result')}</th><th></th></tr></thead><tbody>${rows(kind)}</tbody></table></div>`;
  return `${workTitle(lang('邮件与日志', 'Emails & logs'), btn('testConn:mail', lang('测试邮箱连接', 'Test email'), 'btn outline') + btn('testConn:oss', lang('测试存储连接', 'Test storage'), 'btn outline'), lang('邮件发送失败不会撤销投稿、评审或决定；可在此人工重发。本演示不发送真实邮件。', 'A failed email never reverses a submission, review or decision, and can be resent here. No real emails are sent in this demo.'))}${table(lang('邮件发送记录', 'Email log'), 'email')}${table(lang('官网同步记录', 'Website sync log'), 'sync')}${table(lang('操作日志', 'Activity log'), 'action')}`;
}
const palette = [
  ['green', '墨绿', '主要按钮、选中项、链接'],
  ['forest', '深松绿', '工作台导航、品牌标题'],
  ['mint', '浅薄荷', '选中底色、提示'],
  ['blue', '深海蓝', '保留 Logo 蓝'],
  ['teal', '青绿色', '保留 Logo 青绿'],
  ['ink', '墨色', '标题'],
  ['text', '正文', '长文及列表'],
  ['muted', '次要文字', '辅助说明、时间'],
  ['line', '分隔线', '表格、面板分区'],
  ['canvas', '工作台底色', '操作区背景'],
  ['paper', '纸白', '页面、控件、卡片'],
  ['hover', '深墨绿', '主要操作悬停'],
  ['ok', '通过', '已提交、已发布'],
  ['info', '处理中', '初审、处理中'],
  ['warn', '待处理', '待返修、待确认'],
  ['error', '错误', '异常、拒绝'],
];
const cssValue = (n) =>
  getComputedStyle(document.documentElement)
    .getPropertyValue('--' + n)
    .trim();
// 中文演示导航独立于产品菜单，官网与投审稿业务界面保持英文。
function demoNav(key) {
  const target = compare ? location.pathname.split('/').pop() + '#/design' : '#/design';
  return `<nav class="demo-nav no-print" lang="zh-CN" aria-label="演示导航"><div class="wrap between">
    <span>MSP <span class="demo-divider">/</span> 界面演示</span>
    <div class="flex"><a href="${esc(target)}" ${key === 'design' ? 'aria-current="page"' : ''}>${icon('Palette', 16)}设计规范</a><a href="${esc(target.replace('#/design', '#/mobile'))}" ${key === 'mobile' ? 'aria-current="page"' : ''}>${icon('Smartphone', 16)}移动端</a>
    ${btn('guide', icon('BookOpen', 16) + '使用说明', '', 'id="read-guide" aria-haspopup="dialog"')}</div>
  </div></nav>`;
}
function designPage() {
  const typeRows = [
    ['首页主标题', 'Explore journals', '60–80 / 0.99 · 480', 'display'],
    ['内页标题', 'Journal directory', '48 / 1.2 · 500', 'h1'],
    ['栏目标题', 'Featured journals', '32 / 1.2 · 500', 'h2'],
    ['文章标题', 'Cellular Frontiers', '22 / 1.2 · 540', 'h3'],
    ['论文摘要', 'Abstract and keywords', '18 / 1.75 · 400', 'lead'],
    ['正文', 'Journal information', '16 / 1.55 · 400', 'body'],
    ['界面与表格', 'Manuscript queue', '14 / 1.45 · 520', 'ui'],
    ['元数据', 'Research article · 10 Dec 2026', '12 / 1.5 · 500', 'caption'],
  ];
  return `<div class="design"><header class="wrap between">${link('', mark, 'brand')}<div class="row">${link('', '期刊官网 ' + jump)}${link('desk/editor', '投审稿工作台 ' + jump)}${link('admin', '期刊管理 ' + jump)}${link('mobile', '移动端展示 ' + jump)}</div></header>
 <div class="spec-hero"><div class="wrap"><span class="eyebrow">MERIDIAN SCIENTIFIC PRESS &nbsp; / &nbsp; UI 01</span><h1>双系统设计规范</h1><p>官网突出期刊封面和论文标题。投审稿工作台优先显示稿件状态、截止日期和下一步操作。</p></div></div>
 <main class="wrap"><h2>01　品牌与功能色</h2><p>原标志保持蓝、青双色。墨绿用于界面操作，状态始终配文字，不单靠颜色区分。点击色块复制 HEX。</p><div class="swatches">${palette.map(([k, t, d]) => btn('color:' + k, `<span style="background:var(--${k})"></span><b>${t}　${cssValue(k)}</b><small>--${k} · ${d}</small>`, 'swatch')).join('')}</div>
 <h2>02　字体与层级</h2><p>官网标题用 Newsreader；正文、表单和工作台用 Inter。中文管理端用苹方或微软雅黑。西文字体已本地打包。</p><div class="type-list">${typeRows.map(([label, t, size, token], i) => `<div><small>${label}</small><span style="font-family:var(--${i < 4 ? 'serif' : 'sans'});font-size:var(--${token});font-weight:${size.split(' · ')[1]}">${t}</span><small>${size}　px / 行高 · 字重</small></div>`).join('')}</div>
 <h2>03　圆角、间距与组件</h2><div class="radii">${[
   ['sm', '标签'],
   ['control', '输入框、按钮'],
   ['panel', '面板'],
   ['dialog', '弹窗'],
 ]
   .map(([k, t]) => `<div style="border-radius:var(--r-${k})">${t} · ${cssValue('r-' + k)}</div>`)
   .join(
     '',
   )}</div><p>间距以 4 px 为基准，常用 8、12、16、24、32、40、48 px。工作台页标题 30 px，列表标题 14 px，状态和时间 12 px。</p><div class="row sample">${link('journals', 'Browse journals ' + arrow, 'btn')}${link('desk/editor', 'Open workspace', 'btn outline')}${status('In review')}${status('Revision required')}${status('Initial check')}</div>
 <h2>04　首页布局对比</h2><p>推荐 A：搜索和期刊封面同屏，最新文章也有固定位置。B 更突出封面，C 更适合高频检索。</p><div class="row sample">${['A · 推荐首页', 'B · 封面画廊', 'C · 科研图书馆'].map((s, i) => `<a class="btn ${i ? 'outline' : ''}" href="?variant=${'ABC'[i]}#/">${s} ${jump}</a>`).join('')}</div></main></div>`;
}
function switcher() {
  return `<div class="trybar">${btn('left', icon('ChevronLeft'), 'iconbtn', 'aria-label="上一方案"')}<span>${{ A: 'A · 编辑精选', B: 'B · 封面画廊', C: 'C · 科研图书馆' }[variant]}</span>${btn('right', icon('ChevronRight'), 'iconbtn', 'aria-label="下一方案"')}<a class="iconbtn" href="${location.pathname.split('/').pop() || 'index.html'}#/design" aria-label="退出对比">${icon('X', 16)}</a></div>`;
}
