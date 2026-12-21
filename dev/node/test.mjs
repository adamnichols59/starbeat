import {tick,el} from './dom.mjs';
import {Vector3} from './three-stub.mjs';
let seed=+(process.env.SEED||7);Math.random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
let aimFrom=[0.5,20,0.5],aimTo=[0.5,0,0.5];
globalThis.__ray=(ray,ndc,cam)=>{ray.origin.set(...aimFrom);ray.direction.set(aimTo[0]-aimFrom[0],aimTo[1]-aimFrom[1],aimTo[2]-aimFrom[2]).normalize()};
const B=await import('./blocks.mjs');const {createBuilder}=await import('./builder.mjs');
// a v1 world: block at x=-16,y=0,z=15 (old corner) and x=0,y=3,z=0
const AL='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const v1=AL[0]+AL[0]+AL[31]+AL[3]+AL[16]+AL[3]+AL[16]+AL[25];
let bank=10,lastD=null,notes=[],saves=[];const sounds=[];
const mk=(d,animals)=>createBuilder(el,{blocks:d,animals,onPlace:()=>bank>0?(bank--,true):false,onRemove:()=>bank++,onChange:(d,n)=>{lastD=d;},onNotice:t=>notes.push(t),onAnimals:a=>saves.push(a),sfx:s=>sounds.push(s)});
let b=mk(v1);
ok(b.count()===2,'v1 world opens with its 2 blocks');
const c=b._cell;ok(c(-16,0,15)===3&&c(0,3,0)===25,'v1 blocks keep their spots in the bigger island');
ok(c(0,-1,0)===100&&c(0,-4,0)===1&&c(0,-8,0)===2,'ground is meadow, dirt then stone, 8 deep');
ok(c(-24,-1,-24)===100&&c(-24,-8,-24)===-1,'island reaches x,z -24 and narrows underneath');
ok(c(23,-1,23)===B.WATER,'sea in the far corner');
// tap at the middle: place on top of meadow
aimFrom=[5.5,20,5.5];aimTo=[5.5,-0.5,5.5];b._tap(10,10);
ok(c(5,0,5)===0&&bank===9,'place on the meadow costs a block');
b.setTool('remove');b._tap(10,10);ok(c(5,0,5)===-1&&bank===10,'remove gives the block back');
b._tap(10,10);ok(c(5,-1,5)===-1&&bank===10&&notes.some(n=>/Dug out/.test(n)),'remove on the meadow digs it, no blocks change');
b._tap(10,10);ok(c(5,-2,5)===-1,'dig deeper');
for(let i=0;i<6;i++)b._tap(10,10);ok(c(5,-7,5)===-1&&c(5,-8,5)===2,'dig down to the bottom layer, which stays: '+notes.at(-1));
ok(b.count()===2,'digs are not counted as blocks');
b.setTool('place');b.setType(4);b._tap(10,10);ok(c(5,-7,5)===4&&bank===9,'place a block at the bottom of the hole');
b.setTool('remove');b._tap(10,10);ok(c(5,-7,5)===-1&&bank===10,'remove it, the hole stays dug');
ok(b.undo()&&c(5,-7,5)===4,'undo puts the block back');ok(b.undo()&&c(5,-7,5)===-1,'undo again');ok(b.undo()&&b.undo()&&c(5,-7,5)===2&&c(5,-6,5)===1+1&&c(5,-5,5)===-1,'undo two digs');
// save round trip
const d=lastD;ok(d.startsWith(B.HDR),'saved in v2 format');const m=B.decode(d);ok([...m.values()].filter(t=>t===B.DUG).length===5&&B.countBlocks(d)===2,'5 digs and 2 blocks in the save');
// water: aim at the sea, ray passes water to sea floor
const sx=21,sz=22,bed=[...Array(8)].map((_,i)=>-1-i).find(y=>c(sx,y,sz)!==B.WATER);
aimFrom=[sx+.5,20,sz+.5];aimTo=[sx+.5,-6,sz+.5];b.setTool('place');b.setType(3);b._tap(10,10);
ok(c(sx,bed+1,sz)===3,'tapping the sea builds on the sea floor at y='+(bed+1));
b.setTool('remove');b._tap(10,10);ok(c(sx,bed+1,sz)===B.WATER,'removing it brings the water back');
b._tap(10,10);ok(notes.at(-1)==='The sea floor stays put.'&&c(sx,bed,sz)!==-1,'sea floor cannot be dug');
// animals
const h=b._herd;ok(h.list.length===3,'3 wild animals on open: '+h.list.map(a=>a.k).join(','));
for(let i=0;i<20*60;i++)tick(50);// 60 s
ok(h.list.every(a=>a.gone||h._stand(a.x,a.y,a.z,a.k===1)),'after a minute every animal stands on something');
console.log('animals',h.list.map(a=>[B.ANIMALS[a.k].id,a.x,a.y,a.z,a.mode,a.act,a.pen,a.leaving].join(' ')).join(' | '));
// pen one: fence a ring of 2-high blocks around animal 0
bank=10000;const a=h.list.find(x=>!x.gone&&x.y===0&&Math.abs(x.x)<18&&Math.abs(x.z)<18&&B.colKind(x.x,x.z)===0);if(!a){console.log('no land animal');process.exit(0)}const ax=a.x,az=a.z,ay=a.y;a.stay=999;a.path=[];
b.setTool('place');b.setType(3);
const ring=[];for(let x=ax-2;x<=ax+2;x++)for(let z=az-2;z<=az+2;z++)if(Math.max(Math.abs(x-ax),Math.abs(z-az))===2)ring.push([x,z]);
for(const[x,z]of ring){const y=(()=>{for(let y=ay+4;y>-8;y--)if(c(x,y-1,z)>=0&&c(x,y-1,z)!==B.WATER&&c(x,y,z)===-1)return y})();aimFrom=[x+.5,30,z+.5];aimTo=[x+.5,-8,z+.5];b._tap(10,10)}
for(let i=0;i<10;i++)tick(50);
ok(a.pen,'fenced animal is penned: '+notes.at(-1));ok(saves.length&&saves.at(-1).length>=1,'pen saved: '+JSON.stringify(saves.at(-1)));
a.stay=0;for(let i=0;i<20*200;i++)tick(50);// 200 s: wild ones leave, penned stays
ok(!a.gone&&a.pen&&Math.max(Math.abs(a.x-ax),Math.abs(a.z-az))<=1,'penned animal stayed inside after 200 s');
console.log('spawned/total now',h.list.length,h.list.map(x=>[x.k,x.pen?'pen':'wild',x.x,x.z].join(':')).join(' '));
// open the pen
const [gx,gz]=ring.find(([x,z])=>x===ax);aimFrom=[gx+.5,30,gz+.5];aimTo=[gx+.5,-8,gz+.5];b.setTool('remove');b._tap(10,10);for(let i=0;i<10;i++)tick(50);
ok(!a.pen&&/can get out/.test(notes.at(-1)),'opening the fence frees it: '+notes.at(-1));
b.setTool('place');b._tap(10,10);for(let i=0;i<10;i++)tick(50);ok(a.pen,'closing it again pens it: '+notes.slice(-3).join(' / ')+' a='+[a.x,a.y,a.z,a.gone,a.leaving]+' gap='+[gx,gz]);
const saved=b.animals();const d2=lastD;b.dispose();
// reopen
b=mk(d2,saved);const h2=b._herd;ok(h2.list.filter(x=>x.pen).length===saved.length,'penned animals come back when the world opens again: '+JSON.stringify(saved));
for(let i=0;i<20;i++)tick(50);ok(h2.list.filter(x=>x.pen).length===saved.length,'and still count as penned');
// tap an animal: stays
const w=h2.list.find(x=>!x.pen);if(w){h2.tap(w);ok(w.stay>20,'tapped animal waits')}
// perf: build time
const t0=Date.now();for(let i=0;i<5;i++){b.setTool('place');aimFrom=[0.5,30,0.5];aimTo=[0.5,-8,0.5];b._tap(1,1)}console.log('5 places ms',Date.now()-t0);
b.dispose();console.log('sounds',[...new Set(sounds)].join(','));
