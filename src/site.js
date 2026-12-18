// 读者端：目录、检索结果、文章及出版预览共用展示模板。
const footer = () =>
  `<footer class="site-footer"><div class="wrap between">${link('', mark, 'brand')}<div class="row">${link('journals', 'Journals')}${link('authors/instructions', 'Instructions for authors')}${link('authors/ethics', 'Publication policies')}${link('about', 'About us')}${link('desk/author', 'Submission center ' + jump)}</div></div><div class="wrap between"><span>© 2026 Meridian Scientific Press</span><span>Prototype · Sample content</span></div></footer>`;
function cover(j) {
  return `<div class="book" aria-hidden="true"><div class="jacket c${j.id % 6}"><div class="jname">${j.id < 6 && j.name === j.original ? j.cover : esc(j.name)}</div><div class="imprint"><b>MSP</b><span>Vol. ${j.volume} &nbsp; / &nbsp; 2026</span></div></div></div>`;
}
journals.forEach((j) => (j.original = j.name));
function searchBar(term = '', ph = 'Search by title, author, keyword or DOI', kind = 'articles') {
  return `<form class="search" data-form="search" data-kind="${kind}">${icon('Search', 22)}<input type="search" aria-label="Search ${kind}" name="q" value="${esc(term)}" placeholder="${mobile() ? (kind === 'journals' ? 'Journal or subject' : 'Title, author or DOI') : ph}"><button class="btn">Search</button></form>`;
}
function articleRow(a, full = false) {
  const j = journals[a.j];
  return `<article class="article-row"><div class="meta"><span class="type">${esc(a.type)}</span><i></i>${esc(a.date)}</div><h3>${link('article/' + a.id, esc(a.title), '')}</h3>${full ? `<p class="byline">${esc(a.authors)}</p>` : ''}${link('journal/' + j.id, esc(j.name), 'journal-ref')}${full && a.volume ? `<span class="muted"> · Volume ${a.volume}, Issue ${a.issue}</span>` : ''}</article>`;
}
function sectionHead(title, to, caption) {
  return `<div class="between section-h"><h2>${title}</h2>${link(to, caption + ' ' + arrow)}</div>`;
}
function featured() {
  const list = live()
    .filter((j) => j.featured)
    .slice(0, 3);
  return `<section class="featured">${sectionHead('Featured journals', 'journals', 'View all journals')}<div class="covers">${list.map((j) => link('journal/' + j.id, `${cover(j)}<div class="book-label"><h3>${esc(j.name)}</h3>${icon('ArrowUpRight', 18)}</div><span class="muted">${esc(j.subject)}</span>`, 'cover-link')).join('') || '<p>Browse our journal directory.</p>'}</div></section>`;
}
function latest(limit = 3) {
  return `<section class="latest">${sectionHead('Latest articles', 'articles', 'View all articles')}${
    visible()
      .slice(0, limit)
      .map((a) => articleRow(a))
      .join('') || '<p>No articles have been published yet.</p>'
  }</section>`;
}
function subjects() {
  return `<div class="subjects"><div class="wrap"><b>Browse by subject</b>${[
    ...new Set(live().map((j) => j.subject)),
  ]
    .map((s) => {
      const j = live().find((k) => k.subject === s);
      return link('journals?subject=' + encodeURIComponent(s), icon(j.ico, 19) + esc(s), 'subject');
    })
    .join('')}</div></div>`;
}
function home() {
  const hero = `<div class="hero"><div class="wrap"><h1>Explore journals<br>and <em>articles</em></h1>${searchBar()}</div></div>`;
  const cta = `<section class="home-end"><div class="wrap between"><div><h2>Publish with Meridian</h2><p>Find the right journal for your work and prepare your manuscript.</p></div>${link('authors', 'Author guidelines ' + arrow, 'btn outline')}</div></section>`;
  if (variant === 'B')
    return `<div class="b-home wrap"><div class="between"><h1>Journal gallery</h1>${searchBar()}</div>${subjects()}${featured()}${latest(4)}</div>${cta}`;
  if (variant === 'C')
    return `<section class="c-home"><div class="wrap"><h1>Search journals and articles</h1>${searchBar()}</div></section>${subjects()}<div class="wrap c-layout">${latest(5)}<section>${sectionHead('Featured journals', 'journals', 'View all')}${live()
      .filter((j) => j.featured)
      .map((j) => link('journal/' + j.id, cover(j) + `<h3>${esc(j.name)}</h3>`, 'mini-journal'))
      .join('')}</section></div>${cta}`;
  // 管理端可开关并排序首页模块；精选期刊与最新文章相邻时并排显示。
  const on = homeModules.filter((m) => m.on).map((m) => m.key);
  const cols = on.filter((k) => k === 'featured' || k === 'latest');
  return on
    .map((k) =>
      k === 'search'
        ? hero
        : k === 'subjects'
          ? subjects()
          : k === 'cta'
            ? cta
            : k === cols[0]
              ? `<div class="wrap home-columns ${cols.length === 1 ? 'single' : ''}">${cols.map((c) => (c === 'featured' ? featured() : latest())).join('')}</div>`
              : '',
    )
    .join('');
}
function crumb(items) {
  return `<div class="crumb">${link('', 'Home', '')}${items.map(([name, path]) => icon('ChevronRight', 13) + (path ? link(path, esc(name), '') : esc(name))).join('')}</div>`;
}
function results(kind) {
  const isJ = kind === 'journals',
    q = query.get('q') || '',
    filter = query.get('subject') || '',
    journal = query.get('j') || '',
    year = query.get('year') || '',
    type = query.get('type') || '',
    sort = query.get('sort') || '';
  let list = isJ
    ? live().filter((j) => !filter || j.subject === filter)
    : visible().filter(
        (a) =>
          (!journal || a.j === +journal) && (!year || a.date.endsWith(year)) && (!type || a.type === type),
      );
  const matches = (t) => t.toLowerCase().includes(q.toLowerCase().trim());
  list = list.filter((a) =>
    isJ
      ? matches(a.name + ' ' + a.subject + ' ' + a.code)
      : matches([a.title, a.authors, a.keys, a.doi || '', journals[a.j].name].join(' ')),
  );
  if (sort === 'old') list.reverse();
  if (sort === 'az') list.sort((a, b) => (a.name || a.title).localeCompare(b.name || b.title));
  const page = Math.max(1, Number(query.get('page')) || 1),
    pageSize = 6;
  const pageURL = (p) => {
    const u = new URLSearchParams(query);
    u.set('page', p);
    return kind + '?' + u;
  };
  const filterGroup = (name, label, values, val) =>
    `<label class="field">${label}<select data-filter="${name}">${opt('', name === 'type' ? 'All types' : 'All ' + label.toLowerCase(), val)}${values.map(([k, v]) => opt(k, v, val)).join('')}</select></label>`;
  const group = isJ
    ? filterGroup(
        'subject',
        'Subjects',
        [...new Set(live().map((j) => j.subject))].map((s) => [s, s]),
        filter,
      )
    : filterGroup(
        'j',
        'Journals',
        live().map((j) => [j.id, j.name]),
        journal,
      ) +
      filterGroup(
        'year',
        'Years',
        [...new Set(visible().map((a) => a.date.slice(-4)))].map((y) => [y, y]),
        year,
      ) +
      filterGroup(
        'type',
        'Article types',
        [...new Set(visible().map((a) => a.type))].map((t) => [t, t]),
        type,
      );
  return `<main class="wrap inside">${crumb([[isJ ? 'Journals' : 'Articles']])}<div class="result-head between"><h1>${isJ ? 'Journal directory' : 'Search articles'}</h1>${searchBar(q, isJ ? 'Search by journal name or subject' : undefined, kind)}</div><div class="split"><aside class="filters stack"><div class="between"><h4>${icon('SlidersHorizontal', 17)} &nbsp;Filters</h4>${link(kind, 'Clear all')}</div>${group}</aside><section><div class="between count"><strong>${list.length} ${isJ ? 'journal' : 'article'}${list.length === 1 ? '' : 's'}</strong><select class="sort" aria-label="Sort results" data-filter="sort">${opt('', isJ ? 'Featured first' : 'Most recent', sort)}${isJ ? '' : opt('old', 'Oldest first', sort)}${opt('az', 'Title A–Z', sort)}</select></div>${
    list
      .slice((page - 1) * pageSize, page * pageSize)
      .map((a) =>
        isJ
          ? `<div class="j-result">${link('journal/' + a.id, cover(a), '')}<div><div class="meta">${esc(a.subject)}<i></i>Open access</div><h2>${link('journal/' + a.id, esc(a.name), '')}</h2><p>${esc(a.desc)}</p><div class="actions">${link('journal/' + a.id, 'View journal ' + arrow)}${a.open ? btn('start:' + a.id, 'Submit manuscript ' + jump, 'link') : '<span class="badge amber">Submissions paused</span>'}</div></div></div>`
          : articleRow(a, true),
      )
      .join('') ||
    empty(
      'No results found',
      'Try a broader search or remove your filters.',
      link(kind, 'Clear all', 'btn outline'),
    )
  }
 ${list.length > pageSize ? `<div class="actions pages">${Array.from({ length: Math.ceil(list.length / pageSize) }, (_, i) => link(pageURL(i + 1), i + 1, 'btn sm ' + (page === i + 1 ? '' : 'outline'))).join('')}</div>` : ''}</section></div></main>`;
}
const jTabs = [
  'Overview',
  'Articles',
  'Volumes & issues',
  'Editorial board',
  'Author guidelines',
  'Publishing policies',
];
const submission = (j) =>
  j.open
    ? btn('start:' + j.id, 'Submit manuscript ' + jump)
    : '<span class="badge amber">Submissions paused</span>';
function journalPage(j) {
  if (!j?.live) return unavailable();
  const tab = +route[2] || 0,
    list = visible().filter((a) => a.j === j.id),
    issues = [...new Set(list.filter((a) => a.volume).map((a) => a.volume + '.' + a.issue))];
  let content =
    tab < 2
      ? `<h2>${tab ? 'All articles' : 'Latest articles'}</h2>${
          list
            .slice(0, tab ? Infinity : 3)
            .map((a) => articleRow(a, true))
            .join('') || '<p>Our first issue is in preparation.</p>'
        }`
      : tab === 2
        ? `<h2>Volumes &amp; issues</h2>${
            issues
              .map(
                (k) =>
                  `<details open><summary>Volume ${k.split('.')[0]}, Issue ${k.split('.')[1]}</summary>${list
                    .filter((a) => a.volume + '.' + a.issue === k)
                    .map((a) => articleRow(a))
                    .join('')}</details>`,
              )
              .join('') || '<p>No archived issues yet.</p>'
          }`
        : tab === 3
          ? boardHtml(j)
          : tab === 4
            ? journalPolicy('instructions')
            : journalPolicy('ethics');
  return `<main class="wrap inside">${crumb([['Journals', 'journals'], [j.name]])}<section class="journal-intro">${cover(j)}<div><div class="meta">${esc(j.subject)}<i></i>Open access${j.issn ? '<i></i>ISSN ' + esc(j.issn) : ''}</div><h1>${esc(j.name)}</h1><p>${esc(j.desc)}</p><div class="actions">${submission(j)}${link('journal/' + j.id + '/4', 'Author guidelines ' + arrow)}</div>${j.open ? '' : '<p class="callout amber paused">New submissions are paused. Published articles remain available to read and download.</p>'}</div></section><nav class="tabs">${jTabs.map((n, i) => link('journal/' + j.id + '/' + i, n, i === tab ? 'on' : '')).join('')}</nav><div class="reading"><section class="prose">${content}</section><aside><h3>Aims &amp; scope</h3><p>${esc(j.desc)}</p><hr class="rule">${link('journal/' + j.id + '/2', 'Volumes &amp; issues ' + arrow)}<hr class="rule">${link('journal/' + j.id + '/3', 'Editorial board ' + arrow)}<hr class="rule"><h3>For authors</h3>${policyPages.map((p) => link('authors/' + p.slug, esc(p.title))).join('')}${j.email ? `<hr class="rule"><p class="muted">Editorial office<br><a class="link" href="mailto:${esc(j.email)}">${esc(j.email)}</a></p>` : ''}</aside></div></main>`;
}
function articlePage(a, preview = false) {
  if (!a) return unavailable();
  const j = journals[a.j],
    ref = preview ? 'preview' : a.id;
  return `<main class="wrap inside">${preview ? '<div class="crumb">Website preview · Not public</div>' : crumb([['Journals', 'journals'], [j.name, 'journal/' + j.id], ['Article']])}<div class="reading article-page"><article><div class="meta"><span class="type">${esc(a.type)}</span><i></i>Open access<i></i>${esc(a.date)}</div>${a.retracted ? `<div class="callout red-callout"><b>Retracted ${esc(a.retracted.date)}.</b> ${esc(a.retracted.reason)}</div>` : ''}${a.versions?.length ? `<div class="callout"><b>Version ${a.versions.length + 1} · Corrected ${esc(a.versions.at(-1).date)}.</b> ${esc(a.versions.at(-1).note)}</div>` : ''}<h1>${esc(a.title)}</h1><p class="names">${esc(a.authors)}</p><p class="muted">${esc(a.aff)}</p><div class="meta">${esc(j.name)}${a.volume ? `<i></i>Volume ${esc(a.volume)}, Issue ${esc(a.issue)}` : '<i></i>Online first'}</div>
 ${a.doi ? `<div class="row"><a class="link" href="https://doi.org/${encodeURI(a.doi)}" target="_blank" rel="noopener">DOI: ${esc(a.doi)} ${jump}</a>${btn('doi:' + ref, icon('Copy', 16), 'iconbtn', 'aria-label="Copy DOI"')}</div>` : ''}
 <hr class="rule"><h2>Abstract</h2><p class="abstract">${esc(a.abstract)}</p>${publicDetails(a, ref)}<h3>Keywords</h3><div class="chips">${a.keys
   .split(/[,;]/)
   .map((k) => `<span class="badge">${esc(k.trim())}</span>`)
   .join(
     '',
   )}</div><hr class="rule"><p class="muted">© ${esc(a.copyright || 'The authors')} ${a.date.slice(-4)} · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">Creative Commons Attribution 4.0</a></p></article><aside class="stack">${btn('pdf:' + ref, icon('Download') + ' Download PDF', 'btn block')}${btn('read:' + ref, icon('BookOpen') + ' View PDF online', 'btn outline block')}${btn('cite:' + ref, icon('Quote', 17) + ' Cite this article', 'textbtn')}${preview ? '' : btn('fileIssue:' + ref, icon('CircleAlert', 17) + ' Report a problem with this file', 'textbtn')}<hr class="rule">${preview ? cover(j) : link('journal/' + a.j, cover(j), '')}<h3>${esc(j.name)}</h3>${preview ? '' : submission(j)}</aside></div></main>`;
}
function guidelines() {
  return `<h2>Author guidelines</h2><h3>1. Choose a journal</h3><p>Check the journal’s aims and scope, then select the article type that best fits your research.</p><h3>2. Prepare your files</h3><p>Include a title, abstract, keywords and affiliations for all authors. Prepare the main manuscript as a DOCX or PDF file, plus a PDF for review. Our journals use single-anonymous peer review.</p><h3>3. Confirm and submit</h3><p>Review your author list and declarations. After submission, track your manuscript in the Author workspace.</p>`;
}
function information(isAuthors) {
  return `<main class="wrap inside"><div class="info-pane prose"><h1>${isAuthors ? 'For authors' : 'Meridian Scientific Press'}</h1>${isAuthors ? guidelines() : `<p>Meridian Scientific Press publishes open access research across the life, physical and computational sciences. Readers can explore our journals, search published work and read articles without an account.</p><h2>Our journals</h2><p>Each journal has its own editorial board, scope and submission guidelines. Browse by subject to find the best home for your research.</p>`}<div class="actions">${link('journals', 'Browse journals ' + arrow, 'btn outline')}${btn('choose', 'Submit manuscript ' + jump)}</div></div></main>`;
}
function unavailable() {
  return empty(
    'Page unavailable',
    'This item is not in the public catalog.',
    link('', 'Back to home', 'btn'),
  );
}
function publicPage() {
  const [page, id] = route;
  let body;
  switch (page) {
    case '':
      body = home();
      break;
    case 'journals':
    case 'articles':
      body = results(page);
      break;
    case 'journal':
      body = journalPage(journals[id]);
      break;
    case 'article':
      body = articlePage(visible().find((a) => a.id === +id));
      break;
    case 'authors':
      body = authorsPage(id);
      break;
    case 'info':
    case 'about':
      body = infoPage(id || 'company');
      break;
    default:
      body = unavailable();
  }
  return header() + body + footer();
}

const homeModules = [
  ['search', 'Search banner', '搜索横幅'],
  ['subjects', 'Browse by subject', '学科入口'],
  ['featured', 'Featured journals', '推荐期刊'],
  ['latest', 'Latest articles', '最新论文'],
  ['cta', 'Publish with us', '投稿引导'],
].map(([key, name, zh]) => ({ key, name, zh, on: true }));
const defaultBoard = `Editor-in-chief | Professor Elena Ward | Westbridge University | United Kingdom
Associate editor | Dr. Rina Patel | Northfield Institute | Singapore
Associate editor | Professor Jasper Lee | Lakeside University | Canada`;
// 编委按职务分组展示；内容由管理端维护。
function boardHtml(j) {
  const rows = (j.board ?? defaultBoard)
    .split('\n')
    .map((l) => l.split('|').map((c) => c.trim()))
    .filter((r) => r[1]);
  const roles = [...new Set(rows.map((r) => r[0]))];
  return `<h2>Editorial board</h2>${
    roles
      .map(
        (role) =>
          `<h3>${esc(role)}</h3><div class="board">${rows
            .filter((r) => r[0] === role)
            .map(
              (r) =>
                `<div><b>${esc(r[1])}</b><span class="muted">${esc([r[2], r[3]].filter(Boolean).join(' · '))}</span></div>`,
            )
            .join('')}</div>`,
      )
      .join('') || '<p>The editorial board will be announced soon.</p>'
  }`;
}
