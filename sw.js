const CACHE='bf-site-v91';
const CORE=['./','./index.html','./deals.html','./flip-pro.html','./tools.html','./guides.html','./how.html','./questions.html','./privacy.html','./credits.html','./get-app.html','./app.html','./flippro.html','./caravan.html','./offline.html','./manifest.webmanifest','./site.css','./line.css','./pages.css','./pages-line.css','./site.js','./line.js','./past-sales.js','./price-guard.js','./honest-store.js','./au-costs.js','./qld-costs.js','./duty.js','./fonts/archivo.woff2','./fonts/fraunces.woff2','./fonts/fraunces-italic.woff2','./fonts/mono-500.woff2','./icons/icon-192.png','./icons/icon-180.png','./media/line-ute2-700.webp','./media/line-ute2-1400.webp','./media/ute-tray-nsw.webp','./media/v14-beach-troopy-900.webp','./media/4wd-sunrise-900.webp','./media/v15-guides-hero-900.webp','./media/v15-how-hero-900.webp','./media/hero-900.webp','./media/caravan-sunset.webp','./media/v14-guide-caravan-900.webp','./media/car-gosses-bluff.webp','./media/phone-field.webp'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>(k.startsWith('bf-site-')&&k!==CACHE)||k==='bf-shared').map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method==='POST'&&u.pathname.endsWith('/share')){
    e.respondWith((async()=>{const f=await e.request.formData();
      const p=new URLSearchParams();['title','text','url'].forEach(k=>{const v=f.get(k);if(v)p.set(k,v)});
      return Response.redirect('./app.html?'+p.toString(),303)})());return}
  if(e.request.method!=='GET'||/\.(apk|mp4)$/.test(u.pathname))return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok&&u.origin===location.origin){const c2=r.clone();caches.open(CACHE).then(c=>c.put(e.request,c2))}return r}).catch(async()=>{
    const hit=await caches.match(e.request,{ignoreSearch:true});
    if(hit)return hit;
    const page=e.request.mode==='navigate'&&await caches.match('./offline.html');
    if(!page)return Response.error();
    // The base makes the page's links and styles work from any address on the site, such as /guides/old/page.
    const html=(await page.text()).replace('<head>','<head><base href="'+self.registration.scope+'">');
    return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8'}});
  }));
});
