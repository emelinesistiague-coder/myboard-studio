/* MYBOARD Studio — fiche d'édition universelle (panneau latéral) */
'use strict';

const opt = (list, withEmpty) => (withEmpty ? [{ id: '', label: withEmpty }] : []).concat(list.map(x => ({ id: x.id, label: x.label })));
const companyOpts = d => App.companies({ archived: true }).filter(c => !c.archived || c.id === d.companyId).map(c => ({ id: c.id, label: c.name }));
const projectOpts = d => [{ id: '', label: 'Aucun projet' }].concat(App.list('projects', p => p.companyId === d.companyId).map(p => ({ id: p.id, label: p.name })));
const postOpts = d => [{ id: '', label: 'Aucune publication' }].concat(App.list('posts', p => p.companyId === d.companyId).sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 80).map(p => ({ id: p.id, label: `${p.title || 'Sans titre'}${p.date ? ' · ' + D.fmt(p.date) : ''}` })));
const isTask = d => d.kind !== 'event';
const isDated = d => (!isTask(d) || d.sched === 'day') && !!d.date;

/* Schémas : chaque fiche est décrite ici, l'éditeur fait le reste */
App.SCHEMAS = {
  tasks: {
    label: d => d.kind === 'event' ? 'Rendez-vous' : 'Tâche', titleKey: 'title',
    fields: [
      { k: 'kind', t: 'seg', opts: [{ id: 'task', label: 'Tâche' }, { id: 'event', label: 'Rendez-vous / événement' }], rerender: 1, full: 1 },
      { k: 'companyId', label: 'Entreprise', t: 'select', opts: companyOpts, rerender: 1 },
      { k: 'status', label: 'Statut', t: 'select', opts: d => opt(App.statusList('task', d.companyId)) },
      { k: 'sched', label: 'Planification', t: 'select', show: isTask, rerender: 1, opts: [{ id: 'none', label: 'Sans date (à planifier)' }, { id: 'day', label: 'Un jour précis' }, { id: 'week', label: 'Une semaine (sans jour)' }, { id: 'month', label: 'Un mois (sans jour)' }] },
      { k: 'date', label: d => isTask(d) ? 'Date de réalisation prévue' : 'Date', t: 'date', show: d => !isTask(d) || d.sched === 'day' },
      { k: 'week', label: 'Semaine du', t: 'date', show: d => isTask(d) && d.sched === 'week', week: 1 },
      { k: 'month', label: 'Mois', t: 'month', show: d => isTask(d) && d.sched === 'month' },
      { k: 'time', label: 'Heure', t: 'time', show: d => !isTask(d) || d.sched === 'day' },
      { k: 'duration', label: 'Durée', t: 'text', ph: 'ex. 1 h 30', show: d => !isTask(d) || d.sched === 'day' },
      { k: 'repeat', label: 'Répéter', t: 'select', rerender: 1, show: d => isDated(d) && !d.seriesId, opts: App.REPEATS },
      { k: 'repeatUntil', label: d => { const n = App.repeatDates(d).length; return 'Jusqu’au' + (n ? ' (' + (n + 1) + ' fois en tout)' : ''); }, t: 'date', show: d => isDated(d) && !d.seriesId && d.repeat && d.repeat !== 'none' },
      { k: '_series', t: 'info', full: 1, show: d => !!d.seriesId && isDated(d), html: d => App.seriesBlock(d) },
      { k: 'due', label: 'Échéance', t: 'date', show: isTask },
      { k: 'priority', label: 'Priorité', t: 'select', opts: opt(App.PRIORITIES) },
      { k: 'category', label: 'Catégorie', t: 'select', opts: d => opt(App.catList(isTask(d) ? 'task' : 'event', d.companyId), 'Aucune') },
      { k: 'description', label: 'Description / notes', t: 'textarea', full: 1 },
      { k: 'subtasks', label: 'Sous-tâches', t: 'subtasks', full: 1, show: isTask },
      { k: 'projectId', label: 'Projet associé', t: 'select', opts: projectOpts, more: 1 },
      { k: 'postId', label: 'Publication associée', t: 'select', opts: postOpts, more: 1 },
      { k: 'files', label: 'Fichiers joints', t: 'files', full: 1, more: 1 },
    ],
  },
  posts: {
    label: () => 'Publication', titleKey: 'title',
    fields: [
      { k: 'cover', label: 'Couverture', t: 'cover', side: 1 },
      { k: 'companyId', label: 'Entreprise', t: 'select', opts: companyOpts, rerender: 1 },
      { k: 'network', label: 'Réseau social', t: 'select', opts: d => opt(App.networkList(d.companyId), 'Choisir…') },
      { k: 'date', label: 'Date de publication prévue', t: 'date' },
      { k: 'time', label: 'Heure', t: 'time' },
      { k: 'status', label: 'Statut', t: 'select', opts: d => opt(App.statusList('post', d.companyId)) },
      { k: 'category', label: 'Catégorie de contenu', t: 'select', opts: d => opt(App.catList('post', d.companyId), 'Aucune') },
      { k: 'caption', label: 'Légende', t: 'textarea', full: 1, rows: 5 },
      { k: 'hashtags', label: 'Hashtags', t: 'text', full: 1, ph: '#exemple #contenu' },
      { k: 'description', label: 'Description / brief', t: 'textarea', full: 1, more: 1 },
      { k: 'notes', label: 'Notes complémentaires', t: 'textarea', full: 1, more: 1 },
      { k: 'files', label: 'Fichiers associés (vidéo, visuels…)', t: 'files', full: 1, more: 1 },
      { k: '_links', t: 'info', full: 1, html: d => App.postLinks(d) },
      { k: '_ig', t: 'info', full: 1, html: d => App.igStatsBlock(d) },
    ],
  },
  scripts: {
    label: () => 'Script vidéo', titleKey: 'title', wide: 1,
    fields: [
      { k: 'companyId', label: 'Entreprise', t: 'select', opts: companyOpts, rerender: 1 },
      { k: 'network', label: 'Réseau social', t: 'select', opts: d => opt(App.networkList(d.companyId), 'Choisir…') },
      { k: 'status', label: 'Statut du script', t: 'select', opts: d => opt(App.statusList('script', d.companyId)) },
      { k: 'category', label: 'Catégorie', t: 'select', opts: d => opt(App.catList('script', d.companyId), 'Aucune') },
      { k: 'month', label: 'Mois de publication', t: 'month' },
      { k: 'concept', label: 'Concept de la vidéo', t: 'textarea', full: 1, rows: 2 },
      { k: 'objective', label: 'Objectif du contenu', t: 'text', full: 1, ph: 'Faire connaître, vendre, fidéliser…' },
      { k: 'hook', label: 'Accroche (hook)', t: 'textarea', full: 1, rows: 2 },
      { k: 'script', label: 'Script complet', t: 'textarea', full: 1, rows: 10 },
      { k: 'scenes', label: 'Déroulement des scènes', t: 'textarea', full: 1, rows: 5, ph: '1. Plan serré…\n2. …' },
      { k: 'onScreen', label: 'Texte à afficher à l’écran', t: 'textarea', full: 1, rows: 3 },
      { k: 'cta', label: 'Appel à l’action (CTA)', t: 'text', full: 1 },
      { k: 'notes', label: 'Notes et idées complémentaires', t: 'textarea', full: 1, more: 1 },
      { k: 'files', label: 'Fichiers joints', t: 'files', full: 1, more: 1 },
      { k: '_links', t: 'info', full: 1, html: d => App.scriptLinks(d) },
    ],
  },
  stories: {
    label: () => 'Story', titleKey: 'title', titlePh: () => 'Ex. Lundi · Dans ma cuisine', wide: 1,
    fields: [
      { k: 'companyId', label: 'Entreprise', t: 'select', opts: companyOpts, rerender: 1 },
      { k: 'status', label: 'Statut', t: 'select', opts: d => opt(App.statusList('story', d.companyId)) },
      { k: 'date', label: 'Date de publication', t: 'date' },
      { k: 'time', label: 'Heure', t: 'time' },
      { k: 'category', label: 'Rendez-vous', t: 'select', opts: d => opt(App.catList('story', d.companyId), 'Aucun (story spontanée)') },
      { k: 'highlight', label: 'À mettre à la une', t: 'select', opts: d => opt(App.catList('highlight', d.companyId), 'Non') },
      { k: 'intention', label: 'Ce que je veux faire ressentir', t: 'text', full: 1, ph: 'Ex. on commence la semaine ensemble, sans pression' },
      { k: 'frames', label: 'Les écrans, dans l’ordre', t: 'frames', full: 1 },
      { k: 'notes', label: 'Notes', t: 'textarea', full: 1, more: 1 },
      { k: 'files', label: 'Photos et vidéos', t: 'files', full: 1, more: 1 },
    ],
  },
  veille: {
    label: d => d.type === 'pub' ? 'Pub concurrente' : 'Reel gagnant', titleKey: 'title', optionalTitle: 1, wide: 1,
    titlePh: d => d.type === 'pub' ? 'Ce que vend la pub (ex. ebook recettes halal)' : 'Sujet du reel (ex. dattes fourrées en 3 gestes)',
    fields: [
      { k: 'cover', label: 'Capture', t: 'cover', side: 1 },
      { k: 'type', t: 'seg', full: 1, rerender: 1, opts: App.VEILLE_TYPES },
      { k: 'companyId', label: 'Pour l’entreprise', t: 'select', opts: companyOpts },
      { k: 'account', label: 'Compte', t: 'text', ph: '@compte' },
      { k: 'url', label: 'Lien', t: 'text', ph: 'https://www.instagram.com/reel/…' },
      { k: 'seen', label: 'Repéré le', t: 'date' },
      { k: 'views', label: 'Vues', t: 'number', show: d => d.type !== 'pub' },
      { k: 'likes', label: 'J’aime', t: 'number', show: d => d.type !== 'pub' },
      { k: 'comments', label: 'Commentaires', t: 'number', show: d => d.type !== 'pub' },
      { k: 'shares', label: 'Partages', t: 'number', show: d => d.type !== 'pub' },
      { k: 'duration', label: 'Durée', t: 'text', ph: 'ex. 24 s', show: d => d.type !== 'pub' },
      { k: 'adStart', label: 'Diffusée depuis le', t: 'date', show: d => d.type === 'pub' },
      { k: 'adEnd', label: 'Arrêtée le (si elle ne tourne plus)', t: 'date', show: d => d.type === 'pub' },
      { k: 'hook', label: 'L’accroche qui a accroché', t: 'textarea', full: 1, rows: 2 },
      { k: 'structure', label: 'Structure', t: 'textarea', full: 1, rows: 4, ph: 'Accroche choc → démo → « et pour chacun, pourquoi » → …' },
      { k: 'endLine', label: d => d.type === 'pub' ? 'Offre et appel à l’action' : 'Phrase de fin qui fait commenter', t: 'textarea', full: 1, rows: 2 },
      { k: 'why', label: 'Pourquoi ça a marché', t: 'textarea', full: 1, rows: 4 },
      { k: 'adapt', label: 'Comment l’adapter pour moi', t: 'textarea', full: 1, rows: 4 },
      { k: 'files', label: 'Autres captures', t: 'files', full: 1 },
      { k: 'notes', label: 'Notes', t: 'textarea', full: 1, more: 1 },
    ],
  },
  notes: {
    label: () => 'Note', titleKey: 'title',
    fields: [
      { k: 'body', label: 'Note', t: 'textarea', full: 1, rows: 6 },
      { k: 'companyId', label: 'Entreprise', t: 'select', opts: companyOpts, rerender: 1 },
      { k: 'category', label: 'Type', t: 'select', opts: d => opt(App.catList('note', d.companyId), 'Aucun') },
      { k: 'link', label: 'Lien ou référence', t: 'text', full: 1, ph: 'https://…' },
      { k: 'tags', label: 'Étiquettes', t: 'text', full: 1, ph: 'séparées par des virgules' },
      { k: 'files', label: 'Fichiers joints', t: 'files', full: 1 },
    ],
  },
  projects: {
    label: () => 'Projet', titleKey: 'name',
    fields: [
      { k: 'companyId', label: 'Entreprise', t: 'select', opts: companyOpts, rerender: 1 },
      { k: 'status', label: 'Statut', t: 'select', opts: d => opt(App.statusList('project', d.companyId)) },
      { k: 'startDate', label: 'Date de début', t: 'date' },
      { k: 'dueDate', label: 'Échéance (facultative)', t: 'date' },
      { k: 'priority', label: 'Priorité', t: 'select', opts: opt(App.PRIORITIES) },
      { k: 'description', label: 'Description', t: 'textarea', full: 1 },
      { k: '_tasks', t: 'info', full: 1, html: d => App.projectTaskBlock(d) },
      { k: 'notes', label: 'Notes', t: 'textarea', full: 1, more: 1 },
      { k: 'files', label: 'Fichiers joints', t: 'files', full: 1, more: 1 },
    ],
  },
  goals: {
    label: () => 'Objectif', titleKey: 'title',
    fields: [
      { k: 'companyId', label: 'Entreprise', t: 'select', opts: companyOpts },
      { k: 'metric', label: 'Mesure', t: 'select', rerender: 1, opts: Object.entries(App.GOAL_METRICS).map(([id, label]) => ({ id, label })) },
      { k: 'period', label: 'Période', t: 'select', rerender: 1, opts: [{ id: 'month', label: 'Mensuel' }, { id: 'year', label: 'Annuel' }] },
      { k: 'periodValue', label: d => d.period === 'year' ? 'Année' : 'Mois', t: d => d.period === 'year' ? 'year' : 'month' },
      { k: 'target', label: 'Cible', t: 'number' },
      { k: 'current', label: 'Valeur actuelle', t: 'number', show: d => d.metric === 'manual' },
      { k: 'unit', label: 'Unité (facultatif)', t: 'text', show: d => d.metric === 'manual', ph: 'clients, abonnés…' },
    ],
  },
  transactions: {
    label: d => App.TX_TYPES[d.type].label, titleKey: 'label', titlePh: d => d.type === 'revenue' ? 'Source du revenu' : 'Libellé',
    fields: [
      { k: 'type', t: 'seg', full: 1, rerender: 1, opts: Object.entries(App.TX_TYPES).map(([id, x]) => ({ id, label: x.label })) },
      { k: 'amount', label: d => d.type === 'revenue' ? 'Montant (HT si TVA)' : 'Montant', t: 'number', step: '0.01' },
      { k: 'date', label: d => d.recur && d.recur !== 'none' ? 'Première échéance' : 'Date', t: 'date' },
      { k: 'companyId', label: 'Entreprise', t: 'select', opts: companyOpts, rerender: 1 },
      { k: 'category', label: 'Catégorie', t: 'select', opts: d => opt(App.catList(d.type === 'donation' ? 'none' : d.type, d.companyId), 'Aucune') , show: d => d.type !== 'donation' },
      { k: 'recur', label: 'Récurrence', t: 'select', rerender: 1, opts: [{ id: 'none', label: 'Ponctuel' }, { id: 'monthly', label: 'Tous les mois' }, { id: 'yearly', label: 'Tous les ans' }] },
      { k: 'until', label: 'Jusqu’au (facultatif)', t: 'date', show: d => d.recur && d.recur !== 'none' },
      { k: 'notes', label: 'Notes', t: 'textarea', full: 1 },
      { k: 'files', label: 'Justificatifs', t: 'files', full: 1 },
    ],
  },
  funnels: {
    label: () => 'Tunnel de vente', titleKey: 'name', titlePh: () => 'Nom du tunnel', wide: 1,
    fields: [
      { k: 'companyId', label: 'Entreprise', t: 'select', opts: companyOpts, rerender: 1 },
      { k: 'status', label: 'Statut', t: 'select', opts: d => opt(App.statusList('funnel', d.companyId)) },
      { k: 'offer', label: 'Produit / offre concernée', t: 'text', ph: 'ex. Formation Lumière naturelle' },
      { k: 'price', label: 'Prix de l’offre (€)', t: 'number', step: '0.01' },
      { k: 'saleKeywords', label: 'Mots-clés des ventes (reconnaissance automatique Stripe / PayPal)', t: 'text', full: 1, ph: 'Par défaut : le nom de l’offre. Plusieurs mots-clés séparés par des virgules.' },
      { k: 'steps', label: 'Parcours client', t: 'steps', full: 1 },
      { k: '_perf', t: 'info', full: 1, html: d => d.id ? App.funnelMini(d) : '' },
      { k: 'description', label: 'Description', t: 'textarea', full: 1, more: 1 },
      { k: 'notes', label: 'Notes', t: 'textarea', full: 1, more: 1 },
      { k: 'files', label: 'Fichiers joints', t: 'files', full: 1, more: 1 },
    ],
  },
  funnelStats: {
    label: () => 'Statistiques du tunnel', titleKey: 'label', titlePh: () => 'Libellé (facultatif, ex. Semaine 48)', optionalTitle: 1, wide: 1,
    fields: [
      { k: 'funnelId', label: 'Tunnel', t: 'select', rerender: 1, opts: d => App.list('funnels', f => !d.companyId || f.companyId === d.companyId || f.id === d.funnelId).map(f => ({ id: f.id, label: f.name + (App.scope() === 'all' ? ' · ' + App.companyName(f.companyId) : '') })) },
      { k: 'date', label: 'Date (ou début de la période)', t: 'date' },
      { k: 'end', label: 'Fin de la période (facultatif)', t: 'date' },
      { k: 'source', label: 'Source du trafic', t: 'select', opts: d => opt(App.catList('source', d.companyId), 'Toutes sources / non précisé') },
      { k: 'campaignId', label: 'Campagne', t: 'select', opts: d => [{ id: '', label: 'Aucune' }].concat(App.list('campaigns', c => c.companyId === d.companyId).map(c => ({ id: c.id, label: c.name }))) },
      { k: 'visitors', label: 'Visiteurs par étape', t: 'visitors', full: 1 },
      { k: 'clicks', label: 'Clics (bouton d’achat)', t: 'number' },
      { k: 'carts', label: 'Ajouts au panier', t: 'number' },
      { k: 'checkouts', label: 'Paiements commencés', t: 'number' },
      { k: 'purchases', label: 'Paiements finalisés (ventes)', t: 'number' },
      { k: 'revenue', label: 'Chiffre d’affaires généré (€)', t: 'number', step: '0.01' },
      { k: 'toFinance', label: 'Ajouter ce chiffre d’affaires dans Finances → Revenus (sans ressaisie)', t: 'check', full: 1 },
      { k: 'promos', label: 'Codes promo utilisés', t: 'promos', full: 1 },
      { k: 'notes', label: 'Notes', t: 'textarea', full: 1, more: 1 },
    ],
  },
  campaigns: {
    label: () => 'Campagne marketing', titleKey: 'name', titlePh: () => 'Nom de la campagne',
    fields: [
      { k: 'companyId', label: 'Entreprise', t: 'select', opts: companyOpts, rerender: 1 },
      { k: 'category', label: 'Type', t: 'select', opts: d => opt(App.catList('campaign', d.companyId), 'Choisir…') },
      { k: 'source', label: 'Source / canal', t: 'select', rerender: 1, opts: d => opt(App.catList('source', d.companyId), 'Choisir…') },
      { k: 'funnelId', label: 'Tunnel associé', t: 'select', rerender: 1, opts: d => [{ id: '', label: 'Aucun' }].concat(App.list('funnels', f => f.companyId === d.companyId).map(f => ({ id: f.id, label: f.name }))) },
      { k: 'start', label: 'Début', t: 'date' },
      { k: 'end', label: 'Fin', t: 'date' },
      { k: 'cost', label: 'Coût / budget dépensé (€)', t: 'number', step: '0.01' },
      { k: 'promoCode', label: 'Code promo associé', t: 'text', ph: 'ex. LUMIERE10' },
      { k: 'partner', label: 'Partenaire / créateur (collaboration)', t: 'text' },
      { k: 'toFinance', label: 'Enregistrer ce coût dans Finances → Dépenses (sans ressaisie)', t: 'check', full: 1 },
      { k: '_link', t: 'info', full: 1, html: d => App.trackingLinkBlock(d) },
      { k: 'notes', label: 'Notes', t: 'textarea', full: 1, more: 1 },
      { k: 'files', label: 'Fichiers joints (visuels, contrat…)', t: 'files', full: 1, more: 1 },
    ],
  },
  companies: {
    label: () => 'Entreprise', titleKey: 'name',
    fields: [
      { k: 'logo', label: 'Logo', t: 'cover', side: 1, square: 1 },
      { k: 'color', label: 'Identité visuelle', t: 'brand', full: 1 },
      { k: 'description', label: 'Description / activité', t: 'textarea', full: 1, rows: 3 },
      { k: 'siret', label: 'SIRET / identifiant', t: 'text' },
      { k: 'legal', label: 'Forme juridique', t: 'text', ph: 'Micro-entreprise, SASU…' },
      { k: 'email', label: 'E-mail de contact', t: 'text' },
      { k: 'website', label: 'Site web', t: 'text' },
    ],
  },
};

/* ---------- Ouverture / rendu ---------- */
App.edit = (coll, item, { isNew } = {}) => {
  if (!item) return;
  App.closeEditor(true);
  const draft = clone(item);
  const sch = App.SCHEMAS[coll];
  if (coll === 'tasks') { draft.kind = draft.kind || 'task'; draft.sched = draft.sched || (draft.kind === 'event' ? 'day' : 'none'); }
  if (coll === 'funnels' && !draft.steps) draft.steps = App.defaultSteps();
  if (sch.fields.some(f => f.k === 'status') && !draft.status) {
    const kind = { tasks: 'task', posts: 'post', scripts: 'script', stories: 'story', projects: 'project', funnels: 'funnel' }[coll];
    const list = App.statusList(kind, draft.companyId);
    draft.status = (list.find(s => s.id === draft.status) || (coll === 'projects' ? list.find(s => s.id === 'en-cours') : null) || list[0] || {}).id;
  }
  if (coll === 'goals') { draft.metric = draft.metric || 'revenue'; draft.period = draft.period || 'month'; draft.periodValue = draft.periodValue || (draft.period === 'year' ? D.today().slice(0, 4) : D.today().slice(0, 7)); }
  App.ed = { coll, draft, isNew: !!isNew, orig: JSON.stringify(item) };
  const o = document.createElement('div'); o.className = 'overlay'; o.onclick = () => App.closeEditor();
  const d = document.createElement('div'); d.className = 'drawer'; if (sch.wide) d.style.width = 'min(760px, 100vw)';
  document.body.append(o, d);
  App.renderEditor(true);
};

App.renderEditor = (first) => {
  const { coll, draft, isNew } = App.ed, sch = App.SCHEMAS[coll], d = $('.drawer'); if (!d) return;
  const vis = sch.fields.filter(f => !f.show || f.show(draft));
  const side = vis.filter(f => f.side), main = vis.filter(f => !f.side && !f.more), more = vis.filter(f => f.more);
  const tk = sch.titleKey, ph = sch.titlePh ? sch.titlePh(draft) : 'Titre';
  const extra = App.editorActions(coll, draft, isNew);
  const scroll = d.querySelector('.drawer-body') ? d.querySelector('.drawer-body').scrollTop : 0;
  const moreOpen = d.querySelector('details.more') ? d.querySelector('details.more').open : more.some(f => hasVal(draft[f.k]));
  d.innerHTML = `
    <div class="drawer-head"><span class="tag outline">${esc(sch.label(draft))}</span><span style="flex:1"></span>
      ${!isNew ? `<button class="btn icon ghost" data-ed="delete" title="Supprimer">${ic('trash')}</button>` : ''}
      <button class="btn icon ghost" data-ed="close" title="Fermer (Échap)">${ic('x')}</button></div>
    <div class="drawer-body">
      <div style="display:flex;gap:16px;align-items:flex-start">
        ${side.map(f => fieldHTML(f, draft)).join('')}
        <div style="flex:1;min-width:0"><input class="input title-input" data-k="${tk}" placeholder="${esc(ph)}" value="${esc(draft[tk] || '')}" ${first ? 'autofocus' : ''}>
        ${extra.top || ''}</div>
      </div>
      <div class="form-grid">${main.map(f => fieldHTML(f, draft)).join('')}</div>
      ${more.length ? `<details class="more" ${moreOpen ? 'open' : ''}><summary>Plus de détails</summary><div class="form-grid" style="margin-top:14px">${more.map(f => fieldHTML(f, draft)).join('')}</div></details>` : ''}
      ${!isNew && draft.createdAt ? `<div class="small muted">Créé le ${new Date(draft.createdAt).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}${draft.updatedAt && draft.updatedAt !== draft.createdAt ? ` · modifié le ${new Date(draft.updatedAt).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}` : ''}${draft.doneAt ? ` · terminé le ${new Date(draft.doneAt).toLocaleDateString('fr-FR', { dateStyle: 'long' })}` : ''}</div>` : ''}
    </div>
    <div class="drawer-foot">${extra.foot || ''}<span style="flex:1"></span><button class="btn" data-ed="cancel">Annuler</button><button class="btn primary" data-ed="save">Enregistrer</button></div>`;
  d.querySelector('.drawer-body').scrollTop = scroll;
  App.hydrateFiles(d);
  bindEditor(d);
  if (first) { const t = d.querySelector('.title-input'); if (t && !draft[tk]) setTimeout(() => t.focus(), 30); }
};
const hasVal = v => Array.isArray(v) ? v.length > 0 : !!v;
const lab = (f, d) => typeof f.label === 'function' ? f.label(d) : (f.label || '');

function fieldHTML(f, d) {
  const v = d[f.k], t = typeof f.t === 'function' ? f.t(d) : f.t, cls = f.full ? 'field full' : 'field', L = lab(f, d);
  const wrap = inner => `<div class="${cls}">${L ? `<label>${esc(L)}</label>` : ''}${inner}</div>`;
  switch (t) {
    case 'text': return wrap(`<input class="input" data-k="${f.k}" value="${esc(v || '')}" placeholder="${esc(f.ph || '')}">`);
    case 'number': return wrap(`<input class="input" type="number" inputmode="decimal" step="${f.step || 'any'}" data-k="${f.k}" data-num="1" value="${v ?? ''}">`);
    case 'date': return wrap(`<input class="input" type="date" data-k="${f.k}" ${f.week ? 'data-week="1"' : ''} value="${esc(v || '')}">`);
    case 'month': return wrap(`<input class="input" type="month" data-k="${f.k}" value="${esc(v || '')}">`);
    case 'year': return wrap(`<input class="input" type="number" min="2000" max="2100" data-k="${f.k}" value="${esc(v || '')}">`);
    case 'time': return wrap(`<input class="input" type="time" data-k="${f.k}" value="${esc(v || '')}">`);
    case 'textarea': return wrap(`<textarea class="input" data-k="${f.k}" rows="${f.rows || 3}" placeholder="${esc(f.ph || '')}">${esc(v || '')}</textarea>`);
    case 'select': {
      const opts = typeof f.opts === 'function' ? f.opts(d) : f.opts;
      return wrap(`<select class="input" data-k="${f.k}" ${f.rerender ? 'data-rr="1"' : ''}>${opts.map(o => `<option value="${esc(o.id)}" ${String(o.id) === String(v ?? '') ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`);
    }
    case 'seg': return wrap(`<div class="seg">${f.opts.map(o => `<button type="button" class="${v === o.id ? 'on' : ''}" data-seg="${f.k}" data-v="${o.id}">${esc(o.label)}</button>`).join('')}</div>`);
    case 'color': return wrap(`<div class="swatches">${App.PALETTE().map(c => `<button type="button" class="sw ${v === c ? 'on' : ''}" style="--c:${c}" data-color="${f.k}" data-v="${c}"></button>`).join('')}</div>`);
    case 'brand': {
      const c1 = d.color || App.COMPANY_COLORS[0], sec = App.brand.colors2(d), c2 = sec[0] || '', auto = App.brand.auto2(c1), pal = d.palette || [];
      const has2 = h => sec.some(x => x.toLowerCase() === h.toLowerCase());
      /* Couleurs secondaires : plusieurs au choix (un clic ajoute, un second clic retire) */
      const sws2 = pal.map(c => `<button type="button" class="sw ${has2(c) ? 'on' : ''}" style="--c:${c}" data-c2="${c}" title="${c}"></button>`).join('')
        + (pal.length ? '<span class="sw-sep"></span>' : '')
        + App.PALETTE().filter(c => !pal.includes(c)).map(c => `<button type="button" class="sw ${has2(c) ? 'on' : ''}" style="--c:${c}" data-c2="${c}"></button>`).join('')
        + `<label class="sw sw-pick" title="Ajouter une couleur exacte (code couleur de ta charte)" style="--c:${auto}">${ic('plus')}<input type="color" value="${auto}" data-c2pick></label>`;
      const all = [...new Set([...pal, ...App.PALETTE()])];
      const sws = (k, cur, def) => pal.map(c => `<button type="button" class="sw ${cur === c ? 'on' : ''}" style="--c:${c}" data-color="${k}" data-v="${c}" title="${c}"></button>`).join('')
        + (pal.length ? '<span class="sw-sep"></span>' : '')
        + App.PALETTE().filter(c => !pal.includes(c)).map(c => `<button type="button" class="sw ${cur === c ? 'on' : ''}" style="--c:${c}" data-color="${k}" data-v="${c}"></button>`).join('')
        + `<label class="sw sw-pick ${cur && !all.includes(cur) ? 'on' : ''}" title="Choisir une couleur exacte (code couleur de ta charte)" style="--c:${cur || def}">${ic('plus')}<input type="color" value="${cur || def}" data-colorpick="${k}"></label>`;
      return `<div class="field full"><label>${esc(L)}</label>
        <div class="brand-preview" style="${d.defaultTheme ? '--b1:#e4daf8;--b2:#f5c4d7;--on-b:#2d2722' : `--b1:${c1};--b2:${c2 || auto};--on-b:${App.brand.onColor(c1)}`}"><span>${esc(d.name || 'Mon entreprise')}${d.defaultTheme ? ' · couleurs par défaut' : ''}</span><i></i><i></i>${sec.length > 1 ? `<span class="bp-dots">${sec.map(h => `<b style="--c:${h}"></b>`).join('')}</span>` : ''}</div>
        <div class="brand-reset"><button type="button" class="btn sm" data-ed="brandReset" ${d.defaultTheme ? 'disabled' : ''}>${ic('undo')} Revenir aux couleurs par défaut</button><span class="small muted">${d.defaultTheme ? 'Cette entreprise utilise les couleurs claires de l’appli. Choisis une couleur ci-dessous pour revenir à ta charte.' : 'Fond clair et accents lilas pastel ; ta palette de marque est effacée.'}</span></div>
        <div class="brand-source">
          <div class="brand-src-title">Récupérer les couleurs de ta marque</div>
          <div class="brand-src-row"><input class="input" data-brandurl placeholder="monsite.fr" value="${esc(d.website || '')}" inputmode="url"><button type="button" class="btn sm primary" data-ed="siteColors">${ic('link')} Depuis le site</button></div>
          <div class="brand-src-row">${d.logo ? `<button type="button" class="btn sm" data-ed="logoColors">${ic('star')} Depuis le logo</button>` : ''}<label class="btn sm">${ic('ul')} Depuis une capture d’écran<input type="file" accept="image/*" hidden data-shot></label></div>
          ${App.collectorOn() ? '' : '<div class="small muted">La lecture d’un site passe par ton collecteur (Paramètres → Connexions). Sans lui, une capture d’écran de ton site marche aussi.</div>'}
        </div>
        ${pal.length ? `<div class="brand-row"><span class="small muted">Ta palette · ${pal.length} couleur${pal.length > 1 ? 's' : ''}</span>
          <div class="pal-chips">${pal.map(h => `<span class="pal-chip" style="--c:${h}"><i></i>${esc(h.toUpperCase())}</span>`).join('')}<button type="button" class="iconbtn" data-ed="palClear" title="Effacer la palette">${ic('x')}</button></div>
          <div class="small muted">Elle colore les graphiques de l’entreprise. Choisis ci-dessous la couleur principale et les secondaires.</div></div>` : ''}
        <div class="brand-row"><span class="small muted">Couleur principale</span><div class="swatches">${sws('color', d.defaultTheme ? '' : c1, c1)}</div></div>
        <div class="brand-row"><span class="small muted">Couleurs secondaires · ${sec.length ? `${sec.length} choisie${sec.length > 1 ? 's' : ''}` : 'automatique'}</span>
          ${sec.length ? `<div class="pal-chips">${sec.map((h, i) => `<span class="pal-chip" style="--c:${h}"><i></i>${i + 1}. ${esc(h.toUpperCase())}<button type="button" class="iconbtn" data-c2rm="${i}" title="Retirer cette couleur">${ic('x')}</button></span>`).join('')}</div>` : ''}
          <div class="swatches"><button type="button" class="sw-auto ${!sec.length ? 'on' : ''}" data-c2auto="1" title="Une teinte voisine de la principale, calculée automatiquement">Auto</button>${sws2}</div>
          <div class="small muted">Clique sur plusieurs couleurs pour les ajouter (re-clique pour retirer). La première sert d’accent ; toutes colorent les graphiques, dans cet ordre.</div></div>
        <div class="small muted">Quand tu es sur cette entreprise, toute l’application prend ces couleurs.</div></div>`;
    }
    case 'cover': return `<div><label class="cover-box" style="${f.square ? 'width:96px;aspect-ratio:1' : ''}">${v ? `<img data-file="${v}" alt="">` : `<span>${ic('ul')}<br>${esc(L)}</span>`}<input type="file" accept="image/*" hidden data-cover="${f.k}"></label>${v ? `<button class="btn sm ghost" data-ed="rmcover" data-k="${f.k}" style="margin-top:4px">Retirer</button>` : ''}</div>`;
    case 'files': return wrap(`<div class="files" data-files="${f.k}">${(v || []).map(id => `<div class="file-item">${ic('clip')}<a data-file="${id}" data-fname="${id}" target="_blank" download>Fichier…</a><button class="iconbtn" data-ed="rmfile" data-k="${f.k}" data-id="${id}">${ic('x')}</button></div>`).join('')}
      <label class="btn sm" style="align-self:flex-start">${ic('clip')} Joindre un fichier<input type="file" multiple hidden data-addfiles="${f.k}"></label></div>`);
    case 'subtasks': return wrap(`<div class="subtasks">${(v || []).map((s, i) => `<div class="st"><button type="button" class="check ${s.done ? 'on' : ''}" data-ed="stcheck" data-i="${i}"></button><input class="input" data-st="${i}" value="${esc(s.title)}"><button class="iconbtn" data-ed="strm" data-i="${i}">${ic('x')}</button></div>`).join('')}
      <input class="inline-add" placeholder="+ Ajouter une sous-tâche (Entrée)" data-stadd="1"></div>`);
    case 'frames': return wrap(`<div class="frames-edit">${(v || []).map((s, i) => `<div class="frame-row">
        <div class="frame-top"><span class="step-num">${i + 1}</span>
          <select class="input" data-frame="${i}" data-fk="format">${App.STORY_FORMATS.map(x => `<option value="${x.id}" ${x.id === s.format ? 'selected' : ''}>${esc(x.label)}</option>`).join('')}</select>
          <span class="step-acts"><button type="button" class="iconbtn" data-ed="frameMove" data-i="${i}" data-dir="-1" ${i === 0 ? 'disabled' : ''} title="Monter">↑</button>
          <button type="button" class="iconbtn" data-ed="frameMove" data-i="${i}" data-dir="1" ${i === v.length - 1 ? 'disabled' : ''} title="Descendre">↓</button>
          <button type="button" class="iconbtn" data-ed="frameRm" data-i="${i}" title="Retirer">${ic('x')}</button></span></div>
        <input class="input" data-frame="${i}" data-fk="shoot" value="${esc(s.shoot || '')}" placeholder="Ce que je filme ou photographie">
        <textarea class="input" rows="2" data-frame="${i}" data-fk="text" placeholder="Texte à écrire dans Instagram (vide = sans texte)">${esc(s.text || '')}</textarea>
        <input class="input" data-frame="${i}" data-fk="sticker" value="${esc(s.sticker || '')}" placeholder="Sticker : sondage, question, curseur… (facultatif)"></div>`).join('')}
      <button type="button" class="btn sm" data-ed="frameAdd" style="align-self:flex-start">${ic('plus')} Ajouter un écran</button></div>`);
    case 'info': return `<div class="full">${f.html(d)}</div>`;
    case 'check': return `<div class="field full"><label class="checkline" style="color:var(--ink-2);font-size:13px"><input type="checkbox" data-k="${f.k}" ${v ? 'checked' : ''}> ${esc(L)}</label></div>`;
    case 'steps': return wrap(`<div class="steps-edit">${(v || []).map((s, i) => `<div class="step-row" style="--c:${App.stepType(s.type).color}">
        <span class="step-num">${i + 1}</span>
        <select class="input" data-step="${i}" data-sk="type">${App.STEP_TYPES.map(t => `<option value="${t.id}" ${t.id === s.type ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}</select>
        <input class="input" data-step="${i}" data-sk="name" value="${esc(s.name || '')}" placeholder="Nom de l’étape">
        <input class="input" data-step="${i}" data-sk="url" value="${esc(s.url || '')}" placeholder="https://… (lien de la page)">
        <span class="step-acts">${s.url ? `<a class="iconbtn" href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener" title="Ouvrir la page">${ic('link')}</a>` : ''}
        <button type="button" class="iconbtn" data-ed="stepMove" data-i="${i}" data-dir="-1" ${i === 0 ? 'disabled' : ''} title="Monter">↑</button>
        <button type="button" class="iconbtn" data-ed="stepMove" data-i="${i}" data-dir="1" ${i === v.length - 1 ? 'disabled' : ''} title="Descendre">↓</button>
        <button type="button" class="iconbtn" data-ed="stepRm" data-i="${i}" title="Retirer">${ic('x')}</button></span></div>`).join('')}
      <button type="button" class="btn sm" data-ed="stepAdd" style="align-self:flex-start">${ic('plus')} Ajouter une étape</button></div>`);
    case 'visitors': {
      const fu = App.get('funnels', d.funnelId);
      if (!fu || !(fu.steps || []).length) return wrap('<div class="small muted">Choisis un tunnel qui a des étapes.</div>');
      d.visitors = d.visitors || {};
      return wrap(`<div class="vis-grid">${fu.steps.map(s => `<label class="vis-cell" style="--c:${App.stepType(s.type).color}"><span>${esc(s.name || App.stepType(s.type).label)}</span><input class="input" type="number" min="0" data-vis="${s.id}" value="${d.visitors[s.id] ?? ''}" placeholder="0"></label>`).join('')}</div>`);
    }
    case 'promos': return wrap(`<div class="steps-edit">${(v || []).map((p, i) => `<div class="promo-row">
        <input class="input" data-promo="${i}" data-pk="code" value="${esc(p.code || '')}" placeholder="CODE">
        <input class="input" type="number" min="0" data-promo="${i}" data-pk="uses" value="${p.uses ?? ''}" placeholder="Utilisations">
        <input class="input" type="number" step="0.01" data-promo="${i}" data-pk="revenue" value="${p.revenue ?? ''}" placeholder="CA (€)">
        <button type="button" class="iconbtn" data-ed="promoRm" data-i="${i}">${ic('x')}</button></div>`).join('')}
      <button type="button" class="btn sm" data-ed="promoAdd" style="align-self:flex-start">${ic('plus')} Ajouter un code promo</button></div>`);
  }
  return '';
}

function bindEditor(d) {
  const ed = App.ed, dr = ed.draft;
  d.querySelectorAll('[data-k]').forEach(el => {
    const h = () => {
      let v = el.type === 'checkbox' ? el.checked : el.value;
      if (el.dataset.num) v = v === '' ? null : +v;
      if (el.dataset.week && v) v = D.weekStart(v);
      dr[el.dataset.k] = v;
      if (el.dataset.rr) onRerender(el.dataset.k);
    };
    el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', h);
    if (el.dataset.week) el.addEventListener('change', () => { el.value = dr[el.dataset.k] || ''; });
  });
  d.querySelectorAll('[data-file][data-fname]').forEach(async a => { const m = await App.fileMeta(a.dataset.file); if (m) { a.textContent = `${m.name} · ${Math.round(m.size / 1024)} Ko`; a.download = m.name; } });
  d.addEventListener('click', onEdClick);
  d.querySelectorAll('[data-cover]').forEach(inp => inp.addEventListener('change', async () => {
    const f = inp.files[0]; if (!f) return; const rec = await App.saveFile(f, { maxSide: 1200 }); dr[inp.dataset.cover] = rec.id;
    if (App.ed.coll === 'companies' && inp.dataset.cover === 'logo') await logoColors(dr, true);
    App.renderEditor();
  }));
  d.querySelectorAll('[data-shot]').forEach(inp => inp.addEventListener('change', async () => {
    const file = inp.files[0]; if (!file) return;
    try { const p = await App.brand.fromImageFile(file); if (p) usePalette(dr, p, 'Capture'); else App.toast('Aucune couleur trouvée sur cette image'); } catch (e) { App.toast('Impossible de lire cette image'); }
    App.renderEditor();
  }));
  d.querySelectorAll('[data-brandurl]').forEach(inp => inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); siteColors(dr); } }));
  d.querySelectorAll('[data-colorpick]').forEach(inp => inp.addEventListener('change', () => { dr[inp.dataset.colorpick] = inp.value; delete dr.defaultTheme; App.renderEditor(); }));
  d.querySelectorAll('[data-c2pick]').forEach(inp => inp.addEventListener('change', () => { const l = App.brand.colors2(dr); if (!l.some(x => x.toLowerCase() === inp.value.toLowerCase())) l.push(inp.value); setColors2(dr, l); App.renderEditor(); }));
  d.querySelectorAll('[data-addfiles]').forEach(inp => inp.addEventListener('change', async () => {
    const k = inp.dataset.addfiles; dr[k] = dr[k] || [];
    for (const f of inp.files) { if (f.size > 200 * 1024 * 1024) { App.toast(`${f.name} est trop volumineux (200 Mo max)`); continue; } const rec = await App.saveFile(f); dr[k].push(rec.id); }
    App.renderEditor();
  }));
  d.querySelectorAll('[data-step]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
    const s = dr.steps[+el.dataset.step], k = el.dataset.sk, old = s.type;
    s[k] = el.value;
    if (k === 'type' && (!s.name || s.name === App.stepType(old).label)) { s.name = App.stepType(s.type).label; App.renderEditor(); }
    if (k === 'type') App.renderEditor();
  }));
  d.querySelectorAll('[data-frame]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => { dr.frames[+el.dataset.frame][el.dataset.fk] = el.value; }));
  d.querySelectorAll('[data-vis]').forEach(el => el.addEventListener('input', () => { dr.visitors = dr.visitors || {}; dr.visitors[el.dataset.vis] = el.value === '' ? null : +el.value; }));
  d.querySelectorAll('[data-promo]').forEach(el => el.addEventListener('input', () => { const p = dr.promos[+el.dataset.promo]; p[el.dataset.pk] = el.dataset.pk === 'code' ? el.value : (el.value === '' ? null : +el.value); }));
  d.querySelectorAll('[data-st]').forEach(inp => inp.addEventListener('input', () => { dr.subtasks[+inp.dataset.st].title = inp.value; }));
  const sa = d.querySelector('[data-stadd]');
  if (sa) sa.addEventListener('keydown', e => { if (e.key === 'Enter' && sa.value.trim()) { e.preventDefault(); dr.subtasks = dr.subtasks || []; dr.subtasks.push({ title: sa.value.trim(), done: false }); App.renderEditor(); const n = $('.drawer [data-stadd]'); n && n.focus(); } });
  d.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); App.saveEditor(); } });
}
/* Couleurs secondaires (8 au plus) ; color2 garde la première pour la compatibilité */
function setColors2(dr, list) { dr.colors2 = list.slice(0, 8); dr.color2 = dr.colors2[0] || ''; if (list.length) delete dr.defaultTheme; }
/* Reprend les couleurs du logo de l'entreprise */
/* Applique une palette trouvée (logo, site, capture) à la fiche */
function usePalette(dr, p, src) {
  delete dr.defaultTheme; dr.palette = p.palette; dr.color = p.color || dr.color; setColors2(dr, p.colors2 || (p.color2 ? [p.color2] : []));
  App.toast(p.neutral ? `${src} sans couleur vive : sa teinte principale a été reprise` : `${p.palette.length} couleur${p.palette.length > 1 ? 's' : ''} récupérée${p.palette.length > 1 ? 's' : ''} (${src.toLowerCase()}), tu peux les ajuster`);
}
async function logoColors(dr, quiet) {
  try {
    const p = await App.brand.fromLogo(dr.logo);
    if (!p) { if (!quiet) App.toast('Aucune couleur trouvée dans ce logo'); return; }
    if (quiet && dr.palette && dr.palette.length) return; // une palette du site existe déjà : on ne l'écrase pas
    usePalette(dr, p, 'Logo');
  } catch (e) { if (!quiet) App.toast('Impossible de lire ce logo'); }
}
async function siteColors(dr) {
  const inp = document.querySelector('.drawer [data-brandurl]'), url = inp ? inp.value.trim() : '';
  if (!url) { App.toast('Indique l’adresse de ton site'); inp && inp.focus(); return; }
  const btn = document.querySelector('.drawer [data-ed="siteColors"]'); if (btn) { btn.disabled = true; btn.textContent = 'Lecture du site…'; }
  try { const p = await App.brand.fromSite(url); if (!dr.website) dr.website = url; usePalette(dr, p, 'Site'); }
  catch (e) { App.toast(e.message || 'Impossible de lire ce site'); }
  App.renderEditor();
}
function onRerender(k) {
  const dr = App.ed.draft;
  if (k === 'funnelId' && App.ed.coll === 'funnelStats') { const fu = App.get('funnels', dr.funnelId); if (fu) dr.companyId = fu.companyId; dr.visitors = {}; }
  if (k === 'companyId' || k === 'kind' || k === 'type') { dr.category = ''; if (k === 'companyId' && App.ed.coll === 'stories') dr.highlight = ''; const kind = { tasks: 'task', posts: 'post', scripts: 'script', stories: 'story', projects: 'project', funnels: 'funnel' }[App.ed.coll]; if (kind && k === 'companyId') { const l = App.statusList(kind, dr.companyId); if (!l.find(s => s.id === dr.status)) dr.status = (l[0] || {}).id; } }
  if (k === 'kind' && dr.kind === 'event') { dr.sched = 'day'; dr.date = dr.date || D.today(); }
  if (k === 'sched') { const td = D.today(); if (dr.sched === 'day' && !dr.date) dr.date = td; if (dr.sched === 'week' && !dr.week) dr.week = D.weekStart(td); if (dr.sched === 'month' && !dr.month) dr.month = td.slice(0, 7); }
  if (k === 'repeat' && dr.repeat && dr.repeat !== 'none' && dr.date && (!dr.repeatUntil || dr.repeatUntil <= dr.date)) dr.repeatUntil = App.repeatDefaultEnd(dr);
  if (k === 'period') dr.periodValue = dr.period === 'year' ? D.today().slice(0, 4) : D.today().slice(0, 7);
  App.renderEditor();
}
function onEdClick(e) {
  const dr = App.ed && App.ed.draft; if (!dr) return;
  const seg = e.target.closest('[data-seg]'); if (seg) { dr[seg.dataset.seg] = seg.dataset.v; onRerender(seg.dataset.seg); return; }
  const col = e.target.closest('[data-color]'); if (col) { dr[col.dataset.color] = col.dataset.v; delete dr.defaultTheme; App.renderEditor(); return; }
  /* Couleurs secondaires multiples */
  const c2b = e.target.closest('[data-c2]'); if (c2b) { const h = c2b.dataset.c2, l = App.brand.colors2(dr), i = l.findIndex(x => x.toLowerCase() === h.toLowerCase()); if (i >= 0) l.splice(i, 1); else l.push(h); setColors2(dr, l); App.renderEditor(); return; }
  const c2r = e.target.closest('[data-c2rm]'); if (c2r) { const l = App.brand.colors2(dr); l.splice(+c2r.dataset.c2rm, 1); setColors2(dr, l); App.renderEditor(); return; }
  if (e.target.closest('[data-c2auto]')) { setColors2(dr, []); App.renderEditor(); return; }
  const b = e.target.closest('[data-ed]'); if (!b) return;
  const a = b.dataset.ed;
  if (a === 'logoColors') { logoColors(dr).then(() => App.renderEditor()); return; }
  if (a === 'siteColors') { siteColors(dr); return; }
  if (a === 'palClear') { dr.palette = []; App.renderEditor(); return; }
  /* Retour aux couleurs claires par défaut de l'appli (enregistré avec la fiche) */
  if (a === 'brandReset') { dr.palette = []; setColors2(dr, []); if (!App.COMPANY_COLORS.includes(dr.color)) dr.color = App.COMPANY_COLORS[(dr.order || 0) % App.COMPANY_COLORS.length]; dr.defaultTheme = true; App.renderEditor(); App.toast('Couleurs par défaut rétablies : enregistre la fiche pour valider'); return; }
  if (a === 'close') App.closeEditor();
  if (a === 'cancel') App.closeEditor(true);
  if (a === 'save') App.saveEditor();
  if (a === 'delete') { const { coll } = App.ed; App.closeEditor(true); if (coll === 'companies') App.deleteCompany(dr.id); else App.trash(coll, dr.id); }
  if (a === 'rmcover') { dr[b.dataset.k] = null; App.renderEditor(); }
  if (a === 'rmfile') { dr[b.dataset.k] = dr[b.dataset.k].filter(x => x !== b.dataset.id); App.renderEditor(); }
  if (a === 'stcheck') { dr.subtasks[+b.dataset.i].done = !dr.subtasks[+b.dataset.i].done; App.renderEditor(); }
  if (a === 'strm') { dr.subtasks.splice(+b.dataset.i, 1); App.renderEditor(); }
  if (a === 'stepAdd') { dr.steps = dr.steps || []; const last = dr.steps[dr.steps.length - 1]; const t = !last ? 'vente' : ({ capture: 'vente', vente: 'paiement', paiement: 'upsell', upsell: 'merci', downsell: 'merci', merci: 'telechargement' }[last.type] || 'autre'); dr.steps.push({ id: uid(), type: t, name: App.stepType(t).label, url: '' }); App.renderEditor(); }
  if (a === 'stepRm') { dr.steps.splice(+b.dataset.i, 1); App.renderEditor(); }
  if (a === 'stepMove') { const i = +b.dataset.i, j = i + +b.dataset.dir; if (j >= 0 && j < dr.steps.length) { [dr.steps[i], dr.steps[j]] = [dr.steps[j], dr.steps[i]]; App.renderEditor(); } }
  if (a === 'frameAdd') { dr.frames = dr.frames || []; dr.frames.push({ format: dr.frames.length ? 'photo' : 'video', shoot: '', text: '', sticker: '' }); App.renderEditor(); const l = $$('.drawer [data-fk="shoot"]').pop(); l && l.focus(); }
  if (a === 'frameRm') { dr.frames.splice(+b.dataset.i, 1); App.renderEditor(); }
  if (a === 'frameMove') { const i = +b.dataset.i, j = i + +b.dataset.dir; if (j >= 0 && j < dr.frames.length) { [dr.frames[i], dr.frames[j]] = [dr.frames[j], dr.frames[i]]; App.renderEditor(); } }
  if (a === 'promoAdd') { dr.promos = dr.promos || []; dr.promos.push({ code: '', uses: null, revenue: null }); App.renderEditor(); }
  if (a === 'promoRm') { dr.promos.splice(+b.dataset.i, 1); App.renderEditor(); }
  if (App.edActions[a]) App.edActions[a](dr, b);
}

App.saveEditor = ({ keepOpen } = {}) => {
  const ed = App.ed; if (!ed) return null;
  const sch = App.SCHEMAS[ed.coll], dr = ed.draft, tk = sch.titleKey;
  if (ed.coll === 'notes' && !dr.title && !dr.body) { App.toast('La note est vide'); return null; }
  if (ed.coll === 'funnelStats') {
    const fu = App.get('funnels', dr.funnelId); if (!fu) { App.toast('Choisis un tunnel'); return null; }
    if (!dr.date) { App.toast('Indique une date'); return null; }
    dr.companyId = fu.companyId;
  }
  if (!sch.optionalTitle && ed.coll !== 'notes' && ed.coll !== 'transactions' && !String(dr[tk] || '').trim()) { App.toast('Ajoute un titre'); $('.drawer .title-input') && $('.drawer .title-input').focus(); return null; }
  if (ed.coll === 'transactions' && !(+dr.amount)) { App.toast('Indique un montant'); return null; }
  if (ed.coll === 'transactions' && !dr.label) dr.label = App.TX_TYPES[dr.type].label;
  if (ed.coll === 'tasks') {
    if (App.isDone(dr) && !dr.doneAt) dr.doneAt = Date.now();
    if (!App.isDone(dr)) delete dr.doneAt;
  }
  if (ed.coll === 'tasks' && dr.repeat && dr.repeat !== 'none' && !dr.seriesId) {
    if (!isDated(dr)) { delete dr.repeat; delete dr.repeatUntil; }
    else if (!dr.repeatUntil || dr.repeatUntil <= dr.date) { App.toast('Choisis jusqu’à quand répéter'); return null; }
  }
  const saved = App.put(ed.coll, dr);
  if (ed.coll === 'tasks' && saved.repeat && saved.repeat !== 'none' && !saved.seriesId && isDated(saved)) App.makeSeries(saved);
  if (App.afterSave[ed.coll]) App.afterSave[ed.coll](saved);
  if (ed.coll !== 'companies' && dr.companyId) { App.prefs.lastCompany = dr.companyId; App.savePrefs(); }
  if (ed.isNew) App.toast(`${sch.label(dr)} enregistré${['tasks', 'posts', 'notes', 'transactions'].includes(ed.coll) && !(ed.coll === 'tasks' && dr.kind === 'event') && ed.coll !== 'transactions' ? 'e' : ''}`);
  if (keepOpen) { ed.isNew = false; ed.orig = JSON.stringify(dr); App.renderEditor(); } else { App.closeEditor(true); if (ed.isNew && ed.coll === 'projects') location.hash = '#/project?id=' + saved.id; }
  return saved;
};
/* Fermer : enregistre automatiquement les modifications d'un élément existant */
App.closeEditor = (discard) => {
  const ed = App.ed;
  if (ed && !discard && JSON.stringify(ed.draft) !== ed.orig) {
    const tk = App.SCHEMAS[ed.coll].titleKey;
    if (!ed.isNew || ed.draft[tk] || ed.draft.body) { if (App.saveEditor()) return; else return; }
  }
  App.ed = null; $$('.drawer, .drawer ~ .overlay, body > .overlay:not(.modal-overlay)').forEach(x => x.remove());
};

/* ---------- Actions spécifiques à chaque fiche ---------- */
App.edActions = {};
App.editorActions = (coll, d, isNew) => {
  const r = { top: '', foot: '' };
  if (d.auto && (coll === 'funnelStats' || coll === 'transactions')) r.top = `<div class="note-box" style="margin-top:8px">${ic('later')} Importé automatiquement par le collecteur : cet élément est recalculé à chaque collecte. Pour le corriger, modifie plutôt sa source (tunnel, compte relié, mots-clés).</div>`;
  if (d.auto && coll === 'campaigns') r.top = `<div class="note-box" style="margin-top:8px">${ic('later')} Campagne Meta importée automatiquement : coût et dates se mettent à jour seuls. Tu peux choisir son tunnel, son code promo et ses notes.</div>`;
  if (coll === 'tasks' && !isNew && d.kind !== 'event') r.foot = `<button class="btn" data-ed="postpone">${ic('later')} Reporter</button>`;
  if (coll === 'scripts') r.foot = `<button class="btn" data-ed="scriptToPost">${ic('film')} Créer la publication</button>`;
  if (coll === 'posts' && !isNew) r.foot = `<button class="btn" data-ed="postTask">${ic('check')} Ajouter une tâche liée</button>`;
  if (coll === 'notes' && !isNew) r.foot = `<button class="btn" data-ed="convertNote">${ic('arrow')} Transformer en…</button>`;
  if (coll === 'funnels' && !isNew) r.foot = `<button class="btn" data-ed="addStats">${ic('plus')} Saisir des statistiques</button><button class="btn" data-ed="addCampaign">${ic('target')} Campagne</button>`;
  if (coll === 'goals' && !isNew) { const p = App.goalProgress(d); r.top = `<div style="margin-top:8px"><div class="progress"><i style="width:${p.ratio * 100}%"></i></div><div class="small muted" style="margin-top:4px">${fmtGoal(d, p.cur)} / ${fmtGoal(d, p.target)}</div></div>`; }
  return r;
};
const fmtGoal = (g, n) => g.metric === 'revenue' ? eur(n) : `${Math.round(n * 100) / 100}${g.unit ? ' ' + esc(g.unit) : ''}`;
App.fmtGoal = fmtGoal;
App.edActions.postpone = (d, b) => { const t = App.get('tasks', d.id); if (!t) return; App.menu(b, App.postponeItems(t, () => { App.ed.draft = clone(t); App.ed.orig = JSON.stringify(t); App.renderEditor(); })); };
App.edActions.scriptToPost = d => {
  if (!String(d.title || '').trim()) { App.toast('Donne un titre au script'); return; }
  const s = App.saveEditor({ keepOpen: true }); if (!s) return;
  const existing = App.list('posts', p => p.scriptId === s.id)[0];
  if (existing) { App.edit('posts', existing); return; }
  const caption = [s.hook, s.cta].filter(Boolean).join('\n\n');
  App.edit('posts', { companyId: s.companyId, title: s.title, network: s.network, category: s.category, caption, description: s.concept || '', notes: s.notes || '', scriptId: s.id, date: D.today() }, { isNew: true });
  App.toast('Publication pré-remplie depuis le script : choisis sa date');
};
App.edActions.postTask = d => {
  App.saveEditor({ keepOpen: true });
  App.quickCreate('task', { companyId: d.companyId, postId: d.id, title: 'Préparer : ' + (d.title || ''), sched: d.date ? 'day' : 'none', date: d.date ? D.add(d.date, -1) : undefined, category: 'creation-de-contenu' });
};
App.edActions.convertNote = (d, b) => App.menu(b, App.convertItems(d));
App.edActions.openLinked = (d, b) => { const o = App.get(b.dataset.coll, b.dataset.id); if (o) { App.saveEditor({ keepOpen: true }); App.edit(b.dataset.coll, o); } };
App.edActions.addProjTask = (d, b) => {
  const inp = $('.drawer [data-projtask]'); const v = inp && inp.value.trim(); if (!v) return;
  if (App.ed.isNew) { if (!App.saveEditor({ keepOpen: true })) return; }
  App.put('tasks', { kind: 'task', title: v, companyId: d.companyId, projectId: d.id, sched: 'none', priority: 'mid', status: App.openStatus(d.companyId) });
  App.renderEditor(); const n = $('.drawer [data-projtask]'); n && n.focus();
};
App.edActions.projToggle = (d, b) => { const t = App.get('tasks', b.dataset.id); if (t) { App.toggleTask(t); App.renderEditor(); } };

App.postLinks = d => {
  const parts = [];
  if (d.scriptId) { const s = App.get('scripts', d.scriptId); if (s && !s.deletedAt) parts.push(`<button class="btn sm" data-ed="openLinked" data-coll="scripts" data-id="${s.id}">${ic('script')} Script : ${esc(s.title)}</button>`); }
  const tasks = d.id ? App.list('tasks', t => t.postId === d.id) : [];
  tasks.forEach(t => parts.push(`<button class="btn sm" data-ed="openLinked" data-coll="tasks" data-id="${t.id}">${App.isDone(t) ? '✓' : ic('check')} ${esc(t.title)}</button>`));
  return parts.length ? `<div class="field"><label>Éléments liés</label><div style="display:flex;gap:6px;flex-wrap:wrap">${parts.join('')}</div></div>` : '';
};
App.igStatsBlock = d => {
  const s = d.igStats; if (!s) return '';
  const k = (n, l) => `<div><b>${App.num(n)}</b><span>${l}</span></div>`;
  return `<div class="field"><label>Statistiques ${d.ytId ? 'YouTube' : 'Instagram'} ${d.igPermalink ? `· <a href="${esc(safeUrl(d.igPermalink))}" target="_blank" rel="noopener">voir ${d.ytId ? 'la vidéo' : 'la publication'}</a>` : ''}</label>
    <div class="mini-kpis">${[['views', 'vues'], ['reach', 'comptes touchés'], ['likes', 'j’aime'], ['comments', 'commentaires'], ['saved', 'enregistrements'], ['shares', 'partages']].filter(([x]) => s[x] != null).map(([x, l]) => k(s[x], l)).join('')}</div></div>`;
};
App.scriptLinks = d => {
  const posts = d.id ? App.list('posts', p => p.scriptId === d.id) : [];
  return posts.length ? `<div class="field"><label>Publication liée</label><div style="display:flex;gap:6px;flex-wrap:wrap">${posts.map(p => `<button class="btn sm" data-ed="openLinked" data-coll="posts" data-id="${p.id}">${ic('film')} ${esc(p.title)} · ${esc(D.fmt(p.date))}</button>`).join('')}</div></div>` : '';
};
App.projectTaskBlock = d => {
  const ts = d.id ? App.sortTasks(App.list('tasks', t => t.projectId === d.id)) : [];
  const pr = d.id ? App.projectProgress(d) : null;
  return `<div class="field"><label>Tâches du projet${pr !== null ? ` · ${Math.round(pr * 100)} %` : ''}</label>
    ${pr !== null ? `<div class="progress" style="margin-bottom:6px"><i style="width:${pr * 100}%"></i></div>` : ''}
    <div class="rows">${ts.map(t => `<div class="row ${App.isDone(t) ? 'done' : ''}" style="min-height:34px;padding:5px 2px"><button class="check ${App.isDone(t) ? 'on' : ''}" data-ed="projToggle" data-id="${t.id}"></button><div class="grow"><div class="title" data-ed="openLinked" data-coll="tasks" data-id="${t.id}">${esc(t.title)}</div></div><span class="small muted">${esc(t.sched !== 'none' ? App.schedLabel(t) : '')}</span></div>`).join('')}</div>
    <div style="display:flex;gap:6px"><input class="inline-add" data-projtask="1" placeholder="+ Ajouter une tâche au projet" style="flex:1" onkeydown="if(event.key==='Enter'){event.preventDefault();App.edActions.addProjTask(App.ed.draft)}"><button class="btn sm" data-ed="addProjTask">Ajouter</button></div></div>`;
};

/* Transformer une note (boîte de réception) en autre chose, sans ressaisie */
App.convertItems = n => {
  const title = n.title || (n.body || '').split('\n')[0].slice(0, 90);
  const body = n.title ? (n.body || '') : (n.body || '').split('\n').slice(1).join('\n').trim();
  const base = { companyId: n.companyId, files: (n.files || []).slice() };
  const done = (coll, obj) => {
    const note = App.get('notes', n.id); if (note) { note.processed = true; note.convertedTo = coll; App.put('notes', note, { silent: true }); }
    App.closeEditor(true);
    App.edit(coll, obj, { isNew: true }); App.render();
  };
  const link = n.link ? '\n' + n.link : '';
  return [
    { label: 'Tâche', icon: ic('check'), fn: () => done('tasks', Object.assign({ kind: 'task', title, description: body + link, sched: 'none', priority: 'mid' }, base)) },
    { label: 'Projet', icon: ic('folder'), fn: () => done('projects', Object.assign({ name: title, description: body + link, startDate: D.today(), priority: 'mid' }, base)) },
    { label: 'Script vidéo', icon: ic('script'), fn: () => done('scripts', Object.assign({ title, concept: body + link }, base)) },
    { label: 'Publication', icon: ic('film'), fn: () => done('posts', Object.assign({ title, description: body + link, date: D.today() }, base)) },
    { label: 'Rendez-vous', icon: ic('clock'), fn: () => done('tasks', Object.assign({ kind: 'event', title, description: body + link, sched: 'day', date: D.today(), priority: 'mid' }, base)) },
  ];
};

/* ---------- Répétitions : bloc d'info et actions sur les occurrences suivantes ---------- */
const seriesNext = d => App.series(d.seriesId).filter(t => t.id !== d.id && (t.date || '') > (d.date || ''));
App.seriesBlock = d => {
  const all = App.series(d.seriesId), i = all.findIndex(t => t.id === d.id), next = seriesNext(d);
  const what = App.repeatLabel(d.repeat);
  return `<div class="note-box series-box">${ic('later')}<div class="grow">
    <div><b>Répété${what ? ' ' + esc(what) : ''}</b> · ${i + 1}<span class="muted"> sur ${all.length}</span></div>
    <div class="small muted">Tes changements ne concernent que ce jour-ci${next.length ? ', sauf si tu les appliques aux suivants' : ''}.</div>
    ${next.length ? `<div class="series-acts"><button type="button" class="btn sm" data-ed="seriesApply">${ic('check')} Appliquer aux ${next.length} suivant${next.length > 1 ? 's' : ''}</button><button type="button" class="btn sm" data-ed="seriesDel">${ic('x')} Supprimer les suivants</button></div>` : '<div class="small muted">C’est la dernière répétition.</div>'}
  </div></div>`;
};
const SERIES_KEYS = ['title', 'kind', 'time', 'duration', 'description', 'category', 'priority', 'companyId', 'projectId', 'postId'];
App.edActions.seriesApply = d => {
  const s = App.saveEditor({ keepOpen: true }); if (!s) return;
  const next = seriesNext(s).filter(t => !App.isDone(t));
  next.forEach(t => {
    SERIES_KEYS.forEach(k => { if (s[k] === undefined || s[k] === '') delete t[k]; else t[k] = clone(s[k]); });
    t.subtasks = (s.subtasks || []).map(x => ({ title: x.title, done: false }));
    App.put('tasks', t, { silent: true });
  });
  App.render(); App.renderEditor();
  App.toast(`${next.length} répétition${next.length > 1 ? 's' : ''} mise${next.length > 1 ? 's' : ''} à jour`);
};
App.edActions.seriesDel = async d => {
  const next = seriesNext(d); if (!next.length) return;
  if (!await App.confirm(`Supprimer les ${next.length} répétitions après celle-ci ? Elles iront dans la corbeille.`, { ok: 'Supprimer', danger: 1 })) return;
  const at = Date.now();
  next.forEach(t => { t.deletedAt = at; App.put('tasks', t, { silent: true }); });
  App.render(); App.renderEditor();
  App.toast(`${next.length} répétition${next.length > 1 ? 's' : ''} supprimée${next.length > 1 ? 's' : ''}`, { label: 'Annuler', fn: () => { next.forEach(t => { delete t.deletedAt; App.put('tasks', t, { silent: true }); }); App.render(); if (App.ed) App.renderEditor(); } });
};
