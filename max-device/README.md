# Mininova_LiteControler_v4.amxd

Device **Max for Live (MIDI effect)** with tabs, companion of *Mininova Editor Lite*.
Complete control of the Mininova patch in the Live device view (1800 × 169 px, fits a Full HD screen).

## Tabs
Osc · Filtres · Env 3-6 · LFO · FX 1 · FX 2 · Arp / Gator · Vocoder — **385 controls** (every parameter reachable by CC/NRPN: oscillators, mixer, filters, envelopes 1-6, LFO 1-3, FX, EQ, compressors, distortions, delays, reverbs, chorus, arpeggiator, gator, vocoder, chorder, vocal tune shift/bend).

## Use
1. Put the device on a MIDI track whose **input is the Mininova** (to receive Program Change and front-panel knob moves) and whose **output goes to the Mininova**.
2. Pick the same **MIDI channel** as the synth (default 1).
3. **Patch initialisation**: on every Program Change (Bank Select CC32 = 1/2/3 → A/B/C), the controls are set from the editor JSON `%APPDATA%\Mininova Editor Lite\MininovaPatchs.json`. The file is re-read at start-up and, when older than 10 s, at the next Program Change, so it follows the editor. The header shows **"Données dumpées au dd/mm/yy"** (the `lastDump` date stored by the editor). There is no file picker: if the file is missing, the status line says so — launch the editor and fetch the patches.
4. Moving a control sends CC/NRPN to the synth edit buffer; moving a knob on the synth updates the control (no MIDI loop: the controls are updated with `set`, which does not output).

All incoming MIDI is passed through unchanged (notes, etc.).

## Not included
Modulation matrix, Tweak assignments and most Vocal Tune settings have no CC/NRPN: they are edited in *Mininova Editor Lite*.
Controls are not Live-automatable parameters (they would all fire at load).

## Regenerate / check
```
node tools/gen_max_device.js v4
node tools/test_max_device.js max-device/Mininova_LiteControler_v4.amxd
```
The device is generated from `renderer/midimap.js` (same table as the editor). The test checks the file structure and simulates the v8 code (JSON initialisation and CC/NRPN round trip for every control). **It has not been run inside Max/Live.**
