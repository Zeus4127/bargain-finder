const CACHE='bf-site-v82';
const CORE=['./','./index.html','./deals.html','./flip-pro.html','./app.html','./caravan.html','./manifest.webmanifest','./boot.js','./duty.js','./limits.js','./guide.js','./sales.js','./engine.js','./adcheck.js','./flipcheck.js','./trip.js','./flipcall.js','./fpguide.js','./alerts.js','./vision.js','./web.js','./web.css','./flippro.html','./flippro.js','./undermarket.js?v=14i3','./dealtest.js','./flippro-page.js','./pro.css','./pro-pro.css?v=14i3','./pro-pro.js?v=14i3','./app-look.css','./verdict.js','./held.js','./media/ute-4wd-qld.webp','./site.css','./line.css','./app-line.css','./app-shell.css','./app-shell.js','./pages-line.css','./line.js','./caravan-web.js','./caravan-web.css','./media/line-van-1400.webp','./media/v24-guides-phone.webp','./media/line-ute2-1400.webp','./media/line-road-1400.webp','./site.js','./pages.css','./calc.js','./chart.js','./fonts/archivo.woff2','./fonts/inter-400.woff2','./fonts/inter-500.woff2','./fonts/inter-600.woff2','./fonts/inter-700.woff2','./fonts/mono-500.woff2','./icons/icon-192.png','./media/ute-surf.webp','./media/hero-pickup.webp','./ocr/tesseract.min.js','./fonts/fraunces.woff2','./fonts/fraunces-italic.woff2'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('bf-site-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method==='POST'&&u.pathname.endsWith('/share')){
    e.respondWith((async()=>{const f=await e.request.formData();const c=await caches.open('bf-shared');
      const shots=f.getAll('shots').filter(x=>x&&x.size);await Promise.all(shots.map((x,i)=>c.put('./shared/'+Date.now()+'-'+i,new Response(x,{headers:{'Content-Type':x.type||'image/png'}}))));
      const p=new URLSearchParams();['title','text','url'].forEach(k=>{const v=f.get(k);if(v)p.set(k,v)});if(shots.length)p.set('shared','1');
      return Response.redirect('./app.html?'+p.toString(),303)})());return}
  if(e.request.method!=='GET'||/\.(apk|mp4)$/.test(u.pathname))return;   // big files and videos stream from the web, never cached
  e.respondWith(fetch(e.request).then(r=>{if(r.ok&&u.origin===location.origin){const c2=r.clone();caches.open(CACHE).then(c=>c.put(e.request,c2))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
