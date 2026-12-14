/* Bibliothèque de scripts vidéo : liste aérée, rangée par mois, et page dédiée de chaque script */
'use strict';
App.state.sf = { q: '', status: '', category: '', network: '', month: '', origin: '' };

/* Mois d'un script : celui de sa publication liée, sinon le mois choisi dans sa fiche */
App.scriptMonth = s => { const p = App.list('posts', x => x.scriptId === s.id && x.date).sort((a, b) => a.date.localeCompare(b.date))[0]; return p ? p.date.slice(0, 7) : (s.month || ''); };
const scriptPost = s => App.list('posts', x => x.scriptId === s.id).sort((a, b) => (a.date || '9').localeCompare(b.date || '9'))[0];
const postDate = s => (App.list('posts', x => x.scriptId === s.id && x.date).map(x => x.date).sort()[0]) || '9999';
App.monthOpts = months => [...new Set(months.filter(Boolean))].sort().map(m => ({ id: m, label: App.cap(D.month(m + '-01')) }));
const dayBadge = d => d ? `<span class="dbadge"><b>${D.parse(d).getDate()}</b><span>${esc(D.fmt(d, { month: 'short' }).replace('.', ''))}</span></span>` : `<span class="dbadge empty">${ic('script')}</span>`;

/* Ligne de script (Scripts vidéo et Veille) */
App.scriptRow = s => {
  const st = App.status('script', s), cat = App.cat('script', s), p = scriptPost(s);
  return `<div class="srow" data-act="edit" data-coll="scripts" data-id="${s.id}">
    ${dayBadge(p && p.date)}
    <div class="grow"><div class="srow-title">${App.cdot(s.companyId)} ${esc(s.title || 'Sans titre')}</div>${s.hook || s.concept ? `<div class="srow-sub">${esc(s.hook || s.concept)}</div>` : ''}</div>
    <div class="srow-tags">${cat ? App.tag(cat).replace('class="tag"', 'class="tag cat"') : ''}${App.tag(st).replace('class="tag"', 'class="tag st"')}</div></div>`;
};

App.views.scripts = {
  render() {
    const f = App.state.sf, q = norm(f.q);
    const all = App.list('scripts');
    const list = all.filter(s => (!f.status || s.status === f.status) && (!f.category || s.category === f.category) && (!f.network || s.network === f.network) && (!f.origin || s.veilleId)
      && (!f.month || (f.month === 'none' ? !App.scriptMonth(s) : App.scriptMonth(s) === f.month))
      && (!q || [s.title, s.concept, s.hook, s.script, s.notes, s.cta].some(x => norm(x).includes(q))));
    const months = App.monthOpts(all.map(App.scriptMonth));
    if (all.some(s => !App.scriptMonth(s))) months.push({ id: 'none', label: 'Sans mois' });
    const sel = (k, items, label) => `<select class="input sf-sel" data-change="sfSet" data-k="${k}"><option value="">${label}</option>${items.map(x => `<option value="${x.id}" ${f[k] === x.id ? 'selected' : ''}>${esc(x.label)}</option>`).join('')}</select>`;
    /* Groupes par mois, du plus ancien au plus récent ; chaque script dans l'ordre de sa date de publication */
    const groups = new Map();
    list.forEach(s => { const m = App.scriptMonth(s) || 'none'; if (!groups.has(m)) groups.set(m, []); groups.get(m).push(s); });
    const keys = [...groups.keys()].sort((a, b) => (a === 'none') - (b === 'none') || a.localeCompare(b));
    const any = f.q || f.status || f.category || f.network || f.month || f.origin;
    return `
      <div class="page-head"><div><h1>Scripts vidéo</h1><div class="sub">Tes vidéos, mois par mois.</div></div>
        <button class="btn primary" data-act="newScript">${ic('plus')} Nouveau script</button></div>
      <div class="sf-bar">
        <input class="input" placeholder="Rechercher…" value="${esc(f.q)}" data-input="sfSearch" data-focuskey="sfSearch">
        ${sel('month', months, 'Tous les mois')}${sel('status', App.statusList('script'), 'Statut')}${sel('category', App.catList('script'), 'Catégorie')}${sel('network', App.networkList(), 'Réseau')}${sel('origin', [{ id: 'veille', label: 'Inspirés de la veille' }], 'Toutes les origines')}
      </div>
      ${list.length ? keys.map(m => {
        const arr = groups.get(m).sort((a, b) => postDate(a).localeCompare(postDate(b)) || (a.title || '').localeCompare(b.title || ''));
        return `<section class="sgroup"><h2>${m === 'none' ? 'Sans mois' : esc(App.cap(D.month(m + '-01')))}<span>${plural(arr.length, 'script')}</span></h2><div class="slist">${arr.map(App.scriptRow).join('')}</div></section>`;
      }).join('') : `<div class="empty-big"><h2>${any ? 'Aucun script ne correspond' : 'Aucun script pour l’instant'}</h2><p>Accroche, scènes, texte à l’écran, CTA : tout au même endroit.</p></div>`}`;
  },
};

/* ---------- Page dédiée d'un script : lecture claire, sans formulaire ---------- */
App.views.script = {
  render() {
    const s = App.get('scripts', App.pageId());
    if (!s || s.deletedAt) return `${App.backLink('#/scripts')}<div class="page-head"><h1>Script introuvable</h1></div>`;
    const st = App.status('script', s), nw = App.network(s), cat = App.cat('script', s), p = scriptPost(s), m = App.scriptMonth(s);
    const when = p && p.date ? 'Publication prévue le ' + D.fmt(p.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : m ? 'Prévu pour ' + D.month(m + '-01') : '';
    const sec = (label, v) => v ? `<section class="doc-sec"><h3>${label}</h3><div class="doc-text">${esc(v)}</div></section>` : '';
    const empty = !['concept', 'objective', 'hook', 'script', 'scenes', 'onScreen', 'cta', 'notes'].some(k => s[k]);
    return `${App.backLink('#/scripts')}
      <div class="doc">
        <div class="doc-meta">${App.tag(st)}${nw ? `<span><span class="dot" style="--c:${nw.color}"></span> ${esc(nw.label)}</span>` : ''}${cat ? App.tag(cat) : ''}</div>
        <h1 class="doc-title">${esc(s.title || 'Sans titre')}</h1>
        ${when ? `<div class="doc-when">${esc(when)}</div>` : ''}
        <div class="doc-actions"><button class="btn" data-act="editForm" data-coll="scripts" data-id="${s.id}">Modifier</button>
          ${p ? `<button class="btn ghost" data-act="edit" data-coll="posts" data-id="${p.id}">${ic('film')} Voir la vidéo</button>` : `<button class="btn ghost" data-act="scriptMakePost" data-id="${s.id}">${ic('film')} Créer la publication</button>`}</div>
        ${s.hook ? `<blockquote class="doc-hook">${esc(s.hook)}</blockquote>` : ''}
        ${sec('Concept', s.concept)}${sec('Objectif', s.objective)}${sec('Script', s.script)}${sec('Déroulement des scènes', s.scenes)}${(s.extraShots || []).length ? `<section class="doc-sec"><h3>Plans ajoutés au tournage</h3><div class="doc-text">${s.extraShots.map(x => '• ' + esc(x.text)).join('\n')}</div></section>` : ''}${sec('Texte à l’écran', s.onScreen)}${sec('Appel à l’action', s.cta)}${sec('Notes', s.notes)}
        ${(s.files || []).length ? `<section class="doc-sec"><h3>Fichiers joints</h3><a href="javascript:void 0" data-act="editForm" data-coll="scripts" data-id="${s.id}">${plural(s.files.length, 'fichier')} · ouvrir</a></section>` : ''}
        ${empty ? `<div class="empty">Ce script est encore vide. Clique sur « Modifier » pour l’écrire.</div>` : ''}
      </div>`;
  },
};
App.act.scriptMakePost = el => {
  const s = App.get('scripts', el.dataset.id); if (!s) return;
  const caption = [s.hook, s.cta].filter(Boolean).join('\n\n');
  App.edit('posts', { companyId: s.companyId, title: s.title, network: s.network, category: s.category, caption, description: s.concept || '', notes: s.notes || '', scriptId: s.id, date: s.month ? s.month + '-01' : D.today() }, { isNew: true });
  App.toast('Publication pré-remplie depuis le script : choisis sa date');
};
App.act.newScript = () => { const f = App.state.sf, extra = {}; if (f.network) extra.network = f.network; if (f.month && f.month !== 'none') extra.month = f.month; App.quickCreate('script', extra); };
App.act.sfSet = el => { App.state.sf[el.dataset.k] = el.value; App.render(); };
let sfT; App.act.sfSearch = el => { App.state.sf.q = el.value; clearTimeout(sfT); sfT = setTimeout(App.render, 180); };
