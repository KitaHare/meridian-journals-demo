// 审稿人身份与邀请页、评审重开、当前编辑账号、候选库辅助。均为当前标签页内的演示状态。
// 规则（已确定）：首次正式投稿后作者进入候选库；入库不等于审稿人。受邀人首次接受邀请后，该邮箱才增加审稿人身份。邀请与审稿页面见 review.js。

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

// —— 已提交评审的重开与更正：原报告、重开原因与重交记录全部保留 ——
const reportKeys = ['publicNote', 'authorFile', 'privateNote', 'recommendation', 'conflict', 'conflictNote', 'noUpload', 'again', 'hideName', 'recognition', 'rating', 'impact', 'english', 'originality', 'attachment', 'quality', 'co', 'coemail', 'transfer'];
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
    .filter(({ a }) => a.active && (a.roles || [a.role]).some((r) => ['Managing editor', 'Editor-in-chief', 'Academic editor'].includes(r)));
function applyEditor(k) {
  editorIndex = k;
  const a = me();
  editorJournals.splice(0, editorJournals.length, ...journals.filter((j) => scopeIncludes(a, j.id)).map((j) => j.id));
  actingEIC = (a.roles || [a.role]).includes('Editor-in-chief');
  queueJ = '';
}
const defaultHandler = (j) =>
  accounts.find((a) => a.active && (a.roles || [a.role]).includes('Managing editor') && scopeIncludes(a, j))?.name || 'Unassigned';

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
