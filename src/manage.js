// 管理后台扩展：期刊编辑页（草稿 → 预览 → 发布）、网站内容（Logo、横幅、菜单、推荐论文、服务与合作页）、
// 英文邮件模板、邮箱与存储参数、数据备份。全部为当前标签页内的演示状态；不保存、不发送任何密钥。

const imgUrl = (file) => (file?.size && file.type.startsWith('image/') ? URL.createObjectURL(file) : '');
const moveIn = (list, i, dir) => {
  const to = i + dir;
  if (to < 0 || to >= list.length) return false;
  [list[i], list[to]] = [list[to], list[i]];
  return true;
};

// ———————————————————— 期刊编辑页 #/admin/journal/<id> ————————————————————
// 官网专用字段；简介、图片、推荐论文和编委由两个系统共同维护，见 journalpage.js。
const siteFields = ['name', 'code', 'slug', 'subject', 'issn', 'live', 'open', 'featured', 'tabs', 'tabNames'];
const jDrafts = {};
const jBase = {}; // 官网草稿依据的版本
const cloneJ = (j) => ({ ...JSON.parse(JSON.stringify(Object.fromEntries(siteFields.map((k) => [k, j[k] ?? null])))), ...copyOf(pageSnap(j)) });
const siteFlat = (d) => JSON.stringify(siteFields.map((k) => (d[k] && (typeof d[k] !== 'object' || Object.keys(d[k]).length) ? d[k] : '')));
const jDirty = (id) => !!jDrafts[id] && (siteFlat(jDrafts[id]) !== siteFlat(journals[id]) || !same(pageSnap(jDrafts[id]), snapAt(id, jBase[id])));
function jDraftOf(id) {
  const v = pageOf(id).v;
  if (jDrafts[id] && jBase[id] !== v && !jDirty(id)) delete jDrafts[id];
  if (!jDrafts[id]) {
    jDrafts[id] = cloneJ(journals[id]);
    jBase[id] = v;
  }
  return jDrafts[id];
}
const memberRoles = ['Editor-in-chief', 'Associate editor', 'Editorial board member', 'Guest editor'];
const slugOk = (s) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) && s.length >= 2 && s.length <= 40;
function slugTaken(s, id) {
  return journals.some((j) => j.id !== id && (j.slug === s || (j.oldSlugs || []).includes(s)));
}
function newJournal() {
  const id = journals.length;
  journals.push({
    id,
    name: 'Untitled journal',
    original: 'Untitled journal',
    code: 'NEW' + id,
    slug: 'new-journal-' + id,
    oldSlugs: [],
    subject: '',
    ico: 'BookOpen',
    cover: '',
    desc: '',
    email: '',
    open: false,
    live: false,
    featured: false,
    volume: 1,
    tabs: defaultTabs(),
    members: [],
  });
  record('action', 'Journal created as draft · not on the website', 'Grace Liu');
  go('admin/journal/' + id);
}
// 从表单读取到草稿（不改动官网）。
function readJForm(id) {
  const sub = route[0] === 'desk',
    d = sub ? eDraftOf(id) : jDraftOf(id),
    f = $('[data-form="jEdit"]');
  if (!f) return d;
  const fd = new FormData(f),
    v = (k) => String(fd.get(k) ?? '').trim();
  readPageFields(d, fd);
  if (sub) return d;
  for (const k of ['name', 'code', 'subject', 'issn']) d[k] = v(k);
  d.slug = v('slug').toLowerCase();
  for (const k of ['live', 'open', 'featured']) d[k] = fd.has(k);
  d.tabs = d.tabs.map((t) => ({ key: t.key, on: t.key === 'overview' || fd.has('tabon-' + t.key) }));
  d.tabNames = Object.fromEntries(jTabKeys.map((k) => [k, v('tabname-' + k)]).filter(([, n]) => n));
  return d;
}
function jProblems(id, d) {
  const out = [];
  if (!d.name) out.push(lang('请填写刊名', 'Enter the journal name'));
  if (!d.code) out.push(lang('请填写简称', 'Enter the abbreviation'));
  if (!slugOk(d.slug)) out.push(lang('公开短路径只能用小写字母、数字和连字符（2–40 位）', 'URL path: 2–40 lowercase letters, numbers or hyphens'));
  else if (slugTaken(d.slug, id)) out.push(lang('公开短路径已被其他期刊使用或保留', 'This URL path is used or reserved by another journal'));
  out.push(...pageProblems(d));
  return out;
}
function journalEditor(id) {
  const j = journals[id];
  if (!j) return empty(lang('未找到期刊', 'Journal not found'), '', link('admin', lang('返回期刊列表', 'Back to journals'), 'btn'));
  const L = lang,
    d = jDraftOf(id),
    dirty = jDirty(id),
    waiting = waitingFor(id),
    check = (name, t, on = d[name]) => `<label class="check"><input type="checkbox" name="${name}" ${on ? 'checked' : ''}>${t}</label>`;
  const tabRows = d.tabs
    .map(
      (t, i) =>
        `<div class="between tab-row"><label class="check"><input type="checkbox" name="tabon-${t.key}" ${t.on || t.key === 'overview' ? 'checked' : ''} ${t.key === 'overview' ? 'disabled' : ''}>${esc(jTabNames[t.key])}</label><input name="tabname-${t.key}" value="${esc(d.tabNames?.[t.key] || '')}" placeholder="${esc(jTabNames[t.key])}" aria-label="${L('显示名称', 'Display name')}"><span class="flex">${btn('jTabMv:' + id + ':' + i + ':-1', icon('ArrowUp', 15), 'iconbtn', i ? 'aria-label="Up"' : 'disabled aria-label="Up"')}${btn('jTabMv:' + id + ':' + i + ':1', icon('ArrowDown', 15), 'iconbtn', i < d.tabs.length - 1 ? 'aria-label="Down"' : 'disabled aria-label="Down"')}</span></div>`,
    )
    .join('');
  return `${workTitle(
    esc(j.name),
    link('admin', L('返回期刊列表', 'All journals'), 'btn outline') + (j.live ? link(jHref(j), L('查看官网 ', 'View on website ') + jump, 'btn outline') : ''),
    L('修改先保存为草稿，预览确认后发布，官网才会更新。修改公开短路径后，旧地址自动跳转到新地址。', 'Changes are kept as a draft until you preview and publish. Changing the URL path keeps a redirect from the old address.'),
  )}<div class="row">${dirty ? `<span class="badge amber">${L('有未发布的修改', 'Unpublished changes')}</span>` : `<span class="badge green">${L('与官网一致', 'Matches the website')}</span>`}${j.oldSlugs?.length ? `<span class="badge">${L('旧地址跳转：', 'Redirects: ')}${j.oldSlugs.map(esc).join(', ')}</span>` : ''}${versionLine(id)}</div>${behindNote(id, jBase[id])}${waiting.length ? `<div class="paper-list panel-list waiting-list">${waiting.map(proposalRow).join('')}</div>` : ''}
 <form class="stack journal-edit" data-form="jEdit" data-id="${id}">
 <section class="panel stack"><h2>1 · ${L('基本信息', 'Basic information')}</h2>${input(L('英文刊名', 'Journal name'), 'name', d.name, '', 'required')}<div class="two">${input(L('简称', 'Abbreviation'), 'code', d.code, 'JMS', 'required')}${input(L('公开短路径', 'URL path'), 'slug', d.slug, 'jms', 'required')}</div><p class="muted small">${L('官网地址：', 'Address: ')}#/journal/<b id="slug-echo">${esc(d.slug)}</b></p><div class="two">${input(L('学科', 'Subject'), 'subject', d.subject)}${input('ISSN', 'issn', d.issn)}</div><div class="row">${check('live', L('在官网展示', 'Show on website'))}${check('open', L('接受新投稿', 'Accept submissions'))}${check('featured', L('首页推荐', 'Feature on home page'))}</div></section>
 ${pageSection(id, d, 'text', 2)}
 ${pageSection(id, d, 'images', 3)}
 <section class="panel stack"><h2>4 · ${L('期刊主页栏目', 'Journal page menu')}</h2><p class="muted small">${L('可隐藏、改名和调整顺序。「Overview」始终显示。名称留空则使用默认英文名称。', 'Hide, rename or reorder. Overview is always shown. Leave a name empty to use the default.')}</p><div class="tab-list">${tabRows}</div></section>
 ${pageSection(id, d, 'picks', 5)}
 ${pageSection(id, d, 'members', 6)}
 <div class="actions end sticky-actions">${dirty ? btn('jDiscard:' + id, L('放弃修改', 'Discard changes'), 'textbtn') : ''}${btn('jSave:' + id, L('保存草稿', 'Save draft'), 'btn outline')}${btn('jPreview:' + id, icon('Eye', 16) + L('预览', 'Preview'), 'btn outline')}${btn('jPublish:' + id, L('发布到官网', 'Publish'))}</div>
 ${!j.archived && j.id >= 0 ? `<p class="between muted small"><span>${articles.some((a) => a.j === id) ? L('该期刊已有论文，只能封存，不能删除。', 'Journals with articles can be archived, not deleted.') : ''}</span>${btn('archiveJ:' + id, L('封存期刊', 'Archive journal'), 'textbtn danger-text')}</p>` : ''}</form>`;
}
function publishJournal(id) {
  if (previewSide === 'sub' || route[0] === 'desk') return editorPublish(id);
  const j = journals[id],
    d = $('[data-form="jEdit"]') ? readJForm(id) : jDraftOf(id),
    errs = jProblems(id, d);
  if (errs.length) return toast(errs[0]);
  tryPublish({
    id,
    side: 'site',
    by: 'Tom Hale',
    base: jBase[id],
    data: pageSnap(d),
    done: (merged) => {
      if (j.slug && d.slug !== j.slug) {
        j.oldSlugs = [...new Set([...(j.oldSlugs || []), j.slug])];
        record('action', 'Journal URL changed: ' + j.slug + ' → ' + d.slug + ' (old address redirects)', 'Tom Hale');
      }
      j.oldSlugs = (j.oldSlugs || []).filter((s) => s !== d.slug);
      if (siteFlat(d) !== siteFlat(j)) record('sync', 'Journal record updated: ' + d.name, 'Tom Hale');
      for (const k of siteFields) j[k] = copyOf(d[k]);
      if (j.live || j.open) j.archived = false;
      delete jDrafts[id];
      if (dialog.open) dialog.close();
      go('admin/journal/' + id);
      toast(lang('已发布，官网已更新', 'Published to the website') + (merged ? lang('（已合并投审稿系统的修改）', ' (merged with changes from the submission system)') : ''));
    },
  });
}
let previewSide = 'site';
// 预览：用草稿渲染官网单刊页，栏目链接停在预览地址内。
function journalPreview() {
  const id = +route[1],
    j = journals[id];
  if (!j) return unavailable();
  const sub = previewSide === 'sub',
    merged = { ...j, ...copyOf(sub ? eDraftOf(id) : jDraftOf(id)), live: true };
  return `<div class="preview-strip between"><b>${icon('Eye')} &nbsp;Preview · not published</b><span class="row">${link(sub ? 'desk/editor/journal' : 'admin/journal/' + id, 'Back to editing', 'btn sm outline')}${sub && pageLevel(me(), id) !== 'publish' ? '' : btn('jPublish:' + id, 'Publish', 'btn sm')}</span></div>${header()}${journalPage(merged, 'preview-journal/' + id)}${footer()}`;
}

// ———————————————————— 网站内容：品牌、菜单、首页推荐、服务与合作 ————————————————————
function applyBrand() {
  const root = document.documentElement;
  root.classList.toggle('custom-logo', !!brand.logo);
  if (brand.logo) root.style.setProperty('--logo-img', `url("${brand.logo}")`);
  else root.style.removeProperty('--logo-img');
}
const menuLabels = [
  ['journals', '期刊', 'Journals'],
  ['articles', '论文', 'Articles'],
  ['authors', '作者服务', 'For authors'],
  ['oa', '开放获取', 'Open Access'],
  ['services', '服务', 'Services'],
  ['collaborations', '合作', 'Collaborations'],
  ['about', '关于我们', 'About'],
];
const menuGroups = [
  ['services', '服务', 'Services'],
  ['collaborations', '合作', 'Collaborations'],
  ['about', '关于我们', 'About'],
];
function adminSiteContent() {
  const L = lang;
  const thumb = (kind, url) =>
    `<div class="img-field"><div class="img-thumb ${kind}">${url ? `<img src="${esc(url)}" alt="">` : `<span class="muted small">${L('默认', 'Default')}</span>`}</div><div class="stack"><label class="field">${kind === 'logo' ? L('更换 Logo（方形 PNG/SVG）', 'Replace logo (square PNG/SVG)') : L('更换首页横幅（宽图）', 'Replace home banner (wide image)')}<input type="file" id="brand-${kind}" accept="image/png,image/jpeg,image/webp,image/svg+xml"></label>${url ? btn('brandRm:' + kind, L('恢复默认', 'Use default'), 'link danger-text') : ''}</div></div>`;
  const picks = visible()
    .filter((a) => !a.retracted)
    .map((a) => `<label class="check"><input type="checkbox" name="pick" value="${a.id}" ${brand.picks.includes(a.id) ? 'checked' : ''}><span>${esc(a.title)} <small class="muted">· ${esc(journals[a.j].code)} · ${esc(a.date)}</small></span></label>`)
    .join('');
  const group = ([g, zh, en]) =>
    `<div class="panel stack"><h3>${L(zh, en)}</h3><div class="paper-list">${siteMenus[g]
      .map(
        (k, i) =>
          `<div class="between"><div class="grow"><b>${esc(sitePages[k].title)}</b><p class="muted small">${esc(sitePages[k].email || L('未设联系邮箱', 'No contact email'))}</p></div>${link('info/' + k, L('查看 ', 'View ') + jump)}${btn('spEdit:' + k, L('编辑', 'Edit'), 'btn outline sm')}<span class="flex">${btn('smMv:' + g + ':' + i + ':-1', icon('ArrowUp', 15), 'iconbtn', i ? 'aria-label="Up"' : 'disabled aria-label="Up"')}${btn('smMv:' + g + ':' + i + ':1', icon('ArrowDown', 15), 'iconbtn', i < siteMenus[g].length - 1 ? 'aria-label="Down"' : 'disabled aria-label="Down"')}</span></div>`,
      )
      .join('')}</div></div>`;
  return `${workTitle(L('网站内容', 'Website content'), link('', L('查看官网 ', 'View website ') + jump, 'btn outline'), L('Logo、首页横幅、导航菜单名称、首页推荐论文、服务与合作页面。保存后立即在当前演示的官网生效。', 'Logo, home banner, menu names, recommended articles and the services and collaboration pages. Changes apply to the website in this demo when saved.'))}
 <h2 class="admin-sub">${L('品牌图片', 'Brand images')}</h2><div class="panel two">${thumb('logo', brand.logo)}${thumb('banner', brand.banner)}</div>
 <h2 class="admin-sub">${L('导航菜单名称', 'Menu names')}</h2><form class="panel stack" data-form="siteMenu"><div class="two">${menuLabels.map(([k, zh, en]) => input(L(zh + '（默认 ' + en + '）', en), 'menu-' + k, brand.menu[k], en, 'required')).join('')}</div><p class="muted small">${L('官网为英文界面，请填写英文名称。下拉菜单中的页面顺序在下方「服务与合作」中调整。', 'The website is in English. Reorder dropdown pages below.')}</p><div class="actions end">${btn('menuReset', L('恢复默认', 'Reset'), 'btn outline')}<button class="btn">${L('保存菜单', 'Save menu')}</button></div></form>
 <h2 class="admin-sub">${L('首页推荐论文（最多 6 篇）', 'Home page recommended articles (up to six)')}</h2><form class="panel stack" data-form="homePicks"><div class="pick-list plain tall">${picks}</div><p class="muted small">${L('首页模块「推荐论文」需在下方开启。单刊推荐论文在期刊编辑页设置。', 'Turn on the Recommended articles module below. Each journal sets its own picks on its journal page.')}</p><div class="actions end"><button class="btn">${L('保存推荐', 'Save picks')}</button></div></form>
 <h2 class="admin-sub">${L('服务与合作页面（标题、介绍、联系邮箱、顺序）', 'Services & collaboration pages')}</h2><div class="three-col">${menuGroups.map(group).join('')}</div>
 <h2 class="admin-sub">Strategic Collaborators · ${L('合作优势与服务内容', 'values and services')}</h2><div class="panel stack"><div class="between"><span class="muted">${L('合作优势 5 项、服务版块 6 个；可编辑文字、链接、显示与顺序。', 'Five values and six service blocks: text, links, visibility and order.')}</span>${btn('stratEdit', L('编辑', 'Edit'), 'btn outline sm')}</div><div class="paper-list">${strategic.services.map((s, i) => `<div class="between"><span class="grow">${esc(s.title)} <small class="muted">→ ${esc(s.link)}</small></span><span class="badge ${s.on ? 'green' : ''}">${s.on ? L('显示', 'Shown') : L('隐藏', 'Hidden')}</span><span class="flex">${btn('svMv:' + i + ':-1', icon('ArrowUp', 15), 'iconbtn', i ? 'aria-label="Up"' : 'disabled aria-label="Up"')}${btn('svMv:' + i + ':1', icon('ArrowDown', 15), 'iconbtn', i < strategic.services.length - 1 ? 'aria-label="Down"' : 'disabled aria-label="Down"')}</span></div>`).join('')}</div></div>
 ${adminPages().replace(/^[\s\S]*?(<h2 class="admin-sub">)/, '$1')}`;
}
function sitePageForm(k) {
  const p = sitePages[k],
    L = lang;
  modal(
    L('编辑页面：', 'Edit page: ') + esc(p.title),
    `<form class="stack" data-form="sitePage" data-k="${k}">${input(L('菜单与页面标题', 'Title'), 'title', p.title, '', 'required')}${input(L('副标题', 'Heading'), 'heading', p.heading, '', 'required')}${area(L('介绍', 'Introduction'), 'intro', p.intro, '', 'required')}${input(L('联系邮箱（选填，页面显示「Email us」）', 'Contact email (optional)'), 'email', p.email, 'services@example.org', 'type="email"')}<p class="muted small">${L('只提供邮件联系，不做在线委托、下单或站内留言。页面文字为英文。', 'Contact is by email only. No online orders or on-site messages.')}</p><div class="actions end">${btn('close', L('取消', 'Cancel'), 'btn outline')}<button class="btn">${L('保存', 'Save')}</button></div></form>`,
  );
}
function strategicForm() {
  const L = lang;
  modal(
    'Strategic Collaborators',
    `<form class="stack" data-form="strategic"><h3>${L('合作优势', 'Why choose us')}</h3>${strategic.values.map((v, i) => `<div class="two">${input(L('标题 ', 'Title ') + (i + 1), 'vt' + i, v.title, '', 'required')}${input(L('说明', 'Text'), 'vx' + i, v.text)}</div>`).join('')}<h3>${L('服务内容', 'Service content')}</h3>${strategic.services
      .map(
        (s, i) =>
          `<div class="panel stack"><div class="two">${input(L('标题', 'Title'), 'st' + i, s.title, '', 'required')}${input(L('链接（站内路径如 info/layout，或 https 外链）', 'Link (info/layout or https://…)'), 'sl' + i, s.link)}</div>${input(L('说明', 'Text'), 'sx' + i, s.text)}${checkField(L('在页面显示', 'Show on the page'), 'so' + i, false, s.on)}</div>`,
      )
      .join('')}<div class="actions end">${btn('close', L('取消', 'Cancel'), 'btn outline')}<button class="btn">${L('保存', 'Save')}</button></div></form>`,
    true,
  );
}

// ———————————————————— 邮件模板（英文）、邮箱与存储参数 ————————————————————
const mailDefaults = {
  EMAIL_SUBMISSION_CONFIRM: ['Submission received', '[{{manuscript_id}}] Submission received: {{title}}', 'Dear {{recipient}},\n\nThank you for submitting "{{title}}" to {{journal}}. Your manuscript number is {{manuscript_id}}.\n\nYou can follow its progress in the Submission Center:\n{{link}}\n\nKind regards,\n{{journal}} Editorial Office'],
  EMAIL_REVIEW_INVITE: ['Review invitation', 'Invitation to review for {{journal}}: {{manuscript_id}}', 'Dear {{recipient}},\n\nWe would like to invite you to review "{{title}}" ({{manuscript_id}}), submitted to {{journal}}. The journal uses single-anonymous peer review.\n\nAbstract and details: {{link}}\n\nPlease choose one of the links below by {{reply_by}}. You do not need to sign in.\n\nAgreed: {{agree_link}}\nDeclined: {{decline_link}}\nUnavailable: {{unavailable_link}}\n\nYou will be asked to confirm your response on the next page.\n\nKind regards,\n{{editor}}\n{{journal}}'],
  EMAIL_REVIEW_THANKS: ['Thank you and review link', 'Thank you for agreeing to review {{manuscript_id}}', 'Dear {{recipient}},\n\nThank you for agreeing to review "{{title}}" ({{manuscript_id}}) for {{journal}}. Your review is due on {{due}}.\n\nOpen the manuscript and the review form with this link. No sign-in is needed:\n{{link}}\n\nThe link is for this manuscript only and works until {{expires}}. Please do not forward this email.\n\nKind regards,\n{{editor}}\n{{journal}}'],
  EMAIL_REVIEW_REMINDER: ['Review reminder', 'Reminder: your review of {{manuscript_id}} is due {{due}}', 'Dear {{recipient}},\n\nThis is a reminder that your review of "{{title}}" ({{manuscript_id}}) is due on {{due}}.\n\n{{link}}\n\nIf you need more time, you can request an extension from the review page.\n\nKind regards,\n{{journal}} Editorial Office'],
  EMAIL_REVIEW_REOPENED: ['Review reopened for correction', 'Your review of {{manuscript_id}} has been reopened', 'Dear {{recipient}},\n\nThe managing editor has reopened your report on "{{title}}" ({{manuscript_id}}) so that you can correct it.\n\nReason: {{reason}}\n\nPlease resubmit by {{due}}:\n{{link}}\n\nYour original report is kept in the record.\n\nKind regards,\n{{editor}}\n{{journal}}'],
  EMAIL_DECISION: ['Editorial decision', 'Decision on {{manuscript_id}}: {{decision}}', 'Dear {{recipient}},\n\nA decision has been made on your manuscript "{{title}}" ({{manuscript_id}}): {{decision}}.\n\nThe decision letter and reviewer comments are available in the Submission Center:\n{{link}}\n\nKind regards,\n{{editor}}\n{{journal}}'],
  EMAIL_RETURN_FOR_FILES: ['Files requested', 'Files needed for {{manuscript_id}}', 'Dear {{recipient}},\n\nBefore we can continue with "{{title}}" ({{manuscript_id}}), please provide the following:\n\n{{request}}\n\nUpload the files by {{due}}:\n{{link}}\n\nKind regards,\n{{journal}} Editorial Office'],
  EMAIL_ONLINE_PUBLISHED: ['Article published', 'Your article is now online: {{title}}', 'Dear {{recipient}},\n\nWe are pleased to tell you that "{{title}}" is now published in {{journal}}.\n\nArticle page: {{link}}\nDOI: {{doi}}\n\nKind regards,\n{{journal}} Editorial Office'],
  EMAIL_COAUTHOR_NOTICE: ['Notice to co-authors', 'Update on {{manuscript_id}}: {{action}}', 'Dear {{recipient}},\n\nYou are listed as an author of "{{title}}" ({{manuscript_id}}), submitted to {{journal}}.\n\nUpdate: {{action}}. This was done by the corresponding author, {{corresponding_author}}.\n\nSign in with this email address to see the progress of the manuscript:\n{{link}}\n\nIf you have questions or do not agree, reply to this email.\n\nKind regards,\n{{journal}} Editorial Office'],
  EMAIL_AUTHOR_CONFIRM: ['Author confirmation', 'Please confirm your submission {{manuscript_id}}', 'Dear {{recipient}},\n\nThe editorial office of {{journal}} has submitted "{{title}}" ({{manuscript_id}}) for you.\n\nPlease check the details and confirm the declarations. Peer review starts after you confirm:\n{{link}}\n\nIf you did not ask us to submit this manuscript, reply to this email.\n\nKind regards,\n{{editor}}\n{{journal}}'],
  EMAIL_AUTHOR_ENQUIRY: ['Author enquiry to the office', '[{{manuscript_id}}] {{title}}', '{{message}}\n\n—\nManuscript ID: {{manuscript_id}}\nTitle: {{title}}\nJournal: {{journal}}\nAuthor: {{recipient}}\nEmail: {{author_email}}'],
  EMAIL_ACCOUNT_INVITE: ['Account invitation', 'Your account for the Meridian Submission Center', 'Dear {{recipient}},\n\nAn account has been created for you in the Meridian Submission Center.\n\nSet your password here:\n{{link}}\n\nThe link works for 24 hours. This account is separate from any account on the journal website.\n\nKind regards,\nMeridian Submission Center'],
  SITE_ACCOUNT_INVITE: ['Account invitation', 'Your account for the Meridian website administration', 'Dear {{recipient}},\n\nAn administrator account has been created for you on the Meridian journal website.\n\nSet your password here:\n{{site_link}}\n\nThe link works for 24 hours. This account cannot sign in to the Submission Center.\n\nKind regards,\nMeridian Scientific Press'],
  SITE_PAGE_RESULT: ['Journal page review result', 'Your changes to the {{journal}} page: {{result}}', 'Dear {{recipient}},\n\nYour changes to the page of {{journal}} have been reviewed.\n\nResult: {{result}}\nComment: {{comment}}\n\nJournal page: {{site_link}}\n\nKind regards,\nMeridian Scientific Press'],
  SYNC_FAILURE_ALERT: ['Website sync failure', 'Website sync failed for {{manuscript_id}}', 'The article {{manuscript_id}} could not be published to the website.\n\nReason: {{reason}}\n\nThe acceptance decision is not affected. Retry from the production queue:\n{{link}}'],
};
const mailTemplates = Object.fromEntries(Object.entries(mailDefaults).map(([k, [name, subject, body]]) => [k, { name, subject, body, edited: '' }]));
const sampleVars = {
  recipient: 'Dr. Sophie Lee',
  manuscript_id: 'JMS-2026-014',
  title: 'Thermal management in porous ceramic structures',
  journal: 'Journal of Materials Systems',
  reply_by: '24 Dec 2026',
  due: '6 Jan 2027',
  link: 'https://submit.meridian.example.org/…',
  site_link: 'https://www.meridian.example.org/…',
  result: 'approved and published',
  comment: 'Thank you for the update.',
  agree_link: 'https://submit.meridian.example.org/…/agree',
  decline_link: 'https://submit.meridian.example.org/…/decline',
  unavailable_link: 'https://submit.meridian.example.org/…/unavailable',
  expires: '20 Jan 2027',
  action: 'withdrawal requested',
  corresponding_author: 'Mina Chen',
  editor: 'Mina Chen',
  reason: 'The report refers to the wrong figure.',
  decision: 'Minor revision',
  request: 'A revised Figure 3 at 300 dpi.',
  doi: '10.5555/msp.jms.2026.0014',
  message: 'Could you tell me when the review is expected to finish?',
  author_email: 'author@example.org',
};
const mailVars = (t) => [...new Set((t.subject + t.body).match(/{{\w+}}/g) || [])];
const fillMail = (s, vars) => s.replace(/{{(\w+)}}/g, (m, k) => vars[k] ?? sampleVars[k] ?? m);
function mailBody(body, vars, links) {
  const all = { ...vars, ...Object.fromEntries(Object.entries(links).map(([k, path]) => [k, '\u0001' + k + '\u0002'])) };
  return esc(fillMail(body, all)).replace(/\u0001(\w+)\u0002/g, (_, k) => link(links[k], 'https://' + hosts.sub + '/' + links[k]));
}
// 邮件预览：编辑端「查看邀请邮件」、后台模板预览共用。
// links：{ 变量名: 站内地址 }，正文中的链接可直接点击，用于演示从邮件进入。
function mailPreview(key, vars = {}, extra = '', draftTpl = null, links = {}) {
  const t = draftTpl || mailTemplates[key];
  if (!t) return;
  modal(
    lang('邮件预览', 'Email preview'),
    `<div class="stack"><div class="mail-meta"><span>From</span><b>${esc(mailbox().fromName)} &lt;${esc(mailbox().from)}&gt;</b>${vars.to ? `<span>To</span><b>${esc(vars.to)}</b>` : ''}<span>Subject</span><b>${esc(fillMail(t.subject, vars))}</b></div><pre class="mail-body">${mailBody(t.body, vars, links)}</pre><p class="muted small">${esc(key)} · ${isAdmin() ? lang('示例变量；演示不发送邮件', 'Sample values · no email is sent') : 'Demo only · no email is sent'}</p>${extra ? `<div class="actions">${extra}</div>` : ''}</div>`,
  );
}
function mailForm(key) {
  const saved = mailTemplates[key],
    t = { ...saved, ...(saved.pending || {}) },
    L = lang;
  modal(
    L('编辑邮件模板 · ', 'Edit template · ') + esc(t.name),
    `<form class="stack" data-form="mailTpl" data-key="${key}"><p class="muted small">${L('邮件统一使用英文。可用变量：', 'Emails are in English. Variables: ')}${mailVars(mailDefaults[key] ? { subject: mailDefaults[key][1], body: mailDefaults[key][2] } : t).map((v) => `<code>${v}</code>`).join(' ')}</p>${input(L('主题', 'Subject'), 'subject', t.subject, '', 'required')}<label class="field">${L('正文', 'Body')}<textarea name="body" class="code-area" required>${esc(t.body)}</textarea></label><div class="actions end">${btn('mailReset:' + key, L('恢复默认', 'Reset to default'), 'textbtn')}${btn('mailTry:' + key, icon('Eye', 16) + L('预览', 'Preview'), 'btn outline')}<button class="btn">${L('保存模板', 'Save template')}</button></div></form>`,
    true,
  );
}
// 邮箱与存储：示例参数；密钥字段不保存、不回显。
const mailbox1 = { host: 'smtp.example.org', port: 465, secure: 'SSL/TLS', saved: '' };
const mailboxes = {
  site: { ...mailbox1, user: 'website@example.org', from: 'website@example.org', fromName: 'Meridian Scientific Press', replyTo: 'webmaster@example.org' },
  sub: { ...mailbox1, user: 'submissions@example.org', from: 'submissions@example.org', fromName: 'Meridian Submission Center', replyTo: 'office@example.org' },
};
const mailbox = () => mailboxes[sysKey()];
const storage1 = { provider: 'Alibaba Cloud OSS', region: 'cn-hongkong', endpoint: 'oss-cn-hongkong.aliyuncs.com', keyId: '', expiry: 15, saved: '' };
const storages = { site: { ...storage1, bucket: 'msp-website-example' }, sub: { ...storage1, bucket: 'msp-submission-example' } };
const storage = () => storages[sysKey()];
const siteMails = ['SITE_ACCOUNT_INVITE', 'SITE_PAGE_RESULT'];
function mailStoragePage() {
  const L = lang,
    mb = mailbox(),
    st = storage(),
    secret = (label, name, hint) => input(label, name, '', hint, 'type="password" autocomplete="off"');
  return `${workTitle(L('邮件与存储', 'Email & storage'), '', (inSub() ? L('投审稿系统自己的发信邮箱和存储。', 'Mail and storage of the submission system. ') : L('官网自己的发信邮箱和存储。', 'Mail and storage of the website. ')) + L('本页只用示例参数演示配置项。请勿填写真实密钥：密码与 AccessKey 不会保存，也不会显示。', 'Example parameters only. Do not enter real secrets: passwords and access keys are never stored or shown.'))}
 <h2 class="admin-sub">${L('邮件模板（英文）', 'Email templates (English)')}</h2><div class="panel table-wrap"><table class="admin-table"><thead><tr><th>${L('模板', 'Template')}</th><th>${L('主题', 'Subject')}</th><th>${L('修改', 'Edited')}</th><th></th></tr></thead><tbody>${Object.entries(mailTemplates)
   .filter(([k]) => siteMails.includes(k) !== inSub())
   .map(([k, t]) => `<tr><td><b>${esc(t.name)}</b><br><small class="muted">${k}</small></td><td>${esc(t.subject)}</td><td>${t.edited ? esc(t.edited) : `<span class="muted">${L('默认', 'Default')}</span>`}</td><td class="nowrap">${btn('mailTry:' + k, L('预览', 'Preview'), 'link')} ${btn('mailEdit:' + k, L('编辑', 'Edit'), 'btn outline sm')}</td></tr>`)
   .join('')}</tbody></table></div>
 <div class="two-col"><form class="panel stack" data-form="mailbox"><h2>${L('发信邮箱（SMTP）', 'Outgoing mail (SMTP)')}</h2><div class="two">${input(L('服务器', 'Host'), 'host', mb.host, '', 'required')}${input(L('端口', 'Port'), 'port', mb.port, '', 'type="number" min="1" max="65535" required')}</div>${selectField(L('加密', 'Encryption'), 'secure', ['SSL/TLS', 'STARTTLS', 'None'], mb.secure)}${input(L('用户名', 'Username'), 'user', mb.user, '', 'required')}${secret(L('密码（不保存）', 'Password (not stored)'), 'pw', L('演示请留空', 'Leave empty in the demo'))}<div class="two">${input(L('发件人名称', 'From name'), 'fromName', mb.fromName, '', 'required')}${input(L('发件地址', 'From address'), 'from', mb.from, '', 'type="email" required')}</div>${input(L('默认回复地址', 'Default reply-to'), 'replyTo', mb.replyTo, '', 'type="email"')}<p class="muted small">${L('各刊编辑部收件邮箱在期刊编辑页维护：', 'Each journal’s office address is set on its journal page: ')}${journals.filter((j) => !j.archived).map((j) => `${esc(j.code)} ${esc(j.email || '—')}`).join(' · ')}</p><div class="actions end">${btn('cfgTest:mail', L('测试连接', 'Test connection'), 'btn outline')}<button class="btn">${L('保存', 'Save')}</button></div>${mb.saved ? `<p class="muted small">${L('最近保存 ', 'Saved ')}${esc(mb.saved)}</p>` : ''}</form>
 <form class="panel stack" data-form="storage"><h2>${L('文件存储', 'File storage')}</h2>${selectField(L('服务', 'Provider'), 'provider', ['Alibaba Cloud OSS', 'Local disk (development)'], st.provider)}<div class="two">${input(L('地域', 'Region'), 'region', st.region, 'cn-hongkong', 'required')}${input('Endpoint', 'endpoint', st.endpoint, '', 'required')}</div>${input(inSub() ? L('私有桶（稿件、评审文件、校样）', 'Private bucket (manuscripts, reviews, proofs)') : L('公开桶（已发表 PDF、封面、横幅）', 'Public bucket (published PDFs, covers, banners)'), 'bucket', st.bucket, '', 'required')}<div class="two">${input('AccessKey ID', 'keyId', st.keyId, L('演示请留空', 'Leave empty in the demo'), 'autocomplete="off"')}${secret(L('AccessKey Secret（不保存）', 'AccessKey Secret (not stored)'), 'keySecret', L('演示请留空', 'Leave empty in the demo'))}</div>${inSub() ? `${input(L('私有文件签名链接有效期（分钟）', 'Signed link lifetime for private files (minutes)'), 'expiry', st.expiry, '', 'type="number" min="1" max="1440" required')}<p class="muted small">${L('私有文件只通过有时效的签名链接访问；单个文件大小上限在「投稿与评审设置」按刊设置。', 'Private files open only through short-lived signed links. File size limits are set per journal in submission settings.')}</p>` : `<p class="muted small">${L('官网只保存公开文件。稿件和评审文件只存放在投审稿系统。', 'The website stores public files only. Manuscripts and review files stay in the submission system.')}</p>`}<div class="actions end">${btn('cfgTest:oss', L('测试连接', 'Test connection'), 'btn outline')}<button class="btn">${L('保存', 'Save')}</button></div>${st.saved ? `<p class="muted small">${L('最近保存 ', 'Saved ')}${esc(st.saved)}</p>` : ''}</form></div>`;
}

// ———————————————————— 数据备份（已确定：每周一次，保留最近两次成功备份） ————————————————————
const backupRuns = [
  { at: '20 Dec 2026 03:00', ok: true, size: '1.8 GB', kept: true },
  { at: '13 Dec 2026 03:00', ok: false, reason: 'Backup directory was not writable', kept: false },
  { at: '6 Dec 2026 03:00', ok: true, size: '1.7 GB', kept: true },
  { at: '29 Nov 2026 03:00', ok: true, size: '1.7 GB', kept: false, removed: true },
];
const siteBackupRuns = [
  { at: '20 Dec 2026 02:00', ok: true, size: '240 MB', kept: true },
  { at: '13 Dec 2026 02:00', ok: true, size: '236 MB', kept: true },
  { at: '6 Dec 2026 02:00', ok: true, size: '231 MB', kept: false, removed: true },
];
function backupPolicyPage() {
  const L = lang;
  return `${workTitle(L('数据备份', 'Backups'), '', (inSub() ? L('投审稿系统数据库。', 'Submission system database. ') : L('官网数据库。', 'Website database. ')) + L('备份方案已确定：每周自动备份一次，保留最近两次成功的备份。两个系统各自备份，互不影响。', 'Confirmed: weekly backups, the last two successful ones are kept. Each system is backed up separately.'))}
 <div class="panel stack"><h2>${L('备份规则', 'Backup policy')}</h2><dl class="facts"><dt>${L('频率', 'Schedule')}</dt><dd>${inSub() ? L('每周一次 · 周日 03:00（UTC+8）', 'Weekly · Sunday 03:00 (UTC+8)') : L('每周一次 · 周日 02:00（UTC+8）', 'Weekly · Sunday 02:00 (UTC+8)')}</dd><dt>${L('保留', 'Retention')}</dt><dd>${L('最近两次成功的备份；失败的备份不计入，旧备份在新备份成功后自动删除', 'The last two successful backups. Failed runs do not count; older backups are removed after a new one succeeds')}</dd><dt>${L('范围', 'Scope')}</dt><dd>${inSub() ? L('账号与角色、稿件与评审记录、决定、出版处理、设置与日志。不含上传文件（文件在对象存储中单独保存）', 'Accounts, manuscripts, reviews, decisions, production records, settings and logs. Uploaded files stay in object storage') : L('账号、期刊与页面内容、已发表文章的公开信息、版本记录与日志。不含 PDF 和图片（文件在对象存储中单独保存）', 'Accounts, journals and page content, public article details, version history and logs. PDFs and images stay in object storage')}</dd><dt>${L('位置', 'Location')}</dt><dd>${L('服务器受限目录，仅运维账号可读，不提供网页下载', 'A restricted directory on the server, readable by operations staff only. Not downloadable from the web')}</dd></dl></div>
 <h2 class="admin-sub">${L('最近运行（示例记录）', 'Recent runs (sample records)')}</h2><div class="panel table-wrap"><table class="admin-table"><thead><tr><th>${L('时间（UTC+8）', 'Time (UTC+8)')}</th><th>${L('结果', 'Result')}</th><th>${L('大小', 'Size')}</th><th>${L('状态', 'Status')}</th></tr></thead><tbody>${(inSub() ? backupRuns : siteBackupRuns)
   .map(
     (r) =>
       `<tr><td>${esc(r.at)}</td><td><span class="badge ${r.ok ? 'green' : 'red'}">${r.ok ? L('成功', 'Succeeded') : L('失败', 'Failed')}</span>${r.reason ? `<br><small class="muted">${esc(r.reason)}</small>` : ''}</td><td>${esc(r.size || '—')}</td><td>${r.kept ? L('保留', 'Kept') : r.removed ? L('已自动删除（超过两次）', 'Removed (older than two)') : L('不计入保留', 'Not counted')}</td></tr>`,
   )
   .join('')}</tbody></table></div>
 <div class="panel stack"><div class="between"><div><h3>${L('立即备份', 'Back up now')}</h3><p class="muted small">${L('管理员主动备份的接口尚未确定，按钮暂不可用。', 'The interface for administrator-initiated backups is still to be decided.')}</p></div><button type="button" class="btn outline" disabled title="${L('接口待定', 'Interface to be decided')}">${icon('DatabaseBackup', 16)} ${L('立即备份（接口待定）', 'Back up now (TBD)')}</button></div></div>
 ${inSub() ? `<div class="panel stack"><h3>${L('配置快照（不是备份）', 'Settings snapshot (not a backup)')}</h3><p class="muted small">${L('仅导出公开期刊目录与投稿规则的 JSON，用于核对配置；不含账号、稿件和文件，不能用于恢复数据。', 'Exports public journals and submission rules as JSON for checking settings. No accounts, manuscripts or files; it cannot restore data.')}</p><div>${btn('backup', icon('Download') + L('下载配置快照', 'Download settings snapshot'), 'btn outline')}</div></div>` : ''}`;
}

// ———————————————————— 分发 ————————————————————
function manageTab(tab) {
  switch (tab) {
    case 'journal':
      return journalEditor(+route[2]);
    case 'pages':
      return adminSiteContent();
    case 'guides':
      return adminGuides();
    case 'mail':
      return mailStoragePage();
    case 'import':
      return importPage();
    case 'backup':
      return backupPolicyPage();
    case 'access':
      return accessPage();
    case 'interfaces':
      return interfacePage();
  }
  return null;
}
function manageAction(op, id, i, parts, el) {
  const L = lang;
  const jid = i,
    k = +parts[2],
    dir = +parts[3];
  const redraw = () => render(false);
  switch (op) {
    case 'mfClear':
      authorFilter = { q: '', j: '', special: '', type: '', source: '', from: '', to: '' };
      authorTab = '';
      render(false);
      return true;
    case 'jSave':
      readJForm(jid);
      redraw();
      toast(L('草稿已保存，官网未改变', 'Draft saved · website unchanged'));
      return true;
    case 'jPreview': {
      const d = readJForm(jid),
        errs = route[0] === 'desk' ? pageProblems(d) : jProblems(jid, d);
      if (errs.length) return toast(errs[0]), true;
      previewSide = route[0] === 'desk' ? 'sub' : 'site';
      go('preview-journal/' + jid);
      return true;
    }
    case 'jPublish':
      publishJournal(jid);
      return true;
    case 'jDiscard':
      if (route[0] === 'desk') delete eDrafts[eKey(jid)];
      else delete jDrafts[jid];
      redraw();
      return true;
    case 'jImgRm':
      readJForm(jid)[parts[2] + 'Img'] = '';
      redraw();
      return true;
    case 'jTabMv':
      moveIn(readJForm(jid).tabs, k, dir);
      redraw();
      return true;
    case 'jMemAdd':
      readJForm(jid).members.push(normMember({ role: 'Associate editor' }));
      redraw();
      setTimeout(() => $$('.member-edit').at(-1)?.querySelector('input')?.focus());
      return true;
    case 'jMemMv':
      moveIn(readJForm(jid).members, k, dir);
      redraw();
      return true;
    case 'jMemRm':
      readJForm(jid).members.splice(k, 1);
      redraw();
      return true;
    case 'jPhotoRm':
      readJForm(jid).members[k].photo = '';
      redraw();
      return true;
    case 'brandRm':
      brand[id] = '';
      applyBrand();
      record('sync', 'Website ' + id + ' reset to default', 'Tom Hale');
      redraw();
      return true;
    case 'menuReset':
      Object.assign(brand.menu, { journals: 'Journals', articles: 'Articles', authors: 'For authors', oa: 'Open Access', services: 'Services', collaborations: 'Collaborations', about: 'About' });
      redraw();
      return true;
    case 'spEdit':
      sitePageForm(id);
      return true;
    case 'smMv':
      moveIn(siteMenus[id], +parts[2], +parts[3]);
      record('sync', 'Menu order updated: ' + id, 'Tom Hale');
      redraw();
      return true;
    case 'svMv':
      moveIn(strategic.services, i, +parts[2]);
      redraw();
      return true;
    case 'stratEdit':
      strategicForm();
      return true;
    case 'mailEdit':
      if (parts[2] !== 'back') delete mailTemplates[id].pending;
      mailForm(id);
      return true;
    case 'mailTry': {
      // 预览表单中尚未保存的修改；返回编辑时保留这些修改。
      const f = $('[data-form="mailTpl"]');
      const pending = f ? { subject: f.elements.subject.value, body: f.elements.body.value } : null;
      mailTemplates[id].pending = pending || undefined;
      mailPreview(id, {}, pending ? btn('mailEdit:' + id + ':back', L('返回编辑', 'Back to editing'), 'btn outline') : '', pending);
      return true;
    }
    case 'mailReset': {
      const [name, subject, body] = mailDefaults[id];
      mailTemplates[id] = { name, subject, body, edited: '' };
      record('action', 'Email template reset: ' + id, adminName());
      dialog.close();
      redraw();
      return true;
    }
    case 'cfgTest': {
      const c = id === 'mail' ? mailbox() : storage();
      const ok = id === 'mail' ? c.host && c.port && c.user : c.region && c.endpoint && c.bucket;
      record('action', (id === 'mail' ? 'SMTP' : 'Storage') + ' test (demo, no connection attempted)', adminName());
      toast(ok ? L('参数完整 · 演示不发起真实连接', 'Settings complete · no real connection in the demo') : L('请先填写并保存参数', 'Fill in and save the settings first'));
      return true;
    }
  }
  return importAction(op, id, i, parts, el) || peopleAction(op, id, i, parts);
}
function manageSubmit(f, d, fd) {
  const L = lang;
  switch (f.dataset.form) {
    case 'jEdit':
      readJForm(+f.dataset.id);
      render(false);
      toast(L('草稿已保存，官网未改变', 'Draft saved · website unchanged'));
      return true;
    case 'guideEdit':
      guideAction('guideSave', '', NaN, []);
      return true;
    case 'siteMenu':
      for (const [k] of menuLabels) brand.menu[k] = String(d['menu-' + k]).trim() || brand.menu[k];
      record('sync', 'Website menu names updated', 'Tom Hale');
      render(false);
      toast(L('菜单已更新', 'Menu updated'));
      return true;
    case 'homePicks': {
      const ids = fd.getAll('pick').map(Number);
      if (ids.length > 6) return toast(L('最多选择 6 篇', 'Choose up to six')), true;
      brand.picks = [...brand.picks.filter((x) => ids.includes(x)), ...ids.filter((x) => !brand.picks.includes(x))];
      const m = homeModules.find((x) => x.key === 'picks');
      if (m && ids.length) m.on = true;
      record('sync', 'Home page recommended articles updated (' + ids.length + ')', 'Tom Hale');
      render(false);
      toast(L('首页推荐已更新', 'Recommended articles updated'));
      return true;
    }
    case 'sitePage': {
      const p = sitePages[f.dataset.k];
      Object.assign(p, { title: d.title.trim(), heading: d.heading.trim(), intro: d.intro.trim(), email: d.email.trim() });
      record('sync', 'Website page updated: ' + p.title, 'Tom Hale');
      dialog.close();
      render(false);
      toast(L('页面已更新', 'Page updated'));
      return true;
    }
    case 'strategic':
      strategic.values.forEach((v, i) => Object.assign(v, { title: d['vt' + i].trim(), text: d['vx' + i].trim() }));
      strategic.services.forEach((s, i) => Object.assign(s, { title: d['st' + i].trim(), text: d['sx' + i].trim(), link: d['sl' + i].trim(), on: fd.has('so' + i) }));
      record('sync', 'Strategic Collaborators page updated', 'Tom Hale');
      dialog.close();
      render(false);
      return true;
    case 'mailTpl': {
      const t = mailTemplates[f.dataset.key];
      Object.assign(t, { subject: d.subject.trim(), body: d.body, edited: today() });
      delete t.pending;
      record('action', 'Email template updated: ' + f.dataset.key, adminName());
      dialog.close();
      render(false);
      toast(L('模板已保存', 'Template saved'));
      return true;
    }
    case 'mailbox':
      Object.assign(mailbox(), { host: d.host.trim(), port: +d.port, secure: d.secure, user: d.user.trim(), from: d.from.trim(), fromName: d.fromName.trim(), replyTo: d.replyTo.trim(), saved: stamp() });
      record('action', 'Outgoing mail settings saved (password not stored)', adminName());
      render(false);
      toast(L('已保存（密码未保存）', 'Saved · password not stored'));
      return true;
    case 'storage':
      Object.assign(storage(), { provider: d.provider, region: d.region.trim(), endpoint: d.endpoint.trim(), bucket: d.bucket.trim(), keyId: d.keyId ? d.keyId.slice(0, 4) + '••••' : '', expiry: +d.expiry || storage().expiry, saved: stamp() });
      record('action', 'Storage settings saved (secret not stored)', adminName());
      render(false);
      toast(L('已保存（密钥未保存）', 'Saved · secret not stored'));
      return true;
  }
  return importSubmit(f, d, fd);
}
// 图片选择后立即放入草稿（不经过提交）。
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.type !== 'file') return;
  const file = t.files?.[0];
  const f = t.form;
  if (f?.dataset.form === 'jEdit') {
    const id = +f.dataset.id;
    const url = imgUrl(file);
    if (!url) return file && toast(lang('请选择图片文件', 'Choose an image file'));
    const d = readJForm(id);
    if (t.name === 'jcover') d.coverImg = url;
    else if (t.name === 'jbanner') d.bannerImg = url;
    else if (/^mp\d+$/.test(t.name)) d.members[+t.name.slice(2)].photo = url;
    render(false);
  }
  if (t.id === 'brand-logo' || t.id === 'brand-banner') {
    const url = imgUrl(file);
    if (!url) return;
    brand[t.id.slice(6)] = url;
    applyBrand();
    record('sync', 'Website ' + t.id.slice(6) + ' replaced', 'Tom Hale');
    render(false);
    toast(lang('已更新官网图片', 'Website image updated'));
  }
});
document.addEventListener('input', (e) => {
  if (e.target.name === 'slug' && e.target.form?.dataset.form === 'jEdit' && $('#slug-echo')) $('#slug-echo').textContent = e.target.value.trim().toLowerCase();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'pa-email') {
    e.preventDefault();
    act('paAdd', e.target);
  }
});
