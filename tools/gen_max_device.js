'use strict';
/* Genere max-device/Mininova_LiteControler_<version>.amxd (device Max for Live MIDI, onglets, ~385 controles)
   a partir de renderer/params.js + codec.js + midimap.js (une seule source pour l'editeur et le device).
   Usage : node tools/gen_max_device.js [version]   (defaut : v3)                                              */
const fs = require('fs'), path = require('path');
global.window = global;
const R = p => path.join(__dirname, '..', 'renderer', p);
require(R('params.js')); const Codec = require(R('codec.js')); require(R('midimap.js'));
const C = Codec, MM = global.MIDIMAP;
const VERSION = process.argv[2] || 'v3', OUT = path.join(__dirname, '..', 'max-device', `Mininova_LiteControler_${VERSION}.amxd`);

// ---------------------------------------------------------------- inventaire des controles (ordre de l'editeur)
const ctls = [];
for (const { p, path: pth } of C.LAYOUT) {
  const m = MM.M[p.id]; if (!m) continue;
  const b = C.bounds(p), e = p.enc, special = e.kind ? 1 : 0;
  let kind = 0, en = null;
  if (p.enum && p.enum.length > 2) { kind = 1; en = p.enum.slice(0, b.hi + 1); }
  else if (p.enum || (b.lo === 0 && b.hi === 1)) { kind = 2; if (p.enum) en = p.enum.slice(); }
  ctls.push({ p, kind, lo: b.lo, hi: b.hi, add: special ? 0 : e.add, special, m, path: pth, mod: pth[0], sec: pth[1] || '', en });
}
// ---------------------------------------------------------------- onglets
const TABS = [
  ['Osc', ['Oscillateurs:Général', 'Mixer:Niveaux oscillateurs', 'Mixer:Mixer', 'Oscillateurs:Oscillateur 1', 'Oscillateurs:Oscillateur 2', 'Oscillateurs:Oscillateur 3', 'Oscillateurs:Voice']],
  ['Filtres', ['Filtres:Routage', 'Filtres:Filtre 1', 'Filtres:Filtre 2', 'Enveloppes:Env 1 · Amp', 'Enveloppes:Env 2 · Filtre']],
  ['Env 3-6', ['Enveloppes:Env 3', 'Enveloppes:Env 4', 'Enveloppes:Env 5', 'Enveloppes:Env 6']],
  ['LFO', ['LFO:LFO 1', 'LFO:LFO 2', 'LFO:LFO 3']],
  ['FX 1', ['Effets:FX 1', 'Effets:FX 2', 'Effets:FX 3', 'Effets:FX 4', 'Effets:FX 5', 'Effets:FX global', 'Effets:Distorsion 1', 'Effets:Distorsion 2', 'Effets:Compresseur 1', 'Effets:Compresseur 2', 'Effets:EQ']],
  ['FX 2', ['Effets:Delay 1', 'Effets:Delay 2', 'Effets:Reverb 1', 'Effets:Reverb 2', 'Effets:Chorus 1', 'Effets:Chorus 2', 'Effets:Chorus 3', 'Effets:Chorus 4']],
  ['Arp / Gator', ['Arp / Gator:Arpégiateur', 'Arp / Gator:Gator']],
  ['Vocoder', ['Vocoder:Vocoder', 'Vocoder:Spectre du vocoder', 'Vocoder:Chorder', 'Vocoder:Vocal Tune']]
];
const bySec = {}; ctls.forEach((c, i) => { (bySec[c.mod + ':' + c.sec] = bySec[c.mod + ':' + c.sec] || []).push(i); });
const placed = new Set(); TABS.forEach(t => t[1].forEach(s => { if (!bySec[s]) throw new Error('section sans controle : ' + s); placed.add(s); }));
for (const s of Object.keys(bySec)) if (!placed.has(s)) throw new Error('section non placee : ' + s + ' (' + bySec[s].length + ')');

// ---------------------------------------------------------------- geometrie (presentation)
const W = 1800, H = 169, CW = 48, GAP = 4, Y0 = 24, ROW_Y = [38, 100], ROWH = 62, MARG = 4;
const ABBR = { 'Pulse Width / Wave Table index': 'PW / WT', 'Wave Table Interpolation': 'WT Interp', 'Ring Modulator Level (Oscs. 1 * 3)': 'Ring 1x3', 'Ring Modulator Level (Oscs. 2 * 3)': 'Ring 2x3', 'Noise Source Level': 'Noise Lvl', 'Noise Source Type': 'Noise Type', 'Pre FX Level': 'Pre FX', 'Post FX Level': 'Post FX', 'Single Fixed Note': 'Fixed Note', 'Detune cents': 'Cents', 'Oscillator Drift': 'Drift', 'Oscillator Phase': 'Phase', 'Vibrato Depth': 'Vib Depth', 'Vibrato Rate': 'Vib Rate', 'Oscillator 1 Level': 'Osc 1', 'Oscillator 2 Level': 'Osc 2', 'Oscillator 3 Level': 'Osc 3', 'Pitch Wheel': 'Pitch Whl', 'Density Detune': 'Dens Det', 'Virtual Sync': 'V.Sync', 'Env2 To Freq': 'Env2>Freq', 'Q Normalize': 'Q Norm', 'Portamento Time': 'Porta Time', 'Portamento Mode': 'Porta Mode', 'Unison Detune': 'Uni Detune', 'Filter Routing': 'Routing', 'Filter Balance': 'Balance', 'Filter FreqLink': 'Freq Link', 'Filter ResLink': 'Res Link', 'Pan Position': 'Pan Pos', 'Pan Mod Depth': 'Pan Depth', 'Mod Depth': 'Mod Depth', 'Carier Level': 'Carrier', 'Modulator Level': 'Modulator', 'Gate Threshold': 'Gate Thr', 'Gate Release': 'Gate Rel', 'Correction Time': 'Corr Time', 'Edge Slew': 'Edge Slew' };
const WORDS = { Frequency: 'Freq', Resonance: 'Res', Attack: 'Atk', Decay: 'Dec', Sustain: 'Sus', Release: 'Rel', Velocity: 'Vel', Compensation: 'Comp', Treshold: 'Thresh', Feedback: 'Fdbk', Position: 'Pos', Modulator: 'Mod', Oscillator: 'Osc', Interpolation: 'Interp', Spectrum: 'Spec', Transpose: 'Transp', Threshold: 'Thresh', Slope: 'Slope', Track: 'Track', Trigger: 'Trig', Repeats: 'Rpt' };
function short(c) {
  const L = C.labelOf(c.p); let s = ABBR[L] || L;
  if (!ABBR[L]) { s = s.split(' ').map(w => WORDS[w] || w).join(' '); if (s.length > 11) s = s.replace(/ /g, '').slice(0, 11); }
  return s;
}
// placement 2 lignes : cases de CW de large (menu = 2 cases)
function pack(ids) {
  const occ = [[], []], pos = []; let maxc = 0;
  for (const i of ids) {
    const w = ctls[i].kind === 1 ? 2 : 1; let done = false;
    for (let col = 0; !done; col++) for (let r = 0; r < 2 && !done; r++) {
      let free = true; for (let k = 0; k < w; k++) if (occ[r][col + k]) free = false;
      if (free) { for (let k = 0; k < w; k++) occ[r][col + k] = true; pos.push({ i, col, row: r, w }); maxc = Math.max(maxc, col + w); done = true; }
    }
  }
  return { pos, cols: maxc };
}

// ---------------------------------------------------------------- boites Max
const boxes = [], lines = []; let nid = 1; const nextId = () => 'obj-' + (nid++);
const add = b => { b.id = nextId(); boxes.push({ box: b }); return b.id; };
let px = 0, py = 400; const patchRect = (w, h) => { const r = [px, py, w, h]; px += w + 12; if (px > 3600) { px = 0; py += 70; } return r; };
const link = (s, so, d, di) => lines.push({ patchline: { destination: [d, di], source: [s, so] } });
const WHITE = [1, 1, 1, 1], BG = [0.1, 0.12, 0.22, 1], SEC = [0.17, 0.21, 0.38, 1], BORDER = [0.45, 0.5, 0.75, 1];
const tabNames = [];   // par onglet : varnames a masquer / afficher
const dialColors = { activedialcolor: [0, 0.568627, 0.831373, 1], activeneedlecolor: [1, 1, 1, 1], focusbordercolor: [0, 0.568627, 0.831373, 1], textcolor: [1, 1, 1, 1] };
const savedColors = o => Object.fromEntries(Object.keys(o).map(k => [k, { expression: '' }]));
const vo = (name, short_, extra) => ({ valueof: Object.assign({ parameter_initial_enable: 0, parameter_visible: 2, parameter_longname: name, parameter_modmode: 0, parameter_shortname: short_ }, extra) });
const mkComment = (text, rect, size, hidden, name, just) => add(Object.assign({ maxclass: 'comment', numinlets: 1, numoutlets: 0, fontname: 'Arial', fontsize: size, fontface: 1, text, textcolor: WHITE, patching_rect: patchRect(60, 18), presentation: 1, presentation_rect: rect }, just !== undefined ? { textjustification: just } : {}, hidden ? { hidden: 1 } : {}, name ? { varname: name } : {}));
const mkPanel = (rect, hidden, name) => add(Object.assign({ maxclass: 'panel', background: 0, bgcolor: [0, 0, 0, 0], bordercolor: [1, 1, 1, 1], border: 2, rounded: 0, mode: 0, numinlets: 1, numoutlets: 0, patching_rect: patchRect(20, 20), presentation: 1, presentation_rect: rect, ignoreclick: 1 }, hidden ? { hidden: 1 } : {}, name ? { varname: name } : {}));

// fond du device
add({ maxclass: 'panel', background: 1, bgcolor: BG, border: 0, rounded: 0, mode: 0, numinlets: 1, numoutlets: 0, patching_rect: [0, 0, 10, 10], presentation: 1, presentation_rect: [0, 0, W, H] });

// ---- objets de controle
const ctrlIds = [], prependIds = [];
function placeControl(i, x, y, cellW, hidden, tabIdx, names) {
  const c = ctls[i], nm = 'c' + i, ln = 'l' + i, lab = short(c);
  names.push(ln); names.push(nm);
  mkComment(lab, [x, y, cellW, 11], 8, hidden, ln, 1);
  let id;
  const base = { numinlets: 1, parameter_enable: 1, varname: nm, presentation: 1, patching_rect: patchRect(50, 50) };
  if (c.kind === 0) {
    id = add(Object.assign({ maxclass: 'live.dial', numoutlets: 2, outlettype: ['', 'float'], showname: 0, shownumber: 1 }, dialColors, base, { saved_attribute_attributes: Object.assign(savedColors(dialColors), vo(c.p.id, lab, { parameter_mmin: c.lo, parameter_mmax: c.hi, parameter_type: 1, parameter_unitstyle: 0 })), presentation_rect: [x + 2, y + 11, 44, 48] }, hidden ? { hidden: 1 } : {}));
  } else if (c.kind === 1) {
    id = add(Object.assign({ maxclass: 'live.menu', numoutlets: 3, outlettype: ['', '', 'float'], activebgcolor: [0, 0, 0, 1], bordercolor: [0, 0.568627, 0.831373, 1], focusbordercolor: [1, 1, 1, 1], textcolor: WHITE }, base, { saved_attribute_attributes: Object.assign(savedColors({ activebgcolor: 1, bordercolor: 1, focusbordercolor: 1, textcolor: 1 }), vo(c.p.id, lab, { parameter_enum: c.en, parameter_mmax: c.en.length - 1, parameter_type: 2 })), presentation_rect: [x + 1, y + 14, cellW - 2, 18] }, hidden ? { hidden: 1 } : {}));
  } else {
    id = add(Object.assign({ maxclass: 'live.toggle', numoutlets: 1, outlettype: [''], activecolor: [0, 0.568627, 0.831373, 1] }, base, { saved_attribute_attributes: Object.assign(savedColors({ activecolor: 1 }), vo(c.p.id, lab, { parameter_enum: ['off', 'on'], parameter_mmax: 1, parameter_type: 2 })), presentation_rect: [x + 13, y + 22, 22, 22] }, hidden ? { hidden: 1 } : {}));
  }
  const pre = add({ maxclass: 'newobj', text: `prepend u ${i}`, numinlets: 2, numoutlets: 1, outlettype: [''], fontname: 'Arial Bold', fontsize: 10, patching_rect: patchRect(80, 20) });
  link(id, 0, pre, 0); ctrlIds.push(id); prependIds.push(pre);
}

const report = [];
TABS.forEach(([tname, secs], t) => {
  const hidden = t !== 0, names = []; let x = MARG;
  secs.forEach((s, si) => {
    const ids = bySec[s], { pos, cols } = pack(ids), w = cols * CW + 6;
    const pn = `p${t}_${si}`, hn = `h${t}_${si}`;
    names.push(pn, hn);
    mkPanel([x, Y0, w, H - Y0 - 3], hidden, pn);
    mkComment(s.split(':')[1] || s, [x + 3, Y0 + 1, w - 6, 12], 9, hidden, hn, 0);
    for (const q of pos) placeControl(q.i, x + 3 + q.col * CW, ROW_Y[q.row] - (q.row === 0 ? 0 : 0), q.w * CW, hidden, t, names);
    x += w + GAP;
  });
  report.push(`${tname}: ${secs.length} sections, largeur ${x}`);
  if (x > W - 2) report.push(`!! ${tname} TROP LARGE ${x}`);
  tabNames.push(names);
});

// ---- en-tete : onglets, nom du patch, etat, canal, bouton JSON
const tabId = add({ maxclass: 'live.tab', numinlets: 1, numoutlets: 3, outlettype: ['', '', 'float'], parameter_enable: 1, varname: 'tabs', fontsize: 9, num_lines_patching: 1, num_lines_presentation: 1, saved_attribute_attributes: vo('Onglets', 'Onglets', { parameter_enum: TABS.map(t => t[0]), parameter_mmax: TABS.length - 1, parameter_type: 2 }), presentation: 1, presentation_rect: [MARG, 2, TABS.length * 84, 20], patching_rect: patchRect(200, 20) });
const nameId = add({ maxclass: 'comment', numinlets: 1, numoutlets: 0, fontname: 'Arial', fontsize: 13, fontface: 1, text: '—', textcolor: WHITE, presentation: 1, presentation_rect: [TABS.length * 84 + 14, 2, 330, 20], patching_rect: patchRect(200, 20) });
const statId = add({ maxclass: 'comment', numinlets: 1, numoutlets: 0, fontname: 'Arial', fontsize: 9, text: 'Mininova LiteControler ' + VERSION, textcolor: [0.7, 0.85, 1, 1], presentation: 1, presentation_rect: [TABS.length * 84 + 350, 5, 640, 14], patching_rect: patchRect(200, 20) });
const chLab = add({ maxclass: 'comment', numinlets: 1, numoutlets: 0, fontname: 'Arial', fontsize: 9, text: 'Canal', textcolor: WHITE, presentation: 1, presentation_rect: [W - 160, 5, 34, 14], patching_rect: patchRect(40, 20) });
const chMenu = add({ maxclass: 'live.menu', numinlets: 1, numoutlets: 3, outlettype: ['', '', 'float'], activebgcolor: [0, 0, 0, 1], bordercolor: [0, 0.568627, 0.831373, 1], focusbordercolor: [1, 1, 1, 1], textcolor: WHITE, parameter_enable: 1, varname: 'midich', saved_attribute_attributes: Object.assign(savedColors({ activebgcolor: 1, bordercolor: 1, focusbordercolor: 1, textcolor: 1 }), vo('Canal MIDI', 'Canal', { parameter_visible: 1, parameter_enum: Array.from({ length: 16 }, (_, i) => String(i + 1)), parameter_mmax: 15, parameter_type: 2 })), presentation: 1, presentation_rect: [W - 124, 3, 44, 18], patching_rect: patchRect(50, 20) });
const btn = add({ maxclass: 'live.text', numinlets: 1, numoutlets: 2, outlettype: ['', ''], parameter_enable: 1, varname: 'btnjson', text: 'JSON...', saved_attribute_attributes: vo('Charger JSON', 'JSON', { parameter_enum: ['val1', 'val2'], parameter_mmax: 1, parameter_type: 2 }), presentation: 1, presentation_rect: [W - 74, 3, 68, 18], patching_rect: patchRect(60, 20) });

// ---- logique
const code = fs.readFileSync(path.join(__dirname, 'max_device.tpl.js'), 'utf-8');
const enumList = [], enumIdx = new Map();
const ctlRows = ctls.map((c, i) => {
  let en = -1; if (c.en) { const k = JSON.stringify(c.en); if (!enumIdx.has(k)) { enumIdx.set(k, enumList.length); enumList.push(c.en); } en = enumIdx.get(k); }
  const m = c.m;
  return ['c' + i, c.kind, c.lo, c.hi, c.add, c.special, m.add || 0, m.cc !== undefined ? m.cc : -1, m.nrpn ? m.nrpn[0] : -1, m.nrpn ? m.nrpn[1] : -1, c.path.join('::'), en];
});
const js = code.replace('__CTL__', JSON.stringify(ctlRows)).replace('__ENUMS__', JSON.stringify(enumList)).replace('__TABS__', JSON.stringify(tabNames)).replace('__BUILD__', 'build ' + new Date().toISOString().slice(5, 16).replace('T', ' '));
new Function('inlets', 'outlets', 'outlet', 'Dict', 'Task', js.replace(/^inlets = 1;\noutlets = 4;/m, ''));   // controle de syntaxe

const vm = add({ maxclass: 'v8.codebox', filename: '', numinlets: 1, numoutlets: 4, outlettype: ['', '', '', ''], fontname: 'Arial Bold', fontsize: 10, patching_rect: [40, 120, 700, 220], code: js });
const midiin = add({ maxclass: 'newobj', text: 'midiin', numinlets: 1, numoutlets: 1, outlettype: [''], fontname: 'Arial Bold', fontsize: 10, patching_rect: [40, 40, 50, 20] });
const midiout = add({ maxclass: 'newobj', text: 'midiout', numinlets: 1, numoutlets: 0, fontname: 'Arial Bold', fontsize: 10, patching_rect: [40, 380, 55, 20] });
const lb = add({ maxclass: 'newobj', text: 'loadbang', numinlets: 1, numoutlets: 1, outlettype: ['bang'], fontname: 'Arial Bold', fontsize: 10, patching_rect: [200, 40, 60, 20] });
const thisp = add({ maxclass: 'newobj', text: 'thispatcher', numinlets: 1, numoutlets: 2, outlettype: ['', ''], fontname: 'Arial Bold', fontsize: 10, patching_rect: [560, 380, 80, 20] });
const pTab = add({ maxclass: 'newobj', text: 'prepend tab', numinlets: 2, numoutlets: 1, outlettype: [''], fontname: 'Arial Bold', fontsize: 10, patching_rect: [300, 40, 80, 20] });
const pCh = add({ maxclass: 'newobj', text: 'prepend chan', numinlets: 2, numoutlets: 1, outlettype: [''], fontname: 'Arial Bold', fontsize: 10, patching_rect: [400, 40, 90, 20] });
const sel = add({ maxclass: 'newobj', text: 'sel 1', numinlets: 2, numoutlets: 2, outlettype: ['bang', ''], fontname: 'Arial Bold', fontsize: 10, patching_rect: [500, 40, 40, 20] });
const od = add({ maxclass: 'newobj', text: 'opendialog', numinlets: 1, numoutlets: 2, outlettype: ['', 'bang'], fontname: 'Arial Bold', fontsize: 10, patching_rect: [560, 40, 80, 20] });
const pLoad = add({ maxclass: 'newobj', text: 'prepend load', numinlets: 2, numoutlets: 1, outlettype: [''], fontname: 'Arial Bold', fontsize: 10, patching_rect: [660, 40, 90, 20] });

link(midiin, 0, midiout, 0);       // passage integral des donnees MIDI (comme la V.2)
link(midiin, 0, vm, 0);            // decodage des CC/NRPN/PC recus
link(lb, 0, vm, 0);
link(tabId, 0, pTab, 0); link(pTab, 0, vm, 0);
link(chMenu, 0, pCh, 0); link(pCh, 0, vm, 0);
link(btn, 0, sel, 0); link(sel, 0, od, 0); link(od, 0, pLoad, 0); link(pLoad, 0, vm, 0);
prependIds.forEach(p => link(p, 0, vm, 0));
link(vm, 0, midiout, 0); link(vm, 1, nameId, 0); link(vm, 2, statId, 0); link(vm, 3, thisp, 0);

// ---------------------------------------------------------------- verifications structurelles
const ids = new Set(boxes.map(b => b.box.id)); if (ids.size !== boxes.length) throw new Error('ids dupliques');
for (const l of lines) { const { source: s, destination: d } = l.patchline; if (!ids.has(s[0]) || !ids.has(d[0])) throw new Error('ligne orpheline'); }
const vn = boxes.map(b => b.box.varname).filter(Boolean); if (new Set(vn).size !== vn.length) throw new Error('varname dupliques');
const placedCtl = boxes.filter(b => /^c\d+$/.test(b.box.varname || '')).length; if (placedCtl !== ctls.length) throw new Error('controles places : ' + placedCtl + ' / ' + ctls.length);
const used = new Set(); tabNames.forEach(n => n.forEach(v => { if (!vn.includes(v)) throw new Error('nom inconnu ' + v); if (used.has(v)) throw new Error('nom en double ' + v); used.add(v); }));

// ---------------------------------------------------------------- ecriture .amxd
const patcher = {
  fileversion: 1, appversion: { major: 9, minor: 1, revision: 4, architecture: 'x64', modernui: 1 }, classnamespace: 'box',
  rect: [60, 100, 1400, 800], openrect: [0, 0, W, H], openrectmode: 0, openinpresentation: 1, default_fontsize: 10, default_fontname: 'Arial Bold', gridsize: [8, 8],
  statusbarvisible: 0, boxanimatetime: 500, boxes, lines, parameters: Object.assign(Object.fromEntries(boxes.filter(b => b.box.parameter_enable === 1).map(b => [b.box.id, [b.box.saved_attribute_attributes.valueof.parameter_longname, b.box.saved_attribute_attributes.valueof.parameter_shortname, 0]])), { parameterbanks: { 0: { index: 0, name: '', parameters: ['-', '-', '-', '-', '-', '-', '-', '-'], buttons: ['-', '-', '-', '-', '-', '-', '-', '-'] } }, inherited_shortname: 1 }),
  latency: 0, is_mpe: 0, external_mpe_tuning_enabled: 0, minimum_live_version: '', minimum_max_version: '', platform_compatibility: 0,
  project: { version: 1, creationdate: 2082844798, modificationdate: 2082844798, viewrect: [0, 0, 300, 500], autoorganize: 1, hideprojectwindow: 1, showdependencies: 1, autolocalize: 0, contents: { patchers: {} }, layout: {}, searchpath: {}, detailsvisible: 0, amxdtype: 1835887981, readonly: 1, devpathtype: 0, devpath: '.', sortmode: 0, viewmode: 0, includepackages: 0 },
  autosave: 0, bgcolor: [0, 0, 0, 1], saved_attribute_attributes: { locked_bgcolor: { expression: '' } }, oscreceiveudpport: 0
};
const json = Buffer.from(JSON.stringify({ patcher }, null, 1).replace(/\n/g, '\r\n') + '\0', 'utf-8');
const head = Buffer.alloc(8 + 4 + 4); head.write('ampf', 0, 'latin1'); head.writeUInt32LE(4, 4); head.write('mmmm', 8, 'latin1'); head.write('ptch', 12, 'latin1');
const len = Buffer.alloc(4); len.writeUInt32LE(json.length);
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, Buffer.concat([head, len, json]));
console.log(report.join('\n')); console.log(`${ctls.length} controles, ${boxes.length} boites, ${lines.length} liaisons -> ${OUT} (${Math.round(fs.statSync(OUT).size / 1024)} Ko)`);
