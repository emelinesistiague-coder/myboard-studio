/* Réseaux sociaux : filtres en menus déroulants, calendrier éditorial (gauche), grille Instagram (droite) */
'use strict';
App.state.cf = { networks: [], statuses: [], categories: [], months: [], mode: 'cal' };
App.state.contentDate = null;

const postMonth = p => p.date ? p.date.slice(0, 7) : 'none';
const cMatch = p => {
  const f = App.state.cf;
  return (!f.months.length || f.months.includes(postMonth(p))) && (!f.networks.length || f.networks.includes(p.network)) && (!f.statuses.length || f.statuses.includes(p.status)) && (!f.categories.length || f.categories.includes(p.category));
};

App.views.content = {
  render() {
    const f = App.state.cf, one = f.months.length === 1 && f.months[0] !== 'none' ? f.months[0] + '-01' : null, a = one || App.state.contentDate || D.today(), all = App.list('posts');
    const posts = all.filter(cMatch);
    const comps = App.scope() === 'all' ? App.companies() : [];
    const filters = filterBar(f, all, comps);
    const center = f.mode === 'cal' ? editorialCal(a, posts) : pipeline(posts);
    return `
      <div class="page-head"><div><h1>Réseaux sociaux</h1><div class="sub">Calendrier éditorial et aperçu de ton feed.</div></div>
        <div class="toolbar"><div class="seg"><button class="${f.mode === 'cal' ? 'on' : ''}" data-act="cfMode" data-v="cal">Calendrier</button><button class="${f.mode === 'list' ? 'on' : ''}" data-act="cfMode" data-v="list">Par statut</button></div>
        <button class="btn primary" data-act="newPost">${ic('plus')} Publication</button></div></div>
      <div class="studio"><div style="min-width:0">${filters}${center}</div>${igGrid()}</div>`;
  },
};

function editorialCal(a, posts) {
  const ms = D.monthStart(a), start = D.weekStart(ms), td = D.today(), m = ms.slice(5, 7);
  const weeks = D.diff(start, D.monthEnd(ms)) >= 35 ? 6 : 5;
  let cells = D.DOW.map(x => `<div class="dow">${x}</div>`).join('');
  for (let i = 0; i < weeks * 7; i++) {
    const d = D.add(start, i), list = posts.filter(p => p.date === d).sort((x, y) => (x.time || '').localeCompare(y.time || ''));
    cells += `<div class="day ${d.slice(5, 7) !== m ? 'out' : ''} ${d === td ? 'today' : ''}" data-drop="day|${d}">
      <div class="num"><b>${D.parse(d).getDate()}</b><button class="iconbtn add" data-act="newPost" data-d="${d}">${ic('plus')}</button></div>
      ${list.map(p => { const st = App.status('post', p), nw = App.network(p); return `<div class="cal-item" style="--c:${st.color}" draggable="true" data-drag="posts|${p.id}" data-act="edit" data-coll="posts" data-id="${p.id}" title="${esc((nw ? nw.label + ' · ' : '') + st.label)}">${nw ? `<span class="dot" style="--c:${nw.color};margin-right:4px"></span>` : ''}${App.scope() === 'all' ? App.cdot(p.companyId) + ' ' : ''}${esc(p.title || 'Sans titre')}</div>`; }).join('')}
    </div>`;
  }
  return `<div class="toolbar" style="margin-bottom:12px"><button class="btn icon ghost" data-act="cNav" data-dir="-1">${ic('left')}</button><button class="btn sm" data-act="cNav" data-dir="0">Ce mois</button><button class="btn icon ghost" data-act="cNav" data-dir="1">${ic('right')}</button><b style="font-family:var(--serif);font-size:18px;font-weight:500">${esc(App.cap(D.month(ms)))}</b>
    <span class="small muted" style="margin-left:auto">${plural(posts.filter(p => p.date >= ms && p.date <= D.monthEnd(ms)).length, 'publication')} ce mois</span></div>
    <div class="cal">${cells}</div>
    ${unscheduled(posts)}`;
}
function unscheduled(posts) {
  const list = posts.filter(p => !p.date);
  return list.length ? `<div class="card" style="margin-top:14px"><div class="card-head"><h3>Sans date</h3></div><div class="rows">${list.map(p => `<div class="row" draggable="true" data-drag="posts|${p.id}"><div class="grow"><div class="title" data-act="edit" data-coll="posts" data-id="${p.id}">${esc(p.title)}</div></div>${App.tag(App.status('post', p))}</div>`).join('')}</div></div>` : '';
}
function pipeline(posts) {
  const sts = App.statusList('post').filter(s => !App.state.cf.statuses.length || App.state.cf.statuses.includes(s.id));
  return `<div class="pipeline">${sts.map(s => {
    const list = posts.filter(p => p.status === s.id).sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
    return `<div class="board-col" data-drop="poststatus|${s.id}"><div class="head">${App.tag(s)}<span class="small muted">${list.length}</span></div>
      ${list.map(p => { const nw = App.network(p); return `<div class="icard" draggable="true" data-drag="posts|${p.id}" data-act="edit" data-coll="posts" data-id="${p.id}" style="padding:12px;gap:4px">
        ${p.cover ? `<img data-file="${p.cover}" alt="" style="width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:8px">` : ''}
        <b style="font-weight:500">${App.cdot(p.companyId)} ${esc(p.title || 'Sans titre')}</b><div class="small muted">${p.date ? esc(D.fmt(p.date, { weekday: 'short', day: 'numeric', month: 'short' })) : 'Sans date'}${nw ? ' · ' + esc(nw.label) : ''}</div></div>`; }).join('')}
    </div>`;
  }).join('')}</div>`;
}
/* Aperçu de la grille Instagram : du plus récent (en haut) au plus ancien */
function igGrid() {
  const ig = App.networkList().find(n => norm(n.label).includes('instagram'));
  const scopeC = App.scope() !== 'all' ? App.company(App.scope()) : null;
  const posts = ig ? App.list('posts', p => p.network === ig.id && p.date).sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || ''))) : [];
  const td = D.today();
  return `<div class="ig card" style="padding:16px">
    <div class="ig-head">${scopeC ? App.avatar(scopeC, 'lg') : `<span class="avatar lg" style="--c:var(--ink)">${ic('grid')}</span>`}<div><b>${esc(scopeC ? scopeC.name : 'Toutes les entreprises')}</b><div class="small muted">Aperçu du feed Instagram · ${posts.filter(p => p.date > td).length} à venir</div>${igFollowers()}</div></div>
    ${posts.length ? `<div class="ig-grid">${posts.slice(0, 30).map(p => {
      const future = p.date > td || !App.status('post', p).published;
      return `<div class="ig-cell ${future ? 'future' : ''}" draggable="true" data-drag="posts|${p.id}" data-drop="igswap|${p.id}" data-act="edit" data-coll="posts" data-id="${p.id}" title="${esc(p.title)} · ${esc(D.fmt(p.date))}">
        ${future ? `<span class="badge">${esc(D.fmt(p.date))}</span>` : ''}${p.cover ? `<img data-file="${p.cover}" alt="">` : p.coverUrl ? `<img src="${esc(safeUrl(p.coverUrl))}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span>${esc(p.title || '')}</span>`}</div>`;
    }).join('')}</div>
    <div class="small muted" style="margin-top:10px">Glisse une vignette sur une autre pour échanger leurs dates de publication. Contour = pas encore publiée.</div>`
      : `<div class="empty">Les publications Instagram datées apparaîtront ici avec leur couverture.</div>`}
  </div>`;
}
/* Abonnés Instagram (collecteur) des comptes de l'entreprise affichée */
function igFollowers() {
  const accs = ((App.collector && App.collector.cache && App.collector.cache.ig) || []).filter(a => App.inScope(App.collector.companyFor('ig', a.id)));
  if (!accs.length) return '';
  const n = accs.reduce((s, a) => s + (+a.followers || 0), 0);
  return `<div class="small"><b style="font-weight:500">${App.num(n)}</b> abonnés${accs.length === 1 ? ' · @' + esc(accs[0].username) : ''}</div>`;
}
App.swapPostDates = (a, b) => {
  if (!a || !b || a.id === b.id) return;
  [a.date, b.date] = [b.date, a.date]; [a.time, b.time] = [b.time, a.time];
  App.put('posts', a, { silent: true }); App.put('posts', b);
  App.toast('Dates échangées');
};

App.act.cfToggle = el => { const arr = App.state.cf[el.dataset.k], v = el.dataset.v, i = arr.indexOf(v); i < 0 ? arr.push(v) : arr.splice(i, 1); App.render(); };
/* ---------- Filtres : un bouton par famille, qui ouvre une liste à cocher ---------- */
const cfMonthList = () => { const all = App.list('posts'), l = App.monthOpts(all.map(p => p.date && p.date.slice(0, 7))).map(m => Object.assign(m, { color: App.COLORS.sable })); if (all.some(p => !p.date)) l.push({ id: 'none', label: 'Sans date', color: App.COLORS.gris }); return l; };
const CF_GROUPS = { months: ['Mois', postMonth, cfMonthList], networks: ['Réseau', 'network', () => App.networkList()], statuses: ['Statut', 'status', () => App.statusList('post')], categories: ['Catégorie', 'category', () => App.catList('post')] };
function filterBar(f, all, comps) {
  const btn = (k) => {
    const [label, , list] = CF_GROUPS[k], sel = list().filter(x => f[k].includes(x.id));
    const txt = !sel.length ? label : sel.length === 1 ? esc(sel[0].label) : `${label} · ${sel.length}`;
    return `<button class="fbtn ${sel.length ? 'on' : ''}" data-act="cfMenu" data-k="${k}">${sel.length === 1 ? `<span class="dot" style="--c:${sel[0].color}"></span>` : ''}${txt}${ic('down')}</button>`;
  };
  const any = f.months.length + f.networks.length + f.statuses.length + f.categories.length;
  return `<div class="cf-bar">
    ${comps.length > 1 ? `<button class="fbtn" data-act="cfCompanyMenu">${ic('grid')} Entreprise${ic('down')}</button>` : ''}
    ${btn('months')}${btn('networks')}${btn('statuses')}${btn('categories')}
    ${any ? `<button class="fbtn ghost" data-act="cfReset">${ic('x')} Effacer</button>` : ''}
    <span class="cf-count small muted">${plural(all.filter(cMatch).length, 'publication')}${any ? ' filtrée' + (all.filter(cMatch).length > 1 ? 's' : '') : ''}</span>
  </div>`;
}
/* Ajoute une catégorie de publication : à l'entreprise choisie, ou à toutes en vue globale (même identifiant) */
App.addPostCategory = label => {
  label = String(label || '').trim(); if (!label) return null;
  const targets = App.scope() === 'all' ? App.companies() : [App.company(App.scope())].filter(Boolean);
  if (!targets.length) return null;
  const exist = App.catList('post').find(c => norm(c.label) === norm(label)); if (exist) return exist;
  const used = App.catList('post').map(c => c.color), pal = Object.values(App.COLORS);
  const cat = { id: uid(), label, color: pal.find(c => !used.includes(c)) || pal[used.length % pal.length] };
  targets.forEach(c => { c.categories.post = c.categories.post || []; c.categories.post.push(clone(cat)); App.put('companies', c, { silent: true }); });
  return cat;
};
App.act.cfMenu = el => {
  const k = el.dataset.k, [label, field, list] = CF_GROUPS[k], f = App.state.cf, all = App.list('posts'), val = typeof field === 'function' ? field : p => p[field];
  const rows = () => list().map(x => `<button type="button" class="mopt ${f[k].includes(x.id) ? 'on' : ''}" data-v="${x.id}"><span class="dot" style="--c:${x.color}"></span><span class="grow">${esc(x.label)}</span><span class="n">${all.filter(p => val(p) === x.id).length}</span><span class="tick">${ic('check')}</span></button>`).join('') || '<div class="small muted" style="padding:8px 10px">Aucune pour l’instant</div>';
  const foot = k === 'categories' ? `<hr><div class="mopt-add"><input class="input" placeholder="Nouvelle catégorie…" data-newcat><button type="button" class="btn sm" data-addcat>${ic('plus')}</button></div>
      <button type="button" class="mopt mopt-link" data-managecat>${ic('gear')}<span class="grow">Renommer, couleurs, supprimer…</span></button>` : '';
  const m = App.menu(el, [{ html: `<div class="cf-menu-in"><div class="mopt-h">${/s$/.test(label) ? label : label + 's'}<span class="small muted">plusieurs choix possibles</span></div><div class="mopt-list">${rows()}</div>${foot}</div>` }]);
  m.classList.add('cf-menu'); const r = el.getBoundingClientRect(); m.style.left = Math.max(10, Math.min(r.left, innerWidth - m.offsetWidth - 10)) + 'px';
  const refresh = () => { App.render(); const l = m.querySelector('.mopt-list'); if (l) l.innerHTML = rows(); };
  const add = () => { const inp = m.querySelector('[data-newcat]'); const c = App.addPostCategory(inp.value); if (!c) { inp.focus(); return; } if (!f.categories.includes(c.id)) { /* reste non filtré */ } inp.value = ''; refresh(); App.toast(`Catégorie « ${c.label} » ajoutée${App.scope() === 'all' && App.companies().length > 1 ? ' à toutes tes entreprises' : ''}`); inp.focus(); };
  m.addEventListener('click', e => {
    const o = e.target.closest('.mopt[data-v]');
    if (o) { const arr = f[k], v = o.dataset.v, i = arr.indexOf(v); i < 0 ? arr.push(v) : arr.splice(i, 1); refresh(); return; }
    if (e.target.closest('[data-addcat]')) { add(); return; }
    if (e.target.closest('[data-managecat]')) { App.closeMenu(); App.state.setTab = 'custom'; if (App.scope() !== 'all') App.state.setCompanyId = App.scope(); App.go('settings'); setTimeout(() => { const h = [...document.querySelectorAll('.card-head h3')].find(x => /Catégories · Publications/.test(x.textContent)); if (h) { h.closest('.card').scrollIntoView({ behavior: 'smooth', block: 'center' }); const i = h.closest('.card').querySelector('.inline-add'); i && i.focus({ preventScroll: true }); } }, 120); }
  });
  const inp = m.querySelector('[data-newcat]'); if (inp) inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
};
App.act.cfCompanyMenu = el => App.menu(el, App.companies().map(c => ({ label: esc(c.name), icon: App.avatar(c), fn: () => App.setCompany(c.id) })));
App.act.cfReset = () => { Object.assign(App.state.cf, { networks: [], statuses: [], categories: [], months: [] }); App.render(); };
App.act.cfMode = el => { App.state.cf.mode = el.dataset.v; App.render(); };
App.act.cfCompany = el => App.setCompany(el.dataset.id);
App.act.cNav = el => {
  const f = App.state.cf, one = f.months.length === 1 && f.months[0] !== 'none' ? f.months[0] + '-01' : null, d = +el.dataset.dir, a = one || App.state.contentDate || D.today();
  App.state.contentDate = d ? D.addMonths(D.monthStart(a), d) : D.today();
  if (one) f.months = [App.state.contentDate.slice(0, 7)]; // le filtre suit le mois affiché
  App.render();
};
App.act.newPost = el => {
  const extra = { date: el.dataset.d || D.today() };
  if (App.state.cf.networks.length === 1) extra.network = App.state.cf.networks[0];
  App.quickCreate('post', extra);
};

/* ---------- Page dédiée d'une publication (vidéo) ---------- */
App.views.post = {
  render() {
    const p = App.get('posts', App.pageId());
    if (!p || p.deletedAt) return `${App.backLink('#/content')}<div class="page-head"><h1>Publication introuvable</h1></div>`;
    const st = App.status('post', p), nw = App.network(p), cat = App.cat('post', p), s = p.scriptId && App.get('scripts', p.scriptId);
    const tasks = App.list('tasks', t => t.postId === p.id).sort((a, b) => App.isDone(a) - App.isDone(b) || (a.date || '9').localeCompare(b.date || '9'));
    const when = p.date ? App.cap(D.fmt(p.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) + (p.time ? ' à ' + p.time : '') : 'Pas encore de date';
    const sec = (label, v) => v ? `<section class="doc-sec"><h3>${label}</h3><div class="doc-text">${esc(v)}</div></section>` : '';
    const cover = p.cover ? `<img data-file="${p.cover}" alt="">` : p.coverUrl ? `<img src="${esc(safeUrl(p.coverUrl))}" alt="" referrerpolicy="no-referrer">` : '';
    const body = `${sec('Légende', p.caption)}${sec('Hashtags', p.hashtags)}${sec('Brief', p.description)}${sec('Notes', p.notes)}
      <section class="doc-sec"><h3>Tâches liées</h3>${tasks.length ? `<div class="rows">${tasks.map(t => App.taskRow(t)).join('')}</div>` : ''}
        <button class="btn sm ghost" data-act="postAddTask" data-id="${p.id}" style="margin-top:6px">${ic('plus')} Ajouter une tâche</button></section>
      ${p.igStats ? `<section class="doc-sec">${App.igStatsBlock(p)}</section>` : ''}
      ${(p.files || []).length ? `<section class="doc-sec"><h3>Fichiers joints</h3><a href="javascript:void 0" data-act="editForm" data-coll="posts" data-id="${p.id}">${plural(p.files.length, 'fichier')} · ouvrir</a></section>` : ''}`;
    return `${App.backLink('#/content')}
      <div class="doc ${cover ? 'with-cover' : ''}">
        <div class="doc-meta">${App.tag(st)}${nw ? `<span><span class="dot" style="--c:${nw.color}"></span> ${esc(nw.label)}</span>` : ''}${cat ? `<span>${esc(cat.label)}</span>` : ''}</div>
        <h1 class="doc-title">${esc(p.title || 'Sans titre')}</h1>
        <div class="doc-when">${esc(when)}</div>
        <div class="doc-actions"><button class="btn" data-act="editForm" data-coll="posts" data-id="${p.id}">Modifier</button>
          ${s && !s.deletedAt ? `<button class="btn ghost" data-act="edit" data-coll="scripts" data-id="${s.id}">${ic('script')} Voir le script</button>` : ''}</div>
        ${cover ? `<div class="post-page"><div class="post-cover">${cover}</div><div>${body}</div></div>` : body}
      </div>`;
  },
};
App.act.postAddTask = el => {
  const p = App.get('posts', el.dataset.id); if (!p) return;
  App.quickCreate('task', { companyId: p.companyId, postId: p.id, title: 'Préparer : ' + (p.title || ''), sched: p.date ? 'day' : 'none', date: p.date ? D.add(p.date, -1) : undefined, category: 'creation-de-contenu' });
};
