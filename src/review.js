// 审稿人流程（参考 1221 指南第二种界面）：
// 邀请邮件 → 同意 / 拒绝 / 暂不方便 → 确认回复 → 感谢邮件（含审稿链接）→ 左右分栏审稿页。
// 全程不用登录。每个链接只对应一篇稿件的一个版本；链接过期后才需要用受邀邮箱登录。

const hosts = { site: 'www.meridian.example.org', sub: 'submit.meridian.example.org' };
const newToken = (p) => p + Math.random().toString(36).slice(2, 10);
const reviewToken = (t) => (t.reviewToken ||= newToken('rw'));
const linkDays = (t) => +(t.s ? rulesFor(t.s) : cfg(t.j)).linkDays || settingDefaults.linkDays;
// 审稿链接有效期：审稿截止日后再加若干天（按刊设置，默认 14 天）；延期后随截止日顺延。
const linkEnd = (t) => addDays(t.date, linkDays(t));
const linkExpired = (t) => !!t.linkOff || Date.now() > +linkEnd(t) + 86399999;
const canOpenReview = (t) => !linkExpired(t) || t.unlocked;
const abstractOf = (t) =>
  t.s?.abstract ||
  t.s?.submission?.abstract ||
  'This sample manuscript explores the relationship between local adaptation and network-level behavior. We compare changes over time using a series of matched observations and report how consistent the effect is across samples.';
const officeOf = (t) => journals[t.j].email;

// 样例任务的日期随当天推算，避免演示时链接已过期。
Object.assign(tasks[0], { reviewToken: 'nd028-review', date: fmt(addDays(new Date(), 9)) });
Object.assign(tasks[1], { reply: fmt(addDays(new Date(), 3)), date: fmt(addDays(new Date(), 17)) });
Object.assign(tasks[2], { reply: fmt(addDays(new Date(), 3)), date: fmt(addDays(new Date(), 17)) });

const responses = {
  agree: { label: 'Agreed', ask: 'You are about to agree to review this manuscript.' },
  decline: { label: 'Declined', ask: 'You are about to decline this invitation.' },
  unavailable: { label: 'Unavailable', ask: 'You are about to tell the editor that you are not available now.' },
};
const reviewShell = (body, wide = false) =>
  `<div class="invite-page"><header class="invite-head"><div class="wrap ${wide ? 'full' : ''} between"><div class="flex">${logo}<div><b>Meridian</b><small>Submission Center</small></div></div>${btn('guidelines:review', icon('BookOpenText', 16) + ' Review guidelines', 'link')}</div></header><main class="wrap ${wide ? 'full' : ''} invite-main">${body}</main></div>`;

// ———————————————————— 邀请页 #/invitation/<token>[/agree|decline|unavailable] ————————————————————
function invitationPage() {
  const t = tasks.find((x) => x.token === route[1]);
  if (!t)
    return reviewShell(empty('Invitation not found', 'This link is not valid or has been replaced. Contact the editorial office if you need a new link.'));
  const s = t.s,
    j = journals[t.j],
    i = tasks.indexOf(t),
    after = s ? (s.v > 1 ? 10 : +rulesFor(s).review) + ' days after you accept' : t.date,
    due = t.status === 'Invited' ? (t.r?.deadline ? fmt(new Date(t.r.deadline + 'T12:00')) : after) : t.date;
  const facts = (rows) => `<dl class="facts">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
  if (t.status === 'Invited' && responses[route[2]]) {
    const kind = route[2],
      r = responses[kind];
    const extra =
      kind === 'agree'
        ? `<p class="muted small">Your review is due ${esc(due)}. The review page opens straight away and we also email you the link.</p>`
        : `${
            kind === 'decline'
              ? selectField('Reason', 'reason', ['Too busy at the moment', 'Outside my expertise', 'Conflict of interest', 'Other'], '')
              : input('When could you review for us? (optional)', 'until', '', '', 'type="date"')
          }${input('Suggest another reviewer (optional)', 'suggest', '', 'Name and email')}`;
    return reviewShell(
      `<form class="panel stack confirm-response" data-form="respond" data-i="${i}" data-kind="${kind}"><span class="eyebrow">${esc(t.id)}</span><h1>Please confirm your response</h1><p>${r.ask}</p>${facts([
        ['Journal', j.name],
        ['Title', t.title],
        ['Invited reviewer', t.person || t.r?.name || reviewerIds.get(taskEmail(t))?.name || taskEmail(t)],
        ['Your response', r.label],
      ])}${extra}<div class="actions end">${link('invitation/' + t.token, 'Cancel', 'btn outline')}<button class="btn">I confirm this response</button></div></form>`,
    );
  }
  const answer = {
    Invited: `<h3>Do you agree to review this manuscript?</h3><p class="muted">Please reply by ${esc(t.reply || t.r?.date || '')}. You do not need to sign in.</p><div class="stack">${link('invitation/' + t.token + '/agree', icon('Check', 16) + ' Yes, I agree', 'btn block')}${link('invitation/' + t.token + '/decline', 'No, I decline', 'btn outline block')}${link('invitation/' + t.token + '/unavailable', 'I am not available now', 'btn outline block')}</div>`,
    Accepted: `<h3>${icon('CircleCheck', 20)} Thank you for agreeing to review</h3><p>Your review is due <b>${esc(t.date)}</b>. We have emailed you a link to the review page. It opens this manuscript only and needs no password.</p>${link('review/' + reviewToken(t), 'Go to the review page ' + arrow, 'btn block')}${btn('thanksMail:' + i, icon('Mail', 15) + ' View the email (demo)', 'link')}`,
    Reopened: `<div class="callout amber"><b>The editor reopened your report for correction.</b><br>${esc(t.reopenReason || '')}</div>${link('review/' + reviewToken(t), 'Edit and resubmit ' + arrow, 'btn block')}`,
    Submitted: `<h3>${icon('CircleCheck', 20)} Review received</h3><p>Your report was submitted on ${esc(t.date)}. Thank you for reviewing.</p>`,
    Declined: `<h3>Response recorded</h3><p>${t.declineReason ? 'Your reply: ' + esc(t.declineReason) + '. ' : ''}Thank you for letting us know. The editor will contact another reviewer.</p>`,
  }[t.status];
  return reviewShell(
    `<div class="invite-grid"><section class="panel stack"><span class="eyebrow">Invitation to review</span><h1>${esc(t.title)}</h1>${facts([
      ['Journal', j.name],
      ['Manuscript', t.id + ' · V' + (t.v || 1)],
      ['Article type', s?.type || 'Research article'],
      ['Authors', t.authors + (t.org ? ' · ' + t.org : '')],
      ['Reply by', t.reply || t.r?.date || '—'],
      ['Review due', due],
      ['Invited by', s?.handler && s.handler !== 'Unassigned' ? s.handler + ', managing editor' : 'Editorial office'],
    ])}<h3>Abstract</h3><p>${esc(abstractOf(t))}</p><p class="muted small">${icon('LockKeyhole', 14)} Single-anonymous review: you can see the authors; they will not see your name. The manuscript file opens after you agree.</p></section><aside class="panel stack">${answer || `<div class="callout amber">This invitation is no longer open${t.note || t.r?.note ? ': ' + esc(t.note || t.r?.note) : '.'}</div>`}</aside></div>`,
  );
}
function respondInvitation(f, d) {
  const t = tasks[+f.dataset.i],
    kind = f.dataset.kind;
  if (t?.status !== 'Invited') return render();
  const who = t.person || t.r?.name || reviewerIds.get(taskEmail(t))?.name || taskEmail(t);
  if (kind === 'agree') {
    acceptTask(t);
    // 首次接受邀请：该邮箱增加审稿人身份（规则不变，只是不再要求先登录）。
    const first = grantReviewer(taskEmail(t), who);
    reviewToken(t);
    record('email', 'EMAIL_REVIEW_THANKS · ' + t.id, taskEmail(t));
    record('email', 'EMAIL_REVIEW_ACCEPTED_NOTICE · ' + t.id, 'Managing editor');
    if (t.s) syncMs(t.id, {}, who + ' accepted the invitation from the email link');
    go('invitation/' + t.token);
    return toast('Response confirmed' + (first ? ' · reviewer role added to this email' : ''));
  }
  const reason = kind === 'decline' ? d.reason : 'Not available now' + (d.until ? ', available from ' + fmt(new Date(d.until + 'T12:00')) : '');
  updateTask(t, { status: 'Declined', declineReason: reason, suggestion: d.suggest, note: reason + (d.suggest ? ' · suggested ' + d.suggest : '') });
  record('email', 'Invitation declined · ' + t.id + ' · ' + reason, 'Managing editor');
  if (t.s) syncMs(t.id, {}, who + ' declined · ' + reason);
  go('invitation/' + t.token);
  toast('Response confirmed');
}

// ———————————————————— 邮件：邀请、感谢（含审稿链接） ————————————————————
function inviteMail(t) {
  const base = 'invitation/' + taskToken(t),
    links = { link: base, agree_link: base + '/agree', decline_link: base + '/decline', unavailable_link: base + '/unavailable' };
  mailPreview('EMAIL_REVIEW_INVITE', { ...reviewVars(t), reply_by: t.reply || t.r?.date }, '', null, links);
}
function thanksMail(t) {
  mailPreview('EMAIL_REVIEW_THANKS', { ...reviewVars(t), due: t.date, expires: fmt(linkEnd(t)) }, '', null, { link: 'review/' + reviewToken(t) });
}
const reviewVars = (t) => ({
  to: taskEmail(t),
  recipient: t.person || t.r?.name || reviewerIds.get(taskEmail(t))?.name || 'Reviewer',
  manuscript_id: t.id,
  title: t.title,
  journal: journals[t.j].name,
  editor: t.s?.handler && t.s.handler !== 'Unassigned' ? signatureOf(t.s.handler) : 'Editorial Office',
});

// ———————————————————— 审稿页 #/review/<token>：左侧稿件，右侧评审表 ————————————————————
let reviewTab = 'proof';
const reviewTabs = [
  ['proof', 'Proof'],
  ['details', 'Details'],
  ['instructions', 'Instructions'],
  ['search', 'Search tool'],
];
function reviewPage() {
  const t = tasks.find((x) => x.reviewToken === route[1]);
  if (!t) return reviewShell(empty('Review link not found', 'This link is not valid or has been replaced by a newer one. Use the latest email or contact the editorial office.'));
  reviewIndex = tasks.indexOf(t);
  if (t.status === 'Submitted') return reviewShell(reviewDone(t));
  if (!['Accepted', 'Reopened'].includes(t.status))
    return reviewShell(empty('This review is closed', esc(t.note || 'The editor is no longer waiting for this report. Thank you for your time.')));
  if (!canOpenReview(t)) return reviewShell(reviewExpired(t));
  const reopened = t.status === 'Reopened';
  return reviewShell(
    `${reopened ? `<div class="callout amber"><b>The editor reopened this report for correction.</b> ${esc(t.reopenReason || '')} Your original report is kept in the record; please resubmit by ${esc(t.date)}.</div>` : ''}<div class="rv-split"><section class="panel rv-left"><nav class="tabs">${reviewTabs.map(([k, n]) => btn('rvTab:' + k, n, k === reviewTab ? 'on' : '')).join('')}</nav><div id="rv-pane" class="stack">${reviewPane(t)}</div></section>
  <section class="rv-right"><div class="panel rv-bar"><span>${icon('CalendarDays', 16)} Due date <b>${esc(t.date)}</b></span><span class="row">${t.ext ? `<span class="badge amber">Extension of ${t.ext.days} days requested</span>` : reopened || !extensionLimit(t) ? '' : btn('askExt', 'Request extension', 'link')}${btn('rvContact', icon('Mail', 15) + ' Contact journal', 'link')}${reopened ? '' : btn('rwithdraw', 'Withdraw', 'link danger-text')}</span></div>${reviewForm(t)}</section></div>`,
    true,
  );
}
const uploadedProof = (t) => t.s?.versions?.at(-1)?.files?.[0];
function reviewPane(t) {
  if (reviewTab === 'details') {
    const s = t.s,
      people = s?.people?.length ? s.people.map((p) => [p.name, p.aff]) : t.authors.split(/,\s*/).map((n) => [n, t.org]);
    return `<dl class="facts"><dt>Status</dt><dd>${t.status === 'Reopened' ? 'Report reopened for correction' : 'Under review'}</dd><dt>Manuscript ID</dt><dd>${esc(t.id)} · V${t.v || 1}</dd><dt>Title</dt><dd>${esc(t.title)}</dd><dt>Authors</dt><dd>${people.map(([n, a]) => `${esc(n)}<small class="muted block">${esc(a || '')}</small>`).join('')}</dd><dt>Manuscript type</dt><dd>${esc(s?.type || 'Research article')}</dd>${s?.special ? `<dt>Special issue</dt><dd>${esc(s.special)}</dd>` : ''}<dt>Date submitted</dt><dd>${esc(s?.date || '26 Nov 2026')}</dd><dt>Proof</dt><dd>${btn('taskFile:download', 'PDF', 'link')} &nbsp; ${btn('rvHtml', 'HTML', 'link')}</dd><dt>Editorial office</dt><dd>${esc(officeOf(t))}</dd></dl><h3>Abstract</h3><p>${esc(abstractOf(t))}</p>`;
  }
  if (reviewTab === 'instructions')
    return `<div class="prose policy-body"><h3>Before you start</h3><ul><li>Tell the editor about any conflict of interest.</li><li>Keep the manuscript confidential. Do not share it or upload it to third-party tools, including generative AI services.</li><li>If you cannot finish by ${esc(t.date)}, request an extension from this page.</li></ul><h3>What to comment on</h3><ul><li>Is the question clear and are the methods suitable for it?</li><li>Do the results support the conclusions?</li><li>What must be changed, and what would only improve the paper? Refer to page or line numbers.</li></ul><h3>Two sets of comments</h3><ul><li><b>Comments to the author</b> are sent with the decision. Do not write your name or your recommendation there.</li><li><b>Confidential comments</b> are read by the editors only.</li></ul></div>${btn('guidelines:review', 'Read the full peer review policy ' + arrow, 'link')}`;
  if (reviewTab === 'search')
    return `<p class="muted">Look up related work or the authors’ earlier papers. Results open in a new tab. Only the words in the box are sent, so do not paste unpublished text.</p><form class="stack" data-form="rvSearch">${input('Search terms', 'q', t.authors.split(/,\s*/)[0], '', 'required')}<div class="row">${t.authors
      .split(/,\s*/)
      .concat(t.s?.keys ? t.s.keys.split(/[,;]\s*/) : [])
      .map((x) => btn('rvTerm:' + encodeURIComponent(x), esc(x), 'chip'))
      .join('')}</div>${selectField('Database', 'db', Object.keys(searchTools), 'Google Scholar')}<button class="btn">${icon('Search', 16)} Search</button></form>`;
  const extra = t.s?.versions?.at(-1)?.files?.slice(1) || [];
  const file = uploadedProof(t);
  return `<div class="between"><div class="row">${btn('taskFile:download', icon('FileDown', 16) + ' Open PDF', 'btn sm')}${btn('rvHtml', icon('BookOpen', 16) + ' Open HTML', 'btn outline sm')}</div><small class="muted">PDF downloads · HTML opens online</small></div>${extra.length ? `<div class="row small">${extra.map((f, k) => btn('taskFile:' + (k + 1), icon('Download', 14) + ' ' + esc(f.name), 'link file-name')).join('')}</div>` : ''}${file && /pdf$/i.test(file.name || '') ? `<iframe class="proof-frame" title="Manuscript proof" src="${(t.proofUrl ||= URL.createObjectURL(file))}"></iframe>` : `<article class="proof-sheet">${proofHtml(t)}</article>`}`;
}
// 在线阅读版：样例正文，仅说明版式；真实系统显示作者上传的审稿文件。
function proofHtml(t) {
  return `<small>${esc(journals[t.j].name)} · ${esc(t.id)} · For peer review only</small><h2>${esc(t.title)}</h2><p>${esc(t.authors)}<br><small>${esc(t.org || '')}</small></p><h3>Abstract</h3><p>${esc(abstractOf(t))}</p><h3>1. Introduction</h3><p>Earlier studies describe the overall behaviour of the system but give less attention to variation between samples. We ask whether local differences can explain part of the change seen at network level, and whether the effect remains when the sampling interval is reduced.</p><h3>2. Methods</h3><p>We collected matched observations from three groups under the same conditions. Each series was measured four times. Records with missing values were left out before analysis, and the number removed is reported for every group.</p><h3>3. Results</h3><p>The difference between groups was largest in the second period and smaller afterwards. The direction of the effect was the same in all three groups. Figure 2 shows the change for each sample, and Table 1 lists the summary values.</p><h3>4. Discussion</h3><p>The findings suggest that local adaptation contributes to the change at network level. The number of samples is limited, and further work should test the result under other conditions.</p><p class="muted small">Sample text for this demo.</p>`;
}
const searchTools = {
  'Google Scholar': 'https://scholar.google.com/scholar?q=',
  PubMed: 'https://pubmed.ncbi.nlm.nih.gov/?term=',
  Crossref: 'https://search.crossref.org/?q=',
};
const recommendations = ['Accept', 'Minor revision', 'Major revision', 'Reject & resubmit', 'Reject'];
const specialChars = [...'αβγδεθλμπρστφωΔΣΩ±×÷≤≥≠≈→°²³½–—éöü'];
const yesNo = (name, value, attrs = 'required') =>
  `<div class="row radio-row">${['Yes', 'No'].map((v) => `<label class="check"><input type="radio" name="${name}" value="${v}" ${attrs} ${value === v ? 'checked' : ''}>${v}</label>`).join('')}</div>`;
function reviewForm(t) {
  const must = '<span class="must">required</span>';
  const block = (title, body, req = false) => `<fieldset class="rv-block"><legend>${title} ${req ? must : ''}</legend>${body}</fieldset>`;
  const saved = (key) => (t[key]?.size ? `<small class="muted">${icon('FileText', 13)} Saved: ${esc(t[key].name)}</small>` : '');
  return `<form class="panel stack" data-form="review" data-i="${tasks.indexOf(t)}" novalidate><div class="between"><div><small class="muted">${esc(t.id)}</small><h1>${esc(t.title)}</h1></div>${btn('rvTab:details', 'View abstract', 'link')}</div>
  ${block('Review recognition', `<p>Would you like credit for this review from a reviewer recognition service? Only the journal name and the year are shared.</p>${yesNo('recognition', t.recognition || 'No', '')}<small class="muted">Interface only in this demo.</small>`)}
  <p class="callout">If the authors transfer this manuscript to a related Meridian journal, the editors of that journal can see your review.</p>
  ${checkField('Do not include my name in the journal’s annual list of reviewers.', 'hideName', false, !!t.hideName)}
  ${block('Do you have a conflict of interest with this manuscript or its authors?', yesNo('conflict', t.conflict) + `<div id="conflict-note" ${t.conflict === 'Yes' ? '' : 'hidden'}>${area('Please describe it', 'conflictNote', t.conflictNote, 'For example, a shared grant or a recent joint paper')}</div>`, true)}
  ${block('Confidentiality', checkField('I have not uploaded this manuscript to third-party tools and have not used generative AI to write this review.', 'noUpload', true, !!t.noUpload), true)}
  ${block('Recommendation', `<div class="radio-list">${recommendations.map((v) => `<label class="check"><input type="radio" name="recommendation" value="${v}" required ${t.recommendation === v ? 'checked' : ''}>${esc(v)}</label>`).join('')}</div>`, true)}
  ${block('Would you be willing to review a revision of this manuscript?', yesNo('again', t.again), true)}
  <div class="char-bar"><span class="small muted">Special characters</span>${specialChars.map((c) => btn('rvChar:' + c, c, 'char')).join('')}</div>
  ${block('Confidential comments to the editors', area('Read by the editors only', 'privateNote', t.privateNote))}
  ${block('Comments to the author', area('Sent with the decision. Do not include your name.', 'publicNote', t.publicNote, 'Type or paste your comments…') + `<div class="or-upload desktop"><b class="small">Or upload your comments as a Word file</b>${upload('Comments to the author · DOC or DOCX', 'authorFile', '.doc,.docx')}${saved('authorFile')}<small class="muted">Remove your name from the file properties first. The editor checks the file before sending it to the authors.</small></div>`, true)}
  <div class="desktop">${section('Annotated manuscript and extra ratings (optional)', `${upload('Annotated manuscript for the editor · PDF or DOCX', 'attachment', '.pdf,.docx')}${saved('attachment')}${extraRatings(t)}`, !!(t.attachment?.size || t.rating || t.co))}</div>
  <p class="phone muted small">Files can be uploaded on desktop.</p>
  <div class="actions end">${btn('reviewDraft', 'Save as draft', 'btn outline')}${btn('rvPrint', icon('FileDown', 16) + ' Save & print', 'btn outline')}<button class="btn">${t.status === 'Reopened' ? 'Resubmit review' : 'Submit review'}</button></div>
  <p class="muted small">This link opens this manuscript only and works until ${esc(fmt(linkEnd(t)))}. ${btn('rvExpire', 'Demo: show an expired link', 'textbtn')}</p></form>`;
}
function extraRatings(t) {
  return `<div class="two">${[
    ['Quality', 'quality', ['Yes', 'No']],
    ['Original contribution', 'originality', ['Yes', 'No']],
    ['Impact (1–5)', 'impact', [1, 2, 3, 4, 5]],
    ['English', 'english', ['Clear', 'Minor edits', 'Major edits']],
    ['Overall rating', 'rating', ['Excellent', 'Good', 'Fair', 'Poor']],
  ]
    .map(([l, k, o]) => selectField(l, k, [['', 'Not rated'], ...o], t[k] ?? ''))
    .join('')}${input('Suggested journal for transfer', 'transfer', t.transfer)}${input('Co-reviewer name', 'co', t.co)}${input('Co-reviewer email', 'coemail', t.coemail, '', 'type="email"')}</div>`;
}
const reviewExpired = (t) =>
  `<div class="invite-grid"><section class="panel stack"><span class="eyebrow">${esc(t.id)}</span><h1>This review link has expired</h1><p>Review links stop working ${linkDays(t)} days after the due date. Your saved draft is kept.</p><p>Sign in with the invited email to continue, or ask for a new link.</p><div class="actions">${btn('rvRenew:' + tasks.indexOf(t), icon('Mail', 16) + ' Email me a new link', 'btn outline')}</div></section><aside class="panel"><form class="stack" data-form="inviteLogin" data-i="${tasks.indexOf(t)}"><h3>Sign in to continue</h3><p class="muted">The invitation was sent to <b>${esc(maskEmail(taskEmail(t)))}</b>.</p><div id="login-note"></div>${input('Email', 'email', '', 'you@institution.org', 'type="email" required autocomplete="off"')}${input('Password', 'pw', '', 'At least 8 characters', 'type="password" required minlength="8" autocomplete="off"')}<button class="btn">Sign in</button><p class="muted small">Demo only · use test details.</p></form></aside></div>`;
function inviteLogin(f, d) {
  const t = tasks[+f.dataset.i];
  if (!t) return;
  if (normEmail(d.email) !== taskEmail(t)) {
    $('#login-note').innerHTML = `<div class="callout amber" role="alert">This email was not invited. Use ${esc(maskEmail(taskEmail(t)))} or contact the editorial office.</div>`;
    return record('action', 'Review sign-in refused: email does not match · ' + t.id, 'System');
  }
  reviewerSession = { email: taskEmail(t), name: t.person || reviewerIds.get(taskEmail(t))?.name || d.email };
  t.unlocked = true;
  render(false);
}

// ———————————————————— 填写、暂存、打印与提交 ————————————————————
const reviewFilesKeys = ['attachment', 'authorFile'];
function storeReview(form) {
  const t = tasks[+form.dataset.i],
    d = Object.fromEntries(new FormData(form));
  for (const k of reviewFilesKeys) if (!d[k]?.size) delete d[k];
  Object.assign(t, { hideName: '', noUpload: '' }, d);
  if (t.conflict !== 'Yes') t.conflictNote = '';
}
function submitReview(form) {
  storeReview(form);
  const t = tasks[reviewIndex];
  const missing = [
    [!t.conflict, 'conflict', 'Answer the conflict of interest question.'],
    [t.conflict === 'Yes' && !t.conflictNote.trim(), 'conflictNote', 'Describe the conflict of interest.'],
    [!t.noUpload, 'noUpload', 'Confirm the confidentiality statement.'],
    [!t.recommendation, 'recommendation', 'Choose a recommendation.'],
    [!t.again, 'again', 'Tell us whether you would review a revision.'],
    [!t.publicNote?.trim() && !t.authorFile, 'publicNote', 'Write comments to the author or upload them as a Word file.'],
    [t.authorFile && !/\.docx?$/i.test(t.authorFile.name), 'authorFile', 'Comments to the author must be a DOC or DOCX file.'],
  ].find(([bad]) => bad);
  if (missing) {
    const el = $(`[name="${missing[1]}"]`, form);
    el?.closest('fieldset')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el?.focus({ preventScroll: true });
    return toast(missing[2]);
  }
  modal(
    'Check your review',
    `<div class="stack"><h3>${esc(t.title)}</h3>${reportFacts(t)}<div class="actions end">${btn('close', 'Make changes', 'btn outline')}${btn('lockReview', t.status === 'Reopened' ? 'Confirm & resubmit' : 'Confirm & submit review')}</div><p class="muted small">A submitted report is locked. Only the editor can reopen it.</p></div>`,
    true,
  );
}
// 报告内容：审稿人确认、编辑查看和打印共用；空项不显示。
function reportFacts(r, fileLink = null) {
  const yn = (v) => (v === 'Yes' ? lang('是', 'Yes') : lang('否', 'No')),
    file = (k) => (r[k]?.size ? (fileLink ? fileLink(k, r[k]) : esc(r[k].name)) : '');
  const rows = [
    [lang('推荐意见', 'Recommendation'), esc(r.recommendation)],
    [lang('利益冲突', 'Conflict of interest'), r.conflict ? yn(r.conflict) + (r.conflict === 'Yes' ? ' · ' + esc(r.conflictNote) : '') : ''],
    [lang('未使用第三方工具或生成式 AI', 'No third-party tools or generative AI'), r.noUpload ? lang('已确认', 'Confirmed') : ''],
    [lang('愿意复审修改稿', 'Willing to review a revision'), r.again ? yn(r.again) : ''],
    [lang('给作者的意见', 'Comments to the author'), esc(r.publicNote).replace(/\n/g, '<br>')],
    [lang('给作者的意见 · Word 文件', 'Comments to the author · Word file'), file('authorFile')],
    [lang('给编辑的保密意见', 'Confidential comments to the editors'), esc(r.privateNote).replace(/\n/g, '<br>')],
    [lang('批注稿件', 'Annotated manuscript'), file('attachment')],
    [lang('评分', 'Ratings'), esc([r.quality && 'Quality ' + r.quality, r.originality && 'Original ' + r.originality, r.impact && 'Impact ' + r.impact + '/5', r.english && 'English ' + r.english, r.rating && 'Overall ' + r.rating].filter(Boolean).join(' · '))],
    [lang('建议转投', 'Transfer suggestion'), esc(r.transfer)],
    [lang('共同审稿人', 'Co-reviewer'), esc([r.co, r.coemail].filter(Boolean).join(' · '))],
    [lang('年度审稿人名单', 'Annual reviewer list'), r.hideName ? lang('不列入姓名', 'Do not include the reviewer’s name') : ''],
    [lang('审稿认证', 'Review recognition'), r.recognition === 'Yes' ? lang('已申请', 'Requested') : ''],
  ].filter(([, v]) => v);
  return `<dl class="facts report-facts">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
}
const reviewDone = (t) =>
  `<div class="panel stack confirm-response"><h1>${icon('CircleCheck', 26)} Thank you for your review</h1><p>We received your report on <b>${esc(t.title)}</b> (${esc(t.id)}) on ${esc(t.date)}. The editor has been told.</p>${reportFacts(t)}<div class="actions">${btn('rvPrint', icon('FileDown', 16) + ' Print a copy', 'btn outline')}${link('desk/reviewer/completed', 'Sign in to see all my reviews ' + arrow, 'link')}</div></div>`;
function printReview(t) {
  const frame = document.createElement('iframe');
  // 不用 hidden：部分浏览器不打印未渲染的框架。
  frame.style.cssText = 'position:absolute;width:0;height:0;border:0;visibility:hidden';
  frame.srcdoc = `<!doctype html><title>${esc(t.id)} review</title><style>body{font:14px/1.6 Arial,sans-serif;margin:32px}dt{font-weight:600;margin-top:12px}dd{margin:0}</style><h2>${esc(t.title)}</h2><p>${esc(t.id)} · ${esc(journals[t.j].name)} · ${t.status === 'Submitted' ? 'Submitted ' + esc(t.date) : 'Draft saved ' + esc(stamp())}</p>${reportFacts(t)}`;
  frame.onload = () => {
    frame.contentWindow.print();
    setTimeout(() => frame.remove(), 60000);
  };
  document.body.append(frame);
}

let lastReviewField = null;
document.addEventListener('focusin', (e) => {
  if (e.target.matches?.('[data-form="review"] textarea')) lastReviewField = e.target;
});
document.addEventListener('change', (e) => {
  if (e.target.name === 'conflict' && $('#conflict-note')) $('#conflict-note').hidden = e.target.value !== 'Yes';
});
function reviewAction(op, id, i, el) {
  const t = tasks[reviewIndex];
  switch (op) {
    case 'rvTab':
      reviewTab = id;
      $$('.rv-left > .tabs button').forEach((b) => b.classList.toggle('on', b.dataset.act === 'rvTab:' + id));
      $('#rv-pane').innerHTML = reviewPane(t);
      $('.rv-left').scrollTop = 0;
      if (mobile()) $('.rv-left').scrollIntoView({ behavior: 'smooth' });
      return true;
    case 'rvHtml': {
      const url = URL.createObjectURL(
        new Blob([`<!doctype html><meta charset="utf-8"><title>${esc(t.id)}</title><style>body{max-width:760px;margin:40px auto;padding:0 20px;font:17px/1.7 Georgia,serif}</style>${proofHtml(t)}`], { type: 'text/html' }),
      );
      window.open(url, '_blank', 'noopener');
      setTimeout(() => URL.revokeObjectURL(url), 120000);
      return true;
    }
    case 'rvChar': {
      const f = lastReviewField?.isConnected ? lastReviewField : $('[name="publicNote"]');
      f.setRangeText(el.textContent, f.selectionStart, f.selectionEnd, 'end');
      f.focus();
      return true;
    }
    case 'rvTerm':
      $('[data-form="rvSearch"] [name="q"]').value = decodeURIComponent(id);
      return true;
    case 'rvPrint':
      if ($('[data-form="review"]')) storeReview($('[data-form="review"]'));
      printReview(t);
      return true;
    case 'rvExpire':
      storeReview($('[data-form="review"]'));
      Object.assign(t, { linkOff: true, unlocked: false });
      render();
      return true;
    case 'rvRenew': {
      // 重新发送链接：旧链接立即失效。
      const x = tasks[i];
      Object.assign(x, { reviewToken: newToken('rw'), linkOff: false });
      if (+linkEnd(x) < Date.now()) x.date = fmt(addDays(new Date(), 7));
      record('email', 'EMAIL_REVIEW_THANKS · ' + x.id + ' (new link)', taskEmail(x));
      if (route[0] === 'review') return thanksMail(x), true;
      toast('New review link sent · the old link no longer works');
      return true;
    }
    case 'rvContact':
      modal(
        'Contact the journal',
        `<form class="stack" data-form="rvContact"><div class="mail-meta"><span>To</span><b>${esc(officeOf(t))}</b><span>Subject</span><b>Review of ${esc(t.id)}</b></div>${area('Message', 'message', '', '', 'required')}<div class="actions end">${btn('close', 'Cancel', 'btn outline')}<button class="btn">Send email</button></div><p class="muted small">Demo only · no email is sent.</p></form>`,
      );
      return true;
    case 'thanksMail':
      thanksMail(tasks[i]);
      return true;
    case 'invMail':
    case 'linkMail': {
      const x = tasks.find((y) => y.r === submissions[selected].reviewers[i]);
      if (!x) toast('No email for this sample record.');
      else op === 'invMail' ? inviteMail(x) : thanksMail(x);
      return true;
    }
    case 'rlink': {
      const x = tasks.find((y) => y.r === submissions[selected].reviewers[i]);
      return x ? reviewAction('rvRenew', '', tasks.indexOf(x), el) : (toast('No email for this sample record.'), true);
    }
    case 'openInvite':
      go('invitation/' + id);
      return true;
  }
  return false;
}
function reviewSubmitForms(f, d) {
  switch (f.dataset.form) {
    case 'respond':
      respondInvitation(f, d);
      return true;
    case 'inviteLogin':
      inviteLogin(f, d);
      return true;
    case 'review':
      submitReview(f);
      return true;
    case 'rvSearch':
      window.open(searchTools[d.db] + encodeURIComponent(d.q), '_blank', 'noopener,noreferrer');
      return true;
    case 'rvContact':
      record('email', 'Reviewer enquiry · ' + tasks[reviewIndex].id, officeOf(tasks[reviewIndex]));
      dialog.close();
      toast('Email recorded · Demo only, nothing was sent');
      return true;
  }
  return false;
}
