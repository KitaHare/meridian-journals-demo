// 原型路由：同一页内切换站点保留本次会话，独立打开或刷新后重置。
function render(reset = true) {
  dialog.close();
  // 重绘前先存下未提交的评审内容，申请延期等操作不会丢失已填文字。
  if ($('[data-form="review"]')) storeReview($('[data-form="review"]'));
  const start = document.documentElement.dataset.entry || '';
  const [path, params] = (location.hash || start).replace(/^#\/?/, '').split('?');
  route = path.split('/');
  query = new URLSearchParams(params || '');
  const key = route[0];
  document.documentElement.lang =
    key === 'design' || key === 'mobile' || localized(key) || (isAdmin() && zh) ? 'zh-CN' : 'en';
  // 嵌入移动端展示页的手机框时隐藏中文演示导航。
  const embedded = window.self !== window.top;
  document.documentElement.classList.toggle('embedded', embedded);
  const view =
    key === 'mobile'
      ? mobilePage()
      : key === 'desk'
        ? deskPage()
        : key === 'preview'
          ? previewPage()
          : isAdmin()
            ? adminPage()
            : key === 'design'
              ? designPage()
              : key === 'invitation'
                ? invitationPage()
                : key === 'review'
                  ? reviewPage()
                  : key === 'submission'
                    ? submissionPage()
                    : key === 'preview-journal'
                      ? journalPreview()
                      : publicPage();
  app.innerHTML = (embedded ? '' : demoNav(key)) + view + (compare && !key ? switcher() : '');
  const title = $('h1')?.innerText.replaceAll('\n', ' ') || 'Meridian Scientific Press';
  document.title = title + ' · MSP';
  if (reset) window.scrollTo(0, 0);
  fileFields(app);
  $('.bell')?.setAttribute('aria-label', 'Notifications');
  $('.signin')?.setAttribute('aria-label', 'My submissions');
  if ($('#invite-main')) $('#invite-main').disabled = !filterQueue().length;
  if (mobile()) $$('.publication input,.publication textarea').forEach((el) => (el.disabled = true));
  finishScreen(key);
  if (afterRender) {
    const f = afterRender;
    afterRender = null;
    f();
  }
}
function flip(inc) {
  const q = new URLSearchParams(location.search);
  q.set('variant', 'ABC'[('ABC'.indexOf(variant) + inc + 3) % 3]);
  location.search = q.toString();
}
function refreshQ() {
  const el = $('#queue-content');
  if (el) {
    el.innerHTML = queueContent();
    if ($('#invite-main'))
      $('#invite-main').disabled = !filterQueue().length || !canInvite(submissions[selected]);
    localize(el);
  }
}
function chooseJournal() {
  modal(
    'Submit a manuscript',
    `<p class="muted">Select a journal to start your submission.</p><div class="pick-journal">${live()
      .map((j) =>
        btn(
          'start:' + j.id,
          `${cover(j)}<span class="grow">${esc(j.name)}<small>${j.open ? esc(j.subject) : 'Submissions paused'}</small></span>${arrow}`,
          'flex',
          j.open ? '' : 'disabled',
        ),
      )
      .join('')}</div>`,
  );
}
function startJ(id, force = false) {
  const j = journals[id];
  if (!j?.live || !j.open) return toast('This journal is not accepting submissions.');
  // 未登录先到投审稿系统登录，登录后仍锁定所选期刊。
  if (!signedIn) return route[0] === 'desk' ? signInModal(+id) : go(signPath(+id));
  if (draft && !force)
    return modal(
      'A draft is already open',
      `<p>Continue your saved draft or replace it with a submission to ${esc(j.name)}.</p><div class="actions end">${link('desk/author/new', 'Continue draft', 'btn outline')}${btn('replace:' + id, 'Replace draft')}</div>`,
    );
  newDraft(+id);
  go('desk/author/new');
}
const getArticle = (id) =>
  id === 'task'
    ? {
        ...tasks[reviewIndex],
        type: 'Review copy',
        abstract:
          'This sample manuscript explores the relationship between local adaptation and network-level behavior. We compare changes over time using a series of matched observations.',
        aff: tasks[reviewIndex].org,
      }
    : id === 'preview'
      ? previewArticle
      : visible().find((a) => a.id === +id);
async function copyText(value, msg = 'Copied') {
  try {
    await navigator.clipboard.writeText(value);
    toast(msg);
  } catch {
    modal('Copy', `<textarea readonly>${esc(value)}</textarea>`);
    $('textarea', dialog).select();
  }
}
// 离线生成一页带样例标识的阅读文件；替换为本地正式 PDF 后直接使用所选文件。
function samplePdf(a) {
  if (a.pdf) return a.pdf;
  let y = 770,
    stream = '';
  const line = (t, size = 12, lead = 19) => {
    const safe = String(t || '')
      .normalize('NFKD')
      .replace(/[^\x20-\x7e]/g, ' ')
      .replace(/[()\\]/g, '\\$&');
    stream += 'BT /F1 ' + size + ' Tf 52 ' + y + ' Td (' + safe + ') Tj ET\n';
    y -= lead;
  };
  function para(txt, size, n, lead) {
    let s = '';
    for (const w of String(txt || '').split(' ')) {
      if (s.length + w.length > n) {
        line(s, size, lead);
        s = '';
      }
      s += w + ' ';
    }
    line(s, size, lead);
    y -= 14;
  }
  line('MERIDIAN SCIENTIFIC PRESS    /    SAMPLE DOCUMENT', 10, 34);
  line(journals[a.j].name, 15, 36);
  para(a.title, 21, 45, 28);
  para(a.authors, 13, 70, 19);
  para(a.aff, 11, 74, 16);
  line('Abstract', 16, 27);
  para(a.abstract.slice(0, 1040), 12, 76, 18);
  line('Prototype only. Not a published scientific paper.', 10);
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length ' + stream.length + ' >>\nstream\n' + stream + 'endstream',
  ];
  let out = '%PDF-1.4\n',
    offsets = '0000000000 65535 f \n';
  objs.forEach((o, i) => {
    offsets += String(out.length).padStart(10, '0') + ' 00000 n \n';
    out += i + 1 + ' 0 obj\n' + o + '\nendobj\n';
  });
  const end = out.length;
  out += 'xref\n0 6\n' + offsets + 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + end + '\n%%EOF';
  return new Blob([out], { type: 'application/pdf' });
}
function act(name, el) {
  const [op, id = ''] = name.split(':'),
    i = +id;
  const parts = name.split(':');
  if (
    flowAction(op, id, i, el, name) ||
    paymentAction(op, id, i, el) ||
    pageAction(op, id, i, el) ||
    guideAction(op, id, i, parts) ||
    reviewerAct(op, id, i, parts) ||
    reviewAction(op, id, i, el) ||
    authorsAction(op, id, i, parts) ||
    managingAction(op, id, i, parts) ||
    journalPageAction(op, id, i, parts) ||
    manageAction(op, id, i, parts, el)
  )
    return;
  switch (op) {
    case 'guide':
      modal('使用说明', $('#guide-content').innerHTML, true);
      dialog.scrollTop = 0;
      $('.modal-head button', dialog).setAttribute('aria-label', '关闭');
      break;
    case 'close':
      dialog.close();
      break;
    case 'menu':
      $('#site-nav').classList.toggle('show');
      break;
    case 'sidebar':
      $('.desk').classList.toggle('side-open');
      break;
    case 'popover': {
      const p = el.closest('.pop-wrap');
      p.classList.toggle('open');
      el.setAttribute('aria-expanded', p.classList.contains('open'));
      break;
    }
    case 'left':
    case 'right':
      flip(op === 'right' ? 1 : -1);
      break;
    case 'color':
      copyText(cssValue(id), '已复制 ' + cssValue(id));
      break;
    case 'choose':
      chooseJournal();
      break;
    case 'start':
    case 'replace':
      startJ(i, op === 'replace');
      break;
    case 'doi':
      copyText(getArticle(id).doi, 'DOI copied');
      break;
    case 'cite': {
      const a = getArticle(id);
      modal(
        'Cite this article',
        `<div class="stack"><p id="citation">${esc(a.authors)}. (${a.date.slice(-4)}). ${esc(a.title)}. <em>${esc(journals[a.j].name)}</em>${a.volume ? ', ' + esc(a.volume) + '(' + esc(a.issue) + ')' : ''}. ${a.doi ? esc(a.doi) : ''}</p>${btn('copyCite', icon('Copy', 16) + ' Copy citation')}</div>`,
      );
      break;
    }
    case 'copyCite': {
      const v = $('#citation').innerText;
      dialog.close();
      copyText(v, 'Citation copied');
      break;
    }
    case 'pdf':
    case 'read': {
      const a = getArticle(id);
      if (!a) return;
      const blob = samplePdf(a);
      if (op === 'pdf') saveFile(blob, 'MSP-' + id + '.pdf');
      else {
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank', 'noopener');
        setTimeout(() => URL.revokeObjectURL(url), 120000);
      }
      break;
    }
    case 'qtab':
      queueStatus = id;
      refreshQ();
      break;
    case 'resetQ':
      queueStatus = queueJ = queueDate = searchText = '';
      render();
      break;
    case 'filters':
      modal(
        'Filter manuscripts',
        `<form class="stack" data-form="filters">${input('Submitted on or after', 'from', queueDate, '', 'type="date"')}<label class="field">Stage<select name="status">${['', 'Initial check', 'In review', 'Decision draft', 'Revision required', 'Revision received', 'Files requested', 'Withdrawal requested', 'Accepted', 'Rejected', 'Withdrawn', 'Published'].map((s) => opt(s, s || 'All stages', queueStatus)).join('')}</select></label><div class="actions end">${btn('resetQ', 'Clear all', 'btn outline')}<button class="btn">Apply filters</button></div></form>`,
      );
      break;
    case 'select':
      selected = i;
      if (route[2] !== 'queue') {
        searchText = queueStatus = queueDate = queueJ = '';
        go('desk/editor/queue');
      } else {
        refreshQ();
        if (innerWidth <= 930) $('#reviewers').scrollIntoView({ behavior: 'smooth' });
      }
      break;
    case 'details':
    case 'decision':
      editorDetail(i, op === 'decision');
      break;
    case 'invite':
      inviteReviewer();
      break;
    case 'help':
      modal(
        'Submission center',
        `<div class="stack"><p>Use the workspace menu at the top right to switch between author, reviewer, editor and production tasks.</p><p class="callout">This is an offline prototype. Files and changes stay in this tab until you refresh. No emails are sent.</p>${link('authors', 'Read the author guidelines ' + arrow)}</div>`,
      );
      break;
    case 'authorTab':
      authorTab = id;
      if ($('#mine-region')) {
        $('#mine-region').innerHTML = authorRegion();
        localize($('#mine-region'));
      } else render(false);
      break;
    case 'mine':
      myDetail(i);
      break;
    case 'draft':
      captureDraft();
      authorTab = '';
      go('desk/author');
      toast('Draft saved in this tab');
      break;
    case 'prev':
      captureDraft();
      step = Math.max(0, step - 1);
      render();
      break;
    case 'review':
      // 工作台内打开：已登录受邀邮箱，不受邮件链接有效期限制。
      if (taskEmail(tasks[i]) !== normEmail(reviewerSession.email)) return toast('Sign in with the invited email to open this review.');
      tasks[i].unlocked = true;
      reviewTab = 'proof';
      go('review/' + reviewToken(tasks[i]));
      break;
    case 'accept':
    case 'decline':
      go('invitation/' + taskToken(tasks[i]) + '/' + (op === 'accept' ? 'agree' : 'decline'));
      break;
    case 'reviewDraft':
      storeReview($('[data-form=review]'));
      toast('Review draft saved in this tab');
      break;
    case 'lockReview':
      {
        const corrected = tasks[reviewIndex]?.status === 'Reopened';
        if (!completeTask(tasks[reviewIndex])) return;
        record('email', (corrected ? 'EMAIL_REVIEW_CORRECTED_NOTICE · ' : 'EMAIL_REVIEW_SUBMITTED_NOTICE · ') + tasks[reviewIndex].id, 'Managing editor');
        go('review/' + reviewToken(tasks[reviewIndex]));
        toast(corrected ? 'Corrected review resubmitted and locked' : 'Review submitted and locked');
      }
      break;
    case 'publish':
      if (production[prodIndex].previewed)
        confirmBox(
          'Publish this article?',
          'This will make the article and its PDF visible in this local preview.',
          'doPublish',
          'Confirm & publish',
        );
      break;
    case 'doPublish':
      publishNow();
      break;
    case 'language':
      zh = !zh;
      render();
      break;
    case 'addJ':
      newJournal();
      break;
    case 'editJ':
      go('admin/journal/' + i);
      break;
    default:
      moreAct(op, id, i, el, name);
  }
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  $$('.pop-wrap.open').forEach((w) => {
    if (!w.contains(e.target) || e.target.closest('a')) {
      w.classList.remove('open');
      w.querySelector('button').setAttribute('aria-expanded', 'false');
    }
  });
  if ($('.side-open') && !e.target.closest('.aside,.side-menu,.demo-nav')) {
    $('.desk').classList.remove('side-open');
    e.preventDefault();
    return;
  }
  if (e.target.closest('.demo-nav')) {
    $('.desk')?.classList.remove('side-open');
    if (e.target.closest('a') && route[0] === 'design') window.scrollTo(0, 0);
  }
  if (e.target.closest('a[href^="#/"]')) {
    dialog.close();
    $('.desk')?.classList.remove('side-open');
    $('#site-nav')?.classList.remove('show');
  }
  if (el) act(el.dataset.act, el);
  if (e.target === dialog) {
    const b = dialog.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
      dialog.close();
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    $$('.open,.side-open,.show').forEach((n) => n.classList.remove('open', 'side-open', 'show'));
  }
  if (
    compare &&
    !route[0] &&
    !dialog.open &&
    !e.target.closest('input,textarea,select,[contenteditable]') &&
    ['ArrowLeft', 'ArrowRight'].includes(e.key)
  )
    flip(e.key === 'ArrowRight' ? 1 : -1);
});
document.addEventListener('input', (e) => {
  const t = e.target;
  onEntry(t);
  if (t.id === 'queue-search') {
    searchText = t.value;
    refreshQ();
  }
  if (t.id === 'pool')
    $$('.candidate').forEach(
      (el) =>
        (el.hidden =
          !el.innerText.toLowerCase().includes(t.value.toLowerCase()) &&
          !el.textContent.toLowerCase().includes(t.value.toLowerCase())),
    );
  moreInput(t);
  if (t.closest('[data-form="production"]') && t.id !== 'sim-fail' && t.id !== 'pa-email') {
    const p = production[prodIndex];
    if (!['approval', 'checked'].includes(t.name)) t.form.elements.approval.checked = false;
    invalidatePreview(p);
    previewArticle = null;
    saveProduction(t.form);
    $('#pdf-name').textContent = p.pdfName;
    $('#preview-state').textContent = 'Details changed. Preview again before publishing.';
    $('[data-act="publish"]').disabled = true;
  }
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.type === 'file' && t.parentElement.matches('.file-pick'))
    t.nextElementSibling.textContent = t.files[0]?.name || lang('选择文件', 'Choose file');
  if (t.dataset.filter) {
    const u = new URLSearchParams(query);
    if (t.value) u.set(t.dataset.filter, t.value);
    else u.delete(t.dataset.filter);
    u.delete('page');
    go(route[0] + '?' + u);
  }
  formChanged(t);
  moreChange(t);
  if (t.id === 'qj') {
    queueJ = t.value;
    refreshQ();
  }
});
document.addEventListener('submit', (e) => {
  const f = e.target;
  if (!f.dataset.form) return;
  e.preventDefault();
  const fd = new FormData(f),
    d = Object.fromEntries(fd);
  if (
    flowSubmit(f, d, fd) ||
    paymentSubmit(f, d, fd) ||
    pageSubmit(f, d, fd) ||
    reviewerSubmit(f, d, fd) ||
    reviewSubmitForms(f, d) ||
    managingSubmit(f, d, fd) ||
    journalPageSubmit(f, d, fd, e.submitter) ||
    manageSubmit(f, d, fd)
  )
    return;
  switch (f.dataset.form) {
    case 'search': {
      const u = route[0] === f.dataset.kind ? new URLSearchParams(query) : new URLSearchParams();
      u.delete('page');
      if (d.q.trim()) u.set('q', d.q.trim());
      else u.delete('q');
      go(f.dataset.kind + '?' + u);
      break;
    }
    case 'filters':
      queueDate = d.from;
      queueStatus = d.status;
      dialog.close();
      refreshQ();
      break;
    case 'invite':
      sendInvites(f, fd, d);
      break;
    case 'decision':
      saveDecision(f);
      break;
    case 'submission':
      captureDraft();
      authorSubmit();
      break;
    case 'supplement':
      authorFiles(f, fd, d);
      break;
    case 'production': {
      saveProduction(f);
      const p = production[prodIndex];
      if (!p.checked || !canPreview(p)) return;
      if (!p.pdf && !p.pdfName) return toast('Upload the final PDF before previewing.');
      if (Boolean(p.volume) !== Boolean(p.issue))
        return toast('Enter both volume and issue, or leave both blank.');
      if (p.doi && articles.some((a) => a.doi?.toLowerCase() === p.doi.toLowerCase()))
        return toast('This DOI is already in use.');
      if (!journals[p.j].live) return toast('The journal must be public before publication.');
      previewArticle = publicCopy(p);
      p.previewed = true;
      go('preview');
      break;
    }
    default:
      moreSubmit(f, d, fd);
  }
});
window.addEventListener('hashchange', () => render());
matchMedia('(max-width:760px)').addEventListener('change', () => {
  if (['desk', 'admin', 'office'].includes(route[0])) {
    captureDraft();
    render(false);
  }
});
render();
