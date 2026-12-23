// 作者须知栏目：投稿须知、格式要求、审稿流程、出版规则与开放获取。
// 文案以简单标记保存，管理端可编辑草稿、预览后发布；官网与工作台共用同一份已发布内容。
const policyPages = [
  {
    slug: 'instructions',
    title: 'Instructions for authors',
    zh: '投稿须知',
    ico: 'ClipboardList',
    body: `## Before you submit
Check that your work fits the aims and scope of the journal you choose. Manuscripts are submitted online through the Submission Center. You can save a draft at any point and continue later.

## Article types
Accepted article types vary by journal; the journal's Author Guidelines list the current types.

| Article type | Abstract | Main text | Best for |
| Research article | Up to 350 words | No fixed limit | Original research with full methods |
| Review article | Up to 350 words | No fixed limit | Critical synthesis of published work |
| Methods | Up to 350 words | No fixed limit | New protocols, tools or workflows |
| Short communication | Up to 350 words | Up to 3,000 words | Concise, timely findings |

## Submission checklist
- Main manuscript as a DOCX or PDF file
- Review copy as a PDF without author details in the file; reviewers can see the author list in the system
- Title, abstract and 3–6 keywords
- All authors in publication order, with affiliations and one corresponding author
- Ethics approval or trial registration numbers, where applicable
- Statements on competing interests, data availability and the use of generative AI
- Cover letter (recommended)

## Submission steps
1. Choose a journal and article type.
2. Enter the title, abstract and keywords.
3. Add authors and affiliations, and mark the corresponding author.
4. Upload files by category.
5. Confirm the declarations and submit.

## After you submit
You receive a manuscript number, the submission time and a receipt you can download. Submitted files are locked; if anything needs correcting, the editorial office will return the manuscript to you. Track progress at any time in the Author workspace on desktop or mobile.

## Contact
For questions about a manuscript, contact the editorial office of the journal concerned. Contact details are listed on each journal's home page.`,
  },
  {
    slug: 'preparation',
    title: 'Manuscript preparation',
    zh: '格式要求',
    ico: 'FileText',
    body: `## File formats
| File | Format and size | Required |
| Main manuscript | DOCX or PDF; size limit set by each journal | Yes |
| Review copy | PDF without author information | Yes |
| Cover letter | PDF or DOCX | Recommended |
| Supplementary material | PDF, DOCX or ZIP, up to 100 MB | Optional |
| Response to reviewers | PDF or DOCX | For revisions |

Each journal sets its accepted article types, file formats, size limits and required declarations. Check the journal's Author Guidelines in the Submission Center before you submit.

## Title, abstract and keywords
- **Title** – concise and specific; avoid abbreviations.
- **Abstract** – one paragraph of no more than 350 words, without references.
- **Keywords** – 3–6 terms that are not already in the title.

## Authors and affiliations
List all authors in the same order as in the manuscript, with full names, institutions and countries. Name one corresponding author with a working email address. ORCID iDs are encouraged.

## Main text
Use a single column, 1.5 line spacing and numbered pages. Research articles usually follow Introduction, Methods, Results, Discussion and Conclusions. Define abbreviations at first use and use SI units.

## Figures and tables
- Number figures and tables in the order they are cited.
- Give every figure and table a caption.
- Figures should be at least 300 dpi in TIFF, JPEG, PNG, EPS or PDF format.
- Supply tables as editable text, not as images.

## References
Number references in the order they are cited and list them at the end of the manuscript. Include DOIs where available.

## Declarations
Before the references, include author contributions, funding, competing interests, ethics approval, data availability and the use of generative AI.`,
  },
  {
    slug: 'review',
    title: 'Peer review process',
    zh: '审稿流程',
    ico: 'Workflow',
    body: `## Single-anonymous review
All journals use single-anonymous peer review. Reviewers can see the authors' names and affiliations; authors are not told who reviewed their manuscript. Comments marked confidential are seen only by the editors.

## Stages and timelines
| Stage | What happens | Typical time |
| Technical check | Files, format and ethics statements are checked | 1 working day |
| Editorial assessment | The managing editor sends the manuscript for review or drafts a rejection | Assignment within 2 working days |
| Reviewer invitations | Reviewers reply within 5 days; unanswered invitations close automatically | 5 days |
| Peer review | Reviewers submit reports; reminders are sent 7 and 2 days before the deadline and on the due date | 14 days |
| Decision | Issued once at least two independent reports are received | About 1 week |

## Decisions
- **Accept** – the manuscript moves to production.
- **Minor revision** – submit a revised manuscript within 14 days.
- **Major revision** – submit a revised manuscript within 30 days; it is usually reviewed again.
- **Reject** – the manuscript is not considered further.

## Submitting a revision
Upload a clean manuscript, a version with tracked changes and a point-by-point response to the reviewers. Each revision is saved as a new version (V2, V3…); earlier versions and reviews are kept.

## Appeals
Authors may appeal a decision once by writing to the editorial office with a clear explanation. Appeals are considered by the editor-in-chief.`,
  },
  {
    slug: 'ethics',
    title: 'Publication ethics & policies',
    zh: '出版规则',
    ico: 'ShieldCheck',
    body: `## Authorship
Everyone listed as an author must have made a substantial contribution and approved the final version. Changes to the author list after submission require the agreement of all authors and the editor.

## Competing interests
All authors must disclose financial and non-financial interests that could be seen as influencing the work.

## Research ethics
Studies involving people or animals must name the approving committee and give the approval number. Clinical trials must give a registration number. Informed consent must be documented where required.

## Use of generative AI
State whether generative AI tools were used and for what purpose. AI tools cannot be listed as authors, and authors remain responsible for the content.

## Data availability
Include a statement explaining where the data supporting the results can be found, or why they cannot be shared.

## Similarity checks and duplicate submission
Manuscripts are screened for similarity. A manuscript must not be under consideration by another journal.

## Corrections and retractions
Published articles are never removed without trace. Corrections are published as a new version with a public note, and the article address and DOI stay the same. Retracted articles remain online with a retraction notice.

## Withdrawing a manuscript
Authors may request withdrawal at any time before publication by giving a reason in the Submission Center. The editorial office confirms the request and stops further processing.`,
  },
  {
    slug: 'charges',
    title: 'Open access & charges',
    zh: '开放获取与费用',
    ico: 'Globe2',
    body: `## Open access
All articles are published open access under the Creative Commons Attribution 4.0 (CC BY 4.0) licence. Authors keep their copyright, and readers can read and download articles without an account.

## Article processing charges
Each journal sets its article processing charge (APC), shown on the journal's home page. There is no fee to submit; the charge applies only after acceptance.

## Invoices and waivers
After acceptance, an invoice is sent to the corresponding author. Authors with limited funding can apply for a full or partial waiver.

## DOI
When an article has a DOI, it links to the article page. The DOI does not change if the article is corrected or later assigned to a volume and issue.`,
  },
].map((p) => ({ ...p, draft: null, updated: '1 Dec 2026' }));

// 极简标记：## 标题、### 小标题、- 列表、1. 列表、| 表格 |、**加粗**；其余为段落。
function md(text) {
  const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  return String(text || '')
    .trim()
    .split(/\n\s*\n/)
    .map((block) => {
      const lines = block.split('\n').map((l) => l.trim());
      if (lines[0].startsWith('### ')) return `<h3>${inline(lines[0].slice(4))}</h3>`;
      if (lines[0].startsWith('## ')) {
        const rest = lines.slice(1).join('\n');
        return `<h2>${inline(lines[0].slice(3))}</h2>${rest ? md(rest) : ''}`;
      }
      if (lines.every((l) => l.startsWith('- ')))
        return `<ul>${lines.map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`;
      if (lines.every((l) => /^\d+\.\s/.test(l)))
        return `<ol>${lines.map((l) => `<li>${inline(l.replace(/^\d+\.\s/, ''))}</li>`).join('')}</ol>`;
      if (lines.every((l) => l.startsWith('|'))) {
        const cells = (l) =>
          l
            .replace(/^\||\|$/g, '')
            .split('|')
            .map((c) => c.trim());
        const [head, ...rows] = lines.map(cells);
        return `<div class="table-wrap"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td data-label="${esc(head[i] || '')}">${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      }
      return `<p>${lines.map(inline).join('<br>')}</p>`;
    })
    .join('');
}
const policyOf = (slug) => policyPages.find((p) => p.slug === slug) || policyPages[0];

// 官网「For authors」独立栏目：左侧目录，右侧正文；手机端目录改为横向滚动。
function authorsPage(slug) {
  const p = policyOf(slug);
  return `<main class="wrap inside">${crumb([['For authors', 'authors'], [p.title]])}<div class="policy"><aside class="policy-nav"><h4>For authors</h4><nav>${policyPages.map((x) => link('authors/' + x.slug, icon(x.ico, 18) + `<span>${esc(x.title)}</span>`, x === p ? 'on' : '')).join('')}</nav><div class="policy-cta desktop"><b>Ready to submit?</b><p>Choose a journal to start. Drafts can be saved at any step.</p>${btn('choose', 'Submit manuscript ' + jump, 'btn block')}${link('desk/author', 'Track my manuscripts ' + arrow)}</div></aside><article class="prose policy-body"><span class="eyebrow">For authors</span><h1>${esc(p.title)}</h1>${md(p.body)}<p class="muted small">Applies to all Meridian journals · Last updated ${esc(p.updated)}</p><div class="actions phone-actions">${btn('choose', 'Submit manuscript ' + jump)}</div></article></div></main>`;
}

// 单刊主页的作者指南与出版政策 tab 复用同一份内容。
function journalPolicy(slug) {
  const p = policyOf(slug);
  return `<h2>${esc(p.title)}</h2>${md(p.body).replace(/<h2>/g, '<h3>').replace(/<\/h2>/g, '</h3>')}<div class="policy-links">${policyPages
    .filter((x) => x !== p)
    .map((x) => link('authors/' + x.slug, esc(x.title) + ' ' + arrow))
    .join('')}</div>`;
}

// 工作台内的须知弹窗：顶栏问号与侧栏入口共用。
function guidelinesModal(slug) {
  const p = policyOf(slug);
  modal(
    'Guidelines & policies',
    `<div class="tabs guide-tabs">${policyPages.map((x) => btn('guidelines:' + x.slug, esc(x.title), x === p ? 'on' : '')).join('')}</div><div class="prose policy-body in-modal">${md(p.body)}</div><div class="actions">${link('authors/' + p.slug, 'Open on the journal website ' + jump)}</div>`,
    true,
  );
  dialog.scrollTop = 0;
}

// 投稿每一步右侧的要点提示：文章类型、格式、大小与声明均读取所选期刊的投稿设置，与作者指南一致。
function stepTips(step, d) {
  const words = (d.abstract || '').trim().split(/\s+/).filter(Boolean).length;
  const keys = (d.keys || '').split(/[,;]/).filter((k) => k.trim()).length;
  const has = d.j !== '' && d.j != null,
    c = cfg(d.j),
    rule = has ? guideOf(d.j).pub.rules?.[d.type] || {} : {};
  const tips = [
    [
      'instructions',
      'Article types',
      `<ul><li>${has ? esc(articleTypes(d.j).join(', ')) + '.' : 'Choose a journal to see the article types it accepts.'}</li><li>A journal chosen on the website stays locked for this submission.</li><li>Journals that have paused submissions are not listed.</li></ul>`,
    ],
    [
      'formatting',
      'Title, abstract & keywords',
      `<ul><li>Abstract (${esc(d.type)}): ${esc(rule.abstract || 'up to 350 words')}. <b id="word-count">${words} / 350</b></li><li>Keywords: 3–6, separated by commas. <b id="key-count">${keys} entered</b></li><li>No references in the abstract.</li></ul>`,
    ],
    [
      'instructions',
      'Authors',
      `<ul><li>List authors in the same order as the manuscript; use the arrows to reorder.</li><li>Mark exactly one corresponding author with a working email. The address is optional.</li><li>Research areas are optional and help editors find reviewers.</li><li>ORCID format: 0000-0000-0000-0000.</li></ul>`,
    ],
    [
      'instructions',
      'Suggest or exclude reviewers',
      `<ul><li>Both lists are optional.</li><li>Suggest up to ${prefLimits.suggested}; exclude up to ${prefLimits.excluded} and give a reason.</li><li>Use institutional email addresses.</li><li>Editors do not have to follow suggestions, but excluded people are not invited.</li></ul>`,
    ],
    [
      'formatting',
      'Files',
      `<ul><li>Main manuscript: ${esc(c.formats)}.</li><li>Each file up to ${esc(c.maxSize)} MB.</li><li>Review copy: PDF for peer review.</li><li>Cover letter and supplementary material are optional.</li><li>Figures: at least 300 dpi.</li></ul>`,
    ],
    [
      'instructions',
      'Declarations',
      `<ul><li>Required by this journal: ${c.decl.length} declaration${c.decl.length === 1 ? '' : 's'}.</li><li>Give ethics approval or registration numbers where applicable.</li><li>State whether generative AI was used and how.</li><li>After you submit, files are locked; changes go through the editorial office.</li></ul>`,
    ],
  ][step];
  return `<aside class="panel tips"><div class="flex">${icon('Lightbulb', 18)}<h3>${tips[1]}</h3></div>${tips[2]}${btn('jguide:' + (has ? d.j : '') + ':' + tips[0], (has ? 'Read the ' + esc(journals[d.j].code) + ' author guidelines ' : 'Read the author guidelines ') + arrow, 'link')}</aside>`;
}
