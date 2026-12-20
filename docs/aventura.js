'use strict'
const adventure = (() => {
  const captions = [
    'Scena s-a prăbușit. Ce o poate ține în picioare?',
    'Mira s-a împiedicat. Ajut-o să țină ritmul!',
    'Luma, unicornul de pe cortină, a lăsat un bilet.'
  ]
  let bonus=null
  let current, state, questions, reviewing=false
  const memory = new Map()
  const keyFor = d => 'maya30:exercitii:1:'+d
  const fresh = () => ({index:0,wrong:[],missed:[],solved:false})
  function load(d){
    if(memory.has(d)) return memory.get(d)
    try{
      const data=JSON.parse(localStorage.getItem(keyFor(d)))
      if(data && Number.isInteger(data.index) && data.index>=0 && data.index<=questions.length &&
        typeof data.solved==='boolean' && [data.wrong,data.missed].every(a=>Array.isArray(a) && a.every(Number.isInteger)) && data.missed.every(i=>i>=0 && i<questions.length)) return data
    }catch{}
    return fresh()
  }
  function storeRound(){
    if(reviewing) return
    if(bonus!==null){
      tutor.put('bonus:'+current+':'+bonus,state)
      return
    }
    if(state.index===10)tutor.put('best:'+current,Math.max(tutor.get('best:'+current)||0,10-state.missed.length))
    memory.set(current,state)
    try{localStorage.setItem(keyFor(current),JSON.stringify(state))}
    catch{$('quizSave').textContent='Poți continua. Progresul rămâne doar până închizi pagina.'}
    badge()
  }
  function badge(){
    $('mathCount').textContent=state.index===questions.length?'Văd rezultatul':'6 min · '+state.index+' din '+questions.length
    $('practice').textContent=state.index===questions.length?'Rezultatul meu':'Test de calcul · '+state.index+'/'+questions.length
  }
  function pageChanged(d,reading){
    reviewing=false
    bonus=null
    current=d
    questions=d<30?tutor.plan(d):null
    $('practice').hidden=!questions
    $('mathCount').textContent='Calcul în jurnal'
    $('story').hidden=!reading || !questions
    $('reading').classList.toggle('illustrated',!!questions)
    if(!questions) return
    state=load(d)
    badge()
    if(!reading) return
    $('storyTitle').textContent=lessons[d].title
    $('sceneText').textContent=captions[d]||'Citește biletul. Ajută fetele să pregătească spectacolul.'
    $('poster').style.backgroundImage='url("'+artFile(d%3+1)+'")'
    $('poster').style.backgroundPosition=['left top','right top','right bottom'][d%3]

  }
  function nextSet(d){
    return [0,1].find(i=>tutor.get('bonus:'+d+':'+i)?.index!==5)
  }
  function grade(s){
    const n=10-s.missed.length
    const label=tutor.levelName(n,10)
    return 'Calcul · '+label+'! '+n+' din 10 corecte din prima încercare. '+(n===10?'Ai lucrat atent.':'Ai revenit și ai corectat '+(10-n)+'.')
  }
  function report(d){
    const main=load(d)
    const best=tutor.get('best:'+d)??(main.index===10?10-main.missed.length:null)
    const summary=tutor.report(d,best)||(best!==null?'Calcul · '+tutor.levelName(best,10)+'! Cel mai bun rezultat al tău este '+best+' din 10.':'Ai încheiat pagina de jurnal.')
    $('report').textContent=summary+' '+tutor.advice(d)
    $('morePractice').hidden=d>=30 || main.index!==10 || nextSet(d)===undefined
  }
  function startBonus(){
    bonus=nextSet(current)
    if(bonus===undefined){bonus=null;return}
    reviewing=false
    questions=tutor.extras(current,bonus)
    state=tutor.get('bonus:'+current+':'+bonus)||fresh()
    $('quizDay').textContent='Mira · Set opțional '+(bonus+1)+' din 2'
    drawRound()
    if(!$('quiz').open)$('quiz').showModal()
    $('problem').focus()
  }
  $('bonus').onclick=startBonus
  $('morePractice').onclick=()=>{$('reward').close();startBonus()}
  function drawRound(){
    const total=questions.length, done=state.index===total
    $('meter').max=total
    $('meter').value=state.index+Number(state.solved)
    $('roundNumber').textContent=done?'Test încheiat':'Exercițiul '+(state.index+1)+' din '+total
    $('choices').replaceChildren()
    $('feedback').textContent=''
    $('quiz').classList.toggle('won',done || state.solved)
    $('advance').hidden=!done && !state.solved
    const extra=bonus!==null
    if(!done && questions[state.index][5]) $('roundNumber').textContent+=' · Mai exersăm '+tutor.labels[questions[state.index][4]]
    $('bonus').hidden=!done || reviewing || nextSet(current)===undefined
    $('bonus').textContent='Încă 5 calcule · opțional'
    $('again').hidden=!done || reviewing || extra
    $('retryMissed').hidden=!done || reviewing || extra || !state.missed.length
    $('skipRound').hidden=done
    $('skipRound').textContent=extra?'Iau o pauză':'Continuă în jurnal'
    $('problem').textContent=done?(reviewing?'Ai terminat recapitularea!':'Ai rezolvat toate cele '+total+' exerciții!'):questions[state.index][0]
    $('advance').textContent=done?(extra?'Iau o pauză':'În jurnal →'):state.index===total-1?'Văd rezultatul':'Mai departe →'
    if(done){
      $('feedback').textContent=extra?'Ai terminat încă 5 calcule! Întinde brațele și odihnește-ți ochii.':!reviewing?grade(state)+' '+tutor.advice(current):(total-state.missed.length)+' din '+total+' corecte din prima încercare.'
    }else{
      const [,options,answer,hint]=questions[state.index]
      options.forEach((value,i)=>{
        const b=document.createElement('button')
        b.textContent=value
        b.disabled=state.solved || state.wrong.includes(i)
        if(state.wrong.includes(i)) b.className='avoid'
        if(state.solved && value===answer) b.className='right'
        b.onclick=()=>{
          if(state.solved || b.disabled) return
          if(!reviewing && bonus===null)tutor.record(current,questions[state.index][4],value===answer)
          if(value===answer) state.solved=true
          else{
            state.wrong.push(i)
            if(!state.missed.includes(state.index)) state.missed.push(state.index)
          }
          storeRound()
          drawRound()
          const target=state.solved?$('advance'):$('choices').querySelector('button:enabled')
          target?.focus({preventScroll:true})
        }
        $('choices').append(b)
      })
      $('feedback').textContent=state.solved?'Corect! '+answer:state.wrong.length?hint:'Alege un răspuns.'
    }
  }
  function open(){
    if(!questions || active || !save()) return
    reviewing=false
    bonus=null
    questions=tutor.plan(current)
    tutor.start(current,questions)
    state=load(current)
    $('quizDay').textContent='Ziua '+(current+1)+' · '+lessons[current].title
    $('quizFace').style.backgroundImage='url("'+artFile(current%3+1)+'")'
    $('quizFace').style.backgroundPosition=['right bottom','right top','right bottom'][current%3]
    drawRound()
    $('quiz').showModal()
    $('problem').focus()
  }
  function journal(){
    $('quiz').close()
    openPage(current,lessons[current].mathPage)
  }
  $('practice').onclick=open
  $('closeQuiz').onclick=()=>$('quiz').close()
  $('skipRound').onclick=()=>bonus!==null?$('quiz').close():journal()
  $('retryMissed').onclick=()=>{
    reviewing=true
    questions=state.missed.map(index=>tutor.plan(current)[index])
    state=fresh()
    $('quizDay').textContent='Mai încerc o dată cu Mira'
    drawRound()
    $('problem').focus()
  }
  $('quiz').onclose=()=>{
    if($('quiz').open || (!reviewing && bonus===null)) return
    bonus=null
    reviewing=false
    questions=tutor.plan(current)
    state=load(current)
  }
  $('again').onclick=()=>{
    state=fresh()
    storeRound()
    drawRound()
    $('problem').focus()
  }
  $('advance').onclick=()=>{
    if(state.index===questions.length) return bonus!==null?$('quiz').close():journal()
    if(!state.solved) return
    state.index++
    state.wrong=[]
    state.solved=false
    storeRound()
    drawRound()
    $('problem').focus()
  }
  return {report,pageChanged,afterReading(){
    if(!questions || state.index===questions.length) return false
    open()
    return true
  }}
})()
