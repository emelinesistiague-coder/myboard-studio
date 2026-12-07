/* Veille : reels qui explosent dans la niche, pubs des concurrents, comptes à surveiller,
   et passage direct d'un reel gagnant à un script. L'analyse est écrite par Claude (outils/myboard.js)
   ou à la main : MYBOARD reste gratuit, sans connexion à un service payant. */
'use strict';
App.state.vt = 'home';
const isAnalysed = v => !!(v.why || v.hook);
const vViews = v => +v.views || 0;
/* Durée de diffusion d'une pub : depuis sa date de début (Bibliothèque publicitaire Meta) */
App.adMonths = v => { if (!v.adStart) return null; const n = D.diff(v.adStart, v.adEnd || D.today()); return n < 0 ? null : n / 30.44; };
const adAge = v => { const m = App.adMonths(v); if (m === null) return ''; return m < 1 ? `${Math.max(1, Math.round(m * 30.44))} j` : `${Math.round(m * 10) / 10 === Math.round(m) ? Math.round(m) : (Math.round(m * 10) / 10).toString().replace('.', ',')} mois`; };
const handle = h => String(h || '').trim().replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/[/?#].*$/, '').replace(/^@/, '');
const igUrl = h => 'https://www.instagram.com/' + encodeURIComponent(handle(h)) + '/';
const adLibUrl = q => 'https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=FR&media_type=all&search_type=keyword_unordered&q=' + encodeURIComponent(q);

/* Comptes et mots-clés suivis : rangés dans la fiche de l'entreprise (synchronisés avec elle) */
const vCompany = () => App.company(App.defaultCompanyId());
const watchOf = c => { c.watch = c.watch || {}; ['accounts', 'hashtags', 'keywords'].forEach(k => c.watch[k] = c.watch[k] || []); return c.watch; };

const kNum = n => n >= 1e6 ? (Math.round(n / 1e5) / 10).toString().replace('.', ',') + ' M' : n >= 1e4 ? Math.round(n / 1e3) + ' k' : App.num(n);
function vCard(v) {
  const pub = v.type === 'pub', m = App.adMonths(v);
  const stats = pub ? (m !== null ? `<span class="vc-stat ${m >= 3 ? 'hot' : ''}">${ic('clock')} ${esc(adAge(v))}${v.adEnd ? '' : ' en ligne'}</span>` : '')
    : [['views', 'vues'], ['comments', 'comm.']].filter(([k]) => +v[k]).map(([k, l]) => `<span class="vc-stat">${kNum(+v[k])} ${l}</span>`).join('') + (v.duration ? `<span class="vc-stat">${esc(v.duration)}</span>` : '');
  return `<div class="vcard" data-act="edit" data-coll="veille" data-id="${v.id}">
    <div class="vc-img">${v.cover ? `<img data-file="${v.cover}" alt="">` : `<span>${ic(pub ? 'target' : 'film')}</span>`}
      <span class="vc-badge ${isAnalysed(v) ? 'ok' : ''}">${isAnalysed(v) ? 'Analysé' : 'À analyser'}</span>${v.scriptAsk && !(v.scriptId && App.get('scripts', v.scriptId)) ? '<span class="vc-badge ask">Script demandé</span>' : ''}</div>
    <div class="vc-body">
      <div class="vc-acc">${App.scope() === 'all' ? App.cdot(v.companyId) + ' ' : ''}${v.account ? '@' + esc(handle(v.account)) : esc(v.title || 'Sans titre')}</div>
      ${v.hook ? `<div class="vc-hook">« ${esc(v.hook)} »</div>` : v.title && v.account ? `<div class="vc-hook muted">${esc(v.title)}</div>` : ''}
      <div class="vc-stats">${stats}</div>
    </div></div>`;
}
const vEmpty = (title, txt, btn) => `<div class="empty-big"><h2>${title}</h2><p>${txt}</p>${btn || ''}</div>`;

/* Colonne de droite : comptes, hashtags ou mots-clés suivis. Claude les parcourt chaque semaine. */
const SIDE = {
  accounts: { title: 'Comptes surveillés', ph: '+ @compte (Entrée)', none: 'Aucun compte pour l’instant.', label: x => '@' + handle(x.handle), url: x => igUrl(x.handle) },
  hashtags: { title: 'Hashtags surveillés', ph: '+ #hashtag (Entrée)', none: 'Aucun hashtag pour l’instant.', label: x => '#' + String(x).replace(/^#/, ''), url: x => 'https://www.instagram.com/explore/tags/' + encodeURIComponent(String(x).replace(/^#/, '')) + '/' },
  keywords: { title: 'Pubs à surveiller', ph: '+ mot-clé, ex. recette sunnah (Entrée)', none: 'Aucun mot-clé pour l’instant.', label: x => x, url: adLibUrl, help: 'Chaque mot-clé ouvre la Bibliothèque publicitaire de Meta. Claude y relève les pubs qui tournent depuis plus de 3 mois.' },
};
function vSide(kind) {
  const c = vCompany(); if (!c) return '';
  const w = watchOf(c), k = SIDE[kind], acc = kind === 'accounts', list = w[kind] || [];
  return `<div class="card" style="padding:16px;--c:${App.COLORS.violet}">
    <h3 class="side-h"><i></i>${k.title}</h3>
    ${k.help || App.scope() === 'all' ? `<div class="small muted" style="margin:-2px 0 10px">${k.help || ''}${App.scope() === 'all' ? ` <b>${esc(c.name)}</b>.` : ''}</div>` : ''}
    <div class="side-list">${list.map((x, i) => `<div class="side-row v-watch"><a class="grow" href="${esc(k.url(x))}" target="_blank" rel="noopener">${esc(k.label(x))}${acc && x.note ? `<span class="small muted"> · ${esc(x.note)}</span>` : ''}</a>
        ${acc ? `<span class="n">${App.list('veille', v => v.companyId === c.id && handle(v.account).toLowerCase() === handle(x.handle).toLowerCase()).length || ''}</span>` : ''}
        <button class="iconbtn" data-act="vWatchRm" data-k="${kind}" data-i="${i}" title="Retirer">${ic('x')}</button></div>`).join('') || `<div class="small muted">${k.none}</div>`}</div>
    <input class="inline-add" style="margin-top:8px" placeholder="${k.ph}" data-vadd="${kind}">
  </div>`;
}

/* Mes reels qui marchent le mieux (statistiques Instagram reçues par le collecteur) */
function myTop() {
  const since = D.add(D.today(), -120);
  return App.list('posts', p => p.igStats && p.date >= since).sort((a, b) => (+b.igStats.views || +b.igStats.reach || 0) - (+a.igStats.views || +a.igStats.reach || 0)).slice(0, 5);
}

App.views.veille = {
  render() {
    const tab = App.state.vt, all = App.list('veille');
    const reels = all.filter(v => v.type !== 'pub').sort((a, b) => vViews(b) - vViews(a) || (b.seen || '').localeCompare(a.seen || ''));
    const pubs = all.filter(v => v.type === 'pub').sort((a, b) => (App.adMonths(b) || 0) - (App.adMonths(a) || 0));
    const todo = reels.filter(v => !isAnalysed(v)).length;
    const tabs = [['home', 'Vue d’ensemble'], ['weeks', 'Par semaine'], ['reels', `Reels gagnants${reels.length ? ' · ' + reels.length : ''}`], ['pubs', `Pubs${pubs.length ? ' · ' + pubs.length : ''}`]];
    let body = '';
    if (tab === 'reels') body = `<div class="studio"><div style="min-width:0">${reels.length ? `<div class="vgrid">${reels.map(vCard).join('')}</div>` : vEmpty('Aucun reel pour l’instant', 'Chaque lundi, Claude parcourt les comptes et hashtags surveillés, range ici les reels qui ont explosé et en tire tes scripts.', `<button class="btn primary" data-act="vNew" data-type="reel">${ic('plus')} Ajouter un reel</button>`)}</div><div class="side-col">${vSide('accounts')}${vSide('hashtags')}</div></div>`;
    else if (tab === 'pubs') body = `<div class="studio"><div style="min-width:0">${pubs.length ? `<div class="vgrid">${pubs.map(vCard).join('')}</div>` : vEmpty('Aucune pub pour l’instant', 'Chaque lundi, Claude parcourt la Bibliothèque publicitaire de Meta avec les mots-clés à droite.', `<button class="btn primary" data-act="vNew" data-type="pub">${ic('plus')} Ajouter une pub</button>`)}</div><div class="side-col">${vSide('keywords')}</div></div>`;
    else if (tab === 'weeks') body = vWeeks(reels, pubs);
    else body = vHome(reels, pubs, todo);
    return `
      <div class="page-head"><div><h1>Veille</h1><div class="sub">Ce qui explose dans ta niche, pourquoi, et comment l’adapter.</div></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="vNew" data-type="pub">${ic('plus')} Pub</button><button class="btn primary" data-act="vNew" data-type="reel">${ic('plus')} Reel gagnant</button></div></div>
      <div class="toolbar" style="margin-bottom:18px"><div class="seg">${tabs.map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" data-act="vTab" data-v="${k}">${l}</button>`).join('')}</div></div>
      ${body}`;
  },
};

/* Résultats d'une semaine de repérage, choisie en haut (la plus récente par défaut) ; un script suit l'élément qui l'a inspiré */
const vWeek = v => D.weekStart(v.seen || D.iso(new Date(v.createdAt || Date.now())));
function vWeeks(reels, pubs) {
  const weeks = new Map(), at = w => { if (!weeks.has(w)) weeks.set(w, { reels: [], pubs: [], scripts: [] }); return weeks.get(w); };
  reels.forEach(v => at(vWeek(v)).reels.push(v));
  pubs.forEach(v => at(vWeek(v)).pubs.push(v));
  App.list('scripts', s => s.veilleId).forEach(s => { const v = App.get('veille', s.veilleId); at(vWeek(v && !v.deletedAt ? v : { createdAt: s.createdAt })).scripts.push(s); });
  if (!weeks.size) return vEmpty('Aucune veille pour l’instant', 'Chaque lundi, les résultats de la semaine se rangent ici : reels, pubs et scripts.');
  const now = D.weekStart(D.today()), part = (t, html) => `<h3 class="vw-h">${t}</h3>${html}`;
  const keys = [...weeks.keys()].sort().reverse(), cur = weeks.has(App.state.vw) ? App.state.vw : keys[0], i = keys.indexOf(cur);
  const name = w => D.weekLabel(w) + (w.slice(0, 4) !== now.slice(0, 4) ? ' ' + w.slice(0, 4) : '') + (w === now ? ' (cette semaine)' : w === D.add(now, -7) ? ' (semaine dernière)' : '');
  const arrow = (w, icon, label) => `<button class="btn icon ghost" data-act="vWeekGo" data-w="${w || ''}" title="${label}" aria-label="${label}" ${w ? '' : 'disabled'}>${ic(icon)}</button>`;
  const picker = `<div class="vw-pick">${arrow(keys[i + 1], 'left', 'Semaine précédente')}
    <select class="input" data-change="vWeekSet" aria-label="Choisir la semaine">${keys.map(w => `<option value="${w}" ${w === cur ? 'selected' : ''}>${esc(name(w))}</option>`).join('')}</select>
    ${arrow(keys[i - 1], 'right', 'Semaine suivante')}</div>`;
  return picker + [cur].map(w => {
    const g = weeks.get(w);
    const sum = [g.reels.length && plural(g.reels.length, 'reel'), g.pubs.length && plural(g.pubs.length, 'pub'), g.scripts.length && plural(g.scripts.length, 'script')].filter(Boolean).join(' · ');
    return `<section class="sgroup vweek"><h2>${esc(D.weekLabel(w))}${w === now ? ' <em>cette semaine</em>' : ''}<span>${sum}</span></h2>
      ${g.scripts.length ? part('Scripts écrits', `<div class="slist">${g.scripts.map(App.scriptRow).join('')}</div>`) : ''}
      ${g.reels.length ? part('Reels gagnants', `<div class="vgrid">${g.reels.map(vCard).join('')}</div>`) : ''}
      ${g.pubs.length ? part('Pubs', `<div class="vgrid">${g.pubs.map(vCard).join('')}</div>`) : ''}</section>`;
  }).join('');
}

function vHome(reels, pubs, todo) {
  const mine = myTop(), done = reels.filter(isAnalysed), hooks = done.filter(v => v.hook).slice(0, 6);
  const durs = done.map(v => parseInt(String(v.duration || '').replace(/[^0-9]/g, ''), 10)).filter(n => n > 0 && n < 600);
  const avgDur = durs.length ? Math.round(durs.reduce((a, b) => a + b, 0) / durs.length) : null;
  const longAds = pubs.filter(v => (App.adMonths(v) || 0) >= 3).length;
  const scripts = App.list('scripts', s => s.veilleId).length;
  const kpi = (label, value, sub) => `<div class="card kpi"><div class="label">${label}</div><div class="value">${value}</div>${sub ? `<div class="delta muted">${sub}</div>` : ''}</div>`;
  return `
    <div class="grid g4 kpis" style="margin-bottom:18px">
      ${kpi('Reels repérés', reels.length, todo ? `${todo} à analyser` : reels.length ? 'tous analysés' : '')}
      ${kpi('Durée moyenne des gagnants', avgDur ? avgDur + ' s' : '—', avgDur ? `sur ${plural(durs.length, 'reel')}` : '')}
      ${kpi('Pubs qui tournent 3 mois et +', longAds, pubs.length ? `sur ${plural(pubs.length, 'pub')}` : '')}
      <button type="button" class="card kpi kpi-link" data-act="vScripts"><div class="label">Scripts inspirés</div><div class="value">${scripts}</div><div class="delta link-more">Voir les scripts ${ic('right')}</div></button>
    </div>
    <div class="grid g2" style="align-items:start">
      <div class="card"><div class="card-head"><h3>Ce qui marche dans ta niche</h3><a href="javascript:void 0" class="link-more" data-act="vTab" data-v="reels">Tous les reels</a></div>
        ${hooks.length ? `<div class="rows">${hooks.map(v => `<div class="row" data-act="edit" data-coll="veille" data-id="${v.id}" style="cursor:pointer"><div class="grow"><div class="title">« ${esc(v.hook)} »</div><div class="small muted">@${esc(handle(v.account) || '—')}${vViews(v) ? ' · ' + kNum(vViews(v)) + ' vues' : ''}${v.duration ? ' · ' + esc(v.duration) : ''}</div></div></div>`).join('')}</div>`
        : `<div class="empty">Les accroches des reels analysés apparaîtront ici. Commence par 5 à 10 reels qui ont cartonné.</div>`}
        ${done.some(v => v.endLine) ? `<h3 style="margin:18px 0 8px">Phrases de fin qui font commenter</h3><div class="rows">${done.filter(v => v.endLine).slice(0, 4).map(v => `<div class="row"><div class="grow small">« ${esc(v.endLine)} »</div></div>`).join('')}</div>` : ''}
      </div>
      <div style="display:flex;flex-direction:column;gap:18px">
        <div class="card"><div class="card-head"><h3>Mes reels qui marchent</h3></div>
          ${mine.length ? `<div class="rows">${mine.map(p => `<div class="row" data-act="edit" data-coll="posts" data-id="${p.id}" style="cursor:pointer"><div class="grow"><div class="title">${esc(p.title || 'Sans titre')}</div><div class="small muted">${esc(D.fmt(p.date))}</div></div><b>${kNum(+p.igStats.views || +p.igStats.reach || 0)}</b><span class="small muted">&nbsp;${p.igStats.views != null ? 'vues' : 'touchés'}</span></div>`).join('')}</div>`
          : `<div class="empty">Tes statistiques Instagram arrivent ici quand Instagram est relié (<a href="#/connections">Connexions</a>).</div>`}
        </div>
        <div class="card v-claude"><div class="card-head"><h3>${ic('star')} Analyse et scripts avec Claude</h3></div>
          <ol class="small" style="margin:0 0 12px;padding-left:18px;line-height:1.7">
            <li>Chaque lundi, Claude parcourt les comptes, hashtags et pubs surveillés.</li>
            <li>Il range ici les reels qui ont explosé, avec l’accroche, la structure et le pourquoi.</li>
            <li>Il écrit tes scripts de la semaine dans Scripts vidéo : il ne te reste qu’à tourner.</li>
          </ol>
          <div class="small muted">Tu peux aussi ajouter un reel toi-même avec « + Reel gagnant ».</div>
        </div>
      </div>
    </div>`;
}

/* ---------- Page dédiée : capture à gauche, analyse à droite ---------- */
App.views.veilleItem = {
  render() {
    const v = App.get('veille', App.pageId());
    if (!v || v.deletedAt) return `${App.backLink('#/veille')}<div class="page-head"><h1>Introuvable</h1></div>`;
    const pub = v.type === 'pub', sc = v.scriptId && App.get('scripts', v.scriptId), script = sc && !sc.deletedAt ? sc : null;
    const sec = (label, val) => val ? `<section class="doc-sec"><h3>${label}</h3><div class="doc-text">${esc(val)}</div></section>` : '';
    const stats = pub ? [['Tourne depuis', adAge(v) || '—']] : [['vues', v.views], ['j’aime', v.likes], ['commentaires', v.comments], ['partages', v.shares]].filter(([, n]) => +n).map(([l, n]) => [l, kNum(+n)]);
    if (!pub && v.duration) stats.push(['durée', v.duration]);
    const shots = [v.cover, ...(v.files || [])].filter(Boolean);
    return `${App.backLink('#/veille')}
      <div class="v-page">
        <div class="v-shots">${shots.length ? shots.map(id => `<a data-file="${id}" target="_blank"><img data-file="${id}" alt=""></a>`).join('') : `<div class="empty">Pas de capture. Clique sur « Modifier » pour en ajouter.</div>`}</div>
        <div class="doc" style="min-width:0">
          <div class="doc-meta"><span class="tag outline">${pub ? 'Publicité' : 'Reel'}</span><span class="tag" style="--c:${isAnalysed(v) ? App.COLORS.vert : App.COLORS.sable}">${isAnalysed(v) ? 'Analysé' : 'À analyser'}</span></div>
          <h1 class="doc-title">${v.account ? '@' + esc(handle(v.account)) : ''}${v.account && v.title ? ' · ' : ''}${esc(v.title || '')}</h1>
          ${v.seen ? `<div class="doc-when">Repéré le ${esc(D.fmt(v.seen, { day: 'numeric', month: 'long', year: 'numeric' }))}</div>` : ''}
          ${stats.length ? `<div class="mini-kpis" style="margin:14px 0">${stats.map(([l, n]) => `<div><b>${esc(n)}</b><span>${esc(l)}</span></div>`).join('')}</div>` : ''}
          <div class="doc-actions"><button class="btn" data-act="editForm" data-coll="veille" data-id="${v.id}">Modifier</button>
            ${script ? `<button class="btn ghost" data-act="edit" data-coll="scripts" data-id="${script.id}">${ic('script')} Voir le script</button>` : v.scriptAsk ? '' : `<button class="btn primary" data-act="vAsk" data-id="${v.id}">${ic('star')} Demander un script à Claude</button>`}
            ${v.url ? `<a class="btn ghost" href="${esc(safeUrl(v.url))}" target="_blank" rel="noopener">${ic('link')} Ouvrir</a>` : ''}</div>
          ${!script && v.scriptAsk ? vAskBox(v, pub) : ''}
          ${v.hook ? `<blockquote class="doc-hook">${esc(v.hook)}</blockquote>` : ''}
          ${sec('Pourquoi ça a marché', v.why)}${sec('Structure', v.structure)}${sec(pub ? 'Offre et appel à l’action' : 'Phrase de fin qui fait commenter', v.endLine)}${sec('Comment l’adapter pour moi', v.adapt)}${sec('Notes', v.notes)}
          ${!isAnalysed(v) ? `<div class="empty" style="margin-top:24px">Pas encore analysé. Demande à Claude « analyse ma veille », ou remplis l’accroche et le pourquoi toi-même.</div>` : ''}
        </div>
      </div>`;
  },
};

/* Demande de script en attente : Claude la prend chaque lundi à 17 h, ou quand elle le lui demande */
function vAskBox(v, pub) {
  const when = new Date(v.scriptAsk);
  const t = when.toLocaleString('fr-FR', { weekday: 'long', hour: '2-digit', minute: '2-digit' });
  return `<div class="v-ask"><div class="v-ask-dot"></div><div class="grow"><b>Claude écrit ton script</b>
    <div class="small muted">Demandé ${esc(t)}. Claude passe chaque lundi à 17 h (appli Claude ouverte sur ton ordinateur) et le dépose dans Scripts vidéo. Pressée ? Demande-lui « fais mes scripts demandés ». Il reprend la mécanique de ${pub ? 'cette pub' : 'ce reel'} et l’adapte à BAYRATI.</div>
    <div class="v-ask-act"><button class="btn ghost sm" data-act="vAskCancel" data-id="${v.id}">Annuler la demande</button><button class="btn ghost sm" data-act="vToScript" data-id="${v.id}">L’écrire moi-même</button></div></div></div>`;
}

/* ---------- Actions ---------- */
App.act.vAsk = el => {
  const v = App.get('veille', el.dataset.id); if (!v) return;
  v.scriptAsk = Date.now(); App.put('veille', v);
  App.toast('Demande envoyée à Claude : ton script arrive dans Scripts vidéo');
};
App.act.vAskCancel = el => {
  const v = App.get('veille', el.dataset.id); if (!v) return;
  delete v.scriptAsk; App.put('veille', v);
};
/* Ouvre Scripts vidéo, filtré sur ceux écrits à partir de la veille */
App.act.vScripts = () => { App.state.sf = { q: '', status: '', category: '', network: '', month: '', origin: 'veille' }; location.hash = '#/scripts'; };
App.act.vWeekSet = el => { App.state.vw = el.value; App.render(); };
App.act.vWeekGo = el => { if (el.dataset.w) { App.state.vw = el.dataset.w; App.render(); } };
App.act.vTab = el => { App.state.vt = el.dataset.v; App.render(); };
App.act.vNew = el => App.quickCreate(el.dataset.type === 'pub' ? 'veillePub' : 'veilleReel');
App.act.vWatchRm = el => {
  const c = vCompany(); if (!c) return; const w = watchOf(c);
  w[el.dataset.k].splice(+el.dataset.i, 1);
  App.put('companies', c);
};
App.vWatchAdd = (kind, val) => {
  val = String(val || '').trim(); const c = vCompany(); if (!val || !c) return;
  const w = watchOf(c);
  if (kind === 'accounts') { const h = handle(val); if (!h || w.accounts.some(x => handle(x.handle).toLowerCase() === h.toLowerCase())) return; w.accounts.push({ handle: h }); }
  else { if (kind === 'hashtags') val = val.replace(/^#/, '').replace(/s+/g, ''); if (!val || w[kind].some(x => norm(x) === norm(val))) return; w[kind].push(val); }
  App.put('companies', c);
  setTimeout(() => { const i = $(`[data-vadd="${kind}"]`); if (i) i.focus(); }, 20);
};
document.addEventListener('keydown', e => { const t = e.target; if (e.key === 'Enter' && t && t.dataset && t.dataset.vadd) { e.preventDefault(); App.vWatchAdd(t.dataset.vadd, t.value); } });

/* Reel ou pub → script pré-rempli, relié à sa source */
App.act.vToScript = el => {
  const v = App.get('veille', el.dataset.id); if (!v) return;
  const id = uid(), src = [v.account ? '@' + handle(v.account) : '', v.url].filter(Boolean).join(' · ');
  const notes = [`Inspiré de : ${src || v.title || 'ma veille'}`, v.hook && `Accroche d’origine : ${v.hook}`, v.why && `Pourquoi ça a marché : ${v.why}`, v.structure && `Structure : ${v.structure}`, v.endLine && `Phrase de fin : ${v.endLine}`].filter(Boolean).join('\n\n');
  v.scriptId = id; delete v.scriptAsk; App.put('veille', v, { silent: true });
  App.edit('scripts', { id, companyId: v.companyId, veilleId: v.id, network: (App.networkList(v.companyId).find(n => /instagram/i.test(n.label)) || {}).id || '', title: v.title || (v.account ? 'D’après @' + handle(v.account) : ''), concept: v.adapt || '', notes }, { isNew: true });
  App.toast('Script pré-rempli à partir de ta veille : écris ta version');
};
App.act.vCopyAsk = async () => {
  const c = vCompany();
  const txt = `Analyse ma veille ${c ? c.name : ''} dans MYBOARD (onglet Veille) : pour chaque reel ou pub « à analyser », regarde les captures et remplis l’accroche, la durée, la structure, la phrase de fin qui fait commenter, pourquoi ça a marché et comment l’adapter pour moi. Ensuite, repère les accroches qui reviennent et écris-moi 5 scripts de reels (3 accroches au choix, plan par plan, texte à l’écran, légende avec mot-clé à commenter, hashtags) dans Scripts vidéo, reliés au reel qui les a inspirés.`.replace(/\s+/g, ' ');
  try { await navigator.clipboard.writeText(txt); App.toast('Demande copiée : colle-la dans Claude'); }
  catch (e) { App.ask('Copie cette demande pour Claude', { value: txt }); }
};
