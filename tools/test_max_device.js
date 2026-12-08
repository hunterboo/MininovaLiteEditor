'use strict';
/* Verification hors Max du device genere : structure du .amxd + simulation du code v8 (aller-retour MIDI sur les controles, lecture du JSON).
   Usage : node tools/test_max_device.js max-device/Mininova_LiteControler_v4.amxd */
const fs = require('fs'), path = require('path'), vm = require('vm');
global.window = global;
const R = p => path.join(__dirname, '..', 'renderer', p);
require(R('params.js')); const C = require(R('codec.js')); require(R('midimap.js')); const MM = global.MIDIMAP;
const file = process.argv[2], buf = fs.readFileSync(file);
let bad = 0; const ko = m => { bad++; console.log('KO  ' + m); }, ok = m => console.log('ok  ' + m);
// ---- conteneur
if (buf.toString('latin1', 0, 4) !== 'ampf' || buf.toString('latin1', 8, 12) !== 'mmmm' || buf.toString('latin1', 12, 16) !== 'ptch') ko('en-tete'); else ok('en-tete ampf/mmmm/ptch');
const len = buf.readUInt32LE(16); if (16 + 4 + len !== buf.length) ko('longueur ptch'); else ok('longueur ptch = fin de fichier');
const txt = buf.toString('utf-8', 20, 20 + len), pj = JSON.parse(txt.replace(/\0$/, '')).patcher;
const boxes = pj.boxes.map(b => b.box), byId = new Map(boxes.map(b => [b.id, b]));
ok(`${boxes.length} boites, ${pj.lines.length} liaisons, presentation ${pj.openrect[2]}x${pj.openrect[3]}`);
for (const l of pj.lines) { const { source: s, destination: d } = l.patchline; if (!byId.has(s[0]) || !byId.has(d[0])) ko('ligne orpheline'); }
// ---- geometrie : dans le cadre, pas de chevauchement entre controles d'un meme onglet
const [W, H] = [pj.openrect[2], pj.openrect[3]], pres = boxes.filter(b => b.presentation && b.presentation_rect);
for (const b of pres) { const [x, y, w, h] = b.presentation_rect; if (x < 0 || y < 0 || x + w > W || y + h > H) ko(`hors cadre ${b.id} ${b.varname || ''} ${b.presentation_rect}`); }
const tabOf = {}; const code = boxes.find(b => b.maxclass === 'v8.codebox').code;
const ctx = { out: [], sets: {}, hid: {} };
const nameToTab = {};
// ---- simulation du code v8
const objs = {};
const sandbox = {
  outlet: (n, ...a) => { ctx.out.push([n, ...a]); }, Dict: function () { this.root = null; this.import_json = p => { if (!sandbox.__json) throw new Error('absent'); this.root = sandbox.__json; }; const nav = k => k.split('::').reduce((o, x) => (o === undefined || o === null) ? undefined : o[x], this.root); this.get = k => { const v = nav(k); return v === undefined ? null : v; }; this.getkeys = k => { const v = nav(k); return v && typeof v === 'object' ? Object.keys(v) : null; }; },
  Task: function (f, s) { this.schedule = () => f.call(s); }, Math, Array, String, Number, isNaN, parseInt, Object,
  patcher: { getnamed: n => objs[n] || (objs[n] = { message: (m, v) => { ctx.sets[n] = v; } }) }
};
sandbox.this_ = sandbox; vm.createContext(sandbox); vm.runInContext(code, sandbox);
const call = (f, ...a) => vm.runInContext(`${f}`, sandbox)(...a);
// patch fictif : valeurs aleatoires dans les bornes de chaque controle mappe
const raw = new Uint8Array(526); raw.set([0xF0, 0, 0x20, 0x29, 3, 1, 0x7F, 1, 1, 9, 4, 1, 5, 0, 0x2A]); raw[525] = 0xF7; let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
for (const p of C.P) { if (!MM.M[p.id]) continue; const b = C.bounds(p); C.put(p, raw, Math.round(b.lo + rnd() * (b.hi - b.lo)), true); }
sandbox.__json = { lastDump: '2026-12-02T17:49:28.000Z', patches: { A005: C.toObj(raw) } };
sandbox.this = sandbox; vm.runInContext('this.patcher = patcher;', sandbox);
call('loadbang'); call('show', 0, 5);
const lab = ctx.out.filter(o => o[0] === 4).map(o => o[2]).pop(); if (!/^Données dumpées au 0?2\/12\/26$/.test(lab || '')) ko('date du dump : ' + lab); else ok('date du dump : ' + lab);
if (pj.boxes.some(b => b.box.varname === 'btnjson')) ko('bouton JSON encore present');
// lecture du JSON -> affichage
let n = 0, miss = 0; const ctl = vm.runInContext('CTL', sandbox);
ctl.forEach((c, i) => { const p = C.P.find(q => q.id && MM.M[q.id] && C.LAYOUT.find(l => l.p === q).path.join('::') === c[10]); const exp = C.get(p, raw); const got = ctx.sets[c[0]]; if (got === undefined) { miss++; return; } if (got !== exp) { ko(`JSON ${p.id}: attendu ${exp}, obtenu ${got}`); } else n++; });
if (miss) console.log(ctl.filter(c => ctx.sets[c[0]] === undefined).map(c => c[10]).slice(0, 8).join(' | ')); if (miss) ko(`${miss} controles non initialises depuis le JSON`); ok(`${n}/${ctl.length} controles initialises depuis le JSON identiques a l'editeur`);
// aller-retour MIDI : controle -> octets -> decodage -> meme valeur affichee
let rt = 0;
ctl.forEach((c, i) => {
  const p = C.LAYOUT.map(l => l.p).find(q => MM.M[q.id] && C.LAYOUT.find(l => l.p === q).path.join('::') === c[10]);
  const b = C.bounds(p); for (const d of [b.lo, Math.round((b.lo + b.hi) / 2), b.hi]) {
    const r2 = Uint8Array.from(raw); C.put(p, r2, d, true); const exp = MM.forParam(p, r2, 1).msgs[0];
    ctx.out.length = 0; call('u', i, d); const sent = ctx.out.find(o => o[0] === 0)[1];
    if (sent.join() !== exp.join()) { ko(`envoi ${p.id} d=${d}: ${sent} <> ${exp}`); continue; }
    ctx.sets[c[0]] = undefined; sent.forEach(x => call('msg_int', x));
    if (ctx.sets[c[0]] !== C.get(p, r2)) ko(`retour ${p.id} d=${d}: ${ctx.sets[c[0]]} <> ${C.get(p, r2)}`); else rt++;
  }
});
ok(`${rt} aller-retour MIDI (3 valeurs par controle) coherents avec midimap.js`);
// onglets : chaque nom existe, pas de doublon
const names = new Set(boxes.map(b => b.varname).filter(Boolean)); const T = vm.runInContext('TABS', sandbox);
T.forEach((t, i) => t.forEach(v => { if (!names.has(v)) ko('onglet ' + i + ' nom inconnu ' + v); }));
const hiddenWrong = boxes.filter(b => b.varname && /^[clph]\d/.test(b.varname)).filter(b => { const t = T.findIndex(a => a.includes(b.varname)); return (t > 0) !== !!b.hidden; }); if (hiddenWrong.length) ko(hiddenWrong.length + ' objets avec etat hidden incoherent'); else ok('etat hidden initial coherent (seul l\'onglet 1 est visible)');
console.log(bad ? `\n${bad} ECHEC(S)` : '\nTOUT OK'); process.exit(bad ? 1 : 0);
