/* Stories : formats d'écran, ligne « semaine par semaine », colonne de suivi et page dédiée.
   Le calendrier des stories est partagé avec les publications (onglet Réseaux sociaux, content.js) */
'use strict';
/* Formats d'écran : la « boîte à formats » pour varier d'une story à l'autre */
App.STORY_FORMATS = [
  { id: 'video', label: 'Vidéo, vrai son' }, { id: 'photo', label: 'Photo + phrase' }, { id: 'closeup', label: 'Gros plan sans texte' },
  { id: 'voix', label: 'Vidéo + voix off' }, { id: 'capture', label: 'Capture floutée (message reçu)' }, { id: 'texte', label: 'Texte seul sur couleur' },
  { id: 'avantapres', label: 'Avant / après' }, { id: 'sondage', label: 'Sondage' }, { id: 'quiz', label: 'Quiz' }, { id: 'curseur', label: 'Curseur emoji' },
  { id: 'question', label: 'Boîte à questions' }, { id: 'repost', label: 'Repost d’une abonnée' }, { id: 'lien', label: 'Lien' }, { id: 'autre', label: 'Autre' },
];
App.storyFormat = id => App.STORY_FORMATS.find(f => f.id === id) || App.STORY_FORMATS[App.STORY_FORMATS.length - 1];
const highlightOf = s => s.highlight ? (App.catList('highlight', s.companyId).find(h => h.id === s.highlight) || null) : null;
const byTime = (a, b) => (a.date || '').localeCompare(b.date || '') || (a.time || '99').localeCompare(b.time || '99');
const nFrames = s => (s.frames || []).length;
function storyRow(s) {
  const st = App.status('story', s), cat = App.cat('story', s), hl = highlightOf(s);
  const fmts = (s.frames || []).map(fr => `<span class="fchip">${esc(App.storyFormat(fr.format).label)}</span>`).join('');
  return `<div class="srow is-story" draggable="true" data-drag="stories|${s.id}" data-act="edit" data-coll="stories" data-id="${s.id}">
    <span class="dbadge"><b>${D.parse(s.date).getDate()}</b><span>${esc(D.fmt(s.date, { weekday: 'short' }).replace('.', ''))}</span></span>
    <div class="grow"><div class="srow-title">${App.cdot(s.companyId)} ${esc(s.title || 'Sans titre')}${s.time ? ` <span class="muted small">${esc(s.time)}</span>` : ''}</div>
      ${fmts ? `<div class="fchips">${fmts}</div>` : `<div class="srow-sub">Aucun écran pour l’instant</div>`}</div>
    <div class="srow-tags">${hl ? `<span class="tag outline" title="À la une">★ ${esc(hl.label)}</span>` : ''}${cat ? App.tag(cat).replace('class="tag"', 'class="tag cat"') : ''}${App.tag(st).replace('class="tag"', 'class="tag st"')}</div></div>`;
}

/* Colonne de droite (sous la grille Instagram) : rythme de la semaine, rendez-vous du mois, stories à la une */
function storySide(all) {
  const td = D.today(), ws = D.weekStart(td), ms = D.monthStart(App.state.contentDate || td), me = D.monthEnd(ms), f = App.state.cf;
  const week = all.filter(s => s.date >= ws && s.date <= D.add(ws, 6)).sort(byTime), nPub = week.filter(s => App.status('story', s).published).length;
  const month = all.filter(s => s.date >= ms && s.date <= me);
  const cats = App.catList('story').map(c => ({ c, n: month.filter(s => s.category === c.id).length }));
  const hls = App.catList('highlight').map(h => ({ h, n: all.filter(s => s.highlight === h.id).length, pub: all.filter(s => s.highlight === h.id && App.status('story', s).published).length }));
  return `<div class="card story-side" style="padding:16px;--c:${App.CTYPES[1].color}">
    <h3 class="side-h"><i></i>Stories · cette semaine</h3>
    <div class="wk-strip">${D.DOW.map((l, i) => { const d = D.add(ws, i), n = week.filter(s => s.date === d), c = n[0] && App.cat('story', n[0]); return `<div class="wk-day ${d === td ? 'today' : ''} ${n.length ? 'on' : ''}" style="${c ? `--c:${c.color}` : ''}" title="${esc(n.map(s => s.title).join(' · ') || 'Pas de story')}"><span>${l[0]}</span><i></i></div>`; }).join('')}</div>
    <div class="small muted" style="margin:8px 0 18px">${week.length ? `${plural(week.length, 'story', 'stories')} prévue${week.length > 1 ? 's' : ''} · ${nPub} publiée${nPub > 1 ? 's' : ''}` : 'Rien de prévu cette semaine'}</div>
    <h3 style="margin-bottom:8px">Rendez-vous · ${esc(D.fmt(ms, { month: 'long' }))}</h3>
    <div class="side-list">${cats.map(({ c, n }) => `<button class="side-row ${f.categories.includes('s:' + c.id) ? 'on' : ''}" data-act="stfPick" data-k="categories" data-v="s:${c.id}"><span class="dot" style="--c:${c.color}"></span><span class="grow">${esc(c.label)}</span><span class="n">${n}</span></button>`).join('') || '<div class="small muted">Ajoute tes rendez-vous dans Paramètres.</div>'}</div>
    <h3 style="margin:18px 0 8px">Stories à la une</h3>
    <div class="side-list">${hls.map(({ h, n, pub }) => `<button class="side-row ${f.highlights.includes(h.id) ? 'on' : ''}" data-act="stfPick" data-k="highlights" data-v="${h.id}"><span class="hl-ring" style="--c:${h.color}"></span><span class="grow">${esc(h.label)}</span><span class="n" title="publiées / prévues">${pub}/${n}</span></button>`).join('') || '<div class="small muted">Aucune pour l’instant.</div>'}</div>
    <div class="small muted" style="margin-top:12px">Chaque semaine, épingle à la une les meilleures stories publiées.</div>
  </div>`;
}

/* ---------- Page dédiée d'une story : le fil d'écrans comme sur le téléphone ---------- */
App.views.story = {
  render() {
    const s = App.get('stories', App.pageId());
    if (!s || s.deletedAt) return `${App.backLink('#/content')}<div class="page-head"><h1>Story introuvable</h1></div>`;
    const st = App.status('story', s), cat = App.cat('story', s), hl = highlightOf(s), fr = s.frames || [];
    const when = s.date ? App.cap(D.fmt(s.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) + (s.time ? ' à ' + s.time : '') : 'Pas encore programmée';
    const pubSt = App.statusList('story', s.companyId).find(x => x.published);
    return `${App.backLink('#/content')}
      <div class="doc" style="max-width:1040px">
        <div class="doc-meta">${App.tag(st)}${cat ? App.tag(cat) : ''}${hl ? `<span class="tag outline">★ À la une : ${esc(hl.label)}</span>` : ''}</div>
        <h1 class="doc-title">${esc(s.title || 'Sans titre')}</h1>
        <div class="doc-when">${esc(when)} · ${plural(fr.length, 'écran')}</div>
        <div class="doc-actions"><button class="btn" data-act="editForm" data-coll="stories" data-id="${s.id}">Modifier</button>
          ${pubSt && !st.published ? `<button class="btn ghost" data-act="storyPublished" data-id="${s.id}">${ic('check')} Marquer publiée</button>` : ''}
          <button class="btn ghost" data-act="storyAgain" data-id="${s.id}">${ic('later')} Reprendre la semaine suivante</button></div>
        ${s.intention ? `<blockquote class="doc-hook">${esc(s.intention)}</blockquote>` : ''}
        ${fr.length ? `<div class="frames">${fr.map((f, i) => `<div class="frame">
            <div class="frame-n">${i + 1}<span>${esc(App.storyFormat(f.format).label)}</span></div>
            <div class="frame-screen">
              ${f.shoot ? `<div class="frame-shoot">${ic('film')} ${esc(f.shoot)}</div>` : ''}
              ${f.text ? `<div class="frame-text">${esc(f.text)}</div>` : `<div class="frame-text none">sans texte</div>`}
              ${f.sticker ? `<div class="frame-sticker">${esc(f.sticker)}</div>` : ''}
            </div></div>`).join('')}</div>`
        : `<div class="empty">Aucun écran pour l’instant. Clique sur « Modifier » pour construire la story écran par écran.</div>`}
        ${(s.extraShots || []).length ? `<section class="doc-sec"><h3>Plans ajoutés au tournage</h3><div class="doc-text">${s.extraShots.map(x => '• ' + esc(x.text)).join('\n')}</div></section>` : ''}
        ${s.notes ? `<section class="doc-sec"><h3>Notes</h3><div class="doc-text">${esc(s.notes)}</div></section>` : ''}
        ${(s.files || []).length ? `<section class="doc-sec"><h3>Photos et vidéos</h3><a href="javascript:void 0" data-act="editForm" data-coll="stories" data-id="${s.id}">${plural(s.files.length, 'fichier')} · ouvrir</a></section>` : ''}
      </div>`;
  },
};

App.act.newStory = el => {
  const extra = { date: (el && el.dataset.d) || D.today(), frames: [] }, cats = App.state.cf.categories.filter(c => c.startsWith('s:'));
  if (cats.length === 1) extra.category = cats[0].slice(2);
  App.quickCreate('story', extra);
};
/* Clic dans la colonne Stories : bascule le filtre correspondant du calendrier */
App.act.stfPick = el => { const arr = App.state.cf[el.dataset.k], v = el.dataset.v, i = arr.indexOf(v); i < 0 ? arr.push(v) : arr.splice(i, 1); App.render(); };
App.act.storyPublished = el => {
  const s = App.get('stories', el.dataset.id); if (!s) return;
  const p = App.statusList('story', s.companyId).find(x => x.published); if (!p) return;
  s.status = p.id; App.put('stories', s); App.toast('Story marquée publiée');
};
/* Même rendez-vous la semaine suivante : on reprend la structure, sans les fichiers ni le statut */
App.act.storyAgain = el => {
  const s = App.get('stories', el.dataset.id); if (!s) return;
  const c = clone(s); ['id', 'createdAt', 'updatedAt', 'files', 'status', 'highlight'].forEach(k => delete c[k]);
  c.date = s.date ? D.add(s.date, 7) : D.today();
  App.edit('stories', c, { isNew: true });
  App.toast('Story reprise pour la semaine suivante : adapte les écrans');
};
