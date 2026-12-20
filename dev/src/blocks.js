// Starbeat blocks: looks for every block type, drawn in code, and the compact world format.
export const SIZE=32,HALF=16,MAXY=32;
const AL='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export const K=(x,y,z)=>x+','+y+','+z;
export function decode(d){const m=new Map();if(!d)return m;for(let i=0;i+3<d.length;i+=4){const x=AL.indexOf(d[i])-HALF,y=AL.indexOf(d[i+1]),z=AL.indexOf(d[i+2])-HALF,t=AL.indexOf(d[i+3]);if(x<-HALF||y<0||z<-HALF||t<0)continue;m.set(K(x,y,z),t)}return m}
export function encode(m){let s='';for(const[k,t]of m){const[x,y,z]=k.split(',').map(Number);s+=AL[x+HALF]+AL[y]+AL[z+HALF]+AL[t]}return s}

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
 aurora:c=>{const cols=['#2fe6ff','#6dff9e','#ffd23f','#ff3d9a','#9b3dff'];for(let y=0;y<16;y++)for(let x=0;x<16;x++){c.fillStyle=cols[Math.floor(((x+y)/32*5+ (x%4===0?.3:0)))%5];c.fillRect(x,y,1,1)}c.fillStyle='rgba(255,255,255,.6)';c.fillRect(0,0,16,1);c.fillRect(0,0,1,16)},
};
// id -> {t:[top,side,bottom], glow, see, anim}. anim = painted by ANIM[name] each frame in the builder. Order and ids must never change (they are saved).
export const LOOKS=[
 {t:['grassTop','grassSide','dirt']},{t:['dirt']},{t:['stone']},{t:['planks']},{t:['brick']},{t:['sand']},{t:['leaves']},
 {t:['glass'],see:1},{t:['logTop','logSide','logTop']},{t:['snowTop','snowSide','dirt']},{t:['ice']},
 {t:['neonPink'],glow:1},{t:['neonCyan'],glow:1},{t:['gold']},{t:['crystal'],glow:1},{t:['ember'],glow:1},{t:['shadow']},{t:['star'],glow:1},{t:['aurora'],glow:1},
 {t:['moonstone']},{t:['coral']},{t:['thunder'],glow:1},{t:['roseQuartz']},{t:['galaxy'],glow:1},{t:['comet'],glow:1},{t:['supernova'],glow:1,anim:'supernova'}];
export const GROUND_LOOK={t:['meadow','grassSide','dirt']};
TILES.neonPink=TILES.neon('#ff3d9a');TILES.neonCyan=TILES.neon('#2fe6ff');
const TN=Object.keys(TILES).filter(k=>k!=='neon'),COLS=8;
function atlas(){const cv=document.createElement('canvas');cv.width=COLS*TS;cv.height=Math.ceil(TN.length/COLS)*TS;const c=cv.getContext('2d');const pos={};
 TN.forEach((n,i)=>{const x=(i%COLS)*TS,y=Math.floor(i/COLS)*TS;c.save();c.translate(x,y);c.beginPath();c.rect(0,0,TS,TS);c.clip();TILES[n](c);c.restore();pos[n]=[x,y]});return{cv,pos}}
let ATLAS=null;
export const TS=16;
export function getAtlas(){return ATLAS=ATLAS||atlas()}
export function swatch(id){getAtlas();const L=LOOKS[id]||LOOKS[0],n=L.t[L.t.length>1?1:0],[x,y]=ATLAS.pos[n];const cv=document.createElement('canvas');cv.width=cv.height=16;const c=cv.getContext('2d');if(L.see){c.fillStyle='#3a5a7a';c.fillRect(0,0,16,16)}c.drawImage(ATLAS.cv,x,y,16,16,0,0,16,16);return cv.toDataURL()}

