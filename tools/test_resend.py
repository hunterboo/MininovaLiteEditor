import sys,pathlib
from playwright.sync_api import sync_playwright
root=pathlib.Path('/home/claude/mininovaliteeditor')
INIT="""
window.__out=[];
const out={id:'o',name:'Nova',send:d=>window.__out.push(Array.from(d))};
const inp={id:'i',name:'Nova',onmidimessage:null,addEventListener(){}};
window.__inp=inp;
const acc={inputs:new Map([['i',inp]]),outputs:new Map([['o',out]]),onstatechange:null};
navigator.requestMIDIAccess=async()=>acc;
"""
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.add_init_script(INIT)
    pg.goto((root/'renderer/index.html').as_uri()); pg.wait_for_timeout(600)
    E=lambda s: pg.evaluate(s)
    print('boutons dup/current:',E("!!document.querySelector('#btnDup')||!!document.querySelector('#btnCurrent')"))
    E("""(()=>{const raw=new Uint8Array(526);[0xF0,0,0x20,0x29,3,1,0x7F,1,1,9,4,1,5,0,0x2A].forEach((v,i)=>raw[i]=v);raw[525]=0xF7;
      store.patches['A005']={name:'Test',raw};})()""")
    E("renderBanks&&renderBanks(); renderList(); selectKey('A005')")
    print('cur',E("curKey"),'visible avant:',E("getComputedStyle(document.querySelector('#headBtns')).visibility"))
    E("document.querySelector('#midiOut').value='o'; document.querySelector('#midiOut').dispatchEvent(new Event('change'))")
    E("orig['A005']=Uint8Array.from(patchOf('A005').raw); patchOf('A005').raw[200]^=1; updateRevert()")
    print('visible apres modif:',E("getComputedStyle(document.querySelector('#headBtns')).visibility"))
    E("window.__out.length=0; document.querySelector('#btnResend').click()"); o=E("window.__out")
    print('resend:',len(o), len(o[0]) if o else None, o[0][7:13] if o else None, 'bufKey',E("bufKey"))
    print('errs',errs); b.close()
