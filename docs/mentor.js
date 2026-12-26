'use strict'
const coaching=(()=>{
  const alphabet='AĂÂBCDEFGHIÎJKLMNOPQRSȘTȚUVWXYZ'
  const activities=[
    ['Mira','scenă','suport','decor','aleg','lei'],
    ['Daria','pași','palme','ritm','dans','mâine'],
    ['Luma','stele','cer','cortină','repet','mâine']
  ]
  const reading=[
    [['Ce s-a întâmplat cu scena?',['A căzut','A crescut','A dispărut'],0,'Caută cuvântul „cade”.'],
     ['Ce poate susține scena?',['Un decor','Un suport','Un bilet'],1,'Citește pe silabe „su-port”.']],
    [['Cine face pașii?',['Mira','Luma','Daria'],2,'Citește primul cuvânt din bilet.'],
     ['Ce face Daria la final?',['Bate din palme','Cântă','Se oprește la ușă'],0,'Recitește ultimul rând.']],
    [['Ce pui pe cer?',['Bilete','Stele','Panglici'],1,'Citește „ste-le”, apoi spune tot cuvântul.'],
     ['Unde sunt deja stele?',['Pe masă','În cutie','Pe cortină'],2,'Recitește al doilea rând.']]
  ]
  activities.push(...curriculum.map(l=>[l.word,'Mira','Daria','scenă','pași']))
  reading.push(...curriculum.map(l=>l.reading))
  const pad=$('trace'),ctx=pad.getContext('2d',{willReadFrequently:true})
  const guide=$('guide').getContext('2d')
  const template=document.createElement('canvas')
  template.width=pad.width
  template.height=pad.height
  const model=template.getContext('2d',{willReadFrequently:true})
  let hand=true,visible=true,pointer=null,previous,ready=false,version=0,question=0
  const message=text=>{$('letterFeedback').textContent=text}
  const letter=()=>$('letters').selectedOptions[0].text
  const word=()=>$('words').value
  const alphabetMode=()=>word().length>20
  function clear(){
    pointer=null
    ctx.clearRect(0,0,pad.width,pad.height)
    message(visible?'Urmează forma gri. Apoi apasă „Verific litera”.':'Scrie pe linia albastră. Uită-te la exemplu.')
  }
  function showModel(){
    guide.clearRect(0,0,pad.width,pad.height)
    for(const y of [65,125,204,264]){
      guide.fillStyle=y===204?'#79aadf':'#d7e6f8'
      guide.fillRect(0,y,360,y===204?2:1)
    }
    if(visible){
      guide.globalAlpha=.23
      guide.drawImage(template,0,0)
      guide.globalAlpha=1
    }
    $('showGuide').textContent=visible?'Ascund modelul':'Arată modelul'
    $('showGuide').setAttribute('aria-pressed',String(visible))
  }
  function remember(){
    try{localStorage.setItem('maya30:litere:1:'+day,JSON.stringify([word(),$('letters').selectedIndex,hand]))}catch{}
  }
  async function reset(){
    const token=++version
    ready=false
    clear()
    remember()
    const symbol=letter()
    $('example').textContent=symbol
    $('wordModel').textContent=alphabetMode()?'':word()
    $('mentor').dataset.style=hand?'hand':'print'
    $('cursive').setAttribute('aria-pressed',String(hand))
    $('printed').setAttribute('aria-pressed',String(!hand))
    $('letterNext').textContent=word().length===1?'La cuvânt →':$('letters').selectedIndex===word().length-1?'La calcul →':'Urmează →'
    model.clearRect(0,0,360,300)
    showModel()
    const font=hand?'400 160px Playwrite':'800 190px Nunito'
    try{
      if(!(await document.fonts.load(font,symbol)).length) throw Error()
    }catch{
      if(token===version) message('Modelul nu s-a încărcat. Încearcă celălalt stil.')
      return
    }
    if(token!==version) return
    model.font=font
    model.textAlign='center'
    const m=model.measureText(symbol)
    const scale=Math.min(1,186/Math.max(1,m.actualBoundingBoxAscent),85/Math.max(1,m.actualBoundingBoxDescent),156/Math.max(1,m.actualBoundingBoxLeft,m.actualBoundingBoxRight))
    model.save()
    model.translate(180,204)
    model.scale(scale,scale)
    model.fillText(symbol,0,0)
    model.restore()
    ready=true
    showModel()
  }
  function setWord(pos=0){
    $('letters').replaceChildren(...Array.from(word(),(ch,i)=>new Option(ch,String(i))))
    $('letters').selectedIndex=Number.isInteger(pos)&&pos>=0&&pos<word().length?pos:0
    reset()
  }
  $('words').onchange=()=>setWord()
  $('letters').onchange=reset
  $('cursive').onclick=()=>{if(!hand){hand=true;reset()}}
  $('printed').onclick=()=>{if(hand){hand=false;reset()}}
  $('showGuide').onclick=()=>{visible=!visible;showModel()}
  $('clearTrace').onclick=clear
  $('letterNext').onclick=()=>{
    if($('letters').selectedIndex===word().length-1){
      if(word().length===1){
        $('words').selectedIndex=1
        return setWord()
      }
      $('mentor').close()
      if(!adventure.afterReading()) openPage(day,lessons[day].mathPage)
      return
    }
    $('letters').selectedIndex++
    reset()
  }
  function drawPoint(e){
    const rect=pad.getBoundingClientRect()
    const point=[(e.clientX-rect.left)*360/rect.width,(e.clientY-rect.top)*300/rect.height]
    ctx.lineWidth=10
    ctx.strokeStyle='#5633aa'
    ctx.lineCap='round'
    ctx.beginPath()
    ctx.moveTo(...(previous||point))
    ctx.lineTo(point[0]+.01,point[1]+.01)
    ctx.stroke()
    previous=point
  }
  pad.onpointerdown=e=>{
    if(!ready || pointer!==null || e.button!==0 || (e.pointerType==='touch' && $('pen').checked)) return
    pointer=e.pointerId
    pad.setPointerCapture(pointer)
    previous=null
    drawPoint(e)
    message('Când termini, apasă „Verific litera”.')
  }
  pad.onpointermove=e=>{
    if(e.pointerId!==pointer) return
    const points=e.getCoalescedEvents?.()
    for(const point of points?.length?points:[e]) drawPoint(point)
  }
  pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
    if(e.pointerId===pointer) pointer=null
  }
  pad.oncontextmenu=e=>e.preventDefault()

  // Compare both directions. A single correct stroke should not pass as a complete letter.
  function mask(context){
    const rgba=context.getImageData(0,0,360,300).data
    const integral=new Uint32Array(361*301),points=[]
    let top=300,bottom=0,left=360,right=0
    for(let y=0;y<300;y++){
      let row=0
      for(let x=0;x<360;x++){
        if(rgba[(y*360+x)*4+3]>70){
          points.push([x,y])
          top=Math.min(y,top);bottom=Math.max(y,bottom)
          left=Math.min(x,left);right=Math.max(x,right)
          row++
        }
        integral[(y+1)*361+x+1]=integral[y*361+x+1]+row
      }
    }
    function near(x,y,r){
      const a=Math.max(0,x-r),b=Math.min(360,x+r+1)
      const c=Math.max(0,y-r)*361,d=Math.min(300,y+r+1)*361
      return integral[d+b]-integral[d+a]-integral[c+b]+integral[c+a]>0
    }
    return {points,near,top,bottom,left,right}
  }
  $('evaluate').onclick=()=>{
    if(!ready || pointer!==null) return
    const ink=mask(ctx),goal=mask(model)
    if(ink.points.length<130) return message('Încearcă întâi să scrii litera în spațiul alb.')
    const missing=goal.points.filter(([x,y])=>!ink.near(x,y,15))
    const outside=ink.points.filter(([x,y])=>!goal.near(x,y,10))
    const h=goal.bottom-goal.top,dy=ink.bottom-goal.bottom
    const dx=(ink.left+ink.right-goal.left-goal.right)/2
    const mark=/[ăâîĂÂÎij]/.test(letter())?'sus':/[șțȘȚ]/.test(letter())?'jos':''
    let hint
    if(Math.abs(dx)>30) hint=dx>0?'Mută litera puțin spre stânga.':'Mută litera puțin spre dreapta.'
    else if(mark && (mark==='sus'?ink.top>goal.top+17:dy< -15)) hint='Verifică semnul de '+mark+' al literei „'+letter()+'”.'
    else if(dy>20 && ink.top>goal.top+13) hint='Încearcă puțin mai sus. Privește linia albastră.'
    else if(dy< -20 && ink.top<goal.top-13) hint='Coboară puțin litera spre linia albastră.'
    else if(ink.bottom-ink.top>h+35) hint='Încearcă o literă mai scundă, cât modelul.'
    else if(ink.bottom-ink.top<h-30) hint='Întinde litera până la înălțimea modelului.'
    else if(outside.length/ink.points.length>.28 || ink.points.length>goal.points.length*1.9) hint='Ieși din model în câteva locuri. Trasează încet pe mijlocul formei.'
    else if(missing.length/goal.points.length>.23){
      const y=missing.reduce((total,p)=>total+p[1],0)/missing.length
      hint='Mai urmărește partea '+(y<goal.top+h*.4?'de sus':y>goal.top+h*.65?'de jos':'din mijloc')+' a literei.'
    }
    tutor.record(day,'letter:'+letter(),!hint)
    reports.track(day,'scris',letter(),null,letter(),!hint,{stil:hand?'de mână':'de tipar',indiciu:hint||null})
    if(hint){
      visible=true
      showModel()
      guide.fillStyle='#d87519'
      for(const [x,y] of missing) guide.fillRect(x,y,1,1)
      message(hint)
    }else message('Forma seamănă cu modelul! Spune litera cu voce tare.')
  }

  function showReading(){
    const [q,options,answer,hint]=reading[day][question]
    $('readLine').textContent=lessons[day].read
    $('readQuestion').textContent=q
    $('readFeedback').textContent=tutor.needs(day).includes('read')?'Citește pe silabe. '+lessons[day].help:'Citește biletul cu voce tare și alege răspunsul.'
    $('readNext').hidden=true
    $('readChoices').replaceChildren(...options.map((value,i)=>{
      const b=document.createElement('button')
      b.textContent=value
      b.onclick=()=>{
        tutor.record(day,'read',i===answer,question)
        reports.track(day,'citire',q,value,options[answer],i===answer,{variante:options,numar:question+1})
        if(i!==answer){
          b.disabled=true
          $('readFeedback').textContent=hint
          return
        }
        for(const button of $('readChoices').children) button.disabled=true
        $('readFeedback').textContent='Ai găsit răspunsul. Citește rândul care te-a ajutat.'
        $('readNext').textContent=question===0?'Mai departe':'Scriem împreună'
        $('readNext').hidden=false
      }
      return b
    }))
  }
  function selectMode(read){
    $('readPractice').hidden=!read
    $('letterPractice').hidden=read
    $('mentorTitle').textContent=read?'Citim împreună · 2 min':'Scriem împreună'
    if(read) showReading()
  }
  function begin(read){
    if(active || !save()) return
    question=0
    const list=activities[day]||['Maya','Mira','Daria']
    const weak=tutor.needs(day).find(k=>k.startsWith('letter:'))?.slice(7)
    const practice=weak && !list[0].includes(weak)?weak:null
    $('words').replaceChildren(...list.map(w=>new Option(w,w)),new Option('Litere mari',alphabet),new Option('Litere mici',alphabet.toLowerCase()))
    if(practice) $('words').add(new Option('Încă o dată · '+practice,practice),0)
    $('words').selectedIndex=0
    let pos=0
    try{
      const [saved,index,cursive]=JSON.parse(localStorage.getItem('maya30:litere:1:'+day)||'[]')
      if([...$('words').options].some(o=>o.value===saved)) {
        $('words').value=saved
        pos=index
        hand=cursive!==false
      }
    }catch{}
    visible=true
    setWord(pos)
    selectMode(read && !!reading[day])
    $('mentor').showModal()
  }
  $('readNext').onclick=()=>{
    if(question===0){question++;showReading();return}
    try{localStorage.setItem(prefix+'read:'+day,'1')}catch{statusMessage('Citirea nu s-a salvat.',true)}
    selectMode(false)
  }
  $('beginDay').onclick=()=>playRoom.beforeDay(()=>begin(true))
  $('startWriting').onclick=()=>begin(false)
  $('startMath').onclick=()=>day<30 ? $('practice').click() : openPage(day,lessons[day].mathPage)
  $('mentorClose').onclick=()=>$('mentor').close()
  return {begin}
})()
