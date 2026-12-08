# English Version
# Mininova Editor Lite

A Windows (Electron-based) replacement application for the original Novation Mininova Editor.
Available in both French and English.
Download Release and Launch MininovaEditorLite.exe => https://github.com/hunterboo/MininovaLiteEditor/releases/tag/0.20

# Usage

This application is designed for working with Mininova presets.
It requires an initial export of all presets (syx format) to ensure their parameters are saved.
It is not intended for use within a DAW.

## Features (v0.23)
- Receives synth dumps (SysEx); supports .syx file import/export.
- Uses a shared, human-readable/editable JSON file for storage: `%APPDATA%\Mininova Editor Lite\MininovaPatchs.json`
- Decodes 504 parameters per patch (from 526-byte SysEx format); all are displayed and editable.
- "Update Patch" / "Update All Patches" functions (based on the JSON data).
- Patch duplication and "revert" (undo) functionality.
- Tracks the currently selected patch on the synthesizer.
- **Live edit**: every change is sent to the synth's edit buffer (CC/NRPN, or the full patch for parameters outside the MIDI table), so you hear it immediately (choosing a patch in the list also sends Bank Select + Program Change); nothing is stored in the synth until you save. The status line shows the message sent (`?` = table entry still to be verified). Incoming CC/NRPN from the synth (front-panel knobs) update the matching controls without sending anything back.

## Max for Live device
`max-device/Mininova_LiteControler_v4.amxd`: tabbed device (385 controls) that follows the synth and edits the current patch. See `max-device/README.md`. Attached to each release with the Windows zip.

## Structure
- `main.js`: Main Electron process (handles windows, IPC, and disk/MIDI access).
- `preload.js`: IPC bridge between the renderer and the main process.
- `renderer/app.js`: UI logic.
- `renderer/codec.js`: SysEx encoding/decoding (validated for 384/384 round-trip).
- `renderer/params.js`: Parameter table (offsets, bits, and ranges) for the Mininova format.
- `renderer/index.html`, `renderer/style.css`: User interface.
- 2 language interface (En/Fr) with selector

## Warning
  This is a vibe code application made with Claude AI. I'm an IT worker but a quite bad developper so stay careful when using the solution.

Packaged version for Windows: Built using Electron 33 (packaged manually via a build script—not included here; source code only).

------------------------------------------------------------------------------------------------------------------------------------------
# Version Française
# Mininova Editor Lite
<img width="1000" height="750" alt="image" src="https://github.com/user-attachments/assets/c2f0441a-e0b9-4b20-b241-16b279da0d8e" />

Application Windows (Electron) de remplacement pour le Novation Mininova Editor d'origine.

## Fonctionnalités (v0.23)
- Réception des dumps du synthé (SysEx), import/export .syx
- Stockage JSON partagé lisible et éditable : `%APPDATA%\Mininova Editor Lite\MininovaPatchs.json`
- 504 paramètres décodés par patch (format sysex 526 octets), tous affichés et éditables
- Update Patch / Update All Patches (le JSON fait référence)
- Duplication de patch, retour arrière (revert)
- Suivi du patch sélectionné sur le synthé
- Édition directe : chaque modification part vers le tampon d'édition du synthé (CC/NRPN, ou patch complet hors table MIDI) : on l'entend tout de suite (choisir un patch dans la liste envoie aussi Bank Select + Program Change), rien n'est mémorisé dans le synthé tant qu'on ne sauvegarde pas. La ligne d'état affiche le message envoyé (`?` = entrée de table à vérifier). Les CC/NRPN reçus du synthé (potards de la façade) mettent à jour les contrôles correspondants sans rien renvoyer.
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

## Avertissement
Ce projet a été majoritairement réalisé avec l'aide de Claude IA. Je travaille dans les projets informatiques mais je suis un mauvais développeur, vous êtes donc invité à être prudent dans votre utilisation de cet outil.

## Build Windows

```
npm install                 # une fois (telecharge Electron 33 + electron-packager)
python3 build_win.py        # build avec la version de package.json
python3 build_win.py --version 0.19   # ou en fixant une nouvelle version
```

Produit `dist/MininovaEditorLite_v{version}_win64.zip` : la même app portable (pas d'installeur)
que les versions précédentes, Windows x64, Electron 33.

### Publier une release GitHub

Le workflow `.github/workflows/release.yml` build sur `windows-latest` et publie automatiquement
une release GitHub avec le zip en pièce jointe dès qu'un tag `vX.Y.Z` est poussé :

```
git tag v0.19
git push origin v0.19
```

Il peut aussi être lancé manuellement depuis l'onglet Actions de GitHub (bouton « Run workflow »),
en précisant une version — utile pour tester le build sans tag.
