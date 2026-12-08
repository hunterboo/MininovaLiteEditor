// Mininova LiteControler - device complet a onglets (genere par tools/gen_max_device.js : ne pas editer a la main)
// Entree 0 : octets bruts de [midiin] (decodage seul : le passage des donnees est assure par la ligne midiin -> midiout)
//           messages : u <index> <valeur> (controle utilise) | tab <n> | chan <1..16> | loadbang
// Sorties : 0 = octets MIDI vers [midiout] ; 1 = nom du patch (set) ; 2 = etat (set) ; 3 = thispatcher (script hide/show) ; 4 = date du dump (set)
inlets = 1;
outlets = 5;

var CTL = __CTL__;        // [nom, kind(0 potard,1 menu,2 case), lo, hi, add, special, flagAdd, cc, nrpnMsb, nrpnLsb, chemin JSON, enum#]
var ENUMS = __ENUMS__;
var TABS = __TABS__;      // [[noms des objets de l'onglet], ...]
var DEFAULT_PATHS = ["~/AppData/Roaming/Mininova Editor Lite/MininovaPatchs.json"];

var BUILD = "__BUILD__";
var ch = 0, curTab = 0, bank = 0, curKey = "", dict = null, jsonPath = "", inited = false, lastLoad = 0;
var byCC = {}, byNRPN = {};
var rs = 0, d1 = 0, cnt = 0, need = 2, inSysex = false, nMsb = -1, nLsb = -1;
var objs = {};

function buildIndex() {
    for (var i = 0; i < CTL.length; i++) {
        var c = CTL[i];
        if (c[7] >= 0) byCC[c[7]] = i;
        else { var k = c[8] + "/" + c[9]; (byNRPN[k] = byNRPN[k] || []).push(i); }
    }
}
function ui(i) {
    var n = CTL[i][0];
    if (!objs[n]) objs[n] = this.patcher.getnamed(n);
    return objs[n];
}
function setUI(i, v) { var o = ui(i); if (o) o.message("set", v); }   // "set" : pas de sortie, donc aucun renvoi MIDI
function status(t) { outlet(2, "set", t); }
function pad2(n) { n = String(n); return n.length < 2 ? "0" + n : n; }
function pad3(n) { n = String(n); while (n.length < 3) n = "0" + n; return n; }

// ---- decodage MIDI recu
function msg_int(b) {
    if (b >= 0xF8) return;
    if (b >= 0x80) {
        if (b === 0xF0) { inSysex = true; rs = 0; return; }
        if (b === 0xF7) { inSysex = false; return; }
        if (b >= 0xF0) { rs = 0; return; }
        rs = b; need = ((b & 0xF0) === 0xC0 || (b & 0xF0) === 0xD0) ? 1 : 2; cnt = 0; inSysex = false; return;
    }
    if (inSysex || !rs) return;
    if (cnt === 0) { d1 = b; if (need === 1) { handle(rs, d1, 0); } else cnt = 1; return; }
    cnt = 0; handle(rs, d1, b);
}
function handle(st, a, b) {
    if ((st & 15) !== ch) return;
    var t = st & 0xF0;
    if (t === 0xC0) { if (new Date().getTime() - lastLoad > 10000) { curKey = ""; load(); } show(bank, a); return; }
    if (t !== 0xB0) return;
    if (a === 32) { if (b >= 1 && b <= 3) bank = b - 1; return; }
    if (a === 99) { nMsb = b; return; }
    if (a === 98) { nLsb = b; return; }
    if (a === 6) { if (nMsb >= 0 && nLsb >= 0) fromNRPN(nMsb, nLsb, b); return; }
    if (a === 38 || a === 0 || a === 100 || a === 101) return;
    if (byCC[a] !== undefined) applyRaw(byCC[a], b);
}
function fromNRPN(m, l, v) {
    var L = byNRPN[m + "/" + l]; if (!L) return;
    for (var j = 0; j < L.length; j++) {
        var c = CTL[L[j]], span = (l === 122) ? 1 : ((l === 123 && m === 1) ? 3 : 127), r = v - (c[6] || 0);
        if (r >= 0 && r <= span) { applyRaw(L[j], r); return; }
    }
}
function applyRaw(i, raw) {      // valeur brute du synthe -> affichage
    var c = CTL[i]; setUI(i, c[5] ? raw : raw + c[4]);
}

// ---- controle utilise -> MIDI
function u(i, v) {
    var c = CTL[i]; if (!c) return;
    var d = Math.round(v), raw = c[5] ? d : d - c[4], val = (c[6] || 0) + raw;
    val = Math.max(0, Math.min(127, val));
    var st = 0xB0 | ch;
    if (c[7] >= 0) outlet(0, [st, c[7], val]);
    else outlet(0, [st, 99, c[8], st, 98, c[9], st, 6, val]);
    status(c[0] + " -> " + (c[7] >= 0 ? "CC " + c[7] : "NRPN " + c[8] + "/" + c[9]) + " = " + val);
}
// afficher un objet (les cadres de section sont des panneaux transparents : leur ordre d'empilement n'a pas d'importance)
function showName(n) { outlet(3, "script", "show", n); }
function tab(n) {
    n = Math.max(0, Math.min(TABS.length - 1, n | 0));
    if (n !== curTab) { var a = TABS[curTab]; for (var i = 0; i < a.length; i++) outlet(3, "script", "hide", a[i]); }
    var b = TABS[n]; for (var j = 0; j < b.length; j++) showName(b[j]);
    curTab = n;
}
// message "chan" (canal MIDI 1..16)
function chan(n) { ch = Math.max(0, Math.min(15, (n | 0) - 1)); }

// ---- patch + JSON
function getVal(k, c) {
    if (!dict) return null;
    var v = null;
    try { v = dict.get("patches::" + k + "::" + c[10]); } catch (e) { v = null; }
    return v;
}
function toDisplay(c, v) {
    if (v === null || v === undefined) return null;
    if (typeof v === "string") {
        var e = ENUMS[c[11]];
        if (e) { var j = e.indexOf(v); if (j >= 0) return j; }
        v = Number(String(v).replace(/^#/, ""));
    }
    return isNaN(v) ? null : Number(v);
}
function show(b, n) {
    curKey = (b >= 0 && b <= 2) ? "ABC".charAt(b) + pad3(n) : "";
    var nm = "";
    if (dict && curKey) { try { nm = dict.get("patches::" + curKey + "::Nom"); } catch (e) { nm = ""; } }
    outlet(1, "set", curKey ? (curKey + "  " + (nm || "(sans nom)")) : "?");
    if (!dict || !curKey) return;
    var c0 = 0;
    for (var i = 0; i < CTL.length; i++) {
        var d = toDisplay(CTL[i], getVal(curKey, CTL[i]));
        if (d !== null) { setUI(i, d); c0++; }
    }
    status(curKey + " : " + c0 + " valeurs lues");
}
function dumpLabel() {
    var t = null;
    try { t = dict.get("lastDump"); } catch (e) { t = null; }
    if (typeof t !== "string" || t.length < 10) return "Donn\u00e9es dump\u00e9es : date inconnue";
    var d = null;
    try { d = new Date(t); } catch (e) { d = null; }
    var dd, mm, yy;
    if (d && !isNaN(d.getTime())) { dd = pad2(d.getDate()); mm = pad2(d.getMonth() + 1); yy = pad2(d.getFullYear() % 100); }
    else { dd = t.substr(8, 2); mm = t.substr(5, 2); yy = t.substr(2, 2); }
    return "Donn\u00e9es dump\u00e9es au " + dd + "/" + mm + "/" + yy;
}
function load() {
    var ok = false;
    for (var i = 0; i < DEFAULT_PATHS.length && !ok; i++) {
        try {
            var d = new Dict();
            d.import_json(DEFAULT_PATHS[i]);
            var ks = d.getkeys("patches");
            if (ks !== null && ks !== undefined) { dict = d; jsonPath = DEFAULT_PATHS[i]; ok = true; }
        } catch (e) { }
    }
    lastLoad = new Date().getTime();
    if (ok) {
        var n = dict.getkeys("patches"); status(BUILD + " | JSON charge : " + (typeof n === "string" ? 1 : n.length) + " patchs");
        outlet(4, "set", dumpLabel());
        if (curKey) show("ABC".indexOf(curKey.charAt(0)), parseInt(curKey.substring(1), 10));
    } else { status("JSON introuvable : " + DEFAULT_PATHS[0] + " (lancez l'editeur Mininova et recuperez les patchs)"); outlet(4, "set", "Donn\u00e9es dump\u00e9es : aucune"); }
}
function init() {
    if (inited) return; inited = true;
    buildIndex();
    for (var t = 0; t < TABS.length; t++) if (t !== 0) for (var i = 0; i < TABS[t].length; i++) outlet(3, "script", "hide", TABS[t][i]);
    for (var j = 0; j < TABS[0].length; j++) showName(TABS[0][j]);
    load();
}
function loadbang() { var t = new Task(init, this); t.schedule(500); }
