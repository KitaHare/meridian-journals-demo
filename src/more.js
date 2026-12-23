// 扩建功能：时间与日志工具、期刊设置、作者/编辑/审稿人/出版/管理端的新增交互。
// 全部为当前标签页内的演示状态，不发送邮件、不调用后端。

// —— 时间：统一按 UTC+8 记录到秒 ——
const fmt = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const today = () => fmt(new Date());
const stamp = () =>
  new Date()
    .toLocaleString('en-GB', {
      timeZone: 'Asia/Shanghai',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })
    .replace(',', '');
const addDays = (d, n) => {
  const x = new Date(typeof d === 'string' ? Date.parse(d) : d);
  x.setDate(x.getDate() + n);
  return x;
};
const iso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// —— 每本期刊的投稿与评审设置（管理端维护） ——
const settingDefaults = {
  types: 'Research article, Review article, Methods, Short communication',
  formats: 'DOCX, PDF',
  maxSize: 50,
  reply: 5,
  review: 14,
  apc: 1200,
  extension: 42,
  linkDays: 14,
  payment: 'separate',
  poolMode: 'auto',
  doiGate: 'optional',
  min: 2,
  signer: 'Editor-in-chief',
  decl: ['original', 'interests', 'ethics', 'data'],
  specials: '',
};
const settings = {};
const cfg = (j) =>
  j === '' || j == null
    ? settingDefaults
    : (settings[j] ??= { ...settingDefaults, decl: [...settingDefaults.decl] });
const minReports = (j) => +cfg(j).min || 2;
const articleTypes = (j) =>
  cfg(j)
    .types.split(',')
    .map((t) => t.trim())
    .filter(Boolean);
// 当前征稿中的特刊（按刊在「投稿与评审设置」维护，逗号分隔）。
const specialIssues = (j) =>
  j === '' || j == null
    ? []
    : String(cfg(j).specials || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
cfg(1).specials = 'Thermal Materials 2027, Architected Metals';
cfg(0).specials = 'Cell Mechanics';
cfg(2).specials = 'Navigation and Memory';

// —— 邮件、同步与操作日志（管理端「邮件与日志」读取） ——
const logs = [
  {
    time: '12 Dec 2026 09:14:22',
    kind: 'email',
    what: 'EMAIL_REVIEW_INVITE · JMS-2026-014',
    who: 'priya.desai@example.org',
    status: 'Failed',
  },
  {
    time: '11 Dec 2026 16:40:05',
    kind: 'email',
    what: 'EMAIL_SUBMISSION_CONFIRM · JMS-2026-017',
    who: 'marco.rossi@example.org',
    status: 'Sent',
  },
  {
    time: '8 Dec 2026 10:30:12',
    kind: 'sync',
    what: 'Published JMS-2026-002 to the website',
    who: 'Rina Patel',
    status: 'Sent',
  },
  {
    time: '7 Dec 2026 15:02:51',
    kind: 'action',
    what: 'Clinical Medicine Review · submissions paused',
    who: 'Tom Hale',
    status: 'Done',
  },
];
logs.forEach((l) => (l.sys = l.kind === 'action' ? 'site' : 'sub'));
logs.push({ ...logs.find((l) => l.kind === 'sync'), sys: 'site' });
function record(kind, what, who = '', st = kind === 'action' ? 'Done' : 'Sent') {
  // 每个系统只记自己的操作；经接口写到官网的内容，官网一侧也留一条。
  const l = { time: stamp(), kind, what, who, status: st, sys: sysKey() };
  logs.unshift(l);
  if (kind === 'sync' && l.sys === 'sub' && st !== 'Failed') logs.unshift({ ...l, sys: 'site' });
}
// 同一稿号在作者端与编辑端各有一份演示对象，这里同步状态并写入历史（共享数组只写一次）。
function syncMs(id, patch = {}, text = '') {
  const list = [...mine, ...submissions].filter((x) => x.id === id);
  list.forEach((x) => Object.assign(x, patch));
  if (text && patch.status)
    for (const m of mine.filter((x) => x.id === id))
      (m.authorHistory ||= []).push({
        time: stamp(),
        text: patch.status + (patch.v ? ' · V' + patch.v : ''),
      });
  if (text) new Set(list.map((x) => (x.history ||= []))).forEach((h) => h.push({ time: stamp(), text }));
  return list;
}
let signedIn = false,
  simFail = false,
  afterRender = null,
  authorMe = { name: 'Mina Chen', email: 'mina.chen@example.org', aff: 'Westbridge University' },
  pendingMe = null;

// —— 作者：分步校验、正式提交、回执、补件/返修与撤稿 ——
function authorSubmit() {
  const d = draft,
    j = journals[d.j];
  if (!j?.open || !j.live) return toast('This journal is not accepting submissions.');
  if (step === 0) {
    if (!sources.includes(d.source)) return toast('Choose how this manuscript came to the journal.');
    if (d.source === 'Special issue call for papers' && !d.special) return toast('Choose the special issue.');
    if (d.special && !specialIssues(d.j).includes(d.special)) return toast('This special issue is not open for this journal.');
  }
  if (step === 1) {
    const words = d.abstract.trim().split(/\s+/).filter(Boolean).length,
      keys = d.keys.split(/[,;]/).filter((k) => k.trim()).length;
    if (words > 350) return toast(`The abstract has ${words} words. Please keep it to 350 or fewer.`);
    if (keys < 3 || keys > 6) return toast(`Enter 3–6 keywords (now ${keys}).`);
  }
  if (step === 2) {
    const c = d.people[d.corr];
    if (!c) return toast('Mark one corresponding author.');
    if (!c.email) return toast('The corresponding author needs an email address.');
    const mails = d.people.map((p) => p.email.toLowerCase()).filter(Boolean);
    if (new Set(mails).size !== mails.length) return toast('Each author needs a different email address.');
    if (d.people.some((p) => p.orcid && !/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(p.orcid)))
      return toast('ORCID iDs use the format 0000-0000-0000-0000.');
  }
  if (step === 3) {
    const problem = prefProblem(d);
    if (problem) return toast(problem);
  }
  if (step === 4 && !filesValid(d)) return;
  if (step < lastStep) {
    step++;
    render();
    return;
  }
  if (!d.files.main || !d.files.review) return toast('Please select both required files.');
  const id = newManuscriptId(j),
    history = [{ time: stamp(), text: 'V1 submitted · receipt generated' }],
    m = {
      id,
      j: j.id,
      title: d.title,
      authors: d.people.map((p) => p.name).join(', '),
      status: 'Initial check',
      date: today(),
      time: stamp() + ' UTC+8',
      v: 1,
      history,
      authorHistory: [...history],
      people: d.people,
      correspondent: d.people[d.corr].name,
      submitter: authorMe.email,
      submission: { ...d },
      versions: [{ v: 1, files: reviewFiles(d) }],
      letters: [],
      files: Object.values(d.files).map((f) => f.name),
      type: d.type,
      source: d.source || 'Direct submission',
      special: d.special || '',
      abstract: d.abstract,
      keys: d.keys,
    };
  mine.splice(1, 0, m);
  submissions.unshift({ ...m, reviewers: [], due: fmt(workDays(1)), handler: defaultHandler(j.id) });
  // 首次正式投稿后作者进入候选库（入库不等于审稿人）：按邮箱合并，同一作者追加文章与研究方向，不覆盖历史。
  addToPool(d.people, { id, j: j.id, title: d.title, keys: d.keys, date: today() });
  record('email', 'EMAIL_SUBMISSION_CONFIRM · ' + id, d.people[d.corr].email);
  record('email', 'New submission notice · ' + id, 'Editorial office');
  notifyCoauthors(m, 'submitted');
  draft = null;
  step = 0;
  authorTab = '';
  queueJ = queueDate = queueStatus = searchText = '';
  selected = 0;
  afterRender = () => receiptModal(m);
  go('desk/author');
}
function addToPool(people, entry) {
  for (const p of people) {
    const paper = { ...entry },
      area = (p.field || '').trim(),
      found = p.email && pool.find((x) => normEmail(x.email) === normEmail(p.email));
    if (found) {
      found.papers.push(paper);
      found.phone = p.phone || found.phone;
      if (area && !found.field.toLowerCase().includes(area.toLowerCase())) found.field = [found.field, area].filter(Boolean).join('; ');
    } else if (p.email)
      pool.push({
        name: p.name,
        org: p.aff,
        field: area,
        email: p.email,
        phone: p.phone || 'Not provided',
        pending: cfg(entry.j).poolMode === 'approval',
        papers: [paper],
      });
  }
}
function receiptModal(m) {
  modal(
    'Submission received',
    `<div class="stack"><div class="receipt"><div><small>Manuscript number</small><b>${esc(m.id)}</b></div><div><small>Version</small><b>V${m.v}</b></div><div><small>Submitted</small><b>${esc(m.time)}</b></div></div><p><b>${esc(m.title)}</b><br>${esc(journals[m.j].name)} · ${esc(m.type)}</p><p class="muted small">${(m.files || []).map(esc).join(' · ')}</p><p class="callout">A confirmation has been recorded for the corresponding author and the editorial office. Submitted files are locked; any change goes through the editorial office.</p><div class="actions end">${btn('receipt:' + mine.indexOf(m), icon('FileDown', 16) + ' Download receipt (PDF)', 'btn outline')}${btn('close', 'Done')}</div></div>`,
  );
}
function authorFiles(f, fd, d) {
  const s = mine[+f.dataset.index];
  if (!canAct(s)) return toast('Only the corresponding author can send files.');
  let patch, text, names;
  if (s.status === 'Revision required') {
    const files = ['clean', 'tracked', 'response'].map((k) => fd.get(k));
    if (files.some((x) => !x?.size))
      return toast('Upload the clean manuscript, the tracked version and the response letter.');
    const exhibits = ['figures', 'tables'].flatMap((k) => fd.getAll(k)).filter((x) => x.size);
    names = [...files, ...exhibits].map((x) => x.name).join(', ');
    const current = submissions.find((x) => x.id === s.id);
    const versions = [
      ...(s.versions || [{ v: s.v, files: [] }]),
      { v: s.v + 1, files: [files[0], files[2], ...exhibits], tracked: files[1], captions: d.captions },
    ];
    const prior = [
      ...(current?.rounds || []),
      {
        v: s.v,
        reports: current?.reviewers.filter((x) => x.status === 'Submitted') || [],
        choice: s.lastChoice || s.letters?.at(-1)?.type,
      },
    ];
    patch = {
      status: 'Revision received',
      v: s.v + 1,
      versions,
      rounds: prior,
      reviewers: [],
      choice: null,
      letter: '',
      release: [],
      exception: false,
      reason: '',
      due: fmt(workDays(3)),
      rules: null,
    };
    text = `V${s.v + 1} submitted · V${s.v} and its reviews kept`;
  } else {
    names = fd.get('file')?.name || '';
    patch = { status: 'Initial check' };
    text = 'Requested file sent: ' + names;
  }
  patch.authorNote = { upload: fd.get('file'), time: stamp(), note: d.note || 'No note', files: names };
  if (!submissions.some((x) => x.id === s.id))
    submissions.unshift({
      ...s,
      authors: s.authors || 'Mina Chen',
      reviewers: [],
      due: fmt(addDays(new Date(), 3)),
    });
  syncMs(s.id, patch, text);
  record('email', 'Author files received · ' + s.id, 'Editorial office');
  notifyCoauthors(s, patch.v ? 'revision V' + patch.v + ' submitted' : 'files sent');
  authorTab = '';
  render();
  toast('Files received · ' + s.id + (patch.v ? ' · V' + patch.v : ''));
}

// —— 编辑：批量邀请、催审、自动取消、延期、初审、决定草拟与签发 ——
function remindReviewer(i) {
  const s = submissions[selected],
    r = s.reviewers[i];
  if (r.lastAt && Date.now() - r.lastAt < 60000)
    return toast('A reminder to ' + r.name + ' was just sent. It will not be sent twice.');
  r.lastAt = Date.now();
  (r.reminders ||= []).push(stamp());
  record('email', 'EMAIL_REVIEW_REMINDER · ' + s.id, r.name);
  syncMs(s.id, {}, 'Manual reminder sent to ' + r.name);
  refreshQ();
  if (dialog.open) editorDetail(selected);
  toast('Reminder recorded for ' + r.name + ' · Demo only');
}
// 两位专家接受后，其余待回复邀请自动取消；编辑仍可继续补邀。
function autoCancel(s) {
  const yes = s.reviewers.filter((r) =>
    ['Accepted', 'Submitted', 'Extension requested', 'Reopened'].includes(r.status),
  ).length;
  const open = s.reviewers.filter((r) => r.status === 'Invited');
  if (yes >= 2 && open.length) {
    open.forEach((r) =>
      updateReview(r, { status: 'Cancelled', note: 'Cancelled automatically after two reviewers accepted' }),
    );
    syncMs(s.id, {}, `${open.length} pending invitation(s) cancelled automatically`);
    toast('Two reviewers accepted · remaining invitations cancelled');
  }
}
function reviewerAction(op, i) {
  const s = submissions[selected],
    r = s.reviewers[i];
  const set = (patch, text) => {
    updateReview(r, patch);
    syncMs(s.id, {}, text);
    record('action', text + ' · ' + s.id, 'Editor');
  };
  if (op === 'rcancel')
    set(
      { status: 'Cancelled', note: 'Cancelled by the editor on ' + today() },
      'Invitation cancelled for ' + r.name,
    );
  if (op === 'rextend') return extendForm(s, r, i);
  if (op === 'rapprove')
    set(
      {
        status: 'Accepted',
        date: fmt(addDays(r.date, r.ext.days)),
        extended: (r.extended || 0) + r.ext.days,
        ext: null,
      },
      'Extension approved for ' + r.name,
    );
  if (op === 'rdeny') set({ status: 'Accepted', ext: null }, 'Extension declined for ' + r.name);
  if (op === 'rdecline')
    set(
      { status: 'Declined', note: 'Declined on ' + today() + ' · suggested an alternative reviewer' },
      r.name + ' declined',
    );
  if (op === 'raccept') {
    set({ status: 'Accepted', date: actualDeadline(s, r) }, r.name + ' accepted the invitation');
    // 首次接受邀请：该邮箱账号增加审稿人身份。
    if (grantReviewer(r.email, r.name)) toast('Reviewer role enabled for ' + r.email);
    record('email', 'EMAIL_REVIEW_THANKS · ' + s.id, r.email);
    autoCancel(s);
  }
  refreshQ();
  if (dialog.open) editorDetail(selected);
}
const defaultLetters = {
  Accept:
    'We are pleased to accept your manuscript for publication. The production team will contact you about the final files.',
  'Minor revision':
    'The reviewers recommend minor revisions. Please submit your revised manuscript within 14 days with a point-by-point response.',
  'Major revision':
    'The reviewers recommend major revisions. Please submit your revised manuscript within 30 days with a point-by-point response. It will usually be reviewed again.',
  Reject:
    'After careful consideration, we are unable to accept your manuscript for publication in this journal.',
  'Request files':
    'Please provide the missing files listed below so that we can continue processing your manuscript.',
};
function readDecision(s, form) {
  const fd = new FormData(form);
  s.choice = fd.get('choice');
  s.letter = fd.get('letter');
  s.exception = s.choice === 'Accept' && fd.has('exception');
  s.reason = fd.get('reason') || '';
  s.release = fd.getAll('release');
  return fd;
}
function saveDecision(f) {
  const s = submissions[selected];
  readDecision(s, f);
  if (!validDecision(s)) return;

  s.status = 'Decision draft';
  syncMs(s.id, {}, 'Decision drafted: ' + s.choice + (s.exception ? ' (exception requested)' : ''));
  queueStatus = '';
  dialog.close();
  render(false);
  toast('Decision draft saved · Not issued');
}
const releasedReports = (s) =>
  s.reviewers
    .filter((r) => r.status === 'Submitted')
    .map((r, k) => ({ k, text: r.publicNote || (r.authorFile ? 'See the attached file.' : sampleComments[k % 3]), file: r.authorFile || null }))
    .filter((c) => !s.release || s.release.includes(String(c.k)));
const releasedComments = (s) => releasedReports(s).map((c) => c.text + (c.file ? '\n[Attached: ' + c.file.name + ']' : ''));
function letterPreview(i) {
  const s = submissions[i],
    form = $('[data-form="decision"]');
  selected = i;
  if (form) readDecision(s, form);
  if (!validDecision(s)) return;
  const comments = s.choice === 'Request files' ? [] : releasedComments(s);
  modal(
    'Decision letter preview',
    `<div class="stack letter-preview"><p class="muted small">To: corresponding author · ${esc(s.id)} · ${esc(journals[s.j].name)}</p><h3>Decision: ${esc(s.choice || 'Not selected')}</h3><p>Dear ${esc(s.correspondent || s.authors.split(',')[0])},</p><p>${esc(s.letter || defaultLetters[s.choice] || '')}</p>${comments.map((c, k) => `<div class="comment"><small>Reviewer ${k + 1}</small><p>${esc(c).replace(/\n/g, '<br>')}</p></div>`).join('')}<p>Kind regards,<br>${esc(signatureOf(s.handler && s.handler !== 'Unassigned' ? s.handler : 'Editorial Office')).replace(/\n/g, '<br>')}</p><p class="muted small">${icon('LockKeyhole', 14)} Reviewer identities and confidential comments are not included.</p><div class="actions end">${btn('decision:' + i, 'Back to draft', 'btn outline')}${btn('issue:' + i, icon('BadgeCheck', 15) + ' Sign & issue', 'btn', maySign(s) && s.choice ? '' : 'disabled title="Only the editor-in-chief can issue"')}</div>${maySign(s) ? '' : '<p class="muted small">You are acting as managing editor. Switch to editor-in-chief on the Decisions page to sign.</p>'}</div>`,
  );
}
function issueDecision(i) {
  const s = submissions[i];
  if (!maySign(s) || !validDecision(s)) return;
  if (!s.choice) return toast('Choose a decision first.');
  if (s.choice === 'Accept' && countForDecision(s) < threshold(s) && !s.exception)
    return toast(`At least ${threshold(s)} reports are required to accept.`);
  const next = {
    Accept: 'Accepted',
    Reject: 'Rejected',
    'Minor revision': 'Revision required',
    'Major revision': 'Revision required',
    'Request files': 'Files requested',
  }[s.choice];
  const days = { 'Minor revision': 14, 'Major revision': 30, 'Request files': 7 }[s.choice] || 0;
  const letter = {
    date: today(),
    type: s.choice,
    text: s.letter || defaultLetters[s.choice],
    comments: s.choice === 'Request files' ? [] : releasedComments(s),
    files: s.choice === 'Request files' ? [] : releasedReports(s).map((c) => c.file),
  };
  const list = syncMs(
    s.id,
    {
      status: next,
      lastChoice: s.choice,
      issuedAt: stamp(),
      due: days ? fmt(addDays(new Date(), days)) : s.due,
      request: s.choice === 'Request files' ? s.letter || defaultLetters['Request files'] : undefined,
    },
    (actingEIC ? 'Decision issued by the editor-in-chief: ' : 'Issued by authorized editor: ') +
      s.choice +
      (s.exception ? ' · exception approved: ' + s.reason : ''),
  );
  new Set(list.map((x) => (x.letters ||= []))).forEach((l) => l.push(letter));
  s.reviewers
    .filter((r) => ['Invited', 'Extension requested', 'Accepted'].includes(r.status))
    .forEach((r) => updateReview(r, { status: 'Cancelled', note: 'Closed after the decision' }));
  record('email', 'EMAIL_DECISION · ' + s.id + ' · ' + s.choice, 'Corresponding author');
  if (next === 'Accepted' && !production.some((p) => p.id === s.id))
    production.push({
      id: s.id,
      j: s.j,
      title: s.title,
      authors: s.authors,
      aff: s.people?.map((p) => p.aff).join('; ') || 'Westbridge University',
      fund: s.submission?.fund || '',
      received: s.date,
      accepted: today(),
      type: s.type || 'Research article',
      abstract: s.abstract || 'Abstract to be confirmed by the production editor.',
      keys: s.keys || 'to be confirmed',
      checked: false,
      pdfName: '',
    });
  if (next === 'Accepted') ensureBilling(production.find((x) => x.id === s.id));
  dialog.close();
  render(false);
  toast(
    'Decision issued · ' +
      s.choice +
      (next === 'Accepted' ? ' · added to the production queue' : '') +
      ' · email recorded',
  );
}

// —— 出版：发布同步、失败重试、归卷期、更正、撤回、DOI 导出 ——
function publishNow(retry = false) {
  const p = production[prodIndex];
  if (p.published || !p.previewed || !p.checked || !journals[p.j].live || !canPreview(p))
    return toast('Check the article and preview this version first.');
  if (simFail && !retry) {
    p.sync = { state: 'failed', at: stamp(), reason: 'The website did not respond within 30 seconds.' };
    record('sync', 'Publish ' + p.id + ' · website timeout', 'Production', 'Failed');
    dialog.close();
    render(false);
    return toast('Sync failed · the article is not public · use Retry');
  }
  publishOk(p);
}
function publishOk(p) {
  // 唯一公开编号：重试或重复点击都只生成一篇官网文章。
  if (p.publicId == null) p.publicId = Math.max(...articles.map((a) => a.id)) + 1;
  if (!articles.some((a) => a.id === p.publicId)) articles.unshift({ ...publicCopy(p), id: p.publicId });
  p.published = true;
  p.sync = { state: 'ok', at: stamp() };
  previewArticle = null;
  p.doiStatus = p.doi ? 'Ready for registration' : 'Not assigned';
  syncMs(p.id, { status: 'Published' }, 'Published online');
  record('sync', 'Published ' + p.id + ' to the website', 'Production');
  record('email', 'EMAIL_ONLINE_PUBLISHED · ' + p.id, 'Authors and editorial office');
  go('desk/production/history');
  toast('Published · public link returned');
}
function csvFile(rows, name) {
  const cell = (v) => '"' + String(v ?? '').replaceAll('"', '""') + '"';
  saveFile(new Blob(['﻿' + rows.map((r) => r.map(cell).join(',')).join('\n')], { type: 'text/csv' }), name);
}
function doiCsv() {
  const base = location.href.split('#')[0];
  csvFile(
    [
      ['DOI', 'Title', 'Authors', 'Journal', 'Published', 'Volume', 'Issue', 'URL'],
      ...production
        .filter((p) => p.published)
        .map((p) => articles.find((a) => a.id === p.publicId))
        .filter(Boolean)
        .map((a) => [
          a.doi || '',
          a.title,
          a.authors,
          journals[a.j].name,
          a.date,
          a.volume || '',
          a.issue || '',
          base + '#/article/' + a.id,
        ]),
    ],
    'doi-metadata.csv',
  );
}
const pubArticle = (k) => articles.find((a) => a.id === production[k].publicId);

// —— 审稿人候选库 ——
function personModal(i) {
  const p = pool[i],
    all = isAdmin(),
    L = lang,
    papers = p.papers.filter((x) => all || editorJournals.includes(x.j));
  modal(
    esc(p.name),
    `<div class="stack"><p>${esc(p.org)}</p><p><small class="muted">${L('研究方向', 'Research area')}</small><br>${p.field ? esc(p.field) : `<span class="muted">${L('作者未填写', 'Not provided by the author')}</span>`}</p><p><span class="badge ${hasReviewer(p.email) ? 'green' : ''}">${hasReviewer(p.email) ? L('审稿人 · 已接受过邀请', 'Reviewer · has accepted an invitation') : L('候选人 · 尚未接受邀请', 'Candidate · no accepted invitation yet')}</span>${p.pending ? ` <span class="badge amber">${L('待批准后可邀审', 'Awaiting approval to invite')}</span>` : ''}</p>${sameName(p).length ? `<div class="callout amber">${L('库中另有同名人员，邮箱不同，按不同人员保存：', 'Another person with the same name and a different email is stored separately: ')}${sameName(p).map((x) => esc(x.email + ' · ' + x.org)).join('; ')}</div>` : ''}<div class="two contact"><div><small class="muted">${L('邮箱', 'Email')}</small><p>${esc(p.email)}</p></div><div><small class="muted">${L('电话', 'Phone')}</small><p>${esc(p.phone)}</p></div></div>${manualVisible(p, all) ? `<h4>${L('手动添加','Manual entry')} · ${p.manual.j == null ? L('未指定期刊', 'No journal specified') : esc(journals[p.manual.j].name)}</h4>
    <div><b>${L('发表过的文章题目','Published article titles')} (${p.manual.titles.length})</b>${p.manual.titles.map(t => `<p>${esc(t)}</p>`).join('')}</div>
    ${p.manual.notes ? `<p>${L('备注','Notes')} · ${esc(p.manual.notes)}</p>` : ''}` : ''}<h4>${L('历次投稿', 'Submitted articles')} (${papers.length})</h4><div class="paper-mini">${papers.map((x) => `<div><small>${esc(x.id)} · ${esc(journals[x.j].name)} · ${esc(x.date)}</small><b>${esc(x.title)}</b><span class="muted small">${esc(x.keys)}</span></div>`).join('')}</div><p class="muted small">${L('仅供内部使用，电话与邮箱不公开。当前稿件的作者不能评审自己的论文。', 'Internal use only; contact details are never public. Authors of a manuscript cannot be invited to review it.')}</p></div>`,
  );
}
function poolCsv(all) {
  const rows = [
    ['Name', 'Email', 'Phone', 'Institution', 'Research area', 'Reviewer role', 'Manuscript ID', 'Title', 'Journal', 'Keywords', 'Submitted', 'Source', 'Published article titles', 'Notes'],
  ];
  for (const p of $$('.candidate:not([hidden])').map((el) => pool[+el.dataset.act.split(':')[1]])) {
    const info = [p.name, p.email, p.phone, p.org, p.field || '', hasReviewer(p.email) ? 'Reviewer' : 'Candidate'];
    if (manualVisible(p, all))
      rows.push([...info, '', '', journals[p.manual.j]?.name ?? '', '', '', 'Manual', p.manual.titles.join(' | '), p.manual.notes]);
    for (const x of allowedPapers(p, all))
      rows.push([...info, x.id, x.title, journals[x.j].name, x.keys, x.date, 'Submission', '', '']);
  }
  csvFile(rows, 'reviewer-pool.csv');
}

// —— 登录（演示）：从官网点投稿时登录，登录后仍锁定所选期刊 ——
function signInForm(id, mode = 'signin') {
  const j = journals[id];
  return `<form class="stack" data-form="signin" data-j="${id}" data-mode="${mode}">${j ? `<p class="callout">${icon('LockKeyhole', 15)} Submitting to <b>${esc(j.name)}</b>. The journal stays selected after you sign in.</p>` : ''}${mode === 'register' ? '<div class="two">' + input('Given name', 'given', '', '', 'required') + input('Family name', 'family', '', '', 'required') + '</div>' + input('Institution', 'org', '', '', 'required') + input('ORCID (optional)', 'orcid') : ''}${input('Email', 'email', mode === 'signin' ? authorMe.email : mode === 'register' ? pendingMe?.email : '', 'you@institution.org', 'type="email" required autocomplete="off"')}${mode === 'forgot' ? '' : input('Password', 'pw', '', 'At least 8 characters', 'type="password" required minlength="8" autocomplete="new-password"')}${mode === 'register' ? input('Confirm password', 'repeat', '', 'Repeat your password', 'type="password" required autocomplete="new-password"') + '<p class="muted small">At least 8 characters including uppercase, lowercase, a number and a special character.</p>' : ''}<button class="btn">${{ register: 'Create account', forgot: 'Send reset link' }[mode] || 'Sign in'}</button><div class="between">${mode === 'signin' ? btn('authMode:' + id + ':register', 'Create an account', 'link') + btn('authMode:' + id + ':forgot', 'Forgot password?', 'link') : btn('authMode:' + id + ':signin', 'Back to sign in', 'link')}</div><p class="muted small">Offline demo · use test details only. No email will be sent.</p></form>`;
}
function signInModal(id, mode = 'signin') {
  if (route[0] === 'submission') return go(signPath(id, mode));
  modal({ register: 'Create an account', forgot: 'Reset your password' }[mode] || 'Sign in to submit', signInForm(id, mode));
}

// —— 统一的新增动作入口（由 app.js 的 act 调用） ——
function moreAct(op, id, i, el, name) {
  const parts = name.split(':');
  switch (op) {
    case 'guidelines':
      return guidelinesModal(id);
    case 'fileIssue':
      return modal(
        'Report a problem with this file',
        `<form class="stack" data-form="fileIssue"><label class="field">Problem<select name="kind">${['The PDF does not open', 'Pages or figures are missing', 'The download is slow or fails', 'Something else'].map((v) => opt(v, v)).join('')}</select></label>${area('Details (optional)', 'details', '', 'Browser, device or page number')}${input('Your email (optional)', 'email', '', 'For a reply', 'type="email"')}<button class="btn">Send report</button><p class="muted small">Demo only · nothing is sent.</p></form>`,
      );
    case 'acting':
      actingEIC = !!i;
      return render(false);
    case 'letter':
      return letterPreview(i);
    case 'issue':
      return issueDecision(i);
    case 'returnFiles':
      return modal(
        'Return for files',
        `<form class="stack" data-form="returnFiles" data-index="${i}"><p><b>${esc(submissions[i].id)}</b> keeps its manuscript number.</p>${area('What is missing', 'note', '', 'e.g. Declaration of interests', 'required')}${input('Due date', 'due', iso(addDays(new Date(), 7)), '', 'type="date" required')}<p class="muted small">Reminders go to the author every 2 days. After three reminders without a reply, the manuscript is returned.</p><div class="actions end">${btn('close', 'Cancel', 'btn outline')}<button class="btn">Return to author</button></div></form>`,
      );
    case 'deskReject': {
      const s = submissions[i];
      Object.assign(s, {
        choice: 'Reject',
        letter:
          'After an initial assessment, the editors have decided not to send your manuscript for peer review. ' +
          defaultLetters.Reject,
        status: 'Decision draft',
      });
      syncMs(s.id, {}, 'Initial assessment: declined without review (draft)');
      render(false);
      return editorDetail(i, true);
    }
    case 'withdrawOk': {
      const s = submissions[i];
      closeProduction(s);
      s.reviewers
        .filter((r) => ['Invited', 'Accepted', 'Extension requested'].includes(r.status))
        .forEach((r) => updateReview(r, { status: 'Cancelled', note: 'Cancelled after withdrawal' }));
      syncMs(s.id, { status: 'Withdrawn' }, 'Withdrawal confirmed; open reviews stopped');
      record('email', 'Withdrawal confirmed · ' + s.id, 'Corresponding author');
      render(false);
      return toast('Withdrawal confirmed · ' + s.id);
    }
    case 'remind':
      return remindReviewer(i);
    case 'rcancel':
    case 'rextend':
    case 'rapprove':
    case 'rdeny':
    case 'raccept':
    case 'rdecline':
      return reviewerAction(op, i);
    case 'person':
      return personModal(i);
    case 'csv':
      return poolCsv(i === 1);
    case 'receipt': {
      const m = mine[i];
      return saveFile(
        samplePdf({
          j: m.j,
          title: 'Submission receipt ' + m.id,
          authors: m.authors,
          aff: 'Submitted ' + m.time + ' · Version ' + m.v,
          abstract:
            'Manuscript title: ' +
            m.title +
            '. Article type: ' +
            (m.type || 'Research article') +
            '. Files: ' +
            (m.files || []).join(', ') +
            '. All required declarations were confirmed. Submitted files are locked; changes go through the editorial office.',
        }),
        m.id + '-receipt.pdf',
      );
    }
    case 'withdraw':
      return modal(
        'Request withdrawal',
        `<form class="stack" data-form="withdraw" data-index="${i}"><p>${esc(mine[i].id)} · ${esc(mine[i].title)}</p>${area('Reason', 'reason', '', 'Tell the editorial office why you want to withdraw', 'required')}${mine[i].people.length > 1 ? `<p class="callout">All authors should agree before you send this. We will email the other authors: ${mine[i].people.filter((p) => p !== correspondingOf(mine[i])).map((p) => esc(p.name)).join(', ')}.</p>` : ''}<p class="muted small">The editorial office confirms the request. Open reviews and reminders then stop.</p><div class="actions end">${btn('close', 'Cancel', 'btn outline')}<button class="btn danger">Send request</button></div></form>`,
      );
    case 'addAuthor':
      captureDraft();
      draft.people.push({ name: '', email: '', aff: '', orcid: '' });
      return render(false);
    case 'rmAuthor':
      captureDraft();
      draft.people.splice(i, 1);
      if (draft.corr >= draft.people.length || draft.corr === i) draft.corr = 0;
      else if (draft.corr > i) draft.corr--;
      return render(false);
    case 'mvAuthor': {
      captureDraft();
      const k = +parts[1],
        to = k + +parts[2],
        list = draft.people;
      [list[k], list[to]] = [list[to], list[k]];
      if (draft.corr === k) draft.corr = to;
      else if (draft.corr === to) draft.corr = k;
      return render(false);
    }
    case 'askExt':
      return requestExtension(tasks[reviewIndex]);
    case 'rwithdraw':
      return modal(
        'Withdraw from this review',
        `<form class="stack" data-form="rwithdraw">${area('Reason', 'reason', '', 'The editor will invite another reviewer', 'required')}<button class="btn danger">Withdraw</button></form>`,
      );
    case 'prod':
      prodIndex = i;
      return render(false);
    case 'retrySync':
      return publishNow(true);
    case 'doiCsv':
      return doiCsv();
    case 'assign': {
      const a = pubArticle(i);
      return modal(
        'Assign to a volume and issue',
        `<form class="stack" data-form="assign" data-index="${i}"><p>${esc(a.title)}</p><div class="two">${input('Volume', 'volume', a.volume, '', 'type="number" min="1" required')}${input('Issue', 'issue', a.issue, '', 'type="number" min="1" required')}</div><p class="muted small">The article address and DOI stay the same.</p><button class="btn">Update website</button></form>`,
      );
    }
    case 'correct': {
      const a = pubArticle(i);
      return modal(
        'Publish a correction',
        `<form class="stack" data-form="correct" data-index="${i}">${input('Title', 'title', a.title, '', 'required')}${area('Abstract', 'abstract', a.abstract, '', 'required')}${input('Keywords', 'keys', a.keys, '', 'required')}${area('Public correction note', 'note', '', 'Shown on the article page', 'required')}<p class="muted small">Creates version ${(a.versions?.length || 0) + 2}. The previous version is kept in the record.</p><button class="btn">Publish correction</button></form>`,
        true,
      );
    }
    case 'retract':
      return modal(
        'Retract this article',
        `<form class="stack" data-form="retract" data-index="${i}"><p>${esc(pubArticle(i).title)}</p>${area('Public retraction notice', 'reason', '', '', 'required')}<p class="muted small">The article stays online with the notice. Its DOI is never reused.</p><button class="btn danger">Retract article</button></form>`,
      );
    case 'modToggle':
      homeModules[i].on = el.checked;
      record(
        'action',
        'Home page module ' + (el.checked ? 'shown' : 'hidden') + ': ' + homeModules[i].name,
        'Tom Hale',
      );
      return toast(lang('首页已更新', 'Home page updated'));
    case 'modMove': {
      const k = +parts[1],
        to = k + +parts[2];
      [homeModules[k], homeModules[to]] = [homeModules[to], homeModules[k]];
      return render(false);
    }
    case 'pgEdit':
      return pageEditor(id);
    case 'pgSave':
    case 'pgPrev': {
      const p = policyOf(id);
      p.draft = $('#pg-text')?.value ?? p.draft;
      if (op === 'pgSave') {
        render(false);
        pageEditor(id);
        return toast(lang('草稿已保存，官网未改变', 'Draft saved · website unchanged'));
      }
      return modal(
        lang('预览：', 'Preview: ') + esc(p.title),
        `<p class="callout amber">${lang('预览 · 尚未发布', 'Preview · not published')}</p><div class="prose policy-body in-modal">${md(p.draft)}</div><div class="actions end">${btn('pgEdit:' + id, lang('返回编辑', 'Back to editing'), 'btn outline')}${btn('pgPub:' + id, lang('发布', 'Publish'))}</div>`,
        true,
      );
    }
    case 'pgPub': {
      const p = policyOf(id);
      p.body = $('#pg-text')?.value ?? p.draft ?? p.body;
      p.draft = null;
      p.updated = today();
      record('action', 'Published page: ' + p.title, 'Tom Hale');
      render(false);
      return toast(lang('已发布到官网', 'Published to the website'));
    }
    case 'pgDiscard':
      policyOf(id).draft = null;
      render(false);
      return pageEditor(id);
    case 'archiveJ':
      return confirmBox(
        lang('封存期刊？', 'Archive journal?'),
        lang(
          '封存后期刊不在官网展示、不接受投稿；数据与论文记录保留，不会删除。',
          'The journal is hidden and closed to submissions. Its data and articles are kept.',
        ),
        'archiveOk:' + i,
        lang('封存', 'Archive'),
      );
    case 'archiveOk':
      Object.assign(journals[i], { archived: true, live: false, open: false, featured: false });
      record('action', 'Journal archived: ' + journals[i].name, 'Grace Liu');
      return render(false);
    case 'addAccount':
      return modal(
        lang('邀请账号', 'Invite account'),
        `<form class="stack" data-form="account">${input(lang('姓名', 'Name'), 'name', '', '', 'required')}${input(lang('邮箱', 'Email'), 'email', '', '', 'type="email" required')}<label class="field">${lang('角色', 'Role')}<select name="role">${sysRoles()
          .map((v) => opt(v, lang(roleNames[v], v)))
          .join('')}</select></label><label class="field">${lang('期刊范围', 'Journal')}<select name="scope">${journals.map((j) => opt(j.code, j.name)).join('')}</select></label><button class="btn">${lang('发送邀请（演示）', 'Send invitation (demo)')}</button></form>`,
      );
    case 'toggleAccount': {
      const a = accounts[i];
      a.active = !a.active;
      record(
        'action',
        (a.active ? 'Account activated: ' : 'Account deactivated, open tasks transferred: ') + a.name,
        adminName(),
      );
      render(false);
      return toast(
        a.active
          ? lang('账号已启用', 'Account activated')
          : lang(
              '已停用：未完成任务已移交，历史记录保留',
              'Deactivated: open tasks transferred, history kept',
            ),
      );
    }
    case 'resend':
      logs[i].status = 'Resent';
      record('email', logs[i].what + ' (resent)', logs[i].who);
      render(false);
      return toast(lang('已重新发送（演示）', 'Resent (demo)'));
    case 'testConn':
      return toast(
        id === 'mail'
          ? lang('邮箱连接正常（演示）', 'Email connection OK (demo)')
          : lang('存储连接正常（演示）', 'Storage connection OK (demo)'),
      );
    case 'authMode':
      return signInModal(i, parts[2]);
    case 'verified':
      if (pendingMe) authorMe = pendingMe;
      signedIn = true;
      return enterDesk(i);
    case 'signOut':
      signedIn = false;
      return route[0] === 'submission' ? render() : go('submission');
  }
}

// —— 统一的新增表单入口（由 app.js 的 submit 调用） ——
function moreSubmit(f, d, fd) {
  const k = +f.dataset.index;
  switch (f.dataset.form) {
    case 'fileIssue':
      dialog.close();
      return toast('Thank you · the editorial office has been notified (demo)');
    case 'returnFiles': {
      const s = submissions[k];
      syncMs(
        s.id,
        { status: 'Files requested', request: d.note, due: fmt(new Date(d.due)) },
        'Returned to author for files: ' + d.note,
      );
      record('email', 'EMAIL_RETURN_FOR_FILES · ' + s.id, 'Corresponding author');
      dialog.close();
      render(false);
      return toast('Returned to the author · same manuscript number');
    }
    case 'withdraw': {
      const s = mine[k];
      if (!canAct(s)) return toast('Only the corresponding author can request withdrawal.');
      if (!submissions.some((x) => x.id === s.id))
        submissions.unshift({ ...s, authors: s.authors || 'Mina Chen', reviewers: [] });
      s.beforeWithdrawal = s.status;
      holdProduction(s);
      syncMs(
        s.id,
        { beforeWithdrawal: s.status, status: 'Withdrawal requested', withdrawReason: d.reason },
        'Withdrawal requested by the author',
      );
      record('email', 'Withdrawal request · ' + s.id, 'Editorial office');
      notifyCoauthors(s, 'withdrawal requested');
      render(false);
      return toast('Withdrawal request sent');
    }
    case 'ext': {
      const t = tasks[reviewIndex];
      if (+d.days > extensionLimit(t) || !Number.isInteger(+d.days) || +d.days < 1) return;
      t.ext = { days: +d.days, reason: d.reason };
      if (t.r) Object.assign(t.r, { status: 'Extension requested', ext: t.ext });
      record('email', 'Extension request · ' + t.id, 'Managing editor');
      render(false);
      return toast('Extension request sent to the editor');
    }
    case 'rwithdraw':
      updateTask(tasks[reviewIndex], { status: 'Withdrawn', note: 'Reviewer withdrew: ' + d.reason });
      record('email', 'Reviewer withdrew · ' + tasks[reviewIndex].id, 'Managing editor');
      render();
      return toast('You have withdrawn. The editor will invite another reviewer.');
    case 'assign': {
      const a = pubArticle(k);
      Object.assign(a, { volume: d.volume, issue: d.issue });
      record('sync', `Assigned ${production[k].id} to volume ${d.volume}, issue ${d.issue}`, 'Production');
      render(false);
      return toast('Website updated · same address and DOI');
    }
    case 'correct': {
      const a = pubArticle(k);
      (a.versions ||= []).push({
        date: today(),
        note: d.note,
        previous: { title: a.title, abstract: a.abstract, keys: a.keys },
      });
      Object.assign(a, { title: d.title, abstract: d.abstract, keys: d.keys });
      record(
        'sync',
        `Correction published for ${production[k].id} (version ${a.versions.length + 1})`,
        'Production',
      );
      render(false);
      return toast('Correction published · version ' + (a.versions.length + 1));
    }
    case 'retract': {
      const a = pubArticle(k);
      a.retracted = { date: today(), reason: d.reason };
      record('sync', 'Retraction notice published for ' + production[k].id, 'Production');
      render(false);
      return toast('Article retracted with a public notice');
    }
    case 'settings': {
      Object.assign(cfg(setJ), {
        ...d,
        reply: +d.reply,
        review: +d.review,
        min: Math.max(2, +d.min),
        extension: +d.extension,
        linkDays: +d.linkDays,
        decl: fd.getAll('decl'),
      });
      record('action', 'Submission settings updated: ' + journals[setJ].name, adminName());
      return toast(
        lang(
          '设置已保存，只对之后进入该阶段的稿件生效',
          'Settings saved · applies to manuscripts entering a stage from now on',
        ),
      );
    }
    case 'account':
      accounts.push({ name: d.name, email: d.email, role: d.role, scope: ['Platform administrator', 'System administrator'].includes(d.role) ? 'Platform' : d.scope, active: true, sys: sysKey() });
      record('email', 'Account invitation', d.email);
      render(false);
      return toast(lang('邀请已记录（演示）', 'Invitation recorded (demo)'));
    case 'signin': {
      const id = +f.dataset.j,
        mode = f.dataset.mode;
      if (mode === 'forgot') {
        toast('Reset link recorded for ' + d.email + ' · valid for 24 hours (demo)');
        return signInModal(id);
      }
      if (mode === 'register') {
        if (!validateRegistration(f, d)) return;
        pendingMe = {
          name: d.given.trim() + ' ' + d.family.trim(),
          email: d.email,
          aff: d.org,
          orcid: d.orcid,
        };
        return verification(id);
      }
      if (d.email !== authorMe.email) authorMe = { name: '', email: d.email, aff: '' };
      signedIn = true;
      return enterDesk(id);
    }
  }
}
const enterDesk = (id) => (journals[id] ? startJ(id) : go('desk/author'));
function moreChange(t) {
  if (t.name === 'exception') {
    const o = $('option[value="Accept"]', t.form);
    if (o) o.disabled = !t.checked;
    $('#exception-reason').hidden = !t.checked;
  }
  if (t.id === 'set-j') {
    setJ = +t.value;
    render(false);
  }
  if (t.id === 'sim-fail') simFail = t.checked;
  // 作者指南：后台切换期刊、作者端切换期刊。
  if (t.id === 'guide-j') {
    guideJ = +t.value;
    render(false);
  }
  if (t.id === 'guide-switch') go('desk/author/guidelines/' + t.value);
  // 我的稿件：组合筛选。
  if (t.id?.startsWith('mf-')) {
    authorFilter[t.id.slice(3)] = t.value;
    refreshMine();
  }
  if (t.form?.dataset.form === 'contact' && t.name === 'ms') contactForm(+t.value);
  if (t.closest?.('#prod-authors') && t.type === 'checkbox') liveAuthors(t);
}
// 只重绘列表区域，搜索框保留光标。
function refreshMine() {
  const r = $('#mine-region');
  if (!r) return;
  r.innerHTML = authorRegion();
  localize(r);
  const sum = $('.filter-panel summary');
  const n = ['j', 'special', 'type', 'source', 'from', 'to'].filter((k) => authorFilter[k]).length;
  if (sum) sum.lastChild.textContent = ' Filters' + (n ? ' (' + n + ')' : '');
}
function moreInput(t) {
  if (t.name === 'abstract' && $('#word-count'))
    $('#word-count').textContent = t.value.trim().split(/\s+/).filter(Boolean).length + ' / 350';
  if (t.name === 'keys' && $('#key-count'))
    $('#key-count').textContent = t.value.split(/[,;]/).filter((k) => k.trim()).length + ' entered';
  if (t.closest?.('#prod-authors') && t.type !== 'checkbox') liveAuthors(t);
  if (t.id === 'mine-q') {
    authorFilter.q = t.value;
    refreshMine();
  }
  if (t.id === 'list-q') {
    const kind = t.dataset.list;
    listQuery[kind] = t.value;
    const r = $('#list-region');
    if (r) {
      r.innerHTML = listRegion(kind);
      localize(r);
    }
  }
}

function manualVisible(p, all) {
  return !!p.manual && (all || p.manual.j == null || editorJournals.includes(p.manual.j));
}
function manualSearch(p, all) {
  return manualVisible(p, all) ? [journals[p.manual.j]?.name, ...p.manual.titles].join(' ') : '';
}
function candidateForm() {
  const all = isAdmin();
  const L = lang;
  const ids = all ? journals.map((_,i) => i) : editorJournals;
  modal(L('手动添加候选人','Add candidate'), `<form class="stack" data-form="candidate">
    <p class="muted small">${L('带 * 为必填项。保存后不会发送邀请。','* Required. Saving does not send an invitation.')}</p>
    <div class="two">
    ${input(L('姓名','Full name')+' *','name','','','required')}
    ${input(L('邮箱','Email')+' *','email','','','type="email" required')}
    ${input(L('电话（选填）', 'Telephone (optional)'), 'phone', '', '', 'type="tel"')}
    ${input(L('单位','Affiliation')+' *','org','','','required')}
    ${selectField(L('所属期刊（选填）', 'Journal (optional)'), 'j', [['', L('不指定期刊', 'No journal specified')], ...ids.map(i => [i, journals[i].name])], '')}
    ${input(L('研究方向', 'Research area') + ' *', 'field', '', '', 'required')}
    </div>
    ${area(L('发表过的文章题目','Published article titles'),'titles','',L('每行一个题目','One title per line'))}
    ${area(L('内部备注','Internal notes'),'notes')}
    <p role="alert"></p>
    <div class="actions end">${btn('close',L('取消','Cancel'),'btn outline')}<button class="btn" type="submit">${L('保存候选人','Save candidate')}</button></div>
    </form>`, true);
}
function saveManualCandidate(f, d) {
  const all = isAdmin();
  const L = lang;
  const error = f.querySelector('[role=alert]');
  const j = d.j === '' ? null : Number(d.j);
  const profile = Object.fromEntries(['name','email','phone','org','field'].map(k=>[k,d[k].trim()]));
  if (!profile.name || !profile.email || !profile.org || !profile.field) {
    error.textContent = L('请填写所有必填项。','Complete all required fields.');
    return;
  }
  if (j !== null && (!journals[j] || (!all && !editorJournals.includes(j)))) {
    error.textContent = L('请选择有权限的期刊。', 'Choose a journal you can access.');
    return;
  }
  const titles = [...new Set(d.titles.split(/\r?\n/).map(t=>t.trim()).filter(Boolean))];
  if (pool.some(p => normEmail(p.email) === normEmail(profile.email))) {
    error.textContent = L('该邮箱已入库，请勿重复添加。','This email is already in the pool.');
    return;
  }
  pool.push({...profile, email:normEmail(profile.email), pending:false, papers:[],
    manual:{j, titles, notes:d.notes.trim()}});
  record('action', `Reviewer candidate added: ${profile.name} (${normEmail(profile.email)}) · ${journals[j]?.code ?? 'No journal specified'}`, all ? adminName() : me().name);
  dialog.close();
  render(false);
  toast(L('候选人已添加','Candidate added'));
}