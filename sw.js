/* SoLeadWorks : bibliothèques (versions figées) en cache, et le reste du site en « réseau d'abord » (toujours à jour, utilisable hors ligne ensuite).
   Règles : on ne garde qu'une réponse bonne (jamais une erreur ni la page d'un portail Wi-Fi), et l'on ne supprime que NOS caches
   (le domaine fsggb.github.io est partagé avec d'autres applications). */
const V='cathia-v3',LIBS=['https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js','https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js','https://cdn.jsdelivr.net/npm/@jscad/modeling@2.12.3/dist/jscad-modeling.min.js'];
const estAppli=u=>u.pathname.endsWith('/')||u.pathname.endsWith('/index.html');
/* la page de l'application n'est acceptée que si c'est bien elle */
const bonne=async(x,u)=>x.ok&&!x.redirected&&(!estAppli(u)||(await x.clone().text()).includes('<title>SoLeadWorks</title>'));
const garder=async(req,x)=>{const c=await caches.open(V);await c.put(req,x)};
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(Promise.all([
 caches.open(V).then(c=>c.addAll(LIBS)).catch(()=>{}),
 fetch('./',{cache:'no-cache'}).then(async x=>{if(await bonne(x,new URL('./',location.href)))await garder('./',x)}).catch(()=>{})]))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('cathia-')&&k!=V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!='GET')return;
 if(u.hostname=='cdn.jsdelivr.net'){e.respondWith(caches.match(e.request.url).then(r=>r||fetch(e.request).then(x=>{if(x.ok)e.waitUntil(garder(e.request.url,x.clone()));return x})));return}
 if(u.origin!=location.origin||!u.href.startsWith(self.registration.scope))return;
 const secours=()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode=='navigate'&&estAppli(u)?caches.match('./'):undefined));
 e.respondWith(fetch(e.request).then(async x=>{if(await bonne(x,u)){e.waitUntil(garder(e.request,x.clone()));return x}return await secours()||x}).catch(async err=>{const r=await secours();if(r)return r;throw err}))});
