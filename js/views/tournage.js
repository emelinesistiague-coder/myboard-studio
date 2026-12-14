/* Tournage : tous les plans à filmer du mois (scripts vidéo + stories), contenu par contenu, à cocher.
   - Plans d'un script : chaque ligne de « Déroulement des scènes »
   - Plans d'une story : la consigne « à filmer » de chaque écran
   - Plans ajoutés ici : extraShots [{ id, text }] sur le script ou la story
   Les plans filmés sont retenus dans shotsDone (clé = texte du plan), pour survivre à une réécriture de l'ordre. */
'use strict';
App.state.tg = { month: '', type: '', hideDone: false, adding: '' };

const shotKey = (kind, text) => kind + ':' + norm(text).replace(/\s+/g, ' ').trim();
/* « 1. (0-2 s) Gros plan… » → { time: '0-2 s', text: 'Gros plan…' } */
const parseScene = line => {
  let t = line.replace(/^\s*(\d+\s*[.)\-–:]|[-•*])\s*/, '').trim();
  const m = t.match(/^\(([^)]{1,20})\)\s*/);
  return m ? { time: m[1], text: t.slice(m[0].length) } : { time: '', text: t };
};

/* Plans d'un contenu */
App.shotsOf = (coll, o) => {
  const out = [];
  if (coll === 'scripts') String(o.scenes || '').split(/\n+/).map(l => l.trim()).filter(Boolean).forEach(l => {
    const p = parseScene(l); if (p.text) out.push({ key: shotKey('s', l.replace(/^\s*\d+\s*[.)\-–:]\s*/, '')), text: p.text, time: p.time });
  });
  if (coll === 'stories') (o.frames || []).forEach((f, i) => {
    if (f.shoot && f.shoot.trim()) out.push({ key: shotKey('f', f.shoot), text: f.shoot.trim(), time: `écran ${i + 1} · ${App.storyFormat(f.format).label}` });
  });
  (o.extraShots || []).forEach(x => x.text && out.push({ key: 'x:' + x.id, text: x.text, extra: x.id }));
  const all = coll === 'scripts' ? !!App.status('script', o).done : !!App.status('story', o).published;
  const done = new Set(o.shotsDone || []);
  out.forEach(s => s.done = all || done.has(s.key));
  return out;
};

/* Contenus d'un mois qui ont (ou peuvent recevoir) des plans */
const tgItems = month => {
  const ms = month + '-01', me = D.monthEnd(ms), out = [];
  App.list('scripts', s => App.scriptMonth(s) === month).forEach(s => {
    const p = App.list('posts', x => x.scriptId === s.id && x.date).sort((a, b) => a.date.localeCompare(b.date))[0];
    out.push({ coll: 'scripts', o: s, date: p ? p.date : '', shots: App.shotsOf('scripts', s) });
  });
  App.list('stories', s => s.date >= ms && s.date <= me).forEach(s => out.push({ coll: 'stories', o: s, date: s.date, shots: App.shotsOf('stories', s) }));
  return out.sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') || (a.coll === 'scripts' ? -1 : 1) || (a.o.time || '').localeCompare(b.o.time || ''));
};
const tgDefaultMonth = () => {
  const cur = D.today().slice(0, 7);
  for (let k = 0; k < 3; k++) { const m = D.addMonths(cur + '-01', k).slice(0, 7); if (tgItems(m).some(i => i.shots.some(s => !s.done))) return m; }
  return cur;
};

App.views.tournage = {
  render() {
    const f = App.state.tg; if (!f.month) f.month = tgDefaultMonth();
    const all = tgItems(f.month), shots = all.flatMap(i => i.shots), nDone = shots.filter(s => s.done).length;
    const nVid = all.filter(i => i.coll === 'scripts').length, nSto = all.length - nVid;
    let items = all.filter(i => !f.type || i.coll === f.type);
    if (f.hideDone) items = items.filter(i => !i.shots.length || i.shots.some(s => !s.done) || f.adding === i.o.id);
    const seg = (v, l) => `<button class="${f.type === v ? 'on' : ''}" data-act="tgSet" data-k="type" data-v="${v}">${l}</button>`;
    return `
      <div class="page-head"><div><h1>Tournage</h1><div class="sub">Tous les plans à filmer du mois, contenu par contenu.</div></div>
        <div class="tg-month"><button class="btn icon ghost" data-act="tgMonth" data-dir="-1" title="Mois précédent">${ic('left')}</button><b>${esc(App.cap(D.month(f.month + '-01')))}</b><button class="btn icon ghost" data-act="tgMonth" data-dir="1" title="Mois suivant">${ic('right')}</button></div></div>
      ${shots.length ? `<div class="tg-sum card">
        <div class="tg-sum-n"><b>${nDone}</b> / ${plural(shots.length, 'plan')} filmé${shots.length > 1 ? 's' : ''}</div>
        <div class="progress"><i style="width:${Math.round(nDone / shots.length * 100)}%"></i></div>
        <div class="small muted">${plural(nVid, 'vidéo')} · ${plural(nSto, 'story', 'stories')} · ${plural(shots.length - nDone, 'plan')} restant${shots.length - nDone > 1 ? 's' : ''}</div>
      </div>` : ''}
      <div class="tg-bar"><div class="seg">${seg('', 'Tout')}${seg('scripts', 'Vidéos')}${seg('stories', 'Stories')}</div>
        <label class="checkline small"><input type="checkbox" data-change="tgHide" ${f.hideDone ? 'checked' : ''}> Masquer ce qui est déjà filmé</label></div>
      ${items.length ? `<div class="tg-list">${items.map(tgCard).join('')}</div>`
        : `<div class="empty-big"><h2>${all.length ? 'Tout est filmé ✨' : 'Rien à filmer ce mois-ci'}</h2><p>${all.length ? 'Décoche « Masquer ce qui est déjà filmé » pour tout revoir.' : 'Les plans viennent du « Déroulement des scènes » des scripts et des écrans des stories.'}</p></div>`}`;
  },
  after(root) { const i = $('.tg-add input', root); if (i) i.focus(); },
};

function tgCard({ coll, o, date, shots }) {
  const isStory = coll === 'stories', n = shots.filter(s => s.done).length, full = shots.length && n === shots.length;
  const sub = isStory ? o.intention : (o.hook || o.concept);
  const cat = App.cat(isStory ? 'story' : 'script', o);
  const adding = App.state.tg.adding === o.id;
  return `<section class="tg-card ${isStory ? 'is-story' : 'is-video'} ${full ? 'full' : ''}">
    <header class="tg-head" data-act="edit" data-coll="${coll}" data-id="${o.id}" title="Ouvrir ${isStory ? 'la story' : 'le script'}">
      ${date ? `<span class="dbadge"><b>${D.parse(date).getDate()}</b><span>${esc(D.fmt(date, { weekday: 'short' }).replace('.', ''))}</span></span>` : `<span class="dbadge empty">${ic('script')}</span>`}
      <div class="grow">
        <div class="tg-kind">${isStory ? 'Story' : 'Vidéo'}${cat ? ` · ${esc(cat.label)}` : ''}</div>
        <div class="srow-title">${App.cdot(o.companyId) ? App.cdot(o.companyId) + ' ' : ''}${esc(o.title || 'Sans titre')}</div>
        ${sub ? `<div class="tg-sub">${esc(sub)}</div>` : ''}
      </div>
      <span class="tg-count ${full ? 'ok' : ''}">${shots.length ? `${n}/${shots.length}` : '—'}</span>
    </header>
    <div class="tg-shots">
      ${shots.map(s => `<div class="tg-shot ${s.done ? 'on' : ''}">
        <button type="button" class="check ${s.done ? 'on' : ''}" role="checkbox" aria-checked="${s.done}" data-act="tgToggle" data-coll="${coll}" data-id="${o.id}" data-key="${esc(s.key)}" title="${s.done ? 'Pas encore filmé' : 'Filmé'}"></button>
        <div class="grow" data-act="tgToggle" data-coll="${coll}" data-id="${o.id}" data-key="${esc(s.key)}">${s.time ? `<span class="tg-time">${esc(s.time)}</span>` : ''}${s.extra ? '<span class="tg-time tg-new">ajouté</span>' : ''}${esc(s.text)}</div>
        ${s.extra ? `<button class="iconbtn" data-act="tgRemove" data-coll="${coll}" data-id="${o.id}" data-x="${s.extra}" title="Retirer ce plan">${ic('x')}</button>` : ''}
      </div>`).join('') || `<div class="small muted tg-none">Aucun plan écrit pour ce contenu.</div>`}
      ${adding ? `<div class="tg-add"><input class="input" placeholder="Décris le plan, puis Entrée…" data-enter="tgAdd" data-coll="${coll}" data-id="${o.id}">
          <button class="btn ghost" data-act="tgAddCancel">Fermer</button></div>`
        : `<button class="tg-addbtn" data-act="tgAddOpen" data-id="${o.id}">${ic('plus')} Ajouter un plan</button>`}
    </div>
  </section>`;
}

App.act.tgSet = el => { App.state.tg[el.dataset.k] = el.dataset.v; App.render(); };
App.act.tgHide = el => { App.state.tg.hideDone = el.checked; App.render(); };
App.act.tgMonth = el => { const f = App.state.tg; f.month = D.addMonths(f.month + '-01', +el.dataset.dir).slice(0, 7); f.adding = ''; App.render(); };
App.act.tgAddOpen = el => { App.state.tg.adding = el.dataset.id; App.render(); };
App.act.tgAddCancel = () => { App.state.tg.adding = ''; App.render(); };
App.act.tgAdd = el => {
  const o = App.get(el.dataset.coll, el.dataset.id), text = el.value.trim(); if (!o || !text) return;
  o.extraShots = (o.extraShots || []).concat({ id: uid(), text });
  App.put(el.dataset.coll, o); // le champ reste ouvert pour enchaîner les idées
};
App.act.tgRemove = el => {
  const o = App.get(el.dataset.coll, el.dataset.id); if (!o) return;
  o.extraShots = (o.extraShots || []).filter(x => x.id !== el.dataset.x);
  o.shotsDone = (o.shotsDone || []).filter(k => k !== 'x:' + el.dataset.x);
  App.put(el.dataset.coll, o);
};
App.act.tgToggle = el => {
  const coll = el.dataset.coll, o = App.get(coll, el.dataset.id), key = el.dataset.key; if (!o) return;
  const kind = coll === 'scripts' ? 'script' : 'story', st = App.status(kind, o);
  const allDone = coll === 'scripts' ? st.done : st.published;
  if (allDone) return App.toast(coll === 'scripts' ? 'Ce script est marqué « ' + st.label + ' » : change son statut pour décocher' : 'Cette story est déjà publiée');
  const set = new Set(o.shotsDone || []); set.has(key) ? set.delete(key) : set.add(key);
  o.shotsDone = [...set];
  App.put(coll, o);
  const shots = App.shotsOf(coll, o);
  if (shots.length && shots.every(s => s.done) && coll === 'scripts') {
    const tourne = App.statusList('script', o.companyId).find(x => x.done);
    if (tourne) App.toast('Tous les plans de « ' + (o.title || 'ce script') + ' » sont filmés', { label: 'Marquer ' + tourne.label.toLowerCase(), fn: () => { o.status = tourne.id; App.put('scripts', o); } });
  }
};
