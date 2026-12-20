const puppeteer=require('../proba3d/node_modules/puppeteer-core')
const fs=require('node:fs'),assert=require('node:assert/strict')
const memoryKey=String(Date.now())+':0'
const mod=fs.readFileSync(__dirname+'/docs/backup30.js','utf8')
  .replace('31001:0',memoryKey)
  .replace(/const config = [\s\S]*?\n}/,"const config={projectId:'demo-maya-test',databaseURL:'https://demo-maya-test-default-rtdb.firebaseio.com'}")
  .replace('import {initializeApp','import {setup,initializeApp').replace('const journal =','setup(db)\nconst journal =')
const sdk=require('esbuild').buildSync({
  entryPoints:[__dirname+'/teste-firebase/sdk-emulator.js'],bundle:true,format:'esm',write:false,
  nodePaths:process.env.NODE_PATH?[process.env.NODE_PATH]:[]
}).outputFiles[0].text
;(async()=>{
 const b=await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true})
 const open=async(name)=>{
  const c=await b.createBrowserContext(),p=await c.newPage()
  p.on('pageerror',e=>console.log('error',name,e.message))
  p.on('console',m=>{if(m.type()==='warn')console.log(m.text().slice(0,160))})
  await p.setRequestInterception(true)
  p.on('request',req=>{
    const f=new URL(req.url()).pathname
    if(f==='/favicon.ico')return req.respond({status:204})
    if(f==='/backup30.js'||f==='/firebase.js')return req.respond({status:200,contentType:'text/javascript',body:f==='/backup30.js'?mod:sdk})
    if(f==='/sw.js')return req.respond({contentType:'text/javascript',body:'// test'})
    return req.continue()
  })
  if(name==='tablet')await p.evaluateOnNewDocument(()=>{
   if(!localStorage.getItem('maya30:inkMigrated'))localStorage.setItem('maya-handwriting-v1',JSON.stringify([{kind:'word',text:'Luma',original:'Luma',shape:'B'.repeat(384),ratio:2}]))
   localStorage.setItem('maya30:exercitii:1:1',JSON.stringify({index:10,missed:[0],wrong:[],solved:false}))
  })
  await p.goto('http://127.0.0.1:8472/?'+name)
  try{await p.waitForFunction(ok=>ok?document.getElementById('cloud').dataset.state===ok:document.getElementById('cloudInfo').textContent.includes('nu are acces'),{timeout:12000},name==='denied'?'':'ok')}
  catch(e){console.log(name,await p.$eval('#cloudInfo',el=>el.textContent));throw e}
  return p
 }
 try{
 const tablet=await open('tablet'),laptop=await open('laptop')
 const read=async p=>p.evaluate(()=>JSON.parse(localStorage.getItem('maya-handwriting-v1')||'[]').map(e=>e.text))
 assert.deepEqual(await read(laptop),['Luma'])
 await laptop.click('#cloud')
 assert.equal(await laptop.$eval('#resetJournal',el=>el.disabled),true)
 await laptop.click('#reviewInk')
 await tablet.evaluate(async()=>{
   await document.fonts.load('400 64px Playwrite')
   openPage(1,lessons[1].mathPage+2)
   ctx.font='400 120px Playwrite'
   ctx.fillText('Maya este aici.',108,188)
   $('reveal').click()
 })
 await tablet.waitForSelector('#inkLines input')
 await tablet.click('#inkClose')
 await laptop.waitForSelector('#memoryList img')
 assert.equal(await laptop.$eval('#memoryList input',el=>el.value),'Maya este aici.')
 assert.deepEqual(await read(laptop),['Luma'])
 await tablet.evaluate(()=>disconnectTest())
 await tablet.waitForFunction(()=>$('cloud').dataset.state==='wait')
 const correct=async text=>{
   await laptop.$eval('#memoryList input',(el,text)=>{el.value=text;el.dispatchEvent(new Event('input'))},text)
   await laptop.click('#memoryList button')
   await laptop.waitForFunction(()=>$('cloud').dataset.state==='ok'&&!Object.keys(inkMemory.pending()).length)
 }
 await correct('Maia este aici.')
 assert.deepEqual(await read(tablet),['Luma'])
 await tablet.evaluate(()=>connectTest())
 const learned=async text=>tablet.waitForFunction(t=>JSON.parse(localStorage.getItem('maya-handwriting-v1')).some(e=>e.text===t),{},text)
 await learned('Maia')
 await tablet.evaluate(()=>$('reveal').click())
 await tablet.waitForFunction(()=>$('inkReader').open&&!$('inkActions').hidden)
 assert.equal(await tablet.$eval('#inkLines input',e=>e.value),'Maia este aici.')
 await tablet.click('#inkClose')
 await laptop.waitForFunction(()=>document.querySelectorAll('#memoryList img').length===2)
 await correct('Mara este aici.')
 await learned('Mara')
 await laptop.click('#memoryStats summary')
 await laptop.waitForSelector('#statStage',{visible:true})
 assert.equal(await laptop.$eval('#statBody .statBars progress',el=>el.max),2)
 assert.match(await laptop.$eval('.statPairs',el=>el.textContent),/Maia → Mara/)
 await laptop.select('#statStage','primaCitire')
 assert.match(await laptop.$eval('.statPairs',el=>el.textContent),/Maya → Mara/)
 await laptop.click('#memoryStats summary')
 await laptop.click('#memoryBack')
 await laptop.click('#closeCloud')
 await laptop.click('#collection')
 await laptop.waitForSelector('#memoryExportOption',{visible:true})
 const exported=await laptop.evaluate(async()=>{
   let file
   const create=URL.createObjectURL
   URL.createObjectURL=blob=>{file=blob;return create.call(URL,blob)}
   document.addEventListener('click',e=>{if(e.target.download)e.preventDefault()},{capture:true})
   $('opinionExport').click()
   const report=JSON.parse(await file.text())
   for(const row of report.memoriaMirei.exemple){
     const img=new Image()
     img.src=row.imaginePng
     await img.decode()
     if(!img.naturalWidth || !img.naturalHeight)throw Error('PNG invalid')
   }
   $('includeMemory').click()
   $('opinionExport').click()
   const lite=JSON.parse(await file.text())
   URL.createObjectURL=create
   return {report,lite}
 })
 const history=exported.report.memoriaMirei
 assert.equal(history.statistici.total.randuri,2)
 assert.equal(history.statistici.dupaCorecturi.randuri,1)
 assert.equal(history.total,3)
 assert.equal(history.originale,2)
 assert.equal(history.revizuiteDeParinte,2)
 assert.equal(history.corectateDeParinte,2)
 assert.equal(history.exemple[0].primaCitire,'Maya este aici.')
 assert.equal(history.exemple[0].textAfisat,'Maia este aici.')
 assert.equal(history.exemple[0].revizuireParinte,'Mara este aici.')
 assert.equal(history.exemple[0].transcriereConfirmata,'Mara este aici.')
 assert.ok(history.exemple[0].scorOCR>0)
 assert.equal(history.exemple[2].tipImagine,'miniatură reconstruită')
 assert.equal(history.exemple[2].transcriereConfirmata,'Luma')
 assert.ok(!('memoriaMirei' in exported.lite))
 assert.ok(!JSON.stringify(exported.lite).includes('data:image/'))
 assert.deepEqual(exported.report.rezultate,exported.lite.rezultate)
 await laptop.click('#closeAlbum')
 await laptop.click('#cloud')
 await laptop.click('#reviewInk')
 await laptop.select('#memoryFilter','uncertain')
 const values=()=>laptop.$$eval('#memoryList input',els=>els.map(e=>e.value))
 assert.deepEqual(await values(),[])
 await tablet.evaluate(()=>{
   const preview=document.createElement('canvas')
   preview.getContext('2d').fillText('Proba',5,20)
   const rows=[['limita',.78],['foarte aproape',.7799],['',0],['fără scor',undefined],
     ['ezitare',.35],['corectat',.23,'învățat'],['sigur',.95]]
     .map(([text,score,value=text])=>({text,score,value,preview}))
   inkMemory.capture(rows,'model',r=>[{kind:'line',ratio:2,shape:'D'.repeat(384),original:r.text}])
   inkMemory.confirmRows([rows[4]])
 })
 await laptop.waitForFunction(()=>$('uncertainOption').textContent==='Citiri nesigure (3)')
 assert.deepEqual(await values(),['','ezitare','foarte aproape'])
 assert.equal(await laptop.$eval('.readingFlag',el=>el.textContent),'Fără transcriere')
 assert.match(await laptop.$eval('#memoryList article:last-child .readingFlag',el=>el.textContent),/77,9%/)
 assert.equal(await laptop.$$eval('.readingFlag',els=>els.length),3)
 assert.equal(await laptop.evaluate(()=>reports.exportData().memoriaMirei.total),10)
 await correct('Piu')
 await laptop.waitForFunction(()=>$('uncertainOption').textContent==='Citiri nesigure (2)')
 assert.deepEqual(await values(),['ezitare','foarte aproape'])
 await laptop.select('#memoryFilter','done')
 assert.ok((await values()).includes('Piu'))
 await laptop.select('#memoryFilter','new')
 assert.ok((await values()).includes('fără scor'))
 await laptop.select('#memoryFilter','uncertain')
 await tablet.evaluate(()=>{
   const preview=document.createElement('canvas')
   const rows=Array.from({length:10},(_,i)=>({text:'Rând '+i,value:'Rând '+i,score:.6-i*.01,preview}))
   inkMemory.capture(rows,'model',r=>[{kind:'line',ratio:2,shape:'E'.repeat(384),original:r.text}])
 })
 await laptop.waitForFunction(()=>$('uncertainOption').textContent==='Citiri nesigure (12)')
 assert.equal((await values()).length,10)
 await laptop.click('#memoryMore')
 assert.deepEqual(await values(),['ezitare',...Array.from({length:10},(_,i)=>'Rând '+(9-i)),'foarte aproape'])
 await laptop.click('#memoryBack')
 await laptop.click('#logout')
 await laptop.waitForFunction(()=>$('reviewInk').hidden)
 assert.equal(await laptop.$$eval('#memoryList img',items=>items.length),0)
 assert.equal(await laptop.evaluate(()=>reports.exportData().memoriaMirei),null)
 assert.equal(await laptop.$eval('#statBody',el=>el.textContent),'')
 const denied=await open('denied')
 assert.equal(await denied.$eval('#reviewInk',el=>el.hidden),true)
 console.log('OK: prioritate pentru citiri nesigure, export JSON cu și fără imagini, import, transcriere neconfirmată, corectură la reconectare și în timp real, deconectare și acces refuzat')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
