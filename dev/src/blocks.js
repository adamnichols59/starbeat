// Starbeat blocks: looks for every block type, drawn in code, the compact world format, the island's shape and its animals.
// World v3 (Dec 21 2026): 68 x 68 island (twice the area of v2), ground 8 layers deep that can be dug,
// a warm coast on the south and east, an icy coast on the north. Coordinates are centered, so older worlds keep their spots.
export const SIZE=68,HALF=34,MAXY=32,MINY=-8,YOFF=8;
export const WATER=101,DUG=63,FLOW=62;// WATER: sea cell (ground only). DUG: saved marker for island ground that was dug out. FLOW: saved marker for water that flowed into a dug-out space
const AL='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
// v3 strings: '.v3.', then 6 letters per entry (x as 2, y, z as 2, type), padded with '.' to a multiple of 4 so older code keeps the world
export const HDR='.v3.';
export const K=(x,y,z)=>x+','+y+','+z;
const g3=(x,y,z,t)=>{const a=x+HALF,c=z+HALF;return AL[a>>6]+AL[a&63]+AL[y+YOFF]+AL[c>>6]+AL[c&63]+AL[t]};
const pad=s=>s+'.'.repeat((4-s.length%4)%4);
// v1 worlds (32 x 32, offset 16, nothing below ground) and v2 worlds (48 x 48, offset 24, y offset 8): 4 letters per entry
function old4(d,off,yoff,out){for(let i=d.startsWith('.v2.')?4:0;i+3<d.length;i+=4){const a=AL.indexOf(d[i]),b=AL.indexOf(d[i+1]),c=AL.indexOf(d[i+2]),t=AL.indexOf(d[i+3]);if(a<0||b<0||c<0||t<0)continue;out.push([a-off,b-yoff,c-off,t])}}
export function upgrade(d){if(!d)return'';if(d.startsWith(HDR))return d;const E=[];if(d.startsWith('.v2.'))old4(d,24,8,E);else old4(d,16,0,E);
 let s=HDR;for(const[x,y,z,t]of E){if(x<-HALF||x>=HALF||z<-HALF||z>=HALF||y<MINY||y>=MAXY)continue;s+=g3(x,y,z,t)}return pad(s)}
function each(d,f){d=upgrade(d);for(let i=HDR.length;i+5<d.length;i+=6){if(d[i]==='.')break;const x=AL.indexOf(d[i])*64+AL.indexOf(d[i+1])-HALF,y=AL.indexOf(d[i+2])-YOFF,z=AL.indexOf(d[i+3])*64+AL.indexOf(d[i+4])-HALF,t=AL.indexOf(d[i+5]);
 if(x<-HALF||x>=HALF||z<-HALF||z>=HALF||y<MINY||y>=MAXY||t<0)continue;f(x,y,z,t)}}
export function decode(d){const m=new Map();each(d,(x,y,z,t)=>m.set(K(x,y,z),t));return m}
export function encode(m){let s=HDR;for(const[k,t]of m){const[x,y,z]=k.split(',').map(Number);s+=g3(x,y,z,t)}return pad(s)}
export function countBlocks(d){let n=0;each(d,(x,y,z,t)=>{if(t!==DUG&&t!==FLOW)n++});return n}

/* ---------- island shape ---------- */
// Distance from the shore, in blocks: positive inland. Everything inside the old 48 x 48 island is at least 3 inland.
// Warm coast on the south and east, icy coast along the north (Dec 21 2026).
const north=(x,z)=>z+HALF-3.7+.5*Math.sin(x*.31+3)+.3*Math.sin(x*.13);
export function shore(x,z){
 const a=HALF-3.9+.9*Math.sin(x*.45)+.6*Math.sin(x*.17+2)-z,b=HALF-3.9+.8*Math.sin(z*.39+1)+.6*Math.sin(z*.21+4)-x,R=4;
 return Math.min(a<R&&b<R?R-Math.hypot(R-a,R-b):Math.min(a,b),north(x,z))}
// on the icy north coast?
export const icy=(x,z)=>{const n=north(x+.5,z+.5);return n<6&&n<=shore(x+.5,z+.5)+.001};
const floe=(x,z)=>Math.sin(x*.9+z*.4)+Math.sin(z*1.3-x*.55+2)>.9;
// column kind: 0 land, 1 beach, 2-4 sea (depth 1-3)
export function colKind(x,z){const d=shore(x+.5,z+.5);return d>=3?0:d>=0?1:d>=-2.2?2:d>=-4.5?3:4}
// fixed ground before any digging: 100 meadow, 1 dirt, 2 stone, 5 sand, WATER, -1 air
export function groundAt(x,y,z){
 if(x<-HALF||x>=HALF||z<-HALF||z>=HALF||y>=0||y<MINY)return -1;
 const e=Math.min(x+HALF,HALF-1-x,z+HALF,HALF-1-z);if(y<-4&&e<-4-y)return -1;// the floating island narrows underneath
 const k=colKind(x,z);
 if(k===0)return y===-1?100:y>=-4?1:2;
 const ic=icy(x,z);
 if(k===1)return ic?(y===-1?9:y>=-4?1:2):y>=-2?5:y>=-4?1:2;// snow on the icy coast, sand elsewhere
 const bed=-k;// sea floor top: -2, -3 or -4
 if(ic&&y===-1&&k>=2&&floe(x,z))return 10;// ice floes float on the northern sea
 return y>bed?WATER:y>=bed-1?(ic?2:5):y>=-4?1:2}

/* ---------- textures (16x16 pixel tiles, drawn in code) ---------- */
// Per type: [top, side, bottom] tile painters. glow = always full bright, see = see-through.
function rnd(seed){return()=>{seed=(seed*16807)%2147483647;return seed/2147483647}}
const P={
 noise(c,base,spots,n,seed){const R=rnd(seed);c.fillStyle=base;c.fillRect(0,0,16,16);for(let i=0;i<n;i++){c.fillStyle=spots[Math.floor(R()*spots.length)];c.fillRect(Math.floor(R()*16),Math.floor(R()*16),1,1)}},
};
// Animated looks: painted again every few frames while a world is open (t in seconds).
export const ANIM={
 supernova:(c,t)=>{c.fillStyle='#0b0620';c.fillRect(0,0,16,16);
  const cols=['#ff3d9a','#ffd23f','#2fe6ff','#6dff9e','#c77dff','#ff7a3d'],spin=t*1.6,beat=.5+.5*Math.sin(t*4);
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){const dx=x-7.5,dy=y-7.5,r=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
   const ray=Math.cos(a*8-spin)*.5+.5,ring=Math.cos(r*1.3-t*5)*.5+.5;
   if(r<2.2+beat*.8){c.fillStyle=r<1.3?'#ffffff':'#fff6c2';c.fillRect(x,y,1,1);continue}
   if(ray>.8||ring>.92&&r<7.2){c.fillStyle=cols[Math.floor(a/(Math.PI*2)*6+t*1.2+r*.25+12)%6];c.fillRect(x,y,1,1)}}
  c.fillStyle='rgba(255,255,255,'+(.35+.4*beat)+')';c.fillRect(0,0,16,1);c.fillRect(0,15,16,1);c.fillRect(0,0,1,16);c.fillRect(15,0,1,16)},
};
const TILES={
 grassTop:c=>P.noise(c,'#2f9e57',['#3cc46c','#25804a','#46d97b','#1f6e3f'],110,3),
 meadow:c=>{P.noise(c,'#25864a',['#2e9a56','#1d6e3c','#33a85e'],90,61);c.fillStyle='rgba(10,40,24,.45)';c.fillRect(0,0,16,1);c.fillRect(0,0,1,16)},
 grassSide:c=>{P.noise(c,'#7a4f33',['#5e3b25','#8f6040','#6b442b'],70,5);const R=rnd(9);for(let x=0;x<16;x++){const h=3+Math.floor(R()*3);c.fillStyle='#2f9e57';c.fillRect(x,0,1,h);c.fillStyle='#46d97b';c.fillRect(x,0,1,1)}},
 dirt:c=>P.noise(c,'#7a4f33',['#5e3b25','#8f6040','#6b442b','#4e3120'],90,7),
 stone:c=>{P.noise(c,'#7d7f93',['#6a6c80','#8f91a6','#5b5d70'],90,11);c.fillStyle='#55576a';[[2,4,5],[9,10,4],[5,13,3],[11,3,3]].forEach(([x,y,w])=>c.fillRect(x,y,w,1))},
 planks:c=>{c.fillStyle='#b9824b';c.fillRect(0,0,16,16);const R=rnd(13);for(let y=0;y<16;y+=4){c.fillStyle='#8a5c31';c.fillRect(0,y+3,16,1);const o=(y/4)%2?3:11;c.fillRect(o,y,1,3);for(let i=0;i<6;i++){c.fillStyle=R()<.5?'#c99559':'#a87240';c.fillRect(Math.floor(R()*16),y+Math.floor(R()*3),2,1)}}},
 brick:c=>{c.fillStyle='#b5b0b8';c.fillRect(0,0,16,16);const R=rnd(17);for(let r=0;r<4;r++){const off=r%2?4:0;for(let b=-1;b<2;b++){const x=b*8+off;c.fillStyle=['#b4462f','#a33c28','#c4553a'][Math.floor(R()*3)];c.fillRect(x+1,r*4+1,7,3)}}},
 sand:c=>P.noise(c,'#e8d394',['#d9c07a','#f3e2ab','#cdb26a'],90,19),
 leaves:c=>P.noise(c,'#2a7f45',['#1c5e31','#3aa35a','#14472a','#49b86a'],150,23),
 glass:c=>{c.clearRect(0,0,16,16);c.fillStyle='rgba(190,240,255,.18)';c.fillRect(0,0,16,16);c.fillStyle='#d8f7ff';c.fillRect(0,0,16,1);c.fillRect(0,15,16,1);c.fillRect(0,0,1,16);c.fillRect(15,0,1,16);c.fillStyle='rgba(255,255,255,.7)';[[3,4],[4,3],[5,2],[10,11],[11,10]].forEach(([x,y])=>c.fillRect(x,y,1,1))},
 logSide:c=>{c.fillStyle='#6b4628';c.fillRect(0,0,16,16);const R=rnd(29);for(let x=0;x<16;x+=3){c.fillStyle='#4f321c';c.fillRect(x,0,1,16)}for(let i=0;i<20;i++){c.fillStyle='#7d5532';c.fillRect(Math.floor(R()*16),Math.floor(R()*16),1,2)}},
 logTop:c=>{c.fillStyle='#c2925a';c.fillRect(0,0,16,16);c.strokeStyle='#8f6236';c.lineWidth=1;for(const r of [2,4,6]){c.strokeRect(8-r+.5,8-r+.5,r*2-1,r*2-1)}c.fillStyle='#6b4628';c.fillRect(0,0,16,1);c.fillRect(0,15,16,1);c.fillRect(0,0,1,16);c.fillRect(15,0,1,16)},
 snowTop:c=>P.noise(c,'#f4f7ff',['#dfe8ff','#ffffff','#cfdcf5'],60,31),
 snowSide:c=>{P.noise(c,'#7a4f33',['#5e3b25','#8f6040'],60,33);const R=rnd(37);for(let x=0;x<16;x++){const h=3+Math.floor(R()*3);c.fillStyle='#f4f7ff';c.fillRect(x,0,1,h)}},
 ice:c=>{P.noise(c,'#8fd3ff',['#a8ddff','#7cc3f2','#c3ecff'],60,41);c.fillStyle='#e6f8ff';[[2,12],[3,11],[4,10],[5,9],[9,6],[10,5],[11,4]].forEach(([x,y])=>c.fillRect(x,y,1,1))},
 neon:col=>c=>{c.fillStyle='#14102e';c.fillRect(0,0,16,16);c.fillStyle=col;c.fillRect(0,0,16,2);c.fillRect(0,14,16,2);c.fillRect(0,0,2,16);c.fillRect(14,0,2,16);c.fillRect(7,4,2,8);c.fillRect(4,7,8,2);c.fillStyle='#ffffff';c.fillRect(7,7,2,2)},
 gold:c=>{P.noise(c,'#f0b92a',['#ffd23f','#d79a17','#ffe58a'],80,43);c.fillStyle='#fff3bf';[[2,2],[3,2],[2,3],[11,9],[12,9],[11,10]].forEach(([x,y])=>c.fillRect(x,y,1,1));c.fillStyle='#b97c0f';c.fillRect(0,15,16,1);c.fillRect(15,0,1,16)},
 crystal:c=>{c.fillStyle='#5a2fb0';c.fillRect(0,0,16,16);const g=[['#9b3dff',[[0,0],[8,0],[0,8]]],['#c77dff',[[8,0],[16,0],[16,8],[8,8]]],['#7a3ae0',[[0,8],[8,8],[8,16],[0,16]]],['#e2b8ff',[[8,8],[16,8],[8,16]]]];g.forEach(([col,pts])=>{c.fillStyle=col;c.beginPath();c.moveTo(...pts[0]);pts.slice(1).forEach(p=>c.lineTo(...p));c.fill()});c.fillStyle='#ffffff';c.fillRect(11,3,2,2);c.fillRect(4,10,1,1)},
 ember:c=>{c.fillStyle='#2a0d10';c.fillRect(0,0,16,16);const R=rnd(47);c.fillStyle='#ff6a1f';let x=1,y=2;for(let i=0;i<40;i++){c.fillRect(x,y,1,1);x=(x+(R()<.5?1:15))%16;y=(y+(R()<.6?1:0))%16}c.fillStyle='#ffd23f';for(let i=0;i<10;i++)c.fillRect(Math.floor(R()*16),Math.floor(R()*16),1,1)},
 shadow:c=>{P.noise(c,'#1b1430',['#2a1f4a','#120d22','#3a2766'],70,53);c.fillStyle='#9b3dff';[[3,3],[12,6],[6,12],[13,13]].forEach(([x,y])=>c.fillRect(x,y,1,1))},
 star:c=>{c.fillStyle='#1d1650';c.fillRect(0,0,16,16);c.fillStyle='#ffd23f';[[7,2],[8,2],[7,3],[8,3],[3,7],[4,7],[11,7],[12,7],[5,6],[10,6],[6,5],[9,5],[6,9],[9,9],[5,11],[10,11],[4,12],[11,12],[7,4],[8,4],[5,7],[6,7],[7,7],[8,7],[9,7],[10,7],[6,8],[7,8],[8,8],[9,8],[7,5],[8,5],[7,6],[8,6],[6,6],[9,6],[5,10],[10,10],[6,10],[9,10]].forEach(([x,y])=>c.fillRect(x,y,1,1));c.fillStyle='#ffffff';c.fillRect(1,1,1,1);c.fillRect(14,3,1,1);c.fillRect(2,14,1,1)},
 moonstone:c=>{P.noise(c,'#cfd8f2',['#e6ecff','#b7c2e6','#f4f6ff','#aab6de'],90,67);c.fillStyle='rgba(180,150,255,.55)';[[3,3],[4,3],[3,4],[10,6],[11,6],[11,7],[6,11],[7,11],[12,12]].forEach(([x,y])=>c.fillRect(x,y,1,1));c.fillStyle='#ffffff';c.fillRect(4,4,1,1);c.fillRect(12,7,1,1)},
 coral:c=>{P.noise(c,'#ff7a6b',['#ff9b85','#e85a52','#ffb199'],70,71);c.fillStyle='#b8323f';[[2,2],[6,3],[11,2],[14,5],[3,7],[8,7],[12,9],[2,12],[6,13],[10,12],[14,14]].forEach(([x,y])=>{c.fillRect(x,y,2,1);c.fillRect(x,y+1,1,1)});c.fillStyle='#ffd6c4';[[7,3],[12,10],[3,13]].forEach(([x,y])=>c.fillRect(x,y,1,1))},
 thunder:c=>{P.noise(c,'#2a3150',['#343c62','#20263f','#3d4672'],80,73);c.fillStyle='#ffe14a';[[9,1],[8,2],[8,3],[7,4],[7,5],[6,6],[7,6],[8,6],[9,6],[8,7],[8,8],[7,9],[7,10],[6,11],[6,12],[5,13],[5,14]].forEach(([x,y])=>c.fillRect(x,y,2,1));c.fillStyle='#ffffff';[[9,2],[8,7],[6,12]].forEach(([x,y])=>c.fillRect(x,y,1,1))},
 roseQuartz:c=>{c.fillStyle='#e07aa6';c.fillRect(0,0,16,16);const g=[['#f7b3d0',[[0,0],[10,0],[0,9]]],['#ffd1e5',[[10,0],[16,0],[16,6]]],['#c95c8e',[[0,9],[7,16],[0,16]]],['#f29bc2',[[7,16],[16,6],[16,16]]]];g.forEach(([col,pts])=>{c.fillStyle=col;c.beginPath();c.moveTo(...pts[0]);pts.slice(1).forEach(p=>c.lineTo(...p));c.fill()});c.fillStyle='#ffffff';c.fillRect(3,2,2,1);c.fillRect(3,3,1,1);c.fillRect(12,11,1,1)},
 galaxy:c=>{P.noise(c,'#140f3a',['#21185a','#0c0826','#2c1f72'],90,79);const cx=8,cy=8;for(let i=0;i<46;i++){const a=i*.42,r=i*.15;const x=Math.round(cx+Math.cos(a)*r),y=Math.round(cy+Math.sin(a)*r*.8);if(x<0||x>15||y<0||y>15)continue;c.fillStyle=i<8?'#ffffff':i%3?'#c77dff':'#ff7ab8';c.fillRect(x,y,1,1)}c.fillStyle='#ffffff';[[1,2],[14,1],[13,13],[2,14]].forEach(([x,y])=>c.fillRect(x,y,1,1))},
 comet:c=>{c.fillStyle='#0e1430';c.fillRect(0,0,16,16);for(let i=0;i<11;i++){const x=3+i,y=12-i;c.fillStyle=i<4?'#2fe6ff':i<8?'#8ff3ff':'#e9fdff';c.fillRect(x-1,y,2,1);if(i>3){c.fillStyle='rgba(47,230,255,.45)';c.fillRect(x-2,y+1,1,1)}}c.fillStyle='#ffffff';c.fillRect(12,1,3,3);c.fillStyle='#ffe14a';c.fillRect(13,2,1,1);c.fillStyle='#ffffff';[[2,3],[6,14],[14,9]].forEach(([x,y])=>c.fillRect(x,y,1,1))},
 supernova:c=>ANIM.supernova(c,0),
 fenceWood:c=>{c.fillStyle='#b98a55';c.fillRect(0,0,16,16);const R=rnd(89);for(let i=0;i<22;i++){c.fillStyle=R()<.5?'#a3773f':'#c99d66';c.fillRect(Math.floor(R()*16),Math.floor(R()*16),1,3)}c.fillStyle='#8a6232';c.fillRect(0,0,16,1);c.fillRect(0,15,16,1)},
 arrayTile:c=>{c.fillStyle='#1a2a5a';c.fillRect(0,0,16,16);c.fillStyle='#2fe6ff';for(let i=0;i<16;i+=4){c.fillRect(i,0,1,16);c.fillRect(0,i,16,1)}c.fillStyle='#ffd23f';[[2,2],[6,6],[10,10],[14,14],[10,2],[2,10]].forEach(([x,y])=>c.fillRect(x,y,1,1))},
 fenceIcon:c=>{c.clearRect(0,0,16,16);c.fillStyle='#b98a55';c.fillRect(2,2,3,14);c.fillRect(11,2,3,14);c.fillRect(0,5,16,2);c.fillRect(0,10,16,2);c.fillStyle='#8a6232';c.fillRect(2,2,3,1);c.fillRect(11,2,3,1);c.fillRect(0,7,16,1);c.fillRect(0,12,16,1)},
 water:c=>{c.clearRect(0,0,16,16);c.fillStyle='rgba(56,150,235,.55)';c.fillRect(0,0,16,16);const R=rnd(83);for(let i=0;i<14;i++){c.fillStyle=R()<.5?'rgba(150,225,255,.7)':'rgba(30,110,200,.6)';const x=Math.floor(R()*14),y=Math.floor(R()*16);c.fillRect(x,y,2+Math.floor(R()*2),1)}},
 aurora:c=>{const cols=['#2fe6ff','#6dff9e','#ffd23f','#ff3d9a','#9b3dff'];for(let y=0;y<16;y++)for(let x=0;x<16;x++){c.fillStyle=cols[Math.floor(((x+y)/32*5+ (x%4===0?.3:0)))%5];c.fillRect(x,y,1,1)}c.fillStyle='rgba(255,255,255,.6)';c.fillRect(0,0,16,1);c.fillRect(0,0,1,16)},
};
// id -> {t:[top,side,bottom], glow, see, anim}. anim = painted by ANIM[name] each frame in the builder. Order and ids must never change (they are saved).
export const LOOKS=[
 {t:['grassTop','grassSide','dirt']},{t:['dirt']},{t:['stone']},{t:['planks']},{t:['brick']},{t:['sand']},{t:['leaves']},
 {t:['glass'],see:1},{t:['logTop','logSide','logTop']},{t:['snowTop','snowSide','dirt']},{t:['ice']},
 {t:['neonPink'],glow:1},{t:['neonCyan'],glow:1},{t:['gold']},{t:['crystal'],glow:1},{t:['ember'],glow:1},{t:['shadow']},{t:['star'],glow:1},{t:['aurora'],glow:1},
 {t:['moonstone']},{t:['coral']},{t:['thunder'],glow:1},{t:['roseQuartz']},{t:['galaxy'],glow:1},{t:['comet'],glow:1},{t:['supernova'],glow:1,anim:'supernova'},
 {t:['fenceWood'],see:1,fence:1,cost:2},// 26 Fence: posts and rails drawn by the builder, costs 2 blocks
 {t:['arrayTile'],glow:1}];// 27 Array Tile: earned only in the daily build, placed from its own stack
export const GROUND_LOOK={t:['meadow','grassSide','dirt']},WATER_LOOK={t:['water'],see:1};
export const lookOf=t=>t===100?GROUND_LOOK:t===WATER?WATER_LOOK:LOOKS[t]||LOOKS[0];
TILES.neonPink=TILES.neon('#ff3d9a');TILES.neonCyan=TILES.neon('#2fe6ff');
const TN=Object.keys(TILES).filter(k=>k!=='neon'),COLS=8;
function atlas(){const cv=document.createElement('canvas');cv.width=COLS*TS;cv.height=Math.ceil(TN.length/COLS)*TS;const c=cv.getContext('2d');const pos={};
 TN.forEach((n,i)=>{const x=(i%COLS)*TS,y=Math.floor(i/COLS)*TS;c.save();c.translate(x,y);c.beginPath();c.rect(0,0,TS,TS);c.clip();TILES[n](c);c.restore();pos[n]=[x,y]});return{cv,pos}}
let ATLAS=null;
export const TS=16;
export function getAtlas(){return ATLAS=ATLAS||atlas()}
export function swatch(id){getAtlas();const L=LOOKS[id]||LOOKS[0],n=L.fence?'fenceIcon':L.t[L.t.length>1?1:0],[x,y]=ATLAS.pos[n];const cv=document.createElement('canvas');cv.width=cv.height=16;const c=cv.getContext('2d');if(L.see){c.fillStyle='#3a5a7a';c.fillRect(0,0,16,16)}c.drawImage(ATLAS.cv,x,y,16,16,0,0,16,16);return cv.toDataURL()}


/* ---------- animals ---------- */
// Cute farm animals, drawn as soft round shapes (original designs). Wild ones wander in from the land edges and
// later wander off again. One fenced in so it cannot reach an edge is "penned": it stays and is saved with the world.
// 0-3 farm animals (wander in and out, can be penned). 4 penguin lives on the icy north coast. 5 sea turtle and 6 whale swim.
export const ANIMALS=[{id:'sheep',name:'sheep',speed:1.3,w:3,h:.7},{id:'pig',name:'pig',speed:1.5,w:3,h:.62,water:'wade'},{id:'cow',name:'cow',speed:1.05,w:2,h:.8},{id:'unicorn',name:'unicorn',speed:1.7,w:1,h:1.1},
 {id:'penguin',name:'penguin',speed:1.1,w:0,h:.62,water:'swim',zone:'icy',sea:1},{id:'turtle',name:'sea turtle',speed:.55,w:0,h:.3,sea:1,swim:1},{id:'whale',name:'whale',speed:.42,w:0,h:1,sea:1,swim:1},
 // 7-9 come once she masters more times tables (see unlocked kinds passed to createHerd)
 {id:'bunny',name:'bunny',speed:1.8,w:3,h:.62,farm:1},{id:'fox',name:'fox',speed:1.6,w:2,h:.62,farm:1},{id:'llama',name:'llama',speed:1.1,w:2,h:1.35,farm:1}];
[0,1,2,3].forEach(k=>ANIMALS[k].farm=1);
export const isFarm=k=>!!(ANIMALS[k]&&ANIMALS[k].farm);// these can be penned, fed and have babies
export const FARM_KINDS=ANIMALS.map((a,k)=>k).filter(isFarm);
const lin=h=>{const n=parseInt(h.slice(1),16);return[(n>>16)/255,(n>>8&255)/255,(n&255)/255].map(v=>Math.pow(v,2.2))};
const LD=(()=>{const v=[.45,.8,.4],l=Math.hypot(...v);return v.map(x=>x/l)})();
function ell(G,cx,cy,cz,rx,ry,rz,col,fn){const big=rx>.15,su=fn?20:big?14:10,sv=fn?14:big?10:7,base=G.p.length/3,C=lin(col),F=fn&&lin(fn.col);
 for(let j=0;j<=sv;j++){const v=j/sv*Math.PI,sy=Math.cos(v),sr=Math.sin(v);for(let i=0;i<=su;i++){const u=i/su*Math.PI*2,nx=sr*Math.cos(u),ny=sy,nz=sr*Math.sin(u);
  const x=cx+nx*rx,y=cy+ny*ry,z=cz+nz*rz;G.p.push(x,y,z);let n=[nx/rx,ny/ry,nz/rz];const l=Math.hypot(...n);n=n.map(a=>a/l);
  const s=Math.min(1.08,.62+.38*Math.max(0,n[0]*LD[0]+n[1]*LD[1]+n[2]*LD[2])+.08*Math.max(0,n[1])),c=fn&&fn.f(x,y,z)?F:C;G.c.push(c[0]*s,c[1]*s,c[2]*s)}}
 for(let j=0;j<sv;j++)for(let i=0;i<su;i++){const a=base+j*(su+1)+i,b=a+su+1;G.i.push(a,a+1,b,a+1,b+1,b)}}// counter-clockwise seen from outside
function cone(G,b,t,r,cols){const seg=10,base=G.p.length/3,ax=[t[0]-b[0],t[1]-b[1],t[2]-b[2]],L=Math.hypot(...ax),d=ax.map(v=>v/L);
 const up=Math.abs(d[1])<.9?[0,1,0]:[1,0,0],e1=[d[1]*up[2]-d[2]*up[1],d[2]*up[0]-d[0]*up[2],d[0]*up[1]-d[1]*up[0]],l1=Math.hypot(...e1),u1=e1.map(v=>v/l1),u2=[d[1]*u1[2]-d[2]*u1[1],d[2]*u1[0]-d[0]*u1[2],d[0]*u1[1]-d[1]*u1[0]];
 const rows=6;for(let j=0;j<=rows;j++){const f=j/rows,rr=r*(1-f);for(let i=0;i<=seg;i++){const a=i/seg*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a);
  G.p.push(b[0]+ax[0]*f+(u1[0]*ca+u2[0]*sa)*rr,b[1]+ax[1]*f+(u1[1]*ca+u2[1]*sa)*rr,b[2]+ax[2]*f+(u1[2]*ca+u2[2]*sa)*rr);
  const n=[u1[0]*ca+u2[0]*sa,u1[1]*ca+u2[1]*sa,u1[2]*ca+u2[2]*sa],s=.7+.3*Math.max(0,n[0]*LD[0]+n[1]*LD[1]+n[2]*LD[2]),c=lin(cols[Math.floor(f*rows*1.5+a/Math.PI*.6)%cols.length]);G.c.push(c[0]*s,c[1]*s,c[2]*s)}}
 for(let j=0;j<rows;j++)for(let i=0;i<seg;i++){const a=base+j*(seg+1)+i,c=a+seg+1;G.i.push(a,a+1,c,a+1,c+1,c)}}
const NG=()=>({p:[],c:[],i:[]});
function eyes(G,x,y,z,rx,ry){for(const s of[-1,1]){ell(G,s*x,y,z,rx,ry,.02,'#1a1220');ell(G,s*x-s*.008,y+ry*.35,z+.018,rx*.36,rx*.36,.008,'#ffffff')}}
function blush(G,x,y,z){for(const s of[-1,1])ell(G,s*x,y,z,.032,.018,.01,'#ff8fab')}
// parts in model space (feet at y 0, facing +z). head and legs carry a pivot so they can turn.
export function animalParts(k){
 const body=NG(),head=NG(),legs=[];let hp,lp;
 const leg=(px,py,pz,cy,rx,ry,col,hoof)=>{const G=NG();ell(G,px,cy,pz,rx,ry,rx,col);if(hoof)ell(G,px,.03,pz,rx*1.05,.035,rx*1.05,hoof);legs.push({G,pivot:[px,py,pz]})};
 if(k===0){// sheep
  [[0,.46,0,.27],[.14,.44,.12,.18],[-.14,.44,.12,.18],[.15,.44,-.12,.18],[-.15,.44,-.12,.18],[0,.57,.06,.18],[0,.56,-.12,.17],[0,.42,.2,.17],[0,.42,-.22,.17],[.19,.37,0,.15],[-.19,.37,0,.15],[0,.48,-.33,.09]].forEach(([x,y,z,r],i)=>ell(body,x,y,z,r,r*.92,r,i%3?'#fbf7f0':'#f1e9de'));
  hp=[0,.5,.24];ell(head,0,.52,.36,.15,.15,.14,'#6e5a52');[[0,.66,.34,.09],[.07,.64,.3,.07],[-.07,.64,.3,.07]].forEach(([x,y,z,r])=>ell(head,x,y,z,r,r,r,'#fbf7f0'));
  for(const s of[-1,1])ell(head,s*.17,.56,.33,.09,.04,.055,'#6e5a52');eyes(head,.065,.55,.475,.032,.038);blush(head,.1,.49,.46);ell(head,0,.47,.495,.025,.015,.01,'#3a2c28');
  for(const sx of[-1,1])for(const sz of[-1,1])leg(sx*.13,.24,sz*.14,.13,.055,.12,'#5a4842')}
 if(k===1){// pig
  ell(body,0,.37,0,.28,.24,.34,'#f9b3c2');for(let i=0;i<5;i++){const a=i*1.5;ell(body,Math.cos(a)*.04,.44+Math.sin(a)*.04,-.34-i*.012,.026,.026,.026,'#f39ab0')}
  hp=[0,.44,.22];ell(head,0,.47,.33,.21,.19,.18,'#f9b3c2');ell(head,0,.43,.5,.09,.065,.045,'#f48aa3');for(const s of[-1,1]){ell(head,s*.03,.435,.543,.017,.022,.008,'#9c4058');ell(head,s*.13,.64,.32,.065,.075,.03,'#f39ab0')}
  eyes(head,.085,.52,.475,.03,.035);blush(head,.13,.44,.43);
  for(const sx of[-1,1])for(const sz of[-1,1])leg(sx*.14,.18,sz*.15,.09,.06,.09,'#f39ab0')}
 if(k===2){// cow
  const spot={col:'#3d3030',f:(x,y,z)=>Math.sin(x*8+z*3+1)+Math.sin(z*7-y*5+2)+Math.sin(y*6+x*4+4)>.75};
  ell(body,0,.45,0,.3,.27,.4,'#fbf8f2',spot);ell(body,0,.37,.38,.045,.045,.045,'#ffd23f');ell(body,0,.38,-.41,.025,.12,.025,'#fbf8f2');ell(body,0,.25,-.41,.04,.05,.04,'#3d3030');
  hp=[0,.56,.3];ell(head,0,.6,.42,.2,.18,.18,'#fbf8f2',{col:'#3d3030',f:(x,y,z)=>x>.06&&y>.6});ell(head,0,.53,.56,.14,.085,.07,'#f6b8b2');
  for(const s of[-1,1]){ell(head,s*.045,.54,.625,.018,.022,.008,'#9c5a5a');ell(head,s*.1,.78,.4,.03,.05,.03,'#f3e6c4');ell(head,s*.22,.66,.4,.08,.035,.05,'#f0d6d2')}
  eyes(head,.085,.65,.55,.03,.036);blush(head,.13,.57,.55);
  for(const sx of[-1,1])for(const sz of[-1,1])leg(sx*.15,.26,sz*.22,.14,.06,.13,'#fbf8f2','#5a4848')}
 if(k===3){// unicorn
  const M=['#ff9fd0','#c9a7ff','#8fe9ff'];
  ell(body,0,.5,0,.25,.24,.36,'#fdf9ff');[[0,.58,-.36,.07],[0,.5,-.42,.075],[0,.4,-.44,.07],[0,.31,-.42,.06]].forEach(([x,y,z,r],i)=>ell(body,x,y,z,r,r,r,M[i%3]));
  hp=[0,.62,.26];ell(head,0,.66,.3,.11,.16,.11,'#fdf9ff');ell(head,0,.76,.4,.18,.17,.19,'#fdf9ff');ell(head,0,.7,.55,.1,.08,.07,'#fde8f4');
  cone(head,[0,.9,.44],[0,1.12,.52],.045,['#ffd23f','#fff1b0']);[[0,.9,.33],[0,.84,.24],[0,.75,.18],[0,.65,.16]].forEach(([x,y,z],i)=>ell(head,x,y,z,.075,.075,.075,M[i%3]));ell(head,.05,.88,.5,.045,.045,.045,M[0]);
  for(const s of[-1,1]){ell(head,s*.09,.92,.36,.035,.06,.03,'#fdf9ff');ell(head,s*.03,.7,.615,.012,.016,.006,'#d77aa6')}
  eyes(head,.085,.79,.555,.034,.042);blush(head,.12,.71,.53);
  for(const sx of[-1,1])for(const sz of[-1,1])leg(sx*.13,.3,sz*.2,.16,.055,.15,'#fdf9ff','#ffd479')}
 if(k===4){// penguin
  const D='#26263a',Wt='#f6f6ff',O='#ff9f2e';
  ell(body,0,.3,0,.2,.27,.18,D,{col:Wt,f:(x,y,z)=>z>.05&&y<.46&&Math.abs(x)<.15});for(const s of[-1,1])ell(body,s*.07,.03,.07,.06,.025,.08,O);
  hp=[0,.48,0];ell(head,0,.53,.02,.16,.15,.15,D,{col:Wt,f:(x,y,z)=>z>.09&&y<.6&&Math.abs(x)<.11});ell(head,0,.5,.17,.05,.03,.06,O);
  eyes(head,.06,.56,.145,.025,.03);blush(head,.095,.5,.13);
  for(const s of[-1,1]){const G=NG();ell(G,s*.21,.3,0,.035,.13,.08,D);legs.push({G,pivot:[s*.19,.4,0]})}}
 if(k===5){// sea turtle
  ell(body,0,.16,0,.27,.12,.32,'#3fa36b',{col:'#2a7a4c',f:(x,y,z)=>Math.sin(x*26)*Math.sin(z*22)>.35});ell(body,0,.09,0,.24,.05,.29,'#e8dca0');ell(body,0,.1,-.33,.04,.03,.07,'#7fd19a');
  hp=[0,.14,.3];ell(head,0,.16,.41,.09,.08,.1,'#7fd19a');eyes(head,.05,.19,.48,.018,.022);blush(head,.065,.15,.47);
  for(const s of[-1,1]){let G=NG();ell(G,s*.3,.1,.2,.13,.025,.06,'#6cc489');legs.push({G,pivot:[s*.2,.12,.15]});G=NG();ell(G,s*.22,.1,-.27,.07,.02,.05,'#6cc489');legs.push({G,pivot:[s*.17,.12,-.22]})}}
 if(k===6){// whale
  const Bl='#5577c9';
  ell(body,0,.5,0,.55,.48,.95,Bl,{col:'#d9e6ff',f:(x,y,z)=>y<.36&&z>-.6});for(const s of[-1,1])ell(body,s*.52,.3,.3,.22,.05,.12,'#4a69b3');ell(body,0,.99,.15,.06,.02,.04,'#3b558f');
  hp=[0,.5,.6];eyes(head,.31,.58,.8,.05,.06);blush(head,.36,.44,.76);ell(head,0,.36,.92,.12,.015,.02,'#2b3f70');
  const G=NG();ell(G,0,.55,-1.12,.17,.15,.34,Bl);for(const s of[-1,1])ell(G,s*.28,.6,-1.42,.3,.05,.16,Bl);legs.push({G,pivot:[0,.55,-.82]})}
 if(k===7){// bunny
  ell(body,0,.25,0,.2,.2,.24,'#f4eee6');ell(body,0,.3,-.24,.07,.07,.07,'#ffffff');
  hp=[0,.33,.14];ell(head,0,.4,.24,.15,.14,.14,'#f4eee6');for(const s of[-1,1]){ell(head,s*.06,.62,.2,.04,.13,.025,'#f4eee6');ell(head,s*.06,.62,.218,.022,.1,.01,'#f7b3c4')}
  ell(head,0,.39,.37,.02,.016,.012,'#f48aa3');eyes(head,.065,.43,.35,.025,.03);blush(head,.1,.37,.33);
  for(const s of[-1,1]){leg(s*.08,.14,.12,.06,.04,.06,'#f4eee6');const G=NG();ell(G,s*.11,.05,-.08,.05,.04,.09,'#efe6da');legs.push({G,pivot:[s*.11,.12,-.08]})}}
 if(k===8){// fox
  const O='#e8813a',Wt='#fff7ee';
  ell(body,0,.32,0,.17,.17,.3,O,{col:Wt,f:(x,y,z)=>z>.16&&y<.34});ell(body,0,.38,-.4,.1,.1,.22,O,{col:Wt,f:(x,y,z)=>z<-.53});
  hp=[0,.4,.22];ell(head,0,.45,.32,.15,.14,.15,O,{col:Wt,f:(x,y,z)=>y<.43&&z>.36});ell(head,0,.41,.46,.06,.05,.07,Wt);ell(head,0,.42,.53,.022,.018,.014,'#1a1220');
  for(const s of[-1,1])cone(head,[s*.08,.55,.3],[s*.12,.71,.29],.055,[O,O,'#3a2a22']);eyes(head,.06,.48,.44,.026,.03);blush(head,.1,.42,.42);
  for(const sx of[-1,1])for(const sz of[-1,1])leg(sx*.09,.2,sz*.17,.1,.04,.1,'#3a2a22')}
 if(k===9){// llama
  const C='#f3e6cf';ell(body,0,.62,0,.22,.22,.32,C);ell(body,0,.8,0,.19,.04,.17,'#ff6fa8');ell(body,0,.81,0,.12,.042,.18,'#2fe6ff');ell(body,0,.66,-.32,.06,.06,.06,C);
  hp=[0,.8,.24];ell(head,0,.92,.26,.09,.22,.09,C);ell(head,0,1.12,.3,.11,.11,.14,C);ell(head,0,1.08,.42,.07,.06,.06,'#e8d6b8');
  for(const s of[-1,1])ell(head,s*.06,1.28,.26,.025,.08,.025,C);eyes(head,.06,1.15,.4,.026,.032);blush(head,.085,1.08,.4);
  for(const sx of[-1,1])for(const sz of[-1,1])leg(sx*.12,.42,sz*.2,.21,.05,.21,C,'#8a6a4a')}
 const rel=(G,p)=>{for(let i=0;i<G.p.length;i+=3){G.p[i]-=p[0];G.p[i+1]-=p[1];G.p[i+2]-=p[2]}return G};
 return{body,head:rel(head,hp),hp,legs:legs.map(l=>({G:rel(l.G,l.pivot),pivot:l.pivot}))}}


// The herd: movement, pens, babies, feeding, coming and going, and the sea animals.
// cell(x,y,z): current type (-1 air, WATER sea). natural(x,y,z): untouched island ground. glow(): positions of glowing blocks.
// now(): clock in ms (real time, so babies grow and animals get hungry between visits). since: when this world was last open.
// All randomness comes from rand so tests can repeat a run.
const NL=SIZE*SIZE,NN=NL*(MAXY-MINY);
const ni=(x,y,z)=>(x+HALF)+(z+HALF)*SIZE+(y-MINY)*NL;
const nx_=n=>n%SIZE-HALF,nz_=n=>Math.floor(n%NL/SIZE)-HALF,ny_=n=>Math.floor(n/NL)+MINY;
const DIRS=[[1,0],[-1,0],[0,1],[0,-1]],DIR8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
export const isEdge=(x,z)=>x===-HALF||x===HALF-1||z===-HALF||z===HALF-1;
const HOUR=36e5;
export const TIMES={GROW:48*HOUR,BREED:3*HOUR,FULL:12*HOUR,HUNGRY:24*HOUR,STARVE:72*HOUR,ESCAPE_GAP:24*HOUR,ESCAPE_WAIT:25};
// player(): where the player stands {x,y,z,fast} or null (island view). Animals the player bumps or taps follow her for a while,
// so she can lead them into a pen; wild ones step away when she runs at them, so she can herd them.
export function createHerd({cell,natural,glow=()=>[],saved=[],now=()=>Date.now(),since=0,lastEscape=0,rand=Math.random,onEvent=()=>{},player=()=>null,kinds=[0,1,2,3],unicornBoost=false}){
 const list=[];let uid=1,spawnT=4,checkI=0,checkT=0,dirty=true,caught=false,clock=0,breedT=20,regions=[],escape=null,swimOk=null;
 const inXZ=(x,z)=>x>=-HALF&&x<HALF&&z>=-HALF&&z<HALF;
 const solid=t=>t>=0&&t!==WATER;
 const farm=a=>isFarm(a.k);
 function stand(x,y,z,k=0){if(!inXZ(x,z)||y<=MINY||y>=MAXY-1)return false;const A=ANIMALS[k];
  if(A.zone==='icy'&&(!icy(x,z)||colKind(x,z)<1))return false;
  const c=cell(x,y,z);
  if(c===-1)return solid(cell(x,y-1,z));
  if(c!==WATER||!A.water||cell(x,y+1,z)!==-1)return false;
  return A.water==='swim'||solid(cell(x,y-1,z))}
 function nbrs(n,k,out){out.length=0;const x=nx_(n),y=ny_(n),z=nz_(n),wet=!!ANIMALS[k].water;
  for(const[dx,dz]of DIRS){const X=x+dx,Z=z+dz;if(!inXZ(X,Z))continue;
   if(stand(X,y,Z,k)){out.push(ni(X,y,Z));continue}
   const here=cell(X,y,Z);
   if((here===-1||wet&&here===WATER)&&stand(X,y-1,Z,k)){out.push(ni(X,y-1,Z));continue}
   if(natural(X,y,Z)&&cell(x,y+1,z)===-1&&stand(X,y+1,Z,k))out.push(ni(X,y+1,Z))}
  return out}
 const mark=new Uint32Array(NN),par=new Int32Array(NN),dep=new Uint16Array(NN);let gen=0;const Q=new Int32Array(8192),NB=[];
 // breadth-first walk from node s. goal(n) -> path to the first goal; otherwise the list of nodes reached.
 function bfs(s,k,maxD,goal,maxN=6000){gen++;let h=0,t=0;Q[t++]=s;mark[s]=gen;par[s]=-1;dep[s]=0;const seen=[];
  while(h<t){const n=Q[h++];seen.push(n);if(goal&&goal(n)){const p=[];let c=n;while(c!==s){p.push(c);c=par[c]}return p.reverse()}
   if(dep[n]>=maxD||t>=maxN)continue;for(const m of nbrs(n,k,NB))if(mark[m]!==gen){mark[m]=gen;par[m]=n;dep[m]=dep[n]+1;if(t<Q.length)Q[t++]=m}}
  return goal?null:seen}
 const edgeGoal=n=>isEdge(nx_(n),nz_(n));
 const canLeaveFrom=(n,k)=>!!bfs(n,k,400,edgeGoal);
 const canLeave=a=>canLeaveFrom(ni(a.x,a.y,a.z),a.k);
 const growth=a=>a.born?Math.min(1,Math.max(0,(now()-a.born)/TIMES.GROW)):1;
 const adult=a=>growth(a)>=1;
 const hungry=a=>farm(a)&&a.pen&&now()-a.fed>TIMES.HUNGRY;
 const starving=a=>farm(a)&&a.pen&&now()-a.fed>TIMES.STARVE;
 function add(k,x,y,z,pen){const a={id:uid++,k,x,y,z,fx:x,fy:y,fz:z,prog:1,path:[],mode:'idle',timer:.5+rand()*2,life:ANIMALS[k].sea?Infinity:60+rand()*80,pen:!!pen,stay:0,hop:0,h:rand()*Math.PI*2,sc:pen?1:0,act:'',phase:0,leaving:false,gone:false,born:0,fed:0,jump:0,hintT:rand()*4,follow:0,fleeT:0,nearT:0};list.push(a);return a}
 // wild visitors: only kinds she has unlocked. unicorns come 4 times as often on a rainbow day
 function pickKind(){const W=k=>kinds.includes(k)?ANIMALS[k].w*(k===3&&unicornBoost?4:1):0,tot=ANIMALS.reduce((s,a,k)=>s+W(k),0);let r=rand()*tot;for(let i=0;i<ANIMALS.length;i++){r-=W(i);if(r<0)return i}return 0}
 const target=a=>a.path.length?a.path[a.path.length-1]:-1;
 const busy=(x,y,z,not)=>list.some(a=>a!==not&&!a.gone&&!a.sw&&(a.x===x&&a.y===y&&a.z===z||a.path.length&&a.path[0]===ni(x,y,z)));
 function floorAt(x,z,top=MAXY-2,k=0){for(let y=top;y>MINY;y--)if(stand(x,y,z,k))return y;return null}
 function spawnEdge(){for(let tries=0;tries<40;tries++){const s=Math.floor(rand()*4),v=Math.floor(rand()*SIZE)-HALF,x=s<2?(s?HALF-1:-HALF):v,z=s<2?v:(s===2?HALF-1:-HALF);
  if(colKind(x,z)>1||icy(x,z)||!stand(x,0,z)||!natural(x,-1,z)||busy(x,0,z))continue;const a=add(pickKind(),x,0,z);a.timer=0;onEvent('spawn',a);return a}return null}
 function spawnInland(){for(let tries=0;tries<60;tries++){const x=Math.floor(rand()*(SIZE-8))-HALF+4,z=Math.floor(rand()*(SIZE-8))-HALF+4;
  if(colKind(x,z)>0||!stand(x,0,z)||!natural(x,-1,z)||busy(x,0,z)||!canLeaveFrom(ni(x,0,z),0))continue;return add(pickKind(),x,0,z)}return null}// never inside a pen
 function spawnPenguin(){for(let tries=0;tries<80;tries++){const x=Math.floor(rand()*SIZE)-HALF,z=-HALF+Math.floor(rand()*8);if(!icy(x,z))continue;
  const y=floorAt(x,z,2,4);if(y===null||busy(x,y,z))continue;return add(4,x,y,z)}return null}
 // sea animals swim on a flat grid of sea columns: turtles along the warm south coast, whales in its deeper water
 function okCol(x,z,k){if(!inXZ(x,z)||icy(x,z)||cell(x,-1,z)!==WATER||cell(x,0,z)!==-1)return false;return k===5?z>=HALF-14:(z>=HALF-14||x>=HALF-14)&&cell(x,-2,z)===WATER}
 function swimCols(k){if(!swimOk)swimOk={};if(!swimOk[k]){const L=[];for(let x=-HALF;x<HALF;x++)for(let z=-HALF;z<HALF;z++)if(okCol(x,z,k))L.push([x,z]);swimOk[k]=L}return swimOk[k]}
 function spawnSwimmer(k){const L=swimCols(k);if(L.length<6)return null;const[x,z]=L[Math.floor(rand()*L.length)];const a=add(k,x,-1,z);a.sw=true;a.px=x+.5;a.pz=z+.5;a.sc=1;a.dive=8+rand()*10;a.rise=0;return a}
 function swimPath(a,tx,tz){const k=a.k,sx=Math.floor(a.px),sz=Math.floor(a.pz),key=(x,z)=>x+','+z,prev=new Map([[key(sx,sz),null]]),q=[[sx,sz]];
  for(let h=0;h<q.length&&h<3000;h++){const[x,z]=q[h];if(x===tx&&z===tz){const p=[];let c=key(x,z);while(c){const[a1,b1]=c.split(',').map(Number);p.push([a1,b1]);c=prev.get(c)}p.pop();return p}
   for(const[dx,dz]of DIR8){const X=x+dx,Z=z+dz,K2=key(X,Z);if(prev.has(K2)||!okCol(X,Z,k))continue;if(dx&&dz&&(!okCol(x+dx,z,k)||!okCol(x,z+dz,k)))continue;prev.set(K2,key(x,z));q.push([X,Z])}}
  return null}
 for(const s of saved){if(!Array.isArray(s)||s.length<4)continue;const[k,x,y,z]=s.slice(0,4).map(v=>Math.round(+v||0));if(!ANIMALS[k]||!isFarm(k)||!inXZ(x,z))continue;
  let Y=stand(x,y,z,k)?y:floorAt(x,z,Math.min(MAXY-2,y+3),k);if(Y===null)continue;const a=add(k,x,Y,z,true);a.born=+s[4]||0;a.fed=+s[5]||since||now()}
 const wild=()=>list.filter(a=>farm(a)&&!a.pen&&!a.gone).length;
 const start=Math.max(0,3-wild());for(let i=0;i<start;i++)spawnInland();
 for(let i=0;i<5;i++)spawnPenguin();for(let i=0;i<4;i++)spawnSwimmer(5);for(let i=0;i<2;i++)spawnSwimmer(6);
 function setPath(a,p){a.path=p?p.reverse():[];a.prog=1}// stored reversed: next step at the end
 function decide(a){const k=a.k,me=ni(a.x,a.y,a.z);a.act='';a.timer=.4;
  if(a.leaving&&!a.pen){if(isEdge(a.x,a.z)){a.gone=true;onEvent('leave',a);return}const p=bfs(me,k,200,edgeGoal);if(p){setPath(a,p);return}a.timer=2;return}
  if(a.stay>0)return;
  if(a.follow>0){const P=player();if(P){const d=Math.hypot(P.x-(a.x+.5),P.z-(a.z+.5));
    if(d>18){a.follow=0}else if(d<1.7){a.act='look';a.timer=.3;return}
    else{const p=bfs(me,k,20,n=>n!==me&&Math.abs(nx_(n)+.5-P.x)<=1.5&&Math.abs(nz_(n)+.5-P.z)<=1.5&&Math.abs(ny_(n)-P.y)<=1.6&&!busy(nx_(n),ny_(n),nz_(n),a));
     if(p){setPath(a,p.slice(0,3));a.timer=.15;return}a.act='look';a.timer=.5;return}}}
  const r=rand(),below=a.y-1,inW=cell(a.x,a.y,a.z)===WATER;
  if((k===0||k===2)&&r<.45&&cell(a.x,below,a.z)===100&&natural(a.x,below,a.z)){a.act='graze';a.timer=2.5+rand()*3;return}
  if((k===1||k===4)&&r<(k===4?.45:.35)&&!inW){const p=bfs(me,k,12,n=>cell(nx_(n),ny_(n),nz_(n))===WATER);if(p){setPath(a,p);a.act='wade';return}}
  if((k===1||k===4)&&inW&&r<.6){a.act='splash';a.timer=3+rand()*3;return}
  if(k===3&&r<.4){const G=glow().filter(g=>Math.abs(g[0]-a.x)+Math.abs(g[2]-a.z)<12);if(G.length){const near=n=>{const x=nx_(n),y=ny_(n),z=nz_(n);return G.some(g=>Math.abs(g[0]-x)<=1&&Math.abs(g[2]-z)<=1&&Math.abs(g[1]-y)<=2)};
   if(near(me)){a.act='sparkle';a.timer=3+rand()*3;return}const p=bfs(me,k,14,near);if(p){setPath(a,p);a.act='sparkle';return}}}
  if(r<.8){const seen=bfs(me,k,6).filter(n=>n!==me&&!busy(nx_(n),ny_(n),nz_(n),a));if(seen.length){const g=seen[Math.floor(rand()*seen.length)];setPath(a,bfs(me,k,6,n=>n===g));if(a.path.length)return}}
  a.timer=1.2+rand()*3}
 function snap(a){const Y=floorAt(a.x,a.z,Math.min(MAXY-2,a.y+2),a.k);if(Y!==null&&Y>=a.y-6){a.y=Y;a.fy=Y;a.fx=a.x;a.fz=a.z;a.path=[];a.prog=1;return true}
  for(const[dx,dz]of DIRS){const X=a.x+dx,Z=a.z+dz;if(!inXZ(X,Z))continue;const y2=floorAt(X,Z,Math.min(MAXY-2,a.y+2),a.k);if(y2!==null){a.x=X;a.z=Z;a.y=y2;a.fx=X;a.fy=y2;a.fz=Z;a.path=[];a.prog=1;return true}}
  return false}
 function penCheck(a){if(a.gone||!farm(a))return;const out=canLeave(a);
  if(!out&&!a.pen){a.pen=true;a.leaving=false;a.follow=0;if(!a.fed)a.fed=now();onEvent('pen',a)}
  else if(out&&a.pen){a.pen=false;a.life=50+rand()*60;onEvent('free',a)}}
 // pens: the floor each penned animal can reach. room for one animal per 6 floor squares, at least 2.
 function scanRegions(){regions=[];const done=new Set();
  for(const a of list){if(!a.pen||a.gone||!farm(a)||done.has(a))continue;const nodes=bfs(ni(a.x,a.y,a.z),a.k,400,null,4000),set=new Set(nodes);
   const members=list.filter(b=>b.pen&&!b.gone&&farm(b)&&set.has(ni(b.x,b.y,b.z)));members.forEach(b=>done.add(b));
   regions.push({nodes,set,members,cap:Math.max(2,Math.floor(nodes.length/6))})}}
 function parents(R,k){return R.members.filter(b=>b.k===k&&adult(b)&&b.fed>0).sort((p,q)=>q.fed-p.fed)}
 function birth(R,k,born,quiet){const P=parents(R,k)[0],free=R.nodes.filter(n=>!busy(nx_(n),ny_(n),nz_(n))&&stand(nx_(n),ny_(n),nz_(n),k));if(!free.length)return null;
  free.sort((m,n)=>(Math.abs(nx_(m)-P.x)+Math.abs(nz_(m)-P.z))-(Math.abs(nx_(n)-P.x)+Math.abs(nz_(n)-P.z)));const n=free[Math.floor(rand()*Math.min(4,free.length))];
  const b=add(k,nx_(n),ny_(n),nz_(n),true);b.born=born;b.fed=Math.max(P.fed,born);b.sc=quiet?1:0;R.members.push(b);if(!quiet)onEvent('baby',b);return b}
 function catchUp(){const t=now(),el=since?t-since:0;let born=0;if(el<6e4)return;
  for(const R of regions)for(const k of FARM_KINDS){const P=parents(R,k);if(P.length<2)continue;
   const win=Math.min(el,Math.max(0,P[1].fed+TIMES.HUNGRY-since)),e=win/TIMES.BREED;let n=Math.floor(e)+(rand()<e%1?1:0);
   n=Math.min(n,3,R.cap-R.members.length);for(let i=0;i<n;i++)if(birth(R,k,since+rand()*win,true))born++}
  if(born)onEvent('babiesAway',born)}
 function breedTick(){for(const R of regions){if(R.members.length>=R.cap)continue;for(const k of FARM_KINDS){const P=parents(R,k);if(P.length<2||now()-P[1].fed>TIMES.HUNGRY)continue;
  if(rand()<20e3/TIMES.BREED){birth(R,k,now());return}}}}
 // a hungry penned animal jumps its fence: find the nearest floor outside from which it can reach the island edge
 function jumpOut(a){for(let r=2;r<=9;r++)for(let dx=-r;dx<=r;dx++)for(const dz of[r-Math.abs(dx),-(r-Math.abs(dx))]){const X=a.x+dx,Z=a.z+dz;if(!inXZ(X,Z))continue;
   const Y=floorAt(X,Z,Math.min(MAXY-2,a.y+3),a.k);if(Y===null||busy(X,Y,Z,a)||!canLeaveFrom(ni(X,Y,Z),a.k))continue;
   a.fx=a.x;a.fy=a.y;a.fz=a.z;a.x=X;a.y=Y;a.z=Z;a.prog=0;a.jump=Math.hypot(dx,dz);a.path=[];a.pen=false;a.leaving=true;a.stay=0;return true}
  return false}
 function swimUpdate(a,dt){const sp=ANIMALS[a.k].speed;
  if(!okCol(Math.floor(a.px),Math.floor(a.pz),a.k)){const L=swimCols(a.k);let best=null,bd=9;for(const[x,z]of L){const d=Math.hypot(x+.5-a.px,z+.5-a.pz);if(d<bd){bd=d;best=[x,z]}}
   if(!best){a.gone=true;return}a.px=best[0]+.5;a.pz=best[1]+.5;a.path=[]}
  a.moving=false;
  {const P=player();if(P&&(a.nearT-=dt)<=0&&Math.hypot(P.x-a.px,P.z-a.pz)<2.6&&P.y<1.5){a.nearT=7;onEvent('fx',{type:'heart',a});if(a.k===6){a.rise=2.2;onEvent('fx',{type:'spout',a})}onEvent('greet',a)}}
  if(a.stay>0){a.dx=0;a.dz=0;return}
  if(a.path.length){const[tx,tz]=a.path[a.path.length-1],dx=tx+.5-a.px,dz=tz+.5-a.pz,d=Math.hypot(dx,dz);
   if(d<.08){a.path.pop()}else{const st=Math.min(d,sp*dt);a.px+=dx/d*st;a.pz+=dz/d*st;a.dx=dx;a.dz=dz;a.moving=true;a.phase+=dt*sp*6}}
  else if((a.timer-=dt)<=0){a.timer=2+rand()*4;const L=swimCols(a.k).filter(([x,z])=>Math.abs(x-a.px)+Math.abs(z-a.pz)<16);if(L.length){const[x,z]=L[Math.floor(rand()*L.length)];const p=swimPath(a,x,z);if(p)a.path=p}}
  if(a.k===6){a.dive-=dt;if(a.dive<=0){a.dive=9+rand()*10;a.rise=2.2;onEvent('fx',{type:'spout',a})}if(a.rise>0)a.rise=Math.max(0,a.rise-dt)}}
 function update(dt){dt=Math.min(dt,.1);clock+=dt;swimOk=dirty?null:swimOk;
  for(let i=list.length-1;i>=0;i--){const a=list[i];
   if(a.gone){a.sc-=dt*2.5;if(a.sc<=0)list.splice(i,1);continue}
   if(a.sc<1)a.sc=Math.min(1,a.sc+dt*2.5);
   if(a.hop>0)a.hop=Math.max(0,a.hop-dt);if(a.stay>0)a.stay=Math.max(0,a.stay-dt);
   if(a.sw){swimUpdate(a,dt);continue}
   if(a.follow>0){a.follow=Math.max(0,a.follow-dt);if(a.follow>0&&a.prog>=1&&!a.path.length&&a.timer>.3)a.timer=.3}
   if(!a.follow&&a.stay<=0&&!a.pen&&(a.fleeT-=dt)<=0){a.fleeT=.3;const P=player();if(P&&P.fast){const d=Math.hypot(P.x-(a.x+.5),P.z-(a.z+.5));
    if(d<2.4&&Math.abs(P.y-a.y)<1.6){const me=ni(a.x,a.y,a.z),far=bfs(me,a.k,4).filter(n=>!busy(nx_(n),ny_(n),nz_(n),a)).sort((m,n)=>Math.hypot(P.x-nx_(n)-.5,P.z-nz_(n)-.5)-Math.hypot(P.x-nx_(m)-.5,P.z-nz_(m)-.5))[0];
     if(far!==undefined&&far!==me){const p=bfs(me,a.k,4,n=>n===far);if(p){setPath(a,p);a.act='';a.hop=.3}}}}}
   if(farm(a)&&!a.pen&&!a.leaving){a.life-=dt;if(a.life<=0&&a.stay<=0){a.leaving=true;a.path=[];a.timer=0}}
   if(hungry(a)&&(a.hintT-=dt)<=0){a.hintT=3.5+rand()*2;onEvent('fx',{type:'food',a})}
   if(a.prog>=1&&!stand(a.x,a.y,a.z,a.k)&&!snap(a)){a.gone=true;onEvent('leave',a);continue}
   const sp=ANIMALS[a.k].speed*(a.leaving?1.2:1)*(a.born&&!adult(a)?.8:1);
   if(a.prog<1){a.prog+=dt*(a.jump?1.1:sp*(a.fy!==a.y?.75:1));a.phase+=dt*sp*9;if(a.prog>=1){a.prog=1;a.jump=0;a.fx=a.x;a.fy=a.y;a.fz=a.z}}
   if(a.prog>=1){
    if(a.path.length&&a.stay<=0){const n=a.path[a.path.length-1],X=nx_(n),Y=ny_(n),Z=nz_(n);
     if(nbrs(ni(a.x,a.y,a.z),a.k,NB).includes(n)&&!busy(X,Y,Z,a)){a.path.pop();a.fx=a.x;a.fy=a.y;a.fz=a.z;a.x=X;a.y=Y;a.z=Z;a.prog=0}
     else{a.path=[];a.timer=.6+rand()}}
    else{a.timer-=dt;if(a.act==='graze'&&rand()<dt*1.5)onEvent('fx',{type:'grass',a});if(a.act==='splash'&&rand()<dt*2)onEvent('fx',{type:'splash',a});if(a.act==='sparkle'&&rand()<dt*3)onEvent('fx',{type:'sparkle',a});if(a.timer<=0)decide(a)}}
   if(a.k===3&&a.prog<1&&rand()<dt*2)onEvent('fx',{type:'sparkle',a});
  }
  if(dirty){dirty=false;list.forEach(penCheck);scanRegions();
   if(!caught){caught=true;catchUp();const S=list.filter(starving).sort((p,q)=>p.fed-q.fed);
    if(S.length&&now()-lastEscape>TIMES.ESCAPE_GAP){escape={a:S[0],at:clock+TIMES.ESCAPE_WAIT};onEvent('hungry',S.length)}else if(list.some(hungry))onEvent('hungry',0)}}
  else if((checkT-=dt)<=0&&list.length){checkT=.4;const a=list[checkI++%list.length];if(farm(a)&&!a.sw){const was=a.pen;penCheck(a);if(was!==a.pen)scanRegions()}}
  if((breedT-=dt)<=0){breedT=20;scanRegions();breedTick()}
  if(escape&&clock>=escape.at){const a=escape.a;escape=null;if(!a.gone&&starving(a)&&jumpOut(a)){scanRegions();onEvent('escape',a)}}
  if((spawnT-=dt)<=0){spawnT=16+rand()*20;if(wild()<4&&list.filter(a=>farm(a)&&!a.gone).length<18)spawnEdge();
   if(list.filter(a=>a.k===4&&!a.gone).length<5)spawnPenguin();for(const k of[5,6])if(list.filter(a=>a.k===k&&!a.gone).length<(k===5?4:2))spawnSwimmer(k)}
 }
 // where to draw an animal right now: feet position, heading, pose numbers and how grown it is (0 newborn, 1 adult)
 function pose(a){const g=growth(a);
  if(a.sw){const base=a.k===6?-1.05:-.78,bob=a.k===6?.06*Math.sin(clock*.5+a.id)+(a.rise>0?.2*Math.sin(Math.min(1,a.rise/2.2)*Math.PI):0):.05*Math.sin(clock*1.3+a.id);
   return{x:a.px,y:base+bob,z:a.pz,moving:a.moving,dx:a.dx||0,dz:a.dz||0,g:1}}
  const t=a.prog,x=a.fx+(a.x-a.fx)*t,z=a.fz+(a.z-a.fz)*t,wet=(X,Y,Z)=>cell(X,Y,Z)===WATER?.42:0;
  let y=a.fy+(a.y-a.fy)*t+wet(a.fx,a.fy,a.fz)*(1-t)+wet(a.x,a.y,a.z)*t;if(a.jump)y+=Math.sin(t*Math.PI)*(1.4+a.jump*.15);else if(a.fy!==a.y)y+=Math.sin(t*Math.PI)*.35;
  if(a.hop>0)y+=Math.sin(a.hop/.45*Math.PI)*.35;return{x:x+.5,y,z:z+.5,moving:t<1,dx:a.x-a.fx,dz:a.z-a.fz,g}}
 return{list,update,pose,growth,hungry,changed(){dirty=true},
  // she bumped or tapped it in character view: it comes along with her for 30 seconds
  lead(a){if(a.sw){this.tap(a);return}a.follow=30;a.stay=0;a.hop=.45;a.path=[];a.act='';a.timer=.2;if(!a.pen){a.leaving=false;a.life=Math.max(a.life,60)}onEvent('fx',{type:'heart',a});onEvent('follow',a)},
  tap(a){a.stay=a.sw?6:25;a.follow=0;a.hop=a.sw?0:.45;a.path=[];a.act='';a.timer=.3;if(farm(a)&&!a.pen){a.leaving=false;a.life=Math.max(a.life,40)}if(a.k===6){a.rise=2.2;onEvent('fx',{type:'spout',a})}onEvent('fx',{type:'heart',a})},
  // feed penned animals that have not eaten in 12 hours, hungriest first. returns how many ate and how many wanted to.
  feed(avail){const t=now(),want=list.filter(a=>farm(a)&&a.pen&&!a.gone&&t-a.fed>TIMES.FULL).sort((p,q)=>p.fed-q.fed),n=Math.max(0,Math.min(avail,want.length));
   for(const a of want.slice(0,n)){a.fed=t;a.hop=.45;onEvent('fx',{type:'food',a});onEvent('fx',{type:'heart',a})}if(escape&&escape.a.fed===t)escape=null;return{fed:n,want:want.length}},
  occupied:(x,y,z)=>list.some(a=>!a.gone&&!a.sw&&(a.x===x&&a.y===y&&a.z===z||a.prog<1&&a.fx===x&&a.fy===y&&a.fz===z)),
  pens:()=>list.filter(a=>farm(a)&&a.pen&&!a.gone).length,
  // a baby animal (from a mystery chest) appears next to x,z and follows the player
  baby(k,x,z){for(let r=1;r<6;r++)for(let dx=-r;dx<=r;dx++)for(const dz of[r-Math.abs(dx),-(r-Math.abs(dx))]){const X=Math.floor(x)+dx,Z=Math.floor(z)+dz;if(!inXZ(X,Z))continue;
    const Y=floorAt(X,Z,MAXY-2,k);if(Y===null||busy(X,Y,Z))continue;const a=add(k,X,Y,Z);a.born=now();a.sc=0;a.follow=40;a.life=160;onEvent('spawn',a);return a}return null},
  save:()=>list.filter(a=>farm(a)&&a.pen&&!a.gone).slice(0,40).map(a=>[a.k,a.x,a.y,a.z,Math.round(a.born),Math.round(a.fed)]),
  _stand:stand,_bfs:bfs,_spawnEdge:spawnEdge,_ni:ni,_regions:()=>regions,_escape:()=>escape}
}

/* ---------- the player ---------- */
// The player's own character in the block worlds: long wavy hair, white tee, sage pants, gray sneakers. Feet at y 0, facing +z, about 1.4 blocks tall.
// legs[0,1] are legs, legs[2,3] are arms, each with a pivot so they can swing.
export function avatarParts(){
 const body=NG(),head=NG(),legs=[],S='#f0c3a0',T='#f7f7fb',P='#a9b59a';
 const HC=['#8f5530','#a2653a','#b57947','#c48b56'],hc=y=>HC[y>.95?0:y>.8?1:y>.65?2:3];// darker roots, lighter honey ends
 ell(body,0,.62,0,.2,.22,.15,T);ell(body,0,.43,0,.18,.07,.14,P);
 // long wavy hair: strands of overlapping round bits that sway side to side as they fall
 const strand=(G,x0,z0,y0,y1,r0,r1,ph,amp=.03)=>{for(let y=y0;y>=y1;y-=.05){const f=(y0-y)/(y0-y1),r=r0+(r1-r0)*f;ell(G,x0+Math.sin(y*11+ph)*amp*(.4+f),y,z0-f*.03,r*1.05,r*1.9,r*.95,hc(y))}};
 for(let i=0;i<6;i++){const x=-.17+i*.068;strand(body,x,-.13-Math.abs(x)*.15,.96,.5,.08,.055,i*1.3)}// down the back
 for(const s of[-1,1]){strand(body,s*.2,.0,.98,.56,.06,.045,s*2+1,.025);strand(body,s*.16,.07,.96,.6,.05,.04,s*3,.02)}// over the shoulders
 const hp=[0,.86,0];ell(head,0,1.08,0,.22,.21,.2,S);
 // hair over the top and back of the head, parted in the middle, framing the face on both sides
 ell(head,0,1.15,-.05,.245,.19,.22,HC[0]);ell(head,0,1.04,-.09,.24,.2,.17,HC[1]);
 for(const s of[-1,1]){ell(head,s*.105,1.215,.115,.13,.07,.1,HC[0]);ell(head,s*.19,1.12,.09,.07,.13,.08,HC[0]);ell(head,s*.205,.99,.06,.06,.13,.08,HC[1])}
 // face, drawn on the front of the head: z of the head's surface at x,y
 const fz=(x,y)=>.2*Math.sqrt(Math.max(0,1-(x/.22)**2-((y-1.08)/.21)**2));
 for(const s of[-1,1]){const x=s*.07,y=1.075,z=fz(x,y);
  ell(head,x,y,z,.032,.034,.012,'#ffffff');ell(head,x,y-.003,z+.006,.026,.029,.01,'#6b4426');ell(head,x,y-.004,z+.011,.015,.018,.008,'#1f120b');
  ell(head,x-s*.01,y+.012,z+.016,.008,.008,.005,'#ffffff');// eye shine
  ell(head,x,y+.052,fz(x,y+.052)+.004,.035,.008,.008,'#8a5a36');// brows
  ell(head,s*.125,.995,fz(s*.125,.995)+.002,.035,.02,.01,'#f29a9a')}// rosy cheeks
 ell(head,0,1.025,fz(0,1.025)+.008,.02,.016,.016,'#e8ae8a');// nose
 // her big smile: a wide mouth, a row of top teeth, and skin above to curve it into a grin
 for(let x=-.05;x<=.0501;x+=.0071){const h=.02*(1-(x/.058)**2)+.004,z=fz(x,.99);ell(head,x,.998-h,z+.002,.012,h,.01,'#a2403f')}{const z=fz(0,.99);ell(head,0,.99,z+.007,.045,.0095,.008,'#ffffff')}
 for(const s of[-1,1]){const G=NG();ell(G,s*.09,.23,0,.08,.2,.085,P);ell(G,s*.09,.045,.04,.085,.05,.11,'#7d8084');ell(G,s*.09,.015,.04,.088,.018,.112,'#e8e8ea');legs.push({G,pivot:[s*.09,.42,0]})}
 for(const s of[-1,1]){const G=NG();ell(G,s*.23,.74,0,.07,.07,.07,T);ell(G,s*.25,.6,0,.055,.14,.055,S);ell(G,s*.26,.46,0,.05,.05,.05,S);legs.push({G,pivot:[s*.21,.8,0]})}
 const rel=(G,p)=>{for(let i=0;i<G.p.length;i+=3){G.p[i]-=p[0];G.p[i+1]-=p[1];G.p[i+2]-=p[2]}return G};
 return{body,head:rel(head,hp),hp,legs:legs.map(l=>({G:rel(l.G,l.pivot),pivot:l.pivot}))}}
