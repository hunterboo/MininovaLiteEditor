'use strict';
/* Mininova Editor Lite - phase 1 : reception / import / visualisation des patchs (lecture seule) */
const $ = s => document.querySelector(s);
const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt !== undefined) e.textContent = txt; return e; };

// ---------------------------------------------------------------- parametres
const { P, byId } = Codec;
const APP_VERSION = '0.23.1';
const PATCH_LEN = 526;
const TYPE_BY_KEY = { 'Filtres:Routage': 'rout',
  'Oscillateurs:Oscillateur 1': 'osc', 'Oscillateurs:Oscillateur 2': 'osc', 'Oscillateurs:Oscillateur 3': 'osc',
  'Oscillateurs:Général': 'ogen', 'Oscillateurs:Voice': 'voice', 'Mixer:Niveaux oscillateurs': 'olvl', 'Mixer:Mixer': 'omix',
  'Arp / Gator:Arpégiateur': 'arp', 'Arp / Gator:Gator': 'gat', 'Vocoder:Vocoder': 'voc', 'Vocoder:Spectre du vocoder': 'voc',
  'Vocoder:Chorder': 'chd', 'Vocoder:Vocal Tune': 'vtn' };
const typeOf = k => TYPE_BY_KEY[k] || ({ Filtres: 'filt', Enveloppes: 'env', LFO: 'lfo' })[k.split(':')[0]] || '';
const BANKS = ['A', 'B', 'C'];

// ---------------------------------------------------------------- SysEx
function splitSyx(bytes) {
  const out = []; let i = 0;
  while (i < bytes.length) {
    if (bytes[i] === 0xF0) { let j = i + 1; while (j < bytes.length && bytes[j] !== 0xF7) j++; if (j < bytes.length) out.push(bytes.slice(i, j + 1)); i = j + 1; } else i++;
  }
  return out;
}
const HEAD = [0xF0, 0x00, 0x20, 0x29, 0x03, 0x01, 0x7F];
function classify(m) {   // -> {kind:'stored',key} | {kind:'current'} | null
  if (m.length !== PATCH_LEN) return null;
  for (let i = 0; i < HEAD.length; i++) if (m[i] !== HEAD[i]) return null;
  if (m[9] !== 0x09 || m[10] !== 0x04) return null;
  if (m[7] === 0x01 && m[8] === 0x01 && m[11] >= 1 && m[11] <= 3 && m[12] < 128) return { kind: 'stored', key: BANKS[m[11] - 1] + String(m[12]).padStart(3, '0') };
  if (m[7] === 0x00) return { kind: 'current' };
  return null;
}
function nameOf(m) {
  let s = ''; for (let i = 15; i < 31; i++) { const c = m[i]; s += (c >= 32 && c < 127) ? String.fromCharCode(c) : ' '; }
  return s.trim();
}
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 4096) s += String.fromCharCode.apply(null, u8.subarray(i, i + 4096)); return btoa(s); };
const unb64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));

// ---------------------------------------------------------------- stockage
const store = { patches: {}, current: null, lastDump: null };       // patches[key] = {name, raw:Uint8Array}
let storePath = '';
function storeJson() {
  const keys = Object.keys(store.patches).sort();
  const patches = {}; for (const k of keys) patches[k] = Codec.toObj(store.patches[k].raw);
  return JSON.stringify({ version: 2, lastDump: store.lastDump, count: keys.length, aide: I18N.jsonAide(), patches }, null, 2);
}
let loadWarn = [];
function loadStoreJson(text) {
  const j = JSON.parse(text); let n = 0; store.lastDump = j.lastDump || null; loadWarn = [];
  for (const [k, v] of Object.entries(j.patches || {})) {
    if (j.version === 2) {
      const r = Codec.fromObj(k, v); store.patches[k] = { name: Codec.nameOf(r.raw), raw: r.raw }; n++;
      for (const w of r.warn) loadWarn.push(k + ' : ' + w);
    } else {
      if (!v.raw) continue; const raw = unb64(v.raw); if (raw.length === PATCH_LEN) { store.patches[k] = { name: v.name || nameOf(raw), raw }; n++; }
    }
  }
  return n;
}
async function persist() {
  const M = I18N.M();
  if (!window.api) { $('#storeState').textContent = M.storeBrowserOnly(); return; }
  const r = await window.api.writeStore(storeJson());
  $('#storeState').textContent = r.ok ? M.storeSaved(Object.keys(store.patches).length, r.path) : M.storeSaveFailed(r.error);
}
let saveTimer = null; const persistSoon = () => { clearTimeout(saveTimer); saveTimer = setTimeout(persist, 1200); };

function addMessages(msgs) {
  let n = 0;
  for (const m of msgs) {
    const c = classify(m); if (!c) continue;
    if (c.kind === 'stored') { store.patches[c.key] = { name: nameOf(m), raw: Uint8Array.from(m) }; n++; }
    else { store.current = { name: nameOf(m), raw: Uint8Array.from(m) }; n++; selectKey('CUR'); }
  }
  return n;
}

// ---------------------------------------------------------------- decodage
function valText(p, v) {
  if (p.enum) return p.enum[v] !== undefined && p.enum[v] !== '' ? p.enum[v] : '#' + v;
  return String(v);
}
let synthKey = null, lastSlot = null, synthBank = 0;
function dumpInfo() {
  const t = store.lastDump ? new Date(store.lastDump) : null, M = I18N.M();
  $('#dumpInfo').textContent = t && !isNaN(t) ? M.dumpDate(t.toLocaleString(M.localeTag), Date.now() - t > 864e5) : M.dumpDateUnknown();
}
function patchOf(key) { return key === 'CUR' ? store.current : store.patches[key]; }

// ---------------------------------------------------------------- mise en page automatique
const TABS = []; const tabMap = {};
for (const p of P) {
  const place = Codec.groupOf(p);
  let t = tabMap[place[0]]; if (!t) { t = tabMap[place[0]] = { name: place[0], secs: [], sm: {} }; TABS.push(t); }
  let s = t.sm[place[1]]; if (!s) { s = t.sm[place[1]] = { title: place[1], ids: [] }; t.secs.push(s); }
  s.ids.push(p.id);
}
const K = (t, s) => t + ':' + s;
const VIEWS = [
  { name: 'Oscillateurs', rows: [
    { cols: 3, even: ['Oscillateurs:Général', 'Mixer:Niveaux oscillateurs', 'Mixer:Mixer'], secs: ['Oscillateurs:Général', 'Mixer:Niveaux oscillateurs', 'Mixer:Mixer'] },
    { cols: 3, secs: ['Oscillateurs:Oscillateur 1', 'Oscillateurs:Oscillateur 2', 'Oscillateurs:Oscillateur 3'] },
    { cols: 3, secs: ['Oscillateurs:Voice'] } ] },
  { name: 'Filtres / Env / LFO', rows: [
    { cols: 3, even: ['Filtres:Routage'], secs: ['Filtres:Routage', 'Filtres:Filtre 1', 'Filtres:Filtre 2'] },
    { cols: 3, secs: ['Enveloppes:Env 1 · Amp', 'Enveloppes:Env 2 · Filtre', 'Enveloppes:Env 3'] },
    { cols: 3, secs: ['Enveloppes:Env 4', 'Enveloppes:Env 5', 'Enveloppes:Env 6'] },
    { cols: 3, secs: ['LFO:LFO 1', 'LFO:LFO 2', 'LFO:LFO 3'] } ] },
  { name: 'Matrice / Effets / Tweaks', rows: [ { grid: [   // grille de 6 demi-colonnes : [cle, colonne, largeur, ligne, hauteur, type]
    ['Matrice:', 1, 2, 1, 4, 'mat'],
    ['Effets:FX 1', 3, 1, 1, 1, 'fx'], ['Effets:FX 2', 4, 1, 1, 1, 'fx'], ['Effets:FX 3', 5, 1, 1, 1, 'fx'], ['Effets:FX 4', 6, 1, 1, 1, 'fx'],
    ['Effets:FX 5', 4, 1, 2, 1, 'fx'], ['Effets:FX global', 5, 2, 2, 1, 'fx'],
    ['Effets:Distorsion 1', 3, 1, 3, 1, 'dist'], ['Effets:Distorsion 2', 4, 1, 3, 1, 'dist'],
    ['Effets:Compresseur 1', 5, 2, 3, 1, 'comp'], ['Effets:Compresseur 2', 5, 2, 4, 1, 'comp'],
    ['Effets:Chorus 1', 3, 2, 4, 1, 'cho'], ['Effets:Chorus 2', 3, 2, 5, 1, 'cho'], ['Effets:Chorus 3', 5, 2, 5, 1, 'cho'], ['Effets:Chorus 4', 5, 2, 6, 1, 'cho'],
    ['Effets:Delay 1', 1, 2, 6, 1, 'del'], ['Effets:Delay 2', 3, 2, 6, 1, 'del'],
    ['Effets:Reverb 1', 1, 1, 5, 1, 'rev'], ['Effets:Reverb 2', 2, 1, 5, 1, 'rev'],
    ['Effets:EQ', 5, 2, 7, 1, 'eq'], ['Tweaks:Assignation des potards Tweak', 1, 4, 7, 1, 'twk'] ] } ] },
  { name: 'Arp / Gator / Vocoder', rows: [
    { cols: 2, secs: ['Arp / Gator:Arpégiateur', 'Arp / Gator:Gator'] },
    { cols: 2, secs: ['Vocoder:Vocoder', 'Vocoder:Spectre du vocoder'] },
    { cols: 2, secs: ['Vocoder:Chorder', 'Vocoder:Vocal Tune'] } ] }
];
const secByKey = {}; for (const t of TABS) for (const s of t.secs) secByKey[K(t.name, s.title)] = s;
{ const placed = new Set(); for (const v of VIEWS) for (const r of v.rows) for (const k of (r.grid ? r.grid.map(x => x[0]) : r.secs)) { if (k !== 'Matrice:' && !secByKey[k]) console.error('section inconnue', k); else if (k !== 'Matrice:') placed.add(k); }
  for (const k of Object.keys(secByKey)) if (k !== 'Matrice:' && !placed.has(k)) VIEWS[VIEWS.length - 1].rows.push({ secs: [k] }); }   // filet de securite

// ---------------------------------------------------------------- widgets
const NS = 'http://www.w3.org/2000/svg';
function polar(cx, cy, r, deg) { const a = (deg - 90) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
function arc(cx, cy, r, a0, a1) {
  const [x0, y0] = polar(cx, cy, r, a0), [x1, y1] = polar(cx, cy, r, a1);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}
function knob(frac, bipolar) {
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('width', 46); s.setAttribute('height', 46); s.setAttribute('viewBox', '0 0 46 46'); s.classList.add('knob');
  const add = (d, stroke, w) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('fill', 'none'); p.setAttribute('stroke', stroke); p.setAttribute('stroke-width', w); p.setAttribute('stroke-linecap', 'round'); s.appendChild(p); };
  add(arc(23, 23, 18, -135, 135), '#141a38', 5);
  const a = -135 + 270 * Math.max(0, Math.min(1, frac)), z = bipolar ? 0 : -135;
  if (Math.abs(a - z) > 0.5) add(arc(23, 23, 18, Math.min(a, z), Math.max(a, z)), '#1aa7ee', 5);
  const [x, y] = polar(23, 23, 11, a), l = document.createElementNS(NS, 'line');
  l.setAttribute('x1', 23); l.setAttribute('y1', 23); l.setAttribute('x2', x); l.setAttribute('y2', y); l.setAttribute('stroke', '#fff'); l.setAttribute('stroke-width', 2); l.setAttribute('stroke-linecap', 'round'); s.appendChild(l);
  return s;
}
// ---- edition : tous les controles ecrivent directement dans le patch affiche (patchOf(curKey).raw)
const orig = {};              // cle -> copie du patch avant la premiere modification de la session (pour « Rétablir »)
let ctls = [];                // fonctions de rafraichissement des controles affiches
function refreshControls() { for (const u of ctls) u(); }
function editParam(p, v) {
  const pt = curKey && patchOf(curKey); if (!pt) return;
  if (!orig[curKey]) orig[curKey] = Uint8Array.from(pt.raw);
  if (Codec.put(p, pt.raw, v, true)) { refreshControls(); updateRevert(); if (curKey !== 'CUR') persistSoon(); liveSend(p, pt); }
}
const isMod = k => { const o = orig[k], pt = k && patchOf(k); return !!(o && pt && o.some((b, i) => b !== pt.raw[i])); };
function updateRevert() {
  const mod = isMod(curKey);
  const li = curKey && document.querySelector(`#list li[data-key="${curKey}"]`); if (li) li.classList.toggle('mod', mod);
  $('#btnRevert').style.visibility = mod ? 'visible' : 'hidden'; $('#pname').classList.toggle('mod', mod);
}
function revertPatch() {
  const o = orig[curKey], pt = patchOf(curKey); if (!o || !pt) return;
  pt.raw.set(o); delete orig[curKey]; if (curKey !== 'CUR') pt.name = Codec.nameOf(pt.raw); renderHead(); renderList(); refreshControls(); updateRevert(); if (curKey !== 'CUR') persistSoon(); liveSync(pt);
}
function enumSelect(p, d) {   // liste deroulante : valeurs du parametre ; la valeur courante hors liste reste affichee
  const { lo, hi } = Codec.bounds(p), sel = el('select', 'box2 sel');
  const upd = () => {
    const v = Codec.get(p, d); sel.textContent = '';
    const vals = []; for (let i = lo; i <= hi; i++) vals.push(i); if (!vals.includes(v)) vals.push(v);
    for (const i of vals.sort((x, y) => x - y)) { const o = new Option(valText(p, i), String(i)); sel.append(o); }
    sel.value = String(v);
  };
  sel.onchange = () => editParam(p, +sel.value);
  return { node: sel, upd };
}
function knobWidget(p, d, valEl) {
  const { lo, hi } = Codec.bounds(p), w = el('div', 'kw');
  const upd = () => { const v = Codec.get(p, d); w.textContent = ''; w.append(knob((v - lo) / (hi - lo), lo < 0)); valEl.textContent = String(v); };
  let y0 = 0, v0 = 0, drag = false;
  w.onpointerdown = ev => { drag = true; y0 = ev.clientY; v0 = Codec.get(p, d); w.setPointerCapture(ev.pointerId); ev.preventDefault(); };
  w.onpointermove = ev => { if (!drag) return; const k = (hi - lo) / (ev.shiftKey ? 1200 : 160); editParam(p, v0 + (y0 - ev.clientY) * k); };
  w.onpointerup = w.onpointercancel = () => { drag = false; };
  w.ondblclick = () => { const o = orig[curKey]; if (o) editParam(p, Codec.get(p, o)); };
  return { node: w, upd };
}
function control(p, d) {
  const lab = Codec.labelOf(p), { lo, hi } = Codec.bounds(p);
  let c, upd;
  if (p.enum) { c = el('div', 'ctl enum'); const s = enumSelect(p, d); c.append(el('div', 'lab', lab), s.node); upd = s.upd; }
  else if (lo === 0 && hi === 1) {
    c = el('div', 'ctl sw'); const led = el('div', 'led'), val = el('div', 'val'); c.append(el('div', 'lab', lab), led, val);
    c.onclick = () => editParam(p, Codec.get(p, d) ? 0 : 1);
    upd = () => { const v = Codec.get(p, d); led.classList.toggle('on', !!v); val.textContent = v ? 'On' : 'Off'; };
  } else {
    c = el('div', 'ctl'); const val = el('div', 'val'), k = knobWidget(p, d, val); c.append(el('div', 'lab', lab), k.node, val);
    c.onwheel = ev => { ev.preventDefault(); editParam(p, Codec.get(p, d) + (ev.deltaY < 0 ? 1 : -1) * (ev.shiftKey ? 1 : Math.max(1, Math.round((hi - lo) / 64)))); };
    upd = k.upd;
  }
  const base = upd; upd = () => { base(); c.title = I18N.M().ctlTitle(p.id, p.enc.b, d[p.enc.b], p.ok); };
  if (!p.ok) c.classList.add('q');
  ctls.push(upd); upd(); return c;
}
function matrix(d) {
  const t = el('table', 'mm'), h = el('tr'); for (const x of ['#', 'Source 1', 'Source 2', 'Anim', 'Profondeur', 'Destination']) h.append(el('th', '', I18N.tr(x))); t.append(h);
  for (let i = 1; i <= 20; i++) {
    const g = k => byId[`mod-${i}-${k}`], r = el('tr');
    const s1 = enumSelect(g('src-1'), d), s2 = enumSelect(g('src-2'), d), an = enumSelect(g('anim'), d), de = enumSelect(g('dest'), d);
    const dp = g('depth'), bd = Codec.bounds(dp), inp = el('input', 'dep'); inp.type = 'number'; inp.min = bd.lo; inp.max = bd.hi;
    inp.oninput = () => { if (inp.value !== '') editParam(dp, +inp.value); };
    inp.onwheel = ev => { ev.preventDefault(); editParam(dp, Codec.get(dp, d) + (ev.deltaY < 0 ? 1 : -1)); };
    const tdI = el('td', 'd'); tdI.append(inp);
    const cell = n => { const td = el('td'); td.append(n); return td; };
    r.append(el('td', '', String(i)), cell(s1.node), cell(s2.node), cell(an.node), tdI, cell(de.node));
    const upd = () => { s1.upd(); s2.upd(); an.upd(); de.upd(); const v = Codec.get(dp, d); if (document.activeElement !== inp) inp.value = String(v); r.classList.toggle('off', !v); };
    ctls.push(upd); upd(); t.append(r);
  }
  const s = el('div', 'sec'); s.append(el('h3', '', I18N.tr('Matrice de modulation')), t); return s;
}

// ---------------------------------------------------------------- affichage
let curKey = null, curTab = VIEWS[0].name, curBank = 0;
function renderTabs() {
  const n = $('#tabs'); n.textContent = '';
  for (const t of VIEWS) { const b = el('button', t.name === curTab ? 'act' : '', I18N.tr(t.name)); b.onclick = () => { curTab = t.name; renderTabs(); renderPanel(); }; n.append(b); }
}
function renderPanel() {
  const n = $('#panel'); n.textContent = ''; ctls = [];
  const pt = curKey && patchOf(curKey); if (!pt) { n.append(el('div', 'hint', I18N.M().noPatchSelected())); return; }
  const d = pt.raw, view = VIEWS.find(v => v.name === curTab) || VIEWS[0];
  for (const row of view.rows) {
    if (row.grid) {
      const gc = el('div', 'mxgrid');
      for (const [k, c, w, r, h, t] of row.grid) {
        let node;
        if (k === 'Matrice:') node = matrix(d);
        else { const sd = secByKey[k]; if (!sd) continue; node = el('div', 'sec'); const g = el('div', 'grid'); node.append(el('h3', '', I18N.tr(sd.title))); for (const id of sd.ids) g.append(control(byId[id], d)); node.append(g); }
        node.dataset.t = t; node.dataset.w = w; node.style.gridColumn = `${c} / span ${w}`; node.style.gridRow = `${r} / span ${h}`; gc.append(node);
      }
      n.append(gc); continue;
    }
    const r = el('div', 'row' + (row.cols ? ' r' + row.cols : '') + (row.nowrap ? ' nw' : ''));
    for (const k of row.secs) {
      if (k === 'Matrice:') { r.append(matrix(d)); continue; }
      const s = secByKey[k]; if (!s) continue;
      const sec = el('div', 'sec' + ((row.even || []).includes(k) ? ' ev' : '')), g = el('div', 'grid'); sec.dataset.t = typeOf(k); sec.append(el('h3', '', I18N.tr(s.title)));
      for (const id of s.ids) g.append(control(byId[id], d)); sec.append(g); r.append(sec);
    }
    n.append(r);
  }
}
function renderHead() {
  const pt = curKey && patchOf(curKey); updateRevert(); const M = I18N.M();
  $('#pname').textContent = pt ? (pt.name || M.noName()) : '—';
  $('#pnum').textContent = !curKey ? '' : curKey === 'CUR' ? M.currentPatch() : curKey;
  const bad = P.filter(p => !p.ok).length;
  $('#pinfo').textContent = pt ? M.paramsRead(P.length, bad) : '';
  $('#foot').textContent = M.footer(APP_VERSION, P.length, bad);
}
function renderBanks() {
  const n = $('#banks'); n.textContent = '';
  BANKS.forEach((b, i) => { const c = BANKS.length && Object.keys(store.patches).filter(k => k[0] === b).length; const x = el('button', i === curBank ? 'act' : '', `${b} (${c})`); x.onclick = () => { curBank = i; renderBanks(); renderList(); }; n.append(x); });
}
function renderList() {
  const n = $('#list'); n.textContent = ''; const q = $('#search').value.trim().toLowerCase();
  if (store.current) { const li = el('li', curKey === 'CUR' ? 'sel' : ''); li.append(el('b', '', 'CUR'), el('span', '', store.current.name)); li.onclick = () => selectKey('CUR'); n.append(li); }
  for (let i = 0; i < 128; i++) {
    const key = BANKS[curBank] + String(i).padStart(3, '0'), pt = store.patches[key];
    if (q && !(pt && (pt.name.toLowerCase().includes(q) || key.toLowerCase().includes(q)))) continue;
    const li = el('li', (pt ? '' : 'empty') + (key === curKey ? ' sel' : '') + (isMod(key) ? ' mod' : '')); li.dataset.key = key;
    li.append(el('b', '', key), el('span', '', pt ? pt.name : '—')); if (pt) li.onclick = () => userSelect(key); n.append(li);
  }
}
// Choix d'un patch par l'utilisateur dans la liste : en Edition directe, le synthe change aussi de patch (Bank Select CC32 + Program Change).
// Les changements venant du synthe (suivi) passent par selectKey seul : aucun renvoi, donc pas de boucle.
function userSelect(key) {
  selectKey(key);
  if (!liveOn() || !outPort) return;
  const m = key.match(/^([ABC])(\d{3})$/); if (!m) return;
  const st = (liveCh() - 1) & 15;
  send([0xB0 | st, 32, BANKS.indexOf(m[1]) + 1]); send([0xC0 | st, +m[2]]);
  synthBank = BANKS.indexOf(m[1]); synthKey = key; bufKey = key;
  $('#lastMsg').textContent = I18N.M().livePC(key);
}
function selectKey(k) { curKey = k; if (k !== 'CUR') lastSlot = k; renderHead(); renderPanel(); for (const li of document.querySelectorAll('#list li')) li.classList.toggle('sel', li.dataset.key === k || (k === 'CUR' && li.firstChild.textContent === 'CUR')); }
function refreshAll() { renderBanks(); renderList(); renderHead(); renderPanel(); }

// ---------------------------------------------------------------- MIDI
let midi = null, inPort = null, outPort = null, recv = { on: false, n: 0, timer: null }, buf = [];
function setRecvHint(t) { $('#recvHint').textContent = t; }
function finishRecv() {
  recv.on = false; $('#btnReceive').classList.remove('on'); $('#btnReceive').textContent = I18N.S().btnReceiveIdle;
  setRecvHint(I18N.M().receptionDone(recv.n)); refreshAll(); persist();
}
function onChannelMsg(d) {
  const st = d[0] & 0xF0, lm = $('#lastMsg'), M = I18N.M();
  if (st === 0xB0) {
    // Bank Select : CC32 (LSB) 1/2/3 = banque A/B/C (doc Novation ; confirme sur le materiel). Le CC0 (MSB) est ignore.
    if (d[1] === 32) { if (d[2] >= 1 && d[2] <= 3) synthBank = d[2] - 1; lm.textContent = M.synthBankSelect(d[1], d[2], BANKS[synthBank]); return; }
    if (d[1] === 0) return;
    onSynthCC(d); return;
  }
  if (st !== 0xC0) return;
  const key = BANKS[synthBank] + String(d[1]).padStart(3, '0'); synthKey = key; bufKey = key;
  lm.textContent = M.synthProgramChange(d[1], key);
  if (!$('#follow').checked || !store.patches[key]) return;
  if (curBank !== synthBank) { curBank = synthBank; renderBanks(); renderList(); }
  selectKey(key); const li = document.querySelector(`#list li[data-key="${key}"]`); if (li) li.scrollIntoView({ block: 'nearest' });
}
function onMidi(ev) {
  const d = ev.data; if (!d || !d.length) return;
  if (d[0] >= 0x80 && d[0] < 0xF0 && !buf.length) { onChannelMsg(d); return; }
  if (d[0] === 0xF0) buf = Array.from(d); else if (buf.length) buf = buf.concat(Array.from(d)); else return;
  if (buf[buf.length - 1] !== 0xF7) return;
  const msg = Uint8Array.from(buf); buf = [];
  const n = addMessages([msg]); if (!n) return;
  const cls = classify(msg); if (cls && cls.kind === 'stored') { store.lastDump = new Date().toISOString(); dumpInfo(); }
  const M = I18N.M();
  recv.n++; recv.on = true; $('#btnReceive').classList.add('on'); $('#btnReceive').textContent = M.receiving(recv.n);
  setRecvHint(M.receivedN(recv.n)); clearTimeout(recv.timer); recv.timer = setTimeout(finishRecv, 2500);
  if (recv.n % 16 === 0) { renderBanks(); renderList(); }
}
function fillPorts() {
  const fill = (sel, ports, saved) => { sel.textContent = ''; sel.append(new Option(I18N.M().none(), '')); for (const p of ports.values()) sel.append(new Option(p.name, p.id)); const hit = [...ports.values()].find(p => p.id === saved) || [...ports.values()].find(p => /nova/i.test(p.name)); if (hit) sel.value = hit.id; };
  const g = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  fill($('#midiIn'), midi.inputs, g('mn.in')); fill($('#midiOut'), midi.outputs, g('mn.out')); bindPorts();
}
function bindPorts() {
  if (inPort) inPort.onmidimessage = null;
  inPort = midi.inputs.get($('#midiIn').value) || null; outPort = midi.outputs.get($('#midiOut').value) || null;
  if (inPort) inPort.onmidimessage = onMidi;
  try { localStorage.setItem('mn.in', $('#midiIn').value); localStorage.setItem('mn.out', $('#midiOut').value); } catch (e) {}
  $('#midiState').textContent = I18N.M().midiActive(inPort ? inPort.name : '—', outPort ? outPort.name : '—');
}
async function initMidi() {
  if (!navigator.requestMIDIAccess) { $('#midiState').textContent = I18N.M().midiUnavailable(); return; }
  try { midi = await navigator.requestMIDIAccess({ sysex: true }); } catch (e) { $('#midiState').textContent = I18N.M().midiDenied(e.message); return; }
  midi.onstatechange = fillPorts; fillPorts();
  $('#midiIn').onchange = $('#midiOut').onchange = bindPorts;
}
const send = bytes => { if (outPort) outPort.send(bytes); };
const sx = v => [0xF0, 0x00, 0x20, 0x29, 0x03, 0x01, ...v, 0xF7];
// Lecture du patch courant : requete observee (MidiView) lors d'une lecture par NovaEditor de Novation :
// F0 00 20 29 03 01 7F 20 00 09 04 00 01 00 F7 -> dump de 526 octets (en-tete 7F 00 00 09 04 00 00 00 2A) environ 1 s plus tard.
// Si rien n'arrive apres 2,5 s, repli sur l'ancienne sequence (communautaire, non verifiee).
const REQ_CURRENT = sx([0x7F, 0x20, 0x00, 0x09, 0x04, 0x00, 0x01, 0x00]);
let curTimer = null;
function readCurrent() {
  if (!outPort) { setRecvHint(I18N.M().chooseOutFirst()); return; }
  const n0 = recv.n; clearTimeout(curTimer);
  send(REQ_CURRENT);
  setRecvHint(I18N.M().requestSent());
  curTimer = setTimeout(() => {
    if (recv.n !== n0) return;   // un dump est arrive : rien a faire
    send(sx([0x7F, 0x62, 0x01, 0, 0, 0, 0]));
    setTimeout(() => send(sx([0x7F, 0x60, 0x21, 0, 0, 0, 0])), 1000);
    setTimeout(() => send([0xB0, 99, 63, 0xB0, 98, 0, 0xB0, 6, 1]), 2000);
    setTimeout(() => send(sx([0x7F, 0x40, 0, 0, 0, 0, 0])), 3000);
    setRecvHint(I18N.M().requestFallback());
  }, 2500);
}

// ---- Edition directe : le tampon d'edition du synthe (patch en cours) suit les modifications de l'editeur.
// Un parametre de la table MIDIMAP part en CC/NRPN ; les autres (matrice, tweaks...) renvoient le patch complet dans le tampon.
// Rien n'est ecrit dans les memoires du synthe : un changement de patch sur le synthe efface le tampon.
const lastSent = {}, nrpnIn = {};   // anti-boucle : horodatage des envois par parametre ; etat NRPN recu par canal
let bufKey = null, syncTimer = null, refreshQueued = false;     // bufKey : patch que le tampon du synthe est cense contenir
const liveOn = () => $('#live').checked, liveCh = () => +$('#midiCh').value || 1;
function bufferMessage(pt) { const m = Array.from(pt.raw); m[7] = 0; m[8] = 0; m[11] = 0; m[12] = 0; return m; }
// ---- Reception : un CC/NRPN du synthe (potard tourne sur la facade) met a jour l'affichage comme une edition utilisateur,
// SANS renvoi MIDI (on ecrit directement dans le patch, sans passer par editParam/liveSend). Les messages recus juste apres un envoi
// du meme parametre sont ignores (echo eventuel), et une valeur identique a l'actuelle ne change rien.
function applyFromSynth(hit, text) {
  if (!hit) return false; const p = byId[hit.id]; if (!p) return false;
  if (Date.now() - (lastSent[p.id] || 0) < 300) return true;
  const key = bufKey && patchOf(bufKey) ? bufKey : curKey, pt = key && patchOf(key); if (!pt) return false;
  if (!orig[key]) orig[key] = Uint8Array.from(pt.raw);
  const e = p.enc, v = e.kind ? hit.raw : hit.raw + e.add;
  if (Codec.put(p, pt.raw, v, true)) {
    if (key !== 'CUR') persistSoon();
    if (!refreshQueued) { refreshQueued = true; requestAnimationFrame(() => { refreshQueued = false; if (curKey) { refreshControls(); updateRevert(); } renderList(); }); }
  }
  $('#lastMsg').textContent = I18N.M().synthKnob(Codec.labelOf(p), text); return true;
}
function onSynthCC(d) {
  if (!$('#syncIn').checked || ((d[0] & 0x0F) + 1) !== liveCh()) return;
  const n = d[1], v = d[2], st = nrpnIn[d[0] & 15] || (nrpnIn[d[0] & 15] = { msb: -1, lsb: -1 });
  if (n === 99) { st.msb = v; return; } if (n === 98) { st.lsb = v; return; } if (n === 38 || n === 100 || n === 101) return;
  if (n === 6) { if (st.msb >= 0 && st.lsb >= 0) applyFromSynth(MIDIMAP.fromNRPN(st.msb, st.lsb, v), `NRPN ${st.msb}/${st.lsb} = ${v}`); return; }
  if (n === 0 || n === 32 || n === 1 || n === 64) return;
  applyFromSynth(MIDIMAP.fromCC(n, v), `CC ${n} = ${v}`);
}
function liveSync(pt) {   // envoi du patch complet dans le tampon
  if (!liveOn() || !outPort || !pt) return;
  send(bufferMessage(pt)); bufKey = curKey; $('#lastMsg').textContent = I18N.M().liveBuffer(pt.name);
}
function liveSend(p, pt) {
  if (!liveOn()) return;
  if (!outPort) { $('#lastMsg').textContent = I18N.M().liveNeedOut(); return; }
  if (bufKey !== curKey) { liveSync(pt); return; }            // le tampon contient un autre patch : on le remplace d'abord
  const r = MIDIMAP.forParam(p, pt.raw, liveCh());
  if (!r) { clearTimeout(syncTimer); syncTimer = setTimeout(() => liveSync(patchOf(curKey)), 200); return; }
  for (const m of r.msgs) send(m);
  lastSent[p.id] = Date.now();
  $('#lastMsg').textContent = I18N.M().liveSent(`${Codec.labelOf(p)} [${p.id}]`, r.text, r.q);
}

// ---- Update : ecriture des patchs dans les memoires du synthe (message "stocke" 7F 01 01 09 04 banque numero, tel que renvoye par un Dump All)
function askDialog(text, inputDefault) {   // sans champ : true/false ; avec champ : texte saisi ou null
  return new Promise(res => {
    const inp = $('#mInput'), withInput = inputDefault !== undefined;
    $('#mtext').textContent = text; inp.hidden = !withInput; $('#modal').hidden = false;
    if (withInput) { inp.value = inputDefault; setTimeout(() => { inp.focus(); inp.select(); }, 0); }
    const done = v => { $('#modal').hidden = true; $('#mOk').onclick = $('#mCancel').onclick = inp.onkeydown = null; res(v); };
    $('#mOk').onclick = () => done(withInput ? inp.value : true); $('#mCancel').onclick = () => done(withInput ? null : false);
    inp.onkeydown = e => { if (e.key === 'Enter') $('#mOk').click(); else if (e.key === 'Escape') $('#mCancel').click(); };
  });
}
const askConfirm = text => askDialog(text);
async function duplicatePatch() {
  const M = I18N.M();
  const src = curKey; if (!src || src === 'CUR' || !store.patches[src]) { setRecvHint(M.selectBankPatchFirst()); return; }
  const sm = src.match(/^([ABC])(\d+)$/), next = sm[1] + String(Math.min(127, +sm[2] + 1)).padStart(3, '0');
  const ans = await askDialog(M.duplicateAsk(src, store.patches[src].name, next), next); if (ans === null) return;
  const m = String(ans).trim().toUpperCase().match(/^([ABC])(\d{1,3})$/);
  if (!m || +m[2] > 127) { setRecvHint(M.invalidSlot()); return; }
  const dst = m[1] + String(+m[2]).padStart(3, '0'); if (dst === src) { setRecvHint(M.sameSrcDst()); return; }
  if (store.patches[dst] && !await askConfirm(M.duplicateConfirm(dst, store.patches[dst].name, src, store.patches[src].name))) return;
  const raw = Uint8Array.from(store.patches[src].raw); raw[11] = BANKS.indexOf(m[1]) + 1; raw[12] = +m[2];
  if (store.patches[dst] && !orig[dst]) orig[dst] = Uint8Array.from(store.patches[dst].raw);
  store.patches[dst] = { name: Codec.nameOf(raw), raw };
  curBank = BANKS.indexOf(m[1]); renderBanks(); renderList(); selectKey(dst); persistSoon();
  const li = document.querySelector(`#list li[data-key="${dst}"]`); if (li) li.scrollIntoView({ block: 'nearest' });
  setRecvHint(M.duplicateDone(src, dst));
}
const dumpAgeText = () => {
  if (!store.lastDump || isNaN(new Date(store.lastDump))) return I18N.M().noDumpRecorded();
  return null;
};
async function dumpTooOld() {   // true si le dernier dump a plus de 24 h (ou est inconnu)
  const t = store.lastDump ? new Date(store.lastDump) : null;
  return !t || isNaN(t) || (Date.now() - t.getTime()) > 864e5;
}
let sending = false, cancelSend = false;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SEND_GAP_MS = 250;   // pause entre deux patchs (ecriture en memoire du synthe)
async function updatePatch() {
  if (sending) return;
  const M = I18N.M();
  if (!curKey || curKey === 'CUR' || !store.patches[curKey]) { setRecvHint(M.selectBankNotCurrent()); return; }
  if (!outPort) { setRecvHint(M.chooseOutFirst()); return; }
  if (await dumpTooOld()) {
    const why = dumpAgeText() || M.dumpOver24h();
    if (!await askConfirm(M.confirmSendOne(why, curKey, store.patches[curKey].name))) return;
  }
  const pt = store.patches[curKey]; send(Array.from(pt.raw));
  setRecvHint(M.writtenToSynth(curKey, pt.name));
}
async function updateAll() {
  if (sending) { cancelSend = true; return; }
  const M = I18N.M();
  const keys = Object.keys(store.patches).sort(); if (!keys.length) return;
  if (!outPort) { setRecvHint(M.chooseOutFirst()); return; }
  const old = await dumpTooOld();
  const why = old ? M.warningPrefix(dumpAgeText() || M.dumpOver24h()) : '';
  if (!await askConfirm(M.confirmSendAll(why, keys.length, Math.ceil(keys.length * SEND_GAP_MS / 1000)))) return;
  sending = true; cancelSend = false; const b = $('#btnUpdateAll'), label = b.textContent; b.classList.add('on');
  let i = 0;
  for (const k of keys) {
    if (cancelSend) break;
    send(Array.from(store.patches[k].raw)); i++;
    b.textContent = M.sendingProgress(i, keys.length); setRecvHint(M.writingToSynth(k, store.patches[k].name));
    await sleep(SEND_GAP_MS);
  }
  sending = false; b.classList.remove('on'); b.textContent = label;
  setRecvHint(cancelSend ? M.sendCancelled(i) : M.sendAllDone(i));
}

function initLive() {
  const ch = $('#midiCh'), g = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, st = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  for (let i = 1; i <= 16; i++) ch.append(new Option(String(i), String(i)));
  ch.value = g('mn.ch') || '1'; $('#live').checked = g('mn.live') === '1'; $('#syncIn').checked = g('mn.syncIn') !== '0';
  $('#syncIn').onchange = () => st('mn.syncIn', $('#syncIn').checked ? '1' : '0');
  ch.onchange = () => st('mn.ch', ch.value);
  $('#live').onchange = () => { st('mn.live', $('#live').checked ? '1' : '0'); bufKey = null; };
}

// ---------------------------------------------------------------- fichiers
async function importSyx() {
  let name, data; const M = I18N.M();
  if (window.api) { const r = await window.api.openSyx(I18N.getLang()); if (!r.ok) return; name = r.name; data = new Uint8Array(r.data); }
  else { data = await new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.onchange = async () => res(i.files[0] ? new Uint8Array(await i.files[0].arrayBuffer()) : null); i.click(); }); if (!data) return; name = M.browserFile(); }
  const n = addMessages(splitSyx(data)); setRecvHint(M.importedN(name, n));
  if (n && !curKey) selectKey(Object.keys(store.patches).sort()[0]); refreshAll(); persist();
}
async function exportSyx() {
  const keys = Object.keys(store.patches).sort(); if (!keys.length) return;
  const out = new Uint8Array(keys.length * PATCH_LEN); keys.forEach((k, i) => out.set(store.patches[k].raw, i * PATCH_LEN));
  if (window.api) { const r = await window.api.saveSyx('MininovaPatchs.syx', out, I18N.getLang()); if (r.ok) setRecvHint(I18N.M().exportedTo(r.path)); }
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([out])); a.download = 'MininovaPatchs.syx'; a.click(); }
}

// ---------------------------------------------------------------- langue
function updateLangToggle() { $('#langToggle').textContent = I18N.getLang().toUpperCase(); }
function applyLang() {
  I18N.applyStatic(); updateLangToggle();
  dumpInfo(); renderTabs(); refreshAll();
}
I18N.onChange(applyLang);
$('#langToggle').onclick = () => I18N.setLang(I18N.other());

// ---------------------------------------------------------------- demarrage
async function boot() {
  I18N.applyStatic(); updateLangToggle();
  initLive();
  $('#btnReceive').onclick = () => { recv.n = 0; recv.on = true; $('#btnReceive').classList.add('on'); $('#btnReceive').textContent = I18N.M().waitingForDump(); setRecvHint(I18N.M().waitingHint()); clearTimeout(recv.timer); };
  $('#btnImport').onclick = importSyx; $('#btnExport').onclick = exportSyx; $('#btnCurrent').onclick = readCurrent; $('#btnRevert').onclick = revertPatch; $('#btnUpdate').onclick = updatePatch; $('#btnDup').onclick = duplicatePatch; $('#btnUpdateAll').onclick = updateAll; $('#search').oninput = renderList;
  if (window.api) { const r = await window.api.readStore(); if (r.ok) { try { const n = loadStoreJson(r.text); const M = I18N.M(); $('#storeState').textContent = M.storeLoaded(n, r.path) + (loadWarn.length ? M.storeWarnings(loadWarn.length, loadWarn.slice(0, 3).join(' ; ')) : ''); } catch (e) { $('#storeState').textContent = I18N.M().storeUnreadable(e.message); } } else $('#storeState').textContent = I18N.M().storeNoFileYet(r.path); }
  dumpInfo(); renderTabs(); refreshAll(); const first = Object.keys(store.patches).sort()[0]; if (first) selectKey(first);
  initMidi();
}
window.__mn = { setOut: f => { outPort = { send: f }; }, onMidi, store, addMessages, splitSyx, classify, selectKey, TABS, VIEWS, P, setTab: t => { curTab = t; renderTabs(); renderPanel(); } };
boot();
