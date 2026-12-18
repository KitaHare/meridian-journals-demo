// 导航与栏目。正文、科研题名、作者署名保留原文，界面术语单独翻译。
const sitePages = {
  company: [
    'Our company',
    'Meridian Scientific Press publishes open access journals across the life, physical and computational sciences.',
    'Explore subject collections or browse all journals to find research and submission guidance.',
  ],
  people: [
    'Key Personnel',
    'Editorial and publishing teams',
    'Editors oversee peer review and research integrity. Production editors prepare the version of record and coordinate corrections. Each journal lists its own editorial board.',
  ],
  careers: [
    'Careers',
    'Editorial and publishing opportunities',
    'There are no open positions in this demo. Explore the work of journal editors and production specialists in our submission center.',
  ],
  policies: [
    'Policies',
    'Peer review and publication ethics',
    'Our policies describe single-anonymous peer review, reporting standards and the process for correcting the published record.',
  ],
  contact: [
    'Contact Us',
    'Find the right editorial office',
    'For a manuscript question, open My submissions and select Contact editor. Include your manuscript number so the office can locate the right record.',
  ],
  editing: [
    'Language Editing',
    'Clarity without changing the science',
    'Prepare a clean, editable manuscript with consistent terminology, defined abbreviations and marked passages that need editorial attention.',
  ],
  layout: [
    'Layout & Production',
    'From accepted manuscript to proof',
    'Typesetting brings text, references, tables and artwork into the journal style. The corresponding author checks the proof before final publication.',
  ],
  graphics: [
    'Graphic Abstracts',
    'A visual summary of one finding',
    'Use one central figure, readable labels and a clear connection between methods and results. Include credits and permissions for reused artwork.',
  ],
  video: [
    'Video Abstracts',
    'Research in motion',
    'Build a short narrative around the research question, method and conclusion. Provide a transcript, captions and media rights information.',
  ],
  membership: [
    'Journal Membership',
    'Work with a journal',
    'Explore active journals, research areas and editorial boards to find a publication that matches your expertise.',
  ],
  strategic: [
    'Strategic Collaborators',
    'Publishing partnerships',
    'Academic societies, universities and editorial teams can combine their subject expertise with editorial workflows and publishing services.',
  ],
  conferences: [
    'Conference Partnership',
    'Connect meetings with scholarly publishing',
    'Plan a collection around a meeting theme and identify potential guest editors. Conference papers follow the journal’s normal review and ethics process.',
  ],
};
let readerChinese = false,
  editorChinese = false;
const localized = (key) =>
  key === 'desk'
    ? route[1] === 'editor' && editorChinese
    : !['design', 'mobile', 'preview', 'admin'].includes(key) && readerChinese;
const languageButton = () =>
  btn(
    'uiLanguage',
    icon('Languages', 17) + '<span>' + (localized(route[0]) ? 'EN' : '中文') + '</span>',
    'language-toggle',
    'aria-label="Language" title="Language / 语言"',
  );
const words = {
  'Search by name, institution or role': '搜索编委、机构或职务',
  'Publish with Meridian': '在 Meridian 发表论文',
  'Find the right journal for your work and prepare your manuscript.':
    '选择与研究方向相符的期刊，了解投稿要求。',
  'Browse journals': '浏览期刊',
  'Ready to submit?': '准备投稿？',
  'Submission Center': '投审稿系统',
  'Search by title, author, keyword or DOI': '搜索标题、作者、关键词或 DOI',
  'High-resolution figures': '高清图片',
  Address: '地址',
  'Reviewer activity': '审稿进度',
  'Selection rationale': '邀请理由',
  Upload: '上传',
  Eligibility: '资格',
  'Search expertise, paper titles or names': '研究方向、论文标题或姓名',
  'Decision letter preview': '决定信预览',
  'Review invitations': '审稿邀请',
  'Reminder calendar': '提醒日历',
  'Choose a journal to start. Drafts can be saved at any step.': '选定期刊后开始投稿，可随时保存草稿。',
  'No drafts.': '暂无草稿。',
  Dear: '致',
  Collaborations: '合作',
  'Submitted articles': '历次投稿',
  Telephone: '联系电话',
  'Request an exception to accept with fewer than 2 reports (editor-in-chief approval, recorded)':
    '申请不足两份报告的例外录用（需要主编批准并记录理由）',
  'Reason for the exception': '例外理由',
  'Remind author': '提醒作者',
  'Open workspace': '打开工作台',
  'Author proof': '作者校样',
  Declaration: '声明',
  'Sign & issue': '签发决定',
  Invitations: '邀请',
  Pending: '待处理',
  'Current status': '当前状态',
  'Reminder sent': '已提醒',
  'Files requested': '待补件',
  'Cite this article': '引用本文',
  'Report a problem with this file': '反馈文件问题',
  'Track my manuscripts': '跟踪稿件进度',
  Abstract: '摘要',
  'Sign in to submit': '登录并投稿',
  'Create an account': '创建账号',
  'Forgot password?': '忘记密码？',
  'Sign in': '登录',
  Password: '密码',
  'Back to sign in': '返回登录',
  'Confirm password': '确认密码',
  'Given name': '名',
  'Family name': '姓',
  Institution: '机构',
  'Create account': '创建账号',
  'View details': '查看详情',
  Suggestions: '建议',
  Journals: '期刊',
  Articles: '论文',
  'For authors': '作者服务',
  About: '关于我们',
  'Open Access': '开放获取',
  Services: '出版服务',
  'Submit manuscript': '投稿',
  'My submissions': '我的投稿',
  'Start a submission': '开始投稿',
  'Submission center': '投审稿系统',
  'Instructions for authors': '投稿须知',
  'Manuscript preparation': '稿件准备',
  'Open access & charges': '开放获取与费用',
  'Peer review process': '同行评审流程',
  'Publication ethics & policies': '出版伦理与政策',
  Search: '检索',
  'Explore journals': '探索期刊',
  and: '与',
  articles: '论文',
  'Browse by subject': '按学科浏览',
  'Featured journals': '推荐期刊',
  'Latest articles': '最新论文',
  'View all journals': '全部期刊',
  'View all articles': '查看全部论文',
  'Life Sciences': '生命科学',
  'Materials Science': '材料科学',
  Neuroscience: '神经科学',
  'Earth Sciences': '地球科学',
  'Data Science': '数据科学',
  Medicine: '医学',
  'Research article': '研究论文',
  'Review article': '综述',
  Home: '首页',
  'Journal directory': '期刊目录',
  'Search articles': '检索论文',
  'Journal gallery': '期刊画廊',
  'Search journals and articles': '检索期刊和论文',
  'Open access': '开放获取',
  'View journal': '查看期刊',
  Overview: '概览',
  'Volumes & issues': '卷期',
  'Editorial board': '编委会',
  'Author guidelines': '投稿指南',
  'Publishing policies': '出版政策',
  'Aims & scope': '征稿范围',
  Keywords: '关键词',
  'View PDF online': '在线阅读 PDF',
  'Download PDF': '下载 PDF',
  'Our company': '机构简介',
  'Key Personnel': '主要成员',
  Careers: '加入我们',
  Policies: '政策',
  'Contact Us': '联系我们',
  'Language Editing': '语言润色',
  'Layout & Production': '排版与制作',
  'Graphic Abstracts': '图文摘要',
  'Video Abstracts': '视频摘要',
  'Journal Membership': '期刊合作',
  'Strategic Collaborators': '战略合作伙伴',
  'Conference Partnership': '会议合作',
  'Editor workspace': '编辑工作台',
  Editor: '编辑',
  Reviewer: '审稿人',
  Author: '作者',
  Production: '出版中',
  'Manuscript queue': '稿件队列',
  'Process manuscripts': '稿件处理',
  'Reviewer invitations': '审稿邀请',
  Decisions: '稿件决定',
  'Reviewer pool': '审稿人候选库',
  Messages: '消息',
  'Guidelines & policies': '指南与政策',
  'Help center': '帮助中心',
  'Journal website': '期刊官网',
  Filters: '筛选',
  'Invite reviewers': '邀请审稿人',
  'Search by title, ID or author': '按标题、稿号或作者检索',
  'All journals': '全部期刊',
  'All manuscripts': '全部稿件',
  'Initial check': '初审',
  'In review': '审稿中',
  'Decision draft': '决定草稿',
  'Reports received': '已收到报告',
  Submitted: '已提交',
  Accepted: '已录用',
  Paid: '已支付',
  Proofed: '已校样',
  Withdrawn: '已撤稿',
  Published: '已发表',
  Drafts: '草稿',
  All: '全部',
  Unpaid: '待付款',
  Rejected: '已拒稿',
  Manuscript: '稿件',
  Reviews: '报告',
  Deadline: '截止日',
  Stage: '阶段',
  'Send reminder': '发送提醒',
  'View manuscript': '查看稿件',
  'Extend deadline': '延长截止日',
  Replace: '更换',
  Cancelled: '已取消',
  'Extension requested': '延期申请',
  Manage: '管理',
  'Switch workspace': '切换工作台',
  'Search by manuscript ID or title': '按稿号或标题检索',
  'Editorial stage': '稿件状态',
  Invoice: '账单',
  Proof: '校样',
  Publication: '出版',
  Approved: '校样通过',
  'Assigned to me': '由我负责',
  'Show all': '查看全部',
  'Awaiting author': '待作者校样',
  'Handling editor': '责任编辑',
  'Editor-in-chief · can sign': '主编 · 可签发',
  'Edit draft': '编辑草稿',
  'Preview letter': '预览决定信',
  'View record': '查看记录',
  'Invite to review': '邀请审稿',
  'Export CSV': '导出 CSV',
  'Draft decision': '草拟决定',
  'Decline without review': '初审拒稿',
  'Send for review': '送审',
  'Return for files': '退回补件',
  'Assign editor': '分配编辑',
  'Review response': '复核回复',
  'Revision required': '待返修',
  'Revision received': '已收到返修',
  Invited: '已邀请',
  Declined: '已拒审',
  Accept: '录用',
  Reject: '拒稿',
  'Major revision': '大修',
  'Minor revision': '小修',
  'Request files': '要求补件',
  Decision: '决定',
  'Letter to the author': '给作者的决定信',
  'Save decision draft': '保存决定草稿',
  Cancel: '取消',
  'Send invitations': '发出邀请',
  'Reply by': '回复期限',
  'Full name': '姓名',
  Email: '邮箱',
  'Add an external reviewer': '添加外部审稿人',
  'Review due (override)': '指定审稿截止日期',
  'Approve extension': '同意延期',
  'Cancel invitation': '取消邀请',
  Decline: '拒绝',
  'Demo: simulate reply': '模拟回复',
  'Manuscript details': '稿件详情',
  'Manuscript files': '稿件文件',
  'Contact editor': '联系编辑',
  'Decision history': '决定历史',
  'Pending approval': '待授权',
  'Back to draft': '返回草稿',
  'Review deadline': '审稿期限',
  'Record updated in this demo': '已更新演示数据',
  'Awaiting publication': '待发布',
  'Review copy': '送审稿',
  'Initial assessment': '稿件初审',
  'Technical check': '技术初检',
  'View all': '查看全部',
  'Journal information': '期刊信息',
  'Revision check': '返修复核',
  'Release reviewer comments to the author': '向作者开放的评审意见',
  'In progress': '处理中',
  'Editor-in-chief': '主编',
  'Report received': '已收到报告',
  Confidential: '保密',
  'Research expertise or reason for additional review': '专业方向或补邀理由',
  'Send request': '提交申请',
  Returned: '已退回',
  'Return the manuscript for missing files, decline it without review, or send it to reviewers. Every action is logged.':
    '可退回补件、初审拒稿或发起外审，操作会被记录。',
  'Conflicts checked and reviewer list approved for this round.': '本轮专家名单已审批，利益冲突已核查。',
  'Invite a group together. After two accept, remaining invitations close. You can invite additional reviewers later.':
    '选中人员同时获邀。两人接审后关闭其余待回复邀请，仍可补邀。',
  'Editorial and publishing teams': '编辑与出版团队',
  'Find the right editorial office': '联系编辑部',
  'Peer review and publication ethics': '同行评审与出版伦理',
  'No reviewers invited yet.': '尚未邀请审稿人。',
  'No matches': '无匹配记录',
  Download: '下载',
  'Featured first': '优先推荐',
  'Search by journal name or subject': '按期刊名称或学科搜索',
  'Latest research': '最新研究',
  Authors: '作者',
  'Most recent': '最新优先',
  'Oldest first': '最早优先',
  'All types': '全部类型',
  'All subjects': '全部学科',
  'Search by name, institution or keyword': '搜索姓名、单位或关键词',
  'Filter manuscripts': '筛选稿件',
  'Clear all': '清空筛选',
  'Apply filters': '应用筛选',
  'Submitted on or after': '投稿日期起点',
  'All stages': '所有阶段',
  'Find by name, institution, email, journal or keyword': '搜索姓名、机构、邮箱、刊名或关键词',
  'Name, institution, email, journal, research area, title or keyword':
    '姓名、单位、邮箱、期刊、研究方向、标题或关键词',
  'All invitations go out together. When two reviewers accept, the remaining pending invitations are cancelled; you can still invite more.':
    '同批邀请同时发出。两人接受后，其余未回复邀请自动取消，后续可补邀。',
  'Handling editors draft decisions. Signing follows each journal’s policy.':
    '责编草拟决定，按期刊规则授权签发。',
  Methods: '方法',
  Years: '年份',
  'All years': '所有年份',
  'Article types': '文章类型',
  'All article types': '所有文章类型',
  'Newest first': '最新优先',
  Article: '文章',
  'Publication policies': '出版政策',
  'About us': '关于我们',
  'Online first': '在线优先',
  Contact: '联系',
  Subjects: '学科',
  'Title, author or DOI': '标题、作者或 DOI',
  'Why Choose Us': '合作优势',
  'Service Content': '合作服务',
  'Compare journals': '浏览期刊',
  'Back to home': '返回首页',
  'No matching manuscripts': '暂无匹配稿件',
  'No articles awaiting publication': '暂无待出版稿件',
  'Awaiting proof': '等待校样',
  'On hold': '已暂停',
  'Changes requested': '校样需修改',
  'Approval required': '需审批',
  'Waiver pending': '减免审核中',
  Waived: '已减免',
  'Submit your review': '提交评审',
  Settings: '设置',
  Reviewers: '审稿人',
  View: '查看',
  'View letter': '查看决定信',
  Information: '信息',
  'External review': '外审',
  'Contact the editorial office': '联系编辑部',
  'No results found': '没有匹配结果',
  MSP: 'MSP',
  'Current stage': '当前阶段',
  'Article type': '文章类型',
  'Title A–Z': '按标题排序',
  'Academic editors': '学术编辑',
};
function translateLabel(t) {
  if (Object.hasOwn(words, t.trim())) return t.replace(t.trim(), words[t.trim()]);
  return t
    .replace(/^Report submitted /, '报告提交于 ')
    .replace('Review due ', '审稿期限 ')
    .replace('Reply by ', '回复期限 ')
    .replace('reminders at −7, −2 and due day', '提前 7 天、2 天及当天提醒')
    .replace('Cancelled automatically after two reviewers accepted', '两位专家接受后自动取消')
    .replace(/^Activity log/, '活动记录')
    .replace(/^Reviewer invitations ·/, '审稿邀请 ·')
    .replace(/^(\d+) of (\d+)$/, '$1 / $2')
    .replace(
      'Built automatically from submitted manuscripts and merged by email. Showing candidates from your journals:',
      '投稿作者按邮箱归并。可见期刊：',
    )
    .replace(
      'Internal use only; contact details are never public. Authors of a manuscript cannot be invited to review it.',
      '仅供内部使用，不得邀请本稿作者参与评审。',
    );
}
function localize(el) {
  if (!localized(route[0])) return;
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const n = walk.currentNode;
    if (!n.parentElement.closest('.demo-nav,textarea,script,style,.jacket,.brand')) {
      if (n.parentElement.tagName === 'OPTION' && !n.parentElement.hasAttribute('value'))
        n.parentElement.value = n.textContent;
      n.nodeValue =
        n.parentElement.closest('.person') && n.nodeValue === 'Accepted'
          ? '已接审'
          : translateLabel(n.nodeValue);
    }
  }
  $$('[placeholder]', el).forEach((t) => (t.placeholder = translateLabel(t.placeholder)));
}
function header() {
  const item = (k) => link('info/' + k, sitePages[k][0], '');
  const menu = (t, body) =>
    `<div class="pop-wrap">${btn('popover', t + down, 'nav-toggle', 'aria-expanded="false"')}<div class="pop">${body}</div></div>`;
  const policyLinks = policyPages
    .filter((x) => !['ethics', 'review'].includes(x.slug))
    .map((x) => link('authors/' + x.slug, icon(x.ico, 16) + esc(x.title), ''))
    .join('');
  const items =
    link('journals', 'Journals', '') +
    link('articles', 'Articles', '') +
    menu(
      'For authors ',
      policyLinks +
        '<hr class="pop-rule">' +
        link('desk/author', 'Submission center ' + jump, '') +
        btn('choose', 'Start a submission', ''),
    ) +
    link('authors/charges', 'Open Access', '') +
    menu('Services ', ['editing', 'layout', 'graphics', 'video'].map(item).join('')) +
    menu('Collaborations ', ['membership', 'strategic', 'conferences'].map(item).join('')) +
    menu('About ', ['company', 'people', 'careers', 'policies', 'contact'].map(item).join(''));
  const submit =
    route[0] === 'journal'
      ? journals[route[1]]?.open
        ? btn('start:' + route[1], 'Submit manuscript ' + jump, 'btn desktop')
        : ''
      : btn('choose', 'Submit manuscript ' + jump, 'btn desktop');
  return `<header class="site-head renewed"><div class="wrap between">${link('', mark, 'brand')}<div class="flex head-actions">${link('articles', icon('Search', 18) + '<span>Search</span>', 'utility')}${languageButton()}${link('desk/author', icon('UserRound', 18) + '<span>My submissions</span>', 'signin')}${submit}${btn('menu', icon('Menu', 23), 'iconbtn phone', 'aria-label="Navigation"')}</div></div><div class="site-row"><nav class="wrap" id="site-nav">${items}</nav></div></header>`;
}
function infoPage(id) {
  const [name, heading, intro] = sitePages[id] || sitePages.company;
  const links =
    id === 'policies'
      ? link('authors/review', 'Peer review process ' + arrow, 'btn') +
        link('authors/ethics', 'Publication ethics & policies ' + arrow, 'btn outline')
      : id === 'contact'
        ? link('desk/author', 'Contact editor ' + arrow, 'btn')
        : link('journals', 'Browse journals ' + arrow, 'btn');
  const services = [
    ['Journal Publishing Services', 'Peer review and editorial workflows for scholarly societies.'],
    ['Publishing Consultation', 'Scope, editorial structure and publication policies.'],
    ['Submission Management System', 'Coordinated submissions, review and revision rounds.'],
    ['Digital Publishing Platform', 'Article metadata, full-text options and journal archives.'],
    ['Journal Hosting Services', 'A dedicated home for each journal, volume and issue.'],
    ['Layout & Production Services', 'Typesetting, proof review and publication-ready files.'],
  ];
  return `<main class="wrap inside">${crumb([[name]])}<div class="feature-copy"><div class="eyebrow">Meridian Scientific Press</div><h1>${name}</h1><h2>${heading}</h2><p>${intro}</p><div class="row">${links}</div></div>${id === 'strategic' ? `<h2>Why Choose Us</h2><div class="values">${['Editorial expertise', 'Quality control', 'Confidential review', 'Digital publishing', 'Dedicated support'].map((t) => `<span>${icon('Check', 16)} ${t}</span>`).join('')}</div><h2>Service Content</h2><div class="services">${services.map(([t, d]) => `<div><h3>${t}</h3><p>${d}</p></div>`).join('')}</div>` : ''}</main>`;
}
const scopeIncludes = (a, j) =>
  a.scope === 'All journals' ||
  a.scope === journals[j].name ||
  a.scope.split(/,\s*/).includes(journals[j].code);
accounts.push({
  name: 'Alex Kim',
  email: 'a.kim@example.org',
  role: 'Handling editor',
  scope: 'All journals',
  active: true,
});
function ruleFields(c) {
  const L = lang;
  return `<div class="two">${input(L('本轮累计延期上限（天）', 'Extension limit per round (days)'), 'extension', c.extension, '', 'type="number" min="1" max="42" required')}
 ${input(L('演示账单金额（美元）', 'Demo charge (USD)'), 'apc', c.apc, '', 'type="number" min="1" step="0.01" required')}${selectField(
   L('出版与付款', 'Payment before publication'),
   'payment',
   [
     ['separate', L('分开处理', 'Independent')],
     ['required', L('需结清或全免', 'Settlement required')],
   ],
   c.payment,
 )}
 ${selectField(
   L('投稿作者入库', 'Author eligibility'),
   'poolMode',
   [
     ['auto', L('自动加入候选库', 'Automatic')],
     ['approval', L('管理人员批准后可邀审', 'Approval required')],
   ],
   c.poolMode,
 )}
 ${selectField(
   L('发布前 DOI', 'DOI before release'),
   'doiGate',
   [
     ['optional', L('可后补', 'Optional')],
     ['required', L('必须预留', 'Required')],
   ],
   c.doiGate,
 )}</div>`;
}
function permissionForm(i) {
  const a = accounts[i];
  modal(
    lang('角色与期刊权限', 'Roles and journals'),
    `<form class="stack" data-form="permissions" data-i="${i}"><h3>${esc(a.name)}</h3><div class="two"><div class="stack">${Object.entries(
      roleNames,
    )
      .map(([v, t]) =>
        checkField(lang(t, v), 'r', false, (a.roles || [a.role]).includes(v)).replace(
          'name="r"',
          `name="r" value="${v}"`,
        ),
      )
      .join('')}</div><div class="stack">${live()
      .map((j) =>
        checkField(esc(j.name), 'scope', false, scopeIncludes(a, j.id)).replace(
          'name="scope"',
          `name="scope" value="${esc(j.code)}"`,
        ),
      )
      .join(
        '',
      )}</div></div><p class="callout">${lang('平台管理权限不包含阅读私稿、签发决定或发布文章。', 'Platform administration does not grant manuscript or publishing access.')}</p><button class="btn">${lang('保存权限', 'Save permissions')}</button></form>`,
  );
}

function backupPage() {
  return `<div class="panel stack"><h2>${lang('演示数据导出', 'Demo export')}</h2><p>${lang('仅保存期刊公开目录与期刊规则的 JSON 快照。无数据库连接，不含账号、稿件和附件。', 'Exports a JSON snapshot of public journals and rules only. No database, accounts, manuscripts or files.')}</p><div>${btn('backup', icon('Download') + lang('下载配置快照', 'Download settings snapshot'))}</div></div>`;
}
function pageAction(op, id, i, el) {
  switch (op) {
    case 'uiLanguage':
      if (route[0] === 'desk') editorChinese = !editorChinese;
      else readerChinese = !readerChinese;
      render(false);
      break;
    case 'permissions':
      permissionForm(i);
      break;
    case 'toggleAccount': {
      const a = accounts[i];
      if (!a.active) return false;
      const open = submissions.filter((s) => s.handler === a.name && canInvite(s));
      if (!open.length) {
        a.active = false;
        record('action', 'Deactivated ' + a.name, 'Admin');
        render(false);
        break;
      }
      const options = accounts.filter(
        (o) =>
          o !== a &&
          o.active &&
          (o.roles || [o.role]).includes('Handling editor') &&
          open.every((m) => scopeIncludes(o, m.j)),
      );
      modal(
        lang('移交未结稿件', 'Transfer open manuscripts'),
        `<form class="stack" data-form="transfer" data-i="${i}"><p>${esc(a.name)} · ${open.length} ${lang('篇未结稿件', 'open manuscripts')}</p>${selectField(
          lang('接收人', 'New editor'),
          'owner',
          options.map((o) => o.name),
          '',
          'required',
        )}<button class="btn" ${!options.length ? 'disabled' : ''}>${lang('移交并停用', 'Transfer & deactivate')}</button></form>`,
      );
      break;
    }
    case 'backup':
      saveFile(
        new Blob(
          [
            JSON.stringify(
              live().map((j) => ({ name: j.name, code: j.code, rules: cfg(j.id) })),
              null,
              2,
            ),
          ],
          { type: 'application/json' },
        ),
        'MSP-settings.json',
      );
      break;
    default:
      return false;
  }
  return true;
}
function pageSubmit(f, d, fd) {
  const a = accounts[+f.dataset.i];
  switch (f.dataset.form) {
    case 'permissions': {
      const roles = fd.getAll('r'),
        codes = fd.getAll('scope');
      if (!roles.length || (!codes.length && roles.some((v) => v !== 'Platform administrator'))) {
        feedback(lang('请选择角色与适用期刊。', 'Choose roles and journals.'));
        return true;
      }
      Object.assign(a, { roles, role: roles[0], scope: codes.join(', ') || 'Platform' });
      if (a === accounts[1])
        editorJournals.splice(
          0,
          editorJournals.length,
          ...journals
            .filter((j) => roles.includes('Handling editor') && codes.includes(j.code))
            .map((j) => j.id),
        );
      record('action', 'Permissions updated: ' + a.name, 'Admin');
      render(false);
      break;
    }
    case 'transfer':
      submissions
        .filter((s) => s.handler === a.name && canInvite(s))
        .forEach((s) => {
          s.handler = d.owner;
        });
      a.active = false;
      record('action', 'Tasks transferred to ' + d.owner, 'Admin');
      render(false);
      break;
    default:
      return false;
  }
  return true;
}
