import puppeteer from 'puppeteer';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const shots=process.argv[2]||'/tmp/starbeat-fit';
import fs from 'fs';fs.mkdirSync(shots,{recursive:true});
// name, width, height, top inset, bottom inset
const V=[['SE-safari',375,548,0,0],['SE-app',375,667,20,0],['mini-app',375,812,50,34],['15Pro-app',393,852,59,34],['13-safari',390,664,0,0],['13-app',390,844,47,34],['mini-safari',375,635,0,0],['ProMax-safari',430,739,0,0],['ProMax-app',430,932,59,34]];
const browser=await puppeteer.launch({args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let fail=0;
for(const [n,w,h,t,b] of V){const page=await browser.newPage();await page.setViewport({width:w,height:h,deviceScaleFactor:2,isMobile:true,hasTouch:true});
 const errs=[];page.on('pageerror',e=>errs.push(e.message));
 await page.goto(`http://localhost:8765/?insets=${t},${b}`,{waitUntil:'networkidle0'});await page.evaluate(()=>localStorage.clear());await page.reload({waitUntil:'networkidle0'});
 await page.click('#playBtn');await sleep(600);
 const m=await page.evaluate(()=>{const r=s=>{const e=document.querySelector(s);const x=e.getBoundingClientRect();return Math.round(x.bottom)};const k=document.querySelector('[data-k="go"]').getBoundingClientRect();
  return{docH:document.documentElement.scrollHeight,vh:innerHeight,padBottom:r('#pad'),quitBottom:r('#quitBtn'),key:Math.round(k.height),scene:Math.round(document.querySelector('#batScene').getBoundingClientRect().height),q:Math.round(document.querySelector('#qcard').getBoundingClientRect().height)}});
 const one=await page.evaluate(()=>{const qa=document.querySelector('#qa'),qb=document.querySelector('#qb'),an=document.querySelector('#ans');const o=[qa.textContent,qb.textContent,an.textContent];qa.textContent='12';qb.textContent='12';an.textContent='144';const q=document.querySelector('.q');const r=q.getBoundingClientRect(),fs=parseFloat(getComputedStyle(q).fontSize);const res={qh:Math.round(r.height),fs,right:Math.round(an.getBoundingClientRect().right),w:innerWidth};qa.textContent=o[0];qb.textContent=o[1];an.textContent=o[2];return res});
 m.oneLine=one.qh<one.fs*1.6&&one.right<one.w;m.fs=one.fs;
 await page.screenshot({path:`${shots}/${n}-question.png`});
 // force the teach panel with a wrong answer
 const a=+(await page.$eval('#qa',e=>e.textContent)),bb=+(await page.$eval('#qb',e=>e.textContent));const wrong=String((a*bb+1)%100);
 await page.evaluate(w=>{for(const c of w)document.querySelector(`[data-k="${c}"]`).dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'touch'}));document.querySelector('[data-k="go"]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'touch'}))},wrong);
 await sleep(700);
 const m2=await page.evaluate(()=>({teach:!document.querySelector('#teach').hidden,docH:document.documentElement.scrollHeight,padBottom:Math.round(document.querySelector('#pad').getBoundingClientRect().bottom)}));
 await page.screenshot({path:`${shots}/${n}-teach.png`});
 const okQ=m.padBottom<=h-b&&m.docH<=h&&m.oneLine, okT=m2.padBottom<=h-b;
 if(!okQ||!okT||errs.length)fail++;
 console.log(n,w+'x'+h,JSON.stringify(m),'teach',JSON.stringify(m2),okQ&&okT?'FITS':'NO FIT',errs.join(';'));
 await page.close()}
await browser.close();process.exitCode=fail?1:0;
