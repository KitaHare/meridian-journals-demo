// 导航与栏目。正文、科研题名、作者署名保留原文，界面术语单独翻译。
// 官网栏目内容：标题、导语、正文与联系邮箱由管理端「网站内容」维护（固定模板，不含在线下单或申请）。
const sitePages = Object.fromEntries(
  Object.entries({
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
      'For a manuscript question, open My submissions and select Contact editor. Your message is sent by email to the journal’s editorial office with your manuscript number, title and contact details.',
      'office@example.org',
    ],
    editing: [
      'Language Editing',
      'Clarity without changing the science',
      'Prepare a clean, editable manuscript with consistent terminology, defined abbreviations and marked passages that need editorial attention.',
      'services@example.org',
    ],
    layout: [
      'Layout & Production',
      'From accepted manuscript to proof',
      'Typesetting brings text, references, tables and artwork into the journal style. The corresponding author checks the proof before final publication.',
      'services@example.org',
    ],
    graphics: [
      'Graphic Abstracts',
      'A visual summary of one finding',
      'Use one central figure, readable labels and a clear connection between methods and results. Include credits and permissions for reused artwork.',
      'services@example.org',
    ],
    video: [
      'Video Abstracts',
      'Research in motion',
      'Build a short narrative around the research question, method and conclusion. Provide a transcript, captions and media rights information.',
      'services@example.org',
    ],
    membership: [
      'Journal Membership',
      'Work with a journal',
      'Explore active journals, research areas and editorial boards to find a publication that matches your expertise.',
      'partnerships@example.org',
    ],
    strategic: [
      'Strategic Collaborators',
      'Publishing partnerships',
      'Academic societies, universities and editorial teams can combine their subject expertise with editorial workflows and publishing services.',
      'partnerships@example.org',
    ],
    conferences: [
      'Conference Partnership',
      'Connect meetings with scholarly publishing',
      'Plan a collection around a meeting theme and identify potential guest editors. Conference papers follow the journal’s normal review and ethics process.',
      'partnerships@example.org',
    ],
  }).map(([k, [title, heading, intro, email = '']]) => [k, { title, heading, intro, email }]),
);
// 下拉菜单中各页面的顺序（管理端可上下移动）。
const siteMenus = {
  services: ['editing', 'layout', 'graphics', 'video'],
  collaborations: ['membership', 'strategic', 'conferences'],
  about: ['company', 'people', 'careers', 'policies', 'contact'],
};
// Strategic Collaborators：合作优势 5 项与服务内容 6 个固定版块。链接可填站内路径（如 info/layout）或 https 外链。
const strategic = {
  values: [
    ['Editorial expertise', 'Subject editors and reviewers matched to each journal’s scope.'],
    ['Quality control', 'Technical checks, similarity screening and documented decisions.'],
    ['Confidential review', 'Single-anonymous peer review with confidential comments to editors.'],
    ['Digital publishing', 'Article pages, DOI links and PDF reading on desktop and mobile.'],
    ['Dedicated support', 'One contact for editorial, production and publishing questions.'],
  ].map(([title, text]) => ({ title, text })),
  services: [
    ['Journal Publishing Services', 'Peer review and editorial workflows for scholarly societies.', 'info/membership'],
    ['Publishing Consultation', 'Scope, editorial structure and publication policies.', 'info/contact'],
    ['Submission Management System', 'Coordinated submissions, review and revision rounds.', 'submission'],
    ['Digital Publishing Platform', 'Article metadata, abstracts and PDF reading online.', 'articles'],
    ['Journal Hosting Services', 'A dedicated home for each journal, volume and issue.', 'journals'],
    ['Layout & Production Services', 'Typesetting, proof review and publication-ready files.', 'info/layout'],
  ].map(([title, text, link]) => ({ title, text, link, on: true })),
};
const siteLink = (to, label, cls = 'link') =>
  /^https?:\/\//.test(to)
    ? `<a class="${cls}" href="${esc(to)}" target="_blank" rel="noopener">${label}</a>`
    : link(String(to || '').replace(/^#?\/?/, ''), label, cls);
let readerChinese = false,
  editorChinese = false;
const localized = (key) =>
  key === 'desk'
    ? route[1] === 'editor' && editorChinese
    : !['design', 'mobile', 'preview', 'admin', 'office', 'submission', 'review', 'invitation', 'preview-journal'].includes(key) && readerChinese;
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
  'Manuscript queue': '审稿进度',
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
  'Managing editor': '责任编辑',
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
  'Managing editors draft decisions. Signing follows each journal’s policy.':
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
// 1220 补充：官网、编辑工作台（含弹窗、提示）新增界面文字。期刊名、论文标题、人名、机构、正文与邮件保持原文。
for (const [k, v] of Object.entries({
  'Author Guidelines': '作者指南',
  'Author Guidelines · Submission Center': '作者指南 · 投审稿系统',
  'Open in the Submission Center': '在投审稿系统中打开',
  'Recommended articles': '推荐论文',
  'Submissions paused': '暂停收稿',
  'New submissions are paused. Published articles and the author guidelines remain available.': '暂停接收新投稿。已发表论文和作者指南仍可查阅。',
  Prototype: '原型',
  'Sample content': '示例内容',
  Year: '年份',
  Volume: '卷',
  'All volumes': '全部卷',
  'Editorial office': '编辑部',
  'Email us': '发送邮件',
  Contact: '联系',
  'Learn more': '了解更多',
  '† These authors contributed equally to this work.': '† 共同第一作者。',
  '* Corresponding author.': '* 通讯作者。',
  'The full text, equations and figures are available in the PDF.': '全文、公式与图表请阅读 PDF。',
  'This journal has a new address. You have been redirected.': '该期刊地址已更新，已为您跳转。',
  'Research article': '研究论文',
  'Review article': '综述',
  Methods: '方法',
  'Short communication': '短篇通讯',
  Notifications: '通知',
  'System notifications only. Questions to the editorial office are sent by email.': '仅显示系统通知。向编辑部咨询请使用邮件。',
  'Review received': '收到评审意见',
  'Recent notifications from this session': '本次会话的近期通知',
  'Demo only': '仅演示',
  'No emails are sent.': '不发送真实邮件。',
  'no email is sent': '不发送邮件',
  'Editor account (demo)': '编辑账号（演示）',
  'Associate editor': '副主编',
  'Editorial board member': '编委',
  'Guest editor': '客座编辑',
  'Withdrawal requested': '撤稿申请待处理',
  Withdrawn: '已撤稿',
  'Decision result': '处理结果',
  'All results': '全部结果',
  'Decision drafts': '决定草稿',
  'Decision draft': '决定草稿',
  Revision: '返修',
  Production: '出版中',
  Paid: '已付款',
  Proofed: '已校样',
  'Search by manuscript ID, title or author': '按稿号、标题或作者搜索',
  'Assigned to me': '我负责的',
  'Show all': '显示全部',
  'showing all manuscripts in your journals': '显示所负责期刊的全部稿件',
  'showing manuscripts you handle': '仅显示我负责的稿件',
  Unassigned: '未分配',
  'Invitations go to the email held in the board record. Manuscripts the member authored are not offered.': '邀审邮件发送到编委资料中登记的邮箱；该编委本人署名的稿件不会出现在可选列表中。',
  'No email on record': '未登记邮箱',
  'add one under Journal page before inviting': '请先在「期刊主页」中补充',
  'Invitation email ·': '邀审邮箱 ·',
  'From the board record. The reviewer workspace opens when this email accepts.': '邮箱来自编委资料。该邮箱接受邀请后即开通审稿工作台。',
  'Continue to invitation': '继续填写邀请',
  'already invited': '已邀请',
  'Select a manuscript': '选择稿件',
  'No manuscripts available': '暂无可选稿件',
  Candidate: '候选人',
  'Same name · different email': '同名不同邮箱',
  'Internal use only. Being in the pool does not make someone a reviewer; invitations are sent from a manuscript and accepted with the invited email.': '仅供内部使用。入库不等于成为审稿人：需从具体稿件发出邀请，并由本人用受邀邮箱接受。',
  'Research area not provided': '未填写研究方向',
  'Research area': '研究方向',
  'Not provided by the author': '作者未填写',
  'has accepted an invitation': '已接受过邀请',
  'no accepted invitation yet': '尚未接受邀请',
  'Awaiting approval to invite': '待批准后可邀审',
  Phone: '电话',
  Email: '邮箱',
  'Initial checks, invitations and decisions are completed on desktop.': '初审、邀审和决定请在电脑端完成。',
  'Recommended initial shortlist: four or more candidates. Verify the editor-in-chief’s approval before sending.': '建议首轮至少列出四位候选人。发送前请确认主编已批准。',
  'Reviewer names and confidential comments are never included.': '决定信不包含专家姓名和保密意见。',
  'Draft your decision letter…': '撰写决定信…',
  'To: corresponding author': '收件人：通讯作者',
  'Reviewer identities and confidential comments are not included.': '不包含专家身份和保密意见。',
  'You are acting as managing editor. Switch to editor-in-chief on the Decisions page to sign.': '当前以责任编辑身份操作。如需签发，请在「决定」页切换为主编。',
  'comments to the author': '给作者的意见',
  'Reopen for correction': '重开以更正',
  'Cancel reopening': '撤销重开',
  Reopened: '已重开',
  'Reopened for correction': '已重开待更正',
  'corrected after reopening': '重开后已更正',
  'Corrected report': '更正后的报告',
  'Correction record': '更正记录',
  Reason: '原因',
  'Original recommendation': '原推荐意见',
  'Original comments to the author': '原给作者的意见',
  'Reopen a submitted review': '重开已提交的评审',
  'Reason for reopening': '重开原因',
  'Resubmit by': '重交期限',
  'Reopen review': '重开评审',
  'The reviewer can edit and resubmit the report. The original report, this reason and the resubmission are kept in the record. The report does not count towards the decision until it is resubmitted.':
    '专家可修改并重交报告。原报告、重开原因和重交记录都会保留。重交前该报告不计入决定所需意见。',
  'e.g. The report refers to the wrong figure; please correct comments to the author.': '例如：报告引用的图号有误，请更正给作者的意见。',
  'A reopened review is awaiting resubmission. Wait for it or cancel the reopening first.': '有评审已重开、等待重交。请等待重交或先撤销重开。',
  'This report cannot be reopened.': '该报告无法重开。',
  'Open invitation email': '查看邀请邮件',
  'Email preview': '邮件预览',
  'Open the invitation link': '打开邀请链接',
  From: '发件人',
  To: '收件人',
  Subject: '主题',
  Source: '投稿渠道',
  'Direct submission': '直接投稿',
  'Invited by an editor': '编辑约稿',
  'Special issue call for papers': '特刊征稿',
  'Transferred from another journal': '他刊转投',
  'Special issue': '特刊',
  'Editorial board': '编委会',
  'This member cannot review this manuscript.': '该编委不能评审此稿件。',
  'Add an email for this member first.': '请先为该编委补充邮箱。',
  'Correspondence address': '通讯地址',
  'Not provided': '未填写',
  'pending reply': '待回复',
  'Review report': '评审报告',
  'To the author': '给作者的意见',
  None: '无',
  'reminders at −7, −2 and due day': '提前 7 天、2 天及当天提醒',
  'Journal or subject': '期刊或学科',
  'Select an active manuscript first.': '请先选择进行中的稿件。',
  'Select an active manuscript and decision.': '请选择进行中的稿件和决定。',
  'An exception requires a written reason and approval by the editor-in-chief.': '例外处理需填写书面理由并经主编批准。',
  'Two independent reports are needed before an external-review decision.': '外审决定前需至少两份独立评审意见。',
  'Enter name, email and institution for the new reviewer.': '请填写新专家的姓名、邮箱和机构。',
  'Select or enter at least one person.': '请至少选择或填写一位专家。',
  'Check for an author, duplicate or existing invitation.': '请检查是否为本稿作者、重复或已邀请。',
  'Check the reply date and review deadline.': '请检查回复期限和审稿截止日期。',
  'Extension limit reached.': '已达延期上限。',
  'Two reviewers accepted · remaining invitations cancelled': '两位专家已接审 · 其余邀请已取消',
  'Decision draft saved · Not issued': '决定草稿已保存 · 尚未签发',
  'Choose a decision first.': '请先选择决定。',
  'Returned to the author · same manuscript number': '已退回作者 · 稿号不变',
  'Withdrawal confirmed': '已确认撤稿',
  'added to the production queue': '已进入出版队列',
  'email recorded': '邮件已记录',
  'On hold': '暂缓',
  'Assign editor': '分配编辑',
  'Remind author': '提醒作者',
  'Review response': '查看返修回复',
}))
  words[k] ??= v;
// 带数字、日期或姓名的文字按规则翻译。
const labelRules = [
  [/^(\d+) journals?$/, '$1 本期刊'],
  [/^(\d+) articles?$/, '$1 篇论文'],
  [/^Volume (\d+), Issue (\d+)$/, '第 $1 卷第 $2 期'],
  [/^Volume (\d+)$/, '第 $1 卷'],
  [/^© The authors (\d{4}) ·$/, '© 作者 $1 ·'],
  [/^Last updated ([^·]+)$/, '更新于 $1'],
  [/^(\d+) of (\d+) reports$/, '$1 / $2 份意见'],
  [/^(\d+) reports?$/, '$1 份意见'],
  [/^Round V(\d+)$/, '第 $1 轮（V$1）'],
  [/^V(\d+) submitted$/, 'V$1 已提交'],
  [/^Activity log \((\d+)\)$/, '活动记录（$1）'],
  [/^Signed in as ([^·]+)$/, '当前账号：$1'],
  [/^(.+) \(you\)$/, '$1（我）'],
  [/^Default: (\d+) days$/, '默认 $1 天'],
  [/^Reviewer (\d+)$/, '专家 $1'],
  [/^Decision: ([^·]+)$/, (m, x) => '决定：' + (words[x] || x)],
  [/^Submitted articles \((\d+)\)$/, '历次投稿（$1）'],
  [/^report submitted ([^·]+)$/, '报告提交于 $1'],
  [/^Report submitted ([^·]+)$/, '报告提交于 $1'],
  [/^Review due ([^·]+)$/, '审稿期限 $1'],
  [/^Reply by ([^·]+)$/, '回复期限 $1'],
  [/^Due (\d[^·]*)$/, '截止 $1'],
  [/^asked for (\d+) more days: (.+)$/, '申请延期 $1 天：$2'],
  [/^resubmit by ([^·]+)$/, '请于 $1 前重交'],
  [/^(\d+) reopenings?$/, '重开 $1 次'],
  [/^Original report submitted ([^·]+)$/, '原报告提交于 $1'],
  [/^reopened ([^·]+) by ([^·]+)$/, '$2 于 $1 重开'],
  [/^Resubmitted ([^·]+)$/, '重交于 $1'],
  [/^(\d+) submitted reports?\. At least (\d+) independent reports are required for acceptance\.$/, '已提交 $1 份意见。录用至少需要 $2 份独立意见。'],
  [/^A reviewer submitted a report for (.+)\.$/, '专家已提交 $1 的评审意见。'],
  [/^I have checked this email belongs to (.+)\.$/, '已核实该邮箱属于 $1。'],
  [/^not offered: (.+) is an author$/, '不可选：$1 是该稿作者'],
  [/^(\d+) candidates? awaiting approval by the journal (?:are|is) not shown\.$/, '$1 位候选人待期刊批准，暂不显示。'],
  [/^No reply: remind after 48 h, close after (\d+) days\. Unless overridden, reports are due (\d+) days from acceptance\. Reminders: −7, −2 and due day\.$/, '未回复：48 小时后提醒，$1 天后关闭。未另设截止日时，评审意见在接受后 $2 天内提交；截止前 7 天、2 天及当天提醒。'],
  [/^Another person with the same name and a different email is stored separately: (.+)$/, '库中另有同名人员（邮箱不同），按不同人员保存：$1'],
  [/^Review reopened · (.+) can correct and resubmit$/, '已重开评审 · $1 可更正并重交'],
  [/^(\d+) invitations? recorded$/, '已记录 $1 份邀请'],
  [/^A reminder to (.+) was just sent\. It will not be sent twice\.$/, '刚已向 $1 发送提醒，不会重复发送。'],
  [/^Reminder recorded for ([^·]+)$/, '已记录对 $1 的提醒'],
  [/^Reviewer role enabled for (.+)$/, '已为 $1 开通审稿人身份'],
  [/^At least (\d+) reports are required to accept\.$/, '录用至少需要 $1 份评审意见。'],
  [/^Decision issued$/, '决定已签发'],
  [/^Files received$/, '已收到补交文件'],
];
function translateOne(s) {
  if (Object.hasOwn(words, s)) return words[s];
  for (const [re, to] of labelRules) if (re.test(s)) return s.replace(re, to);
  return null;
}
function translateLabel(t) {
  const core = t.trim();
  if (!core) return t;
  let out = translateOne(core);
  // 「稿号 · 状态 · 人名」这类组合文字：逐段翻译，内容段保持原文。
  if (out == null && core.includes(' · ')) {
    const parts = core.split(' · '),
      tr = parts.map((x) => (x.startsWith('· ') ? x : translateOne(x.trim()) ?? x));
    if (tr.some((x, i) => x !== parts[i])) out = tr.join(' · ');
  }
  if (out == null && core.startsWith('· ')) {
    const x = translateLabel(core.slice(2));
    if (x !== core.slice(2)) out = '· ' + x;
  }
  if (out != null) return t.replace(core, out);
  return t
    .replace(/^Report submitted /, '报告提交于 ')
    .replace('Review due ', '审稿期限 ')
    .replace('Reply by ', '回复期限 ')
    .replace('reminders at −7, −2 and due day', '提前 7 天、2 天及当天提醒')
    .replace('Cancelled automatically after two reviewers accepted', '两位专家接受后自动取消')
    .replace(/^Reviewer invitations ·/, '审稿邀请 ·')
    .replace(/^(\d+) of (\d+)$/, '$1 / $2')
    .replace(
      'Manual entries and submission authors share one pool, matched by email. Showing candidates with no journal specified and those from your journals:',
      '手动添加与投稿收录共用候选库，按邮箱去重。显示未指定期刊及以下期刊的候选人：',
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
  const item = (k) => link('info/' + k, esc(sitePages[k].title), '');
  const menu = (t, body) =>
    `<div class="pop-wrap">${btn('popover', esc(t) + ' ' + down, 'nav-toggle', 'aria-expanded="false"')}<div class="pop">${body}</div></div>`;
  const policyLinks = policyPages
    .filter((x) => !['ethics', 'review'].includes(x.slug))
    .map((x) => link('authors/' + x.slug, icon(x.ico, 16) + esc(x.title), ''))
    .join('');
  const m = brand.menu;
  const items =
    link('journals', esc(m.journals), '') +
    link('articles', esc(m.articles), '') +
    menu(
      m.authors,
      link('desk/author/guidelines', icon('BookOpenText', 16) + 'Author Guidelines', '') +
        policyLinks +
        '<hr class="pop-rule">' +
        link('submission', 'Submission center ' + jump, '') +
        btn('choose', 'Start a submission', ''),
    ) +
    link('authors/charges', esc(m.oa), '') +
    menu(m.services, siteMenus.services.map(item).join('')) +
    menu(m.collaborations, siteMenus.collaborations.map(item).join('')) +
    menu(m.about, siteMenus.about.map(item).join(''));
  const here = route[0] === 'journal' ? resolveJournal(route[1]).j : null;
  const submit =
    route[0] === 'journal'
      ? here?.open
        ? btn('start:' + here.id, 'Submit manuscript ' + jump, 'btn desktop')
        : ''
      : btn('choose', 'Submit manuscript ' + jump, 'btn desktop');
  return `<header class="site-head renewed"><div class="wrap between">${link('', mark, 'brand')}<div class="flex head-actions">${link('articles', icon('Search', 18) + '<span>Search</span>', 'utility')}${languageButton()}${link('submission', icon('UserRound', 18) + '<span>My submissions</span>', 'signin')}${submit}${btn('menu', icon('Menu', 23), 'iconbtn phone', 'aria-label="Navigation"')}</div></div><div class="site-row"><nav class="wrap" id="site-nav">${items}</nav></div></header>`;
}
function infoPage(id) {
  const page = sitePages[id] || sitePages.company;
  const links =
    id === 'policies'
      ? link('authors/review', 'Peer review process ' + arrow, 'btn') +
        link('authors/ethics', 'Publication ethics & policies ' + arrow, 'btn outline')
      : id === 'contact'
        ? link('submission', 'Contact editor ' + arrow, 'btn')
        : link('journals', 'Browse journals ' + arrow, 'btn');
  // 服务与合作页显示联系邮箱；只提供邮件联系，不含在线委托、下单或付款。
  const contact = page.email
    ? `<div class="contact-strip">${icon('Mail', 18)}<span>Contact <a class="link" href="mailto:${esc(page.email)}">${esc(page.email)}</a></span><a class="btn outline sm" href="mailto:${esc(page.email)}?subject=${encodeURIComponent(page.title)}">Email us</a></div>`
    : '';
  const cards = strategic.services.filter((s) => s.on);
  return `<main class="wrap inside">${crumb([[page.title]])}<div class="feature-copy"><div class="eyebrow">Meridian Scientific Press</div><h1>${esc(page.title)}</h1><h2>${esc(page.heading)}</h2><p>${esc(page.intro)}</p><div class="row">${links}</div>${contact}</div>${id === 'strategic' ? `<h2>Why Choose Us</h2><div class="values">${strategic.values.map((v) => `<div><span>${icon('Check', 16)} ${esc(v.title)}</span><p class="muted small">${esc(v.text)}</p></div>`).join('')}</div><h2>Service Content</h2><div class="services">${cards.map((c) => `<div><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p>${c.link ? siteLink(c.link, 'Learn more ' + arrow) : ''}</div>`).join('')}</div>` : ''}</main>`;
}
const scopeIncludes = (a, j) =>
  a.scope === 'All journals' ||
  a.scope === journals[j].name ||
  a.scope.split(/,\s*/).includes(journals[j].code);
accounts.push({
  name: 'Alex Kim',
  email: 'a.kim@example.org',
  role: 'Managing editor',
  scope: 'All journals',
  sys: 'sub',
  active: true,
});
function ruleFields(c) {
  const L = lang;
  return `<div class="two">${input(L('本轮累计延期上限（天）', 'Extension limit per round (days)'), 'extension', c.extension, '', 'type="number" min="1" max="42" required')}
 ${input(L('审稿链接在截止日后继续有效（天）', 'Review link stays valid after the due date (days)'), 'linkDays', c.linkDays, '', 'type="number" min="0" max="90" required')}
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
   L('候选库邀审资格（作者首次正式投稿后自动入库）', 'Inviting pool candidates (authors join after their first submission)'),
   'poolMode',
   [
     ['auto', L('入库即可邀审', 'Can be invited right away')],
     ['approval', L('入库后经管理人员批准才可邀审', 'Approval needed before inviting')],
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
    `<form class="stack" data-form="permissions" data-i="${i}"><h3>${esc(a.name)}</h3><div class="two"><div class="stack">${sysRoles()
      .map((v) => [v, roleNames[v]])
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
      )}</div></div><p class="callout">${inSub() ? lang('系统管理权限不包含阅读私稿、签发决定或发布文章。', 'System administration does not grant manuscript or publishing access.') : lang('官网账号不能进入投审稿系统。', 'Website accounts cannot sign in to the submission system.')}</p><button class="btn">${lang('保存权限', 'Save permissions')}</button></form>`,
  );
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
        record('action', 'Deactivated ' + a.name, adminName());
        render(false);
        break;
      }
      const options = accounts.filter(
        (o) =>
          o !== a &&
          o.active &&
          (o.roles || [o.role]).includes('Managing editor') &&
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
      if (!roles.length || (!codes.length && roles.some((v) => !['Platform administrator', 'System administrator'].includes(v)))) {
        feedback(lang('请选择角色与适用期刊。', 'Choose roles and journals.'));
        return true;
      }
      Object.assign(a, { roles, role: roles[0], scope: codes.join(', ') || 'Platform' });
      // 当前登录的编辑账号权限变化后，可见期刊随之更新。
      if (a === me()) applyEditor(editorIndex);
      record('action', 'Permissions updated: ' + a.name, adminName());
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
      record('action', 'Tasks transferred to ' + d.owner, adminName());
      render(false);
      break;
    default:
      return false;
  }
  return true;
}
