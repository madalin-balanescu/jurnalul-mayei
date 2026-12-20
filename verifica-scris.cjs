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
  const cdp=await p.createCDPSession()
  const center=selector=>p.$eval(selector,el=>{
   const r=el.getBoundingClientRect()
   return {x:r.x+r.width/2,y:r.y+r.height/2}
  })
  const touch=async (type,selector)=>cdp.send('Input.dispatchTouchEvent',{
    type,touchPoints:selector?[{...await center(selector),radiusX:20,radiusY:18}]:[]
  })
  async function tap(selector,time=0){
   await touch('touchStart',selector)
   if(time)await new Promise(r=>setTimeout(r,time))
   await touch('touchEnd')
  }
  async function stylus(type,selector,dx=0){
    const {x,y}=await center(selector)
    await cdp.send('Input.dispatchMouseEvent',{type,pointerType:'pen',button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1,x:x+dx,y})
  }
  async function penClick(selector){
    await stylus('mousePressed',selector)
    await stylus('mouseReleased',selector)
  }
  await p.tap('#progress button:nth-child(3)')
  await p.waitForSelector('#work:not([hidden])')
  await p.evaluate(()=>document.fonts.ready)
  await new Promise(r=>setTimeout(r,350))
  const state=()=>p.evaluate(()=>[page===lessons[day].mathPage,strokes.length,$('pen').checked,ink,$('check').open,$('album').open])
  const empty=[true,0,true,'#29254d',false,false]
  assert.deepEqual(await state(),empty)
  for(const name of ['#paper canvas','#next','#undo','#colors button:last-child','#erase','#collection','#reveal','#penMode'])await tap(name)
  assert.deepEqual(await state(),empty)
  await touch('touchStart','#next')
  await stylus('mousePressed','#paper canvas')
  await stylus('mouseMoved','#paper canvas',38)
  await stylus('mouseReleased','#paper canvas',41)
  await touch('touchEnd')
  assert.deepEqual(await state(),[true,1,true,'#29254d',false,false])
  await tap('#undo')
  assert.equal((await state())[1],1)
  await penClick('#next')
  assert.equal(await p.$eval('#copyLine',el=>el.textContent),'Aleg suportul. Mai am 4 lei.')
  await new Promise(r=>setTimeout(r,300))
  await tap('#modelChoice button:last-child')
  assert.match(await p.$eval('#copyLine',el=>el.textContent),/suportul/)
  await penClick('#modelChoice button:last-child')
  assert.match(await p.$eval('#copyLine',el=>el.textContent),/decorul.*5 lei/)
  await tap('#penMode',1100)
  assert.equal((await state())[2],false)
  await tap('#paper canvas')
  assert.equal((await state())[1],1)
  await tap('#penMode')
  assert.equal((await state())[2],true)
  await penClick('#progress button:first-child')
  await p.tap('#startWriting')
  await p.waitForSelector('#mentor[open]')
  await new Promise(r=>setTimeout(r,450))
  await tap('#trace')
  await tap('#letterNext')
  await tap('#mentorClose')
  assert.deepEqual(await p.evaluate(()=>[$('mentor').open,$('letters').selectedIndex,$('trace').getContext('2d').getImageData(0,0,360,300).data.some(Boolean)]),[true,0,false])
  await stylus('mousePressed','#trace')
  await tap('#mentorClose')
  await stylus('mouseMoved','#trace',25)
  await stylus('mouseReleased','#trace',30)
  assert.equal(await p.evaluate(()=>$('trace').getContext('2d').getImageData(0,0,360,300).data.some(Boolean)),true)
  await penClick('#mentorClose')
  assert.equal(await p.$eval('#mentor',el=>el.open),false)
  for(const [w,h] of [[1024,768],[800,1280],[1180,820],[390,844]]){
   await size(w,h)
   const issues=await p.evaluate(()=>{
    const problems=[]
    for(let d=0;d<30;d++){
     const l=lessons[d]
     for(const i of [0,1]){
      openPage(d,l.mathPage+i)
      if($('paperModel').hidden||document.documentElement.scrollWidth>innerWidth+1)problems.push([d,i,'width'])
      if(innerWidth>=941&&document.querySelector('footer').getBoundingClientRect().bottom>innerHeight+1)problems.push([d,i,'height',document.body.scrollHeight])
      if(i===1 && (!$('copyLine').textContent||$('copyLine').textContent.includes('___')))problems.push([d,i,'text'])
      if(!i && (!$('sampleSum').textContent||!$('yourSums').textContent.includes('?')))problems.push([d,i,'grid'])
     }
    }
    return problems
   })
   assert.deepEqual(issues,[],String(w)+' '+JSON.stringify(issues.slice(0,5)))
  }
  assert.deepEqual(errors,[])
  console.log('OK: 60 models, 4 screens, simultaneous pen and palm, touch lock, unlock, tracing and controls')
 }finally{await browser.close()}
}
test().catch(error=>{console.error(error);process.exitCode=1})
