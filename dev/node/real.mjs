const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const mkP=(name)=>new Proxy(function(){},{get:(t,k)=>{if(k===Symbol.toPrimitive)return()=>1;if(k==='then')return undefined;return mkP(name+'.'+String(k))},apply:()=>mkP(name+'()')});
const CONST={VERSION:0x1F02,SHADING_LANGUAGE_VERSION:0x8B8C,VENDOR:0x1F00,RENDERER:0x1F01,VIEWPORT:0x0BA2,SCISSOR_BOX:0x0C10,COMPILE_STATUS:0x8B81,LINK_STATUS:0x8B82,ACTIVE_UNIFORMS:0x8B86,ACTIVE_ATTRIBUTES:0x8B89};
const gl=new Proxy({},{get:(t,k)=>{
 if(k==='getParameter')return p=>p===0x1F02?'WebGL 2.0':p===0x8B8C?'WebGL GLSL ES 3.00':p===0x1F00?'stub':p===0x1F01?'stub':(p===0x0BA2||p===0x0C10)?new Int32Array([0,0,400,600]):16;
 if(k==='getExtension')return n=>({});if(k==='getSupportedExtensions')return()=>[];
 if(k==='getShaderPrecisionFormat')return()=>({precision:23,rangeMin:127,rangeMax:127});
 if(k==='getContextAttributes')return()=>({alpha:true,antialias:false,depth:true,stencil:false,premultipliedAlpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
 if(k==='getShaderParameter'||k==='getProgramParameter')return(o,p)=>p===0x8B86||p===0x8B89?0:true;
 if(k==='getProgramInfoLog'||k==='getShaderInfoLog')return()=>'';if(k==='getShaderSource')return()=>'';
 if(k==='isContextLost')return()=>false;if(k==='getError')return()=>0;
 if(k==='canvas')return canvas;if(k==='drawingBufferWidth')return 400;if(k==='drawingBufferHeight')return 600;
 if(typeof k==='string'&&/^[A-Z_0-9]+$/.test(k))return CONST[k]??(1000+[...k].reduce((h,c)=>h*31+c.charCodeAt(0)&0xffff,7));
 return(...a)=>({})}});
const ctx2d=new Proxy({},{get:(t,k)=>k in t?t[k]:()=>({}),set:(t,k,v)=>{t[k]=v;return true}});
const canvas={width:300,height:150,style:{},getContext:(t)=>t==='2d'?ctx2d:gl,toDataURL:()=>'data:x',addEventListener(){},removeEventListener(){},getBoundingClientRect:()=>({left:0,top:0,width:400,height:600}),remove(){},setAttribute(){},ownerDocument:{addEventListener(){},removeEventListener(){},defaultView:{addEventListener(){},removeEventListener(){}}},setPointerCapture(){},releasePointerCapture(){},getRootNode(){return{}}};
globalThis.document={createElement:()=>({...canvas,getContext:canvas.getContext,style:{}}),createElementNS:()=>canvas,hidden:false};
globalThis.window=globalThis;globalThis.devicePixelRatio=2;globalThis.addEventListener=()=>{};globalThis.removeEventListener=()=>{};
globalThis.ResizeObserver=class{observe(){}disconnect(){}};let rafs=[];globalThis.requestAnimationFrame=f=>{rafs.push(f);return 1};globalThis.cancelAnimationFrame=()=>{};
globalThis.self=globalThis;
const el={clientWidth:400,clientHeight:600,appendChild(){},ownerDocument:globalThis.document};
let errs=[];
try{
 const m=await import('./builder.js?v=w10');const notes=[];
 const b=m.createBuilder(el,{blocks:'AAfDQDQZ',animals:[[0,3,0,3]],onPlace:()=>true,onRemove(){},onChange(){},onNotice:t=>notes.push(t),onAnimals(){},sfx(){}});
 ok(b.count()===2,'real bundle: builder opens a v1 world with 2 blocks');
 for(let i=0;i<200;i++){const r=rafs;rafs=[];r.forEach(f=>{try{f(i*50)}catch(e){errs.push(e.stack)}})}
 ok(errs.length===0,'real bundle: 200 frames with animals run without errors'+(errs[0]?': '+errs[0].slice(0,400):''));
 ok(b._herd.list.length>=1,'herd has '+b._herd.list.length+' animals, meshes in scene');
 const p=b._pick(200,300);ok(true,'pick ran: '+JSON.stringify(p));
 b._tap(200,300);ok(true,'tap ran, notes: '+notes.join(' | '));
 ok(typeof b.snapshot()==='string','snapshot ran');b.dispose();ok(true,'dispose ran');
}catch(e){ok(false,'threw: '+(e.stack||e).toString().slice(0,800))}
