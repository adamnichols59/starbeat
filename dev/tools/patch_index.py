# Adds the 3D block builder to Starbeat's index.html (applied once to the v2 page).
import re,sys
p=sys.argv[1];h=open(p,encoding='utf-8').read()
def rep(old,new,count=1):
    global h
    n=h.count(old)
    assert n==count,(n,old[:80])
    h=h.replace(old,new)

css='''
/* ---------- block builder ---------- */
.wgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px;margin-top:12px}
.wcard{background:var(--panel);border:2px solid var(--line);border-radius:12px;padding:10px;display:grid;gap:8px;align-content:start}
.wcard .thumb{aspect-ratio:1.6;border-radius:8px;background:linear-gradient(#1d1546,#3a2670);display:grid;place-items:center;overflow:hidden;border:1px solid var(--line)}
.wcard .thumb img{width:100%;height:100%;object-fit:cover;image-rendering:auto}
.wcard .thumb.empty{border-style:dashed;color:var(--muted);font-weight:600}
.wcard h3{font-size:20px;margin:0}
.wcard .row{gap:8px}
.wcard .btn{flex:1}
.btn.small{min-height:40px;padding:6px 12px;font-size:15px}
.btn.danger{border-color:var(--tricky)}
.bgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-top:10px}
.btile{display:flex;gap:10px;align-items:center;background:var(--panel2);border:2px solid var(--line);border-radius:10px;padding:8px;text-align:left;font-size:14px;line-height:1.25}
.btile img,.btile .lock{width:36px;height:36px;image-rendering:pixelated;border-radius:4px;flex:none}
.btile .lock{background:#14102e;display:grid;place-items:center;border:1px solid var(--line)}
.btile.locked{opacity:.75}
.btile b{display:block;font-size:15px}
.btile .bar{height:6px;margin-top:4px}
#builder{position:fixed;inset:0;z-index:15;display:none;flex-direction:column;background:radial-gradient(130% 90% at 50% 0%,#3a2670 0%,#1d1546 45%,#0c0a22 100%)}
#builder.on{display:flex}
html.building,html.building body{overflow:hidden;height:100%}
.bbar{display:flex;align-items:center;gap:8px;padding:max(8px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) 8px max(10px,env(safe-area-inset-left))}
.bbar .name{flex:1;min-width:0;background:none;border:none;color:var(--ink);font:600 19px "Chakra Petch",sans-serif;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:6px 4px}
#bView{flex:1;position:relative;min-height:0;touch-action:none}
#bView canvas{position:absolute;inset:0}
.bstars{position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(1px 1px at 12% 18%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 33% 9%,#9ff3ff 50%,transparent 51%),radial-gradient(1px 1px at 58% 22%,#fff 50%,transparent 51%),radial-gradient(1.5px 1.5px at 81% 12%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 91% 31%,#9ff3ff 50%,transparent 51%),radial-gradient(1px 1px at 22% 35%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 70% 40%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 46% 30%,#fff 50%,transparent 51%)}
.bhelp{position:absolute;left:50%;top:10px;transform:translateX(-50%);background:rgba(12,10,34,.85);border:1px solid var(--line);border-radius:10px;padding:8px 12px;font-size:14px;text-align:center;width:max-content;max-width:92%;pointer-events:none;transition:opacity .6s}
.btoast{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);background:rgba(12,10,34,.92);border:2px solid var(--pink);border-radius:10px;padding:8px 14px;font-weight:600;font-size:15px;text-align:center;max-width:92%;opacity:0;pointer-events:none;transition:opacity .25s}
.btoast.on{opacity:1}
.bfoot{padding:8px max(10px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));background:rgba(12,10,34,.88);border-top:2px solid var(--line);display:grid;gap:8px}
.btools{display:grid;grid-template-columns:1fr 1fr auto auto;gap:8px}
.btools .btn{min-height:46px;padding:6px 10px;font-size:16px}
.btools .btn.sel{border-color:var(--cyan);background:linear-gradient(135deg,#1fb8e0,#3d5bff);color:#fff}
.btools .btn.sel.rm{border-color:#ff8aa0;background:linear-gradient(135deg,#ff4d6d,#b0244a)}
.hotbar{display:flex;gap:6px;overflow-x:auto;padding:2px 2px 4px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.hotbar::-webkit-scrollbar{display:none}
.hslot{flex:none;width:52px;height:52px;border-radius:8px;border:2px solid var(--line);background:#14102e;padding:4px;display:grid;place-items:center;position:relative}
.hslot img{width:100%;height:100%;image-rendering:pixelated;border-radius:3px}
.hslot.sel{border-color:var(--gold);box-shadow:0 0 0 2px rgba(255,210,63,.35)}
.hslot.more{font-size:12px;line-height:1.1;color:var(--muted);font-weight:600;text-align:center;width:64px}
.hname{font-size:13px;color:var(--muted);text-align:center;min-height:18px}
'''
rep('</style>',css+'</style>')

rep('<button class="btn" id="islBtn">Build your base</button>','<button class="btn" id="islBtn">Build worlds</button>')

old_isl=h[h.index('  <!-- ISLAND -->'):h.index('  <!-- PARENTS -->')]
new_isl='''  <!-- ISLAND: block worlds -->
  <section class="screen" id="island">
    <div class="row" style="justify-content:space-between;margin-bottom:12px"><h2>Build worlds</h2><button class="btn" data-home>Home</button></div>
    <p class="panel" style="margin:0" id="wLine"></p>
    <div class="wgrid" id="worlds"></div>
    <div class="panel sec">
      <h3 style="font-size:18px" id="bColHead">Block collection</h3>
      <p class="small muted" style="margin:2px 0 0">Every block costs 1 from your blocks. Play to unlock new kinds.</p>
      <div class="bgrid" id="bCol"></div>
    </div>
  </section>

'''
h=h.replace(old_isl,new_isl)

builder_html='''
<section id="builder" aria-label="Block world">
  <div class="bbar">
    <button class="btn small" id="bDone">Done</button>
    <button class="name" id="bName" aria-label="Rename world">World</button>
    <span class="pill" title="Blocks left"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><rect x="1" y="1" width="14" height="14" fill="#4a3326" stroke="#2fe6ff" stroke-width="1.5"/><rect x="1" y="1" width="14" height="5" fill="#2fae6a"/></svg><span id="bBank">0</span></span>
  </div>
  <div id="bView"><div class="bstars"></div><div class="bhelp" id="bHelp">Drag to turn. Pinch to zoom. Two fingers to slide.<br>Tap to place a block.</div><div class="btoast" id="bToast"></div></div>
  <div class="bfoot">
    <div class="btools">
      <button class="btn sel" id="bPlace" aria-pressed="true">Build</button>
      <button class="btn rm" id="bRemove" aria-pressed="false">Remove</button>
      <button class="btn" id="bUndo" aria-label="Undo">Undo</button>
      <button class="btn" id="bHome" aria-label="Center the view">Center</button>
    </div>
    <div class="hname" id="bTypeName"></div>
    <div class="hotbar" id="bHot"></div>
  </div>
</section>
'''
rep('<div class="modal" id="modal"',builder_html+'<div class="modal" id="modal"')

rep('Clears all facts, companions, ranks and buildings on this device.','Clears all facts, companions, ranks, blocks and worlds on this device.')
rep('All facts, companions, ranks and buildings on this device will be cleared.','All facts, companions, ranks, blocks and worlds on this device will be cleared.')

# data: block types and unlocks
rep("const MONS=[","""const BTYPES=[ // ids are saved in worlds: only ever add to the end
 {name:'Grass'},{name:'Dirt'},{name:'Stone'},{name:'Planks'},
 {name:'Brick',need:['earned',60]},{name:'Sand',need:['earned',120]},{name:'Leaves',need:['earned',200]},{name:'Glass',need:['earned',300]},{name:'Log',need:['earned',400]},
 {name:'Snow',need:['mastered',10]},{name:'Ice',need:['mastered',25]},
 {name:'Pink Neon',need:['earned',500]},{name:'Cyan Neon',need:['earned',650]},
 {name:'Gold',need:['trophies',2]},{name:'Crystal',need:['rank',6]},{name:'Ember',need:['streak',5]},{name:'Shadow',need:['blitz',20]},
 {name:'Star Block',need:['earned',1000]},{name:'Aurora',need:['mastered',91]}];
const START_TYPES=[0,1,2,3],MAX_WORLDS=3;
const MONS=[""")

rep("function fresh(){return{v:2,name:'',facts:{},blocks:0,earned:0,","function fresh(){return{v:3,name:'',facts:{},blocks:0,earned:0,worlds:[],types:[...START_TYPES],")
old_mig="function migrate(o){const f=fresh();if(!o||typeof o!=='object'||!o.facts)return f;return{...f,...o,streak:{...f.streak,...(o.streak||{})},settings:{...f.settings,...(o.settings||{})}}}"
new_mig="""function migrate(o){const f=fresh();if(!o||typeof o!=='object'||!o.facts)return f;const s={...f,...o,streak:{...f.streak,...(o.streak||{})},settings:{...f.settings,...(o.settings||{})}};
  // v3: blocks now build 3D worlds. Unspent blocks carry over as-is; island buildings stay on the island.
  s.blocks=Math.max(0,Math.floor(+s.blocks||0));
  s.worlds=Array.isArray(s.worlds)?s.worlds.filter(w=>w&&typeof w.d==='string'&&w.d.length%4===0).slice(0,MAX_WORLDS).map(w=>({id:String(w.id||Math.random().toString(36).slice(2,9)),name:String(w.name||'World').slice(0,24),c:+w.c||0,u:+w.u||0,d:w.d})):[];
  s.types=[...new Set([...START_TYPES,...(Array.isArray(s.types)?s.types.filter(t=>Number.isInteger(t)&&t>=0&&t<BTYPES.length):[])])].sort((a,b)=>a-b);
  if(!o.v||o.v<3){const spent=(s.built||[]).reduce((n,id)=>n+(PLACES.find(p=>p.id===id)?.cost||0),0);s.earned=Math.max(+s.earned||0,s.blocks+spent);s.v=3}
  return s}"""
rep(old_mig,new_mig)

# sounds
rep("  if(kind==='hatch'){","  if(kind==='place'){tone(76,.05,'square',.04);noise(.05,.05)}\n  if(kind==='remove'){tone(60,.06,'square',.04);noise(.07,.04)}\n  if(kind==='unlock'){[72,76,79,84].forEach((m,i)=>tone(m,.1,'square',.05,i*.07))}\n  if(kind==='hatch'){")

# unlock check in results
rep("  const unl=checkUnlock();save();","  const unl=checkUnlock();const newTypes=checkTypes();save();")
rep("  runQueue(queue);\n}\nfunction hatch()","  newTypes.forEach(t=>queue.push(()=>{sfx('unlock');modal(`New block: ${BTYPES[t].name}`,`<img src=\"${swatchOf(t)}\" alt=\"\"><p>${esc(BTYPES[t].name)} is ready to build with in your worlds.</p>`,[{t:'Build',c:'pink',f:()=>{mq=[];showIsland()}},{t:'Later'}])}));\n  runQueue(queue);\n}\nfunction hatch()")

old_base=h[h.index('function showIsland(){'):h.index('/* ---------- parents ---------- */')]
new_base=r'''/* ---------- block worlds ---------- */
let BL=null,BLP=null;
function loadBlocks(){return BLP=BLP||import('./blocks.js').then(m=>BL=m).catch(e=>{BLP=null;throw e})}
loadBlocks().catch(()=>{});
const BLOCK_ICON='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect x="1" y="1" width="14" height="14" fill="#4a3326" stroke="#2fe6ff" stroke-width="1.5"/><rect x="1" y="1" width="14" height="5" fill="#2fae6a"/></svg>');
const swCache={};function swatchOf(t){if(swCache[t])return swCache[t];if(!BL)return BLOCK_ICON;return swCache[t]=BL.swatch(t)}
function needInfo(n){const[kind,v]=n;
  if(kind==='earned')return{have:S.earned,v,txt:`Earn ${fmt(v)} blocks in total`};
  if(kind==='mastered')return{have:mastered(),v,txt:v>=91?'Master all 91 facts':`Master ${v} facts`};
  if(kind==='trophies')return{have:trophies().filter(Boolean).length,v,txt:`Light up ${v} table trophies`};
  if(kind==='rank')return{have:rankOf(S.pts).t,v,txt:`Reach ${RANKS[Math.floor(v/3)]} rank`,bar:Math.min(1,S.pts/tierPts(v))};
  if(kind==='streak')return{have:liveStreak(),v,txt:`Play ${v} days in a row`};
  if(kind==='blitz')return{have:S.bestBlitz,v,txt:`Get ${v} right in one Blitz`};
  return{have:0,v:1,txt:''}}
function checkTypes(){const out=[];BTYPES.forEach((b,i)=>{if(!b.need||S.types.includes(i))return;const n=needInfo(b.need);if(n.have>=n.v){S.types.push(i);out.push(i)}});S.types.sort((a,b)=>a-b);return out}
const THUMBS='starbeat.thumbs';
function thumbs(){try{return JSON.parse(localStorage.getItem(THUMBS)||'{}')}catch(e){return{}}}
function setThumb(id,url){const t=thumbs();if(url)t[id]=url;else delete t[id];try{localStorage.setItem(THUMBS,JSON.stringify(t))}catch(e){}}
const wCount=w=>w.d.length/4;
function fmtWhen(t){if(!t)return'';const d=new Date(t);return d.toLocaleDateString(undefined,{month:'short',day:'numeric'})}
function showIsland(){
  show('island');checkTypes();
  const placed=S.worlds.reduce((n,w)=>n+wCount(w),0);
  $('#wLine').textContent=`You have ${fmt(S.blocks)} block${S.blocks===1?'':'s'} to build with${placed?`, and ${fmt(placed)} placed in your worlds`:''}. Every right answer earns blocks, and fast answers earn extra. Take a block out of a world, or delete a world, and those blocks come back to you.`;
  const th=thumbs();let cards='';
  for(let i=0;i<MAX_WORLDS;i++){const w=S.worlds[i];
    cards+=w?`<div class="wcard"><div class="thumb">${th[w.id]?`<img src="${th[w.id]}" alt="">`:`<img src="${BLOCK_ICON}" alt="" style="width:48px;height:48px;image-rendering:pixelated">`}</div><h3>${esc(w.name)}</h3><div class="small muted">${fmt(wCount(w))} block${wCount(w)===1?'':'s'}${w.u?` · last built ${fmtWhen(w.u)}`:''}</div><div class="row"><button class="btn cyan" data-wopen="${w.id}">Continue</button><button class="btn small danger" data-wdel="${w.id}">Delete</button></div></div>`
      :`<div class="wcard"><div class="thumb empty">Empty slot</div><h3>World ${i+1}</h3><div class="small muted">Start fresh on a new island.</div><div class="row"><button class="btn pink" data-wnew="1">New world</button></div></div>`}
  $('#worlds').innerHTML=cards;
  $('#bColHead').textContent=`Block collection: ${S.types.length} of ${BTYPES.length}`;
  const tiles=()=>{$('#bCol').innerHTML=BTYPES.map((b,i)=>{const on=S.types.includes(i);if(on)return`<div class="btile"><img src="${swatchOf(i)}" alt=""><div><b>${esc(b.name)}</b><span class="muted">Unlocked</span></div></div>`;
    const n=needInfo(b.need),pc=Math.round(100*(n.bar??Math.min(1,n.have/n.v)));return`<div class="btile locked"><span class="lock"><svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><rect x="3" y="7" width="10" height="8" rx="1" fill="#b9b2de"/><path d="M5 7V5a3 3 0 0 1 6 0v2" stroke="#b9b2de" stroke-width="2" fill="none"/></svg></span><div><b>${esc(b.name)}</b><span class="muted">${esc(n.txt)}</span><div class="bar"><i style="width:${pc}%"></i></div></div></div>`}).join('')};
  tiles();if(!BL)loadBlocks().then(()=>{if(cur==='island')tiles()}).catch(()=>{});
}
function newWorld(){if(S.worlds.length>=MAX_WORLDS)return;const used=new Set(S.worlds.map(w=>w.name));let n=1;while(used.has('World '+n))n++;
  const w={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:'World '+n,c:Date.now(),u:0,d:''};S.worlds.push(w);save();openWorld(w.id)}
function delWorld(id){const w=S.worlds.find(x=>x.id===id);if(!w)return;const n=wCount(w);
  modal(`Delete ${w.name}?`,`<p>${n?`Its ${fmt(n)} block${n===1?'':'s'} come back to you to use again.`:'It has no blocks in it yet.'} The world itself cannot be brought back.</p>`,[{t:'Keep it',c:'pink'},{t:'Delete',f:()=>{S.blocks+=n;S.worlds=S.worlds.filter(x=>x.id!==id);setThumb(id,null);save();sfx('remove');showIsland()}}])}
let B=null,BW=null,bSaveT=0,bType=0,bToastT=0,bHelpT=0;
function bToast(t){const e=$('#bToast');e.textContent=t;e.classList.add('on');clearTimeout(bToastT);bToastT=setTimeout(()=>e.classList.remove('on'),2200)}
function bBank(){$('#bBank').textContent=fmt(S.blocks);$('#bUndo').disabled=!B||!B.canUndo()}
function bHot(){const ts=S.types.filter(t=>t<BTYPES.length);if(!ts.includes(bType))bType=ts[0]??0;const locked=BTYPES.length-ts.length;
  $('#bHot').innerHTML=ts.map(t=>`<button class="hslot ${t===bType?'sel':''}" data-btype="${t}" aria-label="${esc(BTYPES[t].name)}"><img src="${swatchOf(t)}" alt=""></button>`).join('')+(locked?`<button class="hslot more" data-bmore="1">${locked} more to unlock</button>`:'');
  $('#bTypeName').textContent=BTYPES[bType].name;B&&B.setType(bType)}
function bTool(t){B&&B.setTool(t);$('#bPlace').classList.toggle('sel',t==='place');$('#bRemove').classList.toggle('sel',t==='remove');$('#bPlace').setAttribute('aria-pressed',t==='place');$('#bRemove').setAttribute('aria-pressed',t==='remove')}
function bFlush(){clearTimeout(bSaveT);bSaveT=0;save()}
async function openWorld(id){
  const w=S.worlds.find(x=>x.id===id);if(!w)return;
  let mod;try{await loadBlocks();mod=await import('./builder.js')}catch(e){modal('The builder did not load','<p>Connect to the internet once so the builder can download, then it works offline.</p>',[{t:'OK'}]);return}
  BW=w;sfx('tap');musicOff();
  $('#builder').classList.add('on');document.documentElement.classList.add('building');
  $('#bName').textContent=w.name;const help=$('#bHelp');help.style.opacity=1;clearTimeout(bHelpT);bHelpT=setTimeout(()=>help.style.opacity=0,7000);
  try{B=mod.createBuilder($('#bView'),{blocks:w.d,
    onPlace:()=>{if(S.blocks<=0)return false;S.blocks--;bBank();refreshTop();help.style.opacity=0;return true},
    onRemove:()=>{S.blocks++;bBank();refreshTop()},
    onChange:d=>{if(!BW)return;BW.d=d;BW.u=Date.now();bBank();clearTimeout(bSaveT);bSaveT=setTimeout(bFlush,700)},
    onNotice:bToast,sfx})}
  catch(e){console.error('builder',e&&e.stack||e);$('#bView').querySelectorAll('canvas').forEach(c=>c.remove());closeWorld(true);modal('3D is not available here','<p>This device or browser could not start the 3D view.</p>',[{t:'OK'}]);return}
  bTool('place');bHot();bBank();
}
function closeWorld(silent){
  if(B){if(BW){const t=B.snapshot();if(t)setThumb(BW.id,t)}B.dispose();B=null}
  if(bSaveT||BW)bFlush();BW=null;
  $('#builder').classList.remove('on');document.documentElement.classList.remove('building');
  if(!silent)showIsland();
}
$('#bDone').onclick=()=>closeWorld();
$('#bPlace').onclick=()=>{bTool('place');sfx('tap')};
$('#bRemove').onclick=()=>{bTool('remove');sfx('tap')};
$('#bUndo').onclick=()=>{if(B&&!B.undo())bToast('Nothing to undo.');bBank()};
$('#bHome').onclick=()=>{B&&B.recenter();sfx('tap')};
$('#bName').onclick=()=>{if(!BW)return;const w=BW;modal('Name this world',`<div class="field"><input type="text" id="wNameIn" maxlength="24" autocomplete="off" value="${esc(w.name)}" aria-label="World name"></div>`,[{t:'Save',c:'pink',f:()=>{const v=($('#wNameIn')?.value||'').trim().slice(0,24);if(v){w.name=v;$('#bName').textContent=v;save()}}},{t:'Cancel'}]);setTimeout(()=>$('#wNameIn')?.select(),50)};
$('#bHot').addEventListener('click',e=>{const t=e.target.closest('[data-btype],[data-bmore]');if(!t)return;
  if(t.dataset.bmore){const nx=BTYPES.map((b,i)=>({b,i})).filter(x=>!S.types.includes(x.i)).map(x=>{const n=needInfo(x.b.need);return{name:x.b.name,txt:n.txt,pc:n.bar??Math.min(1,n.have/n.v)}}).sort((a,b)=>b.pc-a.pc).slice(0,3);
    modal('Unlock more blocks',`<p style="text-align:left">${nx.map(x=>`<b>${esc(x.name)}:</b> ${esc(x.txt)}.`).join('<br>')}</p>`,[{t:'OK',c:'pink'}]);return}
  bType=+t.dataset.btype;bHot();bTool('place');sfx('tap')});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&B)bFlush()});
addEventListener('pagehide',()=>{if(B)bFlush()});

'''
h=h.replace(old_base,new_base)

old_click="  if(t.dataset.build){build(t.dataset.build);return}"
rep(old_click,"  if(t.dataset.wopen){openWorld(t.dataset.wopen);return}\n  if(t.dataset.wnew){newWorld();return}\n  if(t.dataset.wdel){delWorld(t.dataset.wdel);return}")
# reset also clears world pictures
rep("{t:'Reset',f:()=>{const n=S.name;S=fresh();S.name=n;save();showParents()}}","{t:'Reset',f:()=>{const n=S.name;S=fresh();S.name=n;try{localStorage.removeItem(THUMBS)}catch(e){}save();showParents()}}")
# startup: quietly grant block types already earned
rep("function start(d){if(d&&d.save&&(d.save.updatedAt||0)>(S.updatedAt||0))S=migrate(d.save);refreshTop();showHome();","function start(d){if(d&&d.save&&(d.save.updatedAt||0)>(S.updatedAt||0))S=migrate(d.save);if(checkTypes().length)save();refreshTop();showHome();")
rep("f:()=>{S=migrate(o);save();$('#loadIn').value='';showParents()}","f:()=>{S=migrate(o);checkTypes();save();$('#loadIn').value='';showParents()}")
rep("function adopt(rs){S=migrate(rs);","function adopt(rs){S=migrate(rs);checkTypes();")
open(p,'w',encoding='utf-8').write(h)
print('patched')
