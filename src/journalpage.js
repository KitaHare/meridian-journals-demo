// 期刊主页两端编辑（方案二）：内容在官网只保存一份并带版本号，官网管理端和投审稿系统都能改。
// 两端各自保留草稿；发布时核对草稿所依据的版本，不同内容自动合并，同一内容都改过时由发布人选择。

const pageFields = ['desc', 'aims', 'email', 'coverImg', 'bannerImg', 'picks', 'members'];
const pageNames = {
  desc: ['期刊简介', 'Introduction'],
  aims: ['目标与范围', 'Aims & scope'],
  email: ['编辑部邮箱', 'Editorial office email'],
  coverImg: ['封面', 'Cover'],
  bannerImg: ['横幅', 'Banner'],
  picks: ['推荐论文', 'Recommended articles'],
  members: ['编委会', 'Editorial board'],
  order: ['编委排序', 'Order of board members'],
};
const pageSides = { site: ['官网管理端', 'Website admin'], sub: ['投审稿系统', 'Submission system'] };
const memberKeys = ['mid', 'name', 'role', 'org', 'country', 'email', 'bio', 'photo'];
let midSeq = 0;
const normMember = (m) => Object.fromEntries(memberKeys.map((k) => [k, m[k] || (k === 'mid' ? 'm' + ++midSeq : '')]));
const pageSnap = (s) =>
  Object.fromEntries(pageFields.map((k) => [k, k === 'members' ? (s.members || []).map(normMember) : k === 'picks' ? [...(s.picks || [])] : s[k] || '']));
const copyOf = (v) => JSON.parse(JSON.stringify(v));
const same = (a, b) => JSON.stringify(a ?? '') === JSON.stringify(b ?? '');

// ———————————————————— 版本与历史 ————————————————————
const pages = {};
function pageOf(id) {
  if (!pages[id]) {
    journals[id].members = (journals[id].members || []).map(normMember);
    // v：官网当前版本；copy：投审稿系统已收到的版本。
    pages[id] = { v: 1, copy: 1, history: [{ v: 1, at: '2 Dec 2026 09:30:00', by: 'Tom Hale', side: 'site', keys: [], note: ['初始内容', 'First version'], snap: pageSnap(journals[id]) }] };
  }
  return pages[id];
}
const snapAt = (id, v) => (pageOf(id).history.find((h) => h.v === v) || pageOf(id).history[0]).snap;
const pageDiff = (a, b) => {
  const keys = pageFields.filter((k) => k !== 'members' && !same(a[k], b[k]));
  if (!same(a.members, b.members)) keys.push('members');
  return keys;
};
const keyNames = (keys) => keys.map((k) => lang(...pageNames[k])).join(lang('、', ', '));

// ———————————————————— 合并：b 草稿依据的版本，m 我的草稿，n 官网当前版本 ————————————————————
function mergePage(b, m, n, choices = {}) {
  const conflicts = [];
  const one = (key, bv, mv, nv, label) => {
    if (same(mv, bv) || same(mv, nv)) return nv;
    if (same(nv, bv)) return mv;
    conflicts.push({ key, label: label || lang(...pageNames[key]), mine: mv, now: nv });
    return choices[key] === 'mine' ? mv : nv;
  };
  const out = {};
  for (const k of pageFields) if (k !== 'members') out[k] = one(k, b[k], m[k], n[k]);
  // 编委按人合并：两端各改不同的人互不影响。
  const map = (l) => new Map(l.map((x) => [x.mid, x])),
    [B, M, N] = [map(b.members), map(m.members), map(n.members)];
  const picked = new Map();
  for (const mid of new Set([...M.keys(), ...N.keys()])) {
    const v = one('members:' + mid, B.get(mid), M.get(mid), N.get(mid), lang('编委 · ', 'Board member · ') + (M.get(mid) || N.get(mid)).name);
    if (v) picked.set(mid, v);
  }
  const common = (l) => l.map((x) => x.mid).filter((x) => B.has(x) && M.has(x) && N.has(x)),
    order = one('order', common(b.members), common(m.members), common(n.members)),
    lead = same(order, common(n.members)) ? [...N.keys()] : [...M.keys()];
  // 只有我新增或移动时沿用我的位置，否则沿用官网当前顺序。
  const first = same(common(m.members), order) && !same([...M.keys()], [...B.keys()]) ? [...M.keys()] : lead;
  out.members = [...new Set([...first, ...M.keys(), ...N.keys()])].filter((x) => picked.has(x)).map((x) => picked.get(x));
  return { out, conflicts };
}
let publishing = null; // 等待处理冲突的发布
function tryPublish(p, choices = {}) {
  const st = pageOf(p.id),
    now = snapAt(p.id, st.v),
    r = mergePage(snapAt(p.id, p.base), p.data, now, choices);
  if (r.conflicts.some((c) => !choices[c.key])) {
    publishing = p;
    conflictForm(p, r.conflicts);
    return false;
  }
  const merged = p.base !== st.v;
  commitPage(p, r.out, now);
  p.done?.(merged);
  return true;
}
function commitPage(p, out, now) {
  const st = pageOf(p.id),
    j = journals[p.id],
    keys = pageDiff(now, out);
  if (!keys.length) return;
  st.v++;
  st.history.unshift({ v: st.v, at: stamp(), by: p.by, side: p.side, keys, note: p.note || null, approved: p.approved || '', snap: copyOf(out) });
  Object.assign(j, copyOf(out));
  if (p.side === 'sub' || !apiDown) st.copy = st.v;
  record('sync', `Journal page v${st.v} published: ${j.name} · ${keys.map((k) => pageNames[k][1]).join(', ')}`, p.by);
  if (p.side === 'site' && apiDown) record('sync', `Journal page v${st.v} not delivered to the submission system · ${j.code}`, 'Interface', 'Failed');
}
// 内容的可读形式：图片显示缩略图，论文显示标题，编委逐人列出。
function showValue(key, v) {
  if (key.endsWith('Img')) return v ? `<img class="diff-img" src="${esc(v)}" alt="">` : `<span class="muted">${lang('默认样式', 'Default design')}</span>`;
  if (key === 'picks') return v.length ? `<ul class="plain-list">${v.map((x) => `<li>${esc(articles.find((a) => a.id === x)?.title || x)}</li>`).join('')}</ul>` : `<span class="muted">${lang('无', 'None')}</span>`;
  if (key === 'order') return lang('按此端的顺序', 'Use this order');
  if (key.startsWith('members')) return v ? `<b>${esc(v.name)}</b> · ${esc(v.role)}<br>${esc([v.org, v.country].filter(Boolean).join(', '))}${v.email ? '<br>' + esc(v.email) : ''}${v.bio ? '<br>' + esc(v.bio) : ''}${v.photo ? `<br><img class="diff-img" src="${esc(v.photo)}" alt="">` : ''}` : `<span class="muted">${lang('已删除', 'Removed')}</span>`;
  return v ? esc(v) : `<span class="muted">${lang('空', 'Empty')}</span>`;
}
function diffTable(a, b, headA, headB) {
  const rows = pageDiff(a, b)
    .filter((k) => k !== 'members')
    .map((k) => [lang(...pageNames[k]), showValue(k, a[k]), showValue(k, b[k])]);
  const A = new Map(a.members.map((m) => [m.mid, m])),
    B = new Map(b.members.map((m) => [m.mid, m]));
  for (const mid of new Set([...A.keys(), ...B.keys()]))
    if (!same(A.get(mid), B.get(mid)))
      rows.push([
        lang('编委 · ', 'Board member · ') + esc((B.get(mid) || A.get(mid)).name),
        A.has(mid) ? showValue('members', A.get(mid)) : `<span class="muted">${lang('（新增）', '(new)')}</span>`,
        showValue('members', B.get(mid)),
      ]);
  if (!same([...A.keys()].filter((x) => B.has(x)), [...B.keys()].filter((x) => A.has(x)))) rows.push([lang(...pageNames.order), a.members.map((m) => esc(m.name)).join('<br>'), b.members.map((m) => esc(m.name)).join('<br>')]);
  return rows.length
    ? `<div class="table-wrap"><table class="admin-table diff-table"><thead><tr><th>${lang('内容', 'Content')}</th><th>${headA}</th><th>${headB}</th></tr></thead><tbody>${rows.map(([t, x, y]) => `<tr><td>${t}</td><td data-label="${headA}">${x}</td><td data-label="${headB}">${y}</td></tr>`).join('')}</tbody></table></div>`
    : `<p class="muted">${lang('内容相同。', 'No differences.')}</p>`;
}
function conflictForm(p, conflicts) {
  const last = pageOf(p.id).history[0];
  modal(
    lang('两端都修改了同一内容', 'The same content was changed on both sides'),
    `<form class="stack" data-form="pageConflict"><p>${lang(`官网已由 ${esc(last.by)}（${lang(...pageSides[last.side])}）于 ${esc(last.at)} 更新到 v${last.v}，您的草稿依据 v${p.base}。其他修改已自动合并，以下内容请选择保留哪一份。`, `${esc(last.by)} (${lang(...pageSides[last.side])}) published v${last.v} on ${esc(last.at)}. Your draft is based on v${p.base}. Other changes were merged; choose which version to keep below.`)}</p>${conflicts
      .map(
        (c) =>
          `<fieldset class="conflict"><legend>${esc(c.label)}</legend><div class="two">${[
            ['now', lang('官网当前内容', 'Website now'), c.now],
            ['mine', lang('我的修改', 'My change'), c.mine],
          ]
            .map(([v, t, x]) => `<label class="choice"><span><input type="radio" name="${esc(c.key)}" value="${v}" required> <b>${t}</b></span><span class="small">${showValue(c.key, x)}</span></label>`)
            .join('')}</div></fieldset>`,
      )
      .join('')}<div class="actions end">${btn('close', lang('先不发布', 'Not now'), 'btn outline')}<button class="btn">${lang('合并并发布', 'Merge & publish')}</button></div></form>`,
    true,
  );
}
function historyForm(id) {
  const st = pageOf(id),
    can = route[0] === 'admin' || pageLevel(me(), id) === 'publish';
  modal(
    lang('版本记录 · ', 'Version history · ') + esc(journals[id].name),
    `<div class="stack"><div class="table-wrap"><table class="admin-table"><thead><tr><th>${lang('版本', 'Version')}</th><th>${lang('发布时间', 'Published')}</th><th>${lang('发布人', 'By')}</th><th>${lang('来自', 'From')}</th><th>${lang('修改内容', 'Changes')}</th><th></th></tr></thead><tbody>${st.history
      .map(
        (h, n) =>
          `<tr><td><b>v${h.v}</b>${n ? '' : ` <span class="badge green">${lang('当前', 'Current')}</span>`}</td><td data-label="${lang('发布时间', 'Published')}">${esc(h.at)}</td><td data-label="${lang('发布人', 'By')}">${esc(h.by)}${h.approved ? `<small class="muted block">${lang('审核 ', 'Approved by ')}${esc(h.approved)}</small>` : ''}</td><td data-label="${lang('来自', 'From')}">${lang(...pageSides[h.side])}</td><td data-label="${lang('修改内容', 'Changes')}">${h.note ? lang(...h.note) : keyNames(h.keys)}</td><td class="nowrap">${h.v > 1 ? btn('pageDiff:' + id + ':' + h.v, lang('查看差异', 'Compare'), 'link') : ''}${n && can ? ' &nbsp; ' + btn('pageRestore:' + id + ':' + h.v, lang('恢复', 'Restore'), 'link') : ''}</td></tr>`,
      )
      .join('')}</tbody></table></div><p class="muted small">${lang('恢复旧版本会生成一个新版本，中间的记录都保留。', 'Restoring creates a new version. All records are kept.')}</p></div>`,
    true,
  );
}

// ———————————————————— 权限：官网管理端按期刊、按人开通 ————————————————————
const pageLevels = { none: ['不可编辑', 'No access'], draft: ['可编辑，发布前需审核', 'Edit, approval needed'], publish: ['可编辑并发布', 'Edit and publish'] };
const pageDefaults = { 'Managing editor': 'publish', 'Academic editor': 'draft' };
const pagePerms = {};
const permKey = (a, id) => id + ':' + normEmail(a.email);
const defaultLevel = (a) => (rolesOf(a).includes('Managing editor') ? 'publish' : rolesOf(a).includes('Academic editor') ? 'draft' : 'none');
const pageLevel = (a, id) => (a.active && scopeIncludes(a, id) ? pagePerms[permKey(a, id)] ?? defaultLevel(a) : 'none');
const pageStaff = (id) =>
  accounts.filter((a) => a.sys !== 'site' && a.active && scopeIncludes(a, id) && rolesOf(a).some((r) => ['Managing editor', 'Academic editor', 'Editor-in-chief'].includes(r)));
let accessJ = 1;
function accessPage() {
  const list = pageStaff(accessJ),
    waiting = proposals.filter((p) => p.state === 'waiting');
  return `${workTitle(lang('期刊编辑权限', 'Journal page access'), `<select id="access-j" aria-label="${lang('期刊', 'Journal')}">${journals.filter((j) => !j.archived).map((j) => opt(j.id, j.name, accessJ)).join('')}</select>`, lang('决定投审稿系统中的哪些编辑可以修改期刊主页。名单通过系统接口读取，账号和角色在投审稿系统中维护。', 'Decide which editors in the submission system can change the journal page. The list is read through the interface; accounts and roles are managed in the submission system.'))}
  <div class="panel table-wrap"><table class="admin-table even"><thead><tr><th>${lang('姓名', 'Name')}</th><th>${lang('邮箱', 'Email')}</th><th>${lang('角色', 'Role')}</th><th>${lang('期刊主页权限', 'Journal page access')}</th></tr></thead><tbody>${
    list
      .map((a) => {
        const own = pagePerms[permKey(a, accessJ)];
        return `<tr><td><b>${esc(a.name)}</b></td><td data-label="${lang('邮箱', 'Email')}">${esc(a.email)}</td><td data-label="${lang('角色', 'Role')}">${esc(rolesOf(a).map((r) => lang(roleNames[r], r)).join(' / '))}</td><td data-label="${lang('权限', 'Access')}"><div class="row perm-cell"><select data-perm="${esc(a.email)}" aria-label="${esc(a.name)}">${Object.entries(pageLevels)
          .map(([k, t]) => opt(k, lang(...t), pageLevel(a, accessJ)))
          .join('')}</select><span class="muted small">${own === undefined || own === defaultLevel(a) ? lang('默认', 'Default') : lang('已单独设置', 'Set individually')}</span></div></td></tr>`;
      })
      .join('') || `<tr><td colspan="4" class="muted">${lang('该刊还没有编辑。请先在投审稿系统的「人员与角色」中分配。', 'No editors yet. Assign them in the submission system first.')}</td></tr>`
  }</tbody></table></div>
  <div class="panel stack"><h2>${lang('编辑可以修改的内容', 'What editors can change')}</h2><p>${keyNames(pageFields)}</p><p class="muted small">${lang('刊名、简称、公开短路径、ISSN、栏目和展示状态只能由官网管理员修改。默认：责任编辑可直接发布，学术编辑需审核，其他角色不可编辑。', 'The name, abbreviation, URL path, ISSN, menu and visibility can only be changed by website administrators. Default: managing editors can publish, academic editors need approval, others have no access.')}</p></div>
  <h2 class="admin-sub">${lang('待审核的修改', 'Changes waiting for approval')}</h2><div class="paper-list panel-list">${waiting.map(proposalRow).join('') || `<p class="muted">${lang('暂无。', 'None.')}</p>`}</div>`;
}

// ———————————————————— 提交审核 ————————————————————
const proposals = [];
const proposalOf = (id) => proposals.find((p) => p.id === +id);
const waitingFor = (j) => proposals.filter((p) => p.j === j && p.state === 'waiting');
const proposalRow = (p) =>
  `<div class="between"><div class="grow"><small class="muted">${esc(journals[p.j].name)} · ${esc(p.at)}</small><h3>${esc(p.by)}</h3><p class="muted">${keyNames(pageDiff(snapAt(p.j, p.base), p.data))}${p.note ? ' · ' + esc(p.note) : ''}</p></div><span class="badge amber">${lang('待审核', 'Waiting for approval')}</span>${btn('propOpen:' + p.id, lang('审核', 'Review'), 'btn sm')}</div>`;
function proposalForm(p) {
  modal(
    lang('审核期刊主页修改', 'Review journal page changes'),
    `<form class="stack" data-form="propDecide" data-k="${p.id}"><p><b>${esc(journals[p.j].name)}</b><br><span class="muted">${esc(p.by)} · ${esc(p.at)} · ${lang('依据 v', 'based on v')}${p.base}${p.note ? ' · ' + esc(p.note) : ''}</span></p>${diffTable(snapAt(p.j, p.base), p.data, lang('修改前', 'Before'), lang('修改后', 'After'))}${area(lang('审核意见（退回时必填）', 'Comment (required when returning)'), 'reply')}<div class="actions end"><button class="btn outline" name="result" value="declined">${lang('退回修改', 'Return')}</button><button class="btn" name="result" value="approved">${lang('通过并发布', 'Approve & publish')}</button></div></form>`,
    true,
  );
}
function decideProposal(p, result, reply) {
  const by = route[0] === 'admin' ? 'Tom Hale' : me().name;
  if (result === 'declined') {
    if (!reply) return feedback(lang('请填写退回原因。', 'Give a reason for returning the changes.'));
    Object.assign(p, { state: 'declined', reply, reviewer: by });
    record('email', 'Journal page changes returned · ' + journals[p.j].name, p.email);
    render(false);
    return toast(lang('已退回，并记录通知邮件', 'Returned · notification recorded'));
  }
  if (route[0] === 'desk' && apiDown) return pageFailed(p.j);
  tryPublish({
    id: p.j,
    side: 'sub',
    by: p.by,
    approved: by,
    base: p.base,
    data: p.data,
    done: () => {
      Object.assign(p, { state: 'approved', reply, reviewer: by });
      for (const k of Object.keys(eDrafts)) if (k.endsWith(':' + p.j) && accounts[+k.split(':')[0]]?.name === p.by && same(pageSnap(eDrafts[k].data), p.data)) delete eDrafts[k];
      record('email', 'Journal page changes approved · ' + journals[p.j].name, p.email);
      dialog.close();
      render(false);
      toast(lang('已通过，官网已更新到 v', 'Approved · website updated to v') + pageOf(p.j).v);
    },
  });
}

// ———————————————————— 共用编辑区：两个系统使用同一组字段 ————————————————————
const imgField = (id, kind, url, label) =>
  `<div class="img-field"><div class="img-thumb ${kind}">${url ? `<img src="${esc(url)}" alt="">` : `<span class="muted small">${lang('使用默认样式', 'Default design')}</span>`}</div><div class="stack">${upload(label, 'j' + kind, 'image/png,image/jpeg,image/webp')}${url ? btn('jImgRm:' + id + ':' + kind, lang('恢复默认', 'Use default'), 'link danger-text') : ''}</div></div>`;
function pageSection(id, d, key, n) {
  const L = lang,
    head = (t, extra = '') => `<div class="between"><h2>${n} · ${t}</h2>${extra}</div>`;
  if (key === 'text')
    return `<section class="panel stack">${head(L('介绍与联系方式', 'Introduction & contact'))}${area(L('期刊简介（页面顶部）', 'Introduction (top of the page)'), 'desc', d.desc)}${area(L('目标与范围（Aims & scope）', 'Aims & scope'), 'aims', d.aims, '', 'rows="5"')}${input(L('编辑部联系邮箱（作者「联系编辑部」邮件的收件地址）', 'Editorial office email (receives author enquiries)'), 'email', d.email, 'office@example.org', 'type="email"')}</section>`;
  if (key === 'images')
    return `<section class="panel stack">${head(L('封面与横幅', 'Cover & banner'))}<p class="muted small">${L('封面建议 3:4，横幅建议 4:1，PNG/JPG/WebP。图片只保存在当前标签页。', 'Cover 3:4, banner 4:1, PNG/JPG/WebP. Images stay in this tab only.')}</p><div class="two">${imgField(id, 'cover', d.coverImg, L('更换封面', 'Replace cover'))}${imgField(id, 'banner', d.bannerImg, L('更换横幅', 'Replace banner'))}</div></section>`;
  if (key === 'picks') {
    const arts = visible().filter((a) => a.j === id && !a.retracted);
    return `<section class="panel stack">${head(L('推荐论文（期刊主页，最多 4 篇）', 'Recommended articles (up to four)'))}<div class="pick-list plain">${arts.map((a) => `<label class="check"><input type="checkbox" name="pick" value="${a.id}" ${(d.picks || []).includes(a.id) ? 'checked' : ''}><span>${esc(a.title)} <small class="muted">· ${esc(a.date)}</small></span></label>`).join('') || `<p class="muted">${L('该刊暂无已发表论文', 'No published articles yet')}</p>`}</div></section>`;
  }
  const rows = d.members
    .map(
      (m, i) =>
        `<div class="member-edit"><div class="member-photo">${m.photo ? `<img src="${esc(m.photo)}" alt="">` : `<span class="avatar">${esc(memberInitials(m.name || '?'))}</span>`}<label class="link small">${L('更换照片', 'Photo')}<input type="file" name="mp${i}" accept="image/png,image/jpeg,image/webp" hidden></label>${m.photo ? btn('jPhotoRm:' + id + ':' + i, L('移除', 'Remove'), 'link danger-text small') : ''}</div><div class="stack grow"><div class="two">${input(L('姓名（含职称）', 'Name'), 'mn' + i, m.name, 'Dr. Jane Doe', 'required')}<label class="field">${L('职务', 'Role')}<input name="mr${i}" value="${esc(m.role)}" list="member-roles" required></label>${input(L('机构', 'Institution'), 'mo' + i, m.org)}${input(L('国家或地区', 'Country or region'), 'mc' + i, m.country)}</div>${input(L('邀审邮箱（仅编辑部使用，不公开）', 'Email for review invitations (internal, not public)'), 'me' + i, m.email, 'name@institution.org', 'type="email"')}${area(L('简介', 'Short bio'), 'mb' + i, m.bio, L('一两句话介绍研究方向', 'One or two sentences'))}</div><div class="flex col">${btn('jMemMv:' + id + ':' + i + ':-1', icon('ArrowUp', 15), 'iconbtn', i ? 'aria-label="Up"' : 'disabled aria-label="Up"')}${btn('jMemMv:' + id + ':' + i + ':1', icon('ArrowDown', 15), 'iconbtn', i < d.members.length - 1 ? 'aria-label="Down"' : 'disabled aria-label="Down"')}${btn('jMemRm:' + id + ':' + i, icon('Trash2', 15), 'iconbtn', 'aria-label="Remove"')}</div></div>`,
    )
    .join('');
  return `<section class="panel stack">${head(L('编委会', 'Editorial board'), btn('jMemAdd:' + id, icon('Plus', 15) + L('添加编委', 'Add member'), 'btn outline sm'))}<datalist id="member-roles">${memberRoles.map((r) => `<option value="${esc(r)}">`).join('')}</datalist><p class="muted small">${L('照片、简介按此顺序在官网展示；邀审邮箱只用于投审稿系统的「编委邀审」，不在官网显示。', 'Shown on the website in this order. The email is used for review invitations only and is never shown publicly.')}</p>${rows || `<p class="muted">${L('暂无编委', 'No members yet')}</p>`}</section>`;
}
function readPageFields(d, fd) {
  const v = (k) => String(fd.get(k) ?? '').trim();
  for (const k of ['desc', 'aims', 'email']) d[k] = v(k);
  const checked = fd.getAll('pick').map(Number);
  d.picks = [...(d.picks || []).filter((x) => checked.includes(x)), ...checked.filter((x) => !(d.picks || []).includes(x))];
  d.members = d.members.map((m, i) => normMember({ ...m, name: v('mn' + i), role: v('mr' + i), org: v('mo' + i), country: v('mc' + i), email: v('me' + i).toLowerCase(), bio: v('mb' + i) }));
}
function pageProblems(d) {
  const out = [];
  if (d.email && !/^\S+@\S+\.\S+$/.test(d.email)) out.push(lang('编辑部邮箱格式不正确', 'Check the editorial office email'));
  if ((d.picks || []).length > 4) out.push(lang('推荐论文最多 4 篇', 'Choose up to four recommended articles'));
  d.members.forEach((m, i) => {
    if (!m.name) out.push(lang('第 ' + (i + 1) + ' 位编委缺少姓名', 'Board member ' + (i + 1) + ' needs a name'));
    if (m.email && !/^\S+@\S+\.\S+$/.test(m.email)) out.push(lang(m.name + ' 的邮箱格式不正确', 'Check the email for ' + m.name));
  });
  const mails = d.members.map((m) => m.email).filter(Boolean);
  if (new Set(mails).size !== mails.length) out.push(lang('编委邮箱不能重复', 'Board member emails must be different'));
  return out;
}
const versionLine = (id) => {
  const h = pageOf(id).history[0];
  return `<span class="muted small">${lang('官网当前 ', 'Website now: ')}<b>v${h.v}</b> · ${esc(h.at)} · ${esc(h.by)}（${lang(...pageSides[h.side])}）</span>${btn('pageHistory:' + id, icon('History', 15) + lang(' 版本记录', ' Version history'), 'link')}`;
};
const behindNote = (id, base) =>
  base < pageOf(id).v ? `<div class="callout amber">${lang(`官网内容已更新到 v${pageOf(id).v}，您的草稿依据 v${base}。发布时会自动合并；同一内容两边都改过时，请您选择保留哪一份。`, `The website is now at v${pageOf(id).v} and your draft is based on v${base}. Changes are merged when you publish. If the same content was changed on both sides, you choose which to keep.`)}</div>` : '';

// ———————————————————— 投审稿系统：期刊主页 ————————————————————
let pageJ = '';
const eDrafts = {},
  pageFail = {};
const eKey = (id) => editorIndex + ':' + id;
function eDraftOf(id) {
  const k = eKey(id),
    v = pageOf(id).copy;
  if (eDrafts[k] && eDrafts[k].base !== v && !eDirty(id)) delete eDrafts[k];
  return (eDrafts[k] ??= { base: v, data: copyOf(snapAt(id, v)) }).data;
}
const eDirty = (id) => !!eDrafts[eKey(id)] && !same(pageSnap(eDrafts[eKey(id)].data), snapAt(id, eDrafts[eKey(id)].base));
function editorJournalPage() {
  const js = myJournals();
  if (!js.length) return workTitle(lang('期刊主页', 'Journal page')) + empty(lang('没有负责的期刊', 'No journals assigned'));
  if (!js.some((j) => j.id === pageJ)) pageJ = (js.find((j) => pageLevel(me(), j.id) !== 'none') || js[0]).id;
  const id = pageJ,
    j = journals[id],
    level = pageLevel(me(), id),
    pick = `<select id="page-j" aria-label="${lang('期刊', 'Journal')}">${js.map((x) => opt(x.id, x.name, id)).join('')}</select>`;
  const title = workTitle(lang('期刊主页', 'Journal page'), pick + (j.live ? link(jHref(j), lang('查看官网 ', 'View on website ') + jump, 'btn outline') : ''), lang('维护该刊在官网上的介绍、图片、推荐论文和编委。先保存草稿，发布后官网才更新。', 'Edit the introduction, images, recommended articles and board shown on the website. The website changes only after you publish.'));
  if (level === 'none')
    return title + `<div class="row status-row">${versionLine(id)}</div>` + empty(lang('没有编辑该刊主页的权限', 'You cannot edit this journal page'), lang('权限由官网管理端的「期刊编辑权限」开通。', 'Access is granted by the website administrators.'));
  const d = eDraftOf(id),
    base = eDrafts[eKey(id)].base,
    dirty = eDirty(id),
    own = proposals.filter((p) => p.j === id && p.email === me().email).at(-1),
    fail = pageFail[eKey(id)],
    waiting = level === 'publish' ? waitingFor(id) : [];
  return `${title}<div class="row status-row"><span class="badge ${dirty ? 'amber' : 'green'}">${dirty ? lang('有未发布的修改', 'Unpublished changes') : lang('与官网一致', 'Matches the website')}</span><span class="badge">${lang(...pageLevels[level])}</span>${versionLine(id)}</div>
  ${apiDown ? `<div class="callout red-callout">${lang('与官网的接口暂时中断。可以继续编辑和保存草稿，恢复后再发布。', 'The website interface is unavailable. You can keep editing and saving drafts, and publish when it is back.')}</div>` : ''}
  ${fail ? `<div class="callout red-callout between"><span><b>${lang('发布失败 · ', 'Publishing failed · ')}${esc(fail)}</b><br>${lang('官网内容没有改变，您的修改已保留。', 'The website has not changed and your changes are kept.')}</span>${btn('jPublish:' + id, icon('RefreshCw', 16) + lang(' 重试', ' Retry'), 'btn sm')}</div>` : ''}
  ${own?.state === 'waiting' ? `<div class="callout amber between"><span>${lang('您的修改已于 ', 'You sent your changes for approval on ')}${esc(own.at)}${lang(' 提交，等待责任编辑或官网管理员审核。', '. A managing editor or website administrator will review them.')}</span>${btn('propCancel:' + own.id, lang('撤回', 'Withdraw'), 'link')}</div>` : own?.state === 'declined' ? `<div class="callout red-callout"><b>${lang('修改被退回', 'Changes returned')} · ${esc(own.reviewer)}</b><br>${esc(own.reply)}</div>` : ''}
  ${behindNote(id, base)}${waiting.length ? `<div class="paper-list panel-list waiting-list">${waiting.map(proposalRow).join('')}</div>` : ''}
  <form class="stack journal-edit" data-form="jEdit" data-id="${id}">${['text', 'images', 'picks', 'members'].map((k, n) => pageSection(id, d, k, n + 1)).join('')}
  <div class="actions end sticky-actions">${dirty ? btn('jDiscard:' + id, lang('放弃修改', 'Discard changes'), 'textbtn') : ''}${btn('jSave:' + id, lang('保存草稿', 'Save draft'), 'btn outline')}${btn('jPreview:' + id, icon('Eye', 16) + lang('预览', 'Preview'), 'btn outline')}${btn('jPublish:' + id, level === 'publish' ? lang('发布到官网', 'Publish') : lang('提交审核', 'Send for approval'))}</div></form>`;
}
function pageFailed(id) {
  pageFail[eKey(id)] = stamp();
  record('sync', 'Journal page not published: website interface unavailable · ' + journals[id].code, me().name, 'Failed');
  if (dialog.open) dialog.close();
  render(false);
  toast(lang('接口中断，官网未改变，修改已保留', 'Interface unavailable · website unchanged, changes kept'));
}
function editorPublish(id) {
  const d = readJForm(id),
    data = pageSnap(d),
    base = eDrafts[eKey(id)].base,
    errs = pageProblems(data);
  if (errs.length) return toast(errs[0]);
  if (!eDirty(id)) return toast(lang('没有需要发布的修改', 'Nothing to publish'));
  if (pageLevel(me(), id) === 'draft')
    return modal(
      lang('提交审核', 'Send for approval'),
      `<form class="stack" data-form="propSend" data-k="${id}">${diffTable(snapAt(id, base), data, lang('修改前', 'Before'), lang('修改后', 'After'))}${input(lang('说明（选填）', 'Note (optional)'), 'note')}<div class="actions end">${btn('close', lang('取消', 'Cancel'), 'btn outline')}<button class="btn">${lang('提交', 'Send')}</button></div></form>`,
      true,
    );
  if (pageLevel(me(), id) !== 'publish') return toast(lang('没有发布权限', 'You cannot publish this page'));
  if (apiDown) return pageFailed(id);
  tryPublish({
    id,
    side: 'sub',
    by: me().name,
    base,
    data,
    done: (merged) => {
      delete eDrafts[eKey(id)];
      delete pageFail[eKey(id)];
      if (dialog.open) dialog.close();
      render(false);
      toast(lang('已发布，官网已更新到 v', 'Published · website now at v') + pageOf(id).v + (merged ? lang('（已合并另一端的修改）', ' (merged with the other side)') : ''));
    },
  });
}

// ———————————————————— 系统接口：两个系统之间只通过接口交换 ————————————————————
let apiDown = false;
const apiRows = [
  ['journal', '期刊资料：刊名、简称、ISSN、收稿状态', 'Journal records: name, abbreviation, ISSN, open for submissions', 'site', '修改后立即', 'On change', '9 Dec 2026 14:02:10'],
  ['page', '期刊主页内容：简介、图片、推荐论文、编委', 'Journal page: introduction, images, recommended articles, board', 'both', '任一端发布后立即', 'When either side publishes', '9 Dec 2026 14:02:11'],
  ['staff', '编辑名单：用于开通期刊主页权限', 'Editors: used to grant journal page access', 'sub', '人员变动后立即', 'On change', '11 Dec 2026 10:15:42'],
  ['guide', '作者指南', 'Author guidelines', 'sub', '发布后立即', 'When published', '10 Dec 2026 16:40:05'],
  ['article', '已发表文章：公开信息和正式 PDF', 'Published articles: public details and final PDF', 'sub', '确认发表后立即', 'When published', '10 Dec 2026 11:20:33'],
  ['issue', '卷期与已发表列表', 'Volumes, issues and published lists', 'site', '每小时', 'Every hour', ''],
];
const lateCopies = () => Object.keys(pages).filter((k) => pages[k].copy < pages[k].v).map(Number);
function interfacePage() {
  const L = lang,
    late = lateCopies(),
    lastPage = Object.values(pages).flatMap((p) => p.history).filter((h) => h.v > 1).map((h) => h.at),
    articleFail = production.filter((p) => p.sync?.state === 'failed'),
    dir = { site: L('官网 → 投审稿', 'Website → submission'), sub: L('投审稿 → 官网', 'Submission → website'), both: L('双向', 'Both ways') };
  return `${workTitle(L('系统接口', 'System interfaces'), btn('apiToggle', apiDown ? L('演示：恢复期刊主页接口', 'Demo: restore the journal page interface') : L('演示：中断期刊主页接口', 'Demo: interrupt the journal page interface'), 'btn outline'), L('两个系统各有自己的账号、数据和后台，只通过下列接口交换必要信息。稿件、审稿意见、保密意见和审稿人身份不通过接口传给官网。', 'Each system has its own accounts, data and administration. Only the information below is exchanged. Manuscripts, reports, confidential comments and reviewer identities are never sent to the website.'))}
  <div class="two-col"><div class="panel stack"><h2>${L('期刊展示平台', 'Journal website')}</h2><p class="mono">${hosts.site}</p><p class="muted small">${L('读者访问、期刊和文章展示、官网管理', 'Readers, journal and article pages, website administration')}</p></div><div class="panel stack"><h2>${L('投审稿系统', 'Submission system')}</h2><p class="mono">${hosts.sub}</p><p class="muted small">${L('投稿、审稿、编辑、出版处理和系统管理', 'Submission, review, editing, production and system administration')}</p></div></div>
  <div class="panel table-wrap"><table class="admin-table"><thead><tr><th>${L('内容', 'Information')}</th><th>${L('方向', 'Direction')}</th><th>${L('更新时机', 'When')}</th><th>${L('最近成功', 'Last success')}</th><th>${L('状态', 'Status')}</th><th></th></tr></thead><tbody>${apiRows
    .map(([k, z, e, d, tz, te, last]) => {
      const bad = k === 'page' ? late.length : k === 'article' ? articleFail.length : 0,
        at = k === 'page' ? lastPage[0] || last : k === 'issue' ? stamp().slice(0, -5) + '00:00' : last;
      return `<tr><td>${L(z, e)}${k === 'page' && late.length ? `<small class="warn-text block">${late.map((x) => esc(journals[x].code) + ' v' + pages[x].v).join(', ')} ${L('未送达投审稿系统', 'not delivered to the submission system')}</small>` : ''}${k === 'article' && articleFail.length ? `<small class="warn-text block">${articleFail.map((x) => esc(x.id)).join(', ')} ${L('未送达官网，由出版编辑重试', 'not delivered; the production editor can retry')}</small>` : ''}</td><td class="nowrap" data-label="${L('方向', 'Direction')}">${dir[d]}</td><td data-label="${L('更新时机', 'When')}">${L(tz, te)}</td><td class="nowrap" data-label="${L('最近成功', 'Last success')}">${esc(at)}</td><td data-label="${L('状态', 'Status')}"><span class="badge ${(apiDown && k === 'page') || bad ? 'red' : 'green'}">${apiDown && k === 'page' ? L('中断', 'Unavailable') : bad ? L('有未送达', 'Not delivered') : L('正常', 'Normal')}</span></td><td>${k === 'page' && late.length ? btn('apiRetry', L('重试', 'Retry'), 'link') : ''}</td></tr>`;
    })
    .join('')}</tbody></table></div><p class="muted small">${L('域名和时间为示例，演示不发起真实连接。失败时保留原内容和待送达记录，可以重试；重复发送同一版本不会产生重复数据。', 'Domains and times are samples; no real connection is made. After a failure the previous content and the pending item are kept and can be retried. Sending the same version twice does not create duplicates.')}</p>`;
}

// ———————————————————— 分发 ————————————————————
function journalPageAction(op, id, i, parts) {
  const v = +parts[2];
  switch (op) {
    case 'pageHistory':
      historyForm(i);
      return true;
    case 'pageDiff':
      modal(`${esc(journals[i].name)} · v${v - 1} → v${v}`, `<div class="stack">${diffTable(snapAt(i, v - 1), snapAt(i, v), 'v' + (v - 1), 'v' + v)}<div class="actions end">${btn('pageHistory:' + i, lang('返回', 'Back'), 'btn outline')}</div></div>`, true);
      return true;
    case 'pageRestore':
      confirmBox(lang(`恢复到 v${v}？`, `Restore v${v}?`), lang('官网会立即显示该版本的内容，并记录为新版本。', 'The website will show this content immediately, recorded as a new version.'), 'pageRestoreOk:' + i + ':' + v, lang('恢复', 'Restore'));
      return true;
    case 'pageRestoreOk': {
      const side = route[0] === 'admin' ? 'site' : 'sub';
      if (side === 'sub' && apiDown) return pageFailed(i), true;
      tryPublish({ id: i, side, by: side === 'site' ? 'Tom Hale' : me().name, base: pageOf(i).v, data: copyOf(snapAt(i, v)), note: [`恢复 v${v}`, `Restored v${v}`], done: () => (dialog.open && dialog.close(), render(false), toast(lang('已恢复', 'Restored'))) });
      return true;
    }
    case 'propOpen':
      proposalForm(proposalOf(id));
      return true;
    case 'propCancel':
      proposalOf(id).state = 'withdrawn';
      render(false);
      toast(lang('已撤回，草稿保留', 'Withdrawn · your draft is kept'));
      return true;
    case 'apiToggle':
      apiDown = !apiDown;
      if (!apiDown && lateCopies().length) toast(lang('接口已恢复，请重试未送达的内容', 'Interface restored · retry the pending items'));
      render(false);
      return true;
    case 'apiRetry':
      if (apiDown) return toast(lang('接口仍然中断', 'The interface is still unavailable')), true;
      for (const k of lateCopies()) {
        pages[k].copy = pages[k].v;
        record('sync', `Journal page v${pages[k].v} delivered to the submission system · ${journals[k].code}`, 'Interface');
      }
      render(false);
      toast(lang('已送达', 'Delivered'));
      return true;
  }
  return false;
}
function journalPageSubmit(f, d, fd, by) {
  switch (f.dataset.form) {
    case 'pageConflict':
      tryPublish(publishing, d);
      return true;
    case 'propSend': {
      const id = +f.dataset.k;
      for (const p of proposals) if (p.j === id && p.email === me().email && p.state === 'waiting') p.state = 'replaced';
      proposals.push({ id: proposals.length + 1, j: id, by: me().name, email: me().email, at: stamp(), base: eDrafts[eKey(id)].base, data: pageSnap(eDrafts[eKey(id)].data), note: d.note.trim(), state: 'waiting' });
      record('email', 'Journal page changes waiting for approval · ' + journals[id].name, defaultHandler(id));
      render(false);
      toast(lang('已提交审核，官网未改变', 'Sent for approval · website unchanged'));
      return true;
    }
    case 'propDecide':
      decideProposal(proposalOf(f.dataset.k), by?.value || 'approved', d.reply.trim());
      return true;
  }
  return false;
}
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'page-j') {
    if (eDrafts[eKey(pageJ)]) readJForm(pageJ);
    pageJ = +t.value;
    render(false);
  }
  if (t.id === 'access-j') {
    accessJ = +t.value;
    render(false);
  }
  if (t.dataset.perm) {
    pagePerms[accessJ + ':' + normEmail(t.dataset.perm)] = t.value;
    record('action', `Journal page access · ${journals[accessJ].code}: ${t.dataset.perm} → ${pageLevels[t.value][1]}`, 'Grace Liu');
    render(false);
    toast(lang('权限已更新，立即生效', 'Access updated'));
  }
});

// —— 样例：范围文字、JMS 的两次历史发布和一条待审核修改 ——
const aimsText = [
  'Cellular Frontiers publishes original research and reviews on cell signaling, membrane biology, tissue organization and the use of these findings in medicine. Studies should report mechanisms, not only observations, and make the main data available.',
  'The journal covers the structure, processing and properties of functional materials, including composites, ceramics, metals and layered systems. Experimental, computational and combined studies are welcome when the methods can be reproduced.',
  'Neural Dynamics considers experimental, theoretical and computational work on neural circuits, plasticity, sleep and cognition. Papers should connect recordings or models to a clear question about brain function.',
  'The journal publishes field, laboratory and modeling studies of climate, water, soils and ecosystems, with attention to long-term observation and regional comparison.',
  'Data Science Letters publishes short papers on algorithms, statistical inference and reproducible software. Code and data should be available for review.',
  'The journal publishes systematic reviews, clinical studies and practice-oriented summaries. Registration and reporting guidelines apply to all clinical research.',
];
journals.forEach((j) => (j.aims = aimsText[j.id] || ''));
{
  const j = journals[1],
    st = pageOf(1),
    now = st.history[0].snap,
    first = copyOf(now),
    second = copyOf(now);
  first.members = first.members.filter((m) => m.name !== 'Dr. Marco Rossi');
  first.email = second.email = 'materials@example.org';
  st.history = [
    { v: 3, at: '9 Dec 2026 14:02:11', by: 'Tom Hale', side: 'site', keys: ['email'], snap: now },
    { v: 2, at: '5 Dec 2026 10:18:47', by: 'Mina Chen', side: 'sub', keys: ['members'], snap: second },
    { ...st.history[0], snap: first },
  ];
  st.v = st.copy = 3;
  const data = copyOf(now);
  data.aims += ' From 2027 the journal also considers short communications on data-driven materials design.';
  const rossi = data.members.find((m) => m.name === 'Dr. Marco Rossi');
  rossi.bio = 'Additive manufacturing, fatigue and the data-driven design of architected materials.';
  proposals.push({ id: 1, j: 1, by: 'Daniel Brooks', email: 'd.brooks@example.org', at: '18 Dec 2026 15:26:08', base: 3, data, note: 'Agreed with the editor-in-chief on 16 December', state: 'waiting' });
}
