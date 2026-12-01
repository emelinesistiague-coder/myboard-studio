/* Page Connexions : brancher le collecteur, puis chaque outil (ventes, réseaux, publicité, site) depuis l'application */
'use strict';
const GUIDE_URL = 'https://github.com/emelinesistiague-coder/myboard-studio/blob/main/collecteur/GUIDE.md';
const ago = t => { if (!t) return 'jamais'; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'à l’instant' : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `il y a ${plural(Math.round(m / 1440), 'jour')}`; };
const copy = (txt, msg) => (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => App.toast(msg)).catch(() => App.toast('Sélectionne le texte pour le copier'));
const UTM_META = 'utm_source=publicite-meta&utm_medium=publicite&utm_campaign={{campaign.name}}';
App.state.cxOpen = App.state.cxOpen || '';
App.state.cxMsg = App.state.cxMsg || {};

/* Logos simplifiés (couleurs officielles, dessin maison) */
const LOGO = {
  stripe: '<svg viewBox="0 0 24 24"><path fill="#fff" d="M13.2 9.3c-1.3-.5-2-.8-2-1.4 0-.5.4-.8 1.2-.8 1.4 0 2.8.5 3.8 1l.6-3.5c-.8-.4-2.4-1-4.6-1-1.6 0-2.9.4-3.8 1.2-1 .8-1.4 1.9-1.4 3.2 0 2.4 1.5 3.4 3.9 4.3 1.5.6 2.1 1 2.1 1.6 0 .6-.5.9-1.4.9-1.1 0-3-.6-4.2-1.3l-.6 3.6c1.1.6 3 1.2 5 1.2 1.7 0 3.1-.4 4-1.2 1-.8 1.5-2 1.5-3.4 0-2.5-1.5-3.5-4.1-4.4z"/></svg>',
  paypal: '<svg viewBox="0 0 24 24"><path fill="#fff" d="M8.3 21H5l2.6-17h6.2c3.3 0 5 1.8 4.5 4.6-.6 3.6-3 5-6.1 5H10l-.9 5.6-.8 1.8zm2.5-9.7h1.4c1.6 0 2.8-.8 3-2.4.2-1.4-.6-2-2-2h-1.6l-.8 4.4z"/></svg>',
  meta: '<svg viewBox="0 0 24 24"><path fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" d="M3 15.5c0-4 2-8 4.5-8 3.5 0 5.5 9 9 9 2 0 3.5-2 3.5-4.5S18.5 7.5 16.5 7.5c-3.5 0-5.5 9-9 9C5 16.5 3 16 3 15.5z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24"><path fill="#fff" d="M10 8.5v7l6-3.5z"/></svg>',
  site: '<svg viewBox="0 0 24 24"><g fill="none" stroke="#fff" stroke-width="1.8"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.6 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.6-3.5-8.5s1-5.9 3.5-8.5z"/></g></svg>',
  tiktok: '<svg viewBox="0 0 24 24"><path fill="#fff" d="M15.5 3c.3 2.3 1.7 3.8 4 4v3c-1.5 0-2.8-.4-4-1.2V15a5.5 5.5 0 1 1-5.5-5.5c.3 0 .6 0 .9.1v3.1a2.5 2.5 0 1 0 1.6 2.3V3h3z"/></svg>',
};
const BG = { stripe: '#635bff', paypal: '#003087', meta: 'linear-gradient(135deg,#0866ff,#a033ff 55%,#ff3d7a)', youtube: '#ff0033', site: 'linear-gradient(135deg,#0fa58a,#2f7fe0)', tiktok: '#111' };

/* ---------- Connexions propres à chaque entreprise ----------
   Quand une entreprise est choisie (en haut à gauche), la page n'affiche que ses comptes,
   plus ceux qui ne sont encore reliés à aucune entreprise (pour pouvoir les lui attribuer). */
const scopeId = () => { const s = App.scope(); return s !== 'all' && App.company(s) ? s : null; };
/* Entreprise d'un compte ou d'un site, sans deviner (null : pas encore relié) */
const ownerOf = (kind, id) => {
  const comps = App.companies({ archived: true });
  const c = comps.find(x => ((x.links || {})[kind] || []).includes(String(id)))
    || (kind === 'host' ? comps.find(x => App.collector.hostsOf(x.id).has(String(id))) : null);
  return c ? c.id : null;
};
const ownerOrSingle = (kind, id) => ownerOf(kind, id) || (App.companies().length === 1 ? App.companies()[0].id : null);
const mine = (kind, id) => { const s = scopeId(); if (!s) return true; const o = ownerOrSingle(kind, id); return !o || o === s; };
function scopedAccounts(acc) {
  const sites = (acc.sites || []).filter(d => mine('host', d.host));
  return Object.assign({}, acc, {
    stripe: (acc.stripe || []).filter(l => mine('stripe', l)),
    paypal: (acc.paypal || []).filter(l => mine('paypal', l)),
    ig: (acc.ig || []).filter(a => mine('ig', a.id)),
    ads: (acc.ads || []).filter(a => mine('ads', a.id)),
    fb: (acc.fb || []).filter(p => mine('fb', p.id)),
    yt: (acc.yt || []).filter(ch => mine('yt', ch.id)),
    sites,
  });
}
/* Relie un compte à une entreprise (et le retire des autres) */
function linkTo(kind, id, cid) {
  id = String(id);
  App.companies({ archived: true }).forEach(c => {
    const l = c.links = c.links || {}; const arr = (l[kind] || []).filter(x => x !== id);
    if (c.id === cid) arr.push(id);
    if (JSON.stringify(arr) !== JSON.stringify(l[kind] || [])) { l[kind] = arr; App.put('companies', c, { silent: true }); }
  });
}

App.views.connections = {
  render() {
    const on = App.collectorOn(), c = App.meta.collector || {}, cache = (App.collector.cache) || {}, all = cache.accounts || {};
    const st = App.collector.status(), sid = scopeId(), co = sid && App.company(sid), acc = scopedAccounts(all);
    const metaN = (acc.ig || []).length + (acc.fb || []).length + (acc.ads || []).length;
    return `
      <div class="page-head"><div><h1>Connexions${co ? ' · ' + esc(co.name) : ''}</h1><div class="sub">${co
        ? `Seuls les comptes de <b>${esc(co.name)}</b> s’affichent ici. Pour une autre entreprise, change d’entreprise en haut à gauche.`
        : App.companies().length > 1 ? 'Toutes tes entreprises. Choisis une entreprise en haut à gauche pour ne voir que ses comptes.' : 'Relie tes outils une seule fois : tes chiffres arrivent tout seuls et tes appareils restent synchronisés.'}</div></div>
        ${on ? `<div class="toolbar"><button class="btn" data-act="cxRefresh">${ic('later')} Tout actualiser</button></div>` : ''}</div>
      ${on ? baseOn(c, cache, st) : baseOff(c)}
      <div class="section-title" style="margin-top:26px">${co ? 'Les outils de ' + esc(co.name) : 'Tes outils'}</div>
      <div class="cx-grid ${on ? '' : 'locked'}">
        ${card('site', 'Site web & tunnels', 'Systeme.io, WordPress, Wix, Shopify… : visiteurs, pages, sources, clics.', siteStatus(cache, acc), siteBody(cache, acc))}
        ${card('stripe', 'Stripe', 'Chaque vente, les frais et les remboursements.', accStatus(acc.stripe.length, 'compte'), keyBody('stripe', acc))}
        ${card('paypal', 'PayPal', 'Chaque vente, les frais et les remboursements.', accStatus(acc.paypal.length, 'compte'), keyBody('paypal', acc))}
        ${card('meta', 'Instagram, Facebook & Pubs Meta', 'Abonnés, publications et leurs statistiques, pages Facebook, dépenses publicitaires.', all.meta && (metaN || !sid) ? metaStatus(cache, acc) : accStatus(0), keyBody('meta', acc))}
        ${card('youtube', 'YouTube', 'Abonnés, vues, j’aime et commentaires de tes vidéos.', all.youtube && (acc.yt.length || !sid) ? accStatus(acc.yt.length || 1, 'chaîne') : accStatus(0), keyBody('youtube', acc))}
        ${card('tiktok', 'TikTok', 'Statistiques de tes vidéos.', { cls: 'soon', label: 'Pas encore possible' }, tiktokBody())}
      </div>
      ${on ? advanced(cache) : ''}`;
  },
};

/* ---------- Bloc collecteur ---------- */
function baseOff(c) {
  return `<div class="cx-base">
    <div class="cx-base-intro"><span class="cx-base-ic">${ic('later')}</span><div><h2>Étape 1 · Ton collecteur Google</h2>
      <p>Un petit programme <b>gratuit</b> qui tourne sur ton compte Google. Il relie ton ordinateur et ton téléphone en direct, et va chercher tes chiffres chez chaque outil. À faire <b>une seule fois</b>, environ 10 minutes.</p></div></div>
    <ol class="cx-steps">
      <li><b>Copie le code du collecteur</b><div class="cx-actions"><button class="btn sm primary" data-act="cxCopyCode">${ic('dl')} Copier le code</button><a class="btn sm" href="https://script.google.com/home/projects/create" target="_blank" rel="noopener">${ic('link')} Ouvrir Google Apps Script</a></div>
        <span>Dans le nouveau projet, efface tout puis colle le code. Enregistre (💾).</span></li>
      <li><b>Lance l’installation</b><span>En haut, choisis la fonction <code>installer</code> puis ▶ Exécuter. Google demande ton accord : <i>Examiner les autorisations → ton compte → Paramètres avancés → Accéder à… → Autoriser</i>. C’est ton propre programme, sur ton propre compte. En bas s’affiche ta <b>clé d’application</b> : copie-la.</span></li>
      <li><b>Publie-le</b><span><i>Déployer → Nouveau déploiement</i> → roue ⚙ → <i>Application Web</i>. Exécuter en tant que : <b>Moi</b>. Qui a accès : <b>Tout le monde</b>. Déployer, puis copie l’<b>URL</b> (elle finit par <code>/exec</code>).</span></li>
      <li><b>Colle les deux ici</b>
        <div class="form-grid" style="margin-top:8px">
          <div class="field full"><label>URL de l’application Web</label><input class="input" id="cx-url" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off"></div>
          <div class="field full"><label>Clé d’application</label><input class="input" id="cx-key" placeholder="affichée après l’installation" autocomplete="off"></div>
        </div>
        <div class="cx-actions"><button class="btn primary" data-act="cxConnect">Connecter</button></div>
        ${c.error ? `<p class="down small">${esc(c.error)}</p>` : ''}</li>
    </ol>
    <div class="small muted">Tout reste gratuit et chez toi : Apps Script, Sheets et Drive sont inclus dans ton compte Google. Tes clés ne quittent jamais ton compte Google.</div>
  </div>`;
}
function baseOn(c, cache, st) {
  const old = App.collector.version && App.collector.version < App.collector.LATEST || App.collector.legacy;
  return `<div class="cx-base on">
    <div class="cx-live">
      <div class="cx-live-dot ${st.cls}"></div>
      <div class="grow"><h2>Ordinateur et téléphone reliés${App.companies().length > 1 ? ' <span class="small muted" style="font-weight:400">· commun à toutes tes entreprises</span>' : ''}</h2>
        <div class="muted">${st.cls === 'ok' ? 'Synchronisation en direct : une modification apparaît sur l’autre appareil en quelques secondes.' : esc(st.label)} · dernière synchro ${ago(c.lastSyncAt)}</div></div>
      <div class="cx-actions"><button class="btn sm" data-act="cxSync">Synchroniser</button></div>
    </div>
    <div class="cx-phone">
      <div><b>Relier un autre appareil</b><div class="small muted">Copie ce lien, envoie-le-toi (message privé, e-mail à toi-même) et ouvre-le sur ton téléphone. C’est tout. Garde-le pour toi : il contient ta clé.</div></div>
      <button class="btn sm primary" data-act="cxCopyLink">${ic('link')} Copier le lien</button>
    </div>
    <div class="cx-phone">
      <div><b>Relier Claude</b><div class="small muted">Pour que Claude (Claude Code, dans le dossier MYBOARD Studio) lise tes scripts et publications et ajoute directement ceux que vous préparez ensemble. Télécharge le fichier de liaison puis dis à Claude « relie MYBOARD ». Garde-le pour toi : il contient ta clé.</div></div>
      <button class="btn sm" data-act="cxClaudeFile">${ic('dl')} Fichier de liaison</button>
    </div>
    ${old ? `<div class="cx-update">${ic('star')}<div class="grow"><b>Nouvelle version du collecteur</b><div class="small">Elle apporte la synchro en direct, YouTube, Facebook et la saisie des clés depuis l’appli. Copie le code, colle-le à la place de l’ancien dans Apps Script, enregistre, puis <i>Déployer → Gérer les déploiements → ✏ → Version : Nouvelle version → Déployer</i>. L’URL ne change pas.</div></div><button class="btn sm primary" data-act="cxCopyCode">Copier le code</button></div>` : ''}
    ${c.error ? `<p class="down small">Collecte : ${esc(c.error)}</p>` : ''}${c.syncError ? `<p class="down small">Synchronisation : ${esc(c.syncError)}</p>` : ''}
  </div>`;
}

/* ---------- Cartes des outils ---------- */
const accStatus = (n, word) => n ? { cls: 'ok', label: word ? `Connecté · ${plural(n, word)}` : 'Connecté' } : { cls: 'todo', label: 'À connecter' };
function metaStatus(cache, acc) {
  const ig = (acc.ig || []).length, fb = (acc.fb || []).length, ads = (acc.ads || []).length;
  return { cls: 'ok', label: 'Connecté · ' + [ig ? ig + ' Instagram' : '', fb ? fb + ' page' + (fb > 1 ? 's' : '') : '', ads ? ads + ' compte pub' : ''].filter(Boolean).join(', ') || 'Connecté' };
}
function siteStats(cache) {
  const from = D.add(D.today(), -29), hosts = {};
  Object.values(cache.visits || {}).forEach(([date, page, source, , , visitors]) => {
    if (date < from) return; const h = String(page).split('/')[0].replace(/^www\./, '').toLowerCase(); if (!h || !mine('host', h)) return;
    const o = hosts[h] = hosts[h] || { host: h, v: 0, src: {} }; o.v += +visitors || 0; o.src[source || 'direct'] = (o.src[source || 'direct'] || 0) + (+visitors || 0);
  });
  return Object.values(hosts).sort((a, b) => b.v - a.v);
}
function siteStatus(cache, acc) { const s = siteStats(cache); return s.length ? { cls: 'ok', label: `Actif · ${App.num(s.reduce((a, x) => a + x.v, 0))} visiteurs sur 30 j` } : (acc.sites || []).length ? { cls: 'ok', label: 'Relié' } : { cls: 'todo', label: 'À connecter' }; }
function card(id, name, desc, status, body) {
  const open = App.state.cxOpen === id;
  return `<div class="cx-card ${open ? 'open' : ''} ${status.cls}">
    <button class="cx-card-head" data-act="cxToggle" data-id="${id}">
      <span class="cx-logo" style="background:${BG[id]}">${LOGO[id]}</span>
      <span class="grow"><b>${esc(name)}</b><span class="small muted">${esc(desc)}</span></span>
      <span class="cx-pill ${status.cls}">${esc(status.label)}</span>${ic(open ? 'down' : 'right')}
    </button>
    ${open ? `<div class="cx-card-body">${App.collectorOn() || id === 'tiktok' ? body : '<div class="small muted">Commence par l’étape 1 (ton collecteur Google), juste au-dessus : c’est lui qui va chercher les chiffres.</div>'}${App.state.cxMsg[id] ? `<div class="cx-msg ${App.state.cxMsg[id].ok ? 'good' : 'bad'}">${esc(App.state.cxMsg[id].text)}</div>` : ''}</div>` : ''}
  </div>`;
}
const field = (src, k, label, ph, type = 'text') => `<div class="field"><label>${esc(label)}</label><input class="input" data-cxf="${src}:${k}" type="${type}" placeholder="${esc(ph)}" autocomplete="off" spellcheck="false"></div>`;
/* Ce que le collecteur a vraiment récupéré pour un compte de paiement : pour vérifier d'un coup d'œil */
const salesLine = (prov, account) => {
  const all = Object.values((App.collector.cache || {}).sales || {}).filter(x => x.provider === prov && String(x.account) === String(account));
  const name = prov === 'stripe' ? 'Stripe' : 'PayPal';
  if (!all.length) return `<div class="small muted cx-sales">Aucune vente reçue de ${name} pour l’instant${prov === 'paypal' ? ' : PayPal met jusqu’à 3 h à rendre une vente visible, et l’option « Transaction search » doit être cochée dans ton app PayPal' : ''}.</div>`;
  const net = x => (x.amount || 0) - (x.refunded || 0);
  const last = all.map(x => x.date).sort().pop(), y = D.today().slice(0, 4);
  const yr = all.filter(x => (x.date || '').startsWith(y));
  const cur = [...new Set(all.map(x => x.currency).filter(c => c && c !== 'EUR'))];
  const owner = App.company(ownerOrSingle(prov, account));
  return `<div class="small muted cx-sales">${plural(all.length, 'vente')} reçue${all.length > 1 ? 's' : ''} · ${eur(yr.reduce((a, x) => a + net(x), 0))} en ${y} · dernière le ${esc(D.fmt(last, { day: 'numeric', month: 'short', year: 'numeric' }))}${owner ? ' · comptée' + (all.length > 1 ? 's' : '') + ' dans ' + esc(owner.name) : ' · <span class="down">pas comptée' + (all.length > 1 ? 's' : '') + ' dans ton CA : choisis l’entreprise juste au-dessus</span>'}${cur.length ? ` · en ${esc(cur.join(', '))} (montants non convertis)` : ''}</div>`;
};
const linkSel = (kind, id, label) => {
  const comps = App.companies({ archived: true });
  const cur = App.company(ownerOf(kind, id));
  const auto = !cur && App.companies().length === 1;
  return `<div class="row"><div class="grow"><b style="font-weight:500">${esc(label)}</b>${auto ? ' <span class="small muted">· relié à ' + esc(App.companies()[0].name) + '</span>' : !cur ? ' <span class="small down">· à relier</span>' : ''}</div>
    ${comps.length > 1 || !auto ? `<select class="input" style="width:auto" data-change="cxLink" data-kind="${kind}" data-id="${esc(id)}"><option value="">${auto ? esc(App.companies()[0].name) : 'Quelle entreprise ?'}</option>${comps.map(x => `<option value="${x.id}" ${cur && cur.id === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>` : ''}</div>`;
};
function keyBody(src, acc) {
  const steps = {
    stripe: `<ol class="cx-mini-steps"><li>Ouvre <a href="https://dashboard.stripe.com/apikeys/create" target="_blank" rel="noopener">Stripe → Développeurs → Clés API → Créer une clé limitée</a> (pas la « clé secrète »).</li><li>Nom : <code>MYBOARD</code>. Mets <b>Lecture</b> sur <b>Charges</b> et <b>Balance</b>, rien d’autre.</li><li>Copie la clé (<code>rk_live_…</code>) et colle-la ici.</li></ol>`,
    paypal: `<ol class="cx-mini-steps"><li>Ouvre <a href="https://developer.paypal.com/dashboard/applications/live" target="_blank" rel="noopener">PayPal Developer → Apps & Credentials → Live</a> (avec ton compte PayPal habituel) → <b>Create App</b>.</li><li>Dans l’app, coche <b>Transaction search</b> et enregistre.</li><li>Copie le <b>Client ID</b> et le <b>Secret</b> ici.</li></ol>`,
    meta: `<ol class="cx-mini-steps"><li>Ton Instagram doit être un compte <b>professionnel</b> relié à ta <b>Page Facebook</b>.</li><li>Sur <a href="https://developers.facebook.com/apps/creation/" target="_blank" rel="noopener">developers.facebook.com</a>, crée une app de type <b>Entreprise</b> (nom : MYBOARD).</li><li>Sur <a href="https://business.facebook.com/settings/system-users" target="_blank" rel="noopener">Business → Utilisateurs système</a> : ajoute <b>MYBOARD</b> (Admin), donne-lui accès à ta Page, ton Instagram et ton compte pub.</li><li><b>Générer un token</b> : app MYBOARD, expiration <b>Jamais</b>, coche <code>instagram_basic</code>, <code>instagram_manage_insights</code>, <code>pages_show_list</code>, <code>pages_read_engagement</code>, <code>ads_read</code>, <code>business_management</code>. Colle-le ici.</li></ol>`,
    youtube: `<ol class="cx-mini-steps"><li>Ouvre <a href="https://console.cloud.google.com/apis/library/youtube.googleapis.com" target="_blank" rel="noopener">Google Cloud → YouTube Data API v3</a> avec ton compte Google, crée un projet (« MYBOARD ») et clique sur <b>Activer</b>. Gratuit, sans carte bancaire.</li><li><a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener">Identifiants → Créer des identifiants → Clé API</a>. Copie-la ici.</li><li>Indique le nom de ta chaîne tel qu’il apparaît dans son adresse (<code>@machaine</code>). Plusieurs chaînes : sépare-les par une virgule.</li></ol>`,
  }[src];
  const form = {
    stripe: `<div class="form-grid">${field('stripe', 'label', 'Nom du compte', 'ex. LUMIERE')}${field('stripe', 'key', 'Clé limitée', 'rk_live_…', 'password')}</div>`,
    paypal: `<div class="form-grid">${field('paypal', 'label', 'Nom du compte', 'ex. LUMIERE')}<div></div>${field('paypal', 'id', 'Client ID', 'AXy…', 'password')}${field('paypal', 'secret', 'Secret', 'EBc…', 'password')}</div>`,
    meta: `<div class="form-grid"><div class="field full"><label>Token d’accès (utilisateur système)</label><input class="input" data-cxf="meta:token" type="password" placeholder="EAAG…" autocomplete="off"></div></div>`,
    youtube: `<div class="form-grid">${field('youtube', 'key', 'Clé API', 'AIza…', 'password')}${field('youtube', 'channels', 'Chaîne(s)', '@machaine')}</div>`,
  }[src];
  const connected = {
    stripe: (acc.stripe || []).map(l => linkSel('stripe', l, 'Stripe · ' + l) + salesLine('stripe', l) + rm('STRIPE_' + l)),
    paypal: (acc.paypal || []).map(l => linkSel('paypal', l, 'PayPal · ' + l) + salesLine('paypal', l) + rm('PAYPAL_' + l)),
    meta: [...(acc.ig || []).map(a => linkSel('ig', a.id, 'Instagram · @' + a.username)), ...(acc.ads || []).map(a => linkSel('ads', a.id, 'Compte pub · ' + a.name)), ...(acc.fb || []).map(p => linkSel('fb', p.id, 'Page Facebook · ' + p.name) + `<div class="small muted" style="margin:-4px 0 6px">${App.num(((App.collector.cache.fb || []).find(x => x.id === p.id) || {}).followers || 0)} abonnés</div>`), ...(acc.meta ? [shared('META_TOKEN', 'le token Meta', 'Retirer le token')] : [])],
    youtube: [...(acc.yt || []).map(ch => { const d = ((App.collector.cache.yt || []).find(x => x.id === ch.id) || {}); return linkSel('yt', ch.id, `YouTube · ${ch.name}`) + `<div class="small muted" style="margin:-4px 0 6px">${App.num(d.subscribers)} abonnés · ${App.num(d.views)} vues au total</div>`; }), ...(acc.youtube ? [shared('YT_KEY', 'la clé YouTube', 'Retirer la clé')] : [])],
  }[src];
  const has = connected.length > 0, sid = scopeId(), many = App.companies().length > 1;
  const sharedKey = (src === 'meta' || src === 'youtube') && many;
  return `${has ? `<div class="cx-connected"><div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><span class="small muted grow">${sid ? 'Comptes de ' + esc(App.company(sid).name) : 'Comptes connectés'}</span><button class="btn sm" data-act="cxRetest" data-src="${src}">${ic('later')} Retester</button></div><div class="rows">${connected.join('')}</div></div>` : ''}
    <details class="cx-add" ${has ? '' : 'open'}><summary>${has ? (src === 'stripe' || src === 'paypal' ? 'Ajouter un autre compte' : sharedKey ? 'Remplacer la clé (commune à toutes tes entreprises)' : 'Remplacer la clé') : 'Comment faire'}</summary>
      ${sid && (src === 'stripe' || src === 'paypal') ? `<div class="small muted" style="margin:4px 0 8px">Le compte ajouté ici sera relié à <b>${esc(App.company(sid).name)}</b>.</div>` : ''}
      ${sharedKey ? `<div class="small muted" style="margin:4px 0 8px">Une seule clé sert pour toutes tes entreprises : chaque compte trouvé se relie ensuite à son entreprise${sid ? ` (les nouveaux vont à <b>${esc(App.company(sid).name)}</b>)` : ''}.</div>` : ''}
      ${steps}${form}
      <div class="cx-actions"><button class="btn primary" data-act="cxSaveKey" data-src="${src}">${ic('check')} Enregistrer et tester</button><span class="small muted">La clé est envoyée directement à ton collecteur Google, l’appli ne la garde pas.</span></div>
      ${src === 'meta' ? `<div class="section-title">Pour suivre tes pubs jusqu’à la vente</div><div class="small muted" style="margin-bottom:6px">Dans chaque publicité (Gestionnaire de publicités → Publicité → Paramètres d’URL), colle :</div><div style="display:flex;gap:6px"><input class="input mono" readonly value="${esc(UTM_META)}" onclick="this.select()"><button class="btn sm" data-act="cxCopyUtm">Copier</button></div>` : ''}
    </details>`;
}
const rm = (name, label) => `<div style="text-align:right;margin:-2px 0 6px"><button class="btn sm ghost danger" data-act="cxRemoveKey" data-name="${name}">${esc(label || 'Retirer')}</button></div>`;
/* Clé commune à toutes les entreprises (Meta, YouTube) : on ne la retire que depuis « Toutes les entreprises » */
const shared = (name, what, label) => scopeId() && App.companies().length > 1
  ? `<div class="small muted" style="margin:2px 0 6px">${esc(what.charAt(0).toUpperCase() + what.slice(1))} est commun${/^la /.test(what) ? 'e' : ''} à toutes tes entreprises : pour ${/^la /.test(what) ? 'la' : 'le'} retirer, choisis « Toutes les entreprises » en haut à gauche.</div>`
  : rm(name, label);
/* Site qui expose /api/myboard (ex. bayrati.com, nomadease.fr) : adresse + clé, stockées dans le collecteur */
const directForm = has => `<details class="cx-add"><summary>${has ? 'Relier un autre site directement' : 'Ton site a sa propre mesure d’audience ? Le relier directement'}</summary>
  <div class="small muted" style="margin:4px 0 10px">Pour les sites faits sur mesure qui proposent une adresse de statistiques pour MYBOARD (/api/myboard) : pas de code à coller, il suffit de l’adresse du site et de sa clé.</div>
  <div class="form-grid">${field('site', 'label', 'Nom du site', 'ex. NOMADEASE')}${field('site', 'url', 'Adresse du site', 'https://nomadease.fr')}${field('site', 'key', 'Clé MYBOARD du site', 'clé secrète (24 caractères ou plus)', 'password')}</div>
  <div class="cx-actions"><button class="btn primary" data-act="cxSaveKey" data-src="site">${ic('check')} Enregistrer et tester</button><span class="small muted">La clé est envoyée directement à ton collecteur Google, l’appli ne la garde pas.</span></div>
</details>`;
function siteBody(cache, acc) {
  const s = siteStats(cache), direct = acc.sites || [], hostRow = (h, extra) => linkSel('host', h, h).replace('</b>', '</b>' + (extra || ''));
  return `${direct.length ? `<div class="cx-connected"><div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><span class="small muted grow">Sites reliés directement (ils ont leur propre mesure d’audience)</span><button class="btn sm" data-act="cxRetest" data-src="site">${ic('later')} Retester</button></div><div class="rows">${direct.map(d => hostRow(d.host, ' <span class="small muted">· rien à coller sur ce site</span>') + rm('SITE_' + d.name)).join('')}</div></div>` : ''}${directForm(direct.length)}${s.length ? `<div class="cx-connected"><div class="small muted" style="margin-bottom:6px">Sites qui envoient leurs visites (30 derniers jours)</div><div class="rows">${s.slice(0, 8).map(h => { const top = Object.entries(h.src).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ${Math.round(v / (h.v || 1) * 100)} %`).join(' · '); return hostRow(h.host) + `<div class="row" style="margin-top:-6px"><div class="grow small muted">${esc(top)}</div><b>${App.num(h.v)}</b><span class="small muted">visiteurs</span></div>`; }).join('')}</div></div>` : ''}
    <ol class="cx-mini-steps"><li>Copie ton code de suivi :<div class="cx-actions"><button class="btn sm primary" data-act="cxCopySnippet">${ic('dl')} Copier le code de suivi</button></div></li>
      <li>Colle-le une seule fois dans l’en-tête de ton site :
        <div class="cx-where">
          <div><b>Systeme.io</b><span>Réglages du tunnel ⚙ → Code de suivi (en-tête), ou Paramètres → Code de suivi pour tous tes tunnels.</span></div>
          <div><b>WordPress</b><span>Extension gratuite « WPCode » → Header & Footer → En-tête.</span></div>
          <div><b>Wix</b><span>Paramètres → Code personnalisé → Ajouter dans l’en-tête, toutes les pages.</span></div>
          <div><b>Shopify</b><span>Boutique en ligne → Thèmes → Modifier le code → theme.liquid, juste avant &lt;/head&gt;.</span></div>
          <div><b>Squarespace</b><span>Paramètres → Avancé → Injection de code → En-tête.</span></div>
        </div></li>
      <li>Les visites arrivent dans l’heure. Pour tes tunnels, indique l’adresse de chaque page dans ses étapes (Tunnels de vente) : les visiteurs sont alors comptés étape par étape.</li></ol>
    <div class="small muted">Aucune donnée personnelle : un identifiant au hasard, la page vue et la source (Instagram, Google, TikTok, pub…). Mentionne la mesure d’audience dans ta politique de confidentialité.</div>`;
}
function tiktokBody() {
  return `<p class="small" style="margin-top:0">TikTok ne donne accès aux statistiques d’un compte qu’aux applications qu’il a <b>validées</b> (dossier, vérification du site, examen par TikTok). Ce n’est pas faisable simplement et gratuitement pour un usage personnel aujourd’hui.</p>
    <div class="small muted">En attendant : le code de suivi de ton site reconnaît déjà les visiteurs qui viennent de <b>TikTok</b> (ils apparaissent comme source « tiktok » dans Tunnels → Marketing). Et tu peux noter les vues d’une vidéo dans sa fiche publication.</div>`;
}

/* ---------- Zone avancée ---------- */
function advanced(cache) {
  const unknown = Object.entries(App.collector.unknownPages || {}).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const unmatched = (App.collector.unmatchedSales || []).slice(-8).reverse();
  const errs = (cache.errors || []).slice(-6).reverse();
  if (!unknown.length && !unmatched.length && !errs.length && !App.collector.unassigned) return `<div class="cx-foot"><button class="btn sm ghost danger" data-act="cxDisconnect">Déconnecter cet appareil</button></div>`;
  return `<div class="section-title" style="margin-top:26px">À vérifier</div><div class="grid g2">
    ${App.collector.unassigned ? `<div class="card" style="grid-column:1/-1"><span class="down">${plural(App.collector.unassigned, 'élément')} en attente</span> <span class="muted">: ouvre les cartes ci-dessus et choisis l’entreprise de chaque compte.</span></div>` : ''}
    ${unknown.length ? `<div class="card"><div class="card-head"><h3>Pages visitées hors tunnels</h3></div><div class="small muted" style="margin-bottom:8px">Ajoute leur adresse à une étape de tunnel pour les compter dans le tunnel.</div><div class="rows">${unknown.map(([p, n]) => `<div class="row"><div class="grow small" style="word-break:break-all">${esc(p)}</div><span class="small muted">${App.num(n)}</span></div>`).join('')}</div></div>` : ''}
    ${unmatched.length ? `<div class="card"><div class="card-head"><h3>Ventes sans tunnel</h3></div><div class="small muted" style="margin-bottom:8px">Bien comptées dans Finances. Pour les rattacher, ajoute un mot de leur libellé dans « Mots-clés des ventes » du tunnel.</div><div class="rows">${unmatched.map(s => `<div class="row"><div class="grow small">${esc(s.description || s.product || 'Vente sans libellé')}</div><span class="small muted">${esc(D.fmt(s.date))} · ${eur(s.amount)}</span></div>`).join('')}</div></div>` : ''}
    ${errs.length ? `<div class="card" style="grid-column:1/-1"><div class="card-head"><h3>Messages du collecteur</h3></div><div class="rows">${errs.map(e => `<div class="row small"><span class="muted" style="white-space:nowrap">${esc(new Date(e[0]).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }))}</span><b style="font-weight:500">${esc(e[1])}</b><span class="grow">${esc(e[2])}</span></div>`).join('')}</div></div>` : ''}
  </div><div class="cx-foot"><button class="btn sm ghost danger" data-act="cxDisconnect">Déconnecter cet appareil</button></div>`;
}

/* ---------- Actions ---------- */
App.connectTab = () => App.views.connections.render(); // compatibilité
App.act.cxToggle = el => { App.state.cxOpen = App.state.cxOpen === el.dataset.id ? '' : el.dataset.id; App.render(); };
App.act.cxConnect = async () => {
  const url = ($('#cx-url').value || '').trim(), key = ($('#cx-key').value || '').trim();
  if (!/^https:\/\/script\.google(usercontent)?\.com\/.+/.test(url)) { App.toast('L’adresse doit commencer par https://script.google.com/'); return; }
  if (!key) { App.toast('Indique la clé d’application'); return; }
  const c = App.meta.collector = Object.assign(App.meta.collector || {}, { url, key });
  try {
    App.toast('Connexion au collecteur…');
    const r = await App.collector.call('ping'); if (r.version) App.collector.version = r.version;
    c.error = null; App.saveMeta(); App.toast('Collecteur connecté ✓');
    App.collector.start();
  } catch (e) { c.url = ''; c.key = ''; c.error = 'Connexion impossible : ' + (e.message || e); App.saveMeta(); }
  App.render();
};
App.act.cxRefresh = async () => { App.toast('Collecte en cours (jusqu’à une minute)…'); await App.collector.pull({ refresh: true }); await App.collector.sync(); App.toast(App.meta.collector.error ? 'Collecte : ' + App.meta.collector.error : 'Données à jour'); App.render(); };
App.act.cxSync = async () => { await App.collector.sync(); App.toast(App.meta.collector.syncError ? 'Erreur : ' + App.meta.collector.syncError : 'Synchronisé'); };
App.act.cxDisconnect = async () => {
  if (!(await App.confirm('Déconnecter cet appareil ? Tes données restent dessus, mais ne seront plus synchronisées ni mises à jour.', { ok: 'Déconnecter' }))) return;
  Object.assign(App.meta.collector, { url: '', key: '' }); App.saveMeta(); App.render();
};
App.act.cxCopyCode = async () => {
  try { const t = await (await fetch('collecteur/Code.gs', { cache: 'no-store' })).text(); if (!/function doPost/.test(t)) throw 0; await copy(t, 'Code du collecteur copié : colle-le dans Apps Script'); }
  catch (e) { window.open(GUIDE_URL.replace('GUIDE.md', 'Code.gs'), '_blank', 'noopener'); }
};
App.act.cxCopySnippet = () => App.collectorOn() ? copy(App.collector.snippet(), 'Code de suivi copié') : App.toast('Connecte d’abord ton collecteur');
App.act.cxCopyUtm = () => copy(UTM_META, 'Paramètres copiés');
App.act.cxClaudeFile = () => {
  const c = App.meta.collector || {};
  if (!App.collectorOn()) { App.toast('Connecte d’abord ton collecteur'); return; }
  App.download('myboard-claude.json', JSON.stringify({ app: 'myboard-claude', url: c.url, key: c.key }), 'application/json');
  App.toast('Fichier téléchargé : dis maintenant à Claude « relie MYBOARD »');
};
App.act.cxCopyLink = () => copy(App.collector.connectLink(), 'Lien copié : ouvre-le sur ton téléphone');
App.act.cxLink = el => {
  linkTo(el.dataset.kind, el.dataset.id, el.value);
  App.collector.apply(); App.render();
};
/* Liste « type:identifiant » de tout ce que le collecteur connaît (pour repérer les nouveaux comptes) */
const accKeys = acc => {
  acc = acc || {};
  return [...(acc.stripe || []).map(l => 'stripe:' + l), ...(acc.paypal || []).map(l => 'paypal:' + l), ...(acc.ig || []).map(a => 'ig:' + a.id),
    ...(acc.ads || []).map(a => 'ads:' + a.id), ...(acc.fb || []).map(p => 'fb:' + p.id), ...(acc.yt || []).map(c => 'yt:' + c.id), ...(acc.sites || []).map(d => 'host:' + d.host)];
};
/* Après un ajout depuis une entreprise : les nouveaux comptes, pas encore reliés, lui sont attribués */
const claimNew = (before, cid) => {
  if (!cid) return;
  const old = new Set(before);
  accKeys((App.collector.cache || {}).accounts).filter(k => !old.has(k)).forEach(k => {
    const i = k.indexOf(':'), kind = k.slice(0, i), id = k.slice(i + 1);
    if (!ownerOf(kind, id)) linkTo(kind, kind === 'host' ? id.replace(/^www\./, '').toLowerCase() : id, cid);
  });
  App.collector.apply();
};
const label = v => (norm(v || '').toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 30)) || 'PRINCIPAL';
App.act.cxSaveKey = async el => {
  const src = el.dataset.src, v = k => (($(`[data-cxf="${src}:${k}"]`) || {}).value || '').trim();
  const defLabel = () => { const s = App.scope(); return label(s !== 'all' && App.company(s) ? App.company(s).name : App.companies()[0] ? App.companies()[0].name : ''); };
  let secrets = [];
  if (src === 'stripe') { if (!v('key')) return App.toast('Colle ta clé Stripe'); secrets = [['STRIPE_' + (v('label') ? label(v('label')) : defLabel()), v('key')]]; }
  if (src === 'paypal') { if (!v('id') || !v('secret')) return App.toast('Colle le Client ID et le Secret'); secrets = [['PAYPAL_' + (v('label') ? label(v('label')) : defLabel()), v('id') + ':' + v('secret')]]; }
  if (src === 'site') {
    let url = v('url').replace(/\/+$/, ''); if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
    if (!/^https:\/\/[^\s|/]+/i.test(url)) return App.toast('Indique l’adresse du site, en https://');
    if (v('key').length < 24) return App.toast('Colle la clé du site (24 caractères ou plus)');
    secrets = [['SITE_' + (v('label') ? label(v('label')) : label(new URL(url).hostname.replace(/^www\./, '').split('.')[0])), url + '|' + v('key')]];
  }
  if (src === 'meta') { if (!v('token')) return App.toast('Colle ton token'); secrets = [['META_TOKEN', v('token')]]; }
  if (src === 'youtube') { if (!v('key') || !v('channels')) return App.toast('Colle ta clé API et le nom de ta chaîne'); secrets = [['YT_KEY', v('key')], ['YT_CHANNELS', v('channels')]]; }
  el.disabled = true; el.textContent = 'Test en cours…';
  const before = accKeys((App.collector.cache || {}).accounts), sid = scopeId();
  try {
    for (const [name, value] of secrets) await App.collector.call('setSecret', { name, value });
    await runTest(src, 'La clé est enregistrée, mais le test a échoué : ', () => claimNew(before, sid));
  } catch (e) { App.state.cxMsg[src] = { ok: false, text: /inconnue/i.test(e.message) ? 'Ton collecteur doit être mis à jour (voir en haut de la page).' : e.message }; App.render(); }
};
/* Messages des services traduits en français, avec la marche à suivre */
const explain = msg => {
  if (/PayPal/i.test(msg) && /insufficient permissions|NOT_AUTHORIZED|PERMISSION_DENIED/i.test(msg)) return msg.replace(/\s*:\s*[^:]*$/, '') + ' : PayPal refuse l’accès à ton historique. Sur developer.paypal.com → Apps & Credentials → Live → ton app, coche « Transaction search » puis « Save Changes ». PayPal peut mettre quelques heures à l’appliquer : clique ensuite sur « Retester ».';
  return msg;
};
async function runTest(src, prefix, after) {
  try {
    const res = await App.collector.test(src === 'site' ? 'sites' : src);
    if (after) after();
    App.state.cxMsg[src] = res.testError ? { ok: false, text: prefix + explain(res.testError) } : { ok: true, text: 'Connecté ✓ Tes données arrivent.' };
  } catch (e) {
    App.state.cxMsg[src] = { ok: false, text: /inconnue/i.test(e.message) ? 'Ton collecteur doit être mis à jour (voir en haut de la page).' : e.message };
  }
  App.render();
}
App.act.cxRetest = async el => {
  el.disabled = true; el.textContent = 'Test en cours…';
  await runTest(el.dataset.src, 'Le test a échoué : ');
};
App.act.cxRemoveKey = async el => {
  const n = el.dataset.name, many = App.companies().length > 1;
  const who = (() => {
    if (!many) return '';
    if (n === 'META_TOKEN' || n === 'YT_KEY') return ' Attention : cette clé est commune à toutes tes entreprises, elles perdront toutes cette connexion.';
    const m = /^(STRIPE|PAYPAL|SITE)_(.+)$/.exec(n); if (!m) return '';
    const kind = m[1] === 'SITE' ? 'host' : m[1].toLowerCase();
    const id = kind === 'host' ? ((((App.collector.cache || {}).accounts || {}).sites || []).find(d => d.name === m[2]) || {}).host : m[2];
    const co = id && App.company(ownerOf(kind, id));
    return co ? ` Elle appartient à ${co.name} uniquement.` : '';
  })();
  if (!(await App.confirm('Retirer cette connexion ? Les chiffres déjà récupérés restent dans l’application.' + who, { ok: 'Retirer' }))) return;
  try {
    const r = await App.collector.call('setSecret', { name: el.dataset.name, remove: true });
    if (el.dataset.name === 'YT_KEY') await App.collector.call('setSecret', { name: 'YT_CHANNELS', remove: true });
    const cache = await App.collector.loadCache(); cache.accounts = r.accounts; await App.collector.saveCache();
    App.toast('Connexion retirée');
  } catch (e) { App.toast(e.message); }
  App.render();
};
