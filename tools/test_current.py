# Test de « Lire le patch courant » : nouvelle requete d'abord, repli si pas de reponse.
import sys, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
ok = True
def chk(n, c):
    global ok; ok &= bool(c); print('OK  ' if c else 'FAIL', n)
REQ = [0xF0,0x00,0x20,0x29,0x03,0x01,0x7F,0x20,0x00,0x09,0x04,0x00,0x01,0x00,0xF7]
with sync_playwright() as p:
    for reply in (True, False):
        b = p.chromium.launch(); pg = b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto((root/'renderer/index.html').as_uri()); pg.wait_for_timeout(500)
        pg.evaluate("window.__sent=[]; window.__mn.setOut(m=>window.__sent.push(Array.from(m)))")
        pg.evaluate("readCurrent()")
        sent = pg.evaluate("window.__sent")
        chk('premiere emission = requete NovaEditor', sent and sent[0] == REQ)
        if reply:
            pg.evaluate("""(()=>{const d=new Uint8Array(526); d.set([0xF0,0,0x20,0x29,3,1,0x7F,0,0,9,4,0,0,0,0x2A]); const nm='TestPatch'; for(let i=0;i<nm.length;i++) d[15+i]=nm.charCodeAt(i); d[525]=0xF7; window.__mn.onMidi({data:d});})()""")
            pg.wait_for_timeout(4000)
            chk('dump recu : pas de sequence de secours', pg.evaluate("window.__sent.length") == 1)
            chk('dump courant pris en compte', pg.evaluate("document.querySelector('#recvHint').textContent").strip() != '')
        else:
            pg.wait_for_timeout(6500)
            s = pg.evaluate("window.__sent")
            chk('sans reponse : sequence de secours (7F 62, 7F 60, NRPN, 7F 40)', len(s) == 5 and s[1][7] == 0x62 and s[2][7] == 0x60 and s[3][:3] == [0xB0, 99, 63] and s[4][7] == 0x40)
        chk("pas d'erreur JS", not errs); b.close()
sys.exit(0 if ok else 1)
