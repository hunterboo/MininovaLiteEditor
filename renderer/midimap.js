'use strict';
/* Table MIDI du Mininova : id de parametre (editeur) -> CC ou NRPN.
   Source : midi.guide/d/novation/mininova (communautaire, NON verifiee sur le materiel).
   q = true : entree douteuse (incoherence dans la source, deduite par continuite de la numerotation) ;
   le journal « Edition directe » l'affiche avec « ? » pour guider la validation.
   Les parametres absents de la table sont synchronises par renvoi du patch complet dans le tampon. */
(function (root) {
  const M = {};                                   // id -> {cc} | {nrpn:[msb,lsb], add?:n}
  const cc = (id, n, q) => { M[id] = { cc: n, q: !!q }; };
  const np = (id, msb, lsb, add, q) => { M[id] = { nrpn: [msb, lsb], add: add || 0, q: !!q }; };
  const N = (n, f) => { for (let i = 1; i <= n; i++) f(i); };

  // ---- Voice / oscillateurs
  cc('voice-polymode', 3); cc('voice-portamento-time', 5); cc('voice-portamento-mode', 12); cc('voice-unison', 14); cc('voice-unison-detune', 15);
  cc('osc-drift', 16); cc('osc-phase', 17, true); cc('osc-fixed-note', 18); cc('osc-vibrato-speed', 76); cc('osc-vibrato-depth', 77);
  const OSC = [  // wave, wtint, pwwti, vsync, hardness, density, densdet, semitones, cents, pitch
    [19, 20, 21, 22, 23, 24, 25, 26, 27, 28],
    [29, 30, 31, 33, 34, 35, 36, 37, 39, 40],
    [41, 42, 43, 44, 45, 46, 47, 48, 49, 50]];
  const OK = ['wave', 'wtint', 'pwwti', 'vsync', 'hardness', 'density', 'densitydetune', 'semitones', 'cents', 'pitch'];
  N(3, o => OK.forEach((k, i) => cc(`osc-${o}-${k}`, OSC[o - 1][i], o === 3 && k === 'semitones')));
  // ---- Mixer
  N(3, o => cc(`osc-${o}-level`, 50 + o)); cc('ring-mod-level-1-3', 54); cc('ring-mod-level-2-3', 55);
  cc('noise-level', 56); cc('noise-type', 57); cc('pre-fx-level', 58); cc('post-fx-level', 59);
  // ---- Filtres
  cc('filter-routing', 60); cc('filter-balance', 61);
  np('filter-freqlink', 0, 122, 42); np('filter-reslink', 0, 122, 44);
  const F1 = { drive: 63, 'drive-type': 65, type: 68, track: 69, resonance: 71, frequency: 74, qnormalize: 78, 'env2-to-freq': 79 };
  const F2 = { drive: 80, 'drive-type': 81, type: 82, frequency: 83, track: 84, resonance: 85, qnormalize: 86, 'env2-to-freq': 87 };
  for (const k in F1) cc('filter-1-' + k, F1[k], k === 'drive' || k === 'qnormalize' || k === 'env2-to-freq');
  for (const k in F2) cc('filter-2-' + k, F2[k]);
  // ---- Enveloppes : 1 = CC ; 2..6 = NRPN 0/n
  const E1 = { velocity: 108, attack: 73, decay: 75, sustain: 70, release: 72, 'sustain-rate': 109, 'sustain-time': 110, 'ad-repeats': 111, 'attack-track': 112, 'decay-track': 113, 'level-track': 114, 'attack-slope': 115, 'decay-slope': 116, 'anim-trigger': 117 };
  for (const k in E1) cc('env-1-' + k, E1[k]);
  const EK = ['attack', 'decay', 'sustain', 'release', 'sustain-rate', 'sustain-time', 'ad-repeats', 'attack-track', 'decay-track', 'level-track', 'attack-slope', 'decay-slope', 'anim-trigger'];
  EK.forEach((k, i) => np('env-2-' + k, 0, 1 + i)); np('env-2-velocity', 0, 0);
  [[3, 14], [4, 28], [5, 42], [6, 56]].forEach(([e, b]) => { np(`env-${e}-delay`, 0, b); EK.forEach((k, i) => np(`env-${e}-${k}`, 0, b + 1 + i)); });
  N(6, e => np(`env-${e}-trigger`, 0, 122, 2 * (e - 1), e === 1 ? false : false));
  // ---- LFO
  [[1, 70, 12], [2, 79, 22], [3, 88, 32]].forEach(([l, b, f]) => {
    np(`lfo-${l}-waveform`, 0, b); np(`lfo-${l}-phase-offset`, 0, b + 1); np(`lfo-${l}-slew-rate`, 0, b + 2, 0, l === 3);
    np(`lfo-${l}-delay`, 0, b + 4); np(`lfo-${l}-delay-sync`, 0, b + 5); np(`lfo-${l}-rate`, 0, b + 6); np(`lfo-${l}-rate-sync`, 0, b + 7);
    ['one-shot', 'key-sync', 'common-sync', 'delay-trigger'].forEach((k, i) => np(`lfo-${l}-${k}`, 0, 122, f + 2 * i));
    np(`lfo-${l}-fade-mode`, 1, 123, 4 * (l - 1));
  });
  // ---- FX
  cc('fx-pan-position', 10); cc('fx-pan-rate', 88); cc('fx-pan-sync', 89); cc('fx-pan-mod-depth', 90);
  N(5, i => { cc(`fx-${i}-level`, 90 + i); np(`fx-${i}-select`, 0, 98 + i); });
  np('fx-routing', 0, 97); np('fx-feedback', 0, 98, 0, true);
  ['bass-frequency', 'bass-level', 'mid-frequency', 'mid-level', 'treble-frequency', 'treble-level'].forEach((k, i) => np('eq-' + k, 0, 104 + i));
  N(2, c => ['ratio', 'treshold', 'attack', 'release', 'hold', 'gain'].forEach((k, i) => np(`compres-${c}-${k}`, 0, 110 + 6 * (c - 1) + i)));
  N(2, d => { ['type', 'compensation', 'level'].forEach((k, i) => np(`distort-${d}-${k}`, 1, 3 * (d - 1) + i, 0, k === 'level')); });
  ['time', 'sync', 'feedback', 'width', 'lr-ratio', 'slew-rate'].forEach((k, i) => { np('delay-1-' + k, 1, 6 + i, 0, k === 'width'); np('delay-2-' + k, 1, 12 + i); });
  N(2, r => ['type', 'decay', 'damping'].forEach((k, i) => np(`reverb-${r}-${k}`, 1, 18 + 3 * (r - 1) + i, 0, r === 1 && k === 'decay')));
  N(4, c => ['type', 'rate', 'rate-sync', 'feedback', 'mod-depth', 'delay'].forEach((k, i) => np(`${k === 'mod-depth' ? 'chrous' : 'chorus'}-${c}-${k}`, 1, 24 + 6 * (c - 1) + i)));
  // ---- Arp / Gator
  np('arp-on', 0, 122, 46); np('arp-key-latch', 0, 122, 50);
  np('arp-octaves', 1, 62, 0, true); np('arp-rate-sync', 1, 63); np('arp-gate', 1, 64); np('arp-mode', 1, 65); np('arp-pattern', 1, 66); np('arp-swing', 1, 68); np('arp-length', 60, 40);
  N(8, i => np('arp-step-' + i, 60, 31 + i));
  np('gator-on', 0, 122, 52); np('gator-key-sync', 0, 122, 54); np('gator-key-latch', 0, 122, 56);
  np('gator-rate-sync', 1, 49); np('gator-mode', 1, 50); np('gator-edge-slew', 1, 52); np('gator-hold', 1, 53); np('gator-lr-delay', 1, 54);
  N(32, i => np('gator-level-' + i, 5, i - 1));
  // ---- Vocoder / chorder / vocal tune
  ['level', 'carier-level', 'modulator-level', 'resonance', 'decay', 'gate-threshold', 'gate-release'].forEach((k, i) => np('vocoder-' + k, 1, 71 + i, 0, k === 'gate-threshold'));
  N(32, i => np('vocoder-spectrum-level-' + i, 6, i - 1));
  np('chorder-transpose', 1, 78, 0, true); np('chorder-on', 1, 79); np('chorder-count', 7, 16);
  for (let i = 2; i <= 10; i++) np('chorder-key-' + i, 7, 15 + i);
  np('vocal-tune-shift', 1, 80); np('vocal-tune-bend', 1, 81);

  // valeur MIDI = champ brut du patch ; pour les drapeaux a 2 etats portes par NRPN 0/122 : base + bit
  function value(p, d) {
    const e = p.enc, m = M[p.id]; if (e.kind === 'arpswing') return d[324] & 0x7F; if (e.kind === 'arplen') return ((d[325] >> 1) & 7) + 1;
    const raw = (d[e.b] >> e.sh) & e.m; return m.nrpn && m.nrpn[0] === 0 && m.nrpn[1] === 122 || m.nrpn && m.nrpn[1] === 123 ? m.add + raw : raw;
  }
  // -> { msgs:[[...]], text, q } ou null si le parametre n'est pas dans la table
  function forParam(p, d, ch) {
    const m = M[p.id]; if (!m) return null; const v = Math.max(0, Math.min(127, value(p, d))), st = 0xB0 | ((ch || 1) - 1) & 0x0F;
    if (m.cc !== undefined) return { msgs: [[st, m.cc, v]], text: `CC ${m.cc} = ${v}`, q: m.q };
    const [h, l] = m.nrpn;
    return { msgs: [[st, 99, h, st, 98, l, st, 6, v]], text: `NRPN ${h}/${l} = ${v}`, q: m.q };
  }
  // ---- sens inverse : message recu du synthe -> {id, raw}
  const REV_CC = {}, REV_NRPN = {};
  for (const id in M) {
    const m = M[id];
    if (m.cc !== undefined) { if (REV_CC[m.cc]) console.error('CC en double', m.cc, id, REV_CC[m.cc]); REV_CC[m.cc] = id; }
    else { const k = m.nrpn.join('/'), span = m.nrpn[1] === 122 ? 1 : m.nrpn[1] === 123 && m.nrpn[0] === 1 ? 3 : 127; (REV_NRPN[k] = REV_NRPN[k] || []).push({ id, add: m.add, span }); }
  }
  function fromCC(n, v) { const id = REV_CC[n]; return id ? { id, raw: v } : null; }
  function fromNRPN(msb, lsb, v) {
    for (const e of REV_NRPN[msb + '/' + lsb] || []) { const r = v - e.add; if (r >= 0 && r <= e.span) return { id: e.id, raw: r }; }
    return null;
  }
  root.MIDIMAP = { M, forParam, fromCC, fromNRPN, count: Object.keys(M).length };
})(window);
