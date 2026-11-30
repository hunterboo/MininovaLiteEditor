'use strict';
/* Codec Mininova : lecture / ecriture des parametres dans un patch (526 octets) + JSON lisible (version 2) */
(function (root) {
  const PATCH_LEN = 526, BANKS = ['A', 'B', 'C'];
  const PARAMS = root.PARAMS;
  const P = PARAMS.map(p => Object.assign({}, p, { f: new Function('d', 'return ' + p.expr) }));
  const byId = Object.fromEntries(P.map(p => [p.id, p]));

  // ---- regroupement en modules (utilise par l'interface ET par le JSON)
  const RULES = [
    [/^voice-/, () => ['Oscillateurs', 'Voice']],
    [/^osc-(vibrato|drift|phase|fixed)/, () => ['Oscillateurs', 'Général']],
    [/^osc-(\d)-level$/, () => ['Mixer', 'Niveaux oscillateurs']],
    [/^osc-(\d)-/, m => ['Oscillateurs', 'Oscillateur ' + m[1]]],
    [/^(ring-mod|noise|pre-fx|post-fx)/, () => ['Mixer', 'Mixer']],
    [/^filter-(routing|balance|freqlink|reslink)/, () => ['Filtres', 'Routage']],
    [/^filter-(\d)-/, m => ['Filtres', 'Filtre ' + m[1]]],
    [/^env-(\d)-/, m => ['Enveloppes', ['', 'Env 1 · Amp', 'Env 2 · Filtre'][+m[1]] || 'Env ' + m[1]]],
    [/^lfo-(\d)-/, m => ['LFO', 'LFO ' + m[1]]],
    [/^mod-/, () => ['Matrice', '']],
    [/^tweak-/, () => ['Tweaks', 'Assignation des potards Tweak']],
    [/^fx-(\d)-/, m => ['Effets', 'FX ' + m[1]]],
    [/^(fx-pan|fx-routing|fx-feedback)/, () => ['Effets', 'FX global']],
    [/^eq-/, () => ['Effets', 'EQ']],
    [/^compres-(\d)/, m => ['Effets', 'Compresseur ' + m[1]]],
    [/^distort-(\d)/, m => ['Effets', 'Distorsion ' + m[1]]],
    [/^delay-(\d)/, m => ['Effets', 'Delay ' + m[1]]],
    [/^reverb-(\d)/, m => ['Effets', 'Reverb ' + m[1]]],
    [/^(chorus|chrous)-(\d)/, m => ['Effets', 'Chorus ' + m[2]]],
    [/^gator-/, () => ['Arp / Gator', 'Gator']],
    [/^arp-/, () => ['Arp / Gator', 'Arpégiateur']],
    [/^vocoder-spectrum/, () => ['Vocoder', 'Spectre du vocoder']],
    [/^vocoder-/, () => ['Vocoder', 'Vocoder']],
    [/^chorder-/, () => ['Vocoder', 'Chorder']],
    [/^vocal-tune/, () => ['Vocoder', 'Vocal Tune']]
  ];
  function groupOf(p) {
    for (const [re, fn] of RULES) { const m = p.id.match(re); if (m) return fn(m); }
    return ['Autres', 'Autres paramètres'];
  }
  function labelOf(p) {
    if (/^env-\d-decay-slope$/.test(p.id)) return 'Decay Slope';
    const m = p.id.match(/^gator-level-(\d+)$/); if (m) return 'Level ' + m[1];
    return p.label || p.id;
  }

  // ---- lecture / ecriture d'un parametre
  const maskOf = p => p.enc.kind === 'arplen' ? 0x0E : p.enc.kind === 'arpswing' ? 0x7F : ((p.enc.m << p.enc.sh) & 0xFF);
  function get(p, d) { const e = p.enc; return e.kind ? p.f(d) : ((d[e.b] >> e.sh) & e.m) + e.add; }
  function bounds(p) {
    const e = p.enc; let lo, hi;
    if (e.kind === 'arpswing') { lo = 1; hi = 99; } else if (e.kind === 'arplen') { lo = 2; hi = 8; } else { lo = e.add; hi = e.m + e.add; }
    if (p.enum) hi = Math.min(hi, p.enum.length - 1), lo = Math.max(lo, 0);
    else if (p.range) { lo = Math.max(lo, p.range[0]); hi = Math.min(hi, p.range[1]); }
    return { lo, hi };
  }
  // ecrit la valeur v (affichee) dans d (modifie en place). Retourne true si un octet a change.
  function put(p, d, v, clamp) {
    const e = p.enc, b = bounds(p); v = Math.round(v);
    if (!e.kind && get(p, d) === v) return false;   // valeur deja la (meme hors plage connue) : on ne touche a rien
    if (clamp) { if (v < b.lo) v = b.lo; if (v > b.hi) v = b.hi; }
    else if (!e.kind) { const lo = e.add, hi = e.m + e.add; if (v < lo) v = lo; if (v > hi) v = hi; }
    else { if (v < b.lo) v = b.lo; if (v > b.hi) v = b.hi; }
    const before = d[e.b];
    if (e.kind === 'arpswing') {
      const unw = d[325] === 64 || d[325] === 0;   // arpegiateur jamais ecrit : defauts 50 / 8
      if (unw) { if (v === 50) return false; d[325] = (d[325] === 64 ? 64 : 33) | 14; d[324] = v; return true; }
      if (d[324] === v) return false; d[324] = v; return true;
    }
    if (e.kind === 'arplen') {
      const unw = d[325] === 64 || d[325] === 0;
      if (unw) { if (v === 8) return false; d[325] = 33 | ((v - 1) << 1); if (d[324] === 0) d[324] = 50; return true; }
      d[325] = (d[325] & ~0x0E) | ((v - 1) << 1); return d[325] !== before;
    }
    const raw = v - e.add, mk = e.m << e.sh;
    if (((d[e.b] >> e.sh) & e.m) === raw) return false;
    d[e.b] = (d[e.b] & ~mk & 0xFF) | ((raw << e.sh) & mk); return d[e.b] !== before;
  }
  function set(p, d, v) { const c = Uint8Array.from(d); put(p, c, v, true); return c; }

  // ---- JSON lisible
  const enumText = (p, v) => (p.enum && p.enum[v] !== undefined && p.enum[v] !== '' && p.enum.indexOf(p.enum[v]) === v) ? p.enum[v] : null;
  function fromEnum(p, x) {
    if (typeof x === 'number') return x;
    if (typeof x !== 'string') return NaN;
    if (p.enum) { const i = p.enum.indexOf(x); if (i >= 0) return i; }
    const n = Number(x.replace(/^#/, '')); return Number.isFinite(n) ? n : NaN;
  }
  function slotOf(p) { const m = p.id.match(/^mod-(\d+)-/); return m ? 'Slot ' + m[1] : null; }
  // liste ordonnee : [{p, path:[module, section?, libelle]}]
  const LAYOUT = (() => {
    const out = [], seen = new Set();
    for (const p of P) {
      const g = groupOf(p), sec = g[1] || slotOf(p); let lab = labelOf(p);
      let path = [g[0], sec, lab].filter(x => x), k = path.join('/');
      if (seen.has(k)) { lab = p.id; path = [g[0], sec, lab].filter(x => x); k = path.join('/'); }
      seen.add(k); out.push({ p, path });
    }
    return out;
  })();
  const nameOf = raw => { let s = ''; for (let i = 15; i <= 30; i++) s += raw[i] ? String.fromCharCode(raw[i]) : ''; return s.replace(/\s+$/, ''); };
  function toObj(raw) {
    const o = {}; o['Nom'] = nameOf(raw);
    let nul = false; for (let i = 15; i <= 30; i++) if (raw[i] === 0) nul = true;
    const cover = new Uint8Array(PATCH_LEN);
    for (const { p } of LAYOUT) cover[p.enc.b] |= maskOf(p);
    for (const { p, path } of LAYOUT) {
      let t = o; for (const k of path.slice(0, -1)) t = t[k] || (t[k] = {});
      const v = get(p, raw), s = p.enum ? enumText(p, v) : null; t[path[path.length - 1]] = s !== null ? s : v;
    }
    const un = {}; for (let i = 31; i < 525; i++) { const r = raw[i] & ~cover[i] & 0xFF; if (r) un['d' + String(i).padStart(3, '0')] = r; }
    if (Object.keys(un).length) o['Octets non décodés'] = un;
    if (nul) o['Remplissage du nom'] = 'nul';
    return o;
  }
  function fromObj(key, o) {
    const d = new Uint8Array(PATCH_LEN);
    d.set([0xF0, 0, 0x20, 0x29, 3, 1, 0x7F, 1, 1, 9, 4, BANKS.indexOf(key[0]) + 1, parseInt(key.slice(1), 10), 0, 0x2A]); d[525] = 0xF7;
    const name = String(o['Nom'] || '').slice(0, 16), padc = o['Remplissage du nom'] === 'nul' ? 0 : 32;
    for (let i = 0; i < 16; i++) d[15 + i] = i < name.length ? (name.charCodeAt(i) & 0x7F) : padc;
    for (const [k, v] of Object.entries(o['Octets non décodés'] || {})) { const i = parseInt(k.slice(1), 10); if (i >= 31 && i < 525) d[i] = v & 0x7F; }
    const warn = [];
    for (const { p, path } of LAYOUT) {
      let t = o; for (const k of path.slice(0, -1)) t = t && t[k];
      const x = t && t[path[path.length - 1]];
      const I18 = (typeof I18N !== 'undefined' && I18N.M) ? I18N.M() : null;
      if (x === undefined) { warn.push(I18 ? I18.warnMissing(path.join(' > ')) : 'manquant : ' + path.join(' > ')); continue; }
      const v = fromEnum(p, x); if (!Number.isFinite(v)) { warn.push(I18 ? I18.warnUnreadable(path.join(' > '), x) : 'valeur illisible : ' + path.join(' > ') + ' = ' + JSON.stringify(x)); continue; }
      put(p, d, v);
    }
    return { raw: d, warn };
  }
  const Codec = { P, byId, RULES, groupOf, labelOf, get, put, set, bounds, toObj, fromObj, LAYOUT, nameOf, maskOf, PATCH_LEN, BANKS };
  if (typeof module !== 'undefined' && module.exports) module.exports = Codec; else root.Codec = Codec;
})(typeof window !== 'undefined' ? window : globalThis);
