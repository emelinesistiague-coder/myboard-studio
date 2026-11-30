/* Tâches & agenda : une seule liste de tâches, quatre façons de la regarder */
'use strict';
App.state.agFilter = { type: 'all', showDone: true, showPosts: true, category: '' };

const agMatch = t => {
  const f = App.state.agFilter;
  if (f.type === 'task' && App.isEvent(t)) return false;
  if (f.type === 'event' && !App.isEvent(t)) return false;
  if (!f.showDone && App.isDone(t)) return false;
  if (f.category && t.category !== f.category) return false;
  return true;
};
const agTasks = fn => App.list('tasks', t => agMatch(t) && fn(t));
/* Ce qui tombe un jour donné : réalisation prévue ce jour, ou échéance ce jour */
App.itemsOn = day => {
  const planned = agTasks(t => (t.sched === 'day' || App.isEvent(t)) && t.date === day);
  const due = agTasks(t => !App.isEvent(t) && t.due === day && !(t.sched === 'day' && t.date === day));
  return { planned: App.sortTasks(planned), due: App.sortTasks(due) };
};
const postsOn = day => App.state.agFilter.showPosts ? App.list('posts', p => p.date === day) : [];
const postChip = p => { const st = App.status('post', p); return `<div class="cal-item post" style="--c:${st.color}" draggable="true" data-drag="posts|${p.id}" data-act="edit" data-coll="posts" data-id="${p.id}" title="Publication · ${esc(st.label)}">${ic('film', 'ico')} ${esc(p.title || 'Sans titre')}</div>`; };
const inlineAdd = (kind, v, ph = '+ Ajouter') => `<input class="inline-add" placeholder="${ph}" data-enter="agAdd" data-kind="${kind}" data-v="${v}" data-focuskey="ag-${kind}-${v}">`;

App.views.agenda = {
  render() {
    const s = App.state, view = s.agendaView || 'week', a = s.agendaDate || D.today(), f = s.agFilter;
    let title = '', body = '';
    if (view === 'day') { title = App.cap(D.long(a)); body = dayView(a); }
    if (view === 'week') { const ws = D.weekStart(a); title = `${D.fmt(ws, { day: 'numeric', month: 'long' })} – ${D.fmt(D.add(ws, 6), { day: 'numeric', month: 'long', year: 'numeric' })}`; body = weekView(ws); }
    if (view === 'month') { title = App.cap(D.month(a)); body = monthList(a); }
    if (view === 'cal') { title = App.cap(D.month(a)); body = calView(a); }
    const cats = App.catList(f.type === 'event' ? 'event' : 'task').concat(f.type === 'all' ? App.catList('event') : []);
    const withBacklog = view === 'day' || view === 'month' || view === 'cal';
    return `
      <div class="page-head"><div><h1>Tâches & agenda</h1><div class="sub">Tes tâches, rendez-vous et repas sur une seule grille, heure par heure.</div></div>
        <div class="toolbar"><button class="btn" data-act="mealAg">${ic('meal')} Repas</button><button class="btn" data-act="quickCreateAg" data-k="event">${ic('clock')} Rendez-vous</button><button class="btn primary" data-act="quickCreateAg" data-k="task">${ic('plus')} Tâche</button></div></div>
      <div class="toolbar" style="justify-content:space-between;margin-bottom:16px">
        <div class="toolbar">
          <div class="seg">${[['day', 'Jour'], ['week', 'Semaine'], ['month', 'Mois'], ['cal', 'Calendrier']].map(([k, l]) => `<button class="${view === k ? 'on' : ''}" data-act="agView" data-v="${k}">${l}</button>`).join('')}</div>
          <button class="btn icon ghost" data-act="agNav" data-dir="-1">${ic('left')}</button>
          <button class="btn sm" data-act="agNav" data-dir="0">Aujourd’hui</button>
          <button class="btn icon ghost" data-act="agNav" data-dir="1">${ic('right')}</button>
          <b style="font-family:var(--serif);font-size:17px;font-weight:500">${esc(title)}</b>
        </div>
        <div class="toolbar">
          <div class="seg">${[['all', 'Tout'], ['task', 'Tâches'], ['event', 'Rendez-vous']].map(([k, l]) => `<button class="${f.type === k ? 'on' : ''}" data-act="agFilter" data-k="type" data-v="${k}">${l}</button>`).join('')}</div>
          <select class="input" style="width:auto;min-height:32px;padding:4px 8px" data-change="agCat"><option value="">Toutes catégories</option>${cats.map(c => `<option value="${c.id}" ${f.category === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}</select>
          <button class="chip ${f.showDone ? 'on' : ''}" data-act="agFilter" data-k="showDone">Terminées</button>
          <button class="chip ${f.showPosts ? 'on' : ''}" data-act="agFilter" data-k="showPosts">${ic('film')} Publications</button>
        </div>
      </div>
      ${withBacklog ? `<div class="agenda-layout"><div style="min-width:0">${body}</div>${backlog()}</div>` : body}`;
  },
};

function backlog(wide) {
  const list = App.sortTasks(App.list('tasks', t => !App.isEvent(t) && t.sched === 'none' && !App.isDone(t) && agMatch(t)));
  return `<div class="card backlog" data-drop="none|">
    <div class="card-head"><h3>À planifier</h3><span class="small muted">${list.length}</span></div>
    <div class="small muted" style="margin-bottom:8px">Tâches sans date. Glisse-les sur un jour, une semaine ou un mois.</div>
    <div style="display:${wide ? 'grid' : 'flex'};${wide ? 'grid-template-columns:repeat(auto-fill,minmax(220px,1fr));' : 'flex-direction:column;'}gap:6px">${list.map(App.miniTask).join('')}</div>
    ${inlineAdd('none', '', '+ Ajouter une tâche sans date')}
  </div>`;
}

/* ---------- Grille horaire (vues Jour et Semaine) ---------- */
const HPX = 48, SNAP = 15, DAYMIN = 24 * 60; // hauteur d'une heure en pixels, pas de 15 minutes
const toMin = t => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? Math.min(DAYMIN - SNAP, +m[1] * 60 + +m[2]) : null; };
const toHM = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.round(m % 60)).padStart(2, '0')}`;
/* Durée saisie librement : « 1 h 30 », « 1h30 », « 45 min », « 2 h », « 1:30 », « 90 » */
App.parseDur = s => {
  s = String(s || '').toLowerCase().replace(',', '.').replace(/\s+/g, ''); if (!s) return null;
  let m = /^(\d+):(\d{1,2})$/.exec(s); if (m) return +m[1] * 60 + +m[2];
  m = /^(?:(\d+(?:\.\d+)?)h(?:eures?|r?s?)?)?(?:(\d+)(?:min(?:utes?)?|mn|m)?)?$/.exec(s);
  if (!m || (!m[1] && !m[2])) return null;
  if (!m[1]) { const n = +m[2]; return /min|mn|m$/.test(s) || n > 12 ? n : n * 60; }
  return Math.round(+m[1] * 60) + (+m[2] || 0);
};
App.fmtDur = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}`;
const itemColor = t => {
  const cat = App.cat(App.isEvent(t) ? 'event' : 'task', t); if (cat) return cat.color;
  if (App.scope() === 'all') return (App.company(t.companyId) || {}).color || 'var(--pri)';
  return App.isEvent(t) ? 'var(--pri)' : App.status('task', t).color;
};
/* Ce qui tombe un jour : à une heure précise (grille) ou sans heure (bande « Journée ») */
const dayData = d => {
  const timed = [], band = [];
  App.sortTasks(agTasks(t => (t.sched === 'day' || App.isEvent(t)) && t.date === d)).forEach(t => (toMin(t.time) != null ? timed : band).push({ coll: 'tasks', o: t }));
  App.sortTasks(agTasks(t => !App.isEvent(t) && t.due === d && !(t.sched === 'day' && t.date === d))).forEach(t => band.push({ coll: 'tasks', o: t, due: 1 }));
  postsOn(d).forEach(p => (toMin(p.time) != null ? timed : band).push({ coll: 'posts', o: p }));
  band.sort((a, b) => (a.coll === 'tasks' && App.isEvent(a.o) ? 0 : 1) - (b.coll === 'tasks' && App.isEvent(b.o) ? 0 : 1));
  return { timed, band };
};
/* Place côte à côte les éléments qui se chevauchent */
const layout = items => {
  items.forEach(x => {
    x.s = toMin(x.o.time);
    const dur = x.coll === 'posts' ? 30 : (App.parseDur(x.o.duration) || (App.isEvent(x.o) ? 60 : 30));
    x.e = Math.min(DAYMIN, x.s + Math.max(SNAP, dur));
  });
  items.sort((a, b) => a.s - b.s || b.e - a.e);
  let cluster = [], end = -1;
  const flush = () => { const cols = []; cluster.forEach(x => { let i = cols.findIndex(e => e <= x.s); if (i < 0) { i = cols.length; cols.push(0); } cols[i] = x.e; x.col = i; }); cluster.forEach(x => x.ncol = cols.length); cluster = []; };
  items.forEach(x => { if (cluster.length && x.s >= end) flush(); cluster.push(x); end = Math.max(cluster.length > 1 ? end : 0, x.e); });
  flush();
  return items;
};
const block = x => {
  const t = x.o, isPost = x.coll === 'posts', isT = !isPost && !App.isEvent(t), done = isT && App.isDone(t);
  const top = x.s / 60 * HPX, h = Math.max(18, (x.e - x.s) / 60 * HPX - 2), w = 100 / x.ncol;
  const color = isPost ? App.status('post', t).color : itemColor(t);
  return `<div class="tg-ev ${isT ? 'is-task' : ''} ${done ? 'done' : ''} ${isPost ? 'is-post' : ''} ${h < 34 ? 'short' : ''}" style="top:${top}px;height:${h}px;left:calc(${x.col * w}% + 1px);width:calc(${w}% - 3px);--c:${color}" data-tg="${x.coll}|${t.id}" data-s="${x.s}" data-e="${x.e}" title="${esc(t.title || '')}">
    ${isT ? `<button class="check ${done ? 'on' : ''}" data-act="toggleTask" data-id="${t.id}" title="${done ? 'Rouvrir' : 'Marquer comme terminée'}"></button>` : ''}
    <div class="tg-ev-b"><div class="tg-ev-n">${isPost ? ic('film') + ' ' : ''}${esc(t.title || 'Sans titre')}${t.seriesId ? '<span class="rep" title="Répété">↻</span>' : ''}</div><div class="tg-ev-t">${toHM(x.s)} – ${toHM(x.e)}</div></div>
    ${isPost ? '' : '<div class="tg-rz" title="Glisser pour changer la durée"></div>'}
  </div>`;
};
const bandChip = x => {
  const t = x.o; if (x.coll === 'posts') return postChip(t);
  const isT = !App.isEvent(t), done = App.isDone(t);
  return `<div class="tg-chip ${done ? 'done' : ''} ${isT ? '' : 'is-ev'}" style="--c:${x.due ? 'var(--danger)' : itemColor(t)}" draggable="true" data-drag="tasks|${t.id}">
    ${isT ? `<button class="check ${done ? 'on' : ''}" data-act="toggleTask" data-id="${t.id}" title="${done ? 'Rouvrir' : 'Marquer comme terminée'}"></button>` : ic('clock')}
    <span class="txt" data-act="edit" data-coll="tasks" data-id="${t.id}" ${x.due ? 'title="Échéance ce jour"' : ''}>${x.due ? '⚑ ' : ''}${esc(t.title || 'Sans titre')}</span></div>`;
};
function timeGrid(days) {
  const td = D.today(), now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes();
  const data = days.map(dayData);
  const heads = days.map(d => `<div class="tg-dh ${d === td ? 'today' : ''}"><button class="tg-dn" data-act="agGoDay" data-d="${d}" title="Voir la journée"><span>${D.DOW[D.dow(d)]}</span><b>${D.parse(d).getDate()}</b></button><button class="iconbtn" data-act="tgNew" data-d="${d}" title="Ajouter ce jour">${ic('plus')}</button></div>`).join('');
  const bands = days.map((d, i) => `<div class="tg-band ${d === td ? 'today' : ''}" data-drop="allday|${d}">${data[i].band.map(bandChip).join('')}</div>`).join('');
  const hours = [...Array(24)].map((_, h) => `<div class="tg-h" style="top:${h * HPX}px">${h ? String(h).padStart(2, '0') + ':00' : ''}</div>`).join('');
  const cols = days.map((d, i) => `<div class="tg-col ${d === td ? 'today' : ''}" data-day="${d}" data-drop="slot|${d}">${layout(data[i].timed).map(block).join('')}${d === td ? `<div class="tg-now" style="top:${nowMin / 60 * HPX}px"></div>` : ''}</div>`).join('');
  return `<div class="tg ${days.length === 1 ? 'tg-1' : ''}" style="--n:${days.length};--hpx:${HPX}px">
    <div class="tg-head"><div class="tg-corner"></div>${heads}<div class="tg-bl">Journée</div>${bands}</div>
    <div class="tg-body"><div class="tg-grid"><div class="tg-gutter">${hours}</div>${cols}</div></div>
  </div>`;
}
const tgHint = () => `<div class="small muted tg-hint">${matchMedia('(pointer: coarse)').matches
  ? 'Touche un créneau pour planifier · appui long sur un élément pour le déplacer, puis sur son bord bas pour changer la durée.'
  : 'Clique ou glisse sur un créneau pour planifier · glisse un élément pour le déplacer, son bord bas pour changer la durée · dépose une tâche sur la grille pour lui donner un jour et une heure.'}</div>`;

function dayView(day) {
  const ws = D.weekStart(day);
  const weekB = App.sortTasks(agTasks(t => !App.isEvent(t) && t.sched === 'week' && t.week === ws && !App.isDone(t)));
  return `${timeGrid([day])}${tgHint()}
  <div class="card" style="margin-top:14px" data-drop="day|${day}"><div class="section-title">Ajouter une tâche ce jour, sans heure</div>${inlineAdd('day', day, '+ Ajouter une tâche ce jour (Entrée)')}</div>
  ${weekB.length ? `<div class="card" style="margin-top:14px" data-drop="week|${ws}"><div class="section-title">Cette semaine, sans jour fixé</div><div class="rows">${weekB.map(t => App.taskRow(t, { showSched: false })).join('')}</div></div>` : ''}`;
}

function weekView(ws) {
  const days = [...Array(7)].map((_, i) => D.add(ws, i));
  const bucket = App.sortTasks(agTasks(t => !App.isEvent(t) && t.sched === 'week' && t.week === ws));
  const backlogList = App.sortTasks(App.list('tasks', t => !App.isEvent(t) && t.sched === 'none' && !App.isDone(t) && agMatch(t)));
  return `${timeGrid(days)}${tgHint()}
    <div class="grid g2" style="margin-top:14px">
      <div class="wcol bucket" data-drop="week|${ws}" style="min-height:120px"><div class="wcol-head"><b>Cette semaine</b><span class="small muted">sans jour fixé · ${bucket.length}</span></div>${bucket.map(App.miniTask).join('')}${inlineAdd('week', ws)}</div>
      <div class="wcol bucket" data-drop="none|" style="min-height:120px"><div class="wcol-head"><b>À planifier</b><span class="small muted">${backlogList.length}</span></div>${backlogList.map(App.miniTask).join('')}${inlineAdd('none', '')}</div>
    </div>`;
}

function monthList(a) {
  const ms = D.monthStart(a), me = D.monthEnd(a), td = D.today(), mk = ms.slice(0, 7);
  const monthB = App.sortTasks(agTasks(t => !App.isEvent(t) && t.sched === 'month' && t.month === mk));
  const weekB = App.sortTasks(agTasks(t => !App.isEvent(t) && t.sched === 'week' && D.add(t.week, 6) >= ms && t.week <= me));
  let days = '';
  for (let d = ms; d <= me; d = D.add(d, 1)) {
    const { planned, due } = App.itemsOn(d), posts = postsOn(d), n = planned.length + due.length + posts.length;
    days += `<div class="mday ${n ? '' : 'empty-day'} ${d === td ? 'today' : ''}" data-drop="day|${d}">
      <div class="dlabel" data-act="agGoDay" data-d="${d}" style="cursor:pointer">${D.fmt(d, { weekday: 'short' })}<b>${D.parse(d).getDate()}</b></div>
      <div class="ditems">${planned.map(t => App.taskRow(t, { showSched: false })).join('')}${due.map(t => App.taskRow(t)).join('')}${posts.map(App.postRow).join('')}</div></div>`;
  }
  return `<div class="card" data-drop="month|${ms}" style="margin-bottom:14px">
      <div class="card-head"><h3>Ce mois-ci, sans jour fixé</h3><span class="small muted">${monthB.length}</span></div>
      ${monthB.length ? `<div class="rows">${monthB.map(t => App.taskRow(t, { showSched: false })).join('')}</div>` : '<div class="empty">Glisse ici les tâches à faire dans le mois, sans jour précis.</div>'}
      ${inlineAdd('month', ms, '+ Ajouter une tâche pour ce mois')}
      ${weekB.length ? `<div class="section-title">Prévues à la semaine</div><div class="rows">${weekB.map(t => App.taskRow(t)).join('')}</div>` : ''}
    </div>
    <div class="card month-list">${days}</div>`;
}

function calView(a) {
  const ms = D.monthStart(a), start = D.weekStart(ms), td = D.today(), m = ms.slice(5, 7);
  let cells = D.DOW.map(x => `<div class="dow">${x}</div>`).join('');
  const weeks = D.diff(start, D.monthEnd(ms)) >= 35 ? 6 : 5;
  for (let i = 0; i < weeks * 7; i++) {
    const d = D.add(start, i), { planned, due } = App.itemsOn(d), posts = postsOn(d);
    const chips = [
      ...planned.map(t => `<div class="cal-item ${App.isDone(t) ? 'done' : ''}" style="--c:${itemColor(t)}" draggable="true" data-drag="tasks|${t.id}" data-act="edit" data-coll="tasks" data-id="${t.id}">${calCheck(t)}${t.time ? `<span class="t">${esc(t.time)}</span>` : ''}${esc(t.title)}</div>`),
      ...due.map(t => `<div class="cal-item ${App.isDone(t) ? 'done' : ''}" style="--c:var(--danger)" draggable="true" data-drag="tasks|${t.id}" data-act="edit" data-coll="tasks" data-id="${t.id}" title="Échéance">${calCheck(t)}⚑ ${esc(t.title)}</div>`),
      ...posts.map(postChip),
    ];
    const max = 4;
    cells += `<div class="day ${d.slice(5, 7) !== m ? 'out' : ''} ${d === td ? 'today' : ''}" data-drop="day|${d}">
      <div class="num"><b data-act="agGoDay" data-d="${d}" style="cursor:pointer">${D.parse(d).getDate()}</b><button class="iconbtn add" data-act="agAddDay" data-d="${d}" title="Ajouter">${ic('plus')}</button></div>
      ${chips.slice(0, max).join('')}${chips.length > max ? `<button class="btn sm ghost" data-act="agGoDay" data-d="${d}">+${chips.length - max} autres</button>` : ''}
    </div>`;
  }
  return `<div class="cal">${cells}</div>`;
}

App.act.agView = el => { App.state.agendaView = el.dataset.v; App.persistState(); App.render(); };
App.act.agNav = el => {
  const s = App.state, dir = +el.dataset.dir, v = s.agendaView || 'week', a = s.agendaDate || D.today();
  if (!dir) s.agendaDate = D.today();
  else s.agendaDate = v === 'day' ? D.add(a, dir) : v === 'week' ? D.add(a, 7 * dir) : D.addMonths(D.monthStart(a), dir);
  App.render();
};
App.act.agGoDay = el => { App.state.agendaView = 'day'; App.state.agendaDate = el.dataset.d; App.render(); };
App.act.agFilter = el => { const f = App.state.agFilter, k = el.dataset.k; if (el.dataset.v) { f[k] = el.dataset.v; f.category = ''; } else f[k] = !f[k]; App.render(); };
App.act.agCat = el => { App.state.agFilter.category = el.value; App.render(); };
App.act.agAddDay = el => App.quickCreate('task', { sched: 'day', date: el.dataset.d });
App.act.quickCreateAg = el => {
  const v = App.state.agendaView, a = App.state.agendaDate || D.today();
  if (el.dataset.k === 'event') App.quickCreate('event', { date: v === 'day' ? a : D.today() });
  else App.quickCreate('task', v === 'day' ? { sched: 'day', date: a } : {});
};
App.act.agAdd = el => {
  const v = el.value.trim(); if (!v) return;
  if (!App.companies().length) return App.act.newCompany();
  const cid = App.defaultCompanyId(), t = { kind: 'task', title: v, companyId: cid, priority: 'mid', status: App.openStatus(cid) };
  App.schedule(t, el.dataset.kind, el.dataset.v);
  if (App.state.agFilter.category) t.category = App.state.agFilter.category;
  App.put('tasks', t);
};

/* Case à cocher dans les pastilles du calendrier mensuel */
const calCheck = t => App.isEvent(t) ? '' : `<button class="check xs ${App.isDone(t) ? 'on' : ''}" data-act="toggleTask" data-id="${t.id}" title="${App.isDone(t) ? 'Rouvrir' : 'Marquer comme terminée'}"></button>`;

/* Garde la position de défilement de la grille d'un rendu à l'autre (7 h à l'ouverture) */
App.views.agenda.after = main => {
  const b = main.querySelector('.tg-body'); if (!b) return;
  b.scrollTop = App.state.tgScroll ?? 7 * HPX;
  b.addEventListener('scroll', () => { App.state.tgScroll = b.scrollTop; }, { passive: true });
};
setInterval(() => { const n = document.querySelector('.tg-now'); if (n) { const d = new Date(); n.style.top = (d.getHours() * 60 + d.getMinutes()) / 60 * HPX + 'px'; } }, 60000);

App.act.tgNew = el => App.slotCreate({ date: el.dataset.d, kind: 'task' });
App.act.mealAg = () => {
  const v = App.state.agendaView, a = App.state.agendaDate || D.today(), td = D.today();
  const date = v === 'day' ? a : (D.weekStart(a) !== D.weekStart(td) ? D.weekStart(a) : td);
  App.slotCreate({ date, meal: true });
};
/* Dépôts sur la grille : sans heure (bande « Journée ») ou à l'heure du créneau visé */
App.dropHandlers.allday = (it, v, coll) => { delete it.time; App.dropHandlers.day(it, v, coll); };
App.dropHandlers.slot = (it, v, coll, e, z) => {
  const r = z.getBoundingClientRect(), m = Math.max(0, Math.min(DAYMIN - SNAP, Math.floor((e.clientY - r.top) / HPX * 60 / SNAP) * SNAP));
  if (coll === 'tasks' && !App.isEvent(it)) App.schedule(it, 'day', v); else it.date = v;
  it.time = toHM(m); App.put(coll, it);
};

/* ---------- Création rapide sur un créneau (rendez-vous, tâche ou repas) ---------- */
const MEALS = [['Petit-déjeuner', 8 * 60], ['Déjeuner', 12 * 60 + 30], ['Dîner', 19 * 60 + 30]];
App.slotCreate = ({ date, start = null, end = null, kind = 'event', meal = false }) => {
  if (!App.companies().length) return App.act.newCompany();
  let k = meal ? 'meal' : kind;
  if (k === 'meal' && start == null) { start = MEALS[1][1]; end = start + 60; }
  const comps = App.scope() === 'all' ? App.companies() : [], defCid = App.defaultCompanyId();
  const PH = { event: 'Ex. Rendez-vous chez le dentiste', task: 'Ex. Envoyer le devis', meal: 'Ex. Salade de lentilles, curry de légumes…' };
  const m = App.modal(`<div class="qc">
    <div class="qc-head"><h3>Planifier</h3><span class="small muted qc-when"></span></div>
    <div class="seg">${[['event', 'Rendez-vous'], ['task', 'Tâche'], ['meal', 'Repas']].map(([v, l]) => `<button type="button" data-k="${v}" class="${k === v ? 'on' : ''}">${l}</button>`).join('')}</div>
    <input class="input qc-title" autofocus>
    <div class="qc-meals"><span class="small muted">Menu :</span>${MEALS.map(([l, mm]) => `<button type="button" class="chip" data-meal="${mm}">${l} · ${toHM(mm)}</button>`).join('')}</div>
    <div class="qc-row">
      <input type="date" class="input qc-date" value="${date}">
      <span class="qc-times"><input type="time" class="input qc-s" step="900" value="${start != null ? toHM(start) : ''}"><span class="muted">→</span><input type="time" class="input qc-e" step="900" value="${end != null ? toHM(Math.min(end, DAYMIN - 1)) : ''}"></span>
    </div>
    <label class="checkline small"><input type="checkbox" class="qc-allday" ${start == null ? 'checked' : ''}> Sans heure (dans « Journée »)</label>
    ${comps.length > 1 ? `<select class="input qc-comp">${comps.map(c => `<option value="${c.id}" ${c.id === defCid ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>` : ''}
    <div class="qc-foot"><button type="button" class="btn ghost" data-x="more">Plus d’options…</button><span style="flex:1"></span><button type="button" class="btn" data-x="0">Annuler</button><button type="button" class="btn primary" data-x="1">Ajouter</button></div>
  </div>`);
  const q = s => m.querySelector(s), title = q('.qc-title'), sIn = q('.qc-s'), eIn = q('.qc-e'), all = q('.qc-allday'), dIn = q('.qc-date');
  const sync = () => {
    m.querySelectorAll('.seg [data-k]').forEach(b => b.classList.toggle('on', b.dataset.k === k));
    title.placeholder = PH[k]; q('.qc-meals').hidden = k !== 'meal';
    [sIn, eIn].forEach(x => x.disabled = all.checked);
    q('.qc-when').textContent = App.cap(D.long(dIn.value || date)) + (all.checked || !sIn.value ? '' : ` · ${sIn.value}${eIn.value ? ' – ' + eIn.value : ''}`);
  };
  const draft = () => {
    const kind2 = k === 'task' ? 'task' : 'event', cid = (q('.qc-comp') || {}).value || defCid;
    const t = { kind: kind2, title: title.value.trim() || { event: 'Rendez-vous', task: 'Nouvelle tâche', meal: 'Repas' }[k], companyId: cid, priority: 'mid', status: App.openStatus(cid), sched: 'day', date: dIn.value || date };
    const s = toMin(sIn.value), e = toMin(eIn.value);
    if (!all.checked && s != null) { t.time = toHM(s); if (e != null && e > s) t.duration = App.fmtDur(e - s); }
    if (k === 'meal') t.category = 'menu';
    else { const fc = App.state.agFilter.category; if (fc && App.catList(kind2, cid).some(c => c.id === fc)) t.category = fc; }
    return t;
  };
  const done = how => {
    if (how === '0') return App.closeModal();
    const t = draft(); App.closeModal();
    if (how === 'more') return App.edit('tasks', t, { isNew: true });
    App.put('tasks', t);
    App.toast(`${t.kind === 'task' ? 'Tâche ajoutée' : k === 'meal' ? 'Repas ajouté au menu' : 'Rendez-vous ajouté'} · ${D.fmt(t.date, { weekday: 'short', day: 'numeric', month: 'short' })}${t.time ? ' · ' + t.time : ''}`);
  };
  m.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.k) { k = b.dataset.k; if (k === 'meal' && all.checked) { all.checked = false; sIn.value = toHM(MEALS[1][1]); eIn.value = toHM(MEALS[1][1] + 60); } sync(); title.focus(); }
    if (b.dataset.meal) { const mm = +b.dataset.meal; all.checked = false; sIn.value = toHM(mm); eIn.value = toHM(mm + 60); sync(); title.focus(); }
    if (b.dataset.x) done(b.dataset.x);
  });
  m.addEventListener('input', sync); m.addEventListener('change', sync);
  sIn.addEventListener('change', () => { const s = toMin(sIn.value), e = toMin(eIn.value); if (s != null && (e == null || e <= s)) eIn.value = toHM(Math.min(DAYMIN - 1, s + 60)); sync(); });
  title.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); done('1'); } });
  sync();
};

/* ---------- Glisser sur la grille : créer, déplacer, changer la durée (souris et tactile) ---------- */
(() => {
  let st = null;
  const minAt = (col, y) => Math.max(0, Math.min(DAYMIN, (y - col.getBoundingClientRect().top) / HPX * 60));
  const snap = m => Math.round(m / SNAP) * SNAP;
  const clearOver = () => document.querySelectorAll('.drop-over').forEach(z => z.classList.remove('drop-over'));
  const label = (el, s, e) => { const t = el.querySelector('.tg-ev-t, .tg-ghost-t'); if (t) t.textContent = `${toHM(s)} – ${toHM(e)}`; };
  const begin = () => {
    if (st.mode === 'create') {
      st.ghost = document.createElement('div'); st.ghost.className = 'tg-ghost'; st.ghost.innerHTML = '<span class="tg-ghost-t"></span>';
      st.col.appendChild(st.ghost); st.range = [st.a, st.a + SNAP];
      Object.assign(st.ghost.style, { top: st.a / 60 * HPX + 'px', height: SNAP / 60 * HPX + 'px' }); label(st.ghost, st.a, st.a + SNAP);
    } else { st.ev.classList.add('tg-drag'); st.ns = st.s; st.ne = st.e; st.nday = st.col.dataset.day; }
    document.body.classList.add('tg-dragging');
  };
  const update = (x, y) => {
    if (st.mode === 'create') {
      const mm = snap(minAt(st.col, y)), s = mm >= st.a ? st.a : mm, e = mm >= st.a ? Math.max(st.a + SNAP, mm) : st.a + SNAP;
      st.range = [s, Math.min(DAYMIN, e)];
      Object.assign(st.ghost.style, { top: s / 60 * HPX + 'px', height: (st.range[1] - s) / 60 * HPX + 'px' }); label(st.ghost, s, st.range[1]);
    } else if (st.mode === 'resize') {
      st.ne = Math.min(DAYMIN, Math.max(st.s + SNAP, snap(minAt(st.col, y))));
      st.ev.style.height = (st.ne - st.s) / 60 * HPX - 2 + 'px'; label(st.ev, st.s, st.ne);
    } else {
      const el = document.elementFromPoint(x, y), col = el && el.closest('.tg-col'), zone = el && el.closest('[data-drop]');
      clearOver(); st.zone = null;
      if (zone && !zone.classList.contains('tg-col')) { st.zone = zone; zone.classList.add('drop-over'); return; }
      const c = col || st.cur || st.col;
      if (c !== st.ev.parentNode) { c.appendChild(st.ev); Object.assign(st.ev.style, { left: '1px', width: 'calc(100% - 4px)' }); }
      st.cur = c; st.nday = c.dataset.day;
      const dur = st.e - st.s; st.ns = Math.max(0, Math.min(DAYMIN - dur, snap(minAt(c, y) - st.grab))); st.ne = st.ns + dur;
      st.ev.style.top = st.ns / 60 * HPX + 'px'; label(st.ev, st.ns, st.ne);
    }
    /* Défilement automatique près des bords de la grille */
    const body = st.col.closest('.tg-body'), r = body.getBoundingClientRect();
    if (y < r.top + 28) body.scrollTop -= 12; else if (y > r.bottom - 28) body.scrollTop += 12;
  };
  const stop = () => { clearTimeout(st.timer); document.body.classList.remove('tg-dragging'); clearOver(); };

  document.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    if (st) { stop(); if (st.ghost) st.ghost.remove(); st = null; } // geste précédent resté en suspens
    const col = e.target.closest && e.target.closest('.tg-col'); if (!col || e.target.closest('button, input, a')) return;
    const ev = e.target.closest('.tg-ev'), touch = e.pointerType !== 'mouse';
    st = { pid: e.pointerId, x0: e.clientX, y0: e.clientY, col, ev, touch, active: !touch, moved: false };
    if (ev) {
      const [coll, id] = ev.dataset.tg.split('|');
      Object.assign(st, { coll, id, s: +ev.dataset.s, e: +ev.dataset.e, mode: e.target.closest('.tg-rz') ? 'resize' : 'move' });
      st.grab = minAt(col, e.clientY) - st.s;
    } else Object.assign(st, { mode: 'create', a: Math.floor(minAt(col, e.clientY) / SNAP) * SNAP });
    if (touch) st.timer = setTimeout(() => { if (st && !st.cancelled) { st.active = true; st.moved = true; if (navigator.vibrate) navigator.vibrate(12); begin(); } }, 380);
    else e.preventDefault(); // pas de sélection de texte pendant le glisser
  });
  document.addEventListener('pointermove', e => {
    if (!st || e.pointerId !== st.pid) return;
    if (!st.active) { if (Math.hypot(e.clientX - st.x0, e.clientY - st.y0) > 8) { clearTimeout(st.timer); st.cancelled = true; } return; }
    if (!st.moved) { if (Math.hypot(e.clientX - st.x0, e.clientY - st.y0) < 4) return; st.moved = true; begin(); }
    update(e.clientX, e.clientY);
  });
  /* Tactile : une fois l'appui long reconnu, le doigt déplace l'élément au lieu de faire défiler */
  document.addEventListener('touchmove', e => { if (st && st.active) e.preventDefault(); }, { passive: false });
  document.addEventListener('contextmenu', e => { if (st && e.target.closest && e.target.closest('.tg-col')) e.preventDefault(); });
  document.addEventListener('pointercancel', e => { if (!st || e.pointerId !== st.pid) return; const was = st.moved; stop(); if (st.ghost) st.ghost.remove(); st = null; if (was) App.render(); });
  document.addEventListener('pointerup', e => {
    if (!st || e.pointerId !== st.pid) return;
    const s = st; stop(); st = null;
    if (s.cancelled) return;
    if (s.mode === 'create') {
      if (s.ghost) s.ghost.remove();
      const a0 = Math.floor(s.a / 30) * 30, [a, b] = s.moved && s.range ? s.range : [a0, Math.min(DAYMIN, a0 + 60)];
      return App.slotCreate({ date: s.col.dataset.day, start: a, end: b });
    }
    const it = App.get(s.coll, s.id); if (!it) return App.render();
    if (!s.moved) return App.edit(s.coll, it);
    if (s.mode === 'resize') {
      if (s.coll !== 'tasks' || s.ne === s.e) return App.render();
      it.duration = App.fmtDur(s.ne - s.s); return App.put(s.coll, it);
    }
    if (s.zone) {
      const [k, v] = s.zone.dataset.drop.split('|'), h = App.dropHandlers[k];
      if (h && k !== 'slot') { delete it.time; return h(it, v, s.coll); }
      return App.render();
    }
    if (s.nday === s.col.dataset.day && s.ns === s.s) return App.render();
    if (s.coll === 'tasks' && !App.isEvent(it)) App.schedule(it, 'day', s.nday); else it.date = s.nday;
    it.time = toHM(s.ns); App.put(s.coll, it);
  });
})();
