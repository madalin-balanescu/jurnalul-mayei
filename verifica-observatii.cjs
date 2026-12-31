const assert=require('node:assert/strict')
const puppeteer=require('../proba3d/node_modules/puppeteer-core')
const fs=require('node:fs')
const target=process.argv[2]||'http://127.0.0.1:8472/'
if(new URL(target).hostname!=='127.0.0.1')throw Error('Folosește serverul local.')
const mod=fs.readFileSync(__dirname+'/docs/backup30.js','utf8')
  .replace('31000:0',Date.now()+':0')
  .replace(/const config = [\s\S]*?\n}/,"const config={projectId:'demo-maya-test',databaseURL:'https://demo-maya-test-default-rtdb.firebaseio.com'}")
  .replace('import {initializeApp','import {setup,initializeApp').replace('const journal =','setup(db)\nconst journal =')
const sdk=require('esbuild').buildSync({
  entryPoints:[__dirname+'/teste-firebase/sdk-emulator.js'],bundle:true,format:'esm',write:false,
  nodePaths:process.env.NODE_PATH?[process.env.NODE_PATH]:[]
}).outputFiles[0].text
async function test(){
  const browser=await puppeteer.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true})
  const errors=[]
  async function open(query){
    const context=await browser.createBrowserContext()
    const p=await context.newPage()
    p.setDefaultTimeout(12000)
    p.on('pageerror',e=>errors.push(e.message))
    await p.setViewport({width:1024,height:768,hasTouch:true})
    await p.setRequestInterception(true)
    p.on('request',req=>{
      const url=new URL(req.url())
      if(url.hostname!=='127.0.0.1')return req.abort()
      if(url.pathname==='/backup30.js'||url.pathname==='/firebase.js')return req.respond({contentType:'text/javascript',body:url.pathname==='/backup30.js'?mod:sdk})
      if(url.pathname==='/sw.js')return req.respond({contentType:'text/javascript',body:''})
      return req.continue()
    })
    await p.goto(target+'?'+query)
    await p.waitForFunction(denied=>denied?$('cloudInfo').textContent.includes('nu are acces'):$('cloud').dataset.state==='ok',{},query==='denied')
    return p
  }
  try{
    const laptop=await open('parent'),tablet=await open('tablet')
    const action=label=>tablet.evaluate(label=>[...$('islandActions').children].find(b=>b.textContent===label).click(),label)
    await tablet.tap('#openIsland')
    await tablet.tap('.isPin:nth-of-type(5)')
    await action('Îl ascult')
    await tablet.tap('#islandHome')
    await tablet.tap('.isPin:nth-of-type(2)')
    await action('Construiesc')
    await tablet.tap('.isWall')
    await action('Șterg')
    await tablet.tap('.isToy')
    await action('Pun la loc')
    await tablet.tap('#islandClose')
    await tablet.tap('#playMenu')
    await tablet.tap('#playCards [data-game="0"]')
    await tablet.tap('#playClose')
    await laptop.waitForFunction(()=>reports.observationReport().periods[7].current.gameDays===1)
    await laptop.bringToFront()
    await laptop.click('#collection')
    await laptop.click('#openObservations')
    await laptop.type('#obsCode','123456')
    await laptop.type('#obsConfirm','123456')
    await laptop.click('#obsUnlock')
    await laptop.waitForSelector('#obsResults table')
    const read=()=>laptop.$eval('#obsResults',el=>el.innerText)
    assert.match(await read(),/Îl ascult × 1/)
    assert.match(await read(),/Perechi pentru Luma × 1/)
    for(const n of [14,30,7]){
      await laptop.click('[data-days="'+n+'"]')
      assert.match(await read(),new RegExp('1 din '+n))
    }
    await laptop.click('.obsDay')
    await laptop.waitForSelector('#obsResults li')
    assert.match(await read(),/Pun la loc/)
    const data=await laptop.evaluate(async()=>{
      let blob
      const create=URL.createObjectURL
      URL.createObjectURL=b=>{blob=b;return create(b)}
      $('obsExport').click()
      URL.createObjectURL=create
      return JSON.parse(await blob.text())
    })
    assert.deepEqual([data.periods[7].current.added,data.periods[7].current.removed,data.periods[7].current.restored],[1,1,1])
    assert.equal(data.daily.length,1)
    assert.equal(data.memoriaMirei,undefined)
    await laptop.setViewport({width:375,height:720,hasTouch:true})
    assert.ok(await laptop.$eval('#observationsPanel',el=>el.scrollWidth<=el.clientWidth+1))
    await laptop.click('#obsClose')
    await laptop.waitForFunction(()=>!$('obsResults').childElementCount)
    await laptop.click('#openObservations')
    await laptop.type('#obsCode','111111')
    await laptop.click('#obsUnlock')
    await laptop.waitForFunction(()=>$('obsStatus').textContent==='Cod incorect.')
    assert.ok(await laptop.$eval('#obsView',el=>el.hidden))
    const denied=await open('denied')
    await denied.click('#collection')
    await denied.click('#openObservations')
    assert.ok(await denied.$eval('#obsGate',el=>el.hidden))
    assert.deepEqual(errors,[])
    console.log('OK · Sincronizare, acces, perioade, cronologie, export și ecran mic')
  }finally{await browser.close()}
}
test().catch(error=>{console.error(error);process.exitCode=1})
