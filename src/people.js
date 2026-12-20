// 出版系统 · 作者与机构：按邮箱添加作者，一位作者可关联多个机构，机构上标自动生成。
// 作者邮箱只在编辑端使用，前台与导出都不显示。全文不在系统内录入，读者通过摘要与 PDF 阅读。

// 样例：两篇已发表论文使用结构化作者，官网可直接看到上标效果。
Object.assign(articles[0], {
  people: [
    { name: 'Mina Chen', affs: [0, 1], corr: true, equal: true },
    { name: 'Alex Rivera', affs: [1], equal: true },
  ],
  affils: [
    { name: 'Center for Interdisciplinary Research, Westbridge University', country: 'United Kingdom' },
    { name: 'Institute for Materials Research, Northfield University', country: 'Singapore' },
  ],
  authorNotes: 'Both authors designed the study and wrote the manuscript.',
});
Object.assign(articles[7] || {}, {
  people: [
    { name: 'Marco Rossi', affs: [0], corr: true },
    { name: 'Elise Tan', affs: [0, 1] },
  ],
  affils: [
    { name: 'Politecnico of Lakeside', country: 'Italy' },
    { name: 'Center for Interdisciplinary Research, Westbridge University', country: 'United Kingdom' },
  ],
});

// 从作者、机构字符串初始化（旧数据或决定录用时生成的出版记录）。
function ensurePeople(p) {
  if (p.people) return p;
  const s = submissions.find((x) => x.id === p.id),
    src = s?.people?.length ? s.people : null;
  p.affils = [];
  const affIndex = (name, country = '') => {
    const n = String(name || '').trim();
    if (!n) return [];
    let i = p.affils.findIndex((f) => f.name.toLowerCase() === n.toLowerCase());
    if (i < 0) i = p.affils.push({ name: n, country }) - 1;
    return [i];
  };
  if (src)
    p.people = src.map((a, k) => ({
      name: a.name,
      email: a.email || '',
      affs: affIndex(a.aff),
      corr: s.correspondent ? a.name === s.correspondent : k === 0,
      equal: false,
    }));
  else {
    const all = String(p.aff || '')
      .split(';')
      .flatMap((x) => affIndex(x));
    p.people = String(p.authors || '')
      .split(/,\s*/)
      .filter(Boolean)
      .map((name, k) => ({ name: name.trim(), email: lookupPerson('', name.trim())?.email || '', affs: [...all], corr: k === 0, equal: false }));
  }
  p.authorNotes ??= p.authorsNote || '';
  p.showNotes ??= !!p.authorNotes;
  syncAuthorStrings(p);
  return p;
}
// 列表、检索与 DOI 导出仍使用的字符串形式由结构化数据生成。
function syncAuthorStrings(p) {
  p.authors = p.people.map((a) => a.name).filter(Boolean).join(', ');
  p.aff = p.affils.map((f) => [f.name, f.country].filter(Boolean).join(', ')).join('; ');
}
const supMarks = (a) =>
  [...(a.affs || [])]
    .sort((x, y) => x - y)
    .map((n) => n + 1)
    .join(',') +
  (a.equal ? '†' : '') +
  (a.corr ? '*' : '');
const authorLine = (p) =>
  p.people.map((a) => esc(a.name || 'Unnamed author') + (supMarks(a) ? `<sup>${supMarks(a)}</sup>` : '')).join(', ');

// 按邮箱查找已有作者资料：本稿投稿信息 → 候选库 → 已登记账号。
function lookupPerson(email, name = '') {
  const e = normEmail(email),
    s = submissions.find((x) => x.id === production[prodIndex]?.id);
  const hit =
    (e && (s?.people || []).find((a) => normEmail(a.email) === e)) ||
    (e && pool.find((x) => normEmail(x.email) === e)) ||
    (e && accounts.find((x) => normEmail(x.email) === e)) ||
    (name && pool.find((x) => x.name.toLowerCase() === name.toLowerCase()));
  return hit ? { name: hit.name, email: hit.email, aff: hit.aff || hit.org || '' } : null;
}

function prodAuthors(p) {
  ensurePeople(p);
  const affOpts = (a, k) =>
    p.affils.length
      ? p.affils
          .map(
            (f, i) =>
              `<label class="check aff-pick"><input type="checkbox" name="aa${k}" value="${i}" ${a.affs.includes(i) ? 'checked' : ''}><sup>${i + 1}</sup> ${esc(f.name || 'Institution ' + (i + 1))}</label>`,
          )
          .join('')
      : '<span class="muted small">Add an institution below, then link it here.</span>';
  const authorRows = p.people
    .map(
      (a, k) =>
        `<div class="pa-row"><div class="pa-head"><b class="pa-no">${k + 1}</b><span class="pa-sup">${esc(a.name || 'New author')}${supMarks(a) ? `<sup>${supMarks(a)}</sup>` : ''}</span><span class="flex">${btn('paMv:' + k + ':-1', icon('ArrowUp', 15), 'iconbtn', k ? 'aria-label="Move up"' : 'disabled aria-label="Move up"')}${btn('paMv:' + k + ':1', icon('ArrowDown', 15), 'iconbtn', k < p.people.length - 1 ? 'aria-label="Move down"' : 'disabled aria-label="Move down"')}${btn('paRm:' + k, icon('Trash2', 15), 'iconbtn', p.people.length > 1 ? 'aria-label="Remove author"' : 'disabled aria-label="Remove author"')}</span></div><div class="two">${input('Name', 'an' + k, a.name, '', 'required')}${input('Email (not public)', 'ae' + k, a.email, 'name@institution.org', 'type="email"')}</div><div class="aff-picks">${affOpts(a, k)}</div><div class="row"><label class="check"><input type="checkbox" name="ac${k}" ${a.corr ? 'checked' : ''}>Corresponding author (*)</label><label class="check"><input type="checkbox" name="aq${k}" ${a.equal ? 'checked' : ''}>Equal contribution (†)</label></div></div>`,
    )
    .join('');
  const affRows = p.affils
    .map(
      (f, i) =>
        `<div class="af-row"><sup>${i + 1}</sup>${input('Institution', 'fn' + i, f.name, 'Department, institution, city', 'required')}${input('Country or region', 'fc' + i, f.country, '')}<span class="flex">${btn('afMv:' + i + ':-1', icon('ArrowUp', 15), 'iconbtn', i ? 'aria-label="Move up"' : 'disabled aria-label="Move up"')}${btn('afMv:' + i + ':1', icon('ArrowDown', 15), 'iconbtn', i < p.affils.length - 1 ? 'aria-label="Move down"' : 'disabled aria-label="Move down"')}${btn('afRm:' + i, icon('Trash2', 15), 'iconbtn', 'aria-label="Remove institution"')}</span></div>`,
    )
    .join('');
  return `<div id="prod-authors" class="stack"><div class="pa-preview"><small class="muted">Shown on the article page</small><p id="pa-line">${authorLine(p)}</p><ol class="aff-list small">${p.affils.map((f, i) => `<li><sup>${i + 1}</sup>${esc(f.name)}${f.country ? ', ' + esc(f.country) : ''}</li>`).join('')}</ol></div>
 <h3>Authors</h3><div class="pa-add"><label class="field grow">Add an author by email<input type="email" id="pa-email" placeholder="name@institution.org" autocomplete="off"></label>${btn('paAdd', icon('UserPlus', 16) + ' Add author', 'btn outline sm')}</div><p class="muted small">Known authors (this manuscript, the reviewer pool or accounts) are filled in from their email. Emails are for the editorial office only and are never shown on the website.</p>${authorRows}
 <div class="between"><h3>Institutions</h3><span class="row">${btn('afSort', 'Number by author order', 'link')}${btn('afAdd', icon('Plus', 15) + ' Add institution', 'btn outline sm')}</span></div><p class="muted small">Superscripts follow this list. Tick institutions under each author to link them; one author can have several.</p>${affRows || '<p class="muted">No institutions yet.</p>'}
 <h3>Author notes</h3>${area('Notes (e.g. contributions, present addresses)', 'authorNotes', p.authorNotes || '')}${checkField('Show author notes on the article page', 'showNotes', false, p.showNotes)}</div>`;
}
// 读取表单中的作者与机构。
function readPeople(p, fd) {
  if (!p.people || !fd.has('an0')) return;
  p.people = p.people.map((a, k) => ({
    ...a,
    name: String(fd.get('an' + k) ?? a.name).trim(),
    email: String(fd.get('ae' + k) ?? a.email).trim(),
    affs: fd.getAll('aa' + k).map(Number),
    corr: fd.has('ac' + k),
    equal: fd.has('aq' + k),
  }));
  p.affils = p.affils.map((f, i) => ({ name: String(fd.get('fn' + i) ?? f.name).trim(), country: String(fd.get('fc' + i) ?? f.country).trim() }));
  p.authorNotes = String(fd.get('authorNotes') || '').trim();
  p.showNotes = fd.has('showNotes');
  syncAuthorStrings(p);
}
// 预览前检查：至少一位作者，每位作者至少一个机构，至少一位通讯作者，邮箱不重复。
function peopleError(p) {
  ensurePeople(p);
  if (!p.people.length) return 'Add at least one author.';
  if (p.people.some((a) => !a.name)) return 'Every author needs a name.';
  if (!p.affils.length || p.affils.some((f) => !f.name)) return 'Every institution needs a name.';
  const lost = p.people.find((a) => !a.affs.length);
  if (lost) return 'Link ' + lost.name + ' to at least one institution.';
  const unused = p.affils.findIndex((f, i) => !p.people.some((a) => a.affs.includes(i)));
  if (unused >= 0) return 'Institution ' + (unused + 1) + ' is not linked to any author.';
  if (!p.people.some((a) => a.corr)) return 'Mark at least one corresponding author.';
  const mails = p.people.map((a) => normEmail(a.email)).filter(Boolean);
  if (new Set(mails).size !== mails.length) return 'Each author needs a different email address.';
  return '';
}
function redrawAuthors() {
  const p = production[prodIndex],
    f = $('[data-form="production"]');
  const box = $('#prod-authors');
  if (box) {
    box.outerHTML = prodAuthors(p);
    localize($('#prod-authors'));
  }
  if (f) {
    f.elements.approval && (f.elements.approval.checked = false);
    p.approval = false;
  }
  invalidatePreview(p);
  previewArticle = null;
  if ($('#preview-state')) $('#preview-state').textContent = 'Details changed. Preview again before publishing.';
  if ($('[data-act="publish"]')) $('[data-act="publish"]').disabled = true;
}
// 输入时：先保存，再刷新顶部的作者行预览（不重绘输入框，光标不丢失）。
function liveAuthors(t) {
  const p = production[prodIndex];
  if (!t.closest('#prod-authors') || !p) return;
  readPeople(p, new FormData(t.form));
  if (t.type === 'checkbox') return redrawAuthors();
  if ($('#pa-line')) $('#pa-line').innerHTML = authorLine(p);
}
function peopleAction(op, id, i, parts) {
  const p = production[prodIndex],
    f = $('[data-form="production"]');
  if (!['paAdd', 'paRm', 'paMv', 'afAdd', 'afRm', 'afMv', 'afSort'].includes(op) || !p) return false;
  if (f) readPeople(p, new FormData(f));
  const swap = (list, a, b) => ([list[a], list[b]] = [list[b], list[a]]);
  switch (op) {
    case 'paAdd': {
      const e = normEmail($('#pa-email')?.value);
      if (!/^\S+@\S+\.\S+$/.test(e)) return toast('Enter a valid email address.'), true;
      if (p.people.some((a) => normEmail(a.email) === e)) return toast('This author is already listed.'), true;
      const hit = lookupPerson(e);
      let affs = [];
      if (hit?.aff) {
        let k = p.affils.findIndex((x) => x.name.toLowerCase() === hit.aff.toLowerCase());
        if (k < 0) k = p.affils.push({ name: hit.aff, country: '' }) - 1;
        affs = [k];
      }
      p.people.push({ name: hit?.name || '', email: e, affs, corr: false, equal: false });
      toast(hit ? 'Author found · ' + hit.name : 'No record for this email · enter the name and institution');
      break;
    }
    case 'paRm':
      p.people.splice(i, 1);
      break;
    case 'paMv': {
      const to = i + +parts[2];
      if (to >= 0 && to < p.people.length) swap(p.people, i, to);
      break;
    }
    case 'afAdd':
      p.affils.push({ name: '', country: '' });
      break;
    case 'afRm':
      p.affils.splice(i, 1);
      p.people.forEach((a) => (a.affs = a.affs.filter((x) => x !== i).map((x) => (x > i ? x - 1 : x))));
      break;
    case 'afMv': {
      const to = i + +parts[2];
      if (to < 0 || to >= p.affils.length) break;
      swap(p.affils, i, to);
      p.people.forEach((a) => (a.affs = a.affs.map((x) => (x === i ? to : x === to ? i : x))));
      break;
    }
    case 'afSort': {
      // 按作者顺序中首次出现的先后重新编号；未关联的机构排在最后。
      const order = [...new Set(p.people.flatMap((a) => [...a.affs].sort((x, y) => x - y)))];
      p.affils.forEach((_, k) => order.includes(k) || order.push(k));
      const map = new Map(order.map((old, k) => [old, k]));
      p.affils = order.map((k) => p.affils[k]);
      p.people.forEach((a) => (a.affs = a.affs.map((x) => map.get(x))));
      break;
    }
  }
  syncAuthorStrings(p);
  redrawAuthors();
  if (op === 'paAdd' || op === 'afAdd') {
    const last = op === 'paAdd' ? $$('#prod-authors .pa-row').at(-1) : $$('#prod-authors .af-row').at(-1);
    $('input:not([type=checkbox])', last)?.focus();
  }
  return true;
}
// 前台公开字段：作者姓名、机构上标、通讯与同等贡献标记、作者注释（可选公开）。不含邮箱。
const publicPeople = (p) =>
  p.people
    ? {
        people: p.people.map(({ name, affs, corr, equal }) => ({ name, affs: [...affs], corr, equal })),
        affils: p.affils.map(({ name, country }) => ({ name, country })),
        authorNotes: p.showNotes ? p.authorNotes : '',
      }
    : {};
