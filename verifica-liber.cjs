const assert=require('node:assert/strict')
const puppeteer=require('../proba3d/node_modules/puppeteer-core')
const target=process.argv[2]||'http://127.0.0.1:8472/'
async function test(){
 const browser=await puppeteer.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true})
 try{
  const p=await browser.newPage()
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  const size=(width,height)=>p.setViewport({width,height,hasTouch:true})
  await size(1024,768)
  await p.goto(target,{waitUntil:'networkidle2'})
  async function write(lines,diary=false,scale=1){
    await p.evaluate(async({lines,diary,scale})=>{
      await document.fonts.load('400 64px Playwrite')
      openPage(1,lessons[1].mathPage+(diary?2:1))
      if(!diary&&!$('miraLayer').hidden)$('toggleTrace').click()
      ctx.save()
      ctx.globalCompositeOperation='source-over'
      ctx.clearRect(0,0,2400,960)
      ctx.scale(scale*2,scale*2)
      ctx.font='400 60px Playwrite'
      lines.forEach((text,i)=>ctx.fillText(text,54,94+i*132))
      ctx.restore()
      $('reveal').click()
    },{lines,diary,scale})
    await p.waitForFunction(()=>!$('inkActions').hidden || $('inkStatus').textContent.includes('putut') ,{timeout:25000})
    const info=await p.evaluate(()=>[...Array.from(document.querySelectorAll('#inkLines input'),el=>el.value),$('inkStatus').textContent])
    return info
  }
  const close=async()=>{await p.click('#inkClose');await p.waitForFunction(()=>!$('inkReader').open)}
  assert.match((await write(['Daria face 8 pași.']))[1],/aceeași propoziție/)
  await close()
  assert.match((await write(['Daria face 5 pași.']))[1],/„5”.*„8”/)
  await close()
  await p.waitForFunction(()=>!$('miraMark').hidden)
  assert.equal(await p.evaluate(()=>localStorage.getItem('maya-handwriting-v1')),null)
  const lines=['Maya este aici.','Eu am 5 lei.']
  assert.deepEqual((await write(lines,true)).slice(0,2),lines)
  await p.$eval('#inkLines input',el=>{el.value='Maia este aici.';el.dispatchEvent(new Event('input'))})
  await p.click('#inkLearn')
  await close()
  if(target.startsWith('http')){
    await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await p.setOfflineMode(true)
  }
  await p.reload({waitUntil:'networkidle2'})
  assert.equal((await write(['Maya are 5 lei.'],true,.94))[0],'Maia are 5 lei.')
  await close()
  assert.equal((await write(['Maya este aici.'],true))[0],'Maia este aici.')
  await p.click('#inkPrivacy summary')
  p.once('dialog',d=>d.accept())
  await p.click('#inkForget')
  await p.waitForFunction(()=>!localStorage.getItem('maya-handwriting-v1'))
  await close()
  assert.equal((await write(['Maya este aici.'],true))[0],'Maya este aici.')
  await close()
  await p.evaluate(()=>{
    ctx.clearRect(0,0,2400,960)
    const paths=[[60,94,62,38,86,75,109,38,110,94],[130,38,129,94],
      [152,94,153,38,175,38,186,45,186,57,176,65,155,66,190,94],
      [205,94,227,38,249,94],[214,73,239,73]]
    for(const points of paths){
      const s={color:'#29254d',points:points.map(v=>v*2)}
      for(let i=0;i<points.length;i+=2)segment(s,i)
    }
    $('reveal').click()
  })
  await p.waitForFunction(()=>!$('inkActions').hidden)
  assert.equal(await p.$eval('#inkLines input',e=>e.value),'MIRA')
  console.log('OK: recunoaștere liberă, corecturi, memorie locală, ștergere, citire offline și trasee de creion')
  await close()
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
