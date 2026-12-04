#!/usr/bin/env node
/* MYBOARD Studio — liaison avec Claude (Claude Code)
   Lit et écrit dans MYBOARD en passant par ton collecteur Google (la même synchronisation
   que celle qui relie ordinateur et téléphone). Aucune dépendance : Node.js suffit.

   node outils/myboard.js relier [fichier]        enregistre la liaison (fichier « myboard-claude.json » téléchargé
                                                  depuis Paramètres → Connexions → Relier Claude ; cherché aussi dans Téléchargements)
   node outils/myboard.js etat                    vérifie la liaison, liste les entreprises et ce qu'elles contiennent
   node outils/myboard.js lire [--entreprise X] [--type scripts,posts,stories,veille] [--depuis AAAA-MM-JJ] [--captures]
                                                  écrit le contenu dans .claude/myboard-lecture.json et affiche un résumé.
                                                  --captures : télécharge aussi les captures de la Veille dans .claude/myboard-captures/
   node outils/myboard.js decouvrir --entreprise X [--jours 30] [--comptes a,b] [--hashtags x,y] [--top 15]
                                                  veille Instagram : publications récentes des comptes et hashtags suivis
                                                  (fiche entreprise → watch), classées par engagement, dans .claude/myboard-decouverte.json ;
                                                  les images des meilleures dans .claude/myboard-captures/decouverte/
   node outils/myboard.js demandes                scripts demandés depuis l'onglet Veille (bouton « Demander un script à Claude ») et pas encore écrits ;
                                                  détail + captures dans .claude/myboard-demandes.json. « Aucune demande » sinon.
   node outils/myboard.js envoyer paquet.json [--remplacer] [--essai]
                                                  ajoute les éléments du paquet (même format que « Importer des éléments »).
                                                  Un élément déjà présent est laissé tel quel, sauf avec --remplacer.
                                                  Un élément avec "supprimer": true part à la corbeille de l’appli (avec --remplacer).
                                                  --essai : montre ce qui serait envoyé, sans rien envoyer.
*/
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');

const ROOT = path.resolve(__dirname, '..');
const LINK = path.join(ROOT, '.claude', 'myboard-connexion.json');
const COLLS = ['companies', 'tasks', 'posts', 'scripts', 'notes', 'projects', 'goals', 'transactions', 'funnels', 'funnelStats', 'campaigns', 'stories', 'veille'];
const KIND = { stories: 'story', scripts: 'script', posts: 'post', notes: 'note', projects: 'project', tasks: 'task', veille: 'veille' };
const PASTEL = { gris: '#b3aba0', sable: '#e2c497', jaune: '#f2d36b', orange: '#f6b08a', rouge: '#ef9a9a', rose: '#f1a7c4', violet: '#bba4ef', bleu: '#94c4ef', turquoise: '#8ed5c6', vert: '#a3d69c', pistache: '#cfe39a' };

const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const die = m => { console.error('✗ ' + m); process.exit(1); };
const args = process.argv.slice(2), cmd = args[0];
const opt = k => { const i = args.indexOf('--' + k); return i < 0 ? null : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };

/* ---------- Liaison ---------- */
function readLinkFile(f) {
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  if (j.app !== 'myboard-claude' || !j.url || !j.key) die(`${f} n'est pas un fichier de liaison MYBOARD`);
  return j;
}
function link() {
  if (!fs.existsSync(LINK)) die('MYBOARD n’est pas encore relié. Dans l’appli : Paramètres → Connexions → « Relier Claude », puis : node outils/myboard.js relier');
  return readLinkFile(LINK);
}
function relier(src) {
  if (!src) {
    const dirs = [ROOT, path.join(os.homedir(), 'Downloads'), path.join(os.homedir(), 'Téléchargements')];
    const found = dirs.flatMap(d => { try { return fs.readdirSync(d).filter(n => /^myboard-claude.*\.json$/i.test(n)).map(n => path.join(d, n)); } catch (e) { return []; } })
      .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
    if (!found.length) die('Fichier « myboard-claude.json » introuvable (dossier MYBOARD Studio ou Téléchargements).');
    src = found[0];
  }
  const j = readLinkFile(src);
  fs.mkdirSync(path.dirname(LINK), { recursive: true });
  fs.writeFileSync(LINK, JSON.stringify(j));
  try { if (path.resolve(src) !== LINK) fs.unlinkSync(src); } catch (e) { }
  console.log('✓ Liaison enregistrée (' + path.relative(ROOT, LINK) + ', jamais envoyée sur GitHub). Le fichier téléchargé a été supprimé.');
}

/* ---------- Appels au collecteur ---------- */
async function call(action, body = {}, soft) {
  const { url, key } = link();
  const r = await fetch(url, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({}, body, { action, key })) });
  const txt = await r.text(); let j;
  try { j = JSON.parse(txt); } catch (e) { die('Réponse inattendue du collecteur (HTTP ' + r.status + ')'); }
  if (!j.ok) { if (soft) throw new Error(j.error || 'refusé'); die(j.error || 'Le collecteur a refusé la demande'); }
  return j;
}
/* Tout le contenu synchronisé (une synchro sans rien envoyer ne modifie rien) */
async function snapshot() {
  const res = await call('sync', { since: 0, items: {}, purged: [] });
  const data = {}; COLLS.forEach(c => data[c] = (res.items[c] || []).filter(o => !o.deletedAt));
  return { data, files: new Set(res.files || []) };
}
const companyOf = (data, name) => {
  const all = data.companies;
  if (!name) return null;
  const w = norm(name);
  return all.find(c => norm(c.name) === w) || all.find(c => norm(c.name).includes(w)) || die(`Entreprise « ${name} » introuvable. Entreprises : ${all.map(c => c.name).join(', ')}`);
};

/* ---------- Commandes ---------- */
async function etat() {
  const { data, files } = await snapshot();
  console.log('✓ Collecteur joignable, liaison valide.');
  data.companies.filter(c => !c.archived).forEach(c => {
    const n = coll => data[coll].filter(o => o.companyId === c.id).length;
    console.log(`- ${c.name} : ${n('scripts')} scripts, ${n('posts')} publications, ${n('stories')} stories, ${n('tasks')} tâches, ${n('notes')} notes, ${n('projects')} projets`);
  });
  console.log(`  ${files.size} fichiers joints sur le Drive.`);
}

async function lire() {
  const { data } = await snapshot();
  const c = companyOf(data, opt('entreprise'));
  const types = String(opt('type') || 'scripts,posts,stories,tasks,notes,projects').split(',').map(s => s.trim()).filter(t => KIND[t]);
  const depuis = opt('depuis');
  const label = (list, id) => ((list || []).find(x => x.id === id) || {}).label || '';
  const out = { lecture: new Date().toISOString(), entreprises: data.companies.map(x => ({ id: x.id, name: x.name, archived: !!x.archived, statuses: x.statuses, categories: x.categories, networks: x.networks })) };
  types.forEach(t => {
    out[t] = data[t].filter(o => (!c || o.companyId === c.id) && (!depuis || (o.date || o.startDate || o.month || '9999') >= depuis || new Date(o.updatedAt || 0).toISOString().slice(0, 10) >= depuis))
      .map(o => {
        const co = data.companies.find(x => x.id === o.companyId) || {};
        const k = t === 'tasks' ? (o.kind === 'event' ? 'event' : 'task') : KIND[t];
        const x = Object.assign({}, o, { _entreprise: co.name, _statut: label((co.statuses || {})[t === 'tasks' ? 'task' : KIND[t]], o.status), _categorie: label((co.categories || {})[k], o.category), _reseau: label(co.networks, o.network), _alaune: label((co.categories || {}).highlight, o.highlight) });
        delete x._s; return x;
      });
  });
  const f = path.join(ROOT, '.claude', 'myboard-lecture.json');
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify(out, null, 1));
  types.forEach(t => {
    console.log(`\n${t} (${out[t].length})`);
    out[t].sort((a, b) => String(a.date || a.month || a.title || a.name).localeCompare(String(b.date || b.month || b.title || b.name)))
      .forEach(o => console.log(t === 'veille'
        ? `  ${o.id}  ${o.type === 'pub' ? 'pub ' : 'reel'}  [${o.why || o.hook ? 'analysé' : 'à analyser'}]  ${o.account ? '@' + String(o.account).replace(/^@/, '') + ' ' : ''}${o.title || ''}  (${o._entreprise})`
        : `  ${o.id}  ${o.date || o.month || ''}  [${o._statut || '—'}${o._categorie ? ' · ' + o._categorie : ''}]  ${o.title || o.name || String(o.body || '').slice(0, 60)}  (${o._entreprise})`));
  });
  /* Captures de la Veille, pour que Claude puisse les regarder */
  if (opt('captures') && out.veille) {
    const dir = path.join(ROOT, '.claude', 'myboard-captures'); fs.mkdirSync(dir, { recursive: true });
    let n = 0;
    for (const o of out.veille) {
      o._captures = [];
      for (const id of [o.cover, ...(o.files || [])].filter(Boolean)) {
        const ext = { 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'video/mp4': '.mp4' };
        const known = fs.readdirSync(dir).find(x => x.startsWith(id + '.'));
        if (known) { o._captures.push(path.join(dir, known)); continue; }
        try { const r = await call('getFile', { id }, true); const file = path.join(dir, id + (ext[r.type] || '.jpg')); fs.writeFileSync(file, Buffer.from(r.data, 'base64')); o._captures.push(file); n++; }
        catch (e) { console.log(`  ! capture ${id} introuvable sur le Drive (pas encore synchronisée ?)`); }
      }
    }
    fs.writeFileSync(f, JSON.stringify(out, null, 1));
    console.log(`
${n} capture(s) téléchargée(s) dans ${path.relative(ROOT, dir)} (chemins dans _captures).`);
  }
  console.log(`\nDétail complet : ${path.relative(ROOT, f)}`);
}

async function envoyer() {
  const file = args[1]; if (!file || file.startsWith('--')) die('Indique le paquet : node outils/myboard.js envoyer paquet.json');
  const j = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (j.app !== 'myboard-studio' || j.kind !== 'items' || !j.items) die('Ce fichier n’est pas un paquet d’éléments MYBOARD');
  const replace = !!opt('remplacer'), dry = !!opt('essai');
  const { data, files: remoteFiles } = await snapshot();
  const c = JSON.parse(JSON.stringify(companyOf(data, j.company) || die('Le paquet doit nommer son entreprise (« company »)')));
  const now = Date.now(), items = {}, report = [];
  /* Catégories demandées par le paquet */
  let catAdded = [];
  /* Entreprise pas encore mise à jour par l'appli : statuts des stories par défaut (mêmes identifiants que l'appli) */
  if ((j.items || {}).stories && !(c.statuses || {}).story) {
    c.statuses.story = [['Idée', 'gris'], ['À filmer', 'sable'], ['Prête', 'turquoise'], ['Publiée', 'vert', { done: true, published: true }]].map(([label, col, x]) => Object.assign({ id: slug(label), label, color: PASTEL[col] }, x || {}));
    catAdded.push('statuts des stories');
  }
  Object.entries(j.categories || {}).forEach(([kind, list]) => {
    const arr = c.categories[kind] = c.categories[kind] || [];
    list.forEach(x => { if (!arr.some(y => norm(y.label) === norm(x.label))) { arr.push({ id: slug(x.label), label: x.label, color: PASTEL[x.color] || x.color || PASTEL.gris }); catAdded.push(`${kind} « ${x.label} »`); } });
  });
  (j.networks || []).forEach(x => { if (!c.networks.some(y => norm(y.label) === norm(x.label))) { c.networks.push({ id: slug(x.label), label: x.label, color: PASTEL[x.color] || x.color || PASTEL.gris }); catAdded.push(`réseau « ${x.label} »`); } });
  if (j.watch) { const w = c.watch = c.watch || {}; ['accounts', 'keywords', 'hashtags'].forEach(k => { if (!j.watch[k]) return; const cur = w[k] = w[k] || []; const key = x => norm(typeof x === 'string' ? x : x.handle).replace(/^[@#]/, ''); j.watch[k].forEach(x => { if (!cur.some(y => key(y) === key(x))) { cur.push(x); catAdded.push(`veille « ${typeof x === 'string' ? x : '@' + x.handle} »`); } }); }); }
  if (catAdded.length) { c.updatedAt = now; items.companies = [c]; }
  const byLabel = (list, v) => { if (!v) return ''; const f = (list || []).find(x => norm(x.label) === norm(v) || x.id === v); return f ? f.id : ''; };
  const firstOpen = l => ((l || []).find(s => !s.done) || (l || [])[0] || {}).id;
  let added = 0, updated = 0, skipped = 0;
  Object.entries(j.items).forEach(([coll, list]) => {
    if (!KIND[coll]) { report.push(`  ! type ignoré : ${coll}`); return; }
    const kind = KIND[coll];
    (list || []).forEach(src => {
      const cur = src.id && data[coll].find(o => o.id === src.id);
      if (cur && !replace) { skipped++; return; }
      if (cur && cur.companyId !== c.id) die(`${src.id} appartient à une autre entreprise`);
      const o = Object.assign({}, cur && replace ? cur : {}, src, { companyId: c.id });
      if (!o.id) o.id = 'claude-' + now.toString(36) + Math.random().toString(36).slice(2, 8);
      if (coll === 'tasks') { o.kind = o.kind || 'task'; o.status = byLabel(c.statuses.task, src.status) || (cur && cur.status) || firstOpen(c.statuses.task); o.category = byLabel(c.categories[o.kind === 'event' ? 'event' : 'task'], src.category) || (cur && !('category' in src) ? cur.category : ''); }
      else {
        if (c.statuses[kind]) o.status = byLabel(c.statuses[kind], src.status) || (cur && cur.status) || (c.statuses[kind][0] || {}).id;
        o.category = byLabel(c.categories[kind], src.category) || (cur && !('category' in src) ? cur.category : '');
      }
      if ('network' in src) o.network = byLabel(c.networks, src.network);
      if (coll === 'stories' && 'highlight' in src) { o.highlight = byLabel(c.categories.highlight, src.highlight); if (src.highlight && !o.highlight) report.push(`  ! à la une « ${src.highlight} » inconnu pour ${o.title}`); }
      if (src.status && !o.status) report.push(`  ! statut « ${src.status} » inconnu pour ${o.title || o.name}`);
      if (src.category && !o.category) report.push(`  ! catégorie « ${src.category} » inconnue pour ${o.title || o.name}`);
      o.createdAt = (cur && cur.createdAt) || now; o.updatedAt = now; delete o.deletedAt; delete o._s;
      /* "supprimer": true → mis à la corbeille de l'appli (récupérable), avec --remplacer */
      if (src.supprimer) { if (!cur) { report.push(`  ! ${src.id} introuvable, rien à supprimer`); return; } o.deletedAt = now; delete o.supprimer; (items[coll] = items[coll] || []).push(o); updated++; report.push(`  - ${coll.padEnd(8)} ${o.date || ''} ${o.title || o.name || ''} (à la corbeille)`); return; }
      (items[coll] = items[coll] || []).push(o); cur ? updated++ : added++;
      report.push(`  ${cur ? '~' : '+'} ${coll.padEnd(8)} ${o.date || o.month || ''} ${o.title || o.name || String(o.body || '').slice(0, 50)}`);
    });
  });
  const newFiles = (j.files || []).filter(f => !remoteFiles.has(f.id));
  console.log(`${c.name} : ${added} à ajouter, ${updated} à mettre à jour, ${skipped} déjà présents (laissés tels quels)${catAdded.length ? ', créés : ' + catAdded.join(', ') : ''}, ${newFiles.length} image(s).`);
  report.forEach(l => console.log(l));
  if (dry) { console.log('\nEssai : rien n’a été envoyé.'); return; }
  for (const f of newFiles) await call('putFile', { id: f.id, name: f.name, type: f.type, data: String(f.data).replace(/^data:[^,]*,/, '') });
  if (Object.keys(items).length) await call('sync', { since: now, items, purged: [] });
  console.log('\n✓ Envoyé. Ça apparaît dans MYBOARD à la prochaine synchro (quelques secondes si l’appli est ouverte).');
}

/* ---------- Veille Instagram (collecteur v5 : action discover) ---------- */
async function decouvrir() {
  const { data } = await snapshot();
  const c = companyOf(data, opt('entreprise') || die('Indique --entreprise'));
  const w = c.watch || {}, list = v => String(v || '').split(',').map(x => x.trim()).filter(Boolean);
  const accounts = opt('comptes') ? list(opt('comptes')) : (w.accounts || []).map(a => a.handle || a);
  const hashtags = opt('hashtags') ? list(opt('hashtags')) : (w.hashtags || []);
  if (!accounts.length && !hashtags.length) die('Aucun compte ni hashtag suivi pour ' + c.name + ' (fiche entreprise → watch, ou --comptes / --hashtags)');
  const jours = +opt('jours') || 30, since = Date.now() - jours * 864e5, top = +opt('top') || 15;
  const res = await call('discover', { accounts, hashtags, limit: 30 });
  const posts = [];
  res.accounts.forEach(a => (a.media || []).forEach(m => posts.push({ source: '@' + a.username, followers: a.followers, ...m })));
  res.hashtags.forEach(h => (h.media || []).forEach(m => posts.push({ source: '#' + h.tag, followers: 0, ...m })));
  const seen = new Set();
  const recent = posts.filter(m => !seen.has(m.id) && seen.add(m.id) && (!m.timestamp || Date.parse(m.timestamp) >= since)).map(m => {
    const eng = (+m.like_count || 0) + 3 * (+m.comments_count || 0);
    /* Par compte : engagement rapporté à sa moyenne (un reel qui « explose » pour ce compte-là) ; hashtags : engagement brut */
    return Object.assign(m, { reel: m.media_product_type === 'REELS' || m.media_type === 'VIDEO', engagement: eng });
  });
  const avg = {}; recent.forEach(m => { const a = avg[m.source] = avg[m.source] || { n: 0, s: 0 }; a.n++; a.s += m.engagement; });
  recent.forEach(m => { const a = avg[m.source]; m.vsAverage = m.source[0] === '@' && a.n > 2 ? Math.round(m.engagement / (a.s / a.n) * 10) / 10 : null; m.perFollower = m.followers ? Math.round(m.engagement / m.followers * 1000) / 10 : null; });
  recent.sort((a, b) => (b.vsAverage || 0) - (a.vsAverage || 0) || b.engagement - a.engagement);
  const dir = path.join(ROOT, '.claude', 'myboard-captures', 'decouverte'); fs.mkdirSync(dir, { recursive: true });
  for (const m of recent.slice(0, top)) {
    const u = m.thumbnail_url || (m.media_type === 'IMAGE' || m.media_type === 'CAROUSEL_ALBUM' ? m.media_url : '');
    if (!u) continue;
    try { const r = await fetch(u); if (r.ok) { const f = path.join(dir, m.id + '.jpg'); fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); m._image = f; } } catch (e) { }
  }
  const out = { lecture: new Date().toISOString(), entreprise: c.name, depuis: jours + ' jours', erreurs: [...res.accounts, ...res.hashtags].filter(x => x.error).map(x => (x.username ? '@' + x.username : '#' + x.tag) + ' : ' + x.error), comptes: res.accounts.filter(a => !a.error).map(a => ({ username: a.username, name: a.name, bio: a.bio, followers: a.followers, publications: (a.media || []).length })), publications: recent };
  const f = path.join(ROOT, '.claude', 'myboard-decouverte.json'); fs.writeFileSync(f, JSON.stringify(out, null, 1));
  console.log(`Compte utilisé : @${res.me} · ${recent.length} publications sur ${jours} jours`);
  out.erreurs.forEach(e => console.log('  ! ' + e));
  recent.slice(0, top).forEach(m => console.log(`  ${m.vsAverage ? ('x' + m.vsAverage).padEnd(6) : '      '} ${String(m.like_count || 0).padStart(7)} ♥ ${String(m.comments_count || 0).padStart(5)} 💬  ${m.reel ? 'reel' : 'post'}  ${m.source}  ${String(m.caption || '').replace(/\s+/g, ' ').slice(0, 70)}`));
  console.log(`
Détail : ${path.relative(ROOT, f)}`);
}

/* Scripts demandés depuis l'appli : élément de veille avec scriptAsk et sans script existant */
async function demandes() {
  const { data } = await snapshot();
  const live = id => id && data.scripts.some(x => x.id === id);
  const list = data.veille.filter(v => v.scriptAsk && !live(v.scriptId));
  if (!list.length) { console.log('Aucune demande.'); return; }
  const dir = path.join(ROOT, '.claude', 'myboard-captures'); fs.mkdirSync(dir, { recursive: true });
  const ext = { 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'video/mp4': '.mp4' };
  for (const v of list) {
    v._entreprise = (data.companies.find(c => c.id === v.companyId) || {}).name || '';
    v._captures = [];
    for (const id of [v.cover, ...(v.files || [])].filter(Boolean)) {
      const known = fs.readdirSync(dir).find(x => x.startsWith(id + '.'));
      if (known) { v._captures.push(path.join(dir, known)); continue; }
      try { const r = await call('getFile', { id }, true); const file = path.join(dir, id + (ext[r.type] || '.jpg')); fs.writeFileSync(file, Buffer.from(r.data, 'base64')); v._captures.push(file); }
      catch (e) { /* capture pas encore synchronisée */ }
    }
    delete v._s;
    console.log(`  ${v.id}  ${v.type === 'pub' ? 'pub ' : 'reel'}  demandé le ${new Date(v.scriptAsk).toLocaleString('fr-FR')}  ${v.account ? '@' + String(v.account).replace(/^@/, '') + ' ' : ''}${v.title || ''}  (${v._entreprise})`);
  }
  const f = path.join(ROOT, '.claude', 'myboard-demandes.json');
  fs.writeFileSync(f, JSON.stringify({ lecture: new Date().toISOString(), demandes: list }, null, 1));
  console.log(`
${list.length} demande(s). Détail : ${path.relative(ROOT, f)}`);
}

(async () => {
  if (typeof fetch !== 'function') die('Node.js 18 ou plus récent est nécessaire.');
  if (cmd === 'relier') return relier(args[1]);
  if (cmd === 'etat') return etat();
  if (cmd === 'lire') return lire();
  if (cmd === 'envoyer') return envoyer();
  if (cmd === 'decouvrir') return decouvrir();
  if (cmd === 'demandes') return demandes();
  console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0].replace(/^[\s\S]*?\/\*/, '').trim());
})().catch(e => die(e.message || e));
