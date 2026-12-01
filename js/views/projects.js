/* Projets (tableau par statut) & objectifs */
'use strict';
App.views.projects = {
  render() {
    const sts = App.statusList('project');
    const projects = App.list('projects');
    const col = s => {
      const list = projects.filter(p => p.status === s.id).sort((a, b) => prio(a) - prio(b) || (a.dueDate || '9').localeCompare(b.dueDate || '9'));
      return `<div class="board-col" data-drop="project|${s.id}"><div class="head">${App.tag(s)}<span class="small muted">${list.length}</span><button class="iconbtn" style="margin-left:auto" data-act="newProject" data-s="${s.id}">${ic('plus')}</button></div>
        ${list.map(projectCard).join('') || '<div class="small muted" style="padding:6px 4px">—</div>'}</div>`;
    };
    const goals = App.list('goals').sort((a, b) => (b.periodValue || '').localeCompare(a.periodValue || ''));
    const curM = D.today().slice(0, 7), curY = D.today().slice(0, 4);
    const active = goals.filter(g => g.periodValue === curM || g.periodValue === curY), past = goals.filter(g => !active.includes(g));
    return `
      <div class="page-head"><div><h1>Projets & objectifs</h1><div class="sub">Les chantiers importants et ce que tu vises.</div></div>
        <div class="toolbar"><button class="btn" data-act="newGoal">${ic('target')} Objectif</button><button class="btn primary" data-act="newProject">${ic('plus')} Projet</button></div></div>
      <div class="board">${sts.map(col).join('')}</div>
      <div class="section-title" style="margin-top:34px">Objectifs en cours</div>
      ${active.length ? `<div class="cards">${active.map(goalCard).join('')}</div>` : `<div class="card"><div class="empty">Fixe un objectif mensuel ou annuel par entreprise : chiffre d’affaires, publications, tâches… La progression se calcule toute seule.</div></div>`}
      ${past.length ? `<details class="more" style="margin-top:18px"><summary>Objectifs passés et futurs (${past.length})</summary><div class="cards" style="margin-top:12px">${past.map(goalCard).join('')}</div></details>` : ''}`;
  },
};
const prio = p => ({ high: 0, mid: 1, low: 2 }[p.priority] ?? 1);
function projectCard(p) {
  const pr = App.projectProgress(p), ts = App.projectTasks(p), open = ts.filter(t => !App.isDone(t)).length, td = D.today();
  const late = p.dueDate && p.dueDate < td && !App.status('project', p).done;
  return `<div class="icard" draggable="true" data-drag="projects|${p.id}" data-act="openProject" data-id="${p.id}">
    <div style="display:flex;gap:6px;align-items:center">${App.cdot(p.companyId)}<h3 style="flex:1">${esc(p.name)}</h3>${p.priority === 'high' ? App.tag(App.priority('high')) : ''}</div>
    ${p.description ? `<div class="desc">${esc(p.description)}</div>` : ''}
    ${pr !== null ? `<div class="progress"><i style="width:${pr * 100}%"></i></div>` : ''}
    <div class="foot small muted">${ts.length ? `${plural(open, 'tâche')} restante${open > 1 ? 's' : ''}` : 'Aucune tâche'}${p.dueDate ? `<span style="margin-left:auto" class="${late ? 'down' : ''}">${ic('clock')} ${esc(D.fmt(p.dueDate, { day: 'numeric', month: 'short', year: 'numeric' }))}</span>` : ''}</div>
  </div>`;
}
function goalCard(g) {
  const p = App.goalProgress(g), c = App.company(g.companyId);
  const per = g.period === 'year' ? g.periodValue : App.cap(D.month(g.periodValue + '-01'));
  return `<div class="icard" data-act="edit" data-coll="goals" data-id="${g.id}">
    <div style="display:flex;gap:6px;align-items:center">${App.avatar(c)}<span class="small muted">${esc(c ? c.name : '')} · ${esc(per)}</span></div>
    <h3>${esc(g.title)}</h3>
    <div class="progress"><i style="width:${p.ratio * 100}%;${p.ratio >= 1 ? 'background:var(--ok)' : ''}"></i></div>
    <div class="foot small"><b style="font-weight:500">${App.fmtGoal(g, p.cur)}</b><span class="muted">sur ${App.fmtGoal(g, p.target)}</span><span style="margin-left:auto" class="muted">${Math.round(p.ratio * 100)} %</span></div>
  </div>`;
}
App.act.newProject = el => App.quickCreate('project', el && el.dataset.s ? { status: el.dataset.s } : {});
App.act.newGoal = () => App.edit('goals', { companyId: App.defaultCompanyId(), metric: 'revenue', period: 'month', periodValue: D.today().slice(0, 7) }, { isNew: true });

/* Page dédiée d'un projet : #/project?id=… */
App.projectId = () => App.pageId();
/* Date d'une tâche pour le tri chronologique (sans date : à la fin) */
const taskWhen = t => (t.sched === 'day' || App.isEvent(t)) && t.date ? t.date + (t.time || '') : App.taskEnd(t) ? App.taskEnd(t) + '~' : t.due || '9999';
const byWhen = (a, b) => taskWhen(a).localeCompare(taskWhen(b)) || (a.createdAt || 0) - (b.createdAt || 0);
App.views.project = {
  render() {
    const p = App.get('projects', App.projectId());
    if (!p || p.deletedAt) return `<div class="page-head"><div><a href="#/projects" class="small muted">${ic('left')} Projets & objectifs</a><h1>Projet introuvable</h1></div></div>`;
    const td = D.today(), st = App.status('project', p), c = App.company(p.companyId), pr = App.projectProgress(p);
    const ts = App.projectTasks(p).filter(t => !App.status('task', t).cancelled).sort(byWhen);
    const open = ts.filter(t => !App.isDone(t)), done = ts.filter(App.isDone);
    const late = open.filter(t => (App.taskEnd(t) && App.taskEnd(t) < td) || (t.due && t.due < td));
    const dueIn = p.dueDate ? Math.round((new Date(p.dueDate) - new Date(td)) / 864e5) : null;
    const dueTxt = dueIn === null ? '—' : dueIn < 0 ? `dépassée de ${plural(-dueIn, 'jour')}` : dueIn === 0 ? 'aujourd’hui' : `dans ${plural(dueIn, 'jour')}`;
    const k = (v, l, cls = '') => `<div><b class="${cls}">${v}</b><span>${l}</span></div>`;
    const rows = list => `<div class="rows">${list.map(t => App.taskRow(t, { hideProject: true })).join('')}</div>`;
    const dates = [p.startDate && 'Début ' + D.fmt(p.startDate, { day: 'numeric', month: 'long', year: 'numeric' }), p.dueDate && 'Échéance ' + D.fmt(p.dueDate, { day: 'numeric', month: 'long', year: 'numeric' })].filter(Boolean).join(' · ');
    return `
      ${App.backLink('#/projects')}
      <div class="page-head"><div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px">${c ? `${App.avatar(c)}<span class="small muted">${esc(c.name)}</span>` : ''}${App.tag(st)}${p.priority === 'high' ? App.tag(App.priority('high')) : ''}</div>
          <h1>${esc(p.name || 'Sans titre')}</h1>${dates ? `<div class="sub">${esc(dates)}</div>` : ''}</div>
        <button class="btn" data-act="editForm" data-coll="projects" data-id="${p.id}">Modifier le projet</button></div>
      <div class="card" style="margin-bottom:18px">
        <div class="mini-kpis">${k(pr === null ? '—' : Math.round(pr * 100) + ' %', 'avancement')}${k(open.length, open.length > 1 ? 'tâches restantes' : 'tâche restante')}${k(done.length, done.length > 1 ? 'terminées' : 'terminée')}${k(late.length, 'en retard', late.length ? 'down' : '')}${k(esc(dueTxt), 'échéance', dueIn !== null && dueIn < 0 && !st.done ? 'down' : '')}</div>
        <div class="progress" style="margin-top:14px"><i style="width:${(pr || 0) * 100}%"></i></div>
      </div>
      <div class="grid proj-page">
        <div class="card">
          <div class="section-title">À faire<span>${open.length}</span></div>
          ${open.length ? rows(open) : `<div class="empty">${ts.length ? 'Toutes les tâches sont terminées 🎉' : 'Aucune tâche pour l’instant. Ajoute les étapes du projet ci-dessous.'}</div>`}
          <div style="display:flex;gap:6px;margin-top:8px"><input class="inline-add" data-projadd="1" placeholder="+ Ajouter une tâche au projet" style="flex:1" onkeydown="if(event.key==='Enter'){event.preventDefault();App.act.projAddTask()}"><button class="btn sm" data-act="projAddTask">Ajouter</button></div>
          ${done.length ? `<details class="more" style="margin-top:16px"><summary>Terminées (${done.length})</summary>${rows(done)}</details>` : ''}
        </div>
        <div class="card">
          <div class="section-title">Description</div>
          ${p.description ? `<div class="note"><div class="body">${esc(p.description)}</div></div>` : '<div class="empty">Pas de description.</div>'}
          ${p.notes ? `<div class="section-title">Notes</div><div class="note"><div class="body">${esc(p.notes)}</div></div>` : ''}
          ${(p.files || []).length ? `<div class="section-title">Fichiers joints</div><div class="small muted">${plural(p.files.length, 'fichier')} · <a href="javascript:void 0" data-act="editForm" data-coll="projects" data-id="${p.id}">ouvrir</a></div>` : ''}
        </div>
      </div>`;
  },
};
App.act.openProject = el => { location.hash = '#/project?id=' + el.dataset.id; };
App.act.projAddTask = () => {
  const p = App.get('projects', App.projectId()), inp = $('[data-projadd]'), v = inp && inp.value.trim(); if (!p || !v) return;
  App.put('tasks', { kind: 'task', title: v, companyId: p.companyId, projectId: p.id, sched: 'none', priority: 'mid', status: App.openStatus(p.companyId) });
  const n = $('[data-projadd]'); n && n.focus();
};
