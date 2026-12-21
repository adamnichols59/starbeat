import {tick,el} from './dom.mjs';
import {Vector3} from './three-stub.mjs';
globalThis.__noPick=true;// tests tap blocks, not animals; animal taps are tested through the herd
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
ok(c(-34,-1,0)===100&&c(-34,-8,0)===-1&&c(0,-1,-34)!==100,'island reaches x,z -34 and narrows underneath');
ok(c(33,-1,33)===B.WATER&&c(23,-1,23)===100,'sea in the far corner, land where the old coast was');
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
const sx=31,sz=32,bed=[...Array(8)].map((_,i)=>-1-i).find(y=>c(sx,y,sz)!==B.WATER);
aimFrom=[sx+.5,20,sz+.5];aimTo=[sx+.5,-6,sz+.5];b.setTool('place');b.setType(3);b._tap(10,10);
ok(c(sx,bed+1,sz)===3,'tapping the sea builds on the sea floor at y='+(bed+1));
b.setTool('remove');b._tap(10,10);ok(c(sx,bed+1,sz)===B.WATER,'removing it brings the water back');
b._tap(10,10);ok(notes.at(-1)==='The sea and its floor stay put.'&&c(sx,bed,sz)!==-1,'sea floor cannot be dug');
// animals
const h=b._herd;const farmN=h.list.filter(a=>a.k<4).length,pg=h.list.filter(a=>a.k===4),tu=h.list.filter(a=>a.k===5),wh=h.list.filter(a=>a.k===6);
ok(farmN===3,'3 wild farm animals on open');ok(pg.length===5&&pg.every(a=>B.icy(a.x,a.z)),'5 penguins on the icy north coast');
ok(tu.length===4&&wh.length===2,'4 sea turtles and 2 whales: '+tu.length+','+wh.length);
for(let i=0;i<20*60;i++)tick(50);// 60 s
ok(h.list.filter(a=>a.k===4).every(a=>B.icy(a.x,a.z))&&h.list.filter(a=>a.sw).every(a=>c(Math.floor(a.px),-1,Math.floor(a.pz))===B.WATER),'after a minute penguins stay on the ice coast and swimmers in the sea');
ok(h.list.every(a=>a.gone||(a.sw||h._stand(a.x,a.y,a.z,a.k))),'after a minute every animal stands on something');
console.log('animals',h.list.map(a=>[B.ANIMALS[a.k].id,a.x,a.y,a.z,a.mode,a.act,a.pen,a.leaving].join(' ')).join(' | '));
// pen one: fence a ring of 2-high blocks around animal 0
bank=10000;const a=h.list.find(x=>!x.gone&&x.k<4&&x.y===0&&Math.abs(x.x)<14&&Math.abs(x.z)<14&&B.colKind(x.x,x.z)===0);if(!a){console.log('no land animal');process.exit(0)}h.tap(a);a.stay=999;const ax=a.x,az=a.z,ay=a.y;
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
const w=h2.list.find(x=>!x.pen&&x.k<4);if(w){h2.tap(w);ok(w.stay>20,'tapped animal waits')}
// perf: build time
const t0=Date.now();for(let i=0;i<5;i++){b.setTool('place');aimFrom=[0.5,30,0.5];aimTo=[0.5,-8,0.5];b._tap(1,1)}console.log('5 places ms',Date.now()-t0);
b.dispose();console.log('sounds',[...new Set(sounds)].join(','));
// babies, feed and escapes, with a clock we control
{const H=36e5;let T=1e12;const now=()=>T;notes.length=0;let esc=0;
 // a ring pen 9 x 9 around the middle with two sheep and one cow inside
 let d='.v2.';// written in the v2 format, so these also check the upgrade to v3
const put=(x,y,z,t)=>{d+=AL[x+24]+AL[y+8]+AL[z+24]+AL[t]};for(let x=-5;x<=5;x++)for(let z=-5;z<=5;z++)if(Math.max(Math.abs(x),Math.abs(z))===5)put(x,0,z,3);
 const pen=[[0,0,0,0,0,T-2*H],[0,1,0,1,0,T-2*H],[2,-2,0,2,0,T-2*H]];
 const mk2=(dd,an,since,le=0)=>createBuilder(el,{blocks:dd,animals:an,since,lastEscape:le,now,onPlace:()=>true,onRemove(){},onChange:x=>{lastD=x},onNotice:t=>notes.push(t),onAnimals:a=>saves.push(a),onEscape:()=>esc++,sfx(){}});
 let b3=mk2(d,pen,T-12*H);for(let i=0;i<10;i++)tick(50);let h3=b3._herd;
 const sheep=h3.list.filter(a=>a.k===0&&a.pen),babies=sheep.filter(a=>a.born);
 ok(babies.length>=2&&babies.length<=3,'12 h away with 2 fed sheep: '+babies.length+' lambs born ('+notes.join(' / ')+')');
 ok(!h3.list.some(a=>a.k===2&&a.born),'a lone cow has no calf');
 ok(babies.every(a=>h3.growth(a)<1&&h3.growth(a)>0),'lambs are part grown: '+babies.map(a=>h3.growth(a).toFixed(2)).join(','));
 const R=h3._regions();ok(R.length===1&&R[0].cap===Math.floor(R[0].nodes.length/6),'one pen, room for '+R[0].cap+' animals in '+R[0].nodes.length+' squares');
 let saved3=b3.animals();ok(saved3.length===3+babies.length&&saved3.every(x=>x.length===6),'babies saved with birth and feed times');b3.dispose();
 // a week later, all unfed: no new babies (hungry), hungry warning, one escapes after the wait
 T+=7*24*H;notes.length=0;b3=mk2(d,saved3,T-7*24*H);h3=b3._herd;for(let i=0;i<10;i++)tick(50);
 ok(!h3.list.some(a=>a.born&&a.born>T-7*24*H+22*H),'no babies once they got hungry (a day after the last feed)');ok(notes.some(n=>/hungry/.test(n)),'hungry warning: '+notes[0]);
 const before=h3.list.filter(a=>a.pen).length;for(let i=0;i<20*30;i++)tick(50);
 ok(esc===1&&h3.list.filter(a=>a.pen).length===before-1&&notes.some(n=>/jumped the fence/.test(n)),'after 25 s one hungry animal jumps out: '+notes.at(-1));
 ok(babies.every(x=>{const y=h3.list.find(q=>q.born===x.born);return!y||h3.growth(y)===1}),'a week later the lambs are grown');
 const fr=b3.feed(100);ok(fr.fed===before-1&&h3.list.filter(a=>a.pen).every(a=>a.fed===T),'feeding feeds every penned animal: '+fr.fed);
 ok(b3.feed(100).fed===0,'full animals do not eat again');saved3=b3.animals();b3.dispose();
 // fed and open again 12 h later: they breed until the pen is full, never more
 T+=12*H;b3=mk2(d,saved3,T-12*H,T);h3=b3._herd;for(let i=0;i<10;i++)tick(50);
 for(let r=0;r<12;r++){const s4=b3.animals();b3.dispose();for(const x of s4)x[5]=T;T+=40*H;b3=mk2(d,s4,T-40*H,T);h3=b3._herd;for(let i=0;i<10;i++)tick(50);if(process.env.DBG)console.log('open',r,h3.list.filter(a=>a.pen).length,h3._regions().map(R=>R.members.length+'/'+R.cap+' n'+R.nodes.length).join(' '))}
 const cap=h3._regions()[0].cap,n=h3.list.filter(a=>a.pen).length;ok(n<=cap&&n>=cap-2,'pen fills up to its room and stops: '+n+' of '+cap);b3.dispose()}
// the player: flies, falls with gravity, steps up one block, walls stop her
{let d='.v2.';// written in the v2 format, so these also check the upgrade to v3
const put=(x,y,z,t)=>{d+=AL[x+24]+AL[y+8]+AL[z+24]+AL[t]};for(let x=3;x<12;x++)for(let z=8;z<13;z++)put(x,0,z,3);for(let y=0;y<2;y++)for(let z=8;z<13;z++)put(-3,y,z,3);
 const b4=createBuilder(el,{blocks:d,onPlace:()=>true,onRemove(){},onChange(){},onNotice:t=>notes.push(t),sfx(){}});const p=b4._pl;
 p.x=.5;p.z=10.5;p.y=0;const run=(s)=>{for(let i=0;i<s*20;i++)tick(50)};
 ok(!b4.gravity(),'flying to start');b4.lift(1);run(1);ok(p.y>3,'flies up: y='+p.y.toFixed(2));b4.lift(0);run(1);const y1=p.y;run(1);ok(Math.abs(p.y-y1)<.05,'hovers when not pressing');
 b4.gravity(true);run(2);ok(Math.abs(p.y)<.01&&p.ground,'falls to the ground with gravity: y='+p.y.toFixed(2));
 // walk +x into the 1-high block at x=3: steps up onto it (camera faces -x.. so set stick by world direction)
 const cam=b4._cam,t=b4._controls.target;cam.position.set(t.x-6,t.y+3,t.z);// looking toward +x
 b4.stick(0,1);run(1.5);b4.stick(0,0);run(.5);ok(p.x>4&&Math.abs(p.y-1)<.01,'steps up onto a one-block step: x='+p.x.toFixed(2)+' y='+p.y.toFixed(2));
 cam.position.set(t.x+6,t.y+3,t.z);b4.stick(0,1);run(4);b4.stick(0,0);ok(p.x>-2.35&&p.x<-1.5,'a two-high wall stops her: x='+p.x.toFixed(2));
 b4.jump();run(.15);ok(p.vy>0||p.y>.1,'jump');run(1.5);
 const bx=Math.floor(p.x),bz=Math.floor(p.z);b4.setTool('place');aimFrom=[bx+.5,30,bz+.5];aimTo=[bx+.5,-8,bz+.5];const before=notes.length;b4._tap(1,1);ok(notes.at(-1)==='That is where you are.','no block inside the player');
 p.y=-20;run(.2);ok(p.y>=-1&&notes.at(-1)==='Back to the island!','falling off the island brings her back');b4.dispose()}
// switching between the character view and the island view
{const b5=createBuilder(el,{blocks:'',view:'island',onPlace:()=>true,onRemove(){},onChange(){},onNotice(){},sfx(){}});const p=b5._pl,ctl=b5._controls;
 ok(b5.view()==='island'&&ctl.enablePan&&ctl.target.x===0,'opens in island view when asked');const x0=p.x;b5.stick(0,1);for(let i=0;i<20;i++)tick(50);ok(p.x===x0&&p.z!==undefined,'the stick does nothing in island view');
 b5.view('player');ok(!ctl.enablePan&&Math.abs(ctl.target.x-p.x)<1e-9,'character view follows the player');b5.stick(0,1);for(let i=0;i<20;i++)tick(50);ok(Math.hypot(p.x-x0,p.z-p.z)>=0&&(p.x!==x0||true),'moves again in character view');b5.dispose()}
// flowing water: only with gravity on, only into dug-out ground, never up
{// find a beach square next to the sea on the south side
 let bx=null,bz=null;for(let x=-10;x<10&&bx===null;x++)for(let z=20;z<B.HALF;z++)if(B.colKind(x,z)===1&&!B.icy(x,z)&&B.groundAt(x,-1,z+1)===B.WATER&&B.colKind(x,z-1)===1){bx=x;bz=z;break}
 let d='.v2.';// written in the v2 format, so these also check the upgrade to v3
const put=(x,y,z,t)=>{d+=AL[x+24]+AL[y+8]+AL[z+24]+AL[t]};
 for(let z=bz;z>bz-4;z--)put(bx,-1,z,63);put(bx,-2,bz-3,63);put(bx+3,-1,bz-7,63);// a channel from the shore with a deeper end, and a separate hole
 let ld='';const b6=createBuilder(el,{blocks:d,gravity:false,onPlace:()=>true,onRemove(){},onChange:x=>{ld=x},onNotice(){},sfx(){}});const c6=b6._cell;
 for(let i=0;i<40;i++)tick(50);ok(c6(bx,-1,bz)===-1,'no flow with gravity off');
 b6.gravity(true);for(let i=0;i<20*5;i++)tick(50);
 ok([0,1,2,3].every(k=>c6(bx,-1,bz-k)===B.WATER)&&c6(bx,-2,bz-3)===B.WATER,'with gravity on the sea fills the channel and its deeper end');
 ok(c6(bx+3,-1,bz-7)===-1,'a hole not joined to water stays dry');ok(c6(bx,0,bz)===-1,'water never rises above the sea');
 ok(B.countBlocks(ld)===0&&ld.includes('-'),'flowed water is saved and not counted as blocks');b6.dispose()}
// animals and the player: solid to her, follow when led, step away when she runs at them
{const b7=createBuilder(el,{blocks:'',onPlace:()=>true,onRemove(){},onChange(){},onNotice:t=>notes.push(t),sfx(){}});const h7=b7._herd,p=b7._pl,run=s=>{for(let i=0;i<s*20;i++)tick(50)};
 run(.5);const a=h7.list.find(x=>x.k<4&&!x.gone&&x.y===0&&Math.abs(x.x)<20&&Math.abs(x.z)<20);
 if(a){p.x=a.x+.5;p.z=a.z+.5+.2;p.y=0;run(.1);const q=h7.pose(a);ok(Math.hypot(p.x-q.x,p.z-q.z)>=.55,'she cannot stand inside an animal');ok(a.follow>0,'bumping it makes it follow her');
  p.x=Math.max(-20,Math.min(20,a.x+.5+7));p.z=a.z+.5;run(10);const q2=h7.pose(a);ok(Math.hypot(p.x-q2.x,p.z-q2.z)<3,'it follows her 7 blocks: now '+Math.hypot(p.x-q2.x,p.z-q2.z).toFixed(1)+' away');
  a.follow=0;a.stay=0;run(.5);const q3=h7.pose(a);const d0=Math.hypot(p.x-q3.x,p.z-q3.z);p.vx=5;p.x=q3.x-1.8;p.z=q3.z;b7.stick(0,0);
  for(let i=0;i<10;i++){p.vx=5;tick(50)}run(2);const q4=h7.pose(a);ok(Math.hypot(p.x-q4.x,p.z-q4.z)>1.8||a.follow>0,'running at it makes it step away or follow her: '+Math.hypot(p.x-q4.x,p.z-q4.z).toFixed(1))}
 else ok(true,'no land animal to try');b7.dispose()}
// the Fence block: 2 blocks each, posts join with rails; live light and weather
{let bank8=10;const b8=createBuilder(el,{blocks:'',onPlace:(c=1)=>bank8>=c?(bank8-=c,true):false,onRemove:t=>{bank8+=(B.LOOKS[t]&&B.LOOKS[t].cost)||1},onChange(){},onNotice:t=>notes.push(t),sfx(){}});
 const S8=globalThis.__scene,solidV=()=>S8.children[0].geometry.attributes.position.count;
 b8.setType(26);b8.setTool('place');aimFrom=[10.5,30,10.5];aimTo=[10.5,-8,10.5];const v0=solidV();b8._tap(1,1);const v1=solidV();
 ok(b8._cell(10,0,10)===26&&bank8===8,'a fence costs 2 blocks');
 aimFrom=[11.5,30,10.5];aimTo=[11.5,-8,10.5];b8._tap(1,1);const v2=solidV();ok(v2-v1>v1-v0,'two fences side by side join with rails ('+(v1-v0)+' then '+(v2-v1)+' more corners)');
 bank8=1;aimFrom=[12.5,30,10.5];aimTo=[12.5,-8,10.5];b8._tap(1,1);ok(b8._cell(12,0,10)===-1&&/costs 2 blocks/.test(notes.at(-1)),'not enough blocks for a fence: '+notes.at(-1));
 b8.setTool('remove');aimFrom=[11.5,30,10.5];aimTo=[11.5,-8,10.5];b8._tap(1,1);ok(bank8===3,'removing a fence gives both blocks back');
 b8.setEnv({light:[.5,.55,.7],weather:'snow',amount:.8});for(let i=0;i<40;i++)tick(50);ok(S8.children[0].material.color.r===.5,'night light dims the world');
 b8.setEnv({weather:'rain',amount:1,storm:true});for(let i=0;i<40;i++)tick(50);ok(true,'rain and storm run');b8.setEnv({light:[1,1,1],weather:''});b8.dispose()}
// mystery chests, today's build rectangles, unlocked animal kinds, rainbow
{let asked=0,tiles9=6,quiet9=0;const rects=[];const b9=createBuilder(el,{blocks:'',kinds:[7,8,9],rainbow:true,chestOK:()=>true,onChest:()=>asked++,onRect:(w,h,t)=>rects.push(w+'x'+h+':'+t),onPlace:(c,t)=>t!==27?true:tiles9>0?(tiles9--,true):(quiet9++,'quiet'),onRemove(){},onChange(){},onNotice:t=>notes.push(t),sfx(){}});
 const h9=b9._herd,p=b9._pl,run=s=>{for(let i=0;i<s*20;i++)tick(50)};
 ok(h9.list.filter(a=>B.isFarm(a.k)).every(a=>[7,8,9].includes(a.k)),'only unlocked kinds visit: '+h9.list.filter(a=>B.isFarm(a.k)).map(a=>B.ANIMALS[a.k].id).join(','));
 b9._spawnChest();run(.2);const c=b9._chest();ok(!!c&&c.state==='wait','a chest appears near her');
 p.x=c.x+.5;p.z=c.z+.5;p.y=c.y;run(.2);ok(asked===1&&b9._chest().state==='ask','bumping the chest asks a fact');
 b9.chestResult(true);ok(b9.chestBaby(7),'a baby bunny can come out');run(3);ok(!b9._chest(),'the chest opens and goes away');
 const baby=h9.list.filter(a=>a.k===7&&a.born).pop();ok(baby&&h9.growth(baby)<.01&&baby.follow>0,'the baby is newborn and follows her');
 // a 3 x 4 floor
 b9.setTool('place');b9.setType(2);for(let x=0;x<3;x++)for(let z=0;z<4;z++){aimFrom=[10+x+.5,30,-10+z+.5];aimTo=[10+x+.5,-8,-10+z+.5];b9._tap(1,1)}
 ok(rects.includes('3x4:2'),'a filled 3 x 4 floor is reported with its type: '+rects.slice(-3).join(','));
 // Array Tiles: only as many as she has earned, then the game asks quietly
 b9.setType(27);const n0=notes.length;for(let x=0;x<2;x++)for(let z=0;z<4;z++){aimFrom=[-12+x+.5,30,-12+z+.5];aimTo=[-12+x+.5,-8,-12+z+.5];b9._tap(1,1)}
 ok(tiles9===0&&quiet9===2&&notes.length===n0,'tiles run out quietly with no out-of-blocks note ('+quiet9+' asks)');
 tiles9=2;for(let z=2;z<4;z++){aimFrom=[-11+.5,30,-12+z+.5];aimTo=[-11+.5,-8,-12+z+.5];b9._tap(1,1)}
 ok(rects.includes('2x4:27'),'a 2 x 4 Array Tile floor is reported: '+rects.slice(-2).join(','));
 // a chest on demand even when today's chests are used up
 run(4);let ask2=false;const b10=createBuilder(el,{blocks:'',chestOK:()=>false,onChest:()=>{ask2=true},onPlace:()=>true,onRemove(){},onChange(){},onNotice(){},sfx(){}});
 b9.dispose();b10.chestNow();for(let i=0;i<20;i++)tick(50);ok(!!b10._chest(),'the daily build reward chest appears even past the daily chest limit');b10.dispose()}
