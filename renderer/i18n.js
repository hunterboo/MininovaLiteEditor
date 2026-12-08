'use strict';
/* Mininova Editor Lite - internationalisation (FR/EN)
   Ne touche jamais aux cles internes (groupOf/labelOf de codec.js, chemins du JSON patch) :
   celles-ci restent en francais pour la compatibilite avec les fichiers deja enregistres.
   Ce module ne fournit que du texte d'affichage. */
(function (root) {
  const LANG_KEY = 'mn.lang';

  function detect() {
    try { const s = localStorage.getItem(LANG_KEY); if (s === 'fr' || s === 'en') return s; } catch (e) {}
    const nav = (navigator.language || navigator.userLanguage || 'fr').toLowerCase();
    return nav.startsWith('fr') ? 'fr' : 'en';
  }
  let lang = detect();
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
  const listeners = [];
  function onChange(fn) { listeners.push(fn); }
  function setLang(l) {
    if (l !== 'fr' && l !== 'en') return;
    lang = l;
    try { localStorage.setItem(LANG_KEY, l); } catch (e) {}
    document.documentElement.lang = l;
    for (const fn of listeners) fn(l);
  }
  function getLang() { return lang; }
  function other() { return lang === 'fr' ? 'en' : 'fr'; }

  // ---- libelles d'affichage pour les regroupements internes (codec.js groupOf / titres fixes)
  // cle = chaine canonique francaise renvoyee par Codec.groupOf / Codec.labelOf / titres ecrits en dur ; valeur = affichage anglais
  const GROUPS_EN = {
    'Oscillateurs': 'Oscillators', 'Général': 'General', 'Voice': 'Voice',
    'Mixer': 'Mixer', 'Niveaux oscillateurs': 'Oscillator levels',
    'Oscillateur 1': 'Oscillator 1', 'Oscillateur 2': 'Oscillator 2', 'Oscillateur 3': 'Oscillator 3',
    'Filtres': 'Filters', 'Routage': 'Routing', 'Filtre 1': 'Filter 1', 'Filtre 2': 'Filter 2',
    'Enveloppes': 'Envelopes', 'Env 1 · Amp': 'Env 1 · Amp', 'Env 2 · Filtre': 'Env 2 · Filter',
    'Env 3': 'Env 3', 'Env 4': 'Env 4', 'Env 5': 'Env 5', 'Env 6': 'Env 6',
    'LFO': 'LFO', 'LFO 1': 'LFO 1', 'LFO 2': 'LFO 2', 'LFO 3': 'LFO 3',
    'Matrice': 'Matrix', 'Matrice de modulation': 'Modulation matrix',
    'Tweaks': 'Tweaks', 'Assignation des potards Tweak': 'Tweak knob assignment',
    'Effets': 'Effects', 'FX global': 'Global FX', 'EQ': 'EQ',
    'Compresseur 1': 'Compressor 1', 'Compresseur 2': 'Compressor 2',
    'Distorsion 1': 'Distortion 1', 'Distorsion 2': 'Distortion 2',
    'Arp / Gator': 'Arp / Gator', 'Arpégiateur': 'Arpeggiator', 'Gator': 'Gator',
    'Vocoder': 'Vocoder', 'Spectre du vocoder': 'Vocoder spectrum', 'Chorder': 'Chorder', 'Vocal Tune': 'Vocal Tune',
    'Autres': 'Other', 'Autres paramètres': 'Other parameters',
    // onglets (VIEWS[].name)
    'Filtres / Env / LFO': 'Filters / Env / LFO',
    'Matrice / Effets / Tweaks': 'Matrix / Effects / Tweaks',
    'Arp / Gator / Vocoder': 'Arp / Gator / Vocoder',
    // en-tetes de la matrice de modulation
    '#': '#', 'Source 1': 'Source 1', 'Source 2': 'Source 2', 'Anim': 'Anim', 'Profondeur': 'Depth', 'Destination': 'Destination'
  };
  // Traduit un libelle utilise UNIQUEMENT pour l'affichage (jamais les cles internes groupOf/path JSON).
  function tr(frText) { return lang === 'fr' ? frText : (GROUPS_EN[frText] !== undefined ? GROUPS_EN[frText] : frText); }

  // ---- chaines statiques (HTML, data-i18n) ------------------------------------------------
  const STATIC = {
    fr: {
      midiInit: 'MIDI : initialisation…',
      midiIn: 'Entrée', midiOut: 'Sortie',
      followPatch: 'Suivre le patch choisi sur le synthé',
      livePatch: 'Édition directe (patch en cours du synthé)',
      livePatchTitle: "Chaque modification est envoyée au synthé en CC/NRPN : vous l'entendez tout de suite. Rien n'est écrit dans les mémoires du synthé tant que vous ne sauvegardez pas.",
      midiChan: 'Canal',
      syncIn: 'Suivre les potards du synthé (CC/NRPN reçus)',
      syncInTitle: "Un CC/NRPN reçu du synthé met à jour le contrôle correspondant comme une modification manuelle (sans renvoi MIDI).",
      hPatches: 'Patchs',
      btnReceiveIdle: 'Recevoir un dump (attente)',
      recvHintDefault: 'Lancez « Dump All » depuis le Mininova (menu Dump / Sysex), puis cliquez ici avant. Les patchs arrivent seuls.',
      btnImport: 'Importer .syx', btnExport: 'Exporter .syx',
      btnUpdate: 'Update Patch', btnUpdateAll: 'Update All Patches',
      btnUpdateTitle: "ÉCRIT le patch sélectionné dans sa mémoire du synthé (même emplacement). Le patch précédent du synthé est remplacé.",
      btnUpdateAllTitle: "ÉCRIT les patchs de l'application dans les mémoires du synthé (tous ceux présents dans le JSON).",
      btnDup: 'Dupliquer le patch vers…',
      btnDupTitle: "Copie le patch sélectionné du JSON vers un autre emplacement du JSON (le synthé n'est pas touché ; utilisez ensuite Update Patch).",
      btnCurrent: 'Lire le patch courant (expérimental)',
      btnCurrentTitle: 'Expérimental : demande au synthé le patch actuellement joué',
      searchPlaceholder: 'Rechercher un patch…',
      btnRevert: '↶ Rétablir',
      btnRevertTitle: "Annule toutes les modifications de ce patch faites depuis le lancement de l'application",
      footDefault: 'Lecture seule pour l\'instant · valeurs « ? » = mapping encore à valider',
      modalOk: 'OK', modalCancel: 'Annuler',
      langToggleTitle: 'Switch language / Changer de langue'
    },
    en: {
      midiInit: 'MIDI: initializing…',
      midiIn: 'Input', midiOut: 'Output',
      followPatch: 'Follow the patch selected on the synth',
      livePatch: 'Live edit (synth edit buffer)',
      livePatchTitle: "Every change is sent to the synth as CC/NRPN so you hear it immediately. Nothing is written to the synth's memory slots until you save.",
      midiChan: 'Channel',
      syncIn: 'Follow synth knobs (incoming CC/NRPN)',
      syncInTitle: 'An incoming CC/NRPN from the synth updates the matching control like a manual edit (no MIDI sent back).',
      hPatches: 'Patches',
      btnReceiveIdle: 'Receive a dump (waiting)',
      recvHintDefault: 'Start "Dump All" from the Mininova (Dump / Sysex menu), then click here first. Patches will arrive on their own.',
      btnImport: 'Import .syx', btnExport: 'Export .syx',
      btnUpdate: 'Update Patch', btnUpdateAll: 'Update All Patches',
      btnUpdateTitle: "WRITES the selected patch to its memory slot on the synth (same location). The synth's previous patch there is overwritten.",
      btnUpdateAllTitle: "WRITES the app's patches into the synth's memory slots (every one present in the JSON).",
      btnDup: 'Duplicate patch to…',
      btnDupTitle: "Copies the selected patch within the JSON to another slot (the synth is not touched; use Update Patch afterwards).",
      btnCurrent: 'Read current patch (experimental)',
      btnCurrentTitle: 'Experimental: asks the synth for the patch currently playing',
      searchPlaceholder: 'Search a patch…',
      btnRevert: '↶ Revert',
      btnRevertTitle: 'Cancels all changes made to this patch since the app was launched',
      footDefault: 'Read-only for now · "?" values = mapping still to validate',
      modalOk: 'OK', modalCancel: 'Cancel',
      langToggleTitle: 'Switch language / Changer de langue'
    }
  };
  function S() { return STATIC[lang]; }

  function applyStatic() {
    for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = S()[el.dataset.i18n];
    for (const el of document.querySelectorAll('[data-i18n-ph]')) el.placeholder = S()[el.dataset.i18nPh];
    for (const el of document.querySelectorAll('[data-i18n-title]')) el.title = S()[el.dataset.i18nTitle];
  }

  // ---- messages dynamiques (fonctions parametrees) ----------------------------------------
  const MSG = {
    fr: {
      storeBrowserOnly: () => 'Mode navigateur : pas de sauvegarde disque.',
      storeSaved: (n, p) => `Enregistré : ${n} patchs → ${p}`,
      storeSaveFailed: err => 'Échec de l\'enregistrement : ' + err,
      storeLoaded: (n, p) => `${n} patchs chargés depuis ${p}`,
      storeWarnings: (n, sample) => ` — ${n} avertissement(s) : ${sample}`,
      storeUnreadable: m => 'JSON illisible : ' + m,
      storeNoFileYet: p => `Aucun fichier encore : ${p}`,
      warnMissing: path => 'manquant : ' + path,
      warnUnreadable: (path, x) => 'valeur illisible : ' + path + ' = ' + JSON.stringify(x),
      dumpDate: (s, old) => 'Date du dump : ' + s + (old ? ' (plus de 24 h)' : ''),
      dumpDateUnknown: () => 'Date du dump : inconnue',
      noPatchSelected: () => 'Aucun patch sélectionné. Recevez un dump du Mininova ou importez un fichier .syx.',
      noName: () => '(sans nom)',
      currentPatch: () => 'Patch courant',
      paramsRead: (n, bad) => `${n} paramètres lus · ${bad} à valider`,
      footer: (ver, n, bad) => `v${ver} · Édition : cliquer-glisser / molette sur un potard, listes déroulantes · envoi vers le synthé : tampon d'édition uniquement · ${n} paramètres décodés, ${bad} à valider · Tempo et Spectrum Resample : non stockés dans le patch · quelques octets inconnus conservés tels quels`,
      ctlTitle: (id, byte, val, ok) => `${id} · octet ${byte} = ${val}${ok ? '' : ' — mapping à valider'}`,
      receptionDone: n => `Réception terminée : ${n} patch(s).`,
      synthBankSelect: (cc, v, bank) => `Synthé : Bank Select CC${cc} = ${v} → banque ${bank}`,
      synthProgramChange: (n, key) => `Synthé : Program Change ${n} → ${key}`,
      liveSent: (lab, txt, q) => `Direct : ${lab} → ${txt}${q ? ' (?)' : ''}`,
      liveBuffer: name => `Direct : patch « ${name} » envoyé dans le tampon du synthé (non sauvegardé).`,
      synthKnob: (lab, txt) => `Synthé : ${lab} ← ${txt}`,
      livePC: key => `Direct : Bank Select + Program Change → ${key}`,
      liveNeedOut: () => 'Édition directe : choisissez une sortie MIDI.',
      receiving: n => `Réception… ${n}`,
      receivedN: n => `${n} patch(s) reçu(s)…`,
      none: () => '(aucun)',
      midiActive: (i, o) => `MIDI SysEx actif · entrée : ${i} · sortie : ${o}`,
      midiUnavailable: () => 'Web MIDI indisponible.',
      midiDenied: m => 'Accès MIDI refusé : ' + m,
      chooseOutFirst: () => 'Choisissez d\'abord une sortie MIDI.',
      requestSent: () => 'Demande envoyée. Si rien n\'arrive en 2,5 s, une séquence de secours est tentée.',
      requestFallback: () => 'Pas de réponse : séquence de secours envoyée (3 s). Si rien n\'arrive, utilisez le dump depuis le synthé.',
      selectPatchFirst: () => 'Sélectionnez d\'abord un patch.',
      sentToBuffer: name => `Envoyé : ${name} → tampon du synthé (non sauvegardé). Écoutez-le, puis sélectionnez un autre patch sur le synthé pour l'effacer.`,
      selectBankPatchFirst: () => 'Sélectionnez d\'abord un patch d\'une banque.',
      duplicateAsk: (src, name, next) => `Dupliquer ${src} · ${name}\nvers quel emplacement du JSON ? (ex : ${next})`,
      invalidSlot: () => 'Emplacement invalide : saisissez une banque A, B ou C et un numéro de 0 à 127 (ex : A004).',
      sameSrcDst: () => 'Source et destination identiques.',
      duplicateConfirm: (dst, dname, src, sname) => `${dst} · ${dname} sera remplacé par une copie de ${src} · ${sname}.\n(Le bouton « Rétablir » permettra de revenir en arrière tant que l'application reste ouverte.)\nContinuer ?`,
      duplicateDone: (src, dst) => `${src} dupliqué vers ${dst} (JSON uniquement). Utilisez Update Patch pour l'écrire dans le synthé.`,
      noDumpRecorded: () => 'aucun dump du synthé n\'est enregistré',
      dumpOver24h: () => 'votre dernier dump date de plus de 24 heures',
      selectBankNotCurrent: () => 'Sélectionnez un patch d\'une banque (pas le patch courant).',
      confirmSendOne: (why, key, name) => `Attention : ${why}.\nÊtes-vous sûr de vouloir envoyer ce patch au synthé ?\n\n${key} · ${name}`,
      writtenToSynth: (key, name) => `Écrit dans le synthé : ${key} · ${name}. Changez de patch sur le synthé puis revenez dessus pour vérifier.`,
      warningPrefix: why => `Attention : ${why}.\n`,
      confirmSendAll: (why, n, secs) => `${why}Cette opération ÉCRIT ${n} patchs dans les mémoires du synthé (durée ≈ ${secs} s) et remplace tout son contenu.\nÊtes-vous sûr de vouloir continuer ?`,
      sendingProgress: (i, n) => `Envoi… ${i}/${n} (cliquer = arrêter)`,
      writingToSynth: (key, name) => `Écriture dans le synthé : ${key} · ${name}`,
      sendCancelled: i => `Envoi interrompu après ${i} patch(s).`,
      sendAllDone: n => `Terminé : ${n} patch(s) envoyé(s). Pour vérifier, refaites un « Dump All » et comparez.`,
      importedN: (name, n) => `${name} : ${n} patch(s) importé(s).`,
      exportedTo: p => 'Exporté : ' + p,
      waitingForDump: () => 'En attente du dump…',
      waitingHint: () => 'En attente : lancez le dump depuis le Mininova.',
      browserFile: () => 'fichier',
      localeTag: 'fr-FR'
    },
    en: {
      storeBrowserOnly: () => 'Browser mode: no disk save.',
      storeSaved: (n, p) => `Saved: ${n} patch(es) → ${p}`,
      storeSaveFailed: err => 'Save failed: ' + err,
      storeLoaded: (n, p) => `${n} patch(es) loaded from ${p}`,
      storeWarnings: (n, sample) => ` — ${n} warning(s): ${sample}`,
      storeUnreadable: m => 'Unreadable JSON: ' + m,
      storeNoFileYet: p => `No file yet: ${p}`,
      warnMissing: path => 'missing: ' + path,
      warnUnreadable: (path, x) => 'unreadable value: ' + path + ' = ' + JSON.stringify(x),
      dumpDate: (s, old) => 'Dump date: ' + s + (old ? ' (over 24h)' : ''),
      dumpDateUnknown: () => 'Dump date: unknown',
      noPatchSelected: () => 'No patch selected. Receive a dump from the Mininova or import a .syx file.',
      noName: () => '(unnamed)',
      currentPatch: () => 'Current patch',
      paramsRead: (n, bad) => `${n} parameters read · ${bad} to validate`,
      footer: (ver, n, bad) => `v${ver} · Editing: click-drag / wheel on a knob, dropdown lists · send to synth: edit buffer only · ${n} parameters decoded, ${bad} to validate · Tempo and Spectrum Resample: not stored in the patch · a few unknown bytes kept as-is`,
      ctlTitle: (id, byte, val, ok) => `${id} · byte ${byte} = ${val}${ok ? '' : ' — mapping to validate'}`,
      receptionDone: n => `Reception finished: ${n} patch(es).`,
      synthBankSelect: (cc, v, bank) => `Synth: Bank Select CC${cc} = ${v} → bank ${bank}`,
      synthProgramChange: (n, key) => `Synth: Program Change ${n} → ${key}`,
      liveSent: (lab, txt, q) => `Live: ${lab} → ${txt}${q ? ' (?)' : ''}`,
      liveBuffer: name => `Live: patch "${name}" sent to the synth edit buffer (not saved).`,
      synthKnob: (lab, txt) => `Synth: ${lab} ← ${txt}`,
      livePC: key => `Live: Bank Select + Program Change → ${key}`,
      liveNeedOut: () => 'Live edit: select a MIDI output.',
      receiving: n => `Receiving… ${n}`,
      receivedN: n => `${n} patch(es) received…`,
      none: () => '(none)',
      midiActive: (i, o) => `MIDI SysEx active · input: ${i} · output: ${o}`,
      midiUnavailable: () => 'Web MIDI unavailable.',
      midiDenied: m => 'MIDI access denied: ' + m,
      chooseOutFirst: () => 'Choose a MIDI output first.',
      requestSent: () => 'Request sent. If nothing arrives within 2.5 s, a fallback sequence is tried.',
      requestFallback: () => 'No answer: fallback sequence sent (3 s). If nothing arrives, use the dump from the synth.',
      selectPatchFirst: () => 'Select a patch first.',
      sentToBuffer: name => `Sent: ${name} → synth buffer (not saved). Listen to it, then select another patch on the synth to clear it.`,
      selectBankPatchFirst: () => 'Select a bank patch first.',
      duplicateAsk: (src, name, next) => `Duplicate ${src} · ${name}\nto which JSON slot? (e.g. ${next})`,
      invalidSlot: () => 'Invalid slot: enter bank A, B or C and a number from 0 to 127 (e.g. A004).',
      sameSrcDst: () => 'Source and destination are the same.',
      duplicateConfirm: (dst, dname, src, sname) => `${dst} · ${dname} will be replaced by a copy of ${src} · ${sname}.\n(The "Revert" button will let you undo this while the app stays open.)\nContinue?`,
      duplicateDone: (src, dst) => `${src} duplicated to ${dst} (JSON only). Use Update Patch to write it to the synth.`,
      noDumpRecorded: () => 'no dump from the synth is recorded',
      dumpOver24h: () => 'your last dump is over 24 hours old',
      selectBankNotCurrent: () => 'Select a bank patch (not the current patch).',
      confirmSendOne: (why, key, name) => `Warning: ${why}.\nAre you sure you want to send this patch to the synth?\n\n${key} · ${name}`,
      writtenToSynth: (key, name) => `Written to the synth: ${key} · ${name}. Change patch on the synth then come back to it to check.`,
      warningPrefix: why => `Warning: ${why}.\n`,
      confirmSendAll: (why, n, secs) => `${why}This operation WRITES ${n} patches into the synth's memory slots (duration ≈ ${secs}s) and replaces its whole content.\nAre you sure you want to continue?`,
      sendingProgress: (i, n) => `Sending… ${i}/${n} (click to stop)`,
      writingToSynth: (key, name) => `Writing to the synth: ${key} · ${name}`,
      sendCancelled: i => `Sending interrupted after ${i} patch(es).`,
      sendAllDone: n => `Done: ${n} patch(es) sent. To check, run another "Dump All" and compare.`,
      importedN: (name, n) => `${name}: ${n} patch(es) imported.`,
      exportedTo: p => 'Exported: ' + p,
      waitingForDump: () => 'Waiting for dump…',
      waitingHint: () => 'Waiting: start the dump from the Mininova.',
      browserFile: () => 'file',
      localeTag: 'en-US'
    }
  };
  function M() { return MSG[lang]; }

  // ---- aide integree dans le fichier JSON exporte (documentation, pas une cle structurelle) --
  const JSON_AIDE_TXT = {
    fr: "Fichier lisible et modifiable. Les valeurs sont celles affichées dans l'éditeur ; les listes se règlent par leur nom exact (ou par leur numéro). « Octets non décodés » regroupe des bits que l'application ne sait pas interpréter : ne pas les modifier. L'application relit ce fichier au démarrage.",
    en: "Readable, editable file. Values are the ones shown in the editor; list fields are set by their exact name (or by their number). \"Octets non décodés\" groups bits the app cannot interpret: do not change them. Note: the field names inside this file (Nom, Octets non décodés, etc.) stay in French so existing files keep working. The app reloads this file on startup."
  };
  function jsonAide() { return JSON_AIDE_TXT[lang]; }

  root.I18N = { getLang, setLang, other, onChange, applyStatic, S, M, tr, jsonAide };
})(typeof window !== 'undefined' ? window : globalThis);
