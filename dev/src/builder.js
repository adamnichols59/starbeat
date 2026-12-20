// Starbeat block builder: 3D world renderer and touch controls.
// Loaded only when a world is opened. All art is drawn here in code.
import {WebGLRenderer,Scene,PerspectiveCamera,BufferGeometry,BufferAttribute,Mesh,MeshBasicMaterial,CanvasTexture,NearestFilter,SRGBColorSpace,Raycaster,Vector2,Vector3,Box3,LineSegments,EdgesGeometry,BoxGeometry,LineBasicMaterial,DoubleSide} from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';

import {HALF,MAXY,K,decode,encode,LOOKS,GROUND_LOOK,getAtlas,TS,ANIM} from './blocks.js';
const inB=(x,y,z)=>x>=-HALF&&x<HALF&&z>=-HALF&&z<HALF&&y>=0&&y<MAXY;

/* ---------- island ground (fixed, not counted) ---------- */
function ground(x,y,z){
 if(y===-1)return x>=-HALF&&x<HALF&&z>=-HALF&&z<HALF?100:-1;
 if(y===-2)return x>=-HALF+1&&x<HALF-1&&z>=-HALF+1&&z<HALF-1?1:-1;
 if(y===-3)return x>=-HALF+3&&x<HALF-3&&z>=-HALF+3&&z<HALF-3?2:-1;
 return -1;
}

/* ---------- mesher ---------- */
const FACES=[ // normal, 4 corners (ccw from outside), shade, tile slot (0 top,1 side,2 bottom)
 {n:[0,1,0],v:[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],s:1,slot:0},
 {n:[0,-1,0],v:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],s:.45,slot:2},
 {n:[1,0,0],v:[[1,0,1],[1,0,0],[1,1,0],[1,1,1]],s:.78,slot:1},
 {n:[-1,0,0],v:[[0,0,0],[0,0,1],[0,1,1],[0,1,0]],s:.78,slot:1},
 {n:[0,0,1],v:[[0,0,1],[1,0,1],[1,1,1],[0,1,1]],s:.62,slot:1},
 {n:[0,0,-1],v:[[1,0,0],[0,0,0],[0,1,0],[1,1,0]],s:.62,slot:1}];

export function createBuilder(el,{blocks,onPlace,onRemove,onChange,onNotice,sfx}){
 const map=decode(blocks);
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
 const cell=(x,y,z)=>{if(y<0)return ground(x,y,z);const t=map.get(K(x,y,z));return t===undefined?-1:t};
 function build(){
  const A={p:[],u:[],c:[],i:[]},B={p:[],u:[],c:[],i:[]};
  for(const n in anims)anims[n].D={p:[],u:[],c:[],i:[]};
  const emit=(x,y,z,t)=>{const L=t===100?GROUND_LOOK:LOOKS[t]||LOOKS[0];
   for(const f of FACES){const nt=cell(x+f.n[0],y+f.n[1],z+f.n[2]);
    if(nt>=0){const NL=LOOKS[nt]||LOOKS[0];if(!NL.see||nt===t)continue}
    const an=L.anim&&anims[L.anim],D=an?an.D:L.see?B:A,base=D.p.length/3,name=L.t[Math.min(f.slot,L.t.length-1)],[tx,ty]=ATLAS.pos[name];
    const u0=an?0:(tx+.02)/AW,u1=an?1:(tx+TS-.02)/AW,v0=an?0:1-(ty+TS-.02)/AH,v1=an?1:1-(ty+.02)/AH,s=L.glow?1:f.s;
    const uv=f.slot===1?[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]:[[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
    f.v.forEach((v,j)=>{D.p.push(x+v[0],y+v[1],z+v[2]);D.u.push(...uv[j]);D.c.push(s,s,s)});
    D.i.push(base,base+1,base+2,base,base+2,base+3)}};
  for(let y=-3;y<0;y++)for(let x=-HALF;x<HALF;x++)for(let z=-HALF;z<HALF;z++){const t=ground(x,y,z);if(t>=0)emit(x,y,z,t)}
  for(const[k,t]of map){const[x,y,z]=k.split(',').map(Number);emit(x,y,z,t)}
  const put=(mesh,D)=>{const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(D.p),3));g.setAttribute('uv',new BufferAttribute(new Float32Array(D.u),2));g.setAttribute('color',new BufferAttribute(new Float32Array(D.c),3));g.setIndex(D.p.length/3>65535?new BufferAttribute(new Uint32Array(D.i),1):new BufferAttribute(new Uint16Array(D.i),1));g.computeBoundingSphere();mesh.geometry.dispose();mesh.geometry=g};
  put(solid,A);put(see,B);animOn=false;for(const n in anims){put(anims[n].mesh,anims[n].D);if(anims[n].D.i.length)animOn=true;anims[n].D=null}need=true;
 }
 // outline that marks the block just touched
 const mark=new LineSegments(new EdgesGeometry(new BoxGeometry(1.02,1.02,1.02)),new LineBasicMaterial({color:0xffffff,transparent:true,opacity:.9}));mark.visible=false;scene.add(mark);
 let markT=0;
 function flash(x,y,z){mark.position.set(x+.5,y+.5,z+.5);mark.visible=true;markT=performance.now();need=true}

 const controls=new OrbitControls(camera,cvs);
 controls.enableDamping=true;controls.dampingFactor=.12;controls.minDistance=5;controls.maxDistance=90;controls.maxPolarAngle=1.48;controls.rotateSpeed=.8;controls.zoomSpeed=1.1;
 controls.touches={ONE:0,TWO:2};// ROTATE, DOLLY_PAN
 const home=()=>{let top=0;for(const k of map.keys()){const y=+k.split(',')[1];if(y>top)top=y}const f=camera.aspect<1?Math.pow(1/camera.aspect,.75):1,ty=Math.min(8,top/2);controls.target.set(0,ty,0);camera.position.set(20*f,ty+18*f,24*f);controls.update();need=true};
 controls.addEventListener('change',()=>{const t=controls.target,b=new Box3(new Vector3(-HALF,0,-HALF),new Vector3(HALF,MAXY-4,HALF));const c=t.clone().clamp(b.min,b.max);if(!c.equals(t)){camera.position.add(c.clone().sub(t));t.copy(c)}need=true});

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
   if(cell(x,y,z)>=0)return{x,y,z,n};
   if(tx<ty&&tx<tz){x+=sx;tx+=tdx;n=[-sx,0,0];if(tx>200)break}
   else if(ty<tz){y+=sy;ty+=tdy;n=[0,-sy,0];if(ty>200)break}
   else{z+=sz;tz+=tdz;n=[0,0,-sz];if(tz>200)break}
   if(y<-4&&sy<=0)break;
  }
  return null;
 }
 let tool='place',type=0;const undo=[];
 function save(){onChange(encode(map),map.size)}
 function place(x,y,z,t,fromUndo){
  if(!inB(x,y,z)){onNotice(y>=MAXY?'That is as high as you can build.':'That spot is past the edge of the island.');return false}
  if(map.has(K(x,y,z)))return false;
  if(!onPlace()){onNotice('Out of blocks. Play a round to earn more.');return false}
  map.set(K(x,y,z),t);if(!fromUndo)undo.push({a:'add',x,y,z,t});sfx('place');build();flash(x,y,z);save();return true}
 function remove(x,y,z,fromUndo){
  const t=map.get(K(x,y,z));if(t===undefined)return false;
  map.delete(K(x,y,z));if(!fromUndo)undo.push({a:'del',x,y,z,t});onRemove(t);sfx('remove');build();flash(x,y,z);save();return true}
 function tap(cx,cy){const h=pick(cx,cy);if(!h)return;
  if(tool==='place')place(h.x+h.n[0],h.y+h.n[1],h.z+h.n[2],type);
  else if(h.y<0)onNotice('The island itself stays. Tap a block you placed.');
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
 const ro=new ResizeObserver(size);ro.observe(el);size();home();
 function loop(){if(!alive)return;raf=requestAnimationFrame(loop);if(document.hidden)return;controls.update();
  if(mark.visible){const a=(performance.now()-markT)/600;if(a>=1)mark.visible=false;else mark.material.opacity=.9*(1-a);need=true}
  if(animOn){const now=performance.now();if(now-animT>=66){animT=now;for(const n in anims){const a=anims[n];if(!a.mesh.geometry.index||!a.mesh.geometry.index.count)continue;try{ANIM[n](a.ctx,now/1000);a.tex.needsUpdate=true}catch(e){}}need=true}}
  if(need){need=false;renderer.render(scene,camera)}}
 build();loop();
 return{
  setTool(t){tool=t},setType(t){type=t},count:()=>map.size,
  undo(){const u=undo.pop();if(!u)return false;if(u.a==='add')remove(u.x,u.y,u.z,true);else if(!place(u.x,u.y,u.z,u.t,true))undo.push(u);return true},
  canUndo:()=>undo.length>0,
  recenter:home,
  snapshot(){try{renderer.render(scene,camera);const c=document.createElement('canvas');c.width=192;c.height=120;const x=c.getContext('2d');const s=cvs,ar=s.width/s.height,w=ar>1.6?s.height*1.6:s.width,h=w/1.6;x.fillStyle='#1d1546';x.fillRect(0,0,192,120);x.drawImage(s,(s.width-w)/2,(s.height-h)/2,w,h,0,0,192,120);return c.toDataURL('image/jpeg',.7)}catch(e){return''}},
  dispose(){alive=false;cancelAnimationFrame(raf);ro.disconnect();controls.dispose();removeEventListener('pointerup',pu);removeEventListener('pointercancel',pc);solid.geometry.dispose();see.geometry.dispose();tex.dispose();for(const n in anims){const a=anims[n];a.mesh.geometry.dispose();a.mesh.material.dispose();a.tex.dispose()}renderer.dispose();try{renderer.forceContextLoss()}catch(e){}cvs.remove()},
  _pick:pick,_tap:tap,_cam:camera,_controls:controls,
 };
}
