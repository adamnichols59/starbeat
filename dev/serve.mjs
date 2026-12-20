// serves a folder; ?insets=top,bottom replaces env(safe-area-inset-*) in index.html to mimic iPhone notch/home bar
import http from 'http';import fs from 'fs';import path from 'path';
const root=process.argv[2],port=+process.argv[3]||8765;
const types={'.html':'text/html','.js':'text/javascript','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
http.createServer((q,r)=>{const u=new URL(q.url,'http://x');let p=u.pathname==='/'?'/index.html':u.pathname;const f=path.join(root,p);
 if(!fs.existsSync(f)){r.writeHead(404);return r.end()}
 let b=fs.readFileSync(f);
 if(p==='/index.html'&&u.searchParams.get('insets')){const[t,bt]=u.searchParams.get('insets').split(',');b=b.toString().replaceAll('env(safe-area-inset-top)',t+'px').replaceAll('env(safe-area-inset-bottom)',bt+'px').replaceAll('env(safe-area-inset-left)','0px').replaceAll('env(safe-area-inset-right)','0px')}
 r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});r.end(b)}).listen(port);
