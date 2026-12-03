/* MYBOARD Studio — modèle : modèle d'entreprise, statuts, périmètre, calculs */
'use strict';

/* Palette par défaut : couleurs primaires déclinées en pastels (texte foncé posé dessus) */
App.COLORS = { gris: "#b3aba0", sable: "#e2c497", jaune: "#f2d36b", orange: "#f6b08a", rouge: "#ef9a9a", rose: "#f1a7c4", violet: "#bba4ef", bleu: "#94c4ef", turquoise: "#8ed5c6", vert: "#a3d69c", pistache: "#cfe39a" };
/* Couleurs vives de l'ancien thème : toujours proposées pour les couleurs de marque */
App.VIVID = { gris: "#8a87a0", sable: "#c08a3e", jaune: "#e0a100", orange: "#f2784b", rouge: "#e5484d", rose: "#d9549a", violet: "#7c5cf5", bleu: "#2f7fe0", turquoise: "#0fa5a0", vert: "#14a06f" };
/* Ancienne couleur par défaut → pastel (statuts, catégories, réseaux : jamais la couleur de marque) */
App.TO_PASTEL = Object.assign(Object.fromEntries(Object.keys(App.VIVID).map(k => [App.VIVID[k], App.COLORS[k]])), { "#6c4cf1": App.COLORS.violet, "#0fa58a": App.COLORS.turquoise });
/* Anciennes couleurs (avant le nouveau design) → nouvelles, pour les entreprises déjà créées */
App.OLD_COLORS = { "#8a847b": "#8a87a0", "#a88b5a": "#c08a3e", "#c39a1e": "#e0a100", "#cf7434": "#f2784b", "#bf4f3d": "#e5484d", "#c2557f": "#d9549a", "#7a58b3": "#7c5cf5", "#4570b2": "#2f7fe0", "#2f8f8a": "#0fa5a0", "#4c8752": "#14a06f",
  "#3d5a4c": "#6c4cf1", "#9a5b3f": "#f2784b", "#4a5f8a": "#2f7fe0", "#8a4f6d": "#d9549a", "#6b6a3a": "#e0a100", "#3f7a85": "#0fa58a", "#7a4a3a": "#e5484d", "#555": "#8a87a0" };
App.OLD_COMPANY_COLORS = ["#6c4cf1", "#f2784b", "#0fa58a", "#d9549a", "#2f7fe0", "#e0a100", "#e5484d", "#8a87a0"];
App.COMPANY_COLORS = ["#bba4ef", "#f6b08a", "#8ed5c6", "#f1a7c4", "#94c4ef", "#f2d36b", "#ef9a9a", "#b3aba0"];
App.PALETTE = () => [...new Set(App.COMPANY_COLORS.concat(Object.values(App.COLORS), Object.values(App.VIVID)))];
App.PRIORITIES = [
  { id: 'high', label: 'Haute', color: App.COLORS.rouge },
  { id: 'mid', label: 'Moyenne', color: App.COLORS.jaune },
  { id: 'low', label: 'Basse', color: App.COLORS.gris },
];
App.priority = id => App.PRIORITIES.find(p => p.id === id);

const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const L = (arr) => arr.map(([label, color, extra]) => Object.assign({ id: slug(label), label, color: App.COLORS[color] }, extra || {}));

/* Modèle appliqué à chaque nouvelle entreprise : même structure de base, personnalisable ensuite */
App.companyTemplate = () => ({
  statuses: {
    task: L([['À faire', 'gris'], ['En cours', 'bleu'], ['En attente', 'jaune'], ['Terminé', 'vert', { done: true }], ['Annulé', 'rouge', { done: true, cancelled: true }]]),
    post: L([['Pas commencé', 'gris'], ['À préparer', 'sable'], ['En tournage', 'orange'], ['À monter', 'jaune'], ['En montage', 'violet'], ['À valider', 'rose'], ['Terminée', 'turquoise'], ['Programmée', 'bleu', { done: true }], ['Publiée', 'vert', { done: true, published: true }]]),
    script: L([['Idée', 'gris'], ['Brouillon', 'jaune'], ['Écrit', 'bleu'], ['Validé', 'turquoise'], ['Tourné', 'vert', { done: true }]]),
    story: L([['Idée', 'gris'], ['À filmer', 'sable'], ['Prête', 'turquoise'], ['Publiée', 'vert', { done: true, published: true }]]),
    project: L([['Idée', 'gris'], ['En cours', 'bleu'], ['En attente', 'jaune'], ['Terminé', 'vert', { done: true }]]),
    funnel: L([['Brouillon', 'gris'], ['Actif', 'vert'], ['En pause', 'jaune'], ['Archivé', 'sable', { done: true }]]),
  },
  categories: {
    task: L([['Administratif', 'gris'], ['Création de contenu', 'rose'], ['Commercial', 'bleu'], ['Finances', 'vert'], ['Prise de décision', 'violet'], ['Projet', 'turquoise'], ['Personnel', 'sable']]),
    event: L([['Rendez-vous', 'bleu'], ['Réunion', 'violet'], ['Session de tournage', 'orange'], ['Session de montage', 'rose'], ['Échéance', 'rouge'], ['Rappel', 'sable'], ['Menu', 'pistache']]),
    post: L([['Éducatif', 'bleu'], ['Inspiration', 'rose'], ['Coulisses', 'sable'], ['Promotion', 'orange'], ['Témoignage', 'turquoise']]),
    script: L([['Éducatif', 'bleu'], ['Inspiration', 'rose'], ['Coulisses', 'sable'], ['Promotion', 'orange'], ['Témoignage', 'turquoise']]),
    story: L([['Coulisses', 'sable'], ['Quotidien', 'rose'], ['Question / sondage', 'violet'], ['Promotion', 'orange'], ['Avis clientes', 'turquoise']]),
    highlight: L([['Commencer ici', 'sable'], ['Avis', 'vert']]),
    revenue: L([['Ventes', 'vert'], ['Prestations', 'bleu'], ['Partenariats', 'violet'], ['Affiliation', 'turquoise'], ['Autre', 'gris']]),
    expense: L([['Matériel', 'sable'], ['Abonnements', 'violet'], ['Achats', 'orange'], ['Prestations externes', 'bleu'], ['Publicité', 'rose'], ['Autres charges', 'gris']]),
    tax: L([['Cotisations sociales', 'bleu'], ['Impôts et taxes', 'rouge'], ['TVA', 'jaune'], ['Autres prélèvements', 'gris']]),
    note: L([['Idée', 'jaune'], ['Info importante', 'rouge'], ['Piste de projet', 'turquoise'], ['Lien / référence', 'bleu']]),
    source: L([['Instagram', 'rose'], ['TikTok', 'gris'], ['YouTube', 'rouge'], ['Pinterest', 'orange'], ['E-mailing', 'bleu'], ['Publicité Meta', 'violet'], ['Google', 'turquoise'], ['Collaboration', 'sable'], ['Direct', 'gris']]),
    campaign: L([['Publicité', 'violet'], ['Collaboration', 'sable'], ['E-mailing', 'bleu'], ['Organique', 'vert'], ['Affiliation', 'turquoise']]),
  },
  networks: L([['Instagram', 'rose'], ['TikTok', 'gris'], ['YouTube', 'rouge'], ['Facebook', 'bleu'], ['LinkedIn', 'turquoise'], ['Pinterest', 'orange']]),
  fiscal: { regime: '', cotisRate: 0, impotRate: 0, tvaEnabled: false, tvaRate: 20 },
  donation: { mode: 'none', value: 0 },
});

/* Veille (onglet Veille) : reels gagnants et pubs des concurrents */
App.VEILLE_TYPES = [{ id: 'reel', label: 'Reel' }, { id: 'pub', label: 'Publicité' }];

App.STATUS_KINDS = { task: 'Tâches & rendez-vous', post: 'Publications', script: 'Scripts', story: 'Stories', project: 'Projets', funnel: 'Tunnels' };
App.CAT_KINDS = { task: 'Tâches', event: 'Rendez-vous', post: 'Publications', script: 'Scripts', story: 'Stories (rendez-vous)', highlight: 'Stories à la une', revenue: 'Revenus', expense: 'Dépenses', tax: 'Taxes & prélèvements', note: 'Pense-bête', source: 'Sources de trafic', campaign: 'Types de campagnes' };

/* Complète les entreprises existantes quand le modèle s'enrichit (nouveaux modules) */
App.migrateCompanies = () => {
  const tpl = App.companyTemplate();
  App.companies({ archived: true }).forEach(c => {
    let changed = false;
    ['statuses', 'categories'].forEach(g => Object.keys(tpl[g]).forEach(k => { c[g] = c[g] || {}; if (!c[g][k]) { c[g][k] = clone(tpl[g][k]); changed = true; } }));
    const recolor = o => { if (o && typeof o === "object") Object.keys(o).forEach(k => { if (k === "color" && App.OLD_COLORS[o[k]]) { o[k] = App.OLD_COLORS[o[k]]; changed = true; } else if (o[k] && typeof o[k] === "object") recolor(o[k]); }); };
    recolor(c);
    /* Passage aux pastels (une seule fois) : statuts, catégories et réseaux aux couleurs par défaut.
       La couleur de marque n'est reprise que si c'était une couleur par défaut jamais personnalisée
       (pas de palette tirée du site, d'une capture ou du logo, pas de couleur secondaire). */
    if (!c.pastel) {
      const toPastel = o => { if (o && typeof o === 'object') Object.keys(o).forEach(k => { if (k === 'color' && App.TO_PASTEL[o[k]]) o[k] = App.TO_PASTEL[o[k]]; else if (o[k] && typeof o[k] === 'object') toPastel(o[k]); }); };
      toPastel(c.statuses); toPastel(c.categories); toPastel(c.networks);
      const i = App.OLD_COMPANY_COLORS.indexOf(c.color);
      if (i >= 0 && !(c.palette || []).length && !c.color2) c.color = App.COMPANY_COLORS[i];
      c.pastel = 1; changed = true;
    }
    /* Étiquette « Menu » pour planifier les repas (ajoutée une fois, supprimable ensuite) */
    if (!c.menuCat) {
      const ev = c.categories.event = c.categories.event || [];
      if (!ev.some(x => x.id === 'menu')) ev.push({ id: 'menu', label: 'Menu', color: App.COLORS.pistache });
      c.menuCat = 1; changed = true;
    }
    if (changed) App.put('companies', c, { silent: true });
  });
};

App.newCompany = (data = {}) => {
  const n = App.companies({ archived: true }).length;
  return Object.assign({ name: 'Nouvelle entreprise', color: App.COMPANY_COLORS[n % App.COMPANY_COLORS.length], description: '', siret: '', order: n, archived: false, pastel: 1, menuCat: 1 }, App.companyTemplate(), data);
};

/* ---------- Entreprises & périmètre ---------- */
App.companies = ({ archived = false } = {}) => [...App.data.companies.values()]
  .filter(c => !c.deletedAt && (archived || !c.archived))
  .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name));
App.company = id => { const c = App.get('companies', id); return c && !c.deletedAt ? c : null; };
App.scope = () => App.state.company || 'all';
App.inScope = companyId => {
  const c = App.company(companyId); if (!c) return false;
  const s = App.scope();
  return s === 'all' ? !c.archived : companyId === s;
};
/* Tous les éléments visibles d'une collection dans le périmètre actuel */
App.list = (coll, fn) => [...App.data[coll].values()].filter(o => !o.deletedAt && App.inScope(o.companyId) && (!fn || fn(o)));
App.defaultCompanyId = () => App.scope() !== 'all' ? App.scope() : (App.prefs.lastCompany && App.company(App.prefs.lastCompany) && !App.company(App.prefs.lastCompany).archived ? App.prefs.lastCompany : (App.companies()[0] || {}).id);
App.scopeCompanies = () => App.scope() === 'all' ? App.companies() : [App.company(App.scope())].filter(Boolean);

/* ---------- Statuts et catégories (par entreprise, union en vue globale) ---------- */
const unionBy = lists => { const m = new Map(); lists.flat().forEach(x => { if (!m.has(x.id)) m.set(x.id, x); }); return [...m.values()]; };
App.statusList = (kind, companyId) => {
  if (companyId) { const c = App.company(companyId); return c ? c.statuses[kind] : []; }
  return unionBy(App.scopeCompanies().map(c => c.statuses[kind]));
};
App.catList = (kind, companyId) => {
  if (companyId) { const c = App.company(companyId); return c ? (c.categories[kind] || []) : []; }
  return unionBy(App.scopeCompanies().map(c => c.categories[kind] || []));
};
App.networkList = companyId => {
  if (companyId) { const c = App.company(companyId); return c ? c.networks : []; }
  return unionBy(App.scopeCompanies().map(c => c.networks));
};
const FALLBACK = { id: '', label: '—', color: App.COLORS.gris };
App.status = (kind, item) => (App.statusList(kind, item.companyId).find(s => s.id === item.status)) || App.statusList(kind, item.companyId)[0] || FALLBACK;
App.cat = (kind, item) => item.category ? (App.catList(kind, item.companyId).find(s => s.id === item.category) || null) : null;
App.network = item => App.networkList(item.companyId).find(n => n.id === item.network) || null;

/* ---------- Tâches & rendez-vous (une seule collection, jamais dupliquée) ---------- */
App.isEvent = t => t.kind === 'event';
App.isDone = t => !!App.status('task', t).done;
App.doneStatus = cid => (App.statusList('task', cid).find(s => s.done && !s.cancelled) || {}).id;
App.openStatus = cid => (App.statusList('task', cid).find(s => !s.done) || {}).id;
App.toggleTask = t => {
  if (App.isDone(t)) { t.status = App.openStatus(t.companyId); delete t.doneAt; }
  else { t.status = App.doneStatus(t.companyId); t.doneAt = Date.now(); }
  App.put('tasks', t);
};
/* Fin de la période prévue d'une tâche (jour, semaine ou mois) */
App.taskEnd = t => t.sched === 'day' ? t.date : t.sched === 'week' ? D.add(t.week, 6) : t.sched === 'month' ? D.monthEnd(t.month + '-01') : null;
App.isOverdue = (t, today = D.today()) => {
  if (App.isDone(t)) return false;
  const end = App.taskEnd(t);
  return (end && end < today) || (t.due && t.due < today);
};
App.schedule = (t, kind, value) => {
  t.sched = kind;
  if (kind === 'day') t.date = value;
  if (kind === 'week') t.week = D.weekStart(value);
  if (kind === 'month') t.month = value.slice(0, 7);
  if (kind === 'none') { /* garde les anciennes valeurs inutilisées */ }
};
App.schedLabel = t => {
  if (t.sched === 'day') return D.rel(t.date) + (t.time ? ' · ' + t.time : '');
  if (t.sched === 'week') return D.weekLabel(t.week).replace('Semaine du', 'sem. du');
  if (t.sched === 'month') return D.month(t.month + '-01');
  return 'Non planifiée';
};
App.sortTasks = arr => arr.sort((a, b) => (App.isDone(a) - App.isDone(b)) || ((a.time || '99') < (b.time || '99') ? -1 : (a.time || '99') > (b.time || '99') ? 1 : 0)
  || (prioRank(a) - prioRank(b)) || (a.order ?? a.createdAt) - (b.order ?? b.createdAt));
const prioRank = t => ({ high: 0, mid: 1, low: 2 }[t.priority] ?? 1);
App.subProgress = t => { const s = t.subtasks || []; return s.length ? `${s.filter(x => x.done).length}/${s.length}` : ''; };

/* ---------- Périodes ---------- */
App.PERIODS = [['week', 'Semaine'], ['month', 'Mois'], ['quarter', 'Trimestre'], ['year', 'Année'], ['custom', 'Personnalisée']];
App.range = (p) => {
  const a = p.anchor || D.today();
  if (p.type === 'week') { const s = D.weekStart(a); return { start: s, end: D.add(s, 6), label: D.weekLabel(s) }; }
  if (p.type === 'month') return { start: D.monthStart(a), end: D.monthEnd(a), label: cap(D.month(a)) };
  if (p.type === 'quarter') { const d = D.parse(a); const q = Math.floor(d.getMonth() / 3); const s = D.iso(new Date(d.getFullYear(), q * 3, 1)); return { start: s, end: D.monthEnd(D.addMonths(s, 2)), label: `T${q + 1} ${d.getFullYear()}` }; }
  if (p.type === 'year') { const y = a.slice(0, 4); return { start: y + '-01-01', end: y + '-12-31', label: y }; }
  const s = p.start || D.monthStart(a), e = p.end || D.monthEnd(a);
  return { start: s, end: e, label: `${D.fmt(s, { day: 'numeric', month: 'short', year: 'numeric' })} → ${D.fmt(e, { day: 'numeric', month: 'short', year: 'numeric' })}` };
};
App.shiftPeriod = (p, dir) => {
  const q = Object.assign({}, p);
  if (p.type === 'week') q.anchor = D.add(p.anchor, 7 * dir);
  else if (p.type === 'month') q.anchor = D.addMonths(D.monthStart(p.anchor), dir);
  else if (p.type === 'quarter') q.anchor = D.addMonths(D.monthStart(p.anchor), 3 * dir);
  else if (p.type === 'year') q.anchor = D.addMonths(D.monthStart(p.anchor), 12 * dir);
  else { const r = App.range(p); const len = D.diff(r.start, r.end) + 1; q.start = D.add(r.start, len * dir); q.end = D.add(r.end, len * dir); }
  return q;
};
App.prevRange = (p, mode = 'prev') => mode === 'year'
  ? (() => { const r = App.range(p); return { start: D.addMonths(r.start, -12), end: D.addMonths(r.end, -12) }; })()
  : App.range(App.shiftPeriod(p, -1));
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
App.cap = cap;

/* ---------- Finances ---------- */
App.TX_TYPES = {
  revenue: { label: 'Revenu', plural: 'Revenus', color: '#8fd0a0' },
  expense: { label: 'Dépense', plural: 'Dépenses', color: '#f5ad86' },
  tax: { label: 'Cotisation / taxe', plural: 'Cotisations & taxes', color: '#8fbfec' },
  donation: { label: 'Don', plural: 'Dons', color: '#ef9fbe' },
};
/* Dates d'occurrence d'une opération dans une période (gère les frais récurrents) */
App.occurrences = (tx, s, e) => {
  if (!tx.date) return [];
  if (!tx.recur || tx.recur === 'none') return tx.date >= s && tx.date <= e ? [tx.date] : [];
  const step = tx.recur === 'yearly' ? 12 : 1, out = [];
  for (let k = 0; k < 600; k++) {
    const d = D.addMonths(tx.date, k * step);
    if (d > e || (tx.until && d > tx.until)) break;
    if (d >= s) out.push(d);
  }
  return out;
};
App.txIn = (s, e, companyId) => {
  const out = [];
  App.list('transactions', t => !companyId || t.companyId === companyId).forEach(t => App.occurrences(t, s, e).forEach(d => out.push({ tx: t, date: d, amount: +t.amount || 0 })));
  return out.sort((a, b) => b.date.localeCompare(a.date));
};
App.finSummary = (s, e, companyId) => {
  const comps = companyId ? [App.company(companyId)] : App.scopeCompanies();
  const days = D.diff(s, e) + 1;
  const tot = { revenue: 0, expense: 0, tax: 0, donation: 0, taxEst: 0, tva: 0, donDue: 0 };
  comps.filter(Boolean).forEach(c => {
    const r = { revenue: 0, expense: 0, tax: 0, donation: 0 };
    App.txIn(s, e, c.id).forEach(o => { r[o.tx.type] += o.amount; });
    Object.keys(r).forEach(k => tot[k] += r[k]);
    const f = c.fiscal || {};
    tot.taxEst += r.revenue * ((+f.cotisRate || 0) + (+f.impotRate || 0)) / 100;
    if (f.tvaEnabled) tot.tva += r.revenue * (+f.tvaRate || 0) / 100;
    const dn = c.donation || {};
    if (dn.mode === 'percent') tot.donDue += r.revenue * (+dn.value || 0) / 100;
    if (dn.mode === 'fixed') tot.donDue += (+dn.value || 0) * days / 30.4375;
  });
  tot.result = tot.revenue - tot.expense - tot.tax - tot.donation;
  tot.provision = Math.max(0, tot.taxEst - tot.tax);
  tot.afterProvision = tot.result - tot.provision;
  tot.donLeft = Math.max(0, tot.donDue - tot.donation);
  return tot;
};
App.monthly = (s, e, companyId) => {
  const months = []; let m = D.monthStart(s);
  while (m <= e && months.length < 60) { months.push(m); m = D.addMonths(m, 1); }
  return months.map(ms => {
    const me = D.monthEnd(ms), r = { month: ms, revenue: 0, expense: 0, tax: 0, donation: 0 };
    App.txIn(ms < s ? s : ms, me > e ? e : me, companyId).forEach(o => r[o.tx.type] += o.amount);
    r.result = r.revenue - r.expense - r.tax - r.donation;
    return r;
  });
};

/* ---------- Objectifs : progression calculée automatiquement quand c'est possible ---------- */
App.GOAL_METRICS = { revenue: 'Chiffre d’affaires (auto)', posts: 'Publications publiées (auto)', tasks: 'Tâches terminées (auto)', manual: 'Suivi manuel' };
App.goalRange = g => g.period === 'year' ? { start: g.periodValue + '-01-01', end: g.periodValue + '-12-31' } : { start: g.periodValue + '-01', end: D.monthEnd(g.periodValue + '-01') };
App.goalProgress = g => {
  const r = App.goalRange(g); let cur = +g.current || 0;
  if (g.metric === 'revenue') cur = App.finSummary(r.start, r.end, g.companyId).revenue;
  if (g.metric === 'posts') cur = App.list('posts', p => p.companyId === g.companyId && App.status('post', p).published && p.date >= r.start && p.date <= r.end).length;
  if (g.metric === 'tasks') cur = App.list('tasks', t => t.companyId === g.companyId && App.isDone(t) && !App.status('task', t).cancelled && t.doneAt && D.iso(new Date(t.doneAt)) >= r.start && D.iso(new Date(t.doneAt)) <= r.end).length;
  const target = +g.target || 0;
  return { cur, target, ratio: target ? Math.min(1, cur / target) : 0 };
};
/* ---------- Tunnels de vente ---------- */
App.STEP_TYPES = [
  { id: 'capture', label: 'Page de capture', color: App.COLORS.bleu },
  { id: 'vente', label: 'Page de vente', color: App.COLORS.violet },
  { id: 'paiement', label: 'Page de paiement', color: App.COLORS.orange },
  { id: 'upsell', label: 'Upsell', color: App.COLORS.rose },
  { id: 'downsell', label: 'Downsell', color: App.COLORS.sable },
  { id: 'merci', label: 'Page de remerciement', color: App.COLORS.vert },
  { id: 'telechargement', label: 'Téléchargement', color: App.COLORS.turquoise },
  { id: 'autre', label: 'Autre étape', color: App.COLORS.gris },
];
App.stepType = id => App.STEP_TYPES.find(s => s.id === id) || App.STEP_TYPES[App.STEP_TYPES.length - 1];
App.defaultSteps = () => ['vente', 'paiement', 'merci'].map(t => ({ id: uid(), type: t, name: App.stepType(t).label, url: '' }));
const n0 = v => +v || 0;
/* Additionne les relevés de statistiques d'une période (filtre facultatif) */
App.funnelAgg = (s, e, fn) => {
  const entries = App.list('funnelStats', x => x.date >= s && x.date <= e && (!fn || fn(x)));
  const a = { entries, visitors: {}, clicks: 0, carts: 0, checkouts: 0, purchases: 0, revenue: 0, promos: {}, first: 0 };
  entries.forEach(x => {
    Object.entries(x.visitors || {}).forEach(([k, v]) => a.visitors[k] = (a.visitors[k] || 0) + n0(v));
    ['clicks', 'carts', 'checkouts', 'purchases', 'revenue'].forEach(k => a[k] += n0(x[k]));
    (x.promos || []).forEach(p => { if (!p.code) return; const k = p.code.trim().toUpperCase(); a.promos[k] = a.promos[k] || { uses: 0, revenue: 0 }; a.promos[k].uses += n0(p.uses); a.promos[k].revenue += n0(p.revenue); });
    const f = App.get('funnels', x.funnelId); const firstId = f && f.steps && f.steps[0] && f.steps[0].id;
    a.first += firstId ? n0((x.visitors || {})[firstId]) : 0;
  });
  a.abandons = Math.max(0, a.checkouts - a.purchases);
  a.abandonRate = a.checkouts ? a.abandons / a.checkouts : null;
  a.conversion = a.first ? a.purchases / a.first : null;
  a.perVisitor = a.first ? a.revenue / a.first : null;
  a.basket = a.purchases ? a.revenue / a.purchases : null;
  return a;
};
App.campaignAgg = c => {
  const s = c.start || '0000-01-01', e = c.end || '9999-12-31';
  const a = App.funnelAgg('0000-01-01', '9999-12-31', x => x.campaignId === c.id);
  let promoUses = 0, promoRevenue = 0;
  if (c.promoCode) App.list('funnelStats', x => x.date >= s && x.date <= e).forEach(x => (x.promos || []).forEach(p => { if (p.code && p.code.trim().toUpperCase() === c.promoCode.trim().toUpperCase()) { promoUses += n0(p.uses); promoRevenue += n0(p.revenue); } }));
  const cost = n0(c.cost), revenue = a.revenue || promoRevenue;
  return { ...a, promoUses, promoRevenue, cost, revenueAttr: revenue, roas: cost ? revenue / cost : null, cpa: cost && (a.purchases || promoUses) ? cost / (a.purchases || promoUses) : null };
};
App.pctFmt = r => r === null || r === undefined || !isFinite(r) ? '—' : (Math.round(r * 1000) / 10).toString().replace('.', ',') + ' %';
App.num = n => new Intl.NumberFormat('fr-FR').format(Math.round(n || 0));
App.projectTasks = p => App.list('tasks', t => t.projectId === p.id);
App.projectProgress = p => { const ts = App.projectTasks(p).filter(t => !App.status('task', t).cancelled); return ts.length ? ts.filter(App.isDone).length / ts.length : null; };

/* ---------- Tâches et rendez-vous répétés ----------
   Chaque répétition est une vraie tâche (cochable, déplaçable à part), reliée aux autres par seriesId. */
App.REPEATS = [
  { id: 'none', label: 'Ne pas répéter' },
  { id: 'daily', label: 'Tous les jours' },
  { id: 'weekdays', label: 'Du lundi au vendredi' },
  { id: 'weekly', label: 'Chaque semaine, même jour' },
  { id: 'monthly', label: 'Chaque mois, même date' },
];
App.REPEAT_MAX = 366;
/* Dates des répétitions suivantes (sans la première) */
App.repeatDates = t => {
  const out = [], r = t.repeat, end = t.repeatUntil;
  if (!t.date || !end || !r || r === 'none' || end <= t.date) return out;
  for (let i = 1; out.length < App.REPEAT_MAX; i++) {
    const d = r === 'monthly' ? D.addMonths(t.date, i) : r === 'weekly' ? D.add(t.date, 7 * i) : D.add(t.date, i);
    if (d > end) break;
    if (r === 'weekdays' && D.dow(d) > 4) continue;
    out.push(d);
  }
  return out;
};
App.repeatDefaultEnd = t => t.repeat === 'monthly' ? D.addMonths(t.date, 5) : t.repeat === 'weekly' ? D.add(t.date, 7 * 7) : D.add(t.date, 6);
App.repeatLabel = r => ({ daily: 'tous les jours', weekdays: 'du lundi au vendredi', weekly: 'chaque semaine', monthly: 'chaque mois' })[r] || '';
App.series = id => App.list('tasks', t => t.seriesId === id).sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.time || '').localeCompare(b.time || ''));
/* Copie d'une occurrence vers une autre date : sous-tâches remises à zéro, fichiers non dupliqués */
App.seriesCopy = (src, date) => {
  const c = clone(src);
  ['id', 'createdAt', 'updatedAt', 'doneAt', 'files', 'txId', 'deletedAt'].forEach(k => delete c[k]);
  c.date = date; c.status = App.openStatus(c.companyId) || c.status;
  if (c.subtasks) c.subtasks = c.subtasks.map(s => ({ title: s.title, done: false }));
  return c;
};
App.makeSeries = t => {
  const dates = App.repeatDates(t); t.seriesId = t.id;
  App.put('tasks', t, { silent: true });
  dates.forEach(d => App.put('tasks', App.seriesCopy(t, d), { silent: true }));
  App.render();
  setTimeout(() => App.toast(`Répété ${App.repeatLabel(t.repeat)} : ${dates.length + 1} fois jusqu’au ${D.fmt(t.repeatUntil, { day: 'numeric', month: 'long' })}`), 30);
  return dates.length;
};
