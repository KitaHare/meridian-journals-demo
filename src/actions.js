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
      modal(
        'Contact the editorial office',
        `<form data-form="contact" class="stack">${selectField(
          'Manuscript',
          'ms',
          mine.map((m, n) => [n, m.id + ' · ' + m.title]),
          i,
        )}${input('Subject', 'subject', '', '', 'required')}${area('Message', 'message', '', '', 'required')}<p class="muted">Demo · your message will appear in this session only.</p><button class="btn">Send message</button></form>`,
      );
      break;
    case 'process':
      processFilter = id;
      go('desk/editor/process');
      break;
    case 'procTab':
      processFilter = id;
      render(false);
      break;
    case 'decTab':
      decisionFilter = id;
      render(false);
      break;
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
      const [, name, org] = boardMembers(boardJ)[+f.dataset.i];
      selected = +d.ms;
      openInvitation(submissions[selected], { name, org, email: d.email });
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
    case 'contact': {
      let m = mine[+d.ms];
      const message = { id: m.id, title: d.subject, body: d.message, time: stamp() };
      officeMessages.unshift(message);
      record('email', 'Author message · ' + m.id, 'Editorial office');
      dialog.close();
      go('desk/author/messages');
      toast('Message recorded · Demo only');
      break;
    }
    default:
      return false;
  }
  return true;
}
const officeMessages = [];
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
  if (t.name === 'corr')
    $$('.corr-address').forEach((el, i) => {
      el.hidden = i !== +t.value;
      $('input', el).required = !el.hidden;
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
  if (route[2] === 'messages' && ['editor', 'author'].includes(activeRole) && officeMessages.length) {
    $('.work-title').insertAdjacentHTML(
      'afterend',
      officeMessages
        .map(
          (m) =>
            `<article class="panel"><small>${m.id} · ${m.time}</small><h3>${esc(m.title)}</h3><p>${esc(m.body)}</p></article>`,
        )
        .join(''),
    );
  }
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
