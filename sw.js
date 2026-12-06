// Guarda o app no celular para abrir sem internet.
// Arquivos do app: busca sempre a versão nova quando há internet; sem internet, usa a cópia guardada.
// Ao publicar mudanças, aumente o número da versão abaixo.
const VERSAO='mala-v11';
const BASE=['./','index.html','app.js','icones.js','config.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png'];
const EXTERNOS=['www.gstatic.com','fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSAO).then(c=>c.addAll(BASE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSAO).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET')return;
  if(u.origin===location.origin){
    e.respondWith(caches.open(VERSAO).then(c=>fetch(r,{cache:'no-cache'}).then(res=>{if(res.ok)c.put(r,res.clone());return res})
      .catch(async()=>(await c.match(r,{ignoreSearch:true}))||(r.mode==='navigate'?c.match('index.html'):Response.error()))));
  }else if(EXTERNOS.includes(u.hostname)){
    e.respondWith(caches.open(VERSAO).then(async c=>(await c.match(r))||fetch(r).then(res=>{if(res.ok||res.type==='opaque')c.put(r,res.clone());return res})));
  }
});
