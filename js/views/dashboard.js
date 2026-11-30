/* Tableau de bord : chiffres clés, graphiques et ce qui arrive, d'un coup d'œil */
'use strict';

/* ---------- Petits graphiques SVG (sans bibliothèque, fonctionnent hors ligne) ---------- */
const V = App.viz = {};
const SERIES = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)', 'var(--s6)'];
const kfmt = v => Math.abs(v) >= 1000 ? (Math.round(v / 100) / 10).toString().replace('.', ',') + ' k' : String(Math.round(v));
const niceMax = v => { if (v <= 0) return 100; const p = Math.pow(10, Math.floor(Math.log10(v))); return [1, 2, 2.5, 5, 10].map(m => m * p).find(m => m >= v); };
const tip = html => `data-tip="${esc(html)}"`;
const mlabel = m => D.fmt(m, { month: 'short' }).replace('.', '');

/* Courbe lissée + aire dégradée */
V.spark = (vals, { w = 300, h = 70, color = '#fff', id = 'sp' + Math.random().toString(36).slice(2, 7), fill = .28 } = {}) => {
  if (vals.length < 2) vals = [0, ...vals, 0].slice(-2);
  const max = Math.max(...vals, 1), min = Math.min(...vals, 0), dx = w / (vals.length - 1);
  const pts = vals.map((v, i) => [i * dx, h - 4 - (v - min) / (max - min || 1) * (h - 10)]);
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], cx = (x0 + x1) / 2; d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`; }
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="${fill}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
    <path d="${d} L${w},${h} L0,${h} Z" fill="url(#${id})"/><path d="${d}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>`;
};

/* Anneau de progression */
V.ring = (ratio, { size = 54, stroke = 6, color = 'var(--accent)', label = '' } = {}) => {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, v = Math.max(0, Math.min(1, ratio || 0));
  return `<div class="ring" style="width:${size}px;height:${size}px"><svg viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--surface-2)" stroke-width="${stroke}"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c * v} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>
    <span>${label || Math.round(v * 100) + '%'}</span></div>`;
};

/* Barres groupées : chiffre d'affaires et dépenses par mois */
V.bars = rows => {
  const W = 680, H = 250, L = 44, B = 28, T = 10, n = rows.length || 1;
  const max = niceMax(Math.max(...rows.map(r => Math.max(r.revenue, r.expense)), 0));
  const gw = (W - L) / n, bw = Math.max(4, Math.min(26, gw * .3)), y = v => T + (H - T - B) * (1 - v / max);
  const ticks = [0, .25, .5, .75, 1].map(f => `<line class="vgrid" x1="${L}" x2="${W}" y1="${y(max * f)}" y2="${y(max * f)}"/><text class="vaxis" x="${L - 8}" y="${y(max * f) + 3.5}" text-anchor="end">${kfmt(max * f)}</text>`).join('');
  const bar = (x, v, cls) => { const h = Math.max(0, y(0) - y(v)); if (h < .5) return ''; const r = Math.min(4, bw / 2, h); return `<path class="${cls}" d="M${x},${y(0)} V${y(v) + r} Q${x},${y(v)} ${x + r},${y(v)} H${x + bw - r} Q${x + bw},${y(v)} ${x + bw},${y(v) + r} V${y(0)} Z"/>`; };
  const every = n > 12 ? 2 : 1;
  const groups = rows.map((r, i) => {
    const cx = L + i * gw + gw / 2;
    return `<g class="vcol" ${tip(`<b>${esc(App.cap(D.month(r.month)))}</b><div><i style="background:var(--c-rev)"></i>Chiffre d’affaires<span>${eur(r.revenue)}</span></div><div><i style="background:var(--c-exp)"></i>Dépenses<span>${eur(r.expense)}</span></div><div class="sep">Résultat<span>${eur(r.result)}</span></div>`)}>
      <rect class="vhit" x="${L + i * gw + 2}" y="${T}" width="${gw - 4}" height="${H - T - B}" rx="8"/>
      ${bar(cx - bw - 1.5, r.revenue, 'vb1')}${bar(cx + 1.5, r.expense, 'vb2')}
      ${i % every === 0 ? `<text class="vaxis" x="${cx}" y="${H - 8}" text-anchor="middle">${esc(mlabel(r.month))}</text>` : ''}</g>`;
  }).join('');
  return `<div class="vchart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Chiffre d’affaires et dépenses par mois">${ticks}<line class="vbase" x1="${L}" x2="${W}" y1="${y(0)}" y2="${y(0)}"/>${groups}</svg></div>`;
};

/* Anneau de répartition (donut) avec légende chiffrée */
V.donut = (items, { center = '', sub = '' } = {}) => {
  const tot = items.reduce((s, x) => s + x.value, 0), R = 80, r = 56, C = 90;
  let a0 = -Math.PI / 2;
  const pt = (rad, a) => `${C + rad * Math.cos(a)},${C + rad * Math.sin(a)}`;
  const arcs = items.map(x => {
    const da = Math.min(x.value / tot, .99999) * 2 * Math.PI, a1 = a0 + da, big = da > Math.PI ? 1 : 0;
    const d = `M${pt(R, a0)} A${R},${R} 0 ${big} 1 ${pt(R, a1)} L${pt(r, a1)} A${r},${r} 0 ${big} 0 ${pt(r, a0)} Z`; a0 = a1;
    return `<path class="vslice" d="${d}" fill="${x.color}" ${tip(`<b>${esc(x.label)}</b><div>${eur(x.value)}<span>${Math.round(x.value / tot * 100)} %</span></div>`)}/>`;
  }).join('');
  return `<div class="donut-wrap"><div class="donut"><svg viewBox="0 0 180 180" role="img" aria-label="Répartition">${arcs}</svg><div class="donut-c"><b>${center}</b><span>${sub}</span></div></div>
    <div class="dlegend">${items.map(x => `<div><i style="background:${x.color}"></i><span class="grow">${esc(x.label)}</span><b>${eur(x.value)}</b><em>${Math.round(x.value / tot * 100)} %</em></div>`).join('')}</div></div>`;
};

/* Infobulle partagée par tous les graphiques */
(() => {
  let el = null;
  const show = (t, e) => {
    if (!el) { el = document.createElement('div'); el.className = 'viz-tip'; document.body.appendChild(el); }
    el.innerHTML = t.dataset.tip; el.style.opacity = 1;
    const w = el.offsetWidth, h = el.offsetHeight;
    let x = e.clientX + 14, y = e.clientY - h - 12;
    if (x + w > innerWidth - 8) x = e.clientX - w - 14;
    if (y < 8) y = e.clientY + 16;
    el.style.transform = `translate(${x}px,${y}px)`;
  };
  document.addEventListener('pointermove', e => { const t = e.target.closest && e.target.closest('[data-tip]'); if (t) show(t, e); else if (el) el.style.opacity = 0; }, { passive: true });
  document.addEventListener('scroll', () => { if (el) el.style.opacity = 0; }, { passive: true, capture: true });
})();

/* ---------- Données ---------- */
const dashRows = (r, cid) => {
  let s = r.start; if (D.diff(r.start, r.end) < 150) s = D.addMonths(D.monthStart(r.end), -5);
  return App.monthly(D.monthStart(s), r.end, cid);
};
/* Dépenses par catégorie : la couleur suit la catégorie (ordre fixe), jamais son rang */
const expenseSplit = (r, cid) => {
  const cats = App.catList('expense', cid), by = {};
  App.txIn(r.start, r.end, cid).filter(o => o.tx.type === 'expense').forEach(o => { const k = o.tx.category || ''; by[k] = (by[k] || 0) + o.amount; });
  const items = [];
  cats.forEach((c, i) => { if (by[c.id] > 0) items.push({ label: c.label, value: by[c.id], color: i < SERIES.length ? SERIES[i] : 'var(--muted)', other: i >= SERIES.length }); delete by[c.id]; });
  const rest = Object.values(by).reduce((s, v) => s + v, 0) + items.filter(x => x.other).reduce((s, x) => s + x.value, 0);
  const out = items.filter(x => !x.other);
  if (rest > 0) out.push({ label: 'Autres', value: rest, color: 'var(--muted)' });
  return out;
};
/* Dernières dépenses de la période : pour savoir tout de suite à quoi correspond le total */
const recentExpenses = (r, cid) => {
  const occ = App.txIn(r.start, r.end, cid).filter(o => o.tx.type === 'expense').sort((a, b) => b.date.localeCompare(a.date) || b.amount - a.amount);
  if (!occ.length) return '';
  return `<div class="xp-list"><div class="small muted xp-h">Détail des dépenses</div>${occ.slice(0, 4).map(o => { const c = App.catList('expense', o.tx.companyId).find(x => x.id === o.tx.category);
    return `<div class="xp-row" data-act="edit" data-coll="transactions" data-id="${o.tx.id}" title="${esc(o.tx.notes || o.tx.label || '')}"><i style="background:${c ? c.color : 'var(--muted)'}"></i><div class="grow"><div class="xp-l">${esc(o.tx.label || 'Dépense')}</div><div class="small muted">${esc(D.fmt(o.date))}${c ? ' · ' + esc(c.label) : ''}</div></div><b>${eur(o.amount)}</b></div>`; }).join('')}
    ${occ.length > 4 ? `<a class="small link-more" data-act="goFinance" data-tab="expense">Voir les ${occ.length} dépenses ${ic('right')}</a>` : ''}</div>`;
};
/* Visites du site en direct (collecteur) */
const agoTxt = t => { if (!t) return ''; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'à l’instant' : m < 60 ? `il y a ${m} min` : `il y a ${Math.round(m / 60)} h`; };
const liveVisits = cid => {
  if (!App.collectorOn() || !App.collector) return '';
  const st = App.collector.visitStats(cid);
  const head = `<span class="lv-dot"></span><span class="tile-label">Visites du site · en direct</span>`;
  if (!st || st.empty) return `<a class="card sp-12 lv lv-empty" href="#/connections">${head}<span class="small muted">${st && st.needsSite ? 'Ajoute l’adresse de ton site dans la fiche entreprise pour voir ses visites ici.' : 'Aucune visite reçue pour l’instant : vérifie le code de suivi dans Connexions.'}</span></a>`;
  const col = (getComputedStyle(document.documentElement).getPropertyValue('--s4') || '#94c4ef').trim();
  const d = st.prev7 ? Math.round((st.d7 - st.prev7) / st.prev7 * 100) : null;
  const src = (st.srcToday.length ? st.srcToday : st.src30).slice(0, 4);
  return `<div class="card sp-12 lv">
    <div class="lv-main">${head}<div class="lv-num">${App.num(st.today)}<small> aujourd’hui</small></div><div class="small muted">hier ${App.num(st.yesterday)}${st.at ? ' · mis à jour ' + agoTxt(st.at) : ''}</div></div>
    <div class="lv-kpi"><span class="small muted">7 derniers jours</span><b>${App.num(st.d7)}</b>${d === null ? '' : `<span class="pill ${d >= 0 ? 'good' : 'bad'}">${d >= 0 ? '↑' : '↓'} ${Math.abs(d)} %</span>`}</div>
    <div class="lv-kpi"><span class="small muted">30 derniers jours</span><b>${App.num(st.d30)}</b></div>
    <div class="lv-spark" title="Visiteurs par jour, 30 derniers jours">${V.spark(st.days, { w: 260, h: 54, color: col, fill: .3 })}</div>
    <div class="lv-src"><span class="small muted">${st.srcToday.length ? 'Sources aujourd’hui' : 'Sources (30 j)'}</span><div>${src.map(([k, v]) => `<span class="chip">${esc(k)} <b>${App.num(v)}</b></span>`).join('') || '<span class="small muted">—</span>'}</div></div>
  </div>`;
};
const dateBadge = d => `<span class="dbadge"><b>${D.parse(d).getDate()}</b><span>${esc(mlabel(d))}</span></span>`;

App.views.dashboard = {
  render() {
    const p = App.state.period, r = App.range(p), td = D.today(), cid = App.scope() === 'all' ? null : App.scope();
    const cur = App.finSummary(r.start, r.end, cid), prv = App.prevRange(p), prev = App.finSummary(prv.start, prv.end, cid);
    const c = cid ? App.company(cid) : null;
    const rows = dashRows(r, cid), spark = App.monthly(D.addMonths(D.monthStart(r.end), -11), r.end, cid).map(x => x.revenue);
    const margin = cur.revenue ? Math.round(cur.result / cur.revenue * 100) : null;

    /* Tâches */
    const all = App.list('tasks', t => !App.isEvent(t));
    const isToday = t => t.focus === td || (t.sched === 'day' && t.date === td) || t.due === td;
    const todayT = App.sortTasks(all.filter(t => isToday(t) && !App.status('task', t).cancelled));
    const overdue = all.filter(t => !App.isDone(t) && App.isOverdue(t, td) && !isToday(t));
    const ws = D.weekStart(td), we = D.add(ws, 6);
    const weekT = all.filter(t => !App.status('task', t).cancelled && ((t.sched === 'day' && t.date >= ws && t.date <= we) || (t.sched === 'week' && t.week === ws) || (t.due && t.due >= ws && t.due <= we)));
    const weekDone = weekT.filter(App.isDone).length;

    /* Publications du mois */
    const ms = D.monthStart(td), me = D.monthEnd(td);
    const mPosts = App.list('posts', x => x.date >= ms && x.date <= me), mPub = mPosts.filter(x => App.status('post', x).published).length;

    const events = App.list('tasks', t => App.isEvent(t) && t.date >= td).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))).slice(0, 4);
    const posts = App.list('posts', x => x.date && x.date >= td && !App.status('post', x).published).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))).slice(0, 4);
    const projects = App.list('projects', x => !App.status('project', x).done && x.status !== 'idee').slice(0, 4);
    const goals = App.list('goals').map(g => ({ g, pr: App.goalProgress(g) })).slice(0, 3);
    const split = expenseSplit(r, cid);
    const funnels = App.list('funnels', f => !f.archived).map(f => ({ f, a: App.funnelAgg(r.start, r.end, x => x.funnelId === f.id) })).filter(x => x.a.first || x.a.purchases).sort((a, b) => b.a.revenue - a.a.revenue).slice(0, 4);
    const comps = App.scope() === 'all' ? App.companies() : [];

    const hour = new Date().getHours(), hello = hour < 5 ? 'Bonsoir' : hour < 12 ? 'Bonjour' : hour < 18 ? 'Bel après-midi' : 'Bonsoir';
    const deltaPill = (a, b, inv) => { if (!b) return a ? '<span class="pill">nouveau</span>' : ''; const v = (a - b) / Math.abs(b) * 100, good = inv ? v <= 0 : v >= 0; return `<span class="pill ${good ? 'good' : 'bad'}">${v >= 0 ? '↑' : '↓'} ${Math.abs(Math.round(v))} %</span>`; };
    const hasMoney = rows.some(x => x.revenue || x.expense);

    return `
      <div class="dash-head">
        <div><div class="eyebrow">${esc(App.cap(D.fmt(td, { weekday: 'long', day: 'numeric', month: 'long' })))}</div>
          ${c ? `<div class="dash-title">${App.avatar(c, 'lg')}<h1>${esc(c.name)}</h1></div>` : `<h1>${hello} !</h1>`}
          <div class="sub">${[todayT.filter(t => !App.isDone(t)).length ? plural(todayT.filter(t => !App.isDone(t)).length, 'tâche') + ' aujourd’hui' : 'Rien d’urgent aujourd’hui', events.filter(e => e.date === td).length ? plural(events.filter(e => e.date === td).length, 'rendez-vous', 'rendez-vous') : '', overdue.length ? `<span class="down">${plural(overdue.length, 'tâche')} en retard</span>` : ''].filter(Boolean).join(' · ')}</div></div>
        ${App.periodBar('period')}
      </div>

      <div class="dash">
        <div class="hero sp-5" data-act="goFinance">
          <div class="hero-top"><span class="hero-label">${ic('euro')} Chiffre d’affaires · ${esc(r.label)}</span>${deltaPill(cur.revenue, prev.revenue)}</div>
          <div class="hero-value">${eur(cur.revenue)}</div>
          <div class="hero-spark">${V.spark(spark, { w: 400, h: 80, color: 'currentColor' })}</div>
          <div class="hero-foot"><div><span>Résultat</span><b>${eur(cur.result)}</b></div><div><span>Marge</span><b>${margin === null ? '—' : margin + ' %'}</b></div><div><span>12 derniers mois</span><b>${eur(spark.reduce((s, v) => s + v, 0))}</b></div></div>
        </div>

        <div class="tiles sp-7">
          <div class="tile" data-act="goFinance" data-tab="expense"><span class="tile-ic" style="--c:var(--s2)">${ic('wallet')}</span><div class="tile-label">Dépenses</div><div class="tile-value">${eur(cur.expense)}</div><div class="tile-sub">${deltaPill(cur.expense, prev.expense, true) || '<span class="muted">sur la période</span>'}</div></div>
          <div class="tile" data-act="goFinance"><span class="tile-ic" style="--c:var(--s4)">${ic('archive')}</span><div class="tile-label">À mettre de côté</div><div class="tile-value">${eur(cur.provision)}</div><div class="tile-sub muted">cotisations et impôts estimés</div></div>
          <a class="tile" href="#/today"><div class="tile-row"><div><span class="tile-ic" style="--c:var(--s3)">${ic('check')}</span><div class="tile-label">Tâches de la semaine</div><div class="tile-value">${weekDone}<small> / ${weekT.length}</small></div></div>${V.ring(weekT.length ? weekDone / weekT.length : 0, { color: 'var(--s3)' })}</div><div class="tile-sub muted">${overdue.length ? `<span class="down">${overdue.length} en retard</span>` : 'aucune en retard'}</div></a>
          <a class="tile" href="#/content"><div class="tile-row"><div><span class="tile-ic" style="--c:var(--s5)">${ic('film')}</span><div class="tile-label">Publications du mois</div><div class="tile-value">${mPub}<small> / ${mPosts.length}</small></div></div>${V.ring(mPosts.length ? mPub / mPosts.length : 0, { color: 'var(--s5)' })}</div><div class="tile-sub muted">publiées / prévues</div></a>
        </div>

        ${liveVisits(cid)}

        <div class="card sp-8">
          <div class="card-head"><div><h3>Chiffre d’affaires et dépenses</h3><div class="small muted">par mois</div></div>
            <div class="legend2"><span><i style="background:var(--c-rev)"></i>Chiffre d’affaires</span><span><i style="background:var(--c-exp)"></i>Dépenses</span></div></div>
          ${hasMoney ? V.bars(rows) : `<div class="empty-viz">${ic('euro')}<b>Pas encore de chiffres</b><span>Ajoute un revenu ou une dépense avec le bouton +, ou connecte Stripe et PayPal dans Paramètres → Connexions.</span></div>`}
        </div>

        <div class="card sp-4">
          <div class="card-head"><div><h3>Où va l’argent</h3><div class="small muted">dépenses · ${esc(r.label.toLowerCase())}</div></div><a href="#/finance" class="link-more">Finances ${ic('right')}</a></div>
          ${split.length ? V.donut(split, { center: eur(cur.expense), sub: 'dépensés' }) + recentExpenses(r, cid) : `<div class="empty-viz">${ic('wallet')}<b>Aucune dépense</b><span>sur cette période.</span></div>`}
        </div>

        <div class="card sp-4">
          <div class="card-head"><div><h3>Aujourd’hui</h3><div class="small muted">${todayT.filter(App.isDone).length} faite${todayT.filter(App.isDone).length > 1 ? 's' : ''} sur ${todayT.length}</div></div><a href="#/today" class="link-more">Ma journée ${ic('right')}</a></div>
          ${todayT.length ? `<div class="rows">${todayT.slice(0, 5).map(t => App.taskRow(t, { showSched: false })).join('')}</div>${todayT.length > 5 ? `<a href="#/today" class="small">+ ${todayT.length - 5} autres</a>` : ''}` : `<div class="empty-viz sm">${ic('sun')}<b>Journée libre</b><span>Aucune tâche prévue aujourd’hui.</span></div>`}
        </div>

        <div class="card sp-4">
          <div class="card-head"><h3>Prochains rendez-vous</h3><a href="#/agenda" class="link-more">Agenda ${ic('right')}</a></div>
          ${events.length ? `<div class="tl">${events.map(t => `<div class="tl-item" data-act="edit" data-coll="tasks" data-id="${t.id}">${dateBadge(t.date)}<div class="grow"><div class="tl-title">${esc(t.title)}</div><div class="small muted">${App.cdot(t.companyId)} ${esc(D.rel(t.date))}${t.time ? ' · ' + esc(t.time) : ''}</div></div></div>`).join('')}</div>` : `<div class="empty-viz sm">${ic('cal')}<b>Agenda libre</b><span>Aucun rendez-vous à venir.</span></div>`}
        </div>

        <div class="card sp-4">
          <div class="card-head"><h3>Contenus à venir</h3><a href="#/content" class="link-more">Calendrier ${ic('right')}</a></div>
          ${posts.length ? `<div class="tl">${posts.map(x => { const nw = App.network(x), st = App.status('post', x); return `<div class="tl-item" data-act="edit" data-coll="posts" data-id="${x.id}">${dateBadge(x.date)}<div class="grow"><div class="tl-title">${esc(x.title || 'Sans titre')}</div><div class="small muted">${nw ? `<span class="dot" style="--c:${nw.color}"></span> ${esc(nw.label)} · ` : ''}${esc(st.label)}</div></div></div>`; }).join('')}</div>` : `<div class="empty-viz sm">${ic('film')}<b>Rien de planifié</b><span>Planifie ton prochain contenu.</span></div>`}
        </div>

        ${funnels.length ? `<div class="card sp-6">
          <div class="card-head"><div><h3>Tunnels de vente</h3><div class="small muted">${esc(r.label.toLowerCase())}</div></div><a href="#/funnels" class="link-more">Tunnels ${ic('right')}</a></div>
          <div class="fbars">${(() => { const mx = Math.max(...funnels.map(x => x.a.revenue), 1); return funnels.map(({ f, a }) => `<div class="fbar" data-act="edit" data-coll="funnels" data-id="${f.id}">
            <div class="fbar-top"><b>${esc(f.name)}</b><span>${eur(a.revenue)}</span></div>
            <div class="fbar-track"><i style="width:${Math.max(2, a.revenue / mx * 100)}%"></i></div>
            <div class="small muted">${App.num(a.first)} visiteurs · ${plural(a.purchases, 'vente')} · conversion ${a.conversion === null ? '—' : App.pctFmt ? App.pctFmt(a.conversion) : Math.round(a.conversion * 1000) / 10 + ' %'}</div></div>`).join(''); })()}</div>
        </div>` : ''}

        <div class="card ${funnels.length ? 'sp-6' : 'sp-12'}">
          <div class="card-head"><h3>Projets et objectifs</h3><a href="#/projects" class="link-more">Projets ${ic('right')}</a></div>
          ${goals.length ? `<div class="goals">${goals.map(({ g, pr }) => `<div class="goal" data-act="edit" data-coll="goals" data-id="${g.id}">${V.ring(pr.ratio, { size: 64, stroke: 7, color: 'var(--accent)' })}<div><b>${esc(g.title || 'Objectif')}</b><div class="small muted">${g.metric === 'revenue' ? eur(pr.cur) + ' / ' + eur(pr.target) : App.num(pr.cur) + ' / ' + App.num(pr.target)}</div></div></div>`).join('')}</div>` : ''}
          ${projects.length ? `<div class="projs">${projects.map(x => { const pr = App.projectProgress(x); return `<div class="proj" data-act="edit" data-coll="projects" data-id="${x.id}"><div class="fbar-top"><b>${App.cdot(x.companyId)} ${esc(x.name)}</b><span class="small muted">${x.dueDate ? esc(D.fmt(x.dueDate, { day: 'numeric', month: 'short' })) : ''}</span></div><div class="fbar-track grad"><i style="width:${pr === null ? 0 : Math.max(2, pr * 100)}%"></i></div><div class="small muted">${pr === null ? 'Pas encore de tâches liées' : Math.round(pr * 100) + ' % terminé'}</div></div>`; }).join('')}</div>` : ''}
          ${!goals.length && !projects.length ? `<div class="empty-viz sm">${ic('target')}<b>Aucun projet en cours</b><span>Crée un projet ou un objectif pour suivre ta progression.</span></div>` : ''}
        </div>
      </div>

      ${comps.length ? `<div class="section-title" style="margin-top:30px">Mes entreprises</div>
      <div class="comp-grid">${comps.map(co => { const s = App.finSummary(r.start, r.end, co.id), nt = App.list('tasks', t => t.companyId === co.id && !App.isEvent(t) && !App.isDone(t)).length, sp = App.monthly(D.addMonths(D.monthStart(r.end), -5), r.end, co.id).map(x => x.revenue);
        return `<div class="comp-card" data-act="pickCompany" data-id="${co.id}" style="--cc:${co.color}">
          <div class="comp-top">${App.avatar(co, 'lg')}<div class="grow"><b>${esc(co.name)}</b><div class="small muted">${plural(nt, 'tâche')} à faire</div></div>${ic('right')}</div>
          <div class="comp-spark">${V.spark(sp, { w: 240, h: 44, color: co.color, fill: .22 })}</div>
          <div class="comp-foot"><div><span>Chiffre d’affaires</span><b>${eur(s.revenue)}</b></div><div><span>Résultat</span><b>${eur(s.result)}</b></div></div></div>`; }).join('')}
        <div class="comp-card add" data-act="newCompany">${ic('plus')}<span>Nouvelle entreprise</span></div></div>` : ''}`;
  },
};
App.act.goFinance = (b) => { App.state.finPeriod = clone(App.state.period); const t = b && b.dataset && b.dataset.tab; if (t) App.state.finTab = t; App.go('finance'); };
