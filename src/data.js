'use strict';
// 所有身份、论文和期刊均为离线演示数据。公私数据源分开，只有确认出版才会追加公开记录。
const $ = (s, parent = document) => parent.querySelector(s);
const $$ = (s, parent = document) => [...parent.querySelectorAll(s)];
const app = $('#app'),
  dialog = $('#dialog');
const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const icon = (name, n = 18) =>
  `<svg class="ic" aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name] || ''}</svg>`;
const link = (url, txt, cls = 'link') => `<a class="${cls}" href="#/${url}">${txt}</a>`;
const btn = (action, txt, cls = 'btn', attrs = '') =>
  `<button type="button" class="${cls}" data-act="${action}" ${attrs}>${txt}</button>`;
const opt = (v, t, current) =>
  `<option value="${esc(v)}" ${String(v) === String(current) ? 'selected' : ''}>${esc(t)}</option>`;
const logo = `<span class="seal" role="img" aria-label="MSP"></span>`;
const mark = `${logo}<span>Meridian Scientific Press</span>`;
const arrow = icon('ArrowRight', 17),
  jump = icon('ArrowUpRight', 17),
  down = icon('ChevronDown', 15);
const empty = (title, detail = '', act = '') =>
  `<div class="empty">${icon('Search', 26)}<h3>${title}</h3><p>${detail}</p>${act}</div>`;
const journals = [
  [
    'Cellular Frontiers',
    'Life Sciences',
    'Dna',
    'CF',
    'Cellular<br>Frontiers',
    'From molecular signaling to the organization of living tissues, with a focus on cell biology and translational research.',
  ],
  [
    'Journal of Materials Systems',
    'Materials Science',
    'Layers',
    'JMS',
    'Journal of<br>Materials<br>Systems',
    'Research on the structure, design and performance of functional materials across scales.',
  ],
  [
    'Neural Dynamics',
    'Neuroscience',
    'Brain',
    'ND',
    'Neural<br>Dynamics',
    'Experimental and computational approaches to the organization of the nervous system, from synapses to cognition.',
  ],
  [
    'Earth & Environment',
    'Earth Sciences',
    'Earth',
    'EE',
    'Earth &amp;<br>Environment',
    'Earth observation, climate processes and the changing relationships between ecosystems and their environments.',
  ],
  [
    'Data Science Letters',
    'Data Science',
    'Network',
    'DSL',
    'Data Science<br>Letters',
    'Algorithms, statistical methods and reproducible tools for extracting knowledge from complex data.',
  ],
  [
    'Clinical Medicine Review',
    'Medicine',
    'Stethoscope',
    'CMR',
    'Clinical<br>Medicine<br>Review',
    'Clinical research, evidence synthesis and new approaches to diagnosis and patient care.',
  ],
].map(([name, subject, ico, code, cover, desc], id) => ({
  id,
  name,
  subject,
  ico,
  code,
  cover,
  desc,
  open: id !== 5,
  live: true,
  featured: id < 3,
  volume: [6, 8, 4, 7, 5, 3][id],
  // 公开短路径：修改后旧地址保留在 oldSlugs 中并自动跳转。
  slug: code.toLowerCase(),
  oldSlugs: [],
  // 编辑部联系邮箱：作者「联系编辑部」邮件的收件地址（样例）。
  email: code.toLowerCase() + '.office@example.org',
}));
const articles = [
  [
    0,
    'Mapping cellular responses to microenvironmental stress',
    'Mina Chen, Alex Rivera',
    '10 Dec 2026',
    'Research article',
    'cell signaling, stress, microscopy',
    'Cells adjust their behavior as the conditions around them change. We combine time-lapse microscopy and single-cell profiling to map how local variation in the tissue environment shapes the timing and persistence of stress responses.',
  ],
  [
    1,
    'Thermal transport in layered ceramic composites',
    'Luca Moretti, Priya Menon',
    '8 Dec 2026',
    'Research article',
    'thermal transport, ceramics, composites',
    'Layer interfaces can redirect heat without changing the bulk composition of a ceramic. We compare samples with different stacking sequences and relate their thermal response to the spacing and orientation of individual layers.',
  ],
  [
    2,
    'Neural signatures of working memory across cortical networks',
    'Elena Park, Daniel Wu',
    '5 Dec 2026',
    'Review article',
    'memory, brain, cognition',
    'This review compares how recordings from distributed cortical networks capture the formation, maintenance and retrieval of working memories. We examine which features are shared across tasks and where the findings diverge.',
  ],
  [
    3,
    'Tracking seasonal river networks from satellite imagery',
    'Lena Fischer, Jon Bell',
    '2 Dec 2026',
    'Methods',
    'water, imagery, climate',
    'A seasonal record of braided rivers can distinguish stable channels from temporary routes. We describe a workflow for aligning satellite observations and comparing patterns of connectivity through the year.',
  ],
  [
    4,
    'A scalable framework for multimodal data integration',
    'Aarav Shah, Mia Li',
    '27 Nov 2026',
    'Methods',
    'data, integration, models',
    'We compare strategies for merging observations collected at different resolutions. The workflow keeps each measurement linked to its original source while allowing joint analysis.',
  ],
  [
    5,
    'Early markers of metabolic change in longitudinal cohorts',
    'Anna Martin, Wei Zhao',
    '19 Nov 2026',
    'Review article',
    'metabolism, cohorts, medicine',
    'We review longitudinal studies of metabolic health, focusing on how the timing of sampling and differences between populations influence comparisons across cohorts.',
  ],
  [
    0,
    'How membranes coordinate signaling during tissue repair',
    'Kai Liu, Alice Morgan',
    '12 Sep 2026',
    'Review article',
    'membranes, tissue, repair',
    'We examine how membrane organization changes as cells migrate into damaged tissue and how these changes affect signaling between neighboring cells.',
  ],
  [
    1,
    'Interfacial stability in composite solid electrolytes',
    'Marco Rossi, Elise Tan',
    '7 Sep 2026',
    'Research article',
    'composites, energy, interfaces',
    'The stability of a composite electrolyte depends on the behavior of interfaces between dissimilar phases. We use cross-sectional imaging to examine changes in those interfaces over repeated cycles.',
  ],
  [
    2,
    'Measuring synaptic plasticity in developing circuits',
    'Lea Kim, Ethan Grant',
    '3 Jun 2026',
    'Methods',
    'synapse, plasticity, neural circuits',
    'We present an imaging workflow that follows individual connections as a circuit develops and separates long-term changes in connectivity from short-term fluctuations.',
  ],
  [
    3,
    'Carbon storage in recovering coastal wetlands',
    'Diana Reid, Paul Kim',
    '21 Dec 2025',
    'Research article',
    'carbon, wetlands, coastal ecology',
    'This study compares the seasonal distribution of organic carbon in recovering coastal wetlands with neighboring undisturbed sites.',
  ],
  [
    4,
    'Interpretable models for sparse scientific datasets',
    'Maya Lee, David Lin',
    '8 Nov 2025',
    'Research article',
    'models, machine learning, statistics',
    'We introduce a comparison of interpretable models trained with sparse observations and assess how uncertainty changes when measurements are missing.',
  ],
  [
    5,
    'Clinical patterns of sleep and circadian health',
    'Eva Woods, Hasan Ali',
    '14 Oct 2025',
    'Research article',
    'sleep, medicine, circadian rhythm',
    'We investigate how sleep schedules vary across working patterns and discuss implications for the design of future clinical studies.',
  ],
].map(([j, title, authors, date, type, keys, abstract], id) => ({
  id,
  j,
  title,
  authors,
  date,
  type,
  keys,
  abstract,
  volume: journals[j].volume - (id > 8 ? 1 : 0),
  issue: id < 6 ? 4 : id < 8 ? 3 : 2,
  aff: 'Center for Interdisciplinary Research, Westbridge University',
}));
const visible = () => articles.filter((a) => journals[a.j].live);
const live = () => journals.filter((j) => j.live);
const jOpts = (curr, openOnly = false) =>
  live()
    .filter((j) => !openOnly || j.open)
    .map((j) => opt(j.id, j.name, curr))
    .join('');
const initials = (s) =>
  s
    .replace(/^(Dr\.|Prof\.) /, '')
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('');
let route = [],
  query = new URLSearchParams(),
  timer;
function toast(t) {
  clearTimeout(timer);
  const el = $('#notice');
  el.textContent = localized(route[0]) ? translateLabel(t) : t;
  el.classList.add('show');
  timer = setTimeout(() => el.classList.remove('show'), 3300);
}
function modal(title, body, wide = false) {
  dialog.className = wide ? 'wide' : '';
  dialog.innerHTML = `<div class="modal-head"><h2 id="dialog-title">${title}</h2>${btn('close', icon('X', 21), 'iconbtn', 'aria-label="Close"')}</div><div class="modal-body">${body}</div>`;
  fileFields(dialog);
  dialog.setAttribute('aria-labelledby', 'dialog-title');
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop=0;localize(dialog);
}
function confirmBox(title, detail, action, label) {
  modal(
    title,
    `<p>${detail}</p><div class="actions end">${btn('close', lang('取消', 'Cancel'), 'btn outline')}${btn(action, label)}</div>`,
  );
}
function go(path) {
  dialog.close();
  if (location.hash === '#/' + path) render();
  else location.hash = '/' + path;
}
function saveFile(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}
function input(label, name, v = '', placeholder = '', attrs = '') {
  return `<label class="field">${label}<input name="${name}" value="${esc(v)}" placeholder="${esc(placeholder)}" ${attrs}></label>`;
}
function area(label, name, v = '', placeholder = '', attrs = '') {
  return `<label class="field">${label}<textarea name="${name}" placeholder="${esc(placeholder)}" ${attrs}>${esc(v)}</textarea></label>`;
}
const variant = new URLSearchParams(location.search).get('variant')?.toUpperCase() || 'A';
const compare = new URLSearchParams(location.search).has('variant');
const mobile = () => matchMedia('(max-width:760px)').matches;
const measure = () =>
  new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function fileFields(container) {
  for (const el of $$('input[type=file]', container)) {
    if (el.closest('.file-pick') || el.hidden) continue;
    const wrapper = document.createElement('span');
    wrapper.className = 'file-pick';
    el.before(wrapper);
    wrapper.append(el);
    const label = document.createElement('span');
    label.textContent = lang('选择文件', 'Choose file');
    wrapper.append(label);
  }
}
