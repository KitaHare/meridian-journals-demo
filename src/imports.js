// 管理后台 · 历史论文导入：CSV 元数据 + PDF 批量上传；导入前逐行校验，定位到行与列；DOI 查重（站内已有 + 文件内重复），标题疑似重复提示。
// 导入后保留原发表日期、卷期与 DOI，按年份归入卷期浏览。全部为当前标签页内的演示数据。

// 样例：给几篇已发表论文补上 DOI，用于演示「站内已存在」的查重。
[
  [1, '10.5555/msp.jms.2026.0102'],
  [4, '10.5555/msp.cf.2026.0105'],
  [7, '10.5555/msp.jms.2026.0108'],
].forEach(([k, doi]) => articles[k] && (articles[k].doi ||= doi));

const importCols = [
  ['doi', true, 'DOI, e.g. 10.5555/msp.jms.2024.0012'],
  ['title', true, 'Article title'],
  ['authors', true, 'Authors separated by semicolons'],
  ['affiliations', false, 'Institutions separated by semicolons'],
  ['journal_code', true, 'Journal abbreviation, e.g. JMS'],
  ['volume', false, 'Volume number (with issue, or both empty)'],
  ['issue', false, 'Issue number'],
  ['pages', false, 'Article number or page range'],
  ['article_type', true, 'One of the journal’s article types'],
  ['published_date', true, 'YYYY-MM-DD, original publication date'],
  ['keywords', false, 'Keywords separated by commas'],
  ['abstract', true, 'Abstract'],
  ['pdf_file', true, 'File name of the PDF uploaded with this batch'],
];
const importState = { text: '', name: '', pdfs: [], rows: null, header: null, fileIssues: [], only: '' };

// CSV 解析：支持引号、引号内逗号与换行、两个引号转义、CRLF 与 BOM。
function parseCsv(text) {
  const rows = [];
  let row = [],
    cell = '',
    q = false,
    line = 1,
    start = 1;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') q = false;
      else {
        if (c === '\n') line++;
        cell += c;
      }
    } else if (c === '"') q = true;
    else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      rows.push({ cells: row, line: start });
      row = [];
      cell = '';
      line++;
      start = line;
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push({ cells: row, line: start });
  }
  return { rows: rows.filter((r) => r.cells.some((c) => c.trim())), open: q };
}
const csvCell = (v) => (/[",\n]/.test(v) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v));
const csvText = (rows) => rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
const normTitle = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

function sampleImportRows() {
  return [
    importCols.map(([k]) => k),
    ['10.5555/msp.jms.2024.0031', 'Grain boundary engineering in sintered alumina', 'Hana Ito; Peter Lund', 'Institute for Materials Research, Northfield University', 'JMS', '6', '2', '021004', 'Research article', '2024-06-18', 'grain boundaries, ceramics, sintering', 'We relate grain boundary character to fracture behaviour in sintered alumina and show how dopants change the distribution of boundary types.', 'jms-2024-0031.pdf'],
    ['10.5555/msp.jms.2024.0047', 'Fatigue of lattice structures made by laser powder bed fusion', 'Marco Rossi; Lina Park', 'Politecnico of Lakeside; Northfield University', 'JMS', '6', '3', '031007', 'Research article', '2024-09-02', 'additive manufacturing, fatigue, lattices', 'Cyclic loading tests on printed lattices identify node geometry as the main factor controlling crack initiation.', 'jms-2024-0047.pdf'],
    ['10.5555/msp.cf.2025.0012', 'Mechanical memory in migrating epithelial sheets', 'Nora Li; Kai Liu', 'Westbridge University', 'CF', '5', '1', '010012', 'Research article', '2025-02-11', 'cell mechanics, migration, epithelia', 'Epithelial sheets retain directional bias after the removal of a guiding cue. We track how long this memory persists.', 'cf-2025-0012.pdf'],
    ['10.5555/msp.jms.2026.0102', 'Thermal transport in layered ceramic composites', 'Lina Park; Jonas Weber', 'Northfield University', 'JMS', '8', '4', '041002', 'Research article', '2026-11-20', 'thermal transport, ceramics', 'Already on the website: this row is reported as a duplicate DOI.', 'jms-2026-0102.pdf'],
    ['10.5555/msp.cf.2025.0012', 'Mechanical memory in migrating epithelial sheets (duplicate row)', 'Nora Li; Kai Liu', 'Westbridge University', 'CF', '5', '1', '010012', 'Research article', '2025-02-11', 'cell mechanics', 'The same DOI appears twice in this file.', 'cf-2025-0012.pdf'],
    ['10.5555/msp.nd.2025.0020', 'Place cell remapping after environmental change', 'Ethan Grant', 'Eastbay University', 'NDX', '3', '', '', 'Letter', '2025-13-04', 'hippocampus, remapping', 'Rows with errors are not imported; each problem names its column.', 'nd-2025-0020.pdf'],
  ];
}
function importCheck() {
  importState.fileIssues = [];
  const { rows, open } = parseCsv(importState.text);
  if (open) importState.fileIssues.push({ level: 'error', msg: 'A quoted value is not closed. Check the quotation marks near the end of the file.' });
  if (!rows.length) {
    importState.rows = [];
    importState.fileIssues.push({ level: 'error', msg: 'The file is empty.' });
    return;
  }
  const header = rows[0].cells.map((h) => h.trim().toLowerCase());
  importState.header = header;
  const missing = importCols.filter(([k, req]) => req && !header.includes(k)).map(([k]) => k);
  const unknown = header.filter((h) => h && !importCols.some(([k]) => k === h));
  if (missing.length) importState.fileIssues.push({ level: 'error', msg: 'Missing required columns: ' + missing.join(', ') + '. Download the template to see the expected header.' });
  if (unknown.length) importState.fileIssues.push({ level: 'warn', msg: 'Ignored columns: ' + unknown.join(', ') });
  const col = (r, k) => String(r.cells[header.indexOf(k)] ?? '').trim();
  const pdfNames = new Map(importState.pdfs.map((f) => [f.name.toLowerCase(), f]));
  const seen = new Map();
  importState.rows = rows.slice(1).map((r) => {
    const issues = [],
      add = (level, column, msg) => issues.push({ level, column, msg }),
      v = Object.fromEntries(importCols.map(([k]) => [k, col(r, k)]));
    if (r.cells.length !== header.length) add('error', '', `Expected ${header.length} values, found ${r.cells.length}. Check for an unquoted comma.`);
    if (!missing.length) for (const [k, req] of importCols) if (req && !v[k]) add('error', k, 'Required');
    const j = journals.find((x) => x.code.toLowerCase() === v.journal_code.toLowerCase());
    if (v.journal_code && !j) add('error', 'journal_code', `Unknown journal “${v.journal_code}”. Use one of ${journals.map((x) => x.code).join(', ')}`);
    if (v.doi && !/^10\.\d{4,9}\/\S+$/.test(v.doi)) add('error', 'doi', 'Use the form 10.xxxx/…');
    const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.published_date),
      date = d && new Date(+d[1], +d[2] - 1, +d[3]);
    if (v.published_date && (!d || date.getMonth() !== +d[2] - 1 || date.getDate() !== +d[3])) add('error', 'published_date', 'Use a real date in YYYY-MM-DD');
    else if (date && date > new Date()) add('error', 'published_date', 'The date is in the future');
    for (const k of ['volume', 'issue']) if (v[k] && !/^[1-9]\d*$/.test(v[k])) add('error', k, 'Use a whole number');
    if (!!v.volume !== !!v.issue) add('error', v.volume ? 'issue' : 'volume', 'Enter both volume and issue, or leave both empty');
    if (j && v.article_type && !articleTypes(j.id).some((t) => t.toLowerCase() === v.article_type.toLowerCase()))
      add('error', 'article_type', `Not an article type of ${j.code}: use ${articleTypes(j.id).join(', ')}`);
    const pdf = v.pdf_file && pdfNames.get(v.pdf_file.toLowerCase());
    if (v.pdf_file && !/\.pdf$/i.test(v.pdf_file)) add('error', 'pdf_file', 'Must be a .pdf file name');
    else if (v.pdf_file && !pdf) add('error', 'pdf_file', `“${v.pdf_file}” was not uploaded with this batch`);
    let dup = '';
    const key = v.doi.toLowerCase();
    if (key) {
      const site = articles.find((a) => a.doi?.toLowerCase() === key);
      if (site) dup = 'Already on the website: “' + site.title + '”';
      else if (seen.has(key)) dup = 'Same DOI as line ' + seen.get(key) + ' of this file';
      else seen.set(key, r.line);
    }
    if (dup) add('dup', 'doi', dup);
    if (!dup && j && v.title) {
      const same = articles.find((a) => a.j === j.id && normTitle(a.title) === normTitle(v.title));
      if (same) add('warn', 'title', 'A published article in this journal has the same title (different DOI). Check before importing.');
    }
    const state = issues.some((x) => x.level === 'error') ? 'error' : dup ? 'dup' : issues.length ? 'warn' : 'ok';
    return { line: r.line, v, j, date, pdf, issues, state };
  });
}
function importSummary() {
  const rows = importState.rows || [];
  const n = (s) => rows.filter((r) => r.state === s).length;
  return { total: rows.length, ok: n('ok'), warn: n('warn'), dup: n('dup'), error: n('error'), ready: n('ok') + n('warn') };
}
function importResults() {
  const L = lang,
    s = importSummary(),
    blocked = importState.fileIssues.some((x) => x.level === 'error');
  const label = { ok: L('可导入', 'Ready'), warn: L('可导入 · 请核对', 'Ready · check'), dup: L('重复，跳过', 'Duplicate · skipped'), error: L('有错误，跳过', 'Error · skipped') };
  const tone = { ok: 'green', warn: 'amber', dup: '', error: 'red' };
  const rows = (importState.rows || []).filter((r) => !importState.only || r.state === importState.only);
  const chip = (k, t, n) => btn('impOnly:' + k, `${t} <span>${n}</span>`, 'chip ' + (importState.only === k ? 'on' : ''));
  return `<div class="panel stack"><div class="between"><h2>3 · ${L('检查结果', 'Check results')}</h2><span class="muted small">${esc(importState.name || L('粘贴的内容', 'Pasted text'))} · ${importState.pdfs.length} PDF</span></div>${importState.fileIssues.map((x) => `<div class="callout ${x.level === 'error' ? 'red-callout' : 'amber'}">${esc(x.msg)}</div>`).join('')}<div class="chip-row">${chip('', L('全部', 'All'), s.total)}${chip('ok', label.ok, s.ok)}${chip('warn', label.warn, s.warn)}${chip('dup', label.dup, s.dup)}${chip('error', label.error, s.error)}</div>
 <div class="table-wrap"><table class="admin-table import-table"><thead><tr><th>${L('行', 'Line')}</th><th>${L('结果', 'Result')}</th><th>DOI</th><th>${L('标题', 'Title')}</th><th>${L('期刊 · 卷期 · 日期', 'Journal · issue · date')}</th><th>${L('问题（列）', 'Problems (column)')}</th></tr></thead><tbody>${
   rows
     .map(
       (r) =>
         `<tr class="imp-${r.state}"><td>${r.line}</td><td><span class="badge ${tone[r.state]}">${label[r.state]}</span></td><td>${esc(r.v.doi || '—')}</td><td>${esc(r.v.title || '—')}</td><td>${esc([r.v.journal_code, r.v.volume ? 'Vol. ' + r.v.volume + (r.v.issue ? '(' + r.v.issue + ')' : '') : L('无卷期', 'Online only'), r.v.published_date].filter(Boolean).join(' · '))}</td><td>${r.issues.map((x) => `<div class="imp-issue ${x.level}">${x.column ? `<code>${esc(x.column)}</code> ` : ''}${esc(x.msg)}</div>`).join('') || '—'}</td></tr>`,
     )
     .join('') || `<tr><td colspan="6" class="muted">${L('没有符合条件的行', 'No rows')}</td></tr>`
 }</tbody></table></div><div class="between"><p class="muted small">${L('错误行和重复行不会导入。修改 CSV 后重新上传并检查。', 'Rows with errors or duplicates are skipped. Fix the CSV, upload it again and re-check.')}</p><div class="row">${btn('impErrCsv', icon('Download', 15) + L('下载问题清单', 'Download problem list'), 'btn outline sm', s.error + s.dup + s.warn ? '' : 'disabled')}${btn('impRun', L('导入 ', 'Import ') + s.ready + L(' 篇', ' articles'), 'btn', s.ready && !blocked ? '' : 'disabled')}</div></div></div>`;
}
let importLog = [];
function importPage() {
  const L = lang;
  return `${workTitle(L('历史论文导入', 'Import published articles'), btn('impTpl', icon('Download', 16) + L('下载 CSV 模板', 'CSV template'), 'btn outline') + btn('impSample', L('载入示例批次', 'Load sample batch'), 'btn outline'), L('用于迁移已在其他平台发表的论文。导入前逐行检查并标出行号和列名；DOI 已存在或文件内重复的行自动跳过。导入后保留原发表日期、卷期和 DOI。', 'For articles already published elsewhere. Each row is checked and problems name the line and column. Rows whose DOI already exists, or repeats in the file, are skipped. Original dates, volumes, issues and DOIs are kept.'))}
 <form class="stack" data-form="importCheck"><div class="two-col"><div class="panel stack"><h2>1 · ${L('元数据（CSV，UTF-8）', 'Metadata (CSV, UTF-8)')}</h2><label class="field">${L('上传 CSV', 'Upload CSV')}<input type="file" name="csv" id="imp-csv" accept=".csv,text/csv"></label><label class="field">${L('或粘贴 CSV 内容', 'Or paste CSV')}<textarea name="text" id="imp-text" class="code-area short" placeholder="doi,title,authors,…">${esc(importState.text)}</textarea></label><details class="small"><summary>${L('列说明', 'Columns')}</summary><ul class="col-list">${importCols.map(([k, req, hint]) => `<li><code>${k}</code>${req ? ' <b>*</b>' : ''} · ${esc(hint)}</li>`).join('')}</ul></details></div>
 <div class="panel stack"><h2>2 · ${L('PDF 文件', 'PDF files')}</h2><label class="field">${L('选择全部 PDF（可多选）', 'Select all PDFs (multiple)')}<input type="file" name="pdfs" id="imp-pdfs" accept="application/pdf,.pdf" multiple></label><p class="muted small">${L('按 CSV 中 pdf_file 列的文件名匹配，不区分大小写。', 'Matched to the pdf_file column by name, ignoring case.')}</p><div class="paper-list small">${importState.pdfs.map((f) => `<div class="between"><span>${icon('FileText', 14)} ${esc(f.name)}</span><small class="muted">${Math.max(1, Math.round(f.size / 1024))} KB</small></div>`).join('') || `<p class="muted">${L('尚未选择', 'None selected')}</p>`}</div></div></div>
 <div class="actions end">${importState.rows ? btn('impReset', L('清空', 'Clear'), 'textbtn') : ''}<button class="btn">${icon('ListChecks', 16)} ${L('检查', 'Check')}</button></div></form>
 ${importState.rows ? importResults() : ''}
 ${importLog.length ? `<h2 class="admin-sub">${L('导入记录', 'Import history')}</h2><div class="panel table-wrap"><table class="admin-table"><thead><tr><th>${L('时间', 'Time')}</th><th>${L('文件', 'File')}</th><th>${L('导入', 'Imported')}</th><th>${L('跳过', 'Skipped')}</th><th></th></tr></thead><tbody>${importLog.map((x) => `<tr><td>${esc(x.at)}</td><td>${esc(x.name)}</td><td>${x.added.length}</td><td>${x.skipped}</td><td>${x.added.slice(0, 3).map((id) => link('article/' + id, '#' + id)).join(' ')}</td></tr>`).join('')}</tbody></table></div>` : ''}`;
}
function runImport() {
  const ready = (importState.rows || []).filter((r) => r.state === 'ok' || r.state === 'warn');
  if (!ready.length) return;
  let next = Math.max(...articles.map((a) => a.id)) + 1;
  const added = [];
  for (const r of ready) {
    // 导入时再查一次 DOI，避免同一批次重复点击导入。
    if (articles.some((a) => a.doi?.toLowerCase() === r.v.doi.toLowerCase())) continue;
    const affils = r.v.affiliations
      .split(';')
      .map((x) => x.trim())
      .filter(Boolean);
    const a = {
      id: next++,
      j: r.j.id,
      title: r.v.title,
      authors: r.v.authors.split(';').map((x) => x.trim()).filter(Boolean).join(', '),
      aff: affils.join('; '),
      date: fmt(r.date),
      type: articleTypes(r.j.id).find((t) => t.toLowerCase() === r.v.article_type.toLowerCase()),
      keys: r.v.keywords || r.v.title,
      abstract: r.v.abstract,
      volume: r.v.volume ? +r.v.volume : undefined,
      issue: r.v.issue ? +r.v.issue : undefined,
      doi: r.v.doi,
      pdf: r.pdf,
      imported: today(),
      meta: r.v.pages ? { pages: r.v.pages } : undefined,
    };
    articles.push(a);
    added.push(a.id);
  }
  const skipped = importState.rows.length - added.length;
  importLog.unshift({ at: stamp(), name: importState.name || 'Pasted CSV', added, skipped });
  record('sync', `Imported ${added.length} published articles · ${skipped} skipped`, 'Tom Hale');
  importCheck();
  render(false);
  toast(lang(`已导入 ${added.length} 篇，按原卷期显示在官网`, `${added.length} articles imported to the website`));
}
function importAction(op, id, i, parts) {
  const L = lang;
  switch (op) {
    case 'impTpl':
      saveFile(new Blob(['\uFEFF' + csvText([importCols.map(([k]) => k), sampleImportRows()[1]])], { type: 'text/csv' }), 'MSP-article-import-template.csv');
      return true;
    case 'impSample': {
      const rows = sampleImportRows();
      importState.text = csvText(rows);
      importState.name = 'sample-batch.csv';
      importState.pdfs = [...new Set(rows.slice(1).map((r) => r[12]))]
        .filter((n) => n !== 'nd-2025-0020.pdf')
        .map((n) => {
          const r = rows.find((x) => x[12] === n);
          const j = journals.find((x) => x.code === r[4]);
          return new File([samplePdf({ j: j?.id ?? 0, title: r[1], authors: r[2].replace(/;/g, ','), aff: r[3], abstract: r[11] })], n, { type: 'application/pdf' });
        });
      importCheck();
      render(false);
      toast(L('已载入示例：含正常、重复与错误行', 'Sample loaded: valid, duplicate and invalid rows'));
      return true;
    }
    case 'impOnly':
      importState.only = id || '';
      render(false);
      return true;
    case 'impReset':
      Object.assign(importState, { text: '', name: '', pdfs: [], rows: null, header: null, fileIssues: [], only: '' });
      render(false);
      return true;
    case 'impRun':
      runImport();
      return true;
    case 'impErrCsv': {
      const out = [['line', 'result', 'column', 'problem', 'doi', 'title']];
      for (const r of importState.rows || []) for (const x of r.issues) out.push([r.line, r.state, x.column, x.msg, r.v.doi, r.v.title]);
      saveFile(new Blob(['\uFEFF' + csvText(out)], { type: 'text/csv' }), 'import-problems.csv');
      return true;
    }
  }
  return false;
}
function importSubmit(f, d, fd) {
  if (f.dataset.form !== 'importCheck') return false;
  importState.text = String(d.text || '');
  if (!importState.text.trim()) return toast(lang('请上传或粘贴 CSV', 'Upload or paste a CSV file')), true;
  importState.only = '';
  importCheck();
  render(false);
  return true;
}
// 选择文件后立即读取：CSV 填入文本框，PDF 列表刷新。
document.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.id === 'imp-csv' && t.files[0]) {
    const file = t.files[0];
    if (!/\.csv$/i.test(file.name)) return toast(lang('请选择 .csv 文件', 'Choose a .csv file'));
    importState.text = await file.text();
    importState.name = file.name;
    importState.rows = null;
    render(false);
  }
  if (t.id === 'imp-pdfs') {
    const files = [...t.files];
    const bad = files.filter((f) => !/\.pdf$/i.test(f.name));
    importState.pdfs = [...importState.pdfs.filter((p) => !files.some((f) => f.name.toLowerCase() === p.name.toLowerCase())), ...files.filter((f) => !bad.includes(f))];
    importState.text = $('#imp-text')?.value ?? importState.text;
    if (bad.length) toast(lang('已忽略非 PDF 文件：', 'Ignored non-PDF files: ') + bad.map((f) => f.name).join(', '));
    if (importState.rows) importCheck();
    render(false);
  }
});
