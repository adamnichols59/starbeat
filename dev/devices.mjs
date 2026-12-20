import puppeteer from 'puppeteer';import fs from 'fs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const shots=process.argv[2]||'/tmp/starbeat-devices';fs.mkdirSync(shots,{recursive:true});
// name,w,h,touch,topInset,bottomInset
const V=[
['android-small',360,640,1,0,0],['galaxy-s',360,740,1,0,0],['pixel-7',412,839,1,0,0],['pixel-7-app',412,915,1,24,24],['galaxy-fold-closed',344,882,1,0,0],
['phone-landscape',740,360,1,0,0],['iphone-landscape',844,390,1,0,0],['promax-landscape',932,430,1,0,0],
['ipad-mini',744,1133,1,24,20],['ipad',820,1180,1,24,20],['ipad-pro-12',1024,1366,1,24,20],['ipad-landscape',1180,820,1,24,20],['ipad-split-third',320,1180,1,24,20],
['android-tab',800,1280,1,0,0],['android-tab-land',1280,800,1,0,0],
['chromebook',1366,768,1,0,0],['chromebook-small',1280,720,0,0,0],['laptop-mac',1440,900,0,0,0],['mac-14',1512,982,0,0,0],['pc-1080',1920,1080,0,0,0],['pc-window-short',1280,600,0,0,0],['pc-1440',2560,1440,0,0,0]];
const browser=await puppeteer.launch({args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let bad=[];
for(const [n,w,h,touch,t,b] of V){const page=await browser.newPage();await page.setViewport({width:w,height:h,isMobile:!!touch,hasTouch:!!touch,deviceScaleFactor:1});
 const errs=[];page.on('pageerror',e=>errs.push(e.message));
 await page.goto(`http://localhost:8765/?insets=${t},${b}`,{waitUntil:'networkidle0'});await page.evaluate(()=>localStorage.clear());await page.reload({waitUntil:'networkidle0'});
 await page.click('#playBtn');await sleep(500);
 const look=()=>page.evaluate(()=>{const R=s=>document.querySelector(s).getBoundingClientRect();const k=R('[data-k="go"]'),k1=R('[data-k="1"]'),q=document.querySelector('.q');const an=R('#ans');
   return{doc:document.documentElement.scrollHeight,main:(()=>{const m=document.querySelector('main');return m.scrollHeight-m.clientHeight})(),padTop:Math.round(k1.top),padBot:Math.round(k.bottom),keyH:Math.round(k.height),keyW:Math.round(k.width),scene:Math.round(R('#batScene').height),qLines:Math.round(R('.q').height/parseFloat(getComputedStyle(q).fontSize)*10)/10,ansRight:Math.round(an.right),qcardBot:Math.round(R('#qcard').bottom),vw:innerWidth}});
 const m=await look();
 await page.screenshot({path:`${shots}/${n}.png`});
 // answer right with taps or clicks or keyboard
 const a=+(await page.$eval('#qa',e=>e.textContent)),bb=+(await page.$eval('#qb',e=>e.textContent));const s0=await page.$eval('#scoreTxt',e=>e.textContent);
 const tapKey=async ch=>{const r=await page.$eval(`[data-k="${ch}"]`,e=>{const x=e.getBoundingClientRect();return[x.x+x.width/2,x.y+x.height/2]});if(touch)await page.touchscreen.tap(r[0],r[1]);else await page.mouse.click(r[0],r[1])};
 for(const ch of String(a*bb))await tapKey(ch);await tapKey('go');await sleep(900);
 const s1=await page.$eval('#scoreTxt',e=>e.textContent);
 // keyboard on the next one (desktop) 
 let kbOk=true;if(!touch){const a2=+(await page.$eval('#qa',e=>e.textContent)),b2=+(await page.$eval('#qb',e=>e.textContent));await page.keyboard.type(String(a2*b2));await page.keyboard.press('Enter');await sleep(900);kbOk=(await page.$eval('#scoreTxt',e=>e.textContent))!==s1}
 // wrong answer for the tip
 const a3=+(await page.$eval('#qa',e=>e.textContent)),b3=+(await page.$eval('#qb',e=>e.textContent));for(const ch of String(a3*b3+1))await tapKey(ch);await tapKey('go');await sleep(700);
 const m2=await look();await page.screenshot({path:`${shots}/${n}-tip.png`});
 const fits=m.padBot<=h-b&&m.doc<=h&&m.main<=1&&m2.padBot<=h-b&&m2.main<=1&&m.ansRight<=w;const scored=s1!==s0;
 const line=`${n} ${w}x${h} key ${m.keyW}x${m.keyH} scene ${m.scene} qLines ${m.qLines} pad ${m.padTop}-${m.padBot} | tip pad ${m2.padTop}-${m2.padBot} overflow ${m.main}/${m2.main} | scored ${scored} kb ${kbOk} ${fits?'FITS':'NO FIT'} ${errs.join(';')}`;
 console.log(line);if(!fits||!scored||!kbOk||errs.length)bad.push(n);await page.close()}
await browser.close();console.log('BAD',bad.join(' '));
