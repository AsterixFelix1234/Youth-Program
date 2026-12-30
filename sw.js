/* Speichert die Dateien der App auf dem Gerät, damit sie schneller startet, auch bei schwachem Empfang.
   Seite und config.js kommen immer zuerst aus dem Netz. Erst wenn das nach 4 Sekunden nichts liefert, gilt die gespeicherte Fassung.
   Bibliotheken, Schriften und Bilder kommen sofort vom Gerät und werden im Hintergrund erneuert, eine neue Fassung gilt ab dem nächsten Öffnen.
   Trainingsdaten werden hier nicht gespeichert. */
const LAGER='youth-app-1',FEST=/\/(firebase-[a-z-]+\.js|logo\.png|augentraining\.jpg|reaktion\.jpg|film\/[a-z]+\d*\.webp|icon-[\w-]+\.png|fonts\/[\w-]+\.woff2)$/,FRISCH=/\/(index\.html|config\.js)?$/;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('youth-app-')&&k!==LAGER)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
 const fest=FEST.test(u.pathname);if(!fest&&!FRISCH.test(u.pathname))return;
 const name=u.origin+u.pathname,da=caches.open(LAGER).then(c=>c.match(name));
 const netz=fetch(r).then(async a=>{if(a.ok&&a.type==='basic'){const k=a.clone();await caches.open(LAGER).then(c=>c.put(name,k)).catch(()=>{})}return a});
 e.waitUntil(netz.catch(()=>{}));
 e.respondWith(fest?da.then(x=>x||netz):Promise.race([netz.catch(()=>null),new Promise(f=>setTimeout(f,4000))]).then(async a=>a||await da||netz));
});
