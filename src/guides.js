// 作者指南（Author Guidelines）：按期刊维护、预览后发布。官网单刊页、投审稿系统作者指南栏目与投稿表单提示共用同一份已发布内容。
// 文章类型、文件格式、大小上限与必填声明不在指南里重复填写，直接读取该刊「投稿与评审设置」，保证与投稿表单一致。

const typeRuleDefaults = {
  'Research article': ['Up to 350 words', 'No fixed limit', '3–6', 'No fixed limit', 'No fixed limit'],
  'Review article': ['Up to 350 words', 'No fixed limit', '3–6', 'No fixed limit', 'No fixed limit'],
  Methods: ['Up to 350 words', 'No fixed limit', '3–6', 'No fixed limit', 'No fixed limit'],
  'Short communication': ['Up to 200 words', 'Up to 3,000 words', '3–6', 'Up to 4 in total', 'Up to 30'],
};
const ruleCols = [
  ['abstract', 'Abstract', '摘要'],
  ['text', 'Main text', '正文'],
  ['keys', 'Keywords', '关键词'],
  ['figures', 'Figures & tables', '图表'],
  ['refs', 'References', '参考文献'],
];
function guideDefaults(j) {
  return {
    instructions: `## Aims and scope
${j.desc}

## How to submit
1. Read these guidelines and prepare your files.
2. Sign in to the Submission Center and start a submission to ${j.name}.
3. Enter the title, abstract and keywords, then add all authors in publication order.
4. Upload your files by category and confirm the declarations.
5. Check the summary and submit. You receive a manuscript number and a receipt.

## Materials checklist
- Full names, affiliations, email addresses and telephone numbers of all authors
- One corresponding author; a correspondence address is optional and is used only by the editorial office
- ORCID iDs and research areas (optional, encouraged)
- Main manuscript and a review copy in PDF
- Cover letter (recommended) and supplementary material (optional)
- Funding information, ethics approval or trial registration numbers where applicable`,
    formatting: `## Title page
Give a concise title without abbreviations, all author names in publication order with affiliation numbers, and the corresponding author's email address.

## Abstract and keywords
Write the abstract as one paragraph without references. Choose keywords that are not already in the title.

## Main text
Use a single column, 1.5 line spacing and numbered pages. Research articles usually follow Introduction, Methods, Results, Discussion and Conclusions. Define abbreviations at first use and use SI units.

## Figures and tables
- Number figures and tables in the order they are cited, each with a caption.
- Figures should be at least 300 dpi in TIFF, JPEG, PNG, EPS or PDF format.
- Supply tables as editable text, not as images.

## References
Number references in the order they are cited and include DOIs where available.`,
    policies: `## Peer review
${j.name} uses single-anonymous peer review. Reviewers can see the authors' names and affiliations; authors are not told who reviewed their manuscript. Confidential comments are seen only by the editors. Routine acceptance requires at least two independent reports.

## Revisions
Minor revisions are due within 14 days and major revisions within 30 days. Upload a clean manuscript, a version with tracked changes and a point-by-point response. Each revision is saved as a new version; earlier versions and reviews are kept.

## After acceptance
Accepted manuscripts are typeset and the corresponding author checks the proof. Articles are published online one by one as soon as they are ready and are assigned to a volume and issue later; the article address and DOI do not change.

## Ethics, copyright and licence
Authors keep their copyright and articles are published under the Creative Commons Attribution 4.0 licence. Competing interests, ethics approval, data availability and the use of generative AI must be declared.

## Article processing charges
There is no submission fee. An article processing charge applies after acceptance; authors with limited funding can request a waiver.

## Corrections and retractions
Published articles are never removed without trace. Corrections are published as a new version with a public note; retracted articles stay online with a retraction notice.`,
    rules: Object.fromEntries(
      Object.entries(typeRuleDefaults).map(([t, v]) => [t, Object.fromEntries(ruleCols.map(([k], i) => [k, v[i]]))]),
    ),
    templates: [],
    updated: '1 Dec 2026',
  };
}
const guides = {};
const guideOf = (jid) => (guides[jid] ??= { pub: guideDefaults(journals[jid]), draft: null });
const guideSections = [
  ['instructions', 'Submission Instructions', '投稿须知'],
  ['formatting', 'Manuscript Formatting', '格式要求'],
  ['policies', 'Publication Policies', '出版规则'],
  ['templates', 'Templates & examples', '模板与示例'],
];
const declText = (k) => declarations.find(([key]) => key === k)?.[1] || k;

// 生成该刊默认稿件模板（Word 可打开的 RTF）。正式模板由期刊上传后替换。
function templateBlob(jid) {
  const j = journals[jid],
    g = guideOf(jid).pub;
  const rtf = (s) => String(s).replace(/[\\{}]/g, '\\$&');
  const abstract = g.rules['Research article']?.abstract || 'Up to 350 words';
  const lines = [
    `\\b ${rtf(j.name)} manuscript template\\b0`,
    '',
    '\\b Title\\b0 ',
    'Author One\\super 1\\nosupersub , Author Two\\super 1,2\\nosupersub ',
    '\\super 1\\nosupersub Department, Institution, City, Country',
    'Corresponding author: name, email',
    '',
    `\\b Abstract\\b0  (${rtf(abstract)}, one paragraph, no references)`,
    '\\b Keywords\\b0  3–6 keywords separated by commas',
    '',
    '\\b 1. Introduction\\b0',
    '\\b 2. Methods\\b0',
    '\\b 3. Results\\b0',
    '\\b 4. Discussion\\b0',
    '\\b 5. Conclusions\\b0',
    '',
    '\\b Declarations\\b0',
    'Author contributions · Funding · Competing interests · Ethics approval · Data availability · Use of generative AI',
    '',
    '\\b References\\b0',
    '1. Author A, Author B. Title. Journal. Year;Volume:Pages. doi:10.xxxx/xxxx',
  ];
  return new Blob(['{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Times New Roman;}}\\f0\\fs24 ' + lines.join('\\par\n') + '}'], {
    type: 'application/rtf',
  });
}

// 指南正文中的「## 」小标题降一级，排在各节标题之下。
const gmd = (t) => md(t).replace(/<(\/?)h2([ >])/g, '<$1h3$2');
// 指南正文：g 为已发布或草稿内容；type 用于高亮作者当前选择的文章类型。
function guideBody(jid, g, type = '') {
  const j = journals[jid],
    c = cfg(jid),
    types = articleTypes(jid),
    max = +c.maxSize || 50;
  const fileRows = [
    ['Main manuscript', c.formats, 'Yes'],
    ['Review copy', 'PDF, without author names in the file', 'Yes'],
    ['Cover letter', 'PDF or DOCX', 'Recommended'],
    ['Figures and tables', 'Individual files; figures at least 300 dpi', 'If applicable'],
    ['Supplementary material', 'PDF, DOCX or ZIP', 'Optional'],
    ['Response to reviewers', 'PDF or DOCX', 'For revisions'],
  ];
  const rule = (t) => g.rules?.[t] || {};
  const tpl = [
    { name: `${j.code} manuscript template (RTF, opens in Word)`, act: 'tplDefault:' + jid },
    ...(g.templates || []).map((t, k) => ({ name: t.name, act: 'tplGet:' + jid + ':' + k })),
  ];
  return `<section class="guide-sec" id="g-instructions"><h2>${icon('ClipboardList', 20)} Submission Instructions</h2>${gmd(g.instructions)}<h3>Article types accepted by ${esc(j.name)}</h3><div class="chips">${types.map((t) => `<span class="badge ${t === type ? 'green' : ''}">${esc(t)}</span>`).join('')}</div><h3>Required declarations</h3><ul>${c.decl.map((k) => `<li>${esc(declText(k))}</li>`).join('') || '<li>No additional declarations are required.</li>'}</ul><h3>Editorial office</h3><p>${j.email ? `<a class="link" href="mailto:${esc(j.email)}">${esc(j.email)}</a>` : 'Use Contact editor in the Submission Center.'}</p></section>
 <section class="guide-sec" id="g-formatting"><h2>${icon('FileText', 20)} Manuscript Formatting</h2><h3>Files, formats and size</h3><p>Each file can be up to <b>${max} MB</b>. Main manuscript formats: <b>${esc(c.formats)}</b>.</p><div class="table-wrap"><table><thead><tr><th>File</th><th>Format</th><th>Required</th></tr></thead><tbody>${fileRows.map((r) => `<tr>${r.map((x, i) => `<td data-label="${['File', 'Format', 'Required'][i]}">${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><h3>Requirements by article type</h3><div class="table-wrap"><table class="type-rules"><thead><tr><th>Article type</th>${ruleCols.map(([, en]) => `<th>${en}</th>`).join('')}</tr></thead><tbody>${types.map((t) => `<tr class="${t === type ? 'hit' : ''}"><td data-label="Article type"><b>${esc(t)}</b>${t === type ? ' <span class="badge green">Selected</span>' : ''}</td>${ruleCols.map(([k, en]) => `<td data-label="${en}">${esc(rule(t)[k] || 'See general requirements')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${gmd(g.formatting)}</section>
 <section class="guide-sec" id="g-policies"><h2>${icon('ShieldCheck', 20)} Publication Policies</h2>${gmd(g.policies)}</section>
 <section class="guide-sec" id="g-templates"><h2>${icon('FileDown', 20)} Templates &amp; examples</h2><div class="stack tpl-list">${tpl.map((t) => btn(t.act, icon('Download', 16) + ' ' + esc(t.name), 'link')).join('')}</div><p class="muted small">Templates show the expected structure. Your manuscript can be submitted in any accepted format.</p></section>`;
}
// 投审稿系统：作者指南栏目。登录前可读，停收期刊仍可查阅。
function guidePage(id) {
  const options = live();
  if (id === undefined || id === '' || !journals[id]?.live)
    return (
      workTitle('Author Guidelines', '', 'Choose a journal to read its submission instructions, formatting requirements and publication policies.') +
      `<div class="guide-picker">${options
        .map((j) =>
          link(
            'desk/author/guidelines/' + j.id,
            `${cover(j)}<span class="grow"><b>${esc(j.name)}</b><small class="muted">${esc(j.subject)} · updated ${esc(guideOf(j.id).pub.updated)}</small>${j.open ? '' : '<span class="badge amber">Submissions paused · guidelines available</span>'}</span>${icon('ChevronRight', 16)}`,
            'guide-card',
          ),
        )
        .join('')}</div>`
    );
  const j = journals[id],
    g = guideOf(+id).pub,
    type = query.get('type') || '';
  return (
    workTitle(
      'Author Guidelines',
      (j.open ? btn('start:' + j.id, icon('Plus', 16) + ' Submit to this journal', 'btn desktop') : '<span class="badge amber">Submissions paused</span>') +
        link('desk/author/guidelines', 'All journals', 'btn outline'),
      `${esc(j.name)} · Last updated ${esc(g.updated)}`,
    ) +
    `${j.open ? '' : '<p class="callout amber">This journal is not accepting new submissions. The guidelines remain available for reference.</p>'}<div class="guide-layout"><nav class="guide-toc panel">${guideSections.map(([k, en]) => btn('toSec:g-' + k, en, 'link')).join('')}<hr class="rule"><label class="field">Journal<select id="guide-switch">${options.map((x) => opt(x.id, x.name, j.id)).join('')}</select></label>${link(jHref(j), 'Journal website ' + jump)}</nav><article class="prose policy-body panel">${guideBody(+id, g, type)}</article></div>`
  );
}
// 官网单刊「Author guidelines」栏目：同一份已发布内容。
function journalGuide(j) {
  const g = guideOf(j.id).pub;
  return `<h2>Author guidelines</h2><p class="muted small">${esc(j.name)} · Last updated ${esc(g.updated)} · ${link('desk/author/guidelines/' + j.id, 'Open in the Submission Center ' + jump)}</p>${guideBody(j.id, g).replace(/<h2>/g, '<h3 class="as-h2">').replace(/<\/h2>/g, '</h3>')}`;
}
// 投稿表单中的指南入口：弹窗打开，不离开当前步骤，已填内容保留。
function guideModal(jid, sec = 'instructions', type = '') {
  if (jid === '' || jid == null || !journals[jid])
    return modal(
      'Author Guidelines',
      `<p class="muted">Choose a journal.</p><div class="pick-journal">${live()
        .map((j) => btn('jguide:' + j.id + ':' + sec, `${cover(j)}<span class="grow">${esc(j.name)}<small>${esc(j.subject)}</small></span>${arrow}`, 'flex'))
        .join('')}</div>`,
    );
  const j = journals[jid],
    g = guideOf(jid).pub;
  modal(
    'Author Guidelines · ' + esc(j.name),
    `<p class="muted small">Last updated ${esc(g.updated)} · Close this window to return to your submission. Your entries are kept.</p><div class="tabs guide-tabs">${guideSections.map(([k, en]) => btn('toSec:g-' + k, en, k === sec ? 'on' : '')).join('')}</div><div class="prose policy-body in-modal">${guideBody(jid, g, type)}</div><div class="actions end">${btn('close', 'Back to my submission')}</div>`,
    true,
  );
  setTimeout(() => $('#g-' + sec, dialog)?.scrollIntoView({ block: 'start' }), 30);
}

// —— 管理端：按刊编辑、预览、发布 ——
let guideJ = 1;
function adminGuides() {
  const L = lang,
    entry = guideOf(guideJ),
    g = entry.draft || entry.pub,
    c = cfg(guideJ),
    types = articleTypes(guideJ),
    j = journals[guideJ];
  return `${workTitle(L('作者指南', 'Author guidelines'), link('desk/author/guidelines/' + guideJ, L('查看已发布 ', 'View published ') + jump, 'btn outline'), L('按期刊维护投稿须知、格式要求、出版规则及模板。保存草稿不影响已发布内容；预览确认后发布，投审稿系统立即更新，并通过接口更新官网。', 'Maintain each journal’s instructions, formatting rules, policies and templates. Drafts change nothing until you publish; the Submission Center updates at once and the website through the interface.'))}
  <form class="stack" data-form="guideEdit"><div class="panel stack"><div class="between"><label class="field grow">${L('期刊', 'Journal')}<select id="guide-j">${journals.filter((x) => !x.archived).map((x) => opt(x.id, x.name, guideJ)).join('')}</select></label><span class="badge ${entry.draft ? 'amber' : 'green'}">${entry.draft ? L('有未发布草稿', 'Unpublished draft') : L('已发布 · ', 'Published · ') + esc(entry.pub.updated)}</span></div>
  <div class="callout"><b>${L('与投稿表单同步（来自「投稿与评审设置」）', 'Synced from submission settings')}</b><br>${L('文章类型', 'Article types')}：${esc(types.join(', '))}<br>${L('稿件格式', 'Formats')}：${esc(c.formats)} · ${L('单个文件上限', 'Max file size')} ${esc(c.maxSize)} MB<br>${L('必填声明', 'Required declarations')}：${c.decl.length}${L(' 项', '')} · ${link('office/settings', L('修改投稿设置 ', 'Edit settings ') + arrow)}</div></div>
  <div class="panel stack"><h3>1 · ${L('投稿须知', 'Submission Instructions')}</h3><p class="muted small">${L('格式：「## 」小标题、「- 」列表、「1. 」编号、**加粗**。文章类型、声明与编辑部邮箱自动附在本节末尾。', 'Use ## headings, - lists, 1. numbered lists and **bold**. Article types, declarations and the office email are appended automatically.')}</p><textarea name="instructions" class="code-area short">${esc(g.instructions)}</textarea></div>
  <div class="panel stack"><h3>2 · ${L('格式要求', 'Manuscript Formatting')}</h3><p class="muted small">${L('按文章类型填写。新增类型请先在投稿设置中添加，这里会自动出现对应行。', 'One row per article type. Add types in submission settings and they appear here.')}</p><div class="table-wrap"><table class="admin-table rule-table"><thead><tr><th>${L('文章类型', 'Article type')}</th>${ruleCols.map(([, en, zh]) => `<th>${L(zh, en)}</th>`).join('')}</tr></thead><tbody>${types.map((t, r) => `<tr><td><b>${esc(t)}</b><input type="hidden" name="rt${r}" value="${esc(t)}"></td>${ruleCols.map(([k]) => `<td><input name="r${r}-${k}" value="${esc(g.rules?.[t]?.[k] || '')}" placeholder="${L('沿用通用要求', 'General rule')}"></td>`).join('')}</tr>`).join('')}</tbody></table></div><textarea name="formatting" class="code-area short">${esc(g.formatting)}</textarea></div>
  <div class="panel stack"><h3>3 · ${L('出版规则', 'Publication Policies')}</h3><textarea name="policies" class="code-area short">${esc(g.policies)}</textarea></div>
  <div class="panel stack"><h3>4 · ${L('模板与示例', 'Templates & examples')}</h3><div class="paper-list">${[`<div class="between"><span>${esc(j.code)} manuscript template (RTF) · ${L('系统默认', 'default')}</span>${btn('tplDefault:' + guideJ, L('下载', 'Download'), 'link')}</div>`, ...(g.templates || []).map((t, k) => `<div class="between"><span>${esc(t.name)} <small class="muted">${(t.size / 1024).toFixed(0)} KB</small></span><div class="row">${btn('tplGet:' + guideJ + ':' + k + ':draft', L('下载', 'Download'), 'link')}${btn('tplRm:' + k, L('移除', 'Remove'), 'link danger-text')}</div></div>`)].join('')}</div>${upload(L('上传模板或示例（DOCX、PDF、ZIP、TEX）', 'Upload template or example (DOCX, PDF, ZIP, TEX)'), 'tpl', '.docx,.doc,.pdf,.zip,.tex,.rtf', true)}</div>
  <div class="actions end sticky-actions">${entry.draft ? btn('guideDiscard', L('放弃草稿', 'Discard draft'), 'textbtn') : ''}${btn('guideSave', L('保存草稿', 'Save draft'), 'btn outline')}${btn('guidePreview', icon('Eye', 16) + L('预览', 'Preview'), 'btn outline')}${btn('guidePublish', L('发布', 'Publish'))}</div></form>`;
}
function readGuideForm(entry) {
  const f = $('[data-form="guideEdit"]');
  const base = entry.draft || entry.pub;
  const next = { ...base, rules: { ...base.rules }, templates: [...(base.templates || [])] };
  if (!f) return next;
  const fd = new FormData(f);
  for (const k of ['instructions', 'formatting', 'policies']) next[k] = String(fd.get(k) || '');
  for (let r = 0; fd.has('rt' + r); r++)
    next.rules[fd.get('rt' + r)] = Object.fromEntries(ruleCols.map(([k]) => [k, String(fd.get('r' + r + '-' + k) || '').trim()]));
  for (const file of fd.getAll('tpl').filter((x) => x.size)) next.templates.push({ name: file.name, size: file.size, file });
  return next;
}
function guideAction(op, id, i, parts) {
  const entry = guideOf(guideJ),
    L = lang;
  switch (op) {
    case 'jguide':
      guideModal(id === '' ? '' : i, parts[2] || 'instructions', draft?.type || '');
      return true;
    case 'toSec': {
      const el = $('#' + id, dialog.open ? dialog : document);
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (dialog.open) $$('.guide-tabs button', dialog).forEach((b) => b.classList.toggle('on', b.dataset.act === 'toSec:' + id));
      return true;
    }
    case 'tplDefault':
      saveFile(templateBlob(i), journals[i].code + '-manuscript-template.rtf');
      return true;
    case 'tplGet': {
      const e = guideOf(i),
        t = (parts[3] === 'draft' ? e.draft || e.pub : e.pub).templates[+parts[2]];
      if (t) saveFile(t.file, t.name);
      return true;
    }
    case 'tplRm':
      entry.draft = readGuideForm(entry);
      entry.draft.templates.splice(i, 1);
      render(false);
      toast(L('已从草稿移除，发布后生效', 'Removed from the draft'));
      return true;
    case 'guideSave':
      entry.draft = readGuideForm(entry);
      render(false);
      toast(L('草稿已保存，官网与投审稿系统未改变', 'Draft saved · nothing published yet'));
      return true;
    case 'guidePreview':
      entry.draft = readGuideForm(entry);
      render(false);
      modal(
        L('预览：', 'Preview: ') + esc(journals[guideJ].name),
        `<p class="callout amber">${L('预览 · 尚未发布。官网单刊页与投审稿系统作者指南将显示以下内容。', 'Preview · not published yet.')}</p><div class="prose policy-body in-modal">${guideBody(guideJ, entry.draft)}</div><div class="actions end">${btn('close', L('返回编辑', 'Back to editing'), 'btn outline')}${btn('guidePublish', L('确认发布', 'Publish'))}</div>`,
        true,
      );
      return true;
    case 'guidePublish': {
      const next = $('[data-form="guideEdit"]') ? readGuideForm(entry) : entry.draft || entry.pub;
      entry.pub = { ...next, updated: today() };
      entry.draft = null;
      record('action', 'Author guidelines published: ' + journals[guideJ].name, adminName());
      dialog.close();
      render(false);
      toast(L('已发布：官网与投审稿系统同步更新', 'Published to the website and Submission Center'));
      return true;
    }
    case 'guideDiscard':
      entry.draft = null;
      render(false);
      return true;
  }
  return false;
}
