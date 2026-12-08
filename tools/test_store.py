# Simulation : « Enregistrer les patchs modifies » (differentiel), persistance de la reference synthe, import / reception.
import sys, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
INIT = """
window.__out=[];
const out={id:'o',name:'Nova',send:d=>window.__out.push(Array.from(d))};
const inp={id:'i',name:'Nova',onmidimessage:null,addEventListener(){}};
const acc={inputs:new Map([['i',inp]]),outputs:new Map([['o',out]]),onstatechange:null};
navigator.requestMIDIAccess=async()=>acc;
"""
def mk(bank, slot, name):
    raw = [0]*526
    for i, v in enumerate([0xF0,0,0x20,0x29,3,1,0x7F,1,1,9,4,bank,slot,0,0x2A]): raw[i] = v
    for i, c in enumerate(name.ljust(16)): raw[15+i] = ord(c)
    raw[525] = 0xF7; return raw
ok = True
def chk(n, c):
    global ok; ok &= bool(c); print('OK  ' if c else 'FAIL', n)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(INIT)
    pg.goto((root/'renderer/index.html').as_uri()); pg.wait_for_timeout(600)
    E = pg.evaluate
    E("(a)=>{for(const d of a){const m=Uint8Array.from(d);store.patches['A'+String(d[12]).padStart(3,'0')]={name:nameOf(m),raw:m};} renderList();}", [mk(1,1,'One'), mk(1,2,'Two'), mk(1,3,'Three')])
    E("document.querySelector('#midiOut').value='o'; document.querySelector('#midiOut').dispatchEvent(new Event('change'))")
    chk('aucun modifie : bouton desactive', E("document.querySelector('#btnStore').disabled"))
    chk('anciens boutons supprimes', E("!document.querySelector('#btnUpdate') && !document.querySelector('#btnUpdateAll')"))
    # modifie A002 et A003
    E("for(const k of ['A002','A003']){orig[k]=Uint8Array.from(store.patches[k].raw); store.patches[k].raw[200]^=5;} renderList()")
    chk('2 modifies : libelle (2) et actif', E("document.querySelector('#btnStore').textContent.includes('(2)') && !document.querySelector('#btnStore').disabled"))
    j = E("storeJson()"); import json; jj = json.loads(j)
    chk('JSON : champ synth pour les seuls modifies', sorted(jj['synth'].keys()) == ['A002', 'A003'])
    # redemarrage simule : on recharge le JSON
    E("(t)=>{for(const k of Object.keys(orig)) delete orig[k]; store.patches={}; loadStoreJson(t); renderList();}", j)
    chk('apres rechargement : toujours 2 modifies', E("isMod('A002') && isMod('A003') && !isMod('A001')"))
    # ecriture
    E("window.__out.length=0; document.querySelector('#btnStore').click()"); pg.wait_for_timeout(100)
    chk('confirmation affichee', E("!document.querySelector('#modal').hidden") and 'A002' in E("document.querySelector('#mtext').textContent"))
    E("document.querySelector('#mOk').click()"); pg.wait_for_timeout(900)
    o = E("window.__out")
    chk('2 patchs envoyes seulement (differentiel)', len(o) == 2 and all(len(m) == 526 and m[7] == 1 and m[8] == 1 for m in o) and [m[12] for m in o] == [2, 3])
    chk('plus aucun modifie apres ecriture', E("modifiedKeys().length")==0 and E("document.querySelector('#btnStore').disabled"))
    # 2e clic : rien a ecrire
    E("window.__out.length=0; document.querySelector('#btnStore').click()"); pg.wait_for_timeout(100)
    chk('2e clic : rien envoye', E("window.__out")==[])
    # import .syx : patch different de la version connue -> modifie
    E("(d)=>{addMessages([Uint8Array.from(d)]); }", mk(1,1,'OneBis'))
    chk('import different = modifie', E("isMod('A001')") and E("store.patches['A001'].name")=='OneBis')
    # reception depuis le synthe : plus de difference
    E("(d)=>{addMessages([Uint8Array.from(d)], true); }", mk(1,1,'FromSynth'))
    chk('reception du synthe = non modifie', not E("isMod('A001')"))
    chk("pas d'erreur JS", not errs); print(errs)
    b.close(); sys.exit(0 if ok else 1)
