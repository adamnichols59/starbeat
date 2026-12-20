# Stops iPhone double-tap zoom and makes the number pad answer on touch-down.
import sys
p=sys.argv[1];h=open(p,encoding='utf-8').read()
def rep(old,new):
    global h
    assert h.count(old)==1,old[:60]
    h=h.replace(old,new)
rep('<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">','<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">')
rep('/* ---------- block builder ---------- */','/* fast taps must never zoom */\nhtml,body,button,.key,.btn{touch-action:manipulation}\n.pad{touch-action:none}\n/* ---------- block builder ---------- */')
rep("  if(t.dataset.k){press(t.dataset.k);return}","  if(t.dataset.k){if(performance.now()-padTouch<800)return;press(t.dataset.k);return}")
rep("let lastMode='quest';","""let lastMode='quest',padTouch=-1e9;
// The number pad answers the moment a finger lands, so quick taps like 1-1-0 all count and nothing zooms.
$('#pad').addEventListener('pointerdown',e=>{const k=e.target.closest('.key');if(!k||e.button>0)return;if(e.pointerType!=='mouse'){e.preventDefault();padTouch=performance.now();press(k.dataset.k)}});
$('#pad').addEventListener('touchend',e=>{if(e.target.closest('.key'))e.preventDefault()},{passive:false});
document.addEventListener('dblclick',e=>e.preventDefault(),{passive:false});
document.addEventListener('gesturestart',e=>{if(!document.documentElement.classList.contains('building'))e.preventDefault()},{passive:false});""")
open(p,'w',encoding='utf-8').write(h);print('taps patched')
