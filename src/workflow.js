// 统一用稿件和轮次关联任务。作者进度是允许作者看到的事件，不展示编辑日志。
const rulesFor = (s) => s.rules || cfg(s.j);
const countForDecision = (s) =>
  s.lastChoice === 'Minor revision' && !s.reviewers.length && s.rounds?.length
    ? new Set(s.rounds.at(-1).reports.map((r) => r.email || r.name)).size
    : reports(s);
const threshold = (s) => Math.max(2, +rulesFor(s).min);
const workDays = (n) => {
  let d = new Date();
  while (n) {
    d = addDays(d, 1);
    if (![0, 6].includes(d.getDay())) n--;
  }
  return d;
};
const allowedPapers = (p, all) => p.papers.filter((x) => all || editorJournals.includes(x.j));
const isDraft = (s) => ['Decision draft', 'Awaiting sign-off'].includes(s.status);
const canInvite = (s) =>
  !!s &&
  ['Initial check', 'In review', 'Revision received', 'Decision draft', 'Awaiting sign-off'].includes(
    s.status,
  ) &&
  editorJournals.includes(s.j);
const maySign = (s) =>
  actingEIC ||
  (rulesFor(s).signer === 'Authorized editors' &&
    !(s.choice === 'Accept' && countForDecision(s) < threshold(s)));
const section = (t, b, open = false) =>
  `<details class="section" ${open ? 'open' : ''}><summary>${t}</summary><div class="stack">${b}</div></details>`;
const selectField = (label, name, values, current, attrs = '') =>
  `<label class="field">${label}<select name="${name}" ${attrs}>${values.map((v) => (Array.isArray(v) ? opt(v[0], v[1], current) : opt(v, v, current))).join('')}</select></label>`;
const upload = (t, k, accept, multi = false, req = false) =>
  `<label class="field">${t}<input name="${k}" type="file" accept="${accept}" ${multi ? 'multiple' : ''} ${req ? 'required' : ''}></label>`;
const checkField = (text, key, required = false, checked = false) =>
  `<label class="check"><input type="checkbox" name="${key}" ${required ? 'required' : ''} ${checked ? 'checked' : ''}>${text}</label>`;
const reviewFiles = (d) =>
  [d.files.review, d.files.extra, ...(d.figures || []), ...(d.tables || [])].filter(Boolean);
for (const s of mine) s.authorHistory = [...(s.history || [])];
for (const s of submissions) {
  s.handler = s.authors === accounts[1].name ? accounts.at(-1).name : accounts[1].name;
  if (s.status !== 'Initial check') s.rules = { ...cfg(s.j) };
}
// 样例：部分稿件由 Alex Kim 负责，用于演示「我负责的」随当前编辑账号变化。
submissions[2].handler = submissions[6].handler = accounts.at(-1).name;
function validDecision(s) {
  const reject = (msg) => {
    feedback(msg);
    return false;
  };
  if (!s.choice || !canInvite(s)) return reject('Select an active manuscript and decision.');
  if (s.reviewers.some((r) => r.status === 'Reopened'))
    return reject('A reopened review is awaiting resubmission. Wait for it or cancel the reopening first.');
  if (s.choice === 'Accept' && countForDecision(s) < threshold(s) && (!s.exception || !s.reason.trim()))
    return reject('An exception requires a written reason and approval by the editor-in-chief.');

  if (
    !['Accept', 'Request files'].includes(s.choice) &&
    (s.reviewers.length || (s.v > 1 && s.lastChoice === 'Major revision')) &&
    countForDecision(s) < threshold(s) &&
    !(s.v > 1 && s.lastChoice === 'Minor revision')
  )
    return reject('Two independent reports are needed before an external-review decision.');
  return true;
}
function feedback(msg) {
  if (!dialog.open) return toast(msg);
  let e = $('.form-alert', dialog);
  if (!e) {
    e = document.createElement('div');
    e.className = 'form-alert callout amber';
    e.role = 'alert';
    $('.modal-body', dialog).prepend(e);
  }
  e.textContent = localized(route[0]) ? translateLabel(msg) : msg;
  dialog.scrollTop = 0;
}
function validateRegistration(f, d) {
  if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z0-9\s]).{8,}$/.test(d.pw)) {
    feedback('Use at least 8 characters with uppercase, lowercase, number and special character.');
    return false;
  }
  if (d.pw !== d.repeat) {
    feedback('Passwords do not match.');
    return false;
  }
  return true;
}
function verification(id, resend = false) {
  modal(
    'Verify your email',
    `<div class="stack"><p>${esc(pendingMe.email)}</p><div class="callout">${resend ? 'New demo link created.' : 'Registration complete.'} This offline demo does not send email. Use the button below to simulate a verification link valid for 24 hours.</div>${btn('verified:' + id, 'Open verification link (demo) ' + arrow)}<div class="between">${btn('again:' + id, 'Resend link (demo)', 'link')}${btn('authMode:' + id + ':register', 'Change email', 'link')}</div></div>`,
  );
}
function graphicFields(d = {}) {
  return `<div class="file-group stack"><h3>Figures & tables</h3><p class="muted">Upload individual files. Use high-resolution figures (at least 300 dpi) and number each caption.</p>${['figures', 'tables'].map((k, i) => upload(i ? 'Tables' : 'High-resolution figures', k, i ? '.xlsx,.docx,.csv,.pdf' : '.jpg,.jpeg,.png,.tif,.tiff,.pdf', true) + `<small class="muted">${(d[k] || []).map((f) => esc(f.name)).join(' · ')}</small>`).join('')}${area('Numbers and captions', 'captions', d.captions, 'Figure 1. …   Table 1. …')}</div>`;
}
function preferences(d) {
  return section(
    'Reviewer preferences (optional)',
    `<p class="muted">Suggest or exclude up to two people per group. Names, affiliations and email addresses are only visible to editors.</p>${area('Suggested reviewers', 'suggested', d.suggested, 'One person per line', 'rows="2"')}${area('Reviewers to exclude and reasons', 'excluded', d.excluded, 'One person per line', 'rows="2"')}`,
    !!(d.excluded || d.suggested),
  );
}
function filesValid(d) {
  const max = +cfg(d.j).maxSize || 50;
  if (
    [...Object.values(d.files), ...(d.figures || []), ...(d.tables || [])].some((f) => f.size > max * 1048576)
  ) {
    toast('Each file must be no larger than ' + max + ' MB.');
    return false;
  }
  if (
    d.files.main &&
    !cfg(d.j).formats.toLowerCase().includes(d.files.main.name.split('.').pop().toLowerCase())
  ) {
    toast('Allowed manuscript formats: ' + cfg(d.j).formats);
    return false;
  }
  if (d.files.review && !/\.pdf$/i.test(d.files.review.name)) {
    toast('Select a PDF for review.');
    return false;
  }
  if ((d.figures?.length || d.tables?.length) && !d.captions?.trim()) {
    toast('Enter the figure and table numbers and captions.');
    return false;
  }
  return true;
}
function submissionReview(d) {
  const rows = [
    ['Journal & type', [journals[d.j]?.name, d.type, d.source, d.special && 'Special issue · ' + d.special]],
    ['Manuscript', [d.title, d.abstract, d.keys, d.suggested, d.excluded]],
    [
      'Authors',
      d.people
        .map((p, i) =>
          [
            p.name,
            p.aff,
            p.email,
            p.phone,
            p.orcid,
            p.field && 'Research area · ' + p.field,
            d.corr === i ? 'Corresponding author' + (p.address ? ' · ' + p.address : '') : '',
          ]
            .filter(Boolean)
            .join(' · '),
        )
        .concat(d.fund),
    ],
    [
      'Files',
      [...Object.values(d.files), ...(d.figures || []), ...(d.tables || [])]
        .map((f) => f.name)
        .concat(d.captions),
    ],
    [
      'Declarations',
      [d.ethicsNo, d.trialNo, d.ai, ...declarations.filter(([k]) => d.decl.includes(k)).map(([, t]) => t)],
    ],
  ];
  return (
    rows
      .map(
        ([label, lines], i) =>
          `<section class="recap"><div class="between"><h4>${label}</h4>${btn('editStep:' + i, 'Edit', 'link')}</div>${lines
            .filter(Boolean)
            .map((t) => `<p>${esc(t)}</p>`)
            .join('')}</section>`,
      )
      .join('') +
    btn('reviewPDF', icon('Eye') + ' Preview review PDF', 'btn outline') +
    selectField(
      'Preprint preference (record only, no external posting)',
      'preprint',
      ['Do not share as a preprint', 'All authors agree to preprint sharing'],
      d.preprint,
    ) +
    checkField('I have checked the review copy, author details and declarations.', 'verifiedDetails', true)
  );
}
function authorState(s) {
  const text = {
    Accepted: 'Accepted for publication. Track your invoice and proof in Billing & proofs.',
    Published: 'The article is now available on the journal website.',
    Withdrawn: 'The editorial office has closed this submission.',
    Rejected: 'The editorial decision has been issued.',
  };
  return (
    '<p>' +
    (text[s.status] ||
      'Your manuscript is with the editorial office. You will receive a message when the next step is ready.') +
    '</p>'
  );
}
function authorSchedule(s) {
  return `<div class="progress-line">${['Submitted', s.v > 1 ? 'Revision V' + s.v : 'Technical check', s.status].map((t) => `<span>${icon('CircleCheck', 15)} ${esc(t)}</span>`).join('')}</div>${s.versions?.length ? section('Submission history', s.versions.map((v) => `<p>V${v.v} · ${esc(v.files.map((f) => f.name).join(', ') || 'Original submission')}</p>`).join('')) : ''}`;
}
// —— 编辑端分类：处理结果与当前进度为两个维度，可叠加（如「录用 + 已发表」）。撤稿申请待处理与已撤稿分开 ——
let assignedOnly = false;
const listQuery = { invitations: '', decisions: '', process: '' };
const resultFilter = { decisions: 'drafts', process: '' },
  progressFilter = { decisions: '', process: '' };
const resultOpts = [
  ['', 'All results'],
  ['drafts', 'Decision drafts'],
  ['accepted', 'Accepted'],
  ['rejected', 'Rejected'],
  ['withdrawn', 'Withdrawn'],
];
const stages = [
  ['', 'All stages'],
  ['initial', 'Initial check'],
  ['review', 'In review'],
  ['revision', 'Revision'],
  ['withdrawal', 'Withdrawal requested'],
  ['production', 'Production'],
  ['paid', 'Paid'],
  ['proofed', 'Proofed'],
  ['published', 'Published'],
];
const liveProduction = (s) => production.find((p) => p.id === s.id && !p.closed);
function resultMatch(s, k) {
  const p = liveProduction(s);
  switch (k) {
    case 'drafts':
      return isDraft(s);
    case 'accepted':
      return ['Accepted', 'Published'].includes(s.status) || !!p;
    case 'rejected':
      return s.status === 'Rejected';
    case 'withdrawn':
      return s.status === 'Withdrawn';
    default:
      return true;
  }
}
function stageMatch(s, k) {
  const p = liveProduction(s);
  switch (k) {
    case 'initial':
      return s.status === 'Initial check';
    case 'review':
      return ['In review', 'Revision received', 'Decision draft', 'Awaiting sign-off'].includes(s.status) && !p;
    case 'revision':
      return ['Revision required', 'Files requested'].includes(s.status);
    case 'withdrawal':
      return s.status === 'Withdrawal requested';
    case 'production':
      return !!p && !p.published;
    case 'paid':
      return !!p && ['Paid', 'Waived'].includes(p.bill?.status);
    case 'proofed':
      return p?.proof === 'Approved';
    case 'published':
      return s.status === 'Published' || !!p?.published;
    default:
      return true;
  }
}
// 检索范围：稿号、标题、作者姓名（含投稿时填写的全部作者）。
const matchQuery = (s, q) =>
  !q.trim() ||
  [s.id, s.title, s.authors, ...(s.people || []).map((p) => p.name)].join(' ').toLowerCase().includes(q.trim().toLowerCase());
const filterBox = (kind) =>
  `<label class="find wide-find">${icon('Search')}<input type="search" id="record-filter" placeholder="${kind === 'members' ? 'Search by name, institution or role' : 'Search by manuscript ID or title'}" aria-label="Search ${kind}"></label>`;
const listSearch = (kind) =>
  `<label class="find wide-find">${icon('Search')}<input type="search" id="list-q" data-list="${kind}" value="${esc(listQuery[kind])}" placeholder="Search by manuscript ID, title or author" aria-label="Search ${kind}"></label>`;
function scoped(kind) {
  return submissions
    .map((s, i) => ({ s, i }))
    .filter(
      ({ s }) =>
        editorJournals.includes(s.j) &&
        matchQuery(s, listQuery[kind]) &&
        (kind !== 'process' || !assignedOnly || s.handler === me().name),
    );
}
function chipRow(kind, dim, opts, current, base) {
  return `<div class="chip-row"><b>${dim === 'result' ? 'Decision result' : 'Current stage'}</b>${opts
    .map(([k, t]) => {
      const n = base.filter(({ s }) => (dim === 'result' ? resultMatch(s, k) : stageMatch(s, k))).length;
      return btn('lf:' + kind + ':' + dim + ':' + k, `${t} <span>${n}</span>`, 'chip ' + (k === current ? 'on' : ''));
    })
    .join('')}</div>`;
}
function filteredList(kind) {
  const base = scoped(kind);
  return {
    base,
    list: base.filter(({ s }) => resultMatch(s, resultFilter[kind]) && stageMatch(s, progressFilter[kind])),
  };
}
const queueShortcuts = () =>
  `<div class="quick-filter">${[
    ['result', 'accepted', 'Accepted'],
    ['stage', 'paid', 'Paid'],
    ['stage', 'proofed', 'Proofed'],
    ['stage', 'published', 'Published'],
    ['stage', 'withdrawal', 'Withdrawal requested'],
    ['result', 'withdrawn', 'Withdrawn'],
  ]
    .map(([dim, k, t]) => btn('process:' + dim + ':' + k, t + ' ' + icon('ArrowUpRight', 14), 'link'))
    .join('')}</div>`;
function decisionList() {
  return filteredList('decisions').list;
}
// 搜索框之外的可刷新区域：输入时只重绘这里，光标不丢失。
function listRegion(kind) {
  if (kind === 'invitations') {
    const rows = scoped('invitations').filter(({ s }) => s.reviewers.length);
    return `<div class="panel stack">${
      rows
        .map(
          ({ s, i }) =>
            `<div class="between inv-row"><div class="grow"><p class="muted">${esc(s.id)} · ${reports(s)} of ${need(s)} reports · ${esc(s.authors)}</p><h3>${esc(s.title)}</h3><div class="row">${s.reviewers.map((r) => `<span class="small">${esc(r.name)} ${status(r.status)}</span>`).join('')}</div></div>${btn('select:' + i, 'Manage ' + arrow, 'btn outline sm')}</div>`,
        )
        .join('') || `<p>${listQuery.invitations ? 'No matches' : 'No outstanding invitations.'}</p>`
    }</div>`;
  }
  const { base, list } = filteredList(kind);
  const chips =
    chipRow(kind, 'result', resultOpts, resultFilter[kind], base.filter(({ s }) => stageMatch(s, progressFilter[kind]))) +
    chipRow(kind, 'stage', stages, progressFilter[kind], base.filter(({ s }) => resultMatch(s, resultFilter[kind])));
  if (kind === 'decisions')
    return `${chips}<div class="panel stack">${
      list
        .map(
          ({ s, i }) =>
            `<div class="between"><div class="grow"><p class="muted">${esc(s.id)} · ${reports(s)} reports · ${esc(s.choice || s.status)}${s.exception ? ' · exception requested' : ''} · ${esc(s.authors)}</p><h3>${esc(s.title)}</h3></div>${status(s.status)}<div class="actions desktop">${!isDraft(s) ? btn('details:' + i, 'View record', 'btn sm outline') : btn('decision:' + i, 'Edit draft', 'btn outline sm')}${isDraft(s) ? btn('letter:' + i, 'Preview letter', 'btn outline sm') + btn('issue:' + i, icon('BadgeCheck', 15) + ' Sign & issue', 'btn sm', maySign(s) && s.choice ? '' : 'disabled title="Switch to editor-in-chief to sign"') : ''}</div></div>`,
        )
        .join('') || '<p>No matching manuscripts</p>'
    }</div>`;
  return `${chips}<div class="ledger panel"><div class="ledger-row head"><span>Manuscript</span><span>Editorial stage</span><span>Invoice</span><span>Proof</span><span>Publication</span></div><div>${
    list
      .sort((a, b) => Number(!!linkedProduction(b.s)) - Number(!!linkedProduction(a.s)))
      .map(({ s, i }) => {
        const p = liveProduction(s);
        return `<button class="ledger-row ${mobile() ? 'compact' : ''}" data-act="details:${i}"><span><small>${esc(s.id)} · V${s.v} · ${esc(s.authors)}</small><strong>${esc(s.title)}</strong><small>${esc(s.handler || 'Unassigned')}${s.handler === me().name ? ' (you)' : ''} · ${esc(s.date)}</small></span><span>${status(s.status)}</span><span>${esc(p?.bill?.status || '—')}</span><span>${esc(p?.proof || '—')}</span><span>${esc(p?.published ? 'Published' : p?.held ? 'On hold' : p ? 'Production' : '—')}</span></button>`;
      })
      .join('') || empty('No matching manuscripts')
  }</div></div>`;
}
function processPage() {
  return (
    workTitle(
      'Process manuscripts',
      btn('assigned', icon('UserRound', 16) + (assignedOnly ? 'Show all' : 'Assigned to me'), 'btn outline' + (assignedOnly ? ' on-state' : '')),
      `Signed in as ${esc(me().name)} · ${assignedOnly ? 'showing manuscripts you handle' : 'showing all manuscripts in your journals'}`,
    ) +
    listSearch('process') +
    `<div id="list-region">${listRegion('process')}</div>`
  );
}
function roundPanel(s) {
  return (s.rounds || [])
    .concat([{ v: s.v, reports: s.reviewers.filter((r) => r.status === 'Submitted') }])
    .map((x) =>
      x.reports.length
        ? section(
            `Round V${x.v} · ${x.reports.length} reports`,
            x.reports
              .map(
                (r, k) =>
                  `<article class="recap"><h4>Reviewer ${k + 1} · ${esc(r.recommendation || 'Review report')}</h4><p>${esc([r.rating, r.impact, r.originality, r.english, r.again].filter(Boolean).join(' · '))}</p><p><b>To the author</b> · ${esc(r.publicNote)}</p><p><b>Confidential</b> · ${esc(r.privateNote || 'None')}</p>${r.attachment?.size ? btn('annotation:' + submissions.indexOf(s) + ':' + x.v + ':' + k, icon('Download') + ' ' + esc(r.attachment.name), 'link') : ''}${r.revisions?.length ? `<p class="badge amber">Corrected report</p>${revisionTrail(r)}` : ''}</article>`,
              )
              .join(''),
          )
        : '',
    )
    .join('');
}
function editorSections(s, i) {
  const j = s.submission;
  return `<p class="muted">Handling editor · ${esc(s.handler || 'Unassigned')}</p><div class="row desktop">${canInvite(s) ? btn('assignEditor:' + i, 'Assign editor', 'link') : ''}${s.status === 'Files requested' ? btn('requestAgain:' + i, 'Remind author', 'btn outline sm') : ''}${s.status === 'Revision received' ? btn('decision:' + i, 'Review response', 'btn outline sm') : ''}</div>
 ${j ? section('Submission details', `<p class="muted small">Source · ${esc(s.source || 'Direct submission')}${s.special ? ' · Special issue · ' + esc(s.special) : ''}</p><p>${esc(j.abstract)}</p><p>Funding · ${esc(j.fund || '—')}</p><p>Suggested · ${esc(j.suggested || '—')}</p><p>Excluded · ${esc(j.excluded || '—')}</p><p>${esc([j.ethicsNo, j.trialNo, j.ai].filter(Boolean).join(' · '))}</p>`) : ''}
 ${editorFiles(s, i)}
 ${section('Reviewer invitations · ' + s.reviewers.length, s.reviewers.map((r, k) => personRow(r, k)).join('') || '<p>No invitations sent.</p>', s.status === 'In review')}
 ${roundPanel(s)}${s.letters?.length ? section('Decision history', s.letters.map((l) => `<p><b>${esc(l.type)} · ${esc(l.date)}</b><br>${esc(l.text)}</p>`).join('')) : ''}`;
}
function editFiles(s) {
  return [
    ...Object.values(s.submission?.files || {}),
    ...(s.versions || []).flatMap((v) => [...v.files, v.tracked]),
    s.authorNote?.upload,
  ]
    .filter(Boolean)
    .filter((x, i, a) => a.indexOf(x) === i);
}
function editorFiles(s, i) {
  let files = editFiles(s);
  return files.length
    ? section(
        'Manuscript files',
        files
          .map((f, k) => btn('edfile:' + i + ':' + k, icon('Download', 15) + esc(f.name), 'link'))
          .join(''),
      )
    : '';
}
// 编委：使用管理端维护的编委资料（含真实邀审邮箱）。邀审时排除该编委本人署名的稿件。
const boardMembers = (j) => journals[j].members || [];
const stripTitle = (n) => String(n || '').toLowerCase().replace(/^(dr|professor|prof)\.?\s+/, '').trim();
const authoredBy = (s, m) =>
  (m.email && (s.people || []).some((a) => normEmail(a.email) === normEmail(m.email))) ||
  s.authors.split(/,\s*/).some((x) => stripTitle(x) === stripTitle(m.name));
let boardJ = 1;
function boardPage() {
  const options = live().filter((j) => editorJournals.includes(j.id));
  if (!options.some((j) => j.id === boardJ)) boardJ = options[0]?.id;
  if (boardJ == null) return empty('No journals');
  return (
    workTitle('Editorial board', '', 'Invitations go to the email held in the board record. Manuscripts the member authored are not offered.') +
    `<div class="queue-filter"><select id="board-j">${options.map((j) => opt(j.id, j.name, boardJ)).join('')}</select>${filterBox('members')}</div><div class="paper-list searchable">${
      boardMembers(boardJ)
        .map(
          (m, i) =>
            `<div class="between"><div class="grow"><small>${esc(m.role)}</small><h3>${esc(m.name)}</h3><p class="muted">${esc([m.org, m.country].filter(Boolean).join(' · '))}</p><p class="small ${m.email ? 'muted' : 'warn-text'}">${m.email ? icon('Mail', 14) + ' ' + esc(m.email) : 'No email on record · add one in Admin › Journals before inviting'}</p></div>${btn('boardMember:' + i, 'Invite to review ' + arrow, 'btn outline sm', m.email ? '' : 'disabled')}</div>`,
        )
        .join('') || '<p>No board members recorded.</p>'
    }</div>`
  );
}
function boardForm(i) {
  const m = boardMembers(boardJ)[i];
  if (!m?.email) return toast('Add an email for this member first.');
  const open = submissions.filter((s) => s.j === boardJ && canInvite(s));
  const own = open.filter((s) => authoredBy(s, m)),
    invited = open.filter((s) => !own.includes(s) && s.reviewers.some((r) => normEmail(r.email) === normEmail(m.email) && !closedReview.includes(r.status))),
    ok = open.filter((s) => !own.includes(s) && !invited.includes(s));
  modal(
    esc(m.name),
    `<form class="stack" data-form="boardInvite" data-i="${i}"><p>${esc([m.role, m.org, m.country].filter(Boolean).join(' · '))}</p><div class="callout">${icon('Mail', 15)} Invitation email · <b>${esc(m.email)}</b><br><span class="small">From the board record. The reviewer workspace opens when this email accepts.</span></div>${selectField('Manuscript', 'ms', [['', ok.length ? 'Select a manuscript' : 'No manuscripts available'], ...ok.map((s) => [submissions.indexOf(s), s.id + ' · ' + s.title])], '', 'required')}${
      own.length || invited.length
        ? `<div class="muted small">${own.map((s) => `<p>${icon('Ban', 14)} ${esc(s.id)} · not offered: ${esc(m.name)} is an author</p>`).join('')}${invited.map((s) => `<p>${icon('Clock3', 14)} ${esc(s.id)} · already invited</p>`).join('')}</div>`
        : ''
    }${checkField('I have checked this email belongs to ' + m.name + '.', 'verified', true)}<button class="btn" ${ok.length ? '' : 'disabled'}>Continue to invitation ${arrow}</button></form>`,
  );
}
const eligible = (s, p) =>
  !(s.people || []).some((a) => a.email.toLowerCase() === p.email.toLowerCase()) &&
  !s.authors
    .toLowerCase()
    .split(/,\s*/)
    .some((x) => x.trim() === p.name.toLowerCase().replace(/^(dr|professor)\.?\s+/, '')) &&
  !s.reviewers.some(
    (r) => !closedReview.includes(r.status) && (r.email ? r.email === p.email : r.name === p.name),
  );
function openInvitation(s, member) {
  if (!canInvite(s)) return;
  const c = rulesFor(s),
    reply = addDays(new Date(), +c.reply),
    period = s.v > 1 ? 10 : +c.review;
  const all = editorPool().filter((p) => eligible(s, p)),
    elig = all.filter((p) => !p.pending),
    held = all.length - elig.length;
  modal(
    'Invite reviewers',
    `<form class="stack" data-form="invite"><p><b>${esc(s.id)}</b> · ${esc(s.title)}</p><div class="callout">Invite a group together. After two accept, remaining invitations close. You can invite additional reviewers later.</div>
 <p class="muted small">Recommended initial shortlist: four or more candidates. Verify the editor-in-chief’s approval before sending.</p>${s.submission?.excluded ? `<p>Excluded: ${esc(s.submission.excluded)}</p>` : ''}
 ${section('Add an external reviewer', `<div class="two">${input('Full name', 'person', member?.name)}${input('Email', 'email', member?.email, '', 'type="email"')}</div>${input('Institution', 'org', member?.org)}`, !!member)}
 <label class="find wide-find">${icon('Search', 16)}<input type="search" id="invite-search" placeholder="Search expertise, paper titles or names"></label>
 ${held ? `<p class="muted small">${held} candidate${held > 1 ? 's' : ''} awaiting approval by the journal are not shown.</p>` : ''}<fieldset class="pick-list">${elig
   .map(
     (p) =>
       `<label class="check"><input type="checkbox" name="who" value="${pool.indexOf(p)}"><span><b>${esc(p.name)}</b> · ${esc(p.org)}<small hidden>${esc(
         allowedPapers(p, false)
           .map((x) => x.title + ' ' + x.keys)
           .join(' '),
       )}</small><br><small>${esc(p.field)}</small></span></label>`,
   )
   .join('')}</fieldset>
 <div class="two">${input('Reply by', 'reply', iso(reply), '', 'type="date" required')}${input('Review due (override)', 'due', '', 'Default: ' + period + ' days', 'type="date"')}</div>
 <p class="muted small">No reply: remind after 48 h, close after ${c.reply} days. Unless overridden, reports are due ${period} days from acceptance. Reminders: −7, −2 and due day.</p>
 ${input('Selection rationale', 'reason', '', 'Research expertise or reason for additional review')}
 ${checkField('Conflicts checked and reviewer list approved for this round.', 'verified', true)}
 <div class="actions end">${btn('close', 'Cancel', 'btn outline')}<button class="btn">Send invitations</button></div></form>`,
    true,
  );
}
function sendInvites(f, fd, d) {
  const s = submissions[selected];
  if (!canInvite(s)) return;
  const group = fd.getAll('who').map((k) => pool[k]);
  if (d.email || d.person || d.org) {
    if (!d.email || !d.person.trim() || !d.org.trim())
      return feedback('Enter name, email and institution for the new reviewer.');
    group.push({ name: d.person.trim(), org: d.org.trim(), email: d.email.toLowerCase() });
  }
  if (!group.length) return feedback('Select or enter at least one person.');
  if (group.some((p) => !eligible(s, p)) || new Set(group.map((p) => p.email)).size !== group.length)
    return feedback('Check for an author, duplicate or existing invitation.');
  if (d.reply < iso(new Date()) || (d.due && d.reply >= d.due))
    return feedback('Check the reply date and review deadline.');
  s.rules ??= { ...cfg(s.j) };
  for (const p of group) {
    const r = {
      name: p.name,
      email: p.email,
      org: p.org,
      date: fmt(new Date(d.reply + 'T12:00')),
      deadline: d.due,
      status: 'Invited',
      reminders: [],
      reason: d.reason,
      invitedAt: Date.now(),
      requested: stamp(),
    };
    s.reviewers.push(r);
    tasks.push({
      s,
      r,
      id: s.id,
      j: s.j,
      title: s.title,
      person: r.name,
      authors: s.authors,
      org: s.people?.map((p) => p.aff).join('; ') || 'Westbridge University',
      reply: r.date,
      date: actualDeadline(s, r),
      v: s.v,
      status: 'Invited',
      email: r.email,
      source: d.source || '',
    });
    taskToken(tasks.at(-1));
    record('email', 'EMAIL_REVIEW_INVITE · ' + s.id, r.email);
  }
  syncMs(s.id, { status: 'In review' }, 'Peer review started');
  syncMs(s.id, {}, 'Invited ' + group.map((p) => p.name).join(', ') + ' · ' + d.reason);
  queueStatus = '';
  render(false);
  toast(group.length + (group.length === 1 ? ' invitation' : ' invitations') + ' recorded · Demo only');
}
function actualDeadline(s, r) {
  return fmt(
    r.deadline ? new Date(r.deadline + 'T12:00') : addDays(new Date(), s.v > 1 ? 10 : +rulesFor(s).review),
  );
}
function updateReview(r, patch) {
  Object.assign(r, patch);
  const t = tasks.find((t) => t.r === r);
  if (t) Object.assign(t, patch);
}
function updateTask(t, patch) {
  Object.assign(t, patch);
  if (t.r) Object.assign(t.r, patch);
}
function acceptTask(t) {
  updateTask(t, { status: 'Accepted', date: t.r ? actualDeadline(t.s, t.r) : t.date });
  if (t.s) autoCancel(t.s);
}
function extensionLimit(t) {
  return Math.max(0, +(t.s ? rulesFor(t.s) : cfg(t.j)).extension - (t.extended || 0));
}
function requestExtension(t) {
  const limit = extensionLimit(t);
  modal(
    'Request an extension',
    `<form data-form="ext" class="stack">${input('Extra days', 'days', Math.min(7, limit), '', `type="number" min="1" max="${limit}" required`)}<div class="row">${[
      3, 5, 7, 14, 28, 42,
    ]
      .filter((n) => n <= limit)
      .map((n) => btn('days:' + n, n + ' days', 'btn sm outline'))
      .join(
        '',
      )}</div><p class="muted">Choose a preset or enter a custom duration. Up to ${limit} more days in this round.</p>${area('Reason', 'reason', '', '', 'required')}<button class="btn">Send request</button></form>`,
  );
}
function extendForm(s, r, i) {
  const max = +rulesFor(s).extension - (r.extended || 0);
  if (max <= 0) return toast('Extension limit reached.');
  modal(
    'Extend deadline',
    `<form class="stack" data-form="extend" data-i="${i}">${input('Extra days', 'days', Math.min(max, 7), '', `type="number" min="1" max="${max}" required`)}<button class="btn">Extend deadline</button></form>`,
  );
}
function structuredReview(t) {
  return `<h2>Review checklist</h2><div class="two">${[
    ['Quality', 'quality', ['Yes', 'No']],
    ['Original contribution', 'originality', ['Yes', 'No']],
    ['Impact (1–5)', 'impact', [1, 2, 3, 4, 5]],
    ['English', 'english', ['Clear', 'Minor edits', 'Major edits']],
    ['Overall rating', 'rating', ['Good', 'Excellent', 'Fair', 'Poor']],
    ['Review a revision?', 'again', ['Yes', 'No']],
  ]
    .map(([l, k, o]) => selectField(l, k, o, t[k] ?? (k === 'impact' ? 3 : o[0])))
    .join(
      '',
    )}</div>${section('Other recommendations (optional)', input('Suggested journal for transfer', 'transfer', t.transfer) + input('Co-reviewer name', 'co', t.co) + input('Co-reviewer email', 'coemail', t.coemail, '', 'type="email"'))}`;
}
function reviewDownloads(t) {
  const files = t.s?.versions?.at(-1)?.files || [];
  return (
    btn('taskFile:view', icon('BookOpen') + ' View manuscript', 'btn outline block') +
    btn('taskFile:download', icon('Download') + ' Download manuscript', 'btn block') +
    `<div class="stack"><h4>Review attachments</h4>${(files.length ? files.slice(1) : [{ name: 'Supporting notes · sample.pdf' }]).map((f, i) => btn('taskFile:' + (i + 1), icon('Download', 15) + esc(f.name), 'link file-name')).join('') || '<small>No additional files.</small>'}</div>`
  );
}
function showFile(f, view = false) {
  if (!f) return;
  if (view) {
    const url = URL.createObjectURL(f);
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 100000);
  } else saveFile(f, f.name || 'sample.pdf');
}
function storeReview(form) {
  const t = tasks[reviewIndex],
    d = Object.fromEntries(new FormData(form));
  if (!d.attachment?.size) delete d.attachment;
  Object.assign(t, d);
}
function reviewSummary(t) {
  modal(
    'Review confirmation',
    `<div class="stack"><h3>${esc(t.title)}</h3>${orderReviews(t)}<p>${esc(t.recommendation)} · ${esc(t.rating)} · Impact ${esc(t.impact)}/5</p><b>Comments to the author</b><p>${esc(t.publicNote)}</p><div class="callout">Confidential · editor only<br>${esc(t.privateNote || 'None')}</div><p class="muted">${esc(t.attachment?.name || 'No attachment')} · Submitted reports are locked.</p><div class="actions end">${btn('close', 'Make changes', 'btn outline')}${btn('lockReview', 'Confirm & submit review')}</div></div>`,
  );
}
function completeTask(t) {
  if (!['Accepted', 'Reopened'].includes(t.status) || (t.r && (!canInvite(t.s) || t.s.v !== t.v))) return false;
  const corrected = t.status === 'Reopened';
  const {
    publicNote,
    privateNote,
    recommendation,
    rating,
    impact,
    english,
    originality,
    again,
    attachment,
    quality,
    co,
    coemail,
    transfer,
  } = t;
  updateTask(t, {
    status: 'Submitted',
    date: today(),
    publicNote,
    privateNote,
    recommendation,
    rating,
    impact,
    english,
    originality,
    again,
    attachment,
    quality,
    co,
    coemail,
    transfer,
  });
  if (corrected) updateTask(t, { resubmittedAt: today(), reopenReason: '' });
  if (t.s) syncMs(t.id, {}, (corrected ? 'Corrected report resubmitted for V' : 'Report received for V') + t.v);
  return true;
}
