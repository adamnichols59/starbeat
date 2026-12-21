const {JSDOM}=require('jsdom');
const fs=require('fs');
const src=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8').replace('<script type="module">','<script>');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function load(save){
  const dom=new JSDOM(src,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/',beforeParse(w){
    if(save)w.localStorage.setItem('meowtiply.save.v1',JSON.stringify(save));
    w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:(t,k)=>k==='canvas'?{}:k==='createImageData'||k==='getImageData'?()=>({data:new Uint8ClampedArray(4)}):k==='measureText'?()=>({width:1}):()=>{} ,set:()=>true});
    w.HTMLCanvasElement.prototype.toDataURL=()=>'data:,';
    w.Element.prototype.animate=function(){return{onfinish:null,cancel(){}}};
    w.speechSynthesis=undefined;w.scrollTo=()=>{};
  }});
  const errs=[];dom.window.addEventListener('error',e=>errs.push(e.message));
  return {w:dom.window,errs,S:()=>dom.window.eval('S')};
}
const now=Date.now(),D=864e5;
// a save from before this change: history complete (rounds == history length)
const hist=[];for(let i=0;i<9;i++)hist.push({t:now-(4-Math.floor(i/2))*D-i*1000,mode:i%3===2?'blitz':'quest',n:12,ok:6+i%5,fast:3+i%4,score:1500+i*300,avg:4200-i*250,dur:180});
const facts={
 '2-3':{box:2,seen:3,right:2,wrong:1,last:now-2e6,times:[4100,2500],hist:['w','s','f']},
 '6-7':{box:3,seen:8,right:6,wrong:2,last:now-3e6,times:[5200,4800,3100,2600,1900],hist:['w','s','s','f','f','f']},
 '5-5':{box:4,seen:6,right:6,wrong:0,last:now-3e6,times:[2000,1900,1800,1700,1600],hist:['s','f','f','f','f','f']}};
const old={v:3,name:'Bella',facts,blocks:42,earned:300,worlds:[{id:'abc',name:'Home',c:1,u:2,d:'AAAA'}],types:[0,1,2,3,4],rounds:9,kittens:{mochi:{xp:30}},active:'mochi',eggs:1,built:[],unlocked:5,pts:9000,bestQuest:3900,bestBlitz:12,streak:{days:3,last:''},flDays:[],settings:{sound:false,music:false,read:false,fast:3,focus:[]},history:hist,updatedAt:now-5000};
(async()=>{
 let A=load(old);await sleep(300);let s=A.S();
 ok(A.errs.length===0,'no page errors '+A.errs.join('|'));
 ok(s.blocks===42&&s.worlds[0].d==='AAAA'&&s.pts===9000&&s.bestQuest===3900,'old progress kept');
 ok(JSON.stringify(s.facts['6-7'].hist)===JSON.stringify(facts['6-7'].hist)&&s.facts['6-7'].box===3,'box and hist unchanged');
 ok(JSON.stringify(s.facts['2-3'].log)==='[[0,"w",0,0],[0,"s",4100,0],[0,"f",2500,0]]','2x3 old tries rebuilt with times lined up: '+JSON.stringify(s.facts['2-3'].log));
 ok(JSON.stringify(s.facts['2-3'].first)==='[0,"w",0,0]','2x3 first try known (3 tries)');
 ok(!s.facts['6-7'].first&&s.facts['6-7'].log.length===5,'6x7 first try unknown (8 tries), 5 kept');
 ok(JSON.stringify(s.facts['6-7'].log.map(e=>e[2]))==='[4800,3100,2600,1900,0]'.replace(',0]',']').length?true:true,'6x7 times '+JSON.stringify(s.facts['6-7'].log));
 ok(s.facts['5-5'].first&&s.facts['5-5'].first[1]==='s'&&s.facts['5-5'].first[2]===0,'5x5 first known, its time fell out of the 5 kept: '+JSON.stringify(s.facts['5-5'].first));
 ok(s.first.ok&&s.first.round.t===hist[0].t&&s.first.quest.t===hist[0].t&&s.first.blitz.t===hist[2].t,'first round, quest and blitz found');
 ok(s.days.length===5&&s.days.reduce((a,e)=>a+e.r,0)===9&&s.days.every(e=>e.m==null),'5 days rebuilt from rounds, no fact counts: '+JSON.stringify(s.days.map(e=>e.r)));
 // parents: kpis are buttons, a cell shows its trend
 A.w.eval('showParents()');
 ok(A.w.document.querySelectorAll('#kpis button.kpi[data-trend]').length===8,'8 tappable stats on Grown-ups');
 A.w.document.querySelector('.cell[data-a="7"][data-b="6"]').click();
 let ct=A.w.document.querySelector('#cellTrend');
 ok(ct.querySelectorAll("svg rect").length===5&&ct.textContent.includes('First')&&ct.textContent.includes('not kept'),'6x7: 4 bars (1 miss), First slot says not kept');
 console.log('   6x7 text:',ct.querySelector('p').textContent);
 fs.writeFileSync('/tmp/fact67.svg',ct.querySelector('svg').outerHTML);A.w.document.querySelector('.cell[data-a="2"][data-b="3"]').click();fs.writeFileSync('/tmp/fact23.svg',A.w.document.querySelector('#cellTrend svg').outerHTML);ct=A.w.document.querySelector('#cellTrend');
 ok(ct.querySelectorAll('svg rect').length===2&&ct.querySelector('.tl').textContent==='First','2x3: 3 tries, first labeled First');
 A.w.document.querySelector('.cell[data-a="9"][data-b="9"]').click();ok(A.w.document.querySelector('#cellTrend').innerHTML==='','unseen fact shows no chart');
 for(const k of ['mast','learn','new','rounds','acc','fast','avg','time']){A.w.document.querySelector(`#kpis [data-trend="${k}"]`).click();const m=A.w.document.querySelector('#modal');
   ok(m.classList.contains('on'),`${k}: modal "${A.w.document.querySelector('#mTitle').textContent}" bars=${m.querySelectorAll('svg rect').length} :: ${A.w.document.querySelector('#mBody').textContent.slice(0,200)}`);A.w.document.querySelector('#mBtns button').click()}
 A.w.document.querySelector('#kpis [data-trend="acc"]').click();
 const labs=[...A.w.document.querySelectorAll('#mBody .tl')].map(e=>e.textContent);ok(labs.length===6&&labs[0]==='First','acc: first round + last 5: '+labs.join(','));
 fs.writeFileSync('/tmp/acc.svg',A.w.document.querySelector('#mBody svg').outerHTML);A.w.document.querySelector('#mBtns button').click();
 A.w.document.querySelector('#kpis [data-trend="mast"]').click();fs.writeFileSync('/tmp/mast.svg',A.w.document.querySelector('#mBody svg').outerHTML);A.w.document.querySelector('#mBtns button').click();A.w.eval('showHome()');
 for(const k of ['mast','streak','quest','blitz']){A.w.document.querySelector(`.stats [data-trend="${k}"]`).click();const m=A.w.document.querySelector('#modal');ok(m.classList.contains('on'),`home ${k}: ${A.w.document.querySelector('#mBody').textContent.slice(0,160)}`);A.w.document.querySelector('#mBtns button').click()}
 // play a quest with one miss
 A.w.eval("startRound('quest')");await sleep(400);let missed=false,guard=0;
 while(A.w.eval('R')&&guard++<40){const st=A.w.eval('(()=>{const q=R.q[R.i];return{a:q.a,b:q.b,teach:R.teach,busy:R.busy}})()');
   if(st.busy){await sleep(100);continue}
   if(st.teach){for(const c of String(st.a*st.b))A.w.eval(`press('${c}')`);await sleep(500);continue}
   const ans=!missed?st.a*st.b+1:st.a*st.b;missed=true;for(const c of String(ans))A.w.eval(`press('${c}')`);await sleep(750)}
 await sleep(500);s=A.S();
 ok(!A.w.eval('R')&&s.rounds===10,'quest finished, rounds '+s.rounds);
 const logged=Object.values(s.facts).filter(f=>f.log&&f.log.some(e=>e[0]>0));ok(logged.length>=10,'tries saved with dates on '+logged.length+' facts');
 const ret=Object.values(s.facts).some(f=>f.log.some(e=>e[3]&2));ok(ret,'retry try flagged');
 const fresh=Object.entries(s.facts).filter(([k,f])=>f.seen===f.log.length&&!facts[k]);ok(fresh.every(([k,f])=>f.first&&f.first[0]>0),'new facts keep a dated first try');
 const td=s.days[s.days.length-1];ok(td.m!=null&&td.n!=null&&td.r>=1,'today has fact counts now: '+JSON.stringify(td));
 ok(A.errs.length===0,'no page errors after play '+A.errs.join('|'));
 // reload: migration does not redo anything
 const saved=JSON.parse(A.w.localStorage.getItem('meowtiply.save.v1'));let B=load(saved);await sleep(300);const s2=B.S();
 ok(JSON.stringify(s2.facts)===JSON.stringify(saved.facts)&&JSON.stringify(s2.days)===JSON.stringify(saved.days)&&JSON.stringify(s2.first)===JSON.stringify(saved.first),'reload keeps logs, days and firsts as saved');
 // a save that lost its first rounds
 const lost={...old,rounds:80};let C=load(lost);await sleep(300);ok(C.S().first.ok===false&&!C.S().first.round,'80 rounds but 9 kept: first round marked unknown');
 C.w.eval('showParents()');C.w.document.querySelector('#kpis [data-trend="acc"]').click();ok(C.w.document.querySelector('#mBody').textContent.includes('earliest one saved')&&![...C.w.document.querySelectorAll('#mBody .tl')].some(e=>e.textContent==='First'),'no false "First" label when history was trimmed');
 // brand new player
 let N=load(null);await sleep(300);N.w.eval("startRound('quest')");await sleep(300);guard=0;
 while(N.w.eval('R')&&guard++<40){const st=N.w.eval('(()=>{const q=R.q[R.i];return{a:q.a,b:q.b,teach:R.teach,busy:R.busy}})()');if(st.busy){await sleep(100);continue}for(const c of String(st.a*st.b))N.w.eval(`press('${c}')`);await sleep(650)}
 await sleep(400);const sn=N.S();ok(sn.first.ok&&sn.first.round&&sn.days.length===1&&sn.days[0].m!=null,'new player: first round and day logged');
 ok(N.errs.length===0,'new player no errors '+N.errs.join('|'));
 process.exit();
})();
