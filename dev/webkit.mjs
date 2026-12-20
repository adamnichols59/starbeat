// drives WebKitGTK (Safari's engine) through WebKitWebDriver
const D='http://127.0.0.1:4444';const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const j=async(m,p,b)=>{const r=await fetch(D+p,{method:m,headers:{'content-type':'application/json'},body:b?JSON.stringify(b):undefined});const x=await r.json();if(x.value&&x.value.error)throw new Error(x.value.message);return x.value};
const s=await j('POST','/session',{capabilities:{alwaysMatch:{'webkitgtk:browserOptions':{binary:'/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser',args:['--automation']}}}});
const id=s.sessionId;const S=p=>'/session/'+id+p;
const ex=(script,args=[])=>j('POST',S('/execute/sync'),{script,args});
const ua=await ex('return navigator.userAgent');console.log('UA',ua);
console.log('supports',JSON.stringify(await ex("return {dvh:CSS.supports('height','100dvh'),has:CSS.supports('selector(:has(a))'),cq:CSS.supports('container-type','size'),cqh:CSS.supports('width','calc(100cqh*2)')}")));
const sizes=[[390,844],[375,548],[820,1180],[844,390],[1440,900]];let bad=0;
for(const [w,h] of sizes){await j('POST',S('/window/rect'),{width:w,height:h});await j('POST',S('/url'),{url:'http://localhost:8765/'});await sleep(1200);
 await ex('localStorage.clear();location.reload()');await sleep(1500);
 const inner=await ex('return [innerWidth,innerHeight]');
 await ex("document.querySelector('#playBtn').click()");await sleep(700);
 const r=await ex(`const R=s=>document.querySelector(s).getBoundingClientRect();const m=document.querySelector('main');const q=document.querySelector('.q');
  const a=+document.querySelector('#qa').textContent,b=+document.querySelector('#qb').textContent;const s0=document.querySelector('#scoreTxt').textContent;
  for(const c of String(a*b))document.dispatchEvent(new KeyboardEvent('keydown',{key:c,bubbles:true}));document.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
  return {vh:innerHeight,doc:document.documentElement.scrollHeight,over:m.scrollHeight-m.clientHeight,padBot:Math.round(R('[data-k="go"]').bottom),keyH:Math.round(R('[data-k="go"]').height),scene:Math.round(R('#batScene').height),qLines:Math.round(R('.q').height/parseFloat(getComputedStyle(q).fontSize)*10)/10,s0}`);
 await sleep(900);const s1=await ex("return document.querySelector('#scoreTxt').textContent");
 // click a key with a real mouse click through webdriver
 const el=await j('POST',S('/element'),{using:'css selector',value:'[data-k="go"]'});
 const fits=r.padBot<=r.vh&&r.doc<=r.vh&&r.over<=1;if(!fits||s1===r.s0)bad++;
 console.log(w+'x'+h,'inner',inner.join('x'),JSON.stringify(r),'scored',s1!==r.s0,fits?'FITS':'NO FIT');
 const png=await j('GET',S('/screenshot'));(await import('fs')).writeFileSync(`/tmp/starbeat-wk-${w}x${h}.png`,Buffer.from(png,'base64'))}
await j('DELETE',S(''));console.log('BAD',bad);
