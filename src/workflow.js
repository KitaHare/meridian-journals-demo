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
function validDecision(s) {
  const reject = (msg) => {
    feedback(msg);
    return false;
  };
  if (!s.choice || !canInvite(s)) return reject('Select an active manuscript and decision.');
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
  e.textContent = msg;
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
    ['Journal & type', [journals[d.j]?.name, d.type]],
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
            d.corr === i ? 'Corresponding author · ' + p.address : '',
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
let processFilter = '',
  decisionFilter = 'Drafts',
  assignedOnly = false;
const filters = [
  'All',
  'In review',
  'Accepted',
  'Rejected',
  'Withdrawn',
  'Production',
  'Paid',
  'Proofed',
  'Published',
];
const filterBox = (kind) =>
  `<label class="find wide-find">${icon('Search')}<input type="search" id="record-filter" placeholder="${kind === 'members' ? 'Search by name, institution or role' : 'Search by manuscript ID or title'}" aria-label="Search ${kind}"></label>`;
function stageMatches(s, k) {
  const p = production.find((p) => p.id === s.id && !p.closed);
  return (
    !k ||
    k === 'All' ||
    (k === 'Drafts'
      ? isDraft(s)
      : k === 'Paid'
        ? p?.bill?.status === 'Paid'
        : k === 'Proofed'
          ? p?.proof === 'Approved'
          : k === 'Production'
            ? p && !p.published
            : k === 'Accepted'
              ? p || s.status === 'Accepted'
              : s.status === k)
  );
}
function filterTabs(cmd, opts, current) {
  return `<div class="tabs stage-tabs">${opts.map((t) => btn(cmd + ':' + t, t, t === current ? 'on' : '')).join('')}</div>`;
}
const queueShortcuts = () =>
  `<div class="quick-filter">${['Accepted', 'Paid', 'Proofed', 'Published', 'Withdrawn'].map((k) => btn('process:' + k, k + ' ' + icon('ArrowUpRight', 14), 'link')).join('')}</div>`;
function decisionList() {
  return submissions
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => editorJournals.includes(s.j) && stageMatches(s, decisionFilter));
}
function decisionTools() {
  return filterBox('decisions') + filterTabs('decTab', ['Drafts', ...filters], decisionFilter);
}
function processPage() {
  const list = submissions
    .filter(
      (s) =>
        editorJournals.includes(s.j) &&
        stageMatches(s, processFilter) &&
        (!assignedOnly || s.handler === accounts[1].name),
    )
    .sort((a, b) => Number(!!linkedProduction(b)) - Number(!!linkedProduction(a)));
  return (
    workTitle(
      'Process manuscripts',
      btn('assigned', icon('UserRound', 16) + (assignedOnly ? 'Show all' : 'Assigned to me'), 'btn outline'),
    ) +
    filterBox('manuscripts') +
    filterTabs('procTab', filters, processFilter || 'All') +
    `<div class="ledger panel"><div class="ledger-row head"><span>Manuscript</span><span>Editorial stage</span><span>Invoice</span><span>Proof</span><span>Publication</span></div><div class="searchable">${
      list
        .map((s) => {
          const p = production.find((p) => p.id === s.id && !p.closed);
          return `<button class="ledger-row" data-act="details:${submissions.indexOf(s)}"><span><small>${esc(s.id)} · V${s.v}</small><strong>${esc(s.title)}</strong><small>${esc(s.handler || 'Unassigned')} · ${esc(s.date)}</small></span><span>${status(s.status === 'Published' ? 'Accepted' : s.status)}</span><span>${esc(p?.bill?.status || '—')}</span><span>${esc(p?.proof || '—')}</span><span>${esc(p?.published ? 'Published' : p?.held ? 'On hold' : p ? 'Production' : '—')}</span></button>`;
        })
        .join('') || empty('No matching manuscripts')
    }</div></div>`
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
                  `<article class="recap"><h4>Reviewer ${k + 1} · ${esc(r.recommendation || 'Review report')}</h4><p>${esc([r.rating, r.impact, r.originality, r.english, r.again].filter(Boolean).join(' · '))}</p><p><b>To the author</b> · ${esc(r.publicNote)}</p><p><b>Confidential</b> · ${esc(r.privateNote || 'None')}</p>${r.attachment?.size ? btn('annotation:' + submissions.indexOf(s) + ':' + x.v + ':' + k, icon('Download') + ' ' + esc(r.attachment.name), 'link') : ''}</article>`,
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
 ${j ? section('Submission details', `<p>${esc(j.abstract)}</p><p>Funding · ${esc(j.fund || '—')}</p><p>Suggested · ${esc(j.suggested || '—')}</p><p>Excluded · ${esc(j.excluded || '—')}</p><p>${esc([j.ethicsNo, j.trialNo, j.ai].filter(Boolean).join(' · '))}</p>`) : ''}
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
function boardMembers(j) {
  return (journals[j].board ?? defaultBoard)
    .split('\n')
    .map((line) => line.split('|').map((v) => v.trim()))
    .filter((a) => a[1]);
}
let boardJ = 1;
function boardPage() {
  const options = live().filter((j) => editorJournals.includes(j.id));
  if (!options.some((j) => j.id === boardJ)) boardJ = options[0]?.id;
  if (boardJ == null) return empty('No journals');
  return (
    workTitle('Editorial board') +
    `<div class="queue-filter"><select id="board-j">${options.map((j) => opt(j.id, j.name, boardJ)).join('')}</select>${filterBox('members')}</div><div class="paper-list searchable">${boardMembers(
      boardJ,
    )
      .map(
        ([role, n, org, country], i) =>
          `<div class="between"><div><small>${esc(role)}</small><h3>${esc(n)}</h3><p class="muted">${esc(org)} · ${esc(country)}</p></div>${btn('boardMember:' + i, 'Invite to review ' + arrow, 'btn outline sm')}</div>`,
      )
      .join('')}</div>`
  );
}
function boardForm(i) {
  const [role, n, org, country] = boardMembers(boardJ)[i];
  modal(
    esc(n),
    `<form class="stack" data-form="boardInvite" data-i="${i}"><p>${esc([role, org, country].join(' · '))}</p>${selectField('Manuscript', 'ms', [['', 'Select a manuscript'], ...submissions.filter((s) => s.j === boardJ && canInvite(s)).map((s) => [submissions.indexOf(s), s.id + ' · ' + s.title])], '', 'required')}${input('Reviewer email', 'email', n.toLowerCase().replace(/[^a-z]/g, '') + '@example.org', '', 'required type="email"')}<button class="btn">Invite to review ${arrow}</button></form>`,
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
  const elig = editorPool().filter((p) => eligible(s, p));
  modal(
    'Invite reviewers',
    `<form class="stack" data-form="invite"><p><b>${esc(s.id)}</b> · ${esc(s.title)}</p><div class="callout">Invite a group together. After two accept, remaining invitations close. You can invite additional reviewers later.</div>
 <p class="muted small">Recommended initial shortlist: four or more candidates. Verify the editor-in-chief’s approval before sending.</p>${s.submission?.excluded ? `<p>Excluded: ${esc(s.submission.excluded)}</p>` : ''}
 ${section('Add an external reviewer', `<div class="two">${input('Full name', 'person', member?.name)}${input('Email', 'email', member?.email, '', 'type="email"')}</div>${input('Institution', 'org', member?.org)}`, !!member)}
 <label class="find wide-find">${icon('Search', 16)}<input type="search" id="invite-search" placeholder="Search expertise, paper titles or names"></label>
 <fieldset class="pick-list">${elig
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
    });
    record('email', 'EMAIL_REVIEW_INVITE · ' + s.id, r.email);
  }
  syncMs(s.id, { status: 'In review' }, 'Peer review started');
  syncMs(s.id, {}, 'Invited ' + group.map((p) => p.name).join(', ') + ' · ' + d.reason);
  queueStatus = '';
  render(false);
  toast(group.length + ' invitations recorded · Demo only');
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
  if (t.status !== 'Accepted' || (t.r && (!canInvite(t.s) || t.s.v !== t.v))) return false;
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
  if (t.s) syncMs(t.id, {}, 'Report received for V' + t.v);
  return true;
}
