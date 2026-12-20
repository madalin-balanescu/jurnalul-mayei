const assert = require('node:assert/strict')
const puppeteer = require('../proba3d/node_modules/puppeteer-core')
const target = process.argv[2] || 'http://127.0.0.1:8472/'
async function test(){
 const browser=await puppeteer.launch({executablePath:process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true})
 try{
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 await page.setViewport({width:1024,height:768,hasTouch:true})
 await page.evaluateOnNewDocument(()=>{
   localStorage.setItem('maya:v1:lastGrade1','[2,1]')
   localStorage.setItem('maya:v1:star:0','1')
   localStorage.setItem('maya:v1:0:3','[{"color":"#000000","points":[0,0,10,10]}]')
   localStorage.setItem('maya:exercitii:1:0','{"index":10,"missed":[0],"solved":false,"wrong":[]}')
   localStorage.setItem('maya:program:1:day:0','{"minus":false}')
 })
 await page.goto(target,{waitUntil:'networkidle2'})
 const click=selector=>page.$eval(selector,el=>el.click())
 const txt=selector=>page.$eval(selector,el=>el.textContent)
 if(target.startsWith('http')){
   await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
   await page.reload({waitUntil:'networkidle2'})
   await page.setOfflineMode(true)
   await page.reload({waitUntil:'domcontentloaded'})
   assert.ok(await page.evaluate(async()=> (await fetch('media/1.webp')).ok))
 }
 assert.equal(await page.$$eval('video,#mentorOpen,#playStory',els=>els.length),0)
 assert.doesNotMatch(await txt('main'),/desen|atelier de desen/i)
 assert.deepEqual(await page.evaluate(()=>[day,page,$('score').textContent,$('mathCount').textContent,savedLines(0,3).length,tutor.needs(1)]),[0,-1,'0','6 min · 0 din 10',0,[]])
 await click('#missionOpen')
 const initial=await txt('#outTitle')
 await click('#swapMission')
 assert.notEqual(await txt('#outTitle'),initial)
 await click('#didMission')
 await click('#closeMission')
 await page.reload({waitUntil:'domcontentloaded'})
 assert.match(await txt('#missionLabel'),/îndeplinită/)
 await click('#beginDay')
 await click('#readChoices button:nth-child(2)')
 assert.match(await txt('#readFeedback'),/cade/)
 await click('#readChoices button:first-child')
 await click('#readNext')
 await click('#readChoices button:nth-child(2)')
 await click('#readNext')
 await page.waitForFunction(()=>document.fonts.check('400 160px Playwrite'))
 await click('#evaluate')
 assert.match(await txt('#letterFeedback'),/întâi/)
 await page.select('#words','scenă')
 await page.select('#letters','4')
 await page.evaluate(()=>document.fonts.ready)
 await page.evaluate(()=>{
   const c=document.querySelector('#trace').getContext('2d')
   const g=document.querySelector('#guide').getContext('2d')
   const image=g.getImageData(0,0,360,300)
   for(let i=0;i<image.data.length;i+=4) image.data[i+3]=image.data[i]===0 && image.data[i+3]>0?255:0
   c.putImageData(image,0,0)
 })
 await click('#evaluate')
 assert.match(await txt('#letterFeedback'),/seamănă/)
 await click('#printed')
 await click('#mentorClose')
 await click('#startWriting')
 assert.equal(await page.$eval('#letters',el=>el.value),'4')
 await click('#letterNext')
 assert.equal(await page.$eval('#quiz',el=>el.open),true)
 await click('#closeQuiz')
 const expected=[[5,4,9,3,8,4,3,'7 + 3',10,5],[9,8,10,6,6,7,8,7,'6 + 4',6],[6,10,7,5,7,9,7,'8 − 2',9,2]]
 for(const [d,answers] of expected.entries()){
   await page.select('#lesson',String(d))
   await click('#startLogic')
   const keys=[[2,1,3],[3,2,1],[1,3,2]]
   for(const correct of keys[d]){
     await click('#activityAnswers button:nth-child('+correct+')')
     assert.equal(await page.$eval('#nextActivity',el=>el.hidden),false)
     await click('#nextActivity')
   }
   assert.match(await txt('#activityName'),/financiară/)
   await click('#passActivity')
   await click('#passActivity')
   assert.match(await txt('#activityName'),/emoții/)
   await click('#activityAnswers button:first-child')
   await click('#nextActivity')
   await click('#passActivity')
   assert.equal(await page.$eval('#paper',el=>el.className),'diary')
   await page.select('#lesson',String(d))
   await click('#startMath')
   if(!d){
     await click('#choices button:first-child')
     assert.match(await txt('#feedback'),/Pornește/)
     await page.reload({waitUntil:'domcontentloaded'})
     await click('#practice')
     assert.equal(await page.$eval('#choices button',b=>b.disabled),true)
   }
   const rows=await page.evaluate(d=>tutor.plan(d),d)
   for(const [i,row] of rows.entries()){
     const answer=row[5]?row[2]:answers[i]
     await page.$$eval('#choices button',(buttons,a)=>buttons.find(b=>b.textContent===String(a)).click(),answer)
     assert.match(await txt('#feedback'),/Corect/)
     await click('#advance')
   }
   assert.match(await txt('#feedback'),d?/10 din 10/:/9 din 10/)
   if(!d){
     await click('#testOpinion')
     for(let i=0;i<4;i++)await click('#opinionAnswers button:first-child')
     await page.type('#opinionNote','Mai multe jocuri.')
     await click('#opinionNext')
     assert.equal(await page.$eval('#opinionBox',el=>el.open),false)
     await click('#retryMissed')
     assert.match(await txt('#roundNumber'),/1 din 1/)
     await click('#choices button:nth-child(2)')
     await click('#advance')
     await click('#closeQuiz')
     await click('#practice')
     assert.match(await txt('#feedback'),/9 din 10/)
   }
   await click('#advance')
   assert.equal(await page.$eval('#paper',el=>el.className),'math')
 }
 await page.$eval('#pen',b=>b.checked=false)
 const paper=await page.$('#paper canvas')
 const box=await paper.boundingBox()
 await page.mouse.move(box.x+50,box.y+55)
 await page.mouse.down()
 await page.mouse.move(box.x+110,box.y+95,{steps:10})
 await page.mouse.up()
 await click('#next')
 await page.reload({waitUntil:'domcontentloaded'})
 assert.equal(await page.$eval('#paper',el=>el.className),'writing')
 await click('#back')
 assert.equal(await page.$eval('#undo',el=>el.disabled),false)
 await click('#collection')
 await page.waitForSelector('#album[open]')
 await click('#closeAlbum')
 await page.select('#lesson','0')
 await click('#beginDay')
 for(const n of [1,2]){
   await click('#readChoices button:nth-child('+n+')')
   await click('#readNext')
 }
 await page.select('#words','Mira')
 for(let i=0;i<4;i++) await click('#letterNext')
 for(const expected of ['math','writing','diary']){
   assert.equal(await page.$eval('#paper',el=>el.className),expected)
   await page.$eval('#pen',el=>el.checked=false)
   await page.$eval('#paper canvas',el=>el.scrollIntoView({block:'center'}))
   const rect=await (await page.$('#paper canvas')).boundingBox()
   await page.mouse.move(rect.x+65,rect.y+50)
   await page.mouse.down()
   await page.mouse.move(rect.x+125,rect.y+100,{steps:10})
   await page.mouse.up()
   await click('#next')
   if(expected==='writing'){
     const moneyKeys=await page.evaluate(()=>finance.lesson(0).map(row=>row[2]+1))
     for(const n of [2,1,3,...moneyKeys,1,2]){
       await click('#activityAnswers button:nth-child('+n+')')
       await click('#nextActivity')
     }
   }
 }
 assert.equal(await page.$eval('#reward',el=>el.open),true)
 assert.match(await txt('#report'),/Bine! Ai rezolvat 13 din 15/)
 await click('#rewardMission')
 assert.equal(await page.$eval('#missionDialog',el=>el.open),true)
 await click('#closeMission')
 await page.evaluate(()=>{
   const original=localStorage.getItem(prefix+'0:3')
   localStorage.setItem(prefix+'0:0',original)
   localStorage.setItem(prefix+'lastGrade1','[0,0]')
 })
 await page.reload({waitUntil:'domcontentloaded'})
 assert.equal(await page.$eval('#home',el=>el.hidden),false)
 await click('#collection')
 assert.match(await txt('#opinionExport'),/1/)
 const exported=await page.evaluate(async()=>{
   let file
   const create=URL.createObjectURL
   URL.createObjectURL=blob=>{file=blob;return create.call(URL,blob)}
   document.addEventListener('click',e=>{if(e.target.download)e.preventDefault()},{capture:true})
   $('opinionExport').click()
   URL.createObjectURL=create
   return JSON.parse(await file.text())
 })
 const records=exported.raspunsuri
 assert.equal(exported.versiune,3)
 assert.equal(exported.memoriaMirei,null)
 assert.equal(exported.rezultate[0].celMaiBunCalculDin10,9)
 assert.equal(exported.testeFinalizate[0].corecteDinPrima,9)
 assert.equal(exported.testeFinalizate[0].greseli[0].corectata,true)
 assert.equal(exported.testeFinalizate[1].tip,'recapitulare')
 assert.ok(exported.greseli.some(e=>e.activitate==='calcul' && e.raspuns===4 && e.asteptat===5))
 assert.ok(exported.greseli.some(e=>e.activitate==='citire'))
 assert.ok(exported.incercari.some(e=>e.activitate==='educație financiară'))
 assert.ok(!exported.incercari.some(e=>e.activitate==='emoții'||e.points))
 assert.equal(records[0].zi,1)
 assert.equal(records[0].stare,'Bucuroasă')
 assert.equal(records[0].mesaj,'Mai multe jocuri.')
 await click('#gallery button:first-child')
 assert.match(await txt('#gallery'),/Arhivă/)
 assert.equal(await page.$eval('#album',el=>el.open),true)
 await click('#closeAlbum')
 assert.equal(await page.$$eval('#lesson option',els=>els.length),30)
 for(let d=3;d<30;d++){
   await page.select('#lesson',String(d))
   await page.evaluate(async()=>{
     $('startLogic').click()
     for(let i=0;i<7;i++){
       if(i===0 || i===3 || i===5){
         const img=new Image()
         img.src=dailyArt(day,i===0?'logic':i===3?'money':'feelings')
         await img.decode()
         if(!$('sceneArt').style.backgroundImage)throw Error('Missing art')
       }
       for(const b of $('activityAnswers').children)if($('nextActivity').hidden)b.click()
       if($('nextActivity').hidden) throw Error('Cannot advance')
       $('nextActivity').click()
     }
     if($('paper').className!=='diary') throw Error('Missing diary')
   })
 }
 await page.select('#lesson','29')
 await click('#startMath')
 for(const set of [-1,0,1]){
   if(set>=0)await click('#bonus')
   const keys=await page.evaluate(set=>(set<0?tutor.plan(29):tutor.extras(29,set)).map(row=>row[2]),set)
   for(const key of keys){
     await page.$$eval('#choices button',(buttons,key)=>buttons.find(b=>b.textContent===String(key)).click(),key)
     await click('#advance')
   }
 }
 assert.equal(await page.$eval('#bonus',b=>b.hidden),true)
 await click('#advance')
 await click('#startMath')
 assert.match(await txt('#feedback'),/10 din 10/)
 await click('#closeQuiz')
 await page.setOfflineMode(false)
 for(const [width,height] of [[768,1024],[1180,820],[390,844]]){
   await page.setViewport({width,height,hasTouch:true})
   await page.select('#lesson','0')
   assert.ok(await page.evaluate(()=>[...document.querySelectorAll('#paths button')].every(b=>b.scrollWidth<=b.clientWidth+1)))
   await click('#startFinance')
   assert.ok(await page.evaluate(()=>$('challengeBox').scrollWidth<=$('challengeBox').clientWidth+1))
   await click('#exitActivity')
   await click('#startWriting')

   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && document.querySelector('#mentor').scrollWidth<=document.querySelector('#mentor').clientWidth+1))
   await click('#mentorClose')
 }
 assert.deepEqual(errors,[])
 console.log('OK: missions, logic, emotions, mentor, diacritics, quiz recovery, 30 days, both bonus sets, three sizes')
 }finally{await browser.close()}
}
test().catch(error=>{console.error(error);process.exitCode=1})
