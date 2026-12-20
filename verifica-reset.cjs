const assert=require('node:assert/strict')
const puppeteer=require('../proba3d/node_modules/puppeteer-core')
const target=process.argv[2]||'http://127.0.0.1:8472/'
async function test(){
 const browser=await puppeteer.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true})
 try{
  const p=await browser.newPage()
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  await p.setViewport({width:1024,height:768,hasTouch:true})
  const navigate=async selector=>Promise.all([p.waitForNavigation({waitUntil:'domcontentloaded'}),p.click(selector)])
  await p.goto(target,{waitUntil:'networkidle2'})
  await p.evaluate(()=>{
    localStorage.setItem('different-app','keep')
    localStorage.setItem('maya30:incercare:example','{}')
    localStorage.setItem('maya-handwriting-v1','[]')
    localStorage.setItem('maya30:v1:star:3','1')
    localStorage.setItem('maya30:ink:queued','{}')
  })
  await p.click('#cloud')
  await navigate('#startTrial')
  assert.equal(await p.evaluate(()=>trial && localStorage===window.sessionStorage && !localStorage.getItem('maya30:v1:star:3')),true)
  await p.evaluate(()=>{localStorage.setItem('maya30:v1:star:2','1');openPage(6,-1)})
  await p.click('#cloud')
  p.once('dialog',d=>d.accept())
  await navigate('#resetJournal')
  assert.equal(await p.evaluate(()=>trial && day===0 && !localStorage.getItem('maya30:v1:star:2') && window.localStorage.getItem('maya30:v1:star:3')==='1'),true)
  await p.click('#cloud')
  await navigate('#startTrial')
  assert.equal(await p.evaluate(()=>!trial && !!localStorage.getItem('maya30:v1:star:3')),true)
  await p.click('#cloud')
  p.once('dialog',d=>d.dismiss())
  await p.click('#resetJournal')
  assert.equal(await p.evaluate(()=>localStorage.getItem('maya30:ink:queued')),'{}')
  p.once('dialog',d=>d.accept())
  await navigate('#resetJournal')
  assert.equal(await p.evaluate(()=>day===0 && page===-1 && localStorage.getItem('different-app')==='keep' &&
    !['maya30:ink:queued','maya30:v1:star:3','maya30:incercare:example','maya-handwriting-v1'].some(k=>localStorage.getItem(k))),true)
  assert.deepEqual(errors,[])
  console.log('OK: mod de probă separat, anulare, resetare selectivă și revenire la ziua 1')
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
