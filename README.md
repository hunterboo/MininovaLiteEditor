# Mininova Editor Lite

Application Windows (Electron) de remplacement pour le Novation Mininova Editor d'origine.

## Fonctionnalités (v0.18)
- Réception des dumps du synthé (SysEx), import/export .syx
- Stockage JSON partagé lisible et éditable : `%APPDATA%\MininovaProto\MininovaPatchs.json`
- 504 paramètres décodés par patch (format sysex 526 octets), tous affichés et éditables
- Update Patch / Update All Patches (le JSON fait référence)
- Duplication de patch, retour arrière (revert)
- Suivi du patch sélectionné sur le synthé
- Envoi au tampon synthé (sans écraser)

## Structure
- `main.js` : process principal Electron (fenêtre, IPC, accès disque/MIDI)
- `preload.js` : pont IPC renderer/main
- `renderer/app.js` : logique UI
- `renderer/codec.js` : encodage/décodage SysEx (round-trip 384/384 validé)
- `renderer/params.js` : table des paramètres (offset, bits, bornes) du format Mininova
- `renderer/index.html`, `renderer/style.css` : interface

Version packagée pour Windows : build Electron 33 (packaging manuel via un script de build, non inclus ici — code source uniquement).
