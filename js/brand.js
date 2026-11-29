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

/* ---------- Application du thème ---------- */
Brand.apply = () => {
  const root = document.documentElement, s = App.scope(), c = s !== 'all' ? App.company(s) : null;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!c || !Brand.hex2rgb(c.color)) {
    delete root.dataset.brand; ['--brand', '--brand2', '--on-brand', '--on-brand2', '--c-exp'].forEach(k => root.style.removeProperty(k));
    if (meta) meta.content = '#17152b'; return;
  }
  const c1 = c.color, c2 = Brand.hex2rgb(c.color2) ? c.color2 : Brand.auto2(c1);
  root.dataset.brand = '1';
  root.style.setProperty('--brand', c1);
  root.style.setProperty('--brand2', c2);
  /* Texte posé sur la couleur : blanc ou foncé selon ce qui se lit le mieux */
  root.style.setProperty('--on-brand', lum(c1) > .4 ? '#17152b' : '#ffffff');
  root.style.setProperty('--on-brand2', lum(c2) > .4 ? '#17152b' : '#ffffff');
  /* Les dépenses gardent une couleur bien distincte du chiffre d'affaires */
  const h = hueOf(c1)[0], sat = hueOf(c1)[1];
  root.style.setProperty('--c-exp', sat > .15 && hueDist(h, 18) < 50 ? '#2f7fe0' : '#f2784b');
  if (meta) meta.content = Brand.hsl2hex(h, Math.min(.5, sat), .1);
};

/* ---------- Couleurs extraites du logo ---------- */
Brand.fromLogo = async fileId => {
  const url = await App.fileURL(fileId); if (!url) return null;
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  const N = 64, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const ctx = cv.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0, N, N);
  const px = ctx.getImageData(0, 0, N, N).data, buckets = {}, neutral = [];
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 200) continue;
    const [h, s, l] = Brand.rgb2hsl(px[i], px[i + 1], px[i + 2]);
    if (l > .93 || (l > .85 && s < .2)) continue; // fond blanc
    if (s < .18 || l < .1) { neutral.push([px[i], px[i + 1], px[i + 2]]); continue; }
    const k = Math.round(h / 15) % 24, b = buckets[k] = buckets[k] || { n: 0, w: 0, r: 0, g: 0, bl: 0, h };
    const w = s * (1 - Math.abs(l - .5)); b.n++; b.w += w; b.r += px[i] * w; b.g += px[i + 1] * w; b.bl += px[i + 2] * w;
  }
  const list = Object.values(buckets).filter(b => b.n >= 6).sort((a, b) => b.w - a.w).map(b => ({ hex: Brand.rgb2hex(b.r / b.w, b.g / b.w, b.bl / b.w), h: b.h }));
  if (!list.length) {
    if (!neutral.length) return null;
    const m = neutral.reduce((a, c) => [a[0] + c[0], a[1] + c[1], a[2] + c[2]], [0, 0, 0]).map(v => v / neutral.length);
    return { color: Brand.rgb2hex(...m), color2: '', neutral: true };
  }
  const second = list.slice(1).find(x => hueDist(x.h, list[0].h) >= 30);
  return { color: list[0].hex, color2: second ? second.hex : '' };
};
