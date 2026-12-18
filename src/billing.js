// 出版与收款分别跟踪。这里的账单、付款、备份与登记均为内存演示。
let invoiceSequence = 0;
const money = (x) =>
  'USD ' + Number(x).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const newBill = (amount) => ({
  id: 'INV-iDM-' + new Date().getFullYear() + '-' + String(++invoiceSequence).padStart(4, '0'),
  amount,
  due: fmt(addDays(new Date(), 30)),
  issued: today(),
  status: 'Unpaid',
});
function ensureBilling(p) {
  if (!p || p.bill) return;
  p.bill = newBill(+cfg(p.j).apc || 1200);
  p.previous = [];
  p.proof = 'Awaiting proof';
  p.proofV = 0;
  p.approval = false;
}
for (const p of production) {
  if (p.published) {
    const a = articles.find(item => item.id === p.publicId);
    if (a) Object.assign(p, {date: a.date, authors: a.authors, aff: a.aff, doi: a.doi});
  }
  const m = {
    ...p,
    v: 1,
    status: p.published ? 'Published' : 'Accepted',
    date: p.date,
    due: '—',
    reviewers: [],
    handler: p.published ? accounts.at(-1).name : accounts[1].name,
    history: [{ time: p.date, text: p.published ? 'Published online' : 'Accepted for publication' }],
    letters: [],
  };
  submissions.push(m);
  ensureBilling(p);
  if (!p.published) {
    p.proof = 'Awaiting author';
    p.proofV = 1;
    p.proofDue = fmt(addDays(new Date(), 5));
    mine.push({ ...m, authorHistory: [...m.history] });
  } else {
    p.bill.status = 'Paid';
    p.proof = 'Approved';
    p.doiStatus = 'Not assigned';
  }
}
const linkedProduction = (s) => production.find((p) => p.id === s.id);
const cleared = (p) => ['Paid', 'Waived'].includes(p.bill?.status);
const billingLink = (s) => {
  const p = linkedProduction(s);
  return !mobile() && p && !p.held && !p.closed
    ? btn(
        'account:' + production.indexOf(p),
        cleared(p) ? 'Invoice & proof' : 'Pay / view invoice',
        'btn outline sm',
      )
    : '';
};
let billIndex = 0;
function billingPage(staff) {
  const list = production.filter((p) => staff || mine.some((m) => m.id === p.id));
  if (!list.includes(production[billIndex])) billIndex = production.indexOf(list[0]);
  const p = production[billIndex];
  if (!p) return empty('No invoices yet');
  const b = p.bill,
    k = billIndex,
    active = !p.closed && !p.held;
  return (
    workTitle(
      staff ? 'Invoices & waivers' : 'Billing & proofs',
      status(p.closed ? 'Withdrawn' : p.held ? 'On hold' : b.status),
    ) +
    `<div class="tabs queue-tabs">${list.map((x) => btn('billTab:' + production.indexOf(x), x.id, x === p ? 'on' : '')).join('')}</div>
 <div class="billing-grid"><article class="panel stack"><div class="between"><span class="eyebrow">Article processing charge</span><span class="badge amber">Demo invoice</span></div><h2>${esc(p.title)}</h2>
 <div class="invoice-total"><span>${cleared(p) ? 'Balance' : 'Amount due'}</span><strong>${money(cleared(p) ? 0 : b.amount)}</strong></div>
 <dl class="facts">${[
   ['Invoice', b.id],
   ['Issued', b.issued],
   ['Payment due', b.due],
   ['Invoice amount', money(b.amount)],
   ['Status', b.status],
   ['Payment method', b.method],
   ['Waiver request', b.reason],
   ['Evidence file', b.evidence],
   ['Review by', b.reviewBy],
   ['Finance note', b.note],
 ]
   .filter((x) => x[1])
   .map(([l, v]) => `<dt>${l}</dt><dd>${esc(v)}</dd>`)
   .join('')}</dl>
 ${p.previous.map((x) => `<p class="muted">Voided · ${x.id} · ${money(x.amount)}</p>`).join('')}
 ${active ? `<div class="actions">${staff ? (b.status === 'Waiver pending' ? btn('resolve:' + k, 'Review waiver') : cleared(p) ? '' : btn('settle:' + k, 'Record payment (demo)')) : cleared(p) ? '' : btn('pay:' + k, 'Pay invoice (demo) ' + arrow) + (b.status === 'Unpaid' ? btn('waive:' + k, 'Request waiver', 'btn outline') : '')}${btn('invoice:' + k, icon('Download', 15) + ' Invoice PDF', 'btn outline')}</div>` : '<p class="callout amber">Billing suspended after a withdrawal request.</p>'}
 <p class="muted small">Sample charges only. No money is collected. A waiver request does not pause the payment period.</p></article>
 <aside class="panel stack"><div class="between"><h2>Author proof</h2>${status(p.proof)}</div><p>${esc(p.id)} · Proof V${p.proofV}</p>
 ${p.proofDue ? `<p class="muted">Author response due ${p.proofDue}</p>` : ''}
 ${p.correction ? `<div class="callout">Requested changes: ${esc(p.correction)}</div>` : ''}
 ${p.proofV ? btn('proofView:' + k, icon('Eye') + ' View proof PDF', 'btn outline') : ''}
 ${active && !p.published ? (staff ? proofUpload(p, k) : p.proof === 'Awaiting author' ? `<form class="stack" data-form="proofAnswer" data-k="${k}">${selectField('Response', 'answer', ['Approve proof', 'Request changes'])}${area('Corrections (required for changes)', 'note', '', 'Page, line and requested change')}<button class="btn">Submit response</button></form>` : '<p class="muted">The production team will contact you about the next step.</p>') : ''}
 <hr class="rule"><h3>Publication</h3><p class="muted">${p.closed ? 'Withdrawn' : p.held ? 'Publication paused' : p.published ? 'Published online' : cfg(p.j).payment === 'required' ? 'Payment or a full waiver is required before release.' : 'Payment and publication are tracked separately.'}</p>${staff ? btn('openProd:' + k, 'Open production ' + arrow, 'link') : ''}</aside></div>`
  );
}
function proofUpload(p, k) {
  return `<form class="stack" data-form="proofUpload" data-k="${k}">${upload('Upload a new proof · PDF', 'proof', '.pdf', false, true)}<button class="btn">Send proof (demo)</button></form>`;
}
function invalidatePreview(p) {
  p.previewed = false;
  p.approval = false;
  previewArticle = null;
  if (p.sync?.state === 'failed') {
    p.sync = null;
    $('.red-callout')?.remove();
  }
}
function holdProduction(s) {
  const p = linkedProduction(s);
  if (p) {
    p.held = true;
    invalidatePreview(p);
  }
}
function closeProduction(s) {
  const p = linkedProduction(s);
  if (p) {
    p.closed = true;
    p.bill.status = cleared(p) ? 'Reconciliation required' : 'Cancelled';
    invalidatePreview(p);
  }
}
function productionBanner(p) {
  const b = p.bill;
  return `<div class="flowstrip"><div><small>Invoice</small><b>${esc(b.status)}</b></div><div><small>Author proof</small><b>${p.proof}</b></div><div><small>Release policy</small><b>${cfg(p.j).payment === 'required' ? 'Settlement required' : 'Independent'}</b></div>${btn('finance:' + production.indexOf(p), 'Manage invoice & proof ' + arrow, 'link desktop')}</div>`;
}
const fields = [
  'type',
  'pages',
  'endPage',
  'sort',
  'pii',
  'copyright',
  'received',
  'revised',
  'accepted',
  'special',
  'authorsNote',
  'countries',
  'authorMap',
  'fund',
  'coi',
  'fullText',
  'refs',
  'disclosure',
  'corrigendum',
  'subscribe',
  'onlineDate',
];
const attrNames = {
  authorsNote: 'Author notes',
  authorMap: 'Author affiliations',
  countries: 'Countries',
  fund: 'Funding',
  coi: 'Conflicts of interest',
  disclosure: 'Editorial disclosure',
  corrigendum: 'Corrigendum',
  refs: 'References',
  fullText: 'Full text',
};
function productionFields(p) {
  const field = (t, k) => input(t, k, p[k]);
  return (
    section(
      'Publication details',
      `<div class="two">${selectField('Manuscript type', 'type', articleTypes(p.j), p.type)}${field('Special issue', 'special')}${field('First page / article number', 'pages')}${field('Last page', 'endPage')}${field('Article identifier (PII)', 'pii')}${field('Sort order', 'sort')}${input('Copyright holder', 'copyright', p.copyright || 'The authors')}${selectField('Subscription', 'subscribe', ['No', 'Yes'], p.subscribe)}${field('Submitted', 'received')}${field('Revised', 'revised')}${field('Accepted', 'accepted')}${input('Published on release', 'onlineDate', today(), '', 'readonly')}</div>`,
    ) +
    section(
      'Authors, funding & disclosures',
      field('Author–institution mapping (e.g. Smith¹, Lin²)', 'authorMap') +
        field('Countries', 'countries') +
        field('Author notes / contributions', 'authorsNote') +
        field('Funding and grant identifiers', 'fund') +
        field('Conflicts of interest', 'coi') +
        field('Editorial disclosure', 'disclosure') +
        field('Corrigendum', 'corrigendum'),
    ) +
    section(
      'Article content & assets',
      area('Full text (optional, manually entered)', 'fullText', p.fullText) +
        area('References (one per line)', 'refs', p.refs) +
        checkField('Display references on the article page', 'showRefs', false, p.showRefs) +
        checkField('Editor’s choice', 'choiceArticle', false, p.choiceArticle) +
        upload('Public supplemental file', 'supp', '.pdf,.zip,.xlsx') +
        upload('Graphical abstract', 'graph', '.png,.jpg,.jpeg,.webp') +
        `<p class="muted">${esc([p.supp?.name, p.graph?.name].filter(Boolean).join(' · '))}</p>`,
    )
  );
}
function saveMetadata(p, fd) {
  for (const key of fields) if (fd.has(key)) p[key] = fd.get(key).trim();
  for (const key of ['showRefs', 'choiceArticle']) p[key] = fd.has(key);
  for (const key of ['supp', 'graph']) if (fd.get(key)?.size) p[key] = fd.get(key);
}
function publicFields(p) {
  const meta = {};
  for (const k of [...fields, 'supp', 'graph', 'choiceArticle', 'showRefs'])
    if (p[k] && (k !== 'refs' || p.showRefs)) meta[k] = p[k];
  return { meta };
}
function publicDetails(a, ref) {
  const m = a.meta;
  if (!m) return '';
  return `<div class="article-meta">${m.choiceArticle ? status('Editor’s choice') : ''}<p class="muted">${esc([m.special, m.pages ? [m.pages, m.endPage].filter(Boolean).join('–') : '', m.pii].filter(Boolean).join(' · '))}</p><p class="muted">${esc(
    ['received', 'revised', 'accepted']
      .filter((k) => m[k])
      .map((k) => k[0].toUpperCase() + k.slice(1) + ' ' + m[k])
      .join(' · '),
  )}</p>
 ${Object.entries(attrNames)
   .filter(([k]) => m[k])
   .map(([k, l]) => section(l, '<p class="preserve">' + esc(m[k]) + '</p>'))
   .join('')}
 ${['graph', 'supp']
   .filter((k) => m[k])
   .map((k) =>
     btn(
       'publicFile:' + ref + ':' + k,
       icon('Download', 15) + (k === 'graph' ? ' Graphical abstract' : ' Supplementary file'),
       'btn sm outline',
     ),
   )
   .join(' ')}</div>`;
}
function qualityChecks(p) {
  return `${p.proof !== 'Approved' ? '<div class="callout amber desktop">Awaiting proof approval. The author can respond under Billing &amp; proofs.</div>' : ''}<div class="muted">${cfg(p.j).doiGate === 'required' ? 'DOI required' : 'DOI optional'} · ${p.proof === 'Approved' ? 'Author proof approved' : 'Proof pending'}</div>${checkField('Final files approved by the editor-in-chief (demo)', 'approval', true, p.approval)}`;
}
function canPreview(p) {
  if (p.held || p.closed || p.published || !journals[p.j].live || mobile()) {
    toast('Publication is unavailable.');
    return false;
  }
  if (p.proof !== 'Approved') {
    toast('Request author approval in Invoices & waivers first.');
    return false;
  }
  if (!p.approval) {
    toast('Confirm editorial approval for the current version.');
    return false;
  }
  if (cfg(p.j).payment === 'required' && !cleared(p)) {
    toast('Payment or an approved waiver is required.');
    return false;
  }
  if (cfg(p.j).doiGate === 'required' && !p.doi) {
    toast('A DOI is required by this journal.');
    return false;
  }
  return true;
}
function doiButton(p, k) {
  return !p.published
    ? ''
    : btn(
        'doiRecord:' + k,
        p.doiStatus === 'Registered' ? 'DOI recorded' : 'DOI registration',
        'btn sm outline desktop',
      );
}
function paymentAction(op, id, i, el) {
  const p = production[i],
    b = p?.bill;
  switch (op) {
    case 'account':
    case 'finance':
      billIndex = i;
      go(op === 'account' ? 'desk/author/billing' : 'desk/production/finance');
      break;
    case 'billTab':
      billIndex = i;
      render(false);
      break;
    case 'openProd':
      prodIndex = i;
      go(p.published ? 'desk/production/history' : 'desk/production');
      break;
    case 'publicFile':
      showFile(getArticle(id)?.meta?.[el.dataset.act.split(':')[2]]);
      break;
    case 'invoice':
      saveFile(
        samplePdf({
          j: p.j,
          title: 'Demo invoice ' + b.id,
          authors: p.authors,
          aff: p.id,
          abstract:
            money(b.amount) + ' | ' + b.status + ' | Due ' + b.due + '. Simulation only. No funds collected.',
        }),
        b.id + '.pdf',
      );
      break;
    case 'proofView':
      showFile(p.proofFile || samplePdf(p), true);
      break;
    case 'pay':
    case 'settle':
      modal(
        'Record a demo payment',
        `<form class="stack" data-form="pay" data-k="${i}"><p>${b.id} · ${money(b.amount)}</p>${selectField('Method (simulation only)', 'method', ['Bank transfer', 'Card', 'Mobile wallet'])}<p class="callout">No payment service is connected. No card details are needed.</p><button class="btn">Simulate successful payment</button></form>`,
      );
      break;
    case 'waive':
      modal(
        'Request a waiver',
        `<form class="stack" data-form="waive" data-k="${i}">${area('Reason', 'reason', '', '', 'required')}${upload('Supporting evidence', 'evidence', '.pdf,.docx', false, true)}<p>Review within 10 working days. Payment date remains unchanged.</p><button class="btn">Submit request</button></form>`,
      );
      break;
    case 'resolve':
      modal(
        'Review waiver',
        `<form class="stack" data-form="resolve" data-k="${i}"><p>${esc(b.reason)}</p>${selectField('Outcome', 'outcome', ['Full waiver', 'Partial waiver', 'Decline'])}${input('Remaining amount for a partial waiver (USD)', 'balance', '', '', 'type="number" min="0.01" step="0.01"')}${input('Finance note', 'note', '', '', 'required')}<button class="btn">Record outcome</button></form>`,
      );
      break;
    case 'doiRecord':
      modal(
        'Record DOI registration',
        `<form class="stack" data-form="doiRecord" data-k="${i}">${input('DOI', 'val', p.doi, '10.xxxx/…', 'required pattern="10[.][0-9]{4,9}/[^ ]+"')}<p class="muted">For published articles only. Record the external registration result here. No Crossref request will be sent.</p><button class="btn">Save registration result</button></form>`,
      );
      break;
    default:
      return false;
  }
  return true;
}
function paymentSubmit(f, d, fd) {
  const k = +f.dataset.k,
    p = production[k];
  if (!p) return false;
  const b = p.bill;
  if (p.closed || p.held) return true;
  const type = f.dataset.form;
  switch (type) {
    case 'pay':
      if (cleared(p)) return true;
      b.status = 'Paid';
      b.method = d.method;
      break;
    case 'waive':
      b.status = 'Waiver pending';
      b.reason = d.reason;
      b.evidence = d.evidence.name;
      b.reviewBy = fmt(workDays(10));
      break;
    case 'resolve':
      if (d.outcome === 'Partial waiver') {
        if (!(Number(d.balance) > 0 && +d.balance < b.amount)) {
          feedback('The new balance must be positive and below the original amount.');
          return true;
        }
        p.previous.push({ ...b, status: 'Void' });
        p.bill = newBill(+d.balance);
        p.bill.note = d.note;
      } else {
        b.status = d.outcome === 'Full waiver' ? 'Waived' : 'Unpaid';
        b.note = d.note;
      }
      break;
    case 'proofUpload':
      p.proofFile = d.proof;
      p.proof = 'Awaiting author';
      p.proofV++;
      p.proofDue = fmt(addDays(new Date(), 5));
      invalidatePreview(p);
      break;
    case 'proofAnswer':
      if (d.answer === 'Request changes' && !d.note.trim()) {
        toast('Describe the requested changes.');
        return true;
      }
      p.proof = d.answer === 'Approve proof' ? 'Approved' : 'Changes requested';
      p.correction = d.note;
      invalidatePreview(p);
      break;
    case 'doiRecord':
      if (
        !p.published ||
        articles.some((a) => a.id !== p.publicId && a.doi?.toLowerCase() === d.val.toLowerCase()) ||
        (p.doi && p.doi !== d.val)
      ) {
        feedback('A DOI may not be replaced or reused.');
        return true;
      }
      p.doi = pubArticle(k).doi = d.val;
      p.doiStatus = 'Registered';
      break;
    default:
      return false;
  }
  record('action', type + ' · ' + p.id, activeRole);
  render(false);
  toast('Record updated in this demo');
  return true;
}
