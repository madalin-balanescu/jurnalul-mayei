const cacheName = 'jurnal-maya-29'
const media = ['./media/1.webp']
for(let day=1;day<=30;day++){
  for(const kind of ['story','logic','feelings','money'])media.push('./media/scenes/'+String(day).padStart(2,'0')+'-'+kind+'.webp')
}
const ocr=['alphabet.json','latin.onnx','ort.wasm.bundle.min.mjs','ort-wasm-simd-threaded.mjs','ort-wasm-simd-threaded.wasm'].map(name=>'./ocr/'+name)
const files = ['./observatii.js','./parinte.js','./insula.js','./lume.js','./progres.js','./misiuni.js','./jocuri.js',...media,...ocr,'./statistici.js','./memorie.js','./liber.js','./cifre.js','./recunoastere.js','./mira.js','./caiet.js','./raport.js','./bani.js','./pareri.js','./program.js','./adaptare.js','./activitati.js','./mentor.js','./fonts/PlaywriteRO.ttf','./aventura.css','./aventura.js','./exercitii.js','./','./coperta.png','./export.js','./pdf-lib.js','./backup30.js','./firebase.js','./fonts/nunito-latin-800-normal.woff2','./fonts/nunito-latin-ext-800-normal.woff2']
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files.map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting()))
})
self.addEventListener('activate', event => event.waitUntil((async()=>{
    for(const name of await caches.keys()){
      if(/^jurnal-maya-([1-9]|10|11|12|13|14|15|16|17|18|19|20|21|22|23|24|25|26|27|28)$/.test(name)) await caches.delete(name)
    }
    await self.clients.claim()
  })()))
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  if (url.origin !== location.origin || event.request.method !== 'GET') return
  const path = url.pathname === new URL('index.html',self.registration.scope).pathname ? new URL(self.registration.scope).pathname : url.pathname
  if (!files.some(file => new URL(file,location.href).pathname === path)) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    if(ocr.some(file=>new URL(file,location.href).pathname===path)){
      const saved=await cache.match(path)
      if(saved)return saved
    }
    try {
      const response = await fetch(event.request,{signal:AbortSignal.timeout(4500)})
      if (response.ok) {
        await cache.put(path,response.clone())
        return response
      }
      return await cache.match(path) || response
    } catch {
      return await cache.match(path) || Response.error()
    }
  })())
})
