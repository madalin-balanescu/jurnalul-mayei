'use strict'
const reports=(()=>{
  // Each browser owns only its own summaries. Attempts are independent events.
  const logKey='maya30:incercare:'
  const reviewKey='maya30:recap:1:'
  const playKey='maya30:partida:1:'
  const completedKey='maya30:final:1:'
  const sourceKey=prefix+'device'
  let incoming={},connected=false
  const allowed=new Set(['observatii','lume','feedback','rezultat','incercare','test','partida','recapitulare'])
  const read=k=>JSON.parse(localStorage.getItem(k)||'null')
  function source(){
    let id=localStorage.getItem(sourceKey)
    if(!id){
      id=crypto.randomUUID()
      localStorage.setItem(sourceKey,id)
    }
    return id
  }
  function changed(){
    window.dispatchEvent(new Event('journalchange'))
    if($('album').open)opinions.count()
  }
  function track(d,activity,question,choice,answer,correct,details={}){
    try{
      const data={zi:d+1,lectie:lessons[d].title,data:new Date().toISOString(),
        activitate:activity,cerinta:question,raspuns:choice,asteptat:answer,corect:correct,...details}
      localStorage.setItem(logKey+crypto.randomUUID(),JSON.stringify(data))
      changed()
    }catch{statusMessage('Încercarea nu a putut fi salvată pe dispozitiv.',true)}
  }
  function reviewEvent(d,actiune,details){
    try{
      const data={zi:d+1,data:new Date().toISOString(),actiune,...details}
      localStorage.setItem(reviewKey+crypto.randomUUID(),JSON.stringify(data))
      changed()
    }catch{statusMessage('Nu am putut salva starea recapitulării.',true)}
  }
  function quiz(state,rows){
    if(!state || !Array.isArray(state.missed))return null
    const solved=state.index+Number(!!state.solved)
    return {
      total:rows.length,rezolvate:solved,finalizat:state.index===rows.length,
      corecteDinPrima:solved-state.missed.filter(i=>i<solved).length,
      greseli:state.missed.filter(i=>rows[i]).map(i=>({
        numar:i+1,cerinta:rows[i][0],asteptat:rows[i][2],competenta:rows[i][4],corectata:i<solved
      }))
    }
  }
  function finish(d,state,rows,bonus,reviewing){
    const value={zi:d+1,lectie:lessons[d].title,data:new Date().toISOString(),
      tip:reviewing?'recapitulare':bonus===null?'calcul':'calcul suplimentar',
      set:bonus===null?null:bonus+1,...quiz(state,rows)}
    if(value.tip==='calcul')value.calificativ=tutor.levelName(value.corecteDinPrima,rows.length)
    try{
      localStorage.setItem(completedKey+crypto.randomUUID(),JSON.stringify(value))
      changed()
    }catch{statusMessage('Nu am putut păstra rezultatul în istoricul testelor.',true)}
  }
  function summary(d){
    const state=read('maya30:exercitii:1:'+d)
    const skills=tutor.get('day:'+d)
    const tries=tutor.get('tries:'+d)
    const best=tutor.get('best:'+d)??(state?.index===10?10-state.missed.length:null)
    const bonuses=[]
    for(let i=0;i<2;i++){
      const extra=tutor.get('bonus:'+d+':'+i)
      if(extra)bonuses.push({set:i+1,...quiz(extra,tutor.extras(d,i))})
    }
    if(!state&&!skills&&!tries&&best===null&&!bonuses.length)return null
    return {zi:d+1,lectie:lessons[d].title,test:state?quiz(state,tutor.plan(d)):null,
      celMaiBunCalculDin10:best,calificativCalcul:best===null?null:tutor.levelName(best,10),
      raportLectie:tutor.report(d,best)||null,seturiSuplimentare:bonuses,
      dificultati:Object.keys(skills||{}).filter(k=>skills[k]===false),
      exercitii:Object.entries(tries||{}).map(([id,result])=>({id,rezultat:result===true?'din prima':result==='corrected'?'corectat':'de reluat'}))}
  }
  function savePlay(value){
    try{
      localStorage.setItem(playKey+value.partida,JSON.stringify(value))
      changed()
    }catch{statusMessage('Nu am putut salva progresul jocului. Verifică spațiul liber.',true)}
  }
  function local(includeObservations=false){
    const out={},id=source()
    const world=read('maya30:lume:1')
    if(world)out['w-'+id]={tip:'lume',value:world}
    const history=read('maya30:pareri:1')||[]
    history.forEach((value,i)=>{out['f-'+id+'-'+i]={tip:'feedback',value}})
    for(let d=0;d<30;d++){
      const value=summary(d)
      if(value)out['r-'+id+'-'+d]={tip:'rezultat',value}
    }
    for(const k of Object.keys(localStorage)){
      if(includeObservations && typeof observations!=='undefined' && k.startsWith(observations.prefix)){
        try{
          const value=read(k)
          if(observations.valid(value))out['o-'+id+'-'+k.slice(observations.prefix.length)]={tip:'observatii',value}
        }catch{}
      }else if(k.startsWith(reviewKey)){
        const value=read(k)
        if(value)out['c-'+k.slice(reviewKey.length)]={tip:'recapitulare',value}
      }else if(k.startsWith(playKey)){
        const value=read(k)
        if(value)out['p-'+id+'-'+k.slice(playKey.length)]={tip:'partida',value}
      }else if(k.startsWith(completedKey)){
        const value=read(k)
        if(value)out['t-'+k.slice(completedKey.length)]={tip:'test',value}
      }else if(k.startsWith(logKey)){
        const value=read(k)
        if(value)out['i-'+k.slice(logKey.length)]={tip:'incercare',value}
      }
    }
    return out
  }
  function patch(snapshot){
    const diff={}
    for(const [key,record] of Object.entries(local(true))){
      if(record.tip==='observatii' && snapshot[key]){
        try{
          const old=JSON.parse(snapshot[key].value).value
          if(old.date>record.value.date || (old.date===record.value.date && old.events.length>record.value.events.length))continue
        }catch{}
      }
      const encoded=JSON.stringify(record)
      if(snapshot[key]?.value!==encoded)diff[key]=encoded
    }
    return diff
  }
  function receive(snapshot,online){
    incoming={}
    connected=online
    for(const [key,row] of Object.entries(snapshot||{})){
      try{
        const item=JSON.parse(row.value)
        if(allowed.has(item.tip)&&Number.isInteger(item.value?.zi)&&item.value.zi>0)incoming[key]=item
      }catch{}
    }
    if(typeof parentJournal!=='undefined')parentJournal.connection(online)
    if(online && typeof mayaWorld!=='undefined'){
      mayaWorld.restore(Object.values(incoming).filter(r=>r.tip==='lume').map(r=>r.value))
    }
    const games=Object.values(incoming).filter(r=>r.tip==='partida').map(r=>r.value)
    if(typeof playRoom!=='undefined')playRoom.restore(online?games:[],online)
    if($('album').open)opinions.count()
  }
  function observationReport(){
    const records={...incoming}
    for(const [key,row] of Object.entries(local(true))){
      if(row.tip!=='observatii')continue
      const old=records[key]?.value
      if(!observations.valid(old)||old.date<row.value.date||
        (old.date===row.value.date && old.events.length<=row.value.events.length))records[key]=row
    }
    return observations.analyse(Object.values(records).filter(r=>r.tip==='observatii').map(r=>r.value))
  }
  function exportData(includeMemory=true){
    const rows=Object.values({...incoming,...local()})
    const list=type=>rows.filter(r=>r.tip===type).map(r=>r.value)
    const byDate=(a,b)=>String(a.data).localeCompare(String(b.data))
    const games=list('partida')
    const attempts=list('incercare').map(a=>({...a})).sort(byDate)
    const sessions=games.length?playRoom.latest(games).map(p=>({...p})).sort(byDate):[]
    const coach=typeof gameCoach==='undefined'?null:gameCoach
    const niveluri=coach?coach.analyse(sessions,attempts):{}
    return {versiune:3,exportat:new Date().toISOString(),sursa:connected?'Firebase și acest browser':'Date disponibile local',
      ...(includeMemory && typeof inkMemory!=='undefined'?{memoriaMirei:inkMemory.exportData()}:{}),
      raspunsuri:list('feedback').sort(byDate),rezultate:list('rezultat').sort((a,b)=>a.zi-b.zi),
      lume:list('lume').sort(byDate).at(-1),partide:sessions,niveluri,subcompetente:coach?coach.profile(attempts):{},
      recapitulari:list('recapitulare').sort(byDate),
      testeFinalizate:list('test').sort(byDate),incercari:attempts,greseli:attempts.filter(a=>coach?coach.error(a):a.corect===false)}
  }
  return {patch,receive,observationReport,reviewEvent,savePlay,track,finish,changed,exportData}
})()
