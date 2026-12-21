// Starbeat block builder: 3D world renderer and touch controls.
// Loaded only when a world is opened. All art is drawn here in code.
import {WebGLRenderer,Scene,PerspectiveCamera,BufferGeometry,BufferAttribute,Mesh,MeshBasicMaterial,CanvasTexture,NearestFilter,SRGBColorSpace,Raycaster,Vector2,Vector3,Box3,LineSegments,EdgesGeometry,BoxGeometry,LineBasicMaterial,DoubleSide} from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';

import {HALF,SIZE,MAXY,MINY,WATER,DUG,FLOW,K,decode,encode,LOOKS,lookOf,groundAt,colKind,getAtlas,TS,ANIM,ANIMALS,isFarm,animalParts,avatarParts,createHerd} from './blocks.js';
const inB=(x,y,z)=>x>=-HALF&&x<HALF&&z>=-HALF&&z<HALF&&y>MINY&&y<MAXY;
const NL=SIZE*SIZE,gi=(x,y,z)=>(x+HALF)+(z+HALF)*SIZE+(y-MINY)*NL;

/* ---------- island ground ---------- */
// fixed ground (from blocks.js groundAt) in a typed array, plus an overlay for digs and blocks placed below the surface
const GROUND=(()=>{const g=new Int16Array(NL*-MINY);for(let y=MINY;y<0;y++)for(let x=-HALF;x<HALF;x++)for(let z=-HALF;z<HALF;z++)g[gi(x,y,z)]=groundAt(x,y,z);return g})();

/* ---------- mesher ---------- */
const FACES=[ // normal, 4 corners (ccw from outside), shade, tile slot (0 top,1 side,2 bottom)
 {n:[0,1,0],v:[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],s:1,slot:0},
 {n:[0,-1,0],v:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],s:.45,slot:2},
 {n:[1,0,0],v:[[1,0,1],[1,0,0],[1,1,0],[1,1,1]],s:.78,slot:1},
 {n:[-1,0,0],v:[[0,0,0],[0,0,1],[0,1,1],[0,1,0]],s:.78,slot:1},
 {n:[0,0,1],v:[[0,0,1],[1,0,1],[1,1,1],[0,1,1]],s:.62,slot:1},
 {n:[0,0,-1],v:[[1,0,0],[0,0,0],[0,1,0],[1,1,0]],s:.62,slot:1}];

export function createBuilder(el,{blocks,animals=[],since=0,lastEscape=0,gravity=false,view='player',kinds=[0,1,2,3],rainbow=false,chestOK=()=>false,onChest=()=>{},onRect=()=>{},now=()=>Date.now(),onPlace,onRemove,onChange,onNotice,onAnimals=()=>{},onEscape=()=>{},sfx}){
 const map=decode(blocks),U=new Int16Array(NL*-MINY).fill(-2);
 for(const[k,t]of map){const[x,y,z]=k.split(',').map(Number);if(y>=0)continue;
  if((t===DUG||t===FLOW)&&(colKind(x,z)>=2||!(GROUND[gi(x,y,z)]>=0&&GROUND[gi(x,y,z)]!==WATER))){map.delete(k);continue}// a dig where the coast is now sea
  U[gi(x,y,z)]=t}
 let need=true,raf=0,alive=true;
 const renderer=new WebGLRenderer({antialias:false,alpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
 el.appendChild(renderer.domElement);
 const cvs=renderer.domElement;cvs.style.touchAction='none';cvs.style.display='block';cvs.style.width='100%';cvs.style.height='100%';
 const scene=new Scene(),camera=new PerspectiveCamera(55,1,.1,400);
 const ATLAS=getAtlas();
 const tex=new CanvasTexture(ATLAS.cv);tex.magFilter=NearestFilter;tex.minFilter=NearestFilter;tex.generateMipmaps=false;tex.colorSpace=SRGBColorSpace;
 const AW=ATLAS.cv.width,AH=ATLAS.cv.height;
 const solidMat=new MeshBasicMaterial({map:tex,vertexColors:true});
 const seeMat=new MeshBasicMaterial({map:tex,vertexColors:true,transparent:true,depthWrite:false,side:DoubleSide});
 const solid=new Mesh(new BufferGeometry(),solidMat),see=new Mesh(new BufferGeometry(),seeMat);see.renderOrder=1;
 scene.add(solid,see);
 // animated looks (the Supernova block): each has its own small canvas, painted again a few times a second
 const anims={};
 for(const L of LOOKS){if(!L.anim||anims[L.anim]||!ANIM[L.anim])continue;
  const c=document.createElement('canvas');c.width=c.height=TS;const ctx=c.getContext('2d');ANIM[L.anim](ctx,0);
  const t=new CanvasTexture(c);t.magFilter=NearestFilter;t.minFilter=NearestFilter;t.generateMipmaps=false;t.colorSpace=SRGBColorSpace;
  const mesh=new Mesh(new BufferGeometry(),new MeshBasicMaterial({map:t,vertexColors:true}));scene.add(mesh);
  anims[L.anim]={ctx,tex:t,mesh,D:null}}
 let animOn=false,animT=0;
 const cell=(x,y,z)=>{if(y<0){if(y<MINY||x<-HALF||x>=HALF||z<-HALF||z>=HALF)return -1;const i=gi(x,y,z),u=U[i];return u===-2?GROUND[i]:u===DUG?-1:u===FLOW?WATER:u}const t=map.get(K(x,y,z));return t===undefined?-1:t};
 const natural=(x,y,z)=>{if(y<0&&y>=MINY&&x>=-HALF&&x<HALF&&z>=-HALF&&z<HALF){const i=gi(x,y,z);return U[i]===-2&&GROUND[i]>=0&&GROUND[i]!==WATER}return false};
 let glows=[];
 function build(){
  const A={p:[],u:[],c:[],i:[]},B={p:[],u:[],c:[],i:[]};
  for(const n in anims)anims[n].D={p:[],u:[],c:[],i:[]};
  // a fence: a post, with two rails reaching toward each fence or solid block beside it
  const box=(D,x,y,z,b,tile)=>{const[tx,ty]=ATLAS.pos[tile],u0=(tx+.02)/AW,u1=(tx+TS-.02)/AW,v0=1-(ty+TS-.02)/AH,v1=1-(ty+.02)/AH;
   for(const f of FACES){const base=D.p.length/3;f.v.forEach((v,j)=>{D.p.push(x+b[0]+v[0]*(b[3]-b[0]),y+b[1]+v[1]*(b[4]-b[1]),z+b[2]+v[2]*(b[5]-b[2]));D.u.push(...[[u0,v0],[u1,v0],[u1,v1],[u0,v1]][j]);D.c.push(f.s,f.s,f.s)});D.i.push(base,base+1,base+2,base,base+2,base+3)}};
  const joins=t=>t>=0&&t!==WATER&&(LOOKS[t]&&LOOKS[t].fence||!lookOf(t).see);
  const fence=(x,y,z,L)=>{const tile=L.t[0];box(A,x,y,z,[.38,0,.38,.62,1,.62],tile);
   for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){if(!joins(cell(x+dx,y,z+dz)))continue;for(const[y0,y1]of[[.32,.47],[.72,.87]]){
    const b=dx?[dx>0?.62:0,y0,.45,dx>0?1:.38,y1,.55]:[.45,y0,dz>0?.62:0,.55,y1,dz>0?1:.38];box(A,x,y,z,b,tile)}}};
  const emit=(x,y,z,t)=>{const L=lookOf(t),low=t===WATER&&cell(x,y+1,z)!==WATER?.15:0;if(L.fence){fence(x,y,z,L);return}
   for(const f of FACES){const nt=cell(x+f.n[0],y+f.n[1],z+f.n[2]);
    if(nt>=0){if(!lookOf(nt).see||nt===t)continue}
    const an=L.anim&&anims[L.anim],D=an?an.D:L.see?B:A,base=D.p.length/3,name=L.t[Math.min(f.slot,L.t.length-1)],[tx,ty]=ATLAS.pos[name];
    const u0=an?0:(tx+.02)/AW,u1=an?1:(tx+TS-.02)/AW,v0=an?0:1-(ty+TS-.02)/AH,v1=an?1:1-(ty+.02)/AH,s=L.glow?1:f.s;
    const uv=f.slot===1?[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]:[[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
    f.v.forEach((v,j)=>{D.p.push(x+v[0],y+v[1]-(v[1]&&low),z+v[2]);D.u.push(...uv[j]);D.c.push(s,s,s)});
    D.i.push(base,base+1,base+2,base,base+2,base+3)}};
  for(let y=MINY;y<0;y++)for(let x=-HALF;x<HALF;x++)for(let z=-HALF;z<HALF;z++){const t=cell(x,y,z);if(t>=0)emit(x,y,z,t)}
  glows=[];for(const[k,t]of map){if(t===DUG||t===FLOW)continue;const[x,y,z]=k.split(',').map(Number);if(LOOKS[t]&&LOOKS[t].glow)glows.push([x,y,z]);if(y>=0)emit(x,y,z,t)}
  const put=(mesh,D)=>{const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(D.p),3));g.setAttribute('uv',new BufferAttribute(new Float32Array(D.u),2));g.setAttribute('color',new BufferAttribute(new Float32Array(D.c),3));g.setIndex(D.p.length/3>65535?new BufferAttribute(new Uint32Array(D.i),1):new BufferAttribute(new Uint16Array(D.i),1));g.computeBoundingSphere();mesh.geometry.dispose();mesh.geometry=g};
  put(solid,A);put(see,B);herd&&herd.changed();flowQuiet=0;animOn=false;for(const n in anims){put(anims[n].mesh,anims[n].D);if(anims[n].D.i.length)animOn=true;anims[n].D=null}need=true;
 }
 // outline that marks the block just touched
 const mark=new LineSegments(new EdgesGeometry(new BoxGeometry(1.02,1.02,1.02)),new LineBasicMaterial({color:0xffffff,transparent:true,opacity:.9}));mark.visible=false;scene.add(mark);
 let markT=0;
 function flash(x,y,z){mark.position.set(x+.5,y+.5,z+.5);mark.visible=true;markT=performance.now();need=true}

 const controls=new OrbitControls(camera,cvs);
 controls.enableDamping=true;controls.dampingFactor=.12;controls.minDistance=2.5;controls.maxDistance=45;controls.enablePan=false;controls.maxPolarAngle=1.48;controls.rotateSpeed=.8;controls.zoomSpeed=1.1;
 controls.touches={ONE:0,TWO:3};// ROTATE, DOLLY_ROTATE: the camera follows the player, so no sliding
 // player view: the camera sits behind the player, looking a little down. island view: the whole island, free to turn, zoom and slide.
 let mode=view==='island'?'island':'player';
 const home=()=>{const f=camera.aspect<1?1.25:1;
  if(mode==='island'){let top=0;for(const[k,t]of map){if(t===DUG||t===FLOW)continue;const y=+k.split(',')[1];if(y>top)top=y}const g=camera.aspect<1?Math.pow(1/camera.aspect,.75):1,ty=Math.min(8,Math.max(0,top/2));const r=HALF/24;controls.target.set(0,ty,0);camera.position.set(27*g*r,ty+24*g*r,32*g*r)}
  else{controls.target.set(pl.x,pl.y+1.1,pl.z);camera.position.set(pl.x-Math.sin(pl.h)*7*f,pl.y+4.2*f,pl.z-Math.cos(pl.h)*7*f)}
  controls.update();need=true};
 function setMode(m){mode=m==='island'?'island':'player';const isl=mode==='island';
  controls.enablePan=isl;controls.touches={ONE:0,TWO:isl?2:3};controls.minDistance=isl?4:2.5;controls.maxDistance=isl?170:45;
  if(pRoot){pRoot.visible=!isl;pSh.visible=!isl}stick.x=stick.y=0;lift=0;home()}
 controls.addEventListener('change',()=>{if(mode==='island'){const t=controls.target,b=new Box3(new Vector3(-HALF,MINY+2,-HALF),new Vector3(HALF,MAXY-4,HALF));const c=t.clone().clamp(b.min,b.max);if(!c.equals(t)){camera.position.add(c.clone().sub(t));t.copy(c)}}need=true});

 // voxel ray walk from the camera through the touched point
 const ray=new Raycaster(),ndc=new Vector2();
 function pick(cx,cy){
  const r=cvs.getBoundingClientRect();ndc.set((cx-r.left)/r.width*2-1,-(cy-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera);
  const o=ray.ray.origin,d=ray.ray.direction;let x=Math.floor(o.x),y=Math.floor(o.y),z=Math.floor(o.z);
  const sx=Math.sign(d.x),sy=Math.sign(d.y),sz=Math.sign(d.z);
  const tdx=Math.abs(1/d.x),tdy=Math.abs(1/d.y),tdz=Math.abs(1/d.z);
  let tx=d.x?((sx>0?x+1-o.x:o.x-x)*tdx):Infinity,ty=d.y?((sy>0?y+1-o.y:o.y-y)*tdy):Infinity,tz=d.z?((sz>0?z+1-o.z:o.z-z)*tdz):Infinity;
  let n=[0,0,0];
  for(let i=0;i<400;i++){
   {const c=cell(x,y,z);if(c>=0&&c!==WATER)return{x,y,z,n}}
   if(tx<ty&&tx<tz){x+=sx;tx+=tdx;n=[-sx,0,0];if(tx>200)break}
   else if(ty<tz){y+=sy;ty+=tdy;n=[0,-sy,0];if(ty>200)break}
   else{z+=sz;tz+=tdz;n=[0,0,-sz];if(tz>200)break}
   if(y<MINY-1&&sy<=0)break;
  }
  return null;
 }
 let tool='place',type=0,dugTold=false;const undo=[];
 const count=()=>{let n=0;for(const t of map.values())if(t!==DUG&&t!==FLOW)n++;return n};
 function save(){onChange(encode(map),count())}
 function place(x,y,z,t,fromUndo){
  if(!inB(x,y,z)){onNotice(y>=MAXY?'That is as high as you can build.':y<=MINY?'That is the bottom of the island.':'That spot is past the edge of the island.');return false}
  const c=cell(x,y,z);if(c!==-1&&c!==WATER)return false;
  if(herd&&herd.occupied(x,y,z)){onNotice('An animal is standing there.');return false}
  if(chest&&chest.x===x&&chest.y===y&&chest.z===z){onNotice('A chest is there. Tap it to open it.');return false}
  if(mode==='player'&&inPlayer(x,y,z)){onNotice('That is where you are.');return false}
  const cost=(LOOKS[t]&&LOOKS[t].cost)||1,ok=onPlace(cost,t);if(ok==='quiet')return false;if(!ok){onNotice(cost>1?`A ${t===26?'fence':'block like this'} costs ${cost} blocks. Play a round to earn more.`:'Out of blocks. Play a round to earn more.');return false}
  map.set(K(x,y,z),t);if(y<0)U[gi(x,y,z)]=t;if(!fromUndo)undo.push({a:'add',x,y,z,t});sfx('place');build();flash(x,y,z);save();if(!fromUndo)rectCheck(x,y,z);return true}
  // a flat filled rectangle of blocks on one layer (for the daily array build): tell index.html its width and length
 function rectCheck(x,y,z){const T=map.get(K(x,y,z)),isB=(X,Z)=>map.get(K(X,y,Z))===T,seen=new Set([x+','+z]),q=[[x,z]];let x0=x,x1=x,z0=z,z1=z;
  for(let i=0;i<q.length;i++){if(q.length>400)return;const[a,b]=q[i];x0=Math.min(x0,a);x1=Math.max(x1,a);z0=Math.min(z0,b);z1=Math.max(z1,b);
   for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){const k=(a+dx)+','+(b+dz);if(!seen.has(k)&&isB(a+dx,b+dz)){seen.add(k);q.push([a+dx,b+dz])}}}
  const w=x1-x0+1,h=z1-z0+1;if(w>=2&&h>=2&&q.length===w*h){onRect(w,h,T);fx('sparkle',(x0+x1+1)/2,y+1.2,(z0+z1+1)/2,6)}}
 function remove(x,y,z,fromUndo){
  const t=map.get(K(x,y,z));if(t===undefined||t===DUG||t===FLOW)return false;
  if(natural0(x,y,z)){map.set(K(x,y,z),DUG);U[gi(x,y,z)]=DUG}else{map.delete(K(x,y,z));if(y<0)U[gi(x,y,z)]=-2}
  if(!fromUndo)undo.push({a:'del',x,y,z,t});onRemove(t);sfx('remove');build();flash(x,y,z);save();return true}
 // was this spot island ground before anything was dug or placed? (sea does not count)
 function natural0(x,y,z){if(y>=0||y<MINY)return false;const g=GROUND[gi(x,y,z)];return g>=0&&g!==WATER}
 function dig(x,y,z,fromUndo){
  if(!natural(x,y,z))return false;
  if(y<=MINY){onNotice('That is the bottom of the island.');return false}
  if(colKind(x,z)>=2){onNotice('The sea and its floor stay put.');return false}
  if(herd&&herd.occupied(x,y+1,z)){onNotice('An animal is standing there.');return false}
  map.set(K(x,y,z),DUG);U[gi(x,y,z)]=DUG;if(!fromUndo)undo.push({a:'dig',x,y,z});sfx('remove');build();flash(x,y,z);save();
  if(!dugTold&&!fromUndo){dugTold=true;onNotice('Dug out. Island ground is free, so no blocks come back for it.')}return true}
 function undig(x,y,z){if(map.get(K(x,y,z))!==DUG)return false;map.delete(K(x,y,z));U[gi(x,y,z)]=-2;sfx('place');build();flash(x,y,z);save();return true}
 function tap(cx,cy){const h=pick(cx,cy);
  if(pickChest(cx,cy)){askChest();return}
  const an=pickAnimal(cx,cy,h);if(an){petAnimal(an);return}
  if(!h)return;
  if(tool==='place')place(h.x+h.n[0],h.y+h.n[1],h.z+h.n[2],type);
  else if(natural(h.x,h.y,h.z))dig(h.x,h.y,h.z);
  else remove(h.x,h.y,h.z)}
 // a tap is a short touch that barely moves; drags turn the camera
 const ptr=new Map();let multi=false,down=null;
 const pd=e=>{ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size===1){multi=false;down={x:e.clientX,y:e.clientY,t:performance.now()}}else multi=true};
 const pu=e=>{const had=ptr.has(e.pointerId);ptr.delete(e.pointerId);if(!had||multi||!down){if(!ptr.size)multi=false;return}
  const moved=Math.hypot(e.clientX-down.x,e.clientY-down.y),dt=performance.now()-down.t;down=null;
  if(e.button>0)return;if(moved<10&&dt<600)tap(e.clientX,e.clientY)};
 const pc=e=>{ptr.delete(e.pointerId);if(!ptr.size){multi=false;down=null}};
 cvs.addEventListener('pointerdown',pd);addEventListener('pointerup',pu);addEventListener('pointercancel',pc);
 cvs.addEventListener('contextmenu',e=>e.preventDefault());

 const size=()=>{const w=el.clientWidth||1,h=el.clientHeight||1;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();need=true};
 /* ---------- animals ---------- */
 const aMat=new MeshBasicMaterial({vertexColors:true});
 const geo=G=>{const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(G.p),3));g.setAttribute('color',new BufferAttribute(new Float32Array(G.c),3));g.setIndex(new BufferAttribute(new Uint16Array(G.i),1));g.computeBoundingSphere();return g};
 const KG=ANIMALS.map((_,k)=>{const P=animalParts(k);return{body:geo(P.body),head:geo(P.head),hp:P.hp,legs:P.legs.map(l=>({g:geo(l.G),pivot:l.pivot}))}});
 const shGeo=(()=>{const p=[0,0,0],i=[];for(let j=0;j<=16;j++){const a=j/16*Math.PI*2;p.push(Math.cos(a)*.34,0,Math.sin(a)*.42)}for(let j=1;j<=16;j++)i.push(0,j+1,j);const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));g.setIndex(new BufferAttribute(new Uint16Array(i),1));return g})();
 const shMat=new MeshBasicMaterial({color:0x000000,transparent:true,opacity:.28,depthWrite:false});
 // little pictures for hearts, sparkles, splashes, grass bits and puffs, drawn in code
 const FX=['heart','sparkle','splash','grass','puff','food'],fxC=document.createElement('canvas');fxC.width=16*FX.length;fxC.height=16;{const c=fxC.getContext('2d'),px=(o,col,pts)=>{c.fillStyle=col;pts.forEach(([x,y,w=1,h=1])=>c.fillRect(o+x,y,w,h))};
  px(0,'#ff3d9a',[[3,3,4,2],[9,3,4,2],[2,5,12,3],[3,8,10,2],[5,10,6,2],[7,12,2,2]]);px(0,'#ffb3d6',[[4,4,2,2]]);
  px(16,'#ffe14a',[[7,1,2,14],[1,7,14,2],[5,5,6,6]]);px(16,'#ffffff',[[7,7,2,2]]);px(16,'#8ff3ff',[[3,3],[12,3],[3,12],[12,12]]);
  px(32,'#5fc2ff',[[7,2,2,2],[6,4,4,3],[5,7,6,4],[6,11,4,2]]);px(32,'#d8f5ff',[[6,7,1,2]]);
  px(48,'#46d97b',[[3,6,2,8],[7,3,2,11],[11,5,2,9]]);px(48,'#2f9e57',[[4,10,1,4],[8,9,1,5],[12,10,1,4]]);
  px(64,'#f4f1ff',[[4,6,8,6],[2,8,12,3],[6,4,4,2]]);px(64,'#c9c2ef',[[4,11,8,1]]);
  px(80,'#ffffff',[[2,2,12,12]]);px(80,'#c98a3a',[[3,9,10,4],[4,13,8,1]]);px(80,'#ffd23f',[[4,5,2,4],[7,4,2,5],[10,5,2,4]]);px(80,'#ff9f2e',[[5,8,6,2]])}
 const fxT=new CanvasTexture(fxC);fxT.magFilter=NearestFilter;fxT.minFilter=NearestFilter;fxT.generateMipmaps=false;fxT.colorSpace=SRGBColorSpace;
 const fxG=FX.map((_,i)=>{const u0=i/FX.length+.002,u1=(i+1)/FX.length-.002,g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0]),3));g.setAttribute('uv',new BufferAttribute(new Float32Array([u0,0,u1,0,u1,1,u0,1]),2));g.setIndex(new BufferAttribute(new Uint16Array([0,1,2,0,2,3]),1));return g});
 const parts=[];
 function fx(type,x,y,z,n=1){if(type==='spout'){for(let j=0;j<7;j++){fx('splash',x,y,z);const q=parts[parts.length-1];q.vy=2.6+Math.random()*1.2;q.s=.3}return}for(let j=0;j<n;j++){if(parts.length>60)parts.shift().m.removeFromParent();const m=new Mesh(fxG[FX.indexOf(type)],new MeshBasicMaterial({map:fxT,transparent:true,depthWrite:false}));
  m.position.set(x+(Math.random()-.5)*.5,y+Math.random()*.2,z+(Math.random()-.5)*.5);m.renderOrder=2;scene.add(m);
  parts.push({m,t:0,life:type==='puff'?.7:1.1,vy:type==='splash'?1.6:type==='grass'?.9:.7,g:type==='splash'||type==='grass'?3:0,s:type==='heart'?.32:.26})}}
 const meshes=new Map();
 function meshFor(a){let o=meshes.get(a.id);if(o)return o;const kg=KG[a.k],root=new Mesh(kg.body,aMat),head=new Mesh(kg.head,aMat);head.position.set(...kg.hp);root.add(head);
  const legs=kg.legs.map(l=>{const m=new Mesh(l.g,aMat);m.position.set(...l.pivot);root.add(m);return m});
  if(!ANIMALS[a.k].swim){const sh=new Mesh(shGeo,shMat);sh.position.y=.015;sh.renderOrder=1;root.add(sh);sh.scale.setScalar(a.k===3?1:a.k===4?.65:.9)}
  scene.add(root);o={root,head,legs,h:a.h};meshes.set(a.id,o);return o}
 const NAME=k=>ANIMALS[k].name;
 let followTold=0;
 const herd=createHerd({cell,natural,glow:()=>glows,saved:animals,since,lastEscape,now,kinds,unicornBoost:!!rainbow,player:()=>mode==='player'&&pl?{x:pl.x,y:pl.y,z:pl.z,fast:Math.hypot(pl.vx,pl.vy*0,pl.vz)>2.8}:null,onEvent(type,a){
  if(type==='follow'){sfx('pet',a.k);if(followTold++<2)onNotice(a.pen?`The ${NAME(a.k)} is following you around its pen.`:`The ${NAME(a.k)} is following you. Lead it into a pen and close it in.`);return}
  if(type==='greet'){sfx('pet',a.k);return}
  if(type==='babiesAway'){onNotice(a===1?'A baby animal was born while you were away!':`${a} baby animals were born while you were away!`);onAnimals(herd.save());return}
  if(type==='hungry'){onNotice(a?'Your animals are hungry. Tap Feed so they do not run off.':'Some of your animals are hungry. Tap Feed.');return}
  if(type==='fx'){const p=herd.pose(a.a),hh=ANIMALS[a.a.k].h;fx(a.type,p.x,p.y+(a.type==='grass'?.1:a.type==='splash'?.05:hh*.8),p.z,a.type==='heart'?3:1);return}
  const p=herd.pose(a);
  if(type==='spawn'||type==='leave')fx('puff',p.x,p.y+.3,p.z,3);
  if(type==='pen'){fx('heart',p.x,p.y+ANIMALS[a.k].h,p.z,4);sfx('unlock');onNotice(`You penned the ${NAME(a.k)}. It will stay in this world.`);onAnimals(herd.save())}
  if(type==='free'){onNotice(`The ${NAME(a.k)} can get out of its pen now.`);onAnimals(herd.save())}
  if(type==='baby'){fx('heart',p.x,p.y+.5,p.z,4);sfx('hatch');onNotice(`A baby ${NAME(a.k)} was born!`);onAnimals(herd.save())}
  if(type==='escape'){fx('puff',p.x,p.y+.3,p.z,2);onNotice(`The hungry ${NAME(a.k)} jumped the fence and ran off. Feed your animals to keep them.`);onEscape();onAnimals(herd.save())}}});
 let petTold=0;
 function petAnimal(a){if(mode==='player'){herd.lead(a);need=true;return}herd.tap(a);sfx('pet',a.k);if(isFarm(a.k)&&!a.pen&&petTold++<2)onNotice(`The ${NAME(a.k)} will wait here for a bit. Build a fence around it to keep it.`);need=true}
 const v3=new Vector3();
 function pickAnimal(cx,cy,h){const r=cvs.getBoundingClientRect();let best=null,bd=1e9;
  const hd=h?camera.position.distanceTo(v3.set(h.x+.5,h.y+.5,h.z+.5)):1e9;
  for(const a of herd.list){if(a.gone)continue;const p=herd.pose(a),hh=ANIMALS[a.k].h;
   v3.set(p.x,p.y+hh*.5,p.z);const d=camera.position.distanceTo(v3);if(d>hd+.8)continue;
   v3.project(camera);const sx=(v3.x+1)/2*r.width+r.left,sy=(1-v3.y)/2*r.height+r.top;if(v3.z>1)continue;
   v3.set(p.x,p.y+hh*.5+.55,p.z).project(camera);const rad=Math.max(24,Math.hypot((v3.x+1)/2*r.width+r.left-sx,(1-v3.y)/2*r.height+r.top-sy));
   const dd=Math.hypot(cx-sx,cy-sy);if(dd<rad&&dd<bd){bd=dd;best=a}}
  return best}
 let lastT=performance.now(),clock=0;
 function animate(){const now=performance.now(),dt=Math.min(.1,(now-lastT)/1000);lastT=now;clock+=dt;herd.update(dt);playerUpdate(dt);flowUpdate(dt);weatherUpdate(dt);chestUpdate(dt);
  const live=new Set();
  for(const a of herd.list){live.add(a.id);const o=meshFor(a),p=herd.pose(a);
   o.root.position.set(p.x,p.y+(p.moving?Math.abs(Math.sin(a.phase))*.045:0),p.z);
   let want=o.h;if(a.stay>0)want=Math.atan2(camera.position.x-p.x,camera.position.z-p.z);else if(a.follow>0&&!p.moving&&mode==='player')want=Math.atan2(pl.x-p.x,pl.z-p.z);else if(p.moving&&(p.dx||p.dz))want=Math.atan2(p.dx,p.dz);
   let d=want-o.h;d=Math.atan2(Math.sin(d),Math.cos(d));o.h+=d*Math.min(1,dt*7);o.root.rotation.y=o.h;
   if(a.k===6)o.legs[0].rotation.x=Math.sin(clock*1.6+a.id)*.28;
   else if(a.k===5)o.legs.forEach((m,i)=>m.rotation.y=Math.sin(clock*(p.moving?3:1.2)+(i<2?0:1.6))*(i%2?-.45:.45));
   else if(a.k===4)o.legs.forEach((m,i)=>m.rotation.z=(i?-1:1)*(p.moving?.35+Math.sin(a.phase)*.25:.12));
   else{const sw=p.moving?Math.sin(a.phase)*.55:0;o.legs.forEach((m,i)=>m.rotation.x=(i===0||i===3?sw:-sw))}
   o.root.rotation.z=a.k===4&&p.moving?Math.sin(a.phase*.5)*.12:0;
   o.head.rotation.x=a.act==='graze'&&!p.moving?.6+Math.sin(clock*9+a.id)*.07:a.stay>0?-.15:Math.sin(clock*.8+a.id)*.05;
   o.head.rotation.y=!p.moving&&a.stay<=0&&a.act!=='graze'?Math.sin(clock*.6+a.id*2)*.35:0;
   const s=(a.sc<1?a.sc*a.sc*(3-2*a.sc):1)*(.5+.5*p.g);o.root.scale.setScalar(Math.max(.001,s));o.head.scale.setScalar(1+.3*(1-p.g))}// babies are small with big heads
  for(const[id,o]of meshes)if(!live.has(id)){o.root.removeFromParent();meshes.delete(id)}
  for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.t+=dt;if(q.t>=q.life){q.m.removeFromParent();q.m.material.dispose();parts.splice(i,1);continue}
   q.vy-=q.g*dt;q.m.position.y+=q.vy*dt;q.m.quaternion.copy(camera.quaternion);q.m.scale.setScalar(q.s*(1+q.t*.4));q.m.material.opacity=Math.min(1,(q.life-q.t)*3)}
  if(herd.list.length||parts.length)need=true}

 /* ---------- the player ---------- */
 // The player's character. Flies by default; with gravity on she walks, jumps and swims. Blocks are solid to her, the sea is not.
 const R=.3,PH=1.4,pl={x:.5,y:0,z:.5,vx:0,vy:0,vz:0,h:0,ground:false,grav:!!gravity,phase:0,wet:false};
 const stick={x:0,y:0};let lift=0,jumpQ=false;
 const psolid=(x,y,z)=>{if(x<-HALF||x>=HALF||z<-HALF||z>=HALF||y>=MAXY+8)return true;const c=cell(x,y,z);return c>=0&&c!==WATER};
 function hits(px,py,pz){for(let x=Math.floor(px-R);x<=Math.floor(px+R-1e-6);x++)for(let y=Math.floor(py);y<=Math.floor(py+PH-1e-6);y++)for(let z=Math.floor(pz-R);z<=Math.floor(pz+R-1e-6);z++)if(psolid(x,y,z))return true;return false}
 function inPlayer(x,y,z){return x+1>pl.x-R&&x<pl.x+R&&z+1>pl.z-R&&z<pl.z+R&&y+1>pl.y&&y<pl.y+PH}
 function spawn(){for(let r=0;r<24;r++)for(let dx=-r;dx<=r;dx++)for(const dz of[r-Math.abs(dx),-(r-Math.abs(dx))]){const x=dx,z=dz+2;
   if(cell(x,0,z)===-1&&cell(x,1,z)===-1&&psolid(x,-1,z)){pl.x=x+.5;pl.y=0;pl.z=z+.5;pl.vx=pl.vy=pl.vz=0;return}}
  pl.x=.5;pl.z=.5;pl.y=MAXY}
 spawn();
 const PG=avatarParts(),pRoot=new Mesh(geo(PG.body),aMat),pHead=new Mesh(geo(PG.head),aMat);pHead.position.set(...PG.hp);pRoot.add(pHead);
 const pLimbs=PG.legs.map(l=>{const m=new Mesh(geo(l.G),aMat);m.position.set(...l.pivot);pRoot.add(m);return m});
 const pSh=new Mesh(shGeo,shMat);pSh.scale.setScalar(.75);pSh.renderOrder=1;scene.add(pRoot,pSh);
 const fwd=new Vector3(),bumps=new Map();
 function playerUpdate(dt){if(mode==='island')return;
  camera.getWorldDirection?camera.getWorldDirection(fwd):fwd.set(controls.target.x-camera.position.x,0,controls.target.z-camera.position.z);
  let wx=fwd.x,wz=fwd.z;const fl=Math.hypot(wx,wz)||1;wx/=fl;wz/=fl;
  const mx=(wx*stick.y-wz*stick.x),mz=(wz*stick.y+wx*stick.x),mag=Math.min(1,Math.hypot(stick.x,stick.y));
  pl.wet=cell(Math.floor(pl.x),Math.floor(pl.y+.4),Math.floor(pl.z))===WATER;
  const sp=pl.grav?(pl.wet?2.4:4.3):6.5,acc=Math.min(1,dt*10);
  pl.vx+=(mx*sp-pl.vx)*acc;pl.vz+=(mz*sp-pl.vz)*acc;
  if(pl.grav){
   if(pl.wet){pl.vy+=(-8*dt);pl.vy=Math.max(pl.vy,-1.6);if(lift>0||jumpQ)pl.vy=Math.min(3,pl.vy+14*dt)}
   else{pl.vy-=22*dt;pl.vy=Math.max(pl.vy,-20);if((jumpQ||lift>0)&&pl.ground)pl.vy=8}
  }else pl.vy+=(lift*5.5-pl.vy)*acc;
  jumpQ=false;
  const steps=Math.ceil(Math.max(Math.abs(pl.vx),Math.abs(pl.vy),Math.abs(pl.vz))*dt/.25)||1,sdt=dt/steps;pl.ground=false;
  for(let i=0;i<steps;i++){
   let nx=pl.x+pl.vx*sdt;if(!hits(nx,pl.y,pl.z))pl.x=nx;else{if(pl.grav&&!hits(nx,pl.y+1.05,pl.z)&&onFloor())pl.vy=8;pl.vx=0}
   let nz=pl.z+pl.vz*sdt;if(!hits(pl.x,pl.y,nz))pl.z=nz;else{if(pl.grav&&!hits(pl.x,pl.y+1.05,nz)&&onFloor())pl.vy=8;pl.vz=0}
   let ny=pl.y+pl.vy*sdt;if(!hits(pl.x,ny,pl.z))pl.y=ny;else{if(pl.vy<0){pl.ground=true;pl.y=Math.floor(ny)+1}else pl.y=Math.floor(ny+PH)-PH-.001;pl.vy=0}}
  if(!pl.ground&&pl.grav&&hits(pl.x,pl.y-.05,pl.z))pl.ground=true;
  for(const a of herd.list){if(a.gone||a.sw)continue;const q=herd.pose(a),ah=ANIMALS[a.k].h*(.5+.5*q.g),rr=R+(a.k===2?.36:a.k===3?.3:.3)*(.6+.4*q.g);
   if(pl.y>=q.y+ah-.05||pl.y+PH<=q.y)continue;let dx=pl.x-q.x,dz=pl.z-q.z,d=Math.hypot(dx,dz);if(d>=rr)continue;if(d<1e-4){dx=1;dz=0;d=1}
   const nx=q.x+dx/d*rr,nz=q.z+dz/d*rr;if(!hits(nx,pl.y,nz)){pl.x=nx;pl.z=nz}
   const t=bumps.get(a.id);if(t===undefined||clock-t>2.5){bumps.set(a.id,clock);if(a.follow<5)herd.lead(a)}}
  if(pl.y<MINY-6){spawn();home();onNotice('Back to the island!')}
  const hs=Math.hypot(pl.vx,pl.vz);if(hs>.3){const want=Math.atan2(pl.vx,pl.vz);let d=want-pl.h;d=Math.atan2(Math.sin(d),Math.cos(d));pl.h+=d*Math.min(1,dt*10)}
  pl.phase+=dt*hs*2.6;
  // pose
  const flying=!pl.grav&&!pl.ground,bob=flying?Math.sin(clock*2.2)*.06:0;
  pRoot.position.set(pl.x,pl.y+bob,pl.z);pRoot.rotation.y=pl.h;pRoot.rotation.x=flying?Math.min(.35,hs*.06):0;
  const sw=Math.sin(pl.phase)*Math.min(.7,hs*.18);
  if(flying){pLimbs[0].rotation.x=.35;pLimbs[1].rotation.x=.2;pLimbs[2].rotation.z=-.9;pLimbs[3].rotation.z=.9;pLimbs[2].rotation.x=pLimbs[3].rotation.x=0}
  else{pLimbs[0].rotation.x=sw;pLimbs[1].rotation.x=-sw;pLimbs[2].rotation.x=-sw;pLimbs[3].rotation.x=sw;pLimbs[2].rotation.z=pLimbs[3].rotation.z=0}
  pHead.rotation.y=hs<.3?Math.sin(clock*.7)*.2:0;
  // shadow on the floor below
  let sy=null;for(let y=Math.floor(pl.y);y>=MINY;y--){if(psolid(Math.floor(pl.x),y,Math.floor(pl.z))){sy=y+1;break}}
  pSh.visible=sy!==null&&pl.y-sy<12;if(pSh.visible)pSh.position.set(pl.x,sy+.02,pl.z);
  if(flying&&hs>1&&Math.random()<dt*6)fx('sparkle',pl.x,pl.y+.3,pl.z);
  // the camera follows: move it by as much as the player moved
  const t=controls.target,dx=pl.x-t.x,dy=pl.y+1.1-t.y,dz=pl.z-t.z;if(dx||dy||dz){camera.position.x+=dx;camera.position.y+=dy;camera.position.z+=dz;t.set(pl.x,pl.y+1.1,pl.z)}
  need=true}
 function onFloor(){return pl.ground||hits(pl.x,pl.y-.05,pl.z)}
 /* ---------- flowing water (gravity on) ---------- */
 // Water spreads from the sea, or from water that already flowed, into dug-out spaces next to it: down first, then sideways, never up.
 // It only fills dug-out island ground, so it stays below sea level and never pours off the island. It stays put when gravity is off.
 let flowT=0,flowQuiet=0;
 function flowStep(){const cand=[];
  for(const[k,t]of map){if(t!==DUG)continue;const[x,y,z]=k.split(',').map(Number);
   if(cell(x,y+1,z)===WATER||cell(x+1,y,z)===WATER||cell(x-1,y,z)===WATER||cell(x,y,z+1)===WATER||cell(x,y,z-1)===WATER)cand.push([x,y,z])}
  if(!cand.length)return false;cand.sort((a,b)=>a[1]-b[1]);
  for(const[x,y,z]of cand.slice(0,6)){map.set(K(x,y,z),FLOW);U[gi(x,y,z)]=FLOW;if(Math.random()<.4)fx('splash',x+.5,y+1,z+.5)}
  build();save();return true}
 function flowUpdate(dt){if(!pl.grav)return;if((flowT-=dt)>0)return;flowT=.25;if(flowQuiet>0){flowQuiet--;return}if(!flowStep())flowQuiet=4}

 /* ---------- mystery chests ---------- */
 // Now and then a glowing chest appears on the ground. Tapping or bumping it asks index.html for a fact (onChest);
 // index.html answers with chestResult(right): the lid flies open, or the chest poofs away.
 const CB=(G,x0,y0,z0,x1,y1,z1,col)=>{const c=lin3(col);for(const f of FACES){const base=G.p.length/3;f.v.forEach(v=>{G.p.push(x0+v[0]*(x1-x0),y0+v[1]*(y1-y0),z0+v[2]*(z1-z0));G.c.push(c[0]*f.s,c[1]*f.s,c[2]*f.s)});G.i.push(base,base+1,base+2,base,base+2,base+3)}};
 const lin3=h=>{const n=parseInt(h.slice(1),16);return[(n>>16)/255,(n>>8&255)/255,(n&255)/255].map(v=>Math.pow(v,2.2))};
 const chestBody={p:[],c:[],i:[]},chestLid={p:[],c:[],i:[]};
 CB(chestBody,-.36,0,-.26,.36,.42,.26,'#9a5b2e');CB(chestBody,-.38,.18,-.28,.38,.24,.28,'#ffd23f');CB(chestBody,-.06,.26,.25,.06,.4,.3,'#ffd23f');
 CB(chestLid,-.38,0,-.01,.38,.2,.54,'#b06a35');CB(chestLid,-.4,.06,-.03,.4,.12,.56,'#ffd23f');// lid hinged at the back edge
 const cMat=new MeshBasicMaterial({vertexColors:true}),cG1=new BufferGeometry(),cG2=new BufferGeometry();
 for(const[g,G]of[[cG1,chestBody],[cG2,chestLid]]){g.setAttribute('position',new BufferAttribute(new Float32Array(G.p),3));g.setAttribute('color',new BufferAttribute(new Float32Array(G.c),3));g.setIndex(new BufferAttribute(new Uint16Array(G.i),1))}
 const chestM=new Mesh(cG1,cMat),lidM=new Mesh(cG2,cMat);lidM.position.set(0,.42,-.27);chestM.add(lidM);chestM.visible=false;scene.add(chestM);
 let chest=null,chestT=40+Math.random()*40,forceChest=false;
 function chestSpot(){const c=mode==='player'?[pl.x,pl.z]:[0,0];for(let t=0;t<60;t++){const r=mode==='player'?4+Math.random()*10:Math.random()*22,a=Math.random()*Math.PI*2,x=Math.floor(c[0]+Math.cos(a)*r),z=Math.floor(c[1]+Math.sin(a)*r);
   if(x<-HALF+2||x>=HALF-2||z<-HALF+2||z>=HALF-2||colKind(x,z)>1)continue;let y=null;for(let yy=MAXY-2;yy>MINY;yy--){const c0=cell(x,yy,z);if(c0===-1&&cell(x,yy-1,z)>=0&&cell(x,yy-1,z)!==WATER){y=yy;break}}
   if(y===null||cell(x,y+1,z)!==-1||herd.occupied(x,y,z)||(mode==='player'&&inPlayer(x,y,z)))continue;return[x,y,z]}return null}
 function chestUpdate(dt){
  if(!chest){if((chestT-=dt)<=0){chestT=20;if(forceChest||chestOK()){forceChest=false;const p=chestSpot();if(p){chest={x:p[0],y:p[1],z:p[2],state:'wait',t:0};chestM.position.set(p[0]+.5,p[1],p[2]+.5);chestM.rotation.y=Math.random()*Math.PI*2;lidM.rotation.x=0;chestM.scale.setScalar(.01);chestM.visible=true;fx('puff',p[0]+.5,p[1]+.4,p[2]+.5,3);sfx('unlock')}}}return}
  chest.t+=dt;const c=chest;
  if(c.state==='wait'||c.state==='ask'){chestM.scale.setScalar(Math.min(1,c.t*2.5));chestM.position.y=c.y+Math.abs(Math.sin(clock*2.2))*.05;if(Math.random()<dt*4)fx('sparkle',c.x+.5,c.y+.7,c.z+.5);
   if(c.state==='wait'&&c.t>180){chestM.visible=false;chest=null;chestT=120;return}// gone if not opened in 3 minutes
   if(cell(c.x,c.y,c.z)!==-1||cell(c.x,c.y-1,c.z)<0){chestM.visible=false;chest=null;chestT=30;return}
   if(c.cool>0)c.cool-=dt;
   if(c.state==='wait'&&!(c.cool>0)&&mode==='player'&&Math.hypot(pl.x-c.x-.5,pl.z-c.z-.5)<.85&&Math.abs(pl.y-c.y)<1.2)askChest()}
  else if(c.state==='open'){lidM.rotation.x=Math.max(-1.9,lidM.rotation.x-dt*6);if(c.t<.6&&Math.random()<dt*25)fx(Math.random()<.5?'sparkle':'heart',c.x+.5,c.y+.6,c.z+.5);if(c.t>2.2){chestM.scale.setScalar(Math.max(.01,1-(c.t-2.2)*3));if(c.t>2.6){chestM.visible=false;chest=null;chestT=180+Math.random()*120}}}
  else if(c.state==='shut'){chestM.scale.setScalar(Math.max(.01,1-c.t*2));if(c.t>.5){fx('puff',c.x+.5,c.y+.4,c.z+.5,3);chestM.visible=false;chest=null;chestT=150+Math.random()*90}}
  need=true}
 function askChest(){if(!chest||chest.state!=='wait')return;chest.state='ask';onChest()}
 function pickChest(cx,cy){if(!chest||chest.state!=='wait')return false;const r=cvs.getBoundingClientRect();v3.set(chest.x+.5,chest.y+.3,chest.z+.5).project(camera);if(v3.z>1)return false;
  const sx=(v3.x+1)/2*r.width+r.left,sy=(1-v3.y)/2*r.height+r.top;v3.set(chest.x+.5,chest.y+.9,chest.z+.5).project(camera);const rad=Math.max(28,Math.abs((1-v3.y)/2*r.height+r.top-sy)*1.2);
  return Math.hypot(cx-sx,cy-sy)<rad}
 /* ---------- rainbow (a perfect round today) ---------- */
 const rbG=new BufferGeometry(),RB=['#ff4d6d','#ff9f2e','#ffe14a','#5fd36b','#4aa8ff','#6a5cff','#b56bff'];
 {const P=[],C=[],I=[];const R0=HALF*1.6,seg=48;RB.forEach((h,b)=>{const c=lin3(h),r0=R0+b*1.6,r1=r0+1.6,base=P.length/3;for(let i=0;i<=seg;i++){const a=i/seg*Math.PI,ca=Math.cos(a),sa=Math.sin(a);P.push(ca*r0,sa*r0,0,ca*r1,sa*r1,0);C.push(...c,...c)}for(let i=0;i<seg;i++){const q=base+i*2;I.push(q,q+2,q+1,q+1,q+2,q+3)}});
  rbG.setAttribute('position',new BufferAttribute(new Float32Array(P),3));rbG.setAttribute('color',new BufferAttribute(new Float32Array(C),3));rbG.setIndex(new BufferAttribute(new Uint16Array(I),1))}
 const rbM=new Mesh(rbG,new MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.5,depthWrite:false,side:DoubleSide}));rbM.position.set(-HALF*1.2,-6,-HALF*1.2);rbM.rotation.y=Math.PI/4;rbM.visible=!!rainbow;rbM.renderOrder=-1;scene.add(rbM);

 /* ---------- light and weather ---------- */
 // light: [r,g,b] multiplier for everything in the world (1,1,1 is the normal bright look). weather: 'rain', 'snow' or ''.
 // amount 0..1. storm adds lightning flashes. Rain and snow fall around the camera, drawn as short lines.
 let env={light:[1,1,1],weather:'',amount:0,storm:false},flashT=0,nextFlash=6;
 const ND=420,dropP=new Float32Array(ND*6),dropV=new Float32Array(ND),dropG=new BufferGeometry();dropG.setAttribute('position',new BufferAttribute(dropP,3));
 const dropM=new LineBasicMaterial({color:0xbfe3ff,transparent:true,opacity:.6}),drops=new LineSegments(dropG,dropM);drops.visible=false;drops.frustumCulled=false;scene.add(drops);
 const resetDrop=(i,top)=>{const t=controls.target,j=i*6,x=t.x+(Math.random()-.5)*30,z=t.z+(Math.random()-.5)*30,y=t.y+(top?14:Math.random()*16)-2;dropP[j]=dropP[j+3]=x;dropP[j+2]=dropP[j+5]=z;dropP[j+1]=y;dropV[i]=.6+Math.random()*.4};
 for(let i=0;i<ND;i++)resetDrop(i,false);
 const allMats=()=>[solidMat,seeMat,aMat,...Object.values(anims).map(a=>a.mesh.material)];
 function applyLight(boost=0){const[r,g,b]=env.light;for(const m of allMats())m.color.setRGB(Math.min(1.6,r+boost),Math.min(1.6,g+boost),Math.min(1.6,b+boost));need=true}
 function setEnv(e){env={...env,...e};applyLight();drops.visible=!!env.weather&&env.amount>0;const snow=env.weather==='snow';dropM.color.setRGB(snow?1:.75,snow?1:.88,1);dropM.opacity=snow?.9:.55}
 function weatherUpdate(dt){if(!drops.visible)return;const snow=env.weather==='snow',n=Math.round(ND*Math.min(1,.25+env.amount)),fall=snow?1.6:14,len=snow?.09:.7,t=controls.target;
  for(let i=0;i<ND;i++){const j=i*6;if(i>=n){dropP[j+1]=dropP[j+4]=-999;continue}if(dropP[j+1]<-500)resetDrop(i,true);
   dropP[j+1]-=fall*dropV[i]*dt;if(snow){const w=Math.sin(clock*1.3+i)*.4*dt;dropP[j]+=w;dropP[j+2]+=w*.6}
   dropP[j+3]=dropP[j]+(snow?.03:0);dropP[j+5]=dropP[j+2];dropP[j+4]=dropP[j+1]+len;
   if(dropP[j+1]<t.y-4||Math.abs(dropP[j]-t.x)>16||Math.abs(dropP[j+2]-t.z)>16)resetDrop(i,true)}
  dropG.attributes.position.needsUpdate=true;
  if(env.storm){if(flashT>0){flashT-=dt;applyLight(flashT>0?.9:0)}else if((nextFlash-=dt)<=0){nextFlash=7+Math.random()*14;flashT=.12;onNotice&&sfx('storm')}}
  need=true}

 const ro=new ResizeObserver(size);ro.observe(el);size();setMode(mode);
 function loop(){if(!alive)return;raf=requestAnimationFrame(loop);if(document.hidden){lastT=performance.now();return}controls.update();animate();
  if(mark.visible){const a=(performance.now()-markT)/600;if(a>=1)mark.visible=false;else mark.material.opacity=.9*(1-a);need=true}
  if(animOn){const now=performance.now();if(now-animT>=66){animT=now;for(const n in anims){const a=anims[n];if(!a.mesh.geometry.index||!a.mesh.geometry.index.count)continue;try{ANIM[n](a.ctx,now/1000);a.tex.needsUpdate=true}catch(e){}}need=true}}
  if(need){need=false;renderer.render(scene,camera)}}
 build();loop();
 return{
  setTool(t){tool=t},setType(t){type=t},count,
  // player controls: stick x right, y forward (-1..1); lift 1 up or jump, -1 down; gravity on walks, off flies
  stick(x,y){stick.x=x;stick.y=y},lift(v){lift=v},jump(){jumpQ=true},view(m){if(m===undefined)return mode;setMode(m);return mode},setEnv,
  chestResult(right){if(!chest||chest.state!=='ask')return;if(right===null){chest.state='wait';chest.cool=4;return}chest.state=right?'open':'shut';chest.t=0;sfx(right?'win':'remove')},// null: not now
  // a baby animal comes out of the chest and follows her
  chestBaby(k){const c=chest||{x:pl.x,z:pl.z};return!!herd.baby(k,c.x+.5,c.z+.5)},
  rainbow(on){rbM.visible=!!on;need=true},chestNow(){if(!chest){chestT=0;forceChest=true}},_chest:()=>chest,_spawnChest(){chestT=0},gravity(on){if(on===undefined)return pl.grav;pl.grav=!!on;pl.vy=0;flowT=0;flowQuiet=0;return pl.grav},_pl:pl,animals:()=>herd.save(),pens:()=>herd.pens(),feed(n){const r=herd.feed(n);if(r.fed){sfx('pet',0);onAnimals(herd.save())}need=true;return r},
  undo(){const u=undo.pop();if(!u)return false;if(u.a==='dig')undig(u.x,u.y,u.z);else if(u.a==='add')remove(u.x,u.y,u.z,true);else if(!place(u.x,u.y,u.z,u.t,true))undo.push(u);return true},
  canUndo:()=>undo.length>0,
  recenter:home,
  snapshot(){try{renderer.render(scene,camera);const c=document.createElement('canvas');c.width=192;c.height=120;const x=c.getContext('2d');const s=cvs,ar=s.width/s.height,w=ar>1.6?s.height*1.6:s.width,h=w/1.6;x.fillStyle='#1d1546';x.fillRect(0,0,192,120);x.drawImage(s,(s.width-w)/2,(s.height-h)/2,w,h,0,0,192,120);return c.toDataURL('image/jpeg',.7)}catch(e){return''}},
  dispose(){alive=false;cancelAnimationFrame(raf);ro.disconnect();controls.dispose();removeEventListener('pointerup',pu);removeEventListener('pointercancel',pc);solid.geometry.dispose();see.geometry.dispose();tex.dispose();for(const n in anims){const a=anims[n];a.mesh.geometry.dispose();a.mesh.material.dispose();a.tex.dispose()}pRoot.geometry.dispose();dropG.dispose();cG1.dispose();cG2.dispose();cMat.dispose();rbG.dispose();rbM.material.dispose();dropM.dispose();pHead.geometry.dispose();pLimbs.forEach(m=>m.geometry.dispose());KG.forEach(k=>{k.body.dispose();k.head.dispose();k.legs.forEach(l=>l.g.dispose())});shGeo.dispose();shMat.dispose();aMat.dispose();fxG.forEach(g=>g.dispose());fxT.dispose();parts.forEach(q=>q.m.material.dispose());renderer.dispose();try{renderer.forceContextLoss()}catch(e){}cvs.remove()},
  _pick:pick,_tap:tap,_cam:camera,_controls:controls,_herd:herd,_cell:cell,_animate:animate,
 };
}
