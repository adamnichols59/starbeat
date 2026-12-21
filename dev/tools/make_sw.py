# Writes sw.js for the app folder: caches every app file so it works offline.
import os,sys,json,hashlib,re
d=sys.argv[1]
modv=re.search(r"const MODV='([^']+)'",open(os.path.join(d,'index.html')).read()).group(1)
files=['./','index.html','manifest.webmanifest','blocks.js','builder.js']+['icons/'+f for f in sorted(os.listdir(os.path.join(d,'icons')))]+['fonts/'+f for f in sorted(os.listdir(os.path.join(d,'fonts')))]
h=hashlib.sha256()
for f in files[1:]:h.update(open(os.path.join(d,f),'rb').read())
# index.html imports the two modules with ?v=MODV, so cache them under those names
files=[f+'?v='+modv if f in('blocks.js','builder.js') else f for f in files]
ver=h.hexdigest()[:10]
sw=f'''const CACHE='starbeat-{ver}';
const FILES={json.dumps(files)};
self.addEventListener('install',e=>{{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))}});
self.addEventListener('activate',e=>{{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))}});
self.addEventListener('fetch',e=>{{
  if(e.request.method!=='GET')return;
  if(e.request.mode==='navigate'){{
    // Try for a newer copy, fall back to the saved one when offline
    e.respondWith(fetch(e.request).then(r=>{{const cp=r.clone();caches.open(CACHE).then(c=>c.put('index.html',cp));return r}}).catch(()=>caches.match('index.html')));return;
  }}
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
}});
'''
open(os.path.join(d,'sw.js'),'w').write(sw);print('sw',ver)
