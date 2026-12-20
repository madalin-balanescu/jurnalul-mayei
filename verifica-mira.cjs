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
  const failures=await p.evaluate(async()=>{
    await Promise.all(['400 75px Playwrite','800 35px Nunito'].map(font=>document.fonts.load(font)))
    const failed=[]
    const check=(name,pattern,marked=false)=>{
      $('reveal').click()
      if(!pattern.test($('miraText').textContent)||marked===$('miraMark').hidden)
        failed.push([day+1,name,$('miraText').textContent])
    }
    const wipe=()=>ctx.clearRect(0,0,2400,960)
    const fill=rows=>{
      wipe()
      ctx.save()
      ctx.scale(2,2)
      ctx.font='800 35px Nunito'
      ctx.textAlign='center'
      rows.forEach((s,r)=>Array.from(s,(ch,i)=>ctx.fillText(ch,72+48*i,84+96*r)))
      ctx.restore()
    }
    for(let d=0;d<30;d++){
      const l=lessons[d]
      openPage(d,l.mathPage)
      const {tasks,lines}=notebook.exercise(d,l)
      const sums=tasks.map((t,i)=>t.replace(/□+/,lines[i].match(/\d+/)[0]))
      wipe()
      check('empty',/Scrie întâi/)
      fill(sums)
      check(sums,/se potrivesc/)
      openPage(d,l.mathPage+1)
      for(let i=0;i<lines.length;i++){
        if(i)$('modelChoice').children[i].click()
        wipe()
        ctx.drawImage($('miraLayer'),0,0,2400,960)
        check(lines[i],/urmărit bine/)
      }
    }
    openPage(0,lessons[0].mathPage)
    fill(['10−6=4','10−5=6'])
    check('second row',/Rândul 2.*rezultatul/,true)
    if(parseFloat($('miraMark').style.top)<25)failed.push('wrong row')
    openPage(2,lessons[2].mathPage)
    fill(['5+4=8'])
    check('unknown addend',/Câți pași/,true)
    openPage(1,lessons[1].mathPage)
    fill(['4+4=7'])
    check('result',/rezultatul/,true)
    fill(['4−4=8'])
    check('sign',/model apare „\+”/,true)
    fill(['4 4=8'])
    check('missing',/ai scris „\+”/,true)
    const stroke=(x,points,color='#29254d')=>{
      const s={color,points:points.map((v,i)=>2*(v+(i%2?72:x)))}
      for(let i=0;i<s.points.length;i+=2)segment(s,i)
    }
    wipe()
    for(const x of [72,168]){
      stroke(x,[3,-15,-10,5,11,5])
      stroke(x,[6,-9,5,15])
    }
    stroke(120,[-10,0,10,0])
    stroke(120,[0,-10,0,10])
    stroke(216,[-10,-4,10,-4])
    stroke(216,[-10,4,10,4])
    stroke(264,[-10,-14,10,-14,-4,14])
    check('pen',/văd „7”/,true)
    stroke(264,[0,-6,0,6],null)
    check('eraser',/lipsește o cifră|Continuă/,true)
    stroke(264,[0,0,-8,-7,-7,-12,0,-15,7,-12,8,-7,0,0,-9,7,-7,13,0,15,7,13,9,7,0,0])
    check('corrected',/se potrivesc/)
    ctx.fillRect(504,120,48,48)
    check('blob',/Nu citesc sigur/,true)
    openPage(1,lessons[1].mathPage+1)
    ctx.globalCompositeOperation='source-over'
    const trace=()=>{
      wipe()
      ctx.drawImage($('miraLayer'),0,0,2400,960)
    }
    trace()
    const pixels=ctx.getImageData(0,0,2400,280).data
    let right=0
    for(let i=3;i<pixels.length;i+=4)if(pixels[i])right=Math.max(right,(i>>2)%2400)
    ctx.clearRect(right-20,145,23,55)
    check('dot',/punct/,true)
    trace()
    ctx.clearRect(88,0,120,280)
    check('capital',/„D”/,true)
    wipe()
    ctx.drawImage($('miraLayer'),0,36,2400,960)
    check('baseline',/Ridică/,true)
    trace()
    ctx.clearRect(right-40,55,30,40)
    check('i',/semnul de sus/,true)
    $('toggleTrace').click()
    if(!$('miraLayer').hidden)failed.push('hidden guide')
    wipe()
    ctx.fillRect(300,160,675,10)
    check('tiny',/mai înalte/,true)
    $('toggleTrace').click()
    trace()
    check('retraced',/urmărit bine/)
    const count=()=>Object.keys(localStorage).filter(k=>k.startsWith('maya30:incercare:')).length
    const n=count()
    $('reveal').click()
    if(!n||count()!==n)failed.push('attempts')
    openPage(1,lessons[1].mathPage+2)
    $('reveal').click()
    if(!$('check').open || !$('miraMark').hidden || !$('miraNote').hidden)failed.push('diary')
    return failed
  })
  assert.deepEqual(errors,[])
  assert.deepEqual(failures,[])
  console.log('Verificarea Mirei a trecut pentru toate cele 30 de zile.')
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
