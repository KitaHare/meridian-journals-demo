// 推荐与回避审稿人（投稿单独一步）、共同作者查看权限。

// ———————————————————— 推荐 / 回避审稿人 ————————————————————
const prefLimits = { suggested: 5, excluded: 3 };
const prefFields = ['name', 'org', 'email', 'reason'];
const blankPerson = () => ({ name: '', org: '', email: '', reason: '' });
const filledPeople = (list) => (list || []).filter((p) => prefFields.some((k) => p[k]?.trim()));
// 稿件上的推荐与回避名单：样例写在稿件上，正式投稿写在投稿内容中。
const prefsOf = (s) => ({
  suggested: filledPeople(s.submission?.suggested || s.suggested),
  excluded: filledPeople(s.submission?.excluded || s.excluded),
});
const samePerson = (a, b) =>
  (a.email && b.email && normEmail(a.email) === normEmail(b.email)) || (!!a.name && stripTitle(a.name) === stripTitle(b.name));
const prefMatch = (s, p, kind) => prefsOf(s)[kind].find((x) => samePerson(x, p));
const sameInstitution = (s, org) => {
  const o = String(org || '').trim().toLowerCase();
  return !!o && (s.people || []).some((p) => String(p.aff || '').toLowerCase().includes(o));
};
function reviewerStep(d) {
  const group = (kind, title, note, reasonLabel) => {
    const list = d[kind] || [];
    return `<section class="pref-group stack"><div><h3>${title}</h3><p class="muted small">${note}</p></div>${list
      .map(
        (p, k) =>
          `<div class="author-row pref-row" data-kind="${kind}"><div class="between"><b>${kind === 'suggested' ? 'Suggested' : 'Excluded'} ${k + 1}</b>${btn('prefRm:' + kind + ':' + k, icon('Trash2', 15), 'iconbtn', 'aria-label="Remove"')}</div><div class="two">${input('Full name', kind + '-name', p.name, '', 'required')}${input('Institution', kind + '-org', p.org, '', 'required')}${input('Email' + (kind === 'suggested' ? '' : ' (optional)'), kind + '-email', p.email, 'name@institution.org', 'type="email" ' + (kind === 'suggested' ? 'required' : ''))}${input(reasonLabel, kind + '-reason', p.reason, '', kind === 'excluded' ? 'required' : '')}</div></div>`,
      )
      .join('')}${list.length < prefLimits[kind] ? btn('prefAdd:' + kind, icon('Plus', 16) + (kind === 'suggested' ? ' Add a suggested reviewer' : ' Add a reviewer to exclude'), 'btn outline sm') : `<p class="muted small">You have reached the limit of ${prefLimits[kind]}.</p>`}</section>`;
  };
  return (
    `<p class="callout">Both lists are optional and only the editors see them. The editors make the final choice of reviewers.</p>` +
    group('suggested', 'Suggested reviewers', `Up to ${prefLimits.suggested} experts who know the field. Do not suggest co-authors, close collaborators or people at your own institution.`, 'Expertise or reason (optional)') +
    group('excluded', 'Reviewers to exclude', `Up to ${prefLimits.excluded} people. Give a reason for each. If you need to exclude more, explain this in the cover letter.`, 'Reason')
  );
}
function capturePrefs(form) {
  if (!$('.pref-group', form)) return;
  for (const kind of ['suggested', 'excluded'])
    draft[kind] = $$(`.pref-row[data-kind="${kind}"]`, form).map((row) =>
      Object.fromEntries(prefFields.map((k) => [k, $(`[name="${kind}-${k}"]`, row).value.trim()])),
    );
}
// 返回错误文字；空字符串表示通过。
function prefProblem(d) {
  const all = [...(d.suggested || []), ...(d.excluded || [])];
  const author = all.find((p) => d.people.some((a) => samePerson(a, p)));
  if (author) return author.name + ' is an author of this manuscript.';
  if ((d.suggested || []).some((p) => (d.excluded || []).some((x) => samePerson(x, p)))) return 'The same person is in both lists.';
  if (all.some((p, i) => all.some((x, k) => k > i && samePerson(x, p)))) return 'The same person is listed twice.';
  const own = (d.suggested || []).find((p) => sameInstitution({ people: d.people }, p.org));
  if (own) return own.name + ' is at the same institution as an author. Suggest someone else.';
  return '';
}
const prefLine = (p) => [p.name, p.org, p.email, p.reason].filter(Boolean).map(esc).join(' · ');

// ———————————————————— 编辑邀请审稿人时使用名单 ————————————————————
const prefBadges = (s, p) =>
  (prefMatch(s, p, 'suggested') ? `<span class="badge green">${lang('作者推荐', 'Suggested by the authors')}</span>` : '') +
  (sameInstitution(s, p.org) ? `<span class="badge amber">${lang('与作者同机构', 'Same institution as an author')}</span>` : '');
function prefSummary(s) {
  const { suggested, excluded } = prefsOf(s);
  if (!suggested.length && !excluded.length) return '';
  const rows = (title, list) => (list.length ? `<p><b>${title}</b></p><ul class="plain-list">${list.map((p) => `<li>${prefLine(p)}</li>`).join('')}</ul>` : '');
  return section(lang('作者推荐与回避的审稿人', 'Suggested and excluded reviewers'), rows(lang('推荐', 'Suggested'), suggested) + rows(lang('回避', 'Excluded'), excluded), true);
}
// 候选库中没有的作者推荐人，也可直接勾选；回避名单只显示、不能选。
function prefPicker(s) {
  const { suggested, excluded } = prefsOf(s);
  const outside = suggested.map((p, k) => ({ p, k })).filter(({ p }) => !pool.some((x) => samePerson(x, p)) && p.email && eligible(s, p));
  return `${
    outside.length
      ? `<fieldset class="pick-list plain"><legend>${lang('作者推荐（不在候选库中）', 'Suggested by the authors (not in the pool)')}</legend>${outside
          .map(({ p, k }) => `<label class="check"><input type="checkbox" name="who" value="sg:${k}"><span><b>${esc(p.name)}</b> · ${esc(p.org)} ${prefBadges(s, p)}<br><small>${esc([p.email, p.reason].filter(Boolean).join(' · '))}</small></span></label>`)
          .join('')}</fieldset>`
      : ''
  }${
    excluded.length
      ? `<fieldset class="pick-list plain excluded-list"><legend>${lang('作者要求回避（不能邀请）', 'Excluded by the authors (cannot be invited)')}</legend>${excluded
          .map((p) => `<label class="check"><input type="checkbox" disabled><span><b>${esc(p.name)}</b> · ${esc(p.org)}<br><small>${lang('原因：', 'Reason: ')}${esc(p.reason || '—')}</small></span></label>`)
          .join('')}</fieldset>`
      : ''
  }`;
}
Object.assign(submissions[1], {
  suggested: [
    { name: 'Martin Keller', org: 'Rhine Research Institute', email: 'martin.keller@example.org', reason: 'Works on fatigue of printed lattices' },
    { name: 'Ingrid Olsen', org: 'Fjord Technical University', email: 'i.olsen@fjord.example.org', reason: 'Additive manufacturing of metals' },
  ],
  excluded: [{ name: 'Priya Desai', org: 'Eastbay University', email: 'priya.desai@example.org', reason: 'Works on a competing project' }],
});
submissions[1].people = [{ name: 'Marco Rossi', email: 'marco.rossi@example.org', aff: 'Politecnico of Lakeside' }];

// ———————————————————— 共同作者：凭署名邮箱查看稿件；补件、返修、撤稿、付款由通讯作者办理 ————————————————————
const samplePeople = {
  mina: { name: 'Mina Chen', email: 'mina.chen@example.org', aff: 'Westbridge University' },
  alex: { name: 'Alex Rivera', email: 'alex.rivera@example.org', aff: 'Northfield University' },
  lucia: { name: 'Lucia Ferrari', email: 'lucia.ferrari@example.org', aff: 'Politecnico of Lakeside' },
};
mine.push({
  id: 'DSL-2026-018',
  j: 4,
  title: 'Reproducible pipelines for multi-laboratory imaging data',
  type: 'Methods',
  source: 'Direct submission',
  status: 'Revision required',
  v: 1,
  due: fmt(addDays(new Date(), 12)),
  date: '14 Oct 2026',
  authors: 'Lucia Ferrari, Mina Chen',
  people: [samplePeople.lucia, samplePeople.mina],
  correspondent: 'Lucia Ferrari',
  history: [{ time: '14 Oct 2026 13:20:11', text: 'V1 submitted' }],
  authorHistory: [
    { time: '14 Oct 2026 13:20:11', text: 'V1 submitted' },
    { time: '4 Dec 2026 15:41:07', text: 'Revision required · V1' },
  ],
  letters: [
    {
      date: '4 Dec 2026',
      type: 'Minor revision',
      text: 'The reviewers find the workflow useful and ask for small changes. Please submit your revised manuscript with a point-by-point response.',
      comments: ['Please list the software versions used at each site and explain how missing images were handled.'],
    },
  ],
});
// 样例稿件补齐作者；同一稿号在编辑端的记录同步。
for (const m of mine) {
  const twin = submissions.find((x) => x.id === m.id);
  if (!m.people) {
    const names = (m.authors || 'Mina Chen').split(/,\s*/);
    if (names.length === 1) names.push('Alex Rivera');
    m.people = names.map((n) => Object.values(samplePeople).find((p) => p.name === n) || { name: n, email: n.toLowerCase().replace(/\s+/g, '.') + '@example.org', aff: 'Northfield University' });
    m.correspondent = 'Mina Chen';
    m.authors = names.join(', ');
  }
  if (twin) Object.assign(twin, { people: m.people, correspondent: m.correspondent, authors: m.authors });
}
const correspondingOf = (m) => m.people.find((p) => p.name === m.correspondent) || m.people[0];
// 'corr' 通讯作者；'co' 共同作者；'submitter' 只负责提交、未署名的账号；'' 无关。
function myRole(m, email = authorMe.email) {
  const e = normEmail(email);
  if (normEmail(correspondingOf(m)?.email) === e) return 'corr';
  if (m.people.some((p) => normEmail(p.email) === e)) return 'co';
  return m.submitter && normEmail(m.submitter) === e ? 'submitter' : '';
}
const canAct = (m) => myRole(m) === 'corr';
const myManuscripts = () => mine.filter((m) => myRole(m));
const demoAuthors = [samplePeople.mina, samplePeople.alex];
const viewOnlyNote = (m) => {
  const c = correspondingOf(m);
  return `<div class="callout">${icon('Eye', 15)} <b>View only.</b> The corresponding author, ${esc(c.name)}, sends files and revisions, handles payment and requests withdrawal. You receive an email whenever one of these happens.</div>`;
};
// 撤稿、返修、补件由通讯作者办理，不要求其他作者逐一同意；系统邮件告知其余作者。
function notifyCoauthors(m, what) {
  const c = correspondingOf(m);
  const others = m.people.filter((p) => p !== c && p.email);
  for (const p of others) record('email', 'EMAIL_COAUTHOR_NOTICE · ' + m.id + ' · ' + what, p.email);
  return others.length;
}
function authorsAction(op, id, i, parts) {
  switch (op) {
    case 'prefAdd':
      captureDraft();
      (draft[id] ||= []).push(blankPerson());
      render(false);
      $$(`.pref-row[data-kind="${id}"]`).at(-1)?.querySelector('input')?.focus();
      return true;
    case 'prefRm':
      captureDraft();
      draft[id].splice(+parts[2], 1);
      render(false);
      return true;
    case 'asAuthor':
      authorMe = { ...demoAuthors[i] };
      signedIn = true;
      authorTab = '';
      render(false);
      toast('Signed in as ' + authorMe.name + ' · demo');
      return true;
  }
  return false;
}
