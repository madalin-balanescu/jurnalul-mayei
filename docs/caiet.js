'use strict'
const notebook=(()=>{
  function exercise(d,lesson){
    if(d===0)return {sample:'9−2=7',tasks:['10−6=□','10−5=□'],lines:['Aleg suportul. Mai am 4 lei.','Aleg decorul. Mai am 5 lei.']}
    if(d===1)return {sample:'2+3=5',tasks:['4+4=□'],lines:['Daria face 8 pași.']}
    if(d===2)return {sample:'2+4=6',tasks:['5+□=8'],lines:['Mai pun 3 stele.']}
    const task=lesson.math.replace(/\s/g,'').replace(/_+/g,lesson.result>=10?'□□':'□')
    const operations=task.match(/[+−]/g)?.join('')||''
    const examples={'+':'3+4=7','−':'9−3=6','+−':'4+3−2=5','−+':'9−4+2=7','++':'2+3+4=9'}
    return {sample:examples[operations]||'2+3=5',tasks:[task],
      lines:[lesson.start.replace('___',lesson.result??'…')]}
  }
  function grid(text){
    const row=document.createElement('span')
    row.className='sampleGrid'
    row.setAttribute('aria-label',text.replace(/□+/g,'numărul lipsă'))
    for(const ch of text){
      const cell=document.createElement('span')
      cell.textContent=ch==='□'?'?':ch
      if(ch==='□')cell.className='missingNumber'
      row.append(cell)
    }
    return row
  }
  function show(d,p,lesson){
    const math=p===lesson.mathPage
    const writing=p===lesson.mathPage+1
    $('paperModel').hidden=d>=30||!(math||writing)
    if($('paperModel').hidden)return
    const {sample,tasks,lines}=exercise(d,lesson)
    $('mathGuide').hidden=!math
    $('writingGuide').hidden=!writing
    if(math){
      $('sampleSum').replaceChildren(grid(sample))
      $('yourSums').replaceChildren(...tasks.map(grid))
      $('question').textContent=lesson.title
      $('prompt').textContent=d===0?'Ai 10 lei. Suportul costă 6 lei, iar decorul 5 lei. Câți lei îți rămân în fiecare caz?':lesson.read
    }else{
      $('question').textContent=d===0?'Ce alegi pentru scena Mirei?':'Scrie de mână pe liniile albastre.'
      $('prompt').textContent=d===0?'Alege un model. Scrie ambele propoziții pe foaie.':'Copiază propoziția cu numărul găsit. '+(d>=20?'Adaugă un gând al tău.':'Lasă spațiu între cuvinte și pune punct.')
      $('modelChoice').hidden=lines.length===1
      function chooseLine(i){
        $('copyLine').textContent=lines[i]
        Array.from($('modelChoice').children).forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)))
      }
      $('modelChoice').replaceChildren(...lines.map((_,i)=>{
        const b=document.createElement('button')
        b.textContent=i===0?'Suport':'Decor'
        b.onclick=()=>{
          chooseLine(i)
          try{localStorage.setItem(prefix+'model:'+d,String(i))}catch{}
          mira.prepare()
        }
        return b
      }))
      let selected=0
      try{if(lines.length>1&&localStorage.getItem(prefix+'model:'+d)==='1')selected=1}catch{}
      chooseLine(selected)
    }
  }
  function instruction(d,p){
    if(p===lessons[d].mathPage){
      if(d===0)return 'Scrie ambele calcule, unul sub altul. Pune rezultatul în loc de „?”.'
      return 'Scrie tot calculul. Înlocuiește fiecare „?” cu o cifră.'
    }
    if(p===lessons[d].mathPage+1)return 'Începe din stânga, pe primul rând.'
    return 'Scrie de mână pe rânduri.'
  }
  return {exercise,show,instruction}
})()

;(()=>{
  const pen=$('pen'),tracePen=$('tracePen')
  const switches=[pen,tracePen]
  let hold=null,penDown=false
  const touches=new Set()
  let lastTouch=null
  function setMode(locked){
    for(const box of switches){
      box.checked=locked
      box.parentElement.querySelector('span').textContent=locked?'Doar S Pen · ține 1 s pentru deget':'Activează S Pen'
    }
    controls()
  }
  for(const box of switches)box.onchange=()=>setMode(box.checked)
  function protectedArea(){
    const modal=document.querySelector('dialog[open]')
    if(modal)return modal===$('mentor')&&!$('letterPractice').hidden
    return !$('work').hidden
  }
  function block(e){
    if(e.cancelable)e.preventDefault()
    e.stopImmediatePropagation()
  }
  function cancelHold(){
    hold?.label.classList.remove('holding')
    hold=null
  }
  function start(e){
    lastTouch=null
    if(e.pointerType!=='touch'){
      if(e.pointerType==='pen')penDown=true
      cancelHold()
      return
    }
    if(!pen.checked||!protectedArea())return
    touches.add(e.pointerId)
    lastTouch={target:e.target,at:performance.now()}
    const label=e.target.closest('.penSwitch')
    cancelHold()
    if(label && touches.size===1 && !active && !penDown){
      hold={label,id:e.pointerId,x:e.clientX,y:e.clientY,start:performance.now()}
      label.classList.add('holding')
    }
    block(e)
  }
  function stop(e){
    if(e.pointerType==='pen')penDown=false
    if(!touches.delete(e.pointerId))return
    if(hold?.id===e.pointerId){
      if(e.type==='pointerup' && performance.now()-hold.start>=950)setMode(false)
      cancelHold()
    }
    lastTouch={target:e.target,at:performance.now()}
    block(e)
  }
  window.addEventListener('pointerdown',start,true)
  window.addEventListener('pointermove',e=>{
    if(!touches.has(e.pointerId))return
    if(hold?.id===e.pointerId && Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>14)cancelHold()
    block(e)
  },true)
  for(const name of ['pointerup','pointercancel'])window.addEventListener(name,stop,true)
  // Cancel native touch controls before a tap can open a select or synthesize a click.
  window.addEventListener('touchstart',e=>{
    if(touches.size && (active||e.target.closest('button,select,label,input,canvas,nav,footer')))block(e)
  },{capture:true,passive:false})
  for(const name of ['click','contextmenu'])window.addEventListener(name,e=>{
    if(e.type==='click' && switches.includes(e.target) && e.target.checked)return
    if(e.pointerType==='pen'||(!e.pointerType && e.type==='click' && e.detail===0))return
    const recent=lastTouch && performance.now()-lastTouch.at<800 && lastTouch.target===e.target
    if(recent || (pen.checked && protectedArea() && (e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents)))block(e)
  },true)
  window.addEventListener('blur',()=>{cancelHold();touches.clear();lastTouch=null;penDown=false})
  setMode(pen.checked)
})()
