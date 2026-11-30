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
- Interface bilingue FR/EN (sélecteur en haut de la barre latérale, langue initiale = celle de Windows)

## Structure
- `main.js` : process principal Electron (fenêtre, IPC, accès disque/MIDI, titres de boîtes de dialogue bilingues)
- `preload.js` : pont IPC renderer/main
- `renderer/i18n.js` : module de traduction FR/EN (texte d'affichage uniquement)
- `renderer/app.js` : logique UI
- `renderer/codec.js` : encodage/décodage SysEx (round-trip 384/384 validé)
- `renderer/params.js` : table des paramètres (offset, bits, bornes) du format Mininova
- `renderer/index.html`, `renderer/style.css` : interface

## Internationalisation
Le fichier `MininovaPatchs.json` garde ses clés structurelles en français (`Oscillateurs`, `Général`,
`Octets non décodés`, etc.) quelle que soit la langue de l'interface, pour que les fichiers déjà
enregistrés restent compatibles. Seul l'affichage (onglets, titres de section, boutons, messages) est
traduit, via `renderer/i18n.js` ; voir son en-tête pour le détail.

Version packagée pour Windows : build Electron 33 (packaging manuel via un script de build, non inclus ici — code source uniquement).
