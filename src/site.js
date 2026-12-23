// 读者端：目录、检索结果、文章及出版预览共用展示模板。
const footer = () =>
  `<footer class="site-footer"><div class="wrap between">${link('', mark, 'brand')}<div class="row">${link('journals', 'Journals')}${link('authors/instructions', 'Instructions for authors')}${link('authors/ethics', 'Publication policies')}${link('about', 'About us')}${link('desk/author', 'Submission center ' + jump)}</div></div><div class="wrap between"><span>© 2026 Meridian Scientific Press</span><span>Prototype · Sample content</span></div></footer>`;
// —— 期刊公开短路径：#/journal/<slug>/<栏目>。旧短路径与数字编号自动跳转到当前地址 ——
const jSlug = (j) => j.slug || String(j.id);
const jHref = (j, tab = '') => 'journal/' + jSlug(j) + (tab ? '/' + tab : '');
function resolveJournal(key) {
  const k = String(key ?? '').toLowerCase();
  const now = journals.find((j) => j.slug === k);
  if (now) return { j: now };
  const moved = journals.find((j) => (j.oldSlugs || []).includes(k));
  if (moved) return { j: moved, moved: true, old: true };
  if (/^\d+$/.test(k) && journals[+k]) return { j: journals[+k], moved: journals[+k].slug !== k };
  return {};
}
function cover(j) {
  if (j.coverImg)
    return `<div class="book" aria-hidden="true"><div class="jacket cover-img" style="background-image:url('${esc(j.coverImg)}')"></div></div>`;
  return `<div class="book" aria-hidden="true"><div class="jacket c${j.id % 6}"><div class="jname">${j.id < 6 && j.name === j.original ? j.cover : esc(j.name)}</div><div class="imprint"><b>MSP</b><span>Vol. ${j.volume} &nbsp; / &nbsp; 2026</span></div></div></div>`;
}
journals.forEach((j) => (j.original = j.name));
function searchBar(term = '', ph = 'Search by title, author, keyword or DOI', kind = 'articles') {
  return `<form class="search" data-form="search" data-kind="${kind}">${icon('Search', 22)}<input type="search" aria-label="Search ${kind}" name="q" value="${esc(term)}" placeholder="${mobile() ? (kind === 'journals' ? 'Journal or subject' : 'Title, author or DOI') : ph}"><button class="btn">Search</button></form>`;
}
function articleRow(a, full = false) {
  const j = journals[a.j];
  return `<article class="article-row"><div class="meta"><span class="type">${esc(a.type)}</span><i></i>${esc(a.date)}</div><h3>${link('article/' + a.id, esc(a.title), '')}</h3>${full ? `<p class="byline">${esc(a.authors)}</p>` : ''}${link(jHref(j), esc(j.name), 'journal-ref')}${full && a.volume ? `<span class="muted"> · Volume ${a.volume}, Issue ${a.issue}</span>` : ''}</article>`;
}
function sectionHead(title, to, caption) {
  return `<div class="between section-h"><h2>${title}</h2>${link(to, caption + ' ' + arrow)}</div>`;
}
function featured() {
  const list = live()
    .filter((j) => j.featured)
    .slice(0, 3);
  return `<section class="featured">${sectionHead('Featured journals', 'journals', 'View all journals')}<div class="covers">${list.map((j) => link(jHref(j), `${cover(j)}<div class="book-label"><h3>${esc(j.name)}</h3>${icon('ArrowUpRight', 18)}</div><span class="muted">${esc(j.subject)}</span>`, 'cover-link')).join('') || '<p>Browse our journal directory.</p>'}</div></section>`;
}
function latest(limit = 3) {
  return `<section class="latest">${sectionHead('Latest articles', 'articles', 'View all articles')}${
    visible()
      .slice(0, limit)
      .map((a) => articleRow(a))
      .join('') || '<p>No articles have been published yet.</p>'
  }</section>`;
}
// 管理端「推荐论文」：首页单独一栏，只显示仍然公开的文章。
function recommended() {
  const list = brand.picks.map((id) => visible().find((a) => a.id === id && !a.retracted)).filter(Boolean);
  if (!list.length) return '';
  return `<section class="wrap picks">${sectionHead('Recommended articles', 'articles', 'View all articles')}<div class="pick-grid">${list.map((a) => articleRow(a, true)).join('')}</div></section>`;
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
  const hero = `<div class="hero ${brand.banner ? 'custom' : ''}" ${brand.banner ? `style="--banner:url('${esc(brand.banner)}')"` : ''}><div class="wrap"><h1>Explore journals<br>and <em>articles</em></h1>${searchBar()}</div></div>`;
  const cta = `<section class="home-end"><div class="wrap between"><div><h2>Publish with Meridian</h2><p>Find the right journal for your work and prepare your manuscript.</p></div>${link('desk/author/guidelines', 'Author guidelines ' + arrow, 'btn outline')}</div></section>`;
  if (variant === 'B')
    return `<div class="b-home wrap"><div class="between"><h1>Journal gallery</h1>${searchBar()}</div>${subjects()}${featured()}${latest(4)}</div>${cta}`;
  if (variant === 'C')
    return `<section class="c-home"><div class="wrap"><h1>Search journals and articles</h1>${searchBar()}</div></section>${subjects()}<div class="wrap c-layout">${latest(5)}<section>${sectionHead('Featured journals', 'journals', 'View all')}${live()
      .filter((j) => j.featured)
      .map((j) => link(jHref(j), cover(j) + `<h3>${esc(j.name)}</h3>`, 'mini-journal'))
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
            : k === 'picks'
              ? recommended()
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
        [...new Set(visible().map((a) => a.date.slice(-4)))].sort().reverse().map((y) => [y, y]),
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
          ? `<div class="j-result">${link(jHref(a), cover(a), '')}<div><div class="meta">${esc(a.subject)}<i></i>Open access</div><h2>${link(jHref(a), esc(a.name), '')}</h2><p>${esc(a.desc)}</p><div class="actions">${link(jHref(a), 'View journal ' + arrow)}${a.open ? btn('start:' + a.id, 'Submit manuscript ' + jump, 'link') : '<span class="badge amber">Submissions paused</span>'}</div></div></div>`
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
// 单刊页栏目：键值固定，名称、显示与顺序由管理端按刊维护（Overview 始终显示）。
const jTabNames = {
  overview: 'Overview',
  articles: 'Articles',
  volumes: 'Volumes & issues',
  board: 'Editorial board',
  guidelines: 'Author guidelines',
  policies: 'Publishing policies',
};
const jTabKeys = Object.keys(jTabNames);
const defaultTabs = () => jTabKeys.map((key) => ({ key, on: true }));
journals.forEach((j) => (j.tabs = defaultTabs()));
const tabsOf = (j) => (j.tabs || defaultTabs()).filter((t) => t.on || t.key === 'overview');
const submission = (j) =>
  j.open
    ? btn('start:' + j.id, 'Submit manuscript ' + jump)
    : '<span class="badge amber">Submissions paused</span>';
// 按年份 → 卷 → 期浏览；只统计已公开文章，空卷期与待发布卷期不会出现。
function archiveHtml(list, base) {
  const issues = new Map();
  for (const a of list.filter((a) => a.volume && a.issue)) {
    const key = a.volume + '.' + a.issue;
    if (!issues.has(key))
      issues.set(key, { vol: +a.volume, issue: +a.issue, year: a.date.slice(-4), list: [] });
    const x = issues.get(key);
    x.list.push(a);
    if (a.date.slice(-4) < x.year) x.year = a.date.slice(-4);
  }
  const all = [...issues.values()];
  const online = list.filter((a) => !a.volume).length;
  if (!all.length)
    return `<h2>Volumes &amp; issues</h2><p>No archived issues yet.</p>${online ? `<p class="muted">${online} article${online === 1 ? ' is' : 's are'} published online first and will be assigned to an issue later.</p>` : ''}`;
  const years = [...new Set(all.map((x) => x.year))].sort().reverse();
  const year = years.includes(query.get('year')) ? query.get('year') : years[0];
  const vols = [...new Set(all.filter((x) => x.year === year).map((x) => x.vol))].sort((a, b) => b - a);
  const vol = vols.includes(+query.get('vol')) ? +query.get('vol') : '';
  const shown = all
    .filter((x) => x.year === year && (!vol || x.vol === vol))
    .sort((a, b) => b.vol - a.vol || b.issue - a.issue);
  const pill = (label, params, on) => link(base + '?' + new URLSearchParams(params), label, 'chip-link ' + (on ? 'on' : ''));
  return `<h2>Volumes &amp; issues</h2><div class="archive-filter"><div class="row"><b>Year</b>${years.map((y) => pill(y, { year: y }, y === year)).join('')}</div><div class="row"><b>Volume</b>${pill('All volumes', { year }, !vol)}${vols.map((v) => pill('Volume ' + v, { year, vol: v }, v === vol)).join('')}</div></div>${shown
    .map(
      (x, k) =>
        `<details ${k < 2 ? 'open' : ''}><summary>Volume ${x.vol}, Issue ${x.issue} <span class="muted small">· ${x.year} · ${x.list.length} article${x.list.length === 1 ? '' : 's'}</span></summary>${x.list.map((a) => articleRow(a)).join('')}</details>`,
    )
    .join('')}${online ? `<p class="muted small">${online} article${online === 1 ? ' is' : 's are'} published online first and not yet assigned to an issue.</p>` : ''}`;
}
// 单刊主页。preview 为管理端「预览后发布」所用：用草稿资料渲染，栏目链接停留在预览地址内。
function journalPage(j, preview = '') {
  if (!j || (!j.live && !preview)) return unavailable();
  const tabs = tabsOf(j),
    raw = route[2] || 'overview',
    asKey = /^\d+$/.test(raw) ? jTabKeys[+raw] : raw,
    tab = tabs.some((t) => t.key === asKey) ? asKey : 'overview',
    base = preview || jHref(j),
    list = visible().filter((a) => a.j === j.id),
    name = (t) => (j.tabNames?.[t.key] || jTabNames[t.key]);
  const picks = (j.picks || []).map((id) => list.find((a) => a.id === id && !a.retracted)).filter(Boolean);
  const content =
    tab === 'overview' || tab === 'articles'
      ? `${tab === 'overview' && picks.length ? `<h2>Recommended articles</h2>${picks.map((a) => articleRow(a, true)).join('')}<hr class="rule">` : ''}<h2>${tab === 'articles' ? 'All articles' : 'Latest articles'}</h2>${
          list
            .slice(0, tab === 'articles' ? Infinity : 3)
            .map((a) => articleRow(a, true))
            .join('') || '<p>Our first issue is in preparation.</p>'
        }`
      : tab === 'volumes'
        ? archiveHtml(list, base + '/volumes')
        : tab === 'board'
          ? boardHtml(j)
          : tab === 'guidelines'
            ? journalGuide(j)
            : journalPolicy('ethics');
  const banner = j.bannerImg ? `<div class="journal-banner" style="background-image:url('${esc(j.bannerImg)}')"></div>` : '';
  const aside = `<aside><h3>Aims &amp; scope</h3><p>${esc(j.aims || j.desc)}</p>${tabs.some((t) => t.key === 'volumes') ? '<hr class="rule">' + link(base + '/volumes', esc(name({ key: 'volumes' })) + ' ' + arrow) : ''}${tabs.some((t) => t.key === 'board') ? '<hr class="rule">' + link(base + '/board', esc(name({ key: 'board' })) + ' ' + arrow) : ''}<hr class="rule"><h3>For authors</h3>${link('desk/author/guidelines/' + j.id, 'Author Guidelines · Submission Center')}${policyPages.map((p) => link('authors/' + p.slug, esc(p.title))).join('')}${j.email ? `<hr class="rule"><p class="muted">Editorial office<br><a class="link" href="mailto:${esc(j.email)}">${esc(j.email)}</a></p>` : ''}</aside>`;
  return `<main class="wrap inside">${preview ? '' : crumb([['Journals', 'journals'], [j.name]])}${banner}<section class="journal-intro">${cover(j)}<div><div class="meta">${esc(j.subject)}<i></i>Open access${j.issn ? '<i></i>ISSN ' + esc(j.issn) : ''}</div><h1>${esc(j.name)}</h1><p>${esc(j.desc)}</p><div class="actions">${preview ? '' : submission(j)}${link(base + '/guidelines', 'Author guidelines ' + arrow)}</div>${j.open ? '' : '<p class="callout amber paused">New submissions are paused. Published articles and the author guidelines remain available.</p>'}</div></section><nav class="tabs">${tabs.map((t) => link(base + '/' + t.key, esc(name(t)), t.key === tab ? 'on' : '')).join('')}</nav><div class="reading"><section class="prose">${content}</section>${aside}</div></main>`;
}
// 出版端结构化作者：上标对应机构编号，† 共同第一作者，* 通讯作者；邮箱从不公开。
function authorBlock(a) {
  if (!a.people?.length)
    return `<p class="names">${esc(a.authors)}</p><p class="muted">${esc(a.aff)}</p>`;
  const marks = (p) =>
    [...(p.affs || [])]
      .sort((x, y) => x - y)
      .map((n) => n + 1)
      .join(',') +
    (p.equal ? '†' : '') +
    (p.corr ? '*' : '');
  const equal = a.people.some((p) => p.equal),
    corr = a.people.some((p) => p.corr);
  return `<p class="names">${a.people.map((p) => esc(p.name) + (marks(p) ? `<sup>${marks(p)}</sup>` : '')).join(', ')}</p><ol class="aff-list">${(a.affils || []).map((f, i) => `<li><sup>${i + 1}</sup>${esc(f.name)}${f.country ? ', ' + esc(f.country) : ''}</li>`).join('')}</ol>${equal || corr || a.authorNotes ? `<div class="author-notes muted small">${equal ? '<p>† These authors contributed equally to this work.</p>' : ''}${corr ? '<p>* Corresponding author.</p>' : ''}${a.authorNotes ? `<p>${esc(a.authorNotes)}</p>` : ''}</div>` : ''}`;
}
function articlePage(a, preview = false) {
  if (!a) return unavailable();
  const j = journals[a.j],
    ref = preview ? 'preview' : a.id;
  return `<main class="wrap inside">${preview ? '<div class="crumb">Website preview · Not public</div>' : crumb([['Journals', 'journals'], [j.name, jHref(j)], ['Article']])}<div class="reading article-page"><article><div class="meta"><span class="type">${esc(a.type)}</span><i></i>Open access<i></i>${esc(a.date)}</div>${a.retracted ? `<div class="callout red-callout"><b>Retracted ${esc(a.retracted.date)}.</b> ${esc(a.retracted.reason)}</div>` : ''}${a.versions?.length ? `<div class="callout"><b>Version ${a.versions.length + 1} · Corrected ${esc(a.versions.at(-1).date)}.</b> ${esc(a.versions.at(-1).note)}</div>` : ''}<h1>${esc(a.title)}</h1>${authorBlock(a)}<div class="meta">${esc(j.name)}${a.volume ? `<i></i>Volume ${esc(a.volume)}, Issue ${esc(a.issue)}` : '<i></i>Online first'}</div>
 ${a.doi ? `<div class="row"><a class="link" href="https://doi.org/${encodeURI(a.doi)}" target="_blank" rel="noopener">DOI: ${esc(a.doi)} ${jump}</a>${btn('doi:' + ref, icon('Copy', 16), 'iconbtn', 'aria-label="Copy DOI"')}</div>` : ''}
 <hr class="rule"><h2>Abstract</h2><p class="abstract">${esc(a.abstract)}</p>${publicDetails(a, ref)}<h3>Keywords</h3><div class="chips">${a.keys
   .split(/[,;]/)
   .map((k) => `<span class="badge">${esc(k.trim())}</span>`)
   .join(
     '',
   )}</div><hr class="rule"><p class="muted">© ${esc(a.copyright || 'The authors')} ${a.date.slice(-4)} · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">Creative Commons Attribution 4.0</a></p><p class="muted small">The full text, equations and figures are available in the PDF.</p></article><aside class="stack">${btn('pdf:' + ref, icon('Download') + ' Download PDF', 'btn block')}${btn('read:' + ref, icon('BookOpen') + ' View PDF online', 'btn outline block')}${btn('cite:' + ref, icon('Quote', 17) + ' Cite this article', 'textbtn')}${preview ? '' : btn('fileIssue:' + ref, icon('CircleAlert', 17) + ' Report a problem with this file', 'textbtn')}<hr class="rule">${preview ? cover(j) : link(jHref(j), cover(j), '')}<h3>${esc(j.name)}</h3>${preview ? '' : submission(j)}</aside></div></main>`;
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
    case 'journal': {
      const found = resolveJournal(id);
      // 旧短路径或数字编号：替换为当前地址（不新增浏览记录），页面照常显示。
      if (found.moved && found.j.live) {
        route[1] = jSlug(found.j);
        history.replaceState(null, '', '#/' + route.join('/') + (query.toString() ? '?' + query : ''));
        if (found.old) afterRender = () => toast('This journal has a new address. You have been redirected.');
      }
      body = journalPage(found.j);
      break;
    }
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
  ['picks', 'Recommended articles', '推荐论文'],
  ['cta', 'Publish with us', '投稿引导'],
].map(([key, name, zh]) => ({ key, name, zh, on: true }));
// 全站品牌与导航：Logo、首页横幅、菜单名称、首页推荐论文（管理端「网站内容」维护）。
const brand = {
  logo: '',
  banner: '',
  picks: [2, 7],
  menu: {
    journals: 'Journals',
    articles: 'Articles',
    authors: 'For authors',
    oa: 'Open Access',
    services: 'Services',
    collaborations: 'Collaborations',
    about: 'About',
  },
};
// 编委：按职务分组；照片、简介、排序与邀审邮箱在管理端按刊维护。邀审邮箱只供编辑部内部使用，不公开。
const defaultMembers = () => [
  {
    role: 'Editor-in-chief',
    name: 'Professor Elena Ward',
    org: 'Westbridge University',
    country: 'United Kingdom',
    email: 'e.ward@example.org',
    bio: 'Works on interfaces and transport in functional materials. Editor-in-chief since 2022.',
  },
  {
    role: 'Associate editor',
    name: 'Dr. Rina Patel',
    org: 'Northfield Institute',
    country: 'Singapore',
    email: 'rina.patel@northfield.example.org',
    bio: 'Research on computational models of complex systems and reproducible workflows.',
  },
  {
    role: 'Associate editor',
    name: 'Professor Jasper Lee',
    org: 'Lakeside University',
    country: 'Canada',
    email: '',
    bio: 'Experimental work on imaging and measurement methods across scales.',
  },
];
journals.forEach((j) => (j.members = defaultMembers()));
// 样例：JMS 编委 Marco Rossi 本人是 JMS-2026-017 的作者，从编委页邀审时该稿会被排除。
journals[1].members.push({
  role: 'Associate editor',
  name: 'Dr. Marco Rossi',
  org: 'Politecnico of Lakeside',
  country: 'Italy',
  email: 'marco.rossi@example.org',
  bio: 'Additive manufacturing and the fatigue behaviour of architected materials.',
});
const memberInitials = (n) => initials(n.replace(/^(Dr\.|Professor|Prof\.)\s+/, ''));
function boardHtml(j) {
  const rows = j.members || [];
  const roles = [...new Set(rows.map((r) => r.role))];
  return `<h2>Editorial board</h2>${
    roles
      .map(
        (role) =>
          `<h3>${esc(role)}</h3><div class="board board-cards">${rows
            .filter((r) => r.role === role)
            .map(
              (r) =>
                `<div class="member">${r.photo ? `<img src="${esc(r.photo)}" alt="">` : `<span class="avatar">${esc(memberInitials(r.name))}</span>`}<div><b>${esc(r.name)}</b><span class="muted">${esc([r.org, r.country].filter(Boolean).join(' · '))}</span>${r.bio ? `<p class="small">${esc(r.bio)}</p>` : ''}</div></div>`,
            )
            .join('')}</div>`,
      )
      .join('') || '<p>The editorial board will be announced soon.</p>'
  }`;
}
