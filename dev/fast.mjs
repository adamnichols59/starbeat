import puppeteer, {KnownDevices} from 'puppeteer';
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const browser=await puppeteer.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const page=await browser.newPage();await page.emulate(KnownDevices['iPhone 13']);
const errs=[];page.on('pageerror',e=>errs.push(e.message));
await page.goto('http://localhost:8765/',{waitUntil:'networkidle0'});await page.evaluate(()=>{localStorage.clear()});await page.reload({waitUntil:'networkidle0'});
await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('meowtiply.save.v1')||'null')});
await page.click('#playBtn');await sleep(500);
const center=async k=>page.$eval(`[data-k="${k}"]`,e=>{const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});
let right=0,n=0;
for(let i=0;i<30;i++){const on=await page.$eval('#battle',e=>e.classList.contains('on'));if(!on)break;
  const teach=await page.$eval('#teach',e=>!e.hidden);const a=+(await page.$eval('#qa',e=>e.textContent)),b=+(await page.$eval('#qb',e=>e.textContent));
  const before=await page.$eval('#scoreTxt',e=>e.textContent);
  // tap each digit 40 ms apart with real touches
  for(const ch of String(a*b)){const[x,y]=await center(ch);await page.touchscreen.tap(x,y);await sleep(40)}
  await sleep(teach?500:750);n++;
}
const scale=await page.evaluate(()=>visualViewport.scale);ok(scale===1,'page never zoomed, scale '+scale);
await sleep(800);
const res=await page.$eval('#results',e=>e.classList.contains('on'));
ok(res,'quest finished by fast touch taps alone');
const txt=await page.$eval('#rStars',e=>e.innerHTML.split('#ffd23f').length-1);ok(txt===3,'3 stars: every fast answer counted ('+txt+')');
// a double digit like 11 tapped quickly gives 11, not 1
await page.evaluate(()=>[...document.querySelectorAll('#mBtns button')].forEach(b=>b.click()));await sleep(300);
await page.click('#againBtn');await sleep(500);
let got=null;for(let i=0;i<12;i++){const a=+(await page.$eval('#qa',e=>e.textContent)),b=+(await page.$eval('#qb',e=>e.textContent));
  if(String(a*b).length>=2&&new Set(String(a*b)).size<String(a*b).length){got=a*b;break}
  for(const ch of String(a*b)){const[x,y]=await center(ch);await page.touchscreen.tap(x,y);await sleep(40)}await sleep(800)}
if(got){const s0=await page.$eval('#scoreTxt',e=>e.textContent);for(const ch of String(got)){const[x,y]=await center(ch);await page.touchscreen.tap(x,y);await sleep(30)}await sleep(200);
  ok(await page.$eval('#teach',e=>e.hidden)&&(await page.$eval('#scoreTxt',e=>e.textContent))!==s0,'repeated digit answer '+got+' tapped 30 ms apart counted as right')}
else console.log('SKIP no repeated-digit fact came up');
ok(errs.length===0,'no page errors '+JSON.stringify(errs));
await browser.close();
