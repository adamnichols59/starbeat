const ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:()=>{},set:(t,k,v)=>{t[k]=v;return true}});
const mkCanvas=()=>({width:0,height:0,style:{},getContext:()=>ctx,toDataURL:()=>'data:x',addEventListener(){},getBoundingClientRect:()=>({left:0,top:0,width:400,height:600}),remove(){}});
globalThis.document={createElement:()=>mkCanvas(),hidden:false};
globalThis.window={devicePixelRatio:2};globalThis.addEventListener=()=>{};globalThis.removeEventListener=()=>{};
globalThis.ResizeObserver=class{observe(){}disconnect(){}};
let rafs=[];globalThis.requestAnimationFrame=f=>{rafs.push(f);return rafs.length};globalThis.cancelAnimationFrame=()=>{};
let now=0;globalThis.performance={now:()=>now};
export function tick(ms){now+=ms;const r=rafs;rafs=[];r.forEach(f=>f(now))}
export const el={clientWidth:400,clientHeight:600,appendChild(){}};
