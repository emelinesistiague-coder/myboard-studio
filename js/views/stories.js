/* Stories : programmation au calendrier (comme les publications), vue semaine par semaine,
   et page dédiée de chaque story, écran par écran */
'use strict';
App.state.stf = { mode: 'cal', status: '', category: '', highlight: '' };
App.state.storyDate = null;

/* Formats d'écran : la « boîte à formats » pour varier d'une story à l'autre */
App.STORY_FORMATS = [
  { id: 'video', label: 'Vidéo, vrai son' }, { id: 'photo', label: 'Photo + phrase' }, { id: 'closeup', label: 'Gros plan sans texte' },
  { id: 'voix', label: 'Vidéo + voix off' }, { id: 'capture', label: 'Capture floutée (message reçu)' }, { id: 'texte', label: 'Texte seul sur couleur' },
  { id: 'avantapres', label: 'Avant / après' }, { id: 'sondage', label: 'Sondage' }, { id: 'quiz', label: 'Quiz' }, { id: 'curseur', label: 'Curseur emoji' },
  { id: 'question', label: 'Boîte à questions' }, { id: 'repost', label: 'Repost d’une abonnée' }, { id: 'lien', label: 'Lien' }, { id: 'autre', label: 'Autre' },
];
App.storyFormat = id => App.STORY_FORMATS.find(f => f.id === id) || App.STORY_FORMATS[App.STORY_FORMATS.length - 1];
const highlightOf = s => s.highlight ? (App.catList('highlight', s.companyId).find(h => h.id === s.highlight) || null) : null;
const stMatch = s => { const f = App.state.stf; return (!f.status || s.status === f.status) && (!f.category || (f.category === 'none' ? !s.category : s.category === f.category)) && (!f.highlight || s.highlight === f.highlight); };
const byTime = (a, b) => (a.date || '').localeCompare(b.date || '') || (a.time || '99').localeCompare(b.time || '99');
const nFrames = s => (s.frames || []).length;

App.views.stories = {
  render() {
    const f = App.state.stf, a = App.state.storyDate || D.today(), ms = D.monthStart(a), me = D.monthEnd(ms);
    const all = App.list('stories'), list = all.filter(stMatch);
    const sel = (k, items, label) => `<select class="input sf-sel" data-change="stfSet" data-k="${k}"><option value="">${label}</option>${items.map(x => `<option value="${x.id}" ${f[k] === x.id ? 'selected' : ''}>${esc(x.label)}</option>`).join('')}</select>`;
    const inMonth = list.filter(s => s.date >= ms && s.date <= me);
    const nav = `<div class="toolbar" style="margin-bottom:12px"><button class="btn icon ghost" data-act="stNav" data-dir="-1">${ic('left')}</button><button class="btn sm" data-act="stNav" data-dir="0">Ce mois</button><button class="btn icon ghost" data-act="stNav" data-dir="1">${ic('right')}</button><b style="font-family:var(--serif);font-size:18px;font-weight:500">${esc(App.cap(D.month(ms)))}</b>
      <span class="small muted" style="margin-left:auto">${plural(inMonth.length, 'story', 'stories')} · ${plural(inMonth.reduce((n, s) => n + nFrames(s), 0), 'écran')}</span></div>`;
    return `
      <div class="page-head"><div><h1>Stories</h1><div class="sub">Tes rendez-vous de la semaine, programmés à l’avance.</div></div>
        <div class="toolbar"><div class="seg"><button class="${f.mode === 'cal' ? 'on' : ''}" data-act="stMode" data-v="cal">Calendrier</button><button class="${f.mode === 'week' ? 'on' : ''}" data-act="stMode" data-v="week">Semaine par semaine</button></div>
        <button class="btn primary" data-act="newStory">${ic('plus')} Story</button></div></div>
      <div class="studio"><div style="min-width:0">
        <div class="sf-bar">${sel('category', App.catList('story').concat([{ id: 'none', label: 'Spontanées' }]), 'Tous les rendez-vous')}${sel('status', App.statusList('story'), 'Statut')}${sel('highlight', App.catList('highlight'), 'À la une')}</div>
        ${nav}${f.mode === 'cal' ? storyCal(ms, list) : storyWeeks(ms, list)}${storyUndated(list)}
      </div>${storySide(all, ms)}</div>`;
  },
};

function storyCal(ms, list) {
  const start = D.weekStart(ms), td = D.today(), m = ms.slice(5, 7), weeks = D.diff(start, D.monthEnd(ms)) >= 35 ? 6 : 5;
  let cells = D.DOW.map(x => `<div class="dow">${x}</div>`).join('');
  for (let i = 0; i < weeks * 7; i++) {
    const d = D.add(start, i), day = list.filter(s => s.date === d).sort(byTime);
    cells += `<div class="day ${d.slice(5, 7) !== m ? 'out' : ''} ${d === td ? 'today' : ''}" data-drop="day|${d}">
      <div class="num"><b>${D.parse(d).getDate()}</b><button class="iconbtn add" data-act="newStory" data-d="${d}">${ic('plus')}</button></div>
      ${day.map(s => { const cat = App.cat('story', s), st = App.status('story', s); return `<div class="cal-item story-item ${st.published ? 'done-st' : ''}" style="--c:${(cat || st).color}" draggable="true" data-drag="stories|${s.id}" data-act="edit" data-coll="stories" data-id="${s.id}" title="${esc(st.label + (cat ? ' · ' + cat.label : '') + ' · ' + plural(nFrames(s), 'écran'))}">${s.time ? `<span class="t">${esc(s.time)}</span>` : ''}${App.scope() === 'all' ? App.cdot(s.companyId) + ' ' : ''}${esc(s.title || 'Sans titre')}${st.published ? ' ✓' : ''}</div>`; }).join('')}
    </div>`;
  }
  return `<div class="cal">${cells}</div>`;
}

/* Semaine par semaine : chaque story avec son fil d'écrans, pour voir la variété des formats */
function storyWeeks(ms, list) {
  const me = D.monthEnd(ms); let ws = D.weekStart(ms), out = '';
  while (ws <= me) {
    const we = D.add(ws, 6), arr = list.filter(s => s.date >= ws && s.date <= we).sort(byTime);
    out += `<section class="sgroup"><h2>${esc(D.weekLabel(ws))}<span>${arr.length ? plural(arr.length, 'story', 'stories') : 'rien de prévu'}</span></h2>
      ${arr.length ? `<div class="slist">${arr.map(storyRow).join('')}</div>` : `<div class="small muted" style="padding:4px 10px"><a href="javascript:void 0" data-act="newStory" data-d="${ws < D.today() && we >= D.today() ? D.today() : ws}">+ Ajouter une story cette semaine</a></div>`}</section>`;
    ws = D.add(ws, 7);
  }
  return out;
}
function storyRow(s) {
  const st = App.status('story', s), cat = App.cat('story', s), hl = highlightOf(s);
  const fmts = (s.frames || []).map(fr => `<span class="fchip">${esc(App.storyFormat(fr.format).label)}</span>`).join('');
  return `<div class="srow" draggable="true" data-drag="stories|${s.id}" data-act="edit" data-coll="stories" data-id="${s.id}">
    <span class="dbadge"><b>${D.parse(s.date).getDate()}</b><span>${esc(D.fmt(s.date, { weekday: 'short' }).replace('.', ''))}</span></span>
    <div class="grow"><div class="srow-title">${App.cdot(s.companyId)} ${esc(s.title || 'Sans titre')}${s.time ? ` <span class="muted small">${esc(s.time)}</span>` : ''}</div>
      ${fmts ? `<div class="fchips">${fmts}</div>` : `<div class="srow-sub">Aucun écran pour l’instant</div>`}</div>
    <div class="srow-tags">${hl ? `<span class="tag outline" title="À la une">★ ${esc(hl.label)}</span>` : ''}${cat ? App.tag(cat).replace('class="tag"', 'class="tag cat"') : ''}${App.tag(st).replace('class="tag"', 'class="tag st"')}</div></div>`;
}
function storyUndated(list) {
  const l = list.filter(s => !s.date);
  return l.length ? `<div class="card" style="margin-top:14px"><div class="card-head"><h3>Sans date</h3></div><div class="rows">${l.map(s => `<div class="row" draggable="true" data-drag="stories|${s.id}"><div class="grow"><div class="title" data-act="edit" data-coll="stories" data-id="${s.id}">${esc(s.title || 'Sans titre')}</div></div>${App.tag(App.status('story', s))}</div>`).join('')}</div></div>` : '';
}

/* Colonne de droite : rythme de la semaine, rendez-vous du mois, stories à la une */
function storySide(all, ms) {
  const td = D.today(), ws = D.weekStart(td), me = D.monthEnd(ms);
  const week = all.filter(s => s.date >= ws && s.date <= D.add(ws, 6)).sort(byTime);
  const month = all.filter(s => s.date >= ms && s.date <= me);
  const cats = App.catList('story').map(c => ({ c, n: month.filter(s => s.category === c.id).length }));
  const hls = App.catList('highlight').map(h => ({ h, n: all.filter(s => s.highlight === h.id).length, pub: all.filter(s => s.highlight === h.id && App.status('story', s).published).length }));
  return `<div class="ig card story-side" style="padding:16px">
    <h3 style="margin-bottom:10px">Cette semaine</h3>
    <div class="wk-strip">${D.DOW.map((l, i) => { const d = D.add(ws, i), n = week.filter(s => s.date === d), c = n[0] && App.cat('story', n[0]); return `<div class="wk-day ${d === td ? 'today' : ''} ${n.length ? 'on' : ''}" style="${c ? `--c:${c.color}` : ''}" title="${esc(n.map(s => s.title).join(' · ') || 'Pas de story')}"><span>${l[0]}</span><i></i></div>`; }).join('')}</div>
    <div class="small muted" style="margin:8px 0 18px">${week.length ? `${plural(week.length, 'story', 'stories')} prévue${week.length > 1 ? 's' : ''} · ${week.filter(s => App.status('story', s).published).length} publiée${week.filter(s => App.status('story', s).published).length > 1 ? 's' : ''}` : 'Rien de prévu cette semaine'}</div>
    <h3 style="margin-bottom:8px">Rendez-vous · ${esc(D.fmt(ms, { month: 'long' }))}</h3>
    <div class="side-list">${cats.map(({ c, n }) => `<button class="side-row" data-act="stfPick" data-k="category" data-v="${c.id}"><span class="dot" style="--c:${c.color}"></span><span class="grow">${esc(c.label)}</span><span class="n">${n}</span></button>`).join('') || '<div class="small muted">Ajoute tes rendez-vous dans Paramètres.</div>'}</div>
    <h3 style="margin:18px 0 8px">Stories à la une</h3>
    <div class="side-list">${hls.map(({ h, n, pub }) => `<button class="side-row" data-act="stfPick" data-k="highlight" data-v="${h.id}"><span class="hl-ring" style="--c:${h.color}"></span><span class="grow">${esc(h.label)}</span><span class="n" title="publiées / prévues">${pub}/${n}</span></button>`).join('') || '<div class="small muted">Aucune pour l’instant.</div>'}</div>
    <div class="small muted" style="margin-top:12px">Chaque semaine, épingle à la une les meilleures stories publiées.</div>
  </div>`;
}

/* ---------- Page dédiée d'une story : le fil d'écrans comme sur le téléphone ---------- */
App.views.story = {
  render() {
    const s = App.get('stories', App.pageId());
    if (!s || s.deletedAt) return `${App.backLink('#/stories')}<div class="page-head"><h1>Story introuvable</h1></div>`;
    const st = App.status('story', s), cat = App.cat('story', s), hl = highlightOf(s), fr = s.frames || [];
    const when = s.date ? App.cap(D.fmt(s.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) + (s.time ? ' à ' + s.time : '') : 'Pas encore programmée';
    const pubSt = App.statusList('story', s.companyId).find(x => x.published);
    return `${App.backLink('#/stories')}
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
        ${s.notes ? `<section class="doc-sec"><h3>Notes</h3><div class="doc-text">${esc(s.notes)}</div></section>` : ''}
        ${(s.files || []).length ? `<section class="doc-sec"><h3>Photos et vidéos</h3><a href="javascript:void 0" data-act="editForm" data-coll="stories" data-id="${s.id}">${plural(s.files.length, 'fichier')} · ouvrir</a></section>` : ''}
      </div>`;
  },
};

App.act.newStory = el => {
  const f = App.state.stf, extra = { date: (el && el.dataset.d) || D.today(), frames: [] };
  if (f.category && f.category !== 'none') extra.category = f.category;
  App.quickCreate('story', extra);
};
App.act.stMode = el => { App.state.stf.mode = el.dataset.v; App.render(); };
App.act.stNav = el => { const d = +el.dataset.dir; App.state.storyDate = d ? D.addMonths(D.monthStart(App.state.storyDate || D.today()), d) : D.today(); App.render(); };
App.act.stfSet = el => { App.state.stf[el.dataset.k] = el.value; App.render(); };
App.act.stfPick = el => { const f = App.state.stf, k = el.dataset.k; f[k] = f[k] === el.dataset.v ? '' : el.dataset.v; App.render(); };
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
