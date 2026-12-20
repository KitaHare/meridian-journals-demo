// 审稿人身份与邀请页、评审重开、当前编辑账号、候选库辅助。均为当前标签页内的演示状态。
// 规则（已确定）：首次正式投稿后作者进入候选库；入库不等于审稿人。受邀人用受邀邮箱登录，首次接受邀请后，同一账号才增加审稿人身份。

// —— 审稿人身份：按邮箱记录（同一账号的其他角色不受影响） ——
const reviewerIds = new Map();
const normEmail = (e) => String(e || '').trim().toLowerCase();
const hasReviewer = (email) => reviewerIds.has(normEmail(email));
function grantReviewer(email, name) {
  const key = normEmail(email);
  if (!key || reviewerIds.has(key)) return false;
  reviewerIds.set(key, { name, since: today() });
  record('action', 'Reviewer role enabled for ' + key + ' · first accepted invitation', 'System');
  return true;
}
// 审稿工作台当前登录的邮箱（演示默认：Mina Chen 已是审稿人）。
let reviewerSession = { email: 'mina.chen@example.org', name: 'Mina Chen' };
const taskEmail = (t) => normEmail(t.r?.email || t.email);
const myTasks = () => tasks.filter((t) => taskEmail(t) === normEmail(reviewerSession.email));
let tokenSeq = 0;
const taskToken = (t) => (t.token ||= 'rv' + (++tokenSeq).toString(36) + Math.random().toString(36).slice(2, 7));
const maskEmail = (e) => {
  const [u, d] = normEmail(e).split('@');
  return d ? u[0] + '•••' + (u.length > 1 ? u.at(-1) : '') + '@' + d : '';
};

// 样例：已有任务归 Mina Chen；另有一封发给尚未成为审稿人的 Sophie Lee 的邀请，用于演示首次接受。
tasks[0].email = tasks[1].email = 'mina.chen@example.org';
tasks[0].token = 'nd028-mc';
tasks[1].token = 'cf044-mc';
tasks.push({
  id: 'ND-2026-033',
  j: 2,
  title: 'Replay sequences and route planning in the hippocampus',
  authors: 'Tara Quinn, Omar Haddad',
  status: 'Invited',
  date: '6 Jan 2027',
  reply: '24 Dec 2026',
  org: 'Eastbay University',
  person: 'Sophie Lee',
  email: 'sophie.lee@example.org',
  token: 'nd033-sl',
  v: 1,
});
// 种子数据中的专家统一补齐邮箱；接受过邀请或已交评审的人视为已有审稿人身份。
for (const s of submissions)
  for (const r of s.reviewers) {
    r.email ||= r.name.toLowerCase().replace(/\s+/g, '.') + '@example.org';
    if (['Accepted', 'Submitted', 'Extension requested'].includes(r.status))
      reviewerIds.set(normEmail(r.email), { name: r.name, since: '1 Mar 2025' });
  }
reviewerIds.set('mina.chen@example.org', { name: 'Mina Chen', since: '2 Mar 2025' });

// —— 邀请页：#/invitation/<token>。从邀请邮件进入；PC 与手机同一页面 ——
let inviteNotice = null;
function invitationPage() {
  const t = tasks.find((x) => x.token === route[1]);
  const shell = (body) =>
    `<div class="invite-page"><header class="invite-head"><div class="wrap between"><div class="flex">${logo}<div><b>Meridian</b><small>Submission Center</small></div></div>${link('desk/author/guidelines', 'Author Guidelines', 'link desktop')}</div></header><main class="wrap invite-main">${body}</main></div>`;
  if (!t)
    return shell(empty('Invitation not found', 'This link is not valid or has been replaced. Contact the editorial office if you need a new link.'));
  const j = journals[t.j],
    s = t.s,
    email = taskEmail(t),
    signed = normEmail(reviewerSession.email) === email,
    i = tasks.indexOf(t);
  const abstract =
    s?.abstract || s?.submission?.abstract || 'The abstract is shown to invited reviewers before they reply. This sample manuscript examines how local changes shape network-level behaviour.';
  const facts = [
    ['Journal', j.name],
    ['Manuscript', t.id + ' · V' + (t.v || 1)],
    ['Article type', s?.type || 'Research article'],
    ['Authors', t.authors + (t.org ? ' · ' + t.org : '')],
    ['Reply by', t.reply || t.r?.date || '—'],
    ['Review due', t.status === 'Invited' ? (t.r?.deadline ? fmt(new Date(t.r.deadline + 'T12:00')) : (s ? (s.v > 1 ? 10 : +rulesFor(s).review) : 14) + ' days after you accept') : t.date],
    ['Invited by', s?.handler ? s.handler + ', handling editor' : 'Editorial office'],
  ];
  const note = inviteNotice?.token === t.token ? `<div class="callout ${inviteNotice.ok ? '' : 'amber'}" role="alert">${esc(inviteNotice.msg)}</div>` : '';
  const signIn = `<form class="stack" data-form="inviteLogin" data-token="${esc(t.token)}"><h3>Sign in to respond</h3><p class="muted">This invitation was sent to <b>${esc(maskEmail(email))}</b>. Sign in with that email address. If you do not have an account yet, one is created with the same email.</p>${input('Email', 'email', '', 'you@institution.org', 'type="email" required autocomplete="off"')}${input('Password', 'pw', '', 'At least 8 characters', 'type="password" required minlength="8" autocomplete="off"')}<button class="btn">Sign in</button><p class="muted small">Demo only · use test details. No email is sent.</p></form>`;
  const state = {
    Invited: signed
      ? `<div class="stack"><h3>Will you review this manuscript?</h3><p class="muted">Signed in as ${esc(reviewerSession.email)}. Accepting opens version V${t.v || 1} of this manuscript only. Other manuscripts need their own invitation.</p>${hasReviewer(email) ? '' : '<p class="callout">Your reviewer workspace is enabled when you accept your first invitation. Your account keeps any other roles it already has.</p>'}<div class="actions">${btn('invAccept:' + i, icon('Check', 16) + ' Accept invitation')}${btn('decline:' + i, 'Decline', 'btn outline')}</div></div>`
      : signIn,
    Accepted: signed
      ? `<div class="callout">You accepted this invitation. Your review is due ${esc(t.date)}.</div><div class="actions">${btn('review:' + i, 'Open review ' + arrow)}${link('desk/reviewer', 'Reviewer workspace', 'btn outline')}</div>`
      : signIn,
    Reopened: signed
      ? `<div class="callout amber"><b>The editor reopened your report for correction.</b><br>${esc(t.reopenReason || t.r?.reopenReason || '')}</div><div class="actions">${btn('review:' + i, 'Edit and resubmit ' + arrow)}</div>`
      : signIn,
    Submitted: `<div class="callout">Your report was submitted on ${esc(t.date)}. Thank you for reviewing.</div>${signed ? link('desk/reviewer/completed', 'Completed reviews ' + arrow, 'btn outline') : ''}`,
  }[t.status];
  return shell(
    `<div class="invite-grid"><section class="panel stack"><span class="eyebrow">Invitation to review</span><h1>${esc(t.title)}</h1><dl class="facts">${facts.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl><h3>Abstract</h3><p>${esc(abstract)}</p><p class="muted small">${icon('LockKeyhole', 14)} Single-anonymous review: you can see the authors; they will not see your name. Manuscript files open after you accept.</p></section><aside class="panel stack">${note}${state || `<div class="callout amber">This invitation is no longer open${t.note || t.r?.note ? ': ' + esc(t.note || t.r?.note) : '.'}</div>`}</aside></div>`,
  );
}
function inviteLogin(f, d) {
  const t = tasks.find((x) => x.token === f.dataset.token);
  if (!t) return;
  if (normEmail(d.email) !== taskEmail(t)) {
    inviteNotice = {
      token: t.token,
      msg: 'This invitation was sent to a different email address. Sign in with ' + maskEmail(taskEmail(t)) + ', or ask the editorial office to send the invitation to your current address.',
    };
    record('action', 'Invitation sign-in refused: email does not match · ' + t.id, 'System', 'Done');
  } else {
    reviewerSession = { email: normEmail(d.email), name: t.person || t.r?.name || reviewerIds.get(normEmail(d.email))?.name || d.email };
    inviteNotice = { token: t.token, ok: true, msg: 'Signed in as ' + reviewerSession.email + '.' };
  }
  render(false);
}
function acceptInvitation(i) {
  const t = tasks[i];
  if (!t || t.status !== 'Invited' || taskEmail(t) !== normEmail(reviewerSession.email)) return toast('Sign in with the invited email first.');
  acceptTask(t);
  if (t.status !== 'Accepted') return render(false);
  const first = grantReviewer(taskEmail(t), t.person || reviewerSession.name);
  record('email', 'EMAIL_REVIEW_ACCEPTED_NOTICE · ' + t.id, 'Handling editor');
  if (t.s) syncMs(t.id, {}, (t.person || reviewerSession.name) + ' accepted the invitation');
  inviteNotice = null;
  reviewIndex = i;
  go('desk/reviewer');
  toast(first ? 'Invitation accepted · reviewer workspace enabled for your account' : 'Invitation accepted');
}
// 编辑端演示：查看发给专家的邀请邮件，并从邮件中的链接进入邀请页。
function invitationMail(k) {
  const s = submissions[selected],
    r = s.reviewers[k],
    t = tasks.find((x) => x.r === r);
  if (!t) return toast('No invitation link for this sample record.');
  mailPreview('EMAIL_REVIEW_INVITE', {
    to: r.email,
    recipient: r.name,
    manuscript_id: s.id,
    title: s.title,
    journal: journals[s.j].name,
    reply_by: r.date,
    editor: s.handler && s.handler !== 'Unassigned' ? s.handler : me().name,
    link: 'Respond to the invitation',
  }, btn('openInvite:' + taskToken(t), 'Open the invitation link ' + arrow));
}

// —— 已提交评审的重开与更正：原报告、重开原因与重交记录全部保留 ——
const reportKeys = ['publicNote', 'privateNote', 'recommendation', 'rating', 'impact', 'english', 'originality', 'again', 'attachment', 'quality', 'co', 'coemail', 'transfer'];
const snapshot = (r) => Object.fromEntries(reportKeys.filter((k) => r[k] != null).map((k) => [k, r[k]]));
function reopenForm(k) {
  const s = submissions[selected],
    r = s.reviewers[k];
  modal(
    'Reopen a submitted review',
    `<form class="stack" data-form="reopen" data-k="${k}"><p><b>${esc(r.name)}</b> · ${esc(s.id)} · report submitted ${esc(r.date)}</p>${area('Reason for reopening', 'reason', '', 'e.g. The report refers to the wrong figure; please correct comments to the author.', 'required')}${input('Resubmit by', 'due', iso(addDays(new Date(), 5)), '', 'type="date" required')}<p class="muted small">The reviewer can edit and resubmit the report. The original report, this reason and the resubmission are kept in the record. The report does not count towards the decision until it is resubmitted.</p><div class="actions end">${btn('close', 'Cancel', 'btn outline')}<button class="btn">Reopen review</button></div></form>`,
  );
}
function reopenReview(f, d) {
  const s = submissions[selected],
    r = s.reviewers[+f.dataset.k];
  if (!r || r.status !== 'Submitted' || !canInvite(s)) return feedback('This report cannot be reopened.');
  (r.revisions ||= []).push({ ...snapshot(r), submittedAt: r.date, reopenedAt: stamp(), reason: d.reason.trim(), by: me().name });
  const due = fmt(new Date(d.due + 'T12:00'));
  updateReview(r, { status: 'Reopened', reopenReason: d.reason.trim(), date: due });
  if (!tasks.some((t) => t.r === r))
    tasks.push({
      s,
      r,
      id: s.id,
      j: s.j,
      title: s.title,
      person: r.name,
      email: r.email,
      authors: s.authors,
      org: s.people?.map((p) => p.aff).join('; ') || 'Westbridge University',
      v: s.v,
      status: 'Reopened',
      reopenReason: d.reason.trim(),
      date: due,
      ...snapshot(r),
      publicNote: r.publicNote || sampleComments[0],
    });
  syncMs(s.id, {}, 'Review reopened for ' + r.name + ' by ' + me().name + ': ' + d.reason.trim());
  record('email', 'EMAIL_REVIEW_REOPENED · ' + s.id, r.email);
  dialog.close();
  refreshQ();
  render(false);
  toast('Review reopened · ' + r.name + ' can correct and resubmit');
}
function cancelReopen(k) {
  const s = submissions[selected],
    r = s.reviewers[k],
    last = r.revisions?.at(-1);
  if (!last || r.status !== 'Reopened') return;
  r.revisions.pop();
  updateReview(r, { ...snapshot(last), status: 'Submitted', date: last.submittedAt, reopenReason: '' });
  syncMs(s.id, {}, 'Reopening cancelled for ' + r.name + '; original report restored');
  render(false);
  if (dialog.open) editorDetail(selected);
}
// 编辑端展示：更正后的报告附带原报告及重开原因。
function revisionTrail(r) {
  if (!r.revisions?.length) return '';
  return section(
    `Correction record · ${r.revisions.length} reopening${r.revisions.length === 1 ? '' : 's'}`,
    r.revisions
      .map(
        (x, n) =>
          `<div class="recap"><p class="muted small">Original report submitted ${esc(x.submittedAt)} · reopened ${esc(x.reopenedAt)} by ${esc(x.by)}</p><p><b>Reason</b> · ${esc(x.reason)}</p><p><b>Original recommendation</b> · ${esc(x.recommendation || '—')}</p><p><b>Original comments to the author</b> · ${esc(x.publicNote || '—')}</p>${n === r.revisions.length - 1 && r.status === 'Submitted' ? `<p class="muted small">Resubmitted ${esc(r.resubmittedAt || r.date)}</p>` : ''}</div>`,
      )
      .join(''),
  );
}

// —— 当前编辑账号：「我负责的」与可见期刊都按当前账号计算 ——
let editorIndex = 1;
const me = () => accounts[editorIndex] || accounts[1];
const editorAccounts = () =>
  accounts
    .map((a, k) => ({ a, k }))
    .filter(({ a }) => a.active && (a.roles || [a.role]).some((r) => ['Handling editor', 'Editor-in-chief'].includes(r)));
function applyEditor(k) {
  editorIndex = k;
  const a = me();
  editorJournals.splice(0, editorJournals.length, ...journals.filter((j) => scopeIncludes(a, j.id)).map((j) => j.id));
  actingEIC = (a.roles || [a.role]).includes('Editor-in-chief');
  queueJ = '';
}
const defaultHandler = (j) =>
  accounts.find((a) => a.active && (a.roles || [a.role]).includes('Handling editor') && scopeIncludes(a, j))?.name || 'Unassigned';

// —— 候选库：同名不同邮箱按不同人员保存，列表中提示核对 ——
const sameName = (p) =>
  pool.filter((x) => x !== p && x.name.trim().toLowerCase() === p.name.trim().toLowerCase() && normEmail(x.email) !== normEmail(p.email));
pool.push({
  name: 'Noah Stein',
  org: 'Harbor Medical School',
  field: 'Clinical immunology',
  email: 'n.stein@harbor.example.org',
  phone: '+00 555 0177',
  papers: [
    {
      id: 'CF-2025-090',
      j: 0,
      title: 'T-cell exhaustion markers in chronic infection',
      keys: 'immunology, T cells, infection',
      date: '30 Oct 2025',
    },
  ],
});

function reviewerAct(op, id, i, parts) {
  switch (op) {
    case 'invAccept':
      acceptInvitation(i);
      return true;
    case 'invMail':
      invitationMail(i);
      return true;
    case 'openInvite':
      inviteNotice = null;
      go('invitation/' + id);
      return true;
    case 'reopen':
      reopenForm(i);
      return true;
    case 'unreopen':
      cancelReopen(i);
      return true;
    case 'asEditor':
      applyEditor(i);
      render(false);
      toast('Signed in as ' + me().name + ' · demo');
      return true;
    case 'rvSwitch':
      modal(
        'Switch reviewer account (demo)',
        `<form class="stack" data-form="rvSwitch"><p class="muted">The reviewer workspace shows only the invitations and reviews of the signed-in email.</p>${input('Email', 'email', reviewerSession.email, '', 'type="email" required')}${input('Password', 'pw', '', 'At least 8 characters', 'type="password" required minlength="8" autocomplete="off"')}<button class="btn">Sign in</button></form>`,
      );
      return true;
  }
  return false;
}
function reviewerSubmit(f, d) {
  switch (f.dataset.form) {
    case 'inviteLogin':
      inviteLogin(f, d);
      return true;
    case 'reopen':
      reopenReview(f, d);
      return true;
    case 'rvSwitch':
      reviewerSession = { email: normEmail(d.email), name: reviewerIds.get(normEmail(d.email))?.name || d.email };
      dialog.close();
      go('desk/reviewer');
      return true;
  }
  return false;
}
