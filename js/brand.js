/* Identité visuelle par entreprise : l'application prend les couleurs de l'entreprise affichée */
'use strict';
const Brand = App.brand = {};

/* ---------- Conversions de couleurs ---------- */
Brand.hex2rgb = h => { h = String(h || '').replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join(''); const n = parseInt(h, 16); return isNaN(n) || h.length !== 6 ? null : [n >> 16 & 255, n >> 8 & 255, n & 255]; };
Brand.rgb2hex = (r, g, b) => '#' + [r, g, b].map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');
Brand.rgb2hsl = (r, g, b) => {
  r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
  if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
  return [h, s, l];
};
Brand.hsl2hex = (h, s, l) => {
  h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l));
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return Brand.rgb2hex(f(0) * 255, f(8) * 255, f(4) * 255);
};
const lum = hex => { const c = Brand.hex2rgb(hex); if (!c) return 0; const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
const hueOf = hex => { const c = Brand.hex2rgb(hex); return c ? Brand.rgb2hsl(...c) : [0, 0, 0]; };
const hueDist = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

/* Couleur secondaire automatique : une teinte voisine, un peu plus lumineuse */
Brand.auto2 = hex => { const [h, s, l] = hueOf(hex); return s < .12 ? Brand.hsl2hex(h, s, Math.min(.72, l + .22)) : Brand.hsl2hex(h + 38, Math.min(1, s + .05), Math.min(.68, l + .1)); };

/* ---------- Distance entre couleurs (espace Lab, proche de la perception) ---------- */
Brand.lab = hex => {
  const c = Brand.hex2rgb(hex); if (!c) return [0, 0, 0];
  const [r, g, b] = c.map(v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
  const f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const x = f((r * .4124 + g * .3576 + b * .1805) / .95047), y = f(r * .2126 + g * .7152 + b * .0722), z = f((r * .0193 + g * .1192 + b * .9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
Brand.dist = (a, b) => { const p = Brand.lab(a), q = Brand.lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
const isNeutral = hex => { const [, s, l] = hueOf(hex); return s < .14 || l < .08 || l > .95; };

/* Regroupe les couleurs presque identiques (pondérées) et en tire une palette de marque */
Brand.palette = (weighted, { max = 8, minShare = 0 } = {}) => {
  const groups = [];
  weighted.filter(([h]) => Brand.hex2rgb(h)).sort((a, b) => b[1] - a[1]).forEach(([hex, w]) => {
    const g = groups.find(x => Brand.dist(x.hex, hex) < 11);
    if (g) g.w += w; else groups.push({ hex, w });
  });
  groups.sort((a, b) => b.w - a.w);
  let chroma = groups.filter(g => !isNeutral(g.hex)); const neutral = groups.filter(g => isNeutral(g.hex));
  if (minShare && chroma.length) chroma = chroma.filter(g => g.w >= chroma[0].w * minShare);
  const pal = chroma.slice(0, max - 2).map(g => g.hex);
  /* On garde aussi la couleur de texte foncée et un fond clair teinté s'ils sont caractéristiques */
  const dark = neutral.find(g => hueOf(g.hex)[2] < .3 && hueOf(g.hex)[2] > .04), light = neutral.find(g => { const [, s, l] = hueOf(g.hex); return l > .86 && l < .97 && s > .08; });
  [dark, light].forEach(g => { if (g && pal.length < max) pal.push(g.hex); });
  if (!pal.length && neutral.length) pal.push(neutral[0].hex);
  const main = chroma[0] ? chroma[0].hex : pal[0] || '';
  /* Couleurs secondaires : les autres teintes vives, bien distinctes de la principale et entre elles */
  const seconds = [];
  chroma.slice(1).forEach(g => { if (seconds.length < 3 && (hueDist(hueOf(g.hex)[0], hueOf(main)[0]) >= 30 || Brand.dist(g.hex, main) > 35) && seconds.every(s => Brand.dist(s, g.hex) >= 22)) seconds.push(g.hex); });
  return { palette: pal, color: main, color2: seconds[0] || '', colors2: seconds, neutral: !chroma.length };
};

/* Couleurs dominantes d'une image (logo, capture d'écran du site) */
Brand.imageColors = async src => {
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const W = 96, H = Math.max(8, Math.round(W * (img.naturalHeight || 1) / (img.naturalWidth || 1)));
  const cv = document.createElement('canvas'); cv.width = W; cv.height = Math.min(H, 400);
  const ctx = cv.getContext('2d', { willReadFrequently: true }); ctx.imageSmoothingEnabled = false; ctx.drawImage(img, 0, 0, cv.width, cv.height);
  const px = ctx.getImageData(0, 0, cv.width, cv.height).data, q = {};
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 200) continue;
    const r = px[i] & 0xf8, g = px[i + 1] & 0xf8, b = px[i + 2] & 0xf8, k = Brand.rgb2hex(r + 4, g + 4, b + 4);
    const [, s, l] = Brand.rgb2hsl(r, g, b);
    q[k] = (q[k] || 0) + (l > .94 ? .05 : 1) * (.35 + s); // les couleurs vives comptent plus que le blanc de fond
  }
  return Object.entries(q);
};
Brand.fromLogo = async fileId => {
  const url = await App.fileURL(fileId); if (!url) return null;
  const p = Brand.palette(await Brand.imageColors(url), { max: 6, minShare: .04 });
  return p.palette.length ? p : null;
};
Brand.fromImageFile = async file => {
  const url = URL.createObjectURL(file);
  try { const p = Brand.palette(await Brand.imageColors(url), { minShare: .04 }); return p.palette.length ? p : null; } finally { URL.revokeObjectURL(url); }
};
/* Site web : lu par le collecteur (le navigateur interdit de lire un autre site directement) */
Brand.fromSite = async url => {
  if (!App.collectorOn()) throw new Error('Pour lire un site, le collecteur doit être connecté (Paramètres → Connexions). Sinon, utilise une capture d’écran du site.');
  let res;
  try { res = await App.collector.call('siteColors', { url }); }
  catch (e) { throw new Error(/inconnue/i.test(e.message) ? 'Mets à jour le code du collecteur (nouvelle version de Code.gs) pour lire les sites.' : e.message); }
  const weighted = (res.colors || []).slice();
  if (res.icon) {
    try {
      const ic = await Brand.imageColors(`data:${res.icon.type};base64,${res.icon.data}`);
      const tot = ic.reduce((s, x) => s + x[1], 0) || 1, top = (weighted[0] || [0, 10])[1];
      ic.forEach(([h, w]) => weighted.push([h, w / tot * top * .6]));
    } catch (e) { }
  }
  const p = Brand.palette(weighted);
  if (!p.palette.length) throw new Error('Aucune couleur trouvée sur ce site');
  return p;
};

/* Couleurs des graphiques : on prend dans la palette les couleurs bien distinctes entre elles */
Brand.chartColors = (pal, c1) => {
  const out = [];
  [c1].concat(pal || []).forEach(h => {
    if (!Brand.hex2rgb(h) || isNeutral(h)) return;
    const l = hueOf(h)[2]; if (l < .25 || l > .78) return;
    if (out.every(o => Brand.dist(o, h) >= 22)) out.push(h);
  });
  return out.slice(0, 6);
};

/* Couleurs secondaires d'une entreprise (liste ; l'ancienne fiche n'en avait qu'une : color2) */
Brand.colors2 = c => (Array.isArray(c.colors2) ? c.colors2 : (c.color2 ? [c.color2] : [])).filter(h => Brand.hex2rgb(h));
/* Texte posé sur une couleur : foncé ou blanc selon ce qui se lit le mieux */
Brand.onColor = hex => lum(hex) > .4 ? '#2d2722' : '#ffffff';
/* Assombrit une couleur jusqu'à un contraste lisible sur fond clair (4,5:1) */
Brand.inkOf = hex => {
  const c = Brand.hex2rgb(hex); if (!c) return hex; let [h, s, l] = Brand.rgb2hsl(...c), out = hex;
  for (let i = 0; i < 40 && (1.05 / (lum(out) + .05)) < 4.6; i++) { l -= .02; out = Brand.hsl2hex(h, Math.min(1, s * (l < .45 ? 1 : 1.04)), l); }
  return out;
};

/* ---------- Application du thème ---------- */
const VARS = ['--brand', '--brand2', '--brand-ink', '--on-brand', '--on-brand2', '--c-exp', '--s1', '--s2', '--s3', '--s4', '--s5', '--s6'];
Brand.apply = () => {
  const root = document.documentElement, s = App.scope(), c = s !== 'all' ? App.company(s) : null;
  const meta = document.querySelector('meta[name="theme-color"]');
  VARS.forEach(k => root.style.removeProperty(k));
  /* Fiche remise aux couleurs par défaut : l'appli garde son thème clair */
  if (!c || !Brand.hex2rgb(c.color) || c.defaultTheme) { delete root.dataset.brand; delete root.dataset.brandLight; if (meta) meta.content = '#fbf9f5'; return; }
  const c1 = c.color, sec = Brand.colors2(c), c2 = sec[0] || Brand.auto2(c1);
  root.dataset.brand = '1';
  /* Marque claire (pastel) : la barre latérale reste sable, teintée de la couleur */
  if (lum(c1) > .4) root.dataset.brandLight = '1'; else delete root.dataset.brandLight;
  root.style.setProperty('--brand', c1);
  root.style.setProperty('--brand2', c2);
  /* Version foncée de la couleur pour le texte et les liens (lisible même si la marque est pastel) */
  root.style.setProperty('--brand-ink', Brand.inkOf(c1));
  /* Texte posé sur la couleur : blanc ou foncé selon ce qui se lit le mieux */
  root.style.setProperty('--on-brand', Brand.onColor(c1));
  root.style.setProperty('--on-brand2', Brand.onColor(c2));
  /* Graphiques aux couleurs de la palette, complétés par les couleurs par défaut si elle en compte peu */
  /* Les couleurs secondaires choisies passent en premier, telles quelles */
  const cc = [c1, ...sec.filter(h => h.toLowerCase() !== c1.toLowerCase())].slice(0, 6);
  Brand.chartColors(c.palette, c1).forEach(h => { if (cc.length < 6 && cc.every(o => Brand.dist(o, h) >= 22)) cc.push(h); });
  if (cc.length >= 2) {
    const def = ['#b39cee', '#f5ad86', '#86cfbf', '#8fbfec', '#ef9fbe', '#eecb62', '#ef9a9a', '#a3d69c'];
    def.forEach(h => { if (cc.length < 6 && cc.every(o => Brand.dist(o, h) >= 22)) cc.push(h); });
    cc.forEach((h, i) => root.style.setProperty('--s' + (i + 1), h));
  }
  /* Les dépenses gardent une couleur bien distincte du chiffre d'affaires */
  const exp = cc.slice(1).find(h => Brand.dist(h, c1) >= 30);
  const h = hueOf(c1)[0], sat = hueOf(c1)[1];
  root.style.setProperty('--c-exp', exp || (sat > .15 && hueDist(h, 18) < 50 ? '#8fbfec' : '#f5ad86'));
  if (meta) meta.content = !matchMedia('(prefers-color-scheme: dark)').matches ? '#fbf9f5' : Brand.hsl2hex(h, Math.min(.5, sat), .1);
};
