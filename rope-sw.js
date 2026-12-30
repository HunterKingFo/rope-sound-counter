const cacheName='ropelab-v6-1-freestyle'
const base=self.registration.scope
const assets=['','index.html','pose/lite.task','pose/vision_bundle.mjs','pose/wasm/vision_wasm_internal.js','pose/wasm/vision_wasm_internal.wasm','pose/wasm/vision_wasm_nosimd_internal.js','pose/wasm/vision_wasm_nosimd_internal.wasm'].map(p=>new URL(p,base).href)
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(assets.slice(0,2)))))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||!assets.includes(req.url))return
 e.respondWith((async()=>{
  const c=await caches.open(cacheName),hit=await c.match(req)
  if(hit&&assets.indexOf(req.url)>=2)return hit
  try{
   const res=await fetch(req)
   if(res.ok)await c.put(req,res.clone()).catch(()=>{})
   return res
  }catch(err){if(hit)return hit;throw err}
 })())
})
