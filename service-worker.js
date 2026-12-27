/* Store only complete, validated data; preserve cached feed while offline. */
const VERSION='nubip-defenses-pwa-v35-documents-label';
const SHELL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./nubip-logo-blue.png?v=2','./theme.js?v=11','./brand.js','./cleanup.css?v=5','./defense-withdrawals.js?v=2','./Zakon-Regular.otf','./Zakon-Bold.otf'];
async function validData(response){
 try{
  if(!response?.ok)return false;
  const d=await response.clone().json();
  return d.complete===true&&Number(d.detail_failures)===0&&Number.isFinite(Date.parse(d.updated_at))&&Array.isArray(d.items)&&d.items.length>0&&d.items.every(x=>typeof x.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&typeof x.url==='string'&&/^https:\/\/(?:www\.)?nubip\.edu\.ua\//i.test(x.url))&&new Set(d.items.map(x=>x.url)).size===d.items.length;
 }catch{return false;}
}
async function previousData(){
 for(const key of (await caches.keys()).filter(k=>k.startsWith('nubip-defenses-pwa-')).reverse()){
  const r=await (await caches.open(key)).match('./data.json');
  if(await validData(r))return r;
 }
 return null;
}
function markedCached(r){const headers=new Headers(r.headers);headers.set('X-NUBIP-Cached','1');return new Response(r.body,{status:r.status,statusText:r.statusText,headers});}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(VERSION);await cache.addAll(SHELL);
 const prior=await previousData();
 if(prior)await cache.put('./data.json',prior);
 try{const response=await fetch('./data.json',{cache:'no-cache'});if(await validData(response))await cache.put('./data.json',response);}catch{}
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('nubip-defenses-pwa-')&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin)return;
 const isData=url.pathname.endsWith('/data.json');
 const key=req.mode==='navigate'?'./index.html':isData?'./data.json':req;
 event.respondWith((async()=>{
  const cache=await caches.open(VERSION);
  if(isData){
    try{const response=await fetch(req,{cache:'no-cache'});if(await validData(response)){
      const old=await cache.match(key);
      if(old&&await validData(old)){
        const oldDate=Date.parse((await old.clone().json()).updated_at),newDate=Date.parse((await response.clone().json()).updated_at);
        if(oldDate>newDate)return markedCached(old);
      }
      await cache.put(key,response.clone());return response;
    }}catch{}
    const old=await cache.match(key);return await validData(old)?markedCached(old):new Response('Повна база недоступна',{status:503});
  }
  try{const response=await fetch(req,{cache:'no-cache'});if(response.ok){await cache.put(key,response.clone());return response;}return await cache.match(key)||response;}
  catch(error){return await cache.match(key)||Response.error();}
 })());
});
