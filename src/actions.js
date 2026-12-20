// 跨页面交互：同一稿号、不同轮次；不发送真实请求。
function flowAction(op, id, i, el, name) {
  const s = submissions[selected],
    parts = name.split(':'),
    k = +parts[2];
  switch (op) {
    case 'keep': {
      const m = submissions[i];
      syncMs(m.id, { status: m.beforeWithdrawal || 'In review' }, 'Withdrawal request declined');
      const p = production.find((p) => p.id === m.id);
      if (p) p.held = false;
      render(false);
      break;
    }
    case 'again':
      verification(i, true);
      break;
    case 'editStep':
      captureDraft();
      step = i;
      render();
      break;
    case 'reviewPDF':
      showFile(draft.files.review, true);
      break;
    case 'annotation': {
      const ms = submissions[i],
        rev =
          k === ms.v
            ? ms.reviewers.filter((r) => r.status === 'Submitted')
            : ms.rounds.find((v) => v.v === k).reports;
      showFile(rev[+parts[3]].attachment);
      break;
    }
    case 'edfile':
      showFile(editFiles(submissions[i])[k]);
      break;
    case 'contact':
      contactForm(i);
      break;
    case 'contactSend':
      contactSend();
      break;
    case 'contactBack':
      contactForm(contactDraft.i, contactDraft);
      break;
    case 'process':
      // 快捷入口：parts = process:<result|stage>:<key>
      resultFilter.process = id === 'result' ? parts[2] : '';
      progressFilter.process = id === 'stage' ? parts[2] : '';
      listQuery.process = '';
      go('desk/editor/process');
      break;
    case 'lf': {
      // 列表筛选：lf:<kind>:<result|stage>:<key>
      const kind = id,
        dim = parts[2],
        key = parts[3] || '';
      (dim === 'result' ? resultFilter : progressFilter)[kind] = key;
      const region = $('#list-region');
      if (region) region.innerHTML = listRegion(kind);
      else render(false);
      localize(region || document.body);
      break;
    }
    case 'assigned':
      assignedOnly = !assignedOnly;
      render(false);
      break;
    case 'boardMember':
      boardForm(i);
      break;
    case 'assignEditor':
      modal(
        'Assign handling editor',
        `<form data-form="handler" class="stack" data-i="${i}">${selectField(
          'Editor',
          'editor',
          accounts
            .filter(
              (a) =>
                a.active &&
                (a.roles || [a.role]).includes('Handling editor') &&
                scopeIncludes(a, submissions[i].j),
            )
            .map((a) => a.name),
          submissions[i].handler,
          'required',
        )}<p class="muted">Check files, ethics and similarity before assigning. Assignment due within two working days.</p>${checkField('Technical check completed', 'technical', true)}<button class="btn">Assign editor</button></form>`,
      );
      break;
    case 'requestAgain': {
      let ms = submissions[i];
      record('email', 'Files reminder · ' + ms.id, ms.correspondent || 'Author');
      syncMs(ms.id, {}, 'Technical reminder recorded');
      editorDetail(i);
      feedback('Reminder recorded · Demo only');
      break;
    }
    case 'days':
      $('dialog [name=days]').value = i;
      break;
    case 'taskFile': {
      let t = tasks[reviewIndex];
      if (t.status !== 'Accepted') break;
      const files = t.s?.versions?.at(-1)?.files || [];
      const file =
        files[Number(id) || 0] ||
        samplePdf({ ...getArticle('task'), title: i ? 'Supporting notes · ' + t.title : t.title });
      showFile(file, id === 'view');
      break;
    }
    case 'person':
      if (pool[i].pending && route[0] === 'admin') {
        personModal(i);
        $('.modal-body', dialog).insertAdjacentHTML(
          'beforeend',
          btn('approvePool:' + i, lang('允许邀审', 'Approve for invitations')),
        );
        break;
      }
      return false;
    case 'approvePool':
      pool[i].pending = false;
      render(false);
      break;
    default:
      return false;
  }
  return true;
}
function flowSubmit(f, d, fd) {
  switch (f.dataset.form) {
    case 'boardInvite': {
      const m = boardMembers(boardJ)[+f.dataset.i];
      const ms = submissions[+d.ms];
      if (!m?.email || !ms || authoredBy(ms, m)) return feedback('This member cannot review this manuscript.');
      selected = +d.ms;
      openInvitation(ms, { name: m.name, org: m.org, email: m.email, source: 'Editorial board' });
      break;
    }
    case 'extend': {
      const s = submissions[selected],
        r = s.reviewers[+f.dataset.i];
      updateReview(r, { date: fmt(addDays(r.date, +d.days)), extended: (r.extended || 0) + +d.days });
      syncMs(s.id, {}, 'Review deadline extended by ' + d.days + ' days');
      dialog.close();
      render(false);
      break;
    }
    case 'handler': {
      const s = submissions[+f.dataset.i];
      s.handler = d.editor;
      syncMs(s.id, {}, 'Technical check passed · assigned to ' + d.editor);
      editorDetail(+f.dataset.i);
      break;
    }
    case 'contact':
      contactPreview(f, d);
      break;
    default:
      return false;
  }
  return true;
}
// —— 联系编辑部：以邮件发送，收件人为该刊编辑部邮箱；稿号、标题与作者联系方式自动带入。不提供站内留言 ——
let contactDraft = null;
const contactSubject = (m) => `[${m.id}] ${m.title}`;
function contactForm(i, keep = null) {
  // 从页头进入时未指定稿件：默认第一篇已提交的稿件，可在表单中切换。
  if (!mine[i] || mine[i].status === 'Draft') i = mine.findIndex((x) => x.status !== 'Draft');
  const m = mine[i];
  if (!m) return toast('No submitted manuscripts yet.');
  const j = journals[m.j];
  modal(
    'Email the editorial office',
    `<form data-form="contact" class="stack mail-form" data-i="${i}"><div class="mail-meta"><span>To</span><b>${esc(j.name)} editorial office &lt;${esc(j.email)}&gt;</b><span>Reply-to</span><b>${esc(authorMe.name || 'Author')} &lt;${esc(authorMe.email)}&gt;</b></div>${selectField(
      'Manuscript',
      'ms',
      mine.filter((x) => x.status !== 'Draft').map((x) => [mine.indexOf(x), x.id + ' · ' + x.title]),
      i,
    )}${input('Subject', 'subject', keep?.subject ?? contactSubject(m), '', 'required')}${area('Message', 'message', keep?.message || '', 'Write your question for the editorial office.', 'required')}${input('Telephone (optional)', 'phone', keep?.phone ?? authorMe.phone ?? '', 'Include country code', 'type="tel"')}<div class="mail-foot small muted"><b>Added automatically</b><br>Manuscript ID · ${esc(m.id)}<br>Title · ${esc(m.title)}<br>Journal · ${esc(j.name)}<br>Author · ${esc(authorMe.name || '—')} · ${esc(authorMe.email)}</div><p class="muted small">${icon('Mail', 14)} Sent as an email in English. Replies come to your email address. Demo only · no email is sent.</p><div class="actions end">${btn('close', 'Cancel', 'btn outline')}<button class="btn">Preview email ${arrow}</button></div></form>`,
  );
}
function contactPreview(f, d) {
  const m = mine[+d.ms],
    j = journals[m.j];
  if (!d.subject.trim() || !d.message.trim()) return feedback('Enter a subject and message.');
  contactDraft = { i: +d.ms, subject: d.subject.trim(), message: d.message.trim(), phone: d.phone.trim() };
  const footer = [
    '—',
    'Manuscript ID: ' + m.id,
    'Title: ' + m.title,
    'Journal: ' + j.name,
    'Author: ' + (authorMe.name || '—'),
    'Email: ' + authorMe.email,
    d.phone.trim() ? 'Telephone: ' + d.phone.trim() : '',
  ]
    .filter(Boolean)
    .join('\n');
  contactDraft.body = contactDraft.message + '\n\n' + footer;
  modal(
    'Check your email',
    `<div class="stack"><div class="mail-meta"><span>To</span><b>${esc(j.email)}</b><span>Reply-to</span><b>${esc(authorMe.email)}</b><span>Subject</span><b>${esc(contactDraft.subject)}</b></div><pre class="mail-body">${esc(contactDraft.body)}</pre><div class="actions end">${btn('contactBack', 'Edit', 'btn outline')}${btn('contactSend', icon('Send', 15) + ' Send email', 'btn')}</div></div>`,
  );
}
function contactSend() {
  const c = contactDraft,
    m = c && mine[c.i];
  if (!m) return;
  record('email', 'EMAIL_AUTHOR_ENQUIRY · ' + m.id + ' · ' + c.subject, journals[m.j].email);
  (m.authorHistory ||= []).push({ time: stamp(), text: 'Email sent to the editorial office: ' + c.subject });
  contactDraft = null;
  dialog.close();
  render(false);
  toast('Email recorded · Demo only, nothing was sent');
}
function onEntry(t) {
  if (t.id === 'record-filter' || t.id === 'invite-search') {
    const group = t.id === 'record-filter' ? '.searchable > *' : 'dialog .pick-list label';
    const q = t.value.trim().toLowerCase();
    $$(group).forEach((e) => (e.hidden = !e.textContent.toLowerCase().includes(q)));
    let hint = $('#zero-search');
    if (!hint) {
      hint = document.createElement('p');
      hint.id = 'zero-search';
      hint.className = 'muted';
      t.closest('label').after(hint);
    }
    hint.textContent = $$(group).some((x) => !x.hidden) ? '' : 'No matches';
  }
  if (t.closest('[data-form=submission]') && t.type !== 'file') {
    captureDraft();
    const hint = $('#draft-state');
    if (hint) hint.textContent = 'Saved in this tab · ' + stamp().slice(-8);
  }
  if (t.form?.dataset.form === 'decision' && t.name === 'choice' && t.value !== 'Accept') {
    let c = t.form.elements.exception;
    if (c) {
      c.checked = false;
      moreChange(c);
    }
  }
}
function formChanged(t) {
  if (t.id === 'board-j') {
    boardJ = +t.value;
    render(false);
  }
  // 通讯地址选填，仅通讯作者显示；切换通讯作者时清空其他作者的地址。
  if (t.name === 'corr')
    $$('.corr-address').forEach((el, i) => {
      el.hidden = i !== +t.value;
      const a = $('input', el);
      a.required = false;
      if (el.hidden) a.value = '';
    });
  if (t.closest('[data-form=submission]') && t.type === 'file') captureDraft();
  if (t.form?.dataset.form === 'submission' && t.name === 'j') {
    captureDraft();
    render(false);
  }
  if (t.form?.dataset.form === 'submission' && t.type === 'checkbox') captureDraft();
  if (t.name === 'exception' && t.checked) {
    let c = t.form.elements.choice;
    c.value = 'Accept';
  }
  if (t.name === 'schedule-id')
    $$('[data-schedule]').forEach((row) => (row.hidden = !!t.value && row.dataset.schedule !== t.value));
}
function finishScreen(key) {
  if ($('#invite-main'))
    $('#invite-main').disabled = !filterQueue().length || !canInvite(submissions[selected]);
  if ($('.write'))
    $('.write h2').insertAdjacentHTML(
      'afterend',
      '<small class="muted" id="draft-state">Auto-save · this tab only</small>',
    );
  if (key === 'desk' && route[1] === 'editor' && route[2] === 'process' && mobile())
    $$('.ledger-row').forEach((x) => x.classList.add('compact'));
  if (
    route[0] === 'desk' &&
    route[1] === 'editor' &&
    !mobile() &&
    $('#reviewers') &&
    !canInvite(submissions[selected])
  ) {
    $$('[data-act="invite"]', $('#reviewers')).forEach((el) => (el.hidden = true));
  }
  localize(app);
}
