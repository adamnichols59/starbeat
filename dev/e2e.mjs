import puppeteer, {KnownDevices} from 'puppeteer';
const URL='http://localhost:8765/';const out='/home/user/shots/';
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const browser=await puppeteer.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const page=await browser.newPage();
await page.emulate(KnownDevices['iPhone 13']);
const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
// an existing v2 save: 85 blocks unspent, Watchtower built, 1 fact
const v2={v:2,name:'Bella',facts:{'2-3':{box:2,seen:2,right:2,wrong:0,last:Date.now()-1e6,times:[1500],hist:['f','f']}},blocks:85,earned:0,rounds:5,kittens:{mochi:{xp:30}},active:'mochi',eggs:2,built:['hut'],unlocked:4,pts:900,bestQuest:1200,bestBlitz:7,streak:{days:1,last:''},settings:{sound:false,music:false,read:false,fast:3,focus:[]},history:[],updatedAt:Date.now()-5000};
await page.goto(URL);await page.evaluate(s=>{localStorage.clear();localStorage.setItem('meowtiply.save.v1',JSON.stringify(s))},v2);
await page.reload({waitUntil:'networkidle0'});
const S=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('meowtiply.save.v1')));
ok(await page.$eval('#blockCount',e=>e.textContent)==='85','bank shows 85 after update');
let s=await S();ok(s.v===3&&s.blocks===85&&s.earned===115,'save migrated to v3, earned='+s.earned);
ok(JSON.stringify(s.types)==='[0,1,2,3,4]','types unlocked quietly: '+JSON.stringify(s.types));
await page.screenshot({path:out+'1-home.png'});
await page.click('#islBtn');await sleep(400);
await page.screenshot({path:out+'2-worlds.png',fullPage:true});
ok((await page.$$('[data-wnew]')).length===3,'three empty slots');
await page.click('[data-wnew]');await page.waitForSelector('#builder.on canvas');await sleep(1200);
await page.screenshot({path:out+'3-builder-empty.png'});
const view=await page.$eval('#bView',e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}});
const cx=view.x+view.w/2,cy=view.y+view.h/2;
// tap the middle of the island 5 times: each tap stacks on the last block
for(let i=0;i<5;i++){await page.touchscreen.tap(cx,cy);await sleep(120)}
await sleep(300);
ok(await page.$eval('#bBank',e=>e.textContent)==='80','5 taps placed 5 blocks, bank 80');
// pick brick and place around
await page.click('[data-btype="4"]');
for(const [dx,dy] of [[-60,40],[60,40],[0,90],[-100,-10],[100,-10]]){await page.touchscreen.tap(cx+dx,cy+dy);await sleep(120)}
await sleep(300);const bank1=+(await page.$eval('#bBank',e=>e.textContent));
ok(bank1<80,'brick taps placed blocks, bank '+bank1);
// a drag turns the camera and places nothing
await page.touchscreen.touchStart(cx-80,cy);for(let i=1;i<=10;i++){await page.touchscreen.touchMove(cx-80+i*16,cy-i*3);await sleep(16)}await page.touchscreen.touchEnd();await sleep(600);
ok(+(await page.$eval('#bBank',e=>e.textContent))===bank1,'drag to turn placed nothing');
await page.screenshot({path:out+'4-builder-built.png'});
// remove mode
await page.click('#bRemove');await page.touchscreen.tap(cx,cy);await sleep(300);
const bank2=+(await page.$eval('#bBank',e=>e.textContent));ok(bank2===bank1+1,'remove credited a block back: '+bank2);
await page.click('#bUndo');await sleep(300);ok(+(await page.$eval('#bBank',e=>e.textContent))===bank1,'undo put it back');
await page.click('#bDone');await sleep(1200);
s=await S();ok(s.worlds.length===1&&s.worlds[0].d.length/4===85-bank1&&s.blocks===bank1,'world saved with '+(s.worlds[0].d.length/4)+' blocks, bank '+s.blocks);
ok(!!(await page.evaluate(()=>JSON.parse(localStorage.getItem('starbeat.thumbs')||'{}')))[s.worlds[0].id],'thumbnail saved');
await page.screenshot({path:out+'5-worlds-after.png',fullPage:true});
// reopen and check it keeps its blocks; then second and third worlds
await page.click('[data-wopen]');await page.waitForSelector('#builder.on canvas');await sleep(800);
await page.screenshot({path:out+'6-reopen.png'});await page.click('#bDone');await sleep(600);
await page.click('[data-wnew]');await page.waitForSelector('#builder.on canvas');await sleep(600);await page.touchscreen.tap(cx,cy);await sleep(200);await page.click('#bDone');await sleep(600);
await page.click('[data-wnew]');await page.waitForSelector('#builder.on canvas');await sleep(600);await page.click('#bDone');await sleep(600);
ok((await page.$$('[data-wnew]')).length===0&&(await page.$$('[data-wopen]')).length===3,'three worlds max');
s=await S();const bank3=s.blocks;
// delete world 1, its blocks come back
await page.click('[data-wdel]');await sleep(200);await page.evaluate(()=>[...document.querySelectorAll('#mBtns button')].find(b=>b.textContent==='Delete').click());await sleep(400);
s=await S();ok(s.worlds.length===2&&s.blocks===bank3+(85-bank1),'delete credited '+(85-bank1)+' back, bank '+s.blocks);
// out of blocks message
await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('meowtiply.save.v1'));s.blocks=0;s.updatedAt=Date.now();localStorage.setItem('meowtiply.save.v1',JSON.stringify(s))});
await page.reload({waitUntil:'networkidle0'});await page.click('#islBtn');await sleep(300);await page.click('[data-wopen]');await page.waitForSelector('#builder.on canvas');await sleep(600);
await page.touchscreen.tap(cx,cy);await sleep(300);ok((await page.$eval('#bToast',e=>e.textContent)).includes('Out of blocks'),'out of blocks note');
await page.screenshot({path:out+'7-out.png'});await page.click('#bDone');await sleep(400);
// save code round trip keeps worlds
await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('meowtiply.save.v1'));s.blocks=40;localStorage.setItem('meowtiply.save.v1',JSON.stringify(s))});await page.reload({waitUntil:'networkidle0'});
await page.click('#parBtn');await sleep(200);await page.click('#copyBtn');await sleep(200);const code=await page.$eval('#loadIn',e=>e.value);
await page.evaluate(()=>localStorage.clear());await page.reload({waitUntil:'networkidle0'});await page.click('#parBtn');await sleep(200);
await page.$eval('#loadIn',(e,c)=>e.value=c,code);await page.click('#loadBtn');await sleep(200);await page.evaluate(()=>[...document.querySelectorAll('#mBtns button')].find(b=>b.textContent==='Load it').click());await sleep(300);
s=await S();ok(s.worlds.length===2&&s.blocks===40,'save code carried worlds and bank');
// old v2 save code still loads
const oldCode=Buffer.from(JSON.stringify(v2)).toString('base64');
await page.$eval('#loadIn',(e,c)=>e.value=c,oldCode);await page.click('#loadBtn');await sleep(200);await page.evaluate(()=>[...document.querySelectorAll('#mBtns button')].find(b=>b.textContent==='Load it').click());await sleep(300);
s=await S();ok(s.v===3&&s.blocks===85&&s.worlds.length===0,'old save code loads');
// play a quest and unlock Sand (needs 120 earned; earned 115)
await page.click('#parents [data-home]');await sleep(200);await page.click('#playBtn');await sleep(500);
for(let i=0;i<40;i++){const on=await page.$eval('#battle',e=>e.classList.contains('on'));if(!on)break;
  const teach=await page.$eval('#teach',e=>!e.hidden);const a=+(await page.$eval('#qa',e=>e.textContent)),b=+(await page.$eval('#qb',e=>e.textContent));
  for(const ch of String(a*b))await page.click(`[data-k="${ch}"]`);await sleep(teach?500:750)}
await sleep(600);await page.screenshot({path:out+'8-results.png'});
const titles=[];for(let i=0;i<6;i++){const on=await page.$eval('#modal',e=>e.classList.contains('on'));if(!on)break;titles.push(await page.$eval('#mTitle',e=>e.textContent));if(titles.at(-1).startsWith('New block'))await page.screenshot({path:out+'9-unlock.png'});await page.evaluate(()=>[...document.querySelectorAll('#mBtns button')].at(-1).click());await sleep(300)}
s=await S();ok(titles.some(t=>t==='New block: Sand')&&s.types.includes(5),'round unlocked Sand: '+titles.join(' | '));
await page.click('#rHome').catch(()=>{});await sleep(200);await page.click('#islBtn');await sleep(300);await page.screenshot({path:out+'10-collection.png',fullPage:true});
ok(errs.length===0,'no page errors '+JSON.stringify(errs));
await browser.close();
