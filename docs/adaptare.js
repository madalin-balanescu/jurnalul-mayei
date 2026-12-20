'use strict'
const tutor=(()=>{
  const skills=['plus','minus','order','gap','story','order','gap','plus','story','chain']
  const first=[
    ['plus','minus','order','gap','story','order','gap','plus','story','chain'],
    ['plus','minus','order','gap','story','order','plus','story','order','chain'],
    ['minus','plus','order','gap','story','order','plus','minus','story','chain']
  ]
  const labels={plus:'adunări',minus:'scăderi',order:'ordinea numerelor',gap:'numărul lipsă',story:'probleme',chain:'calcule în doi pași'}
  const cache=new Map()
  function get(k){
    if(cache.has(k))return cache.get(k)
    try{return JSON.parse(localStorage.getItem('maya30:program:1:'+k))}catch{return null}
  }
  function put(k,v){
    cache.set(k,v)
    try{localStorage.setItem('maya30:program:1:'+k,JSON.stringify(v))}catch{}
  }
  function record(d,kind,success,slot){
    if(slot!==undefined){
      const tries=get('tries:'+d)||{}
      const id=kind+slot
      if(tries[id]!==true) tries[id]=success && tries[id]===undefined?true:success?'corrected':false
      put('tries:'+d,tries)
    }
    const history=get('day:'+d)||{}
    // One result per skill and day. A correction does not erase the first attempt.
    history[kind]=history[kind]===false?false:success
    put('day:'+d,history)
  }
  function needs(d){
    const scores={}
    for(let i=0;i<d;i++){
      const entries=get('day:'+i)||{}
      if(i<3){
        try{
          const old=JSON.parse(localStorage.getItem('maya30:exercitii:1:'+i))
          if(!get('plan:'+i)) for(const slot of old?.missed||[]) entries[first[i][slot]]=false
        }catch{}
      }
      for(const [skill,ok] of Object.entries(entries)){
        const n=scores[skill]||0
        scores[skill]=ok?Math.max(0,n-1):Math.min(4,n+2)
      }
    }
    return Object.keys(scores).filter(k=>scores[k]>0).sort((a,b)=>scores[b]-scores[a])
  }
  function level(d){return d<7?0:d<13?1:d<20?2:d<25?3:4}
  function make(d,slot,kind,stage,offset=0){
    const seed=17*(d+1)+7*slot+offset+slot*d*2
    const cap=[10,12,16,20,20][stage]
    const total=stage===0?5+seed%6:stage===1?9+seed%4:stage===2?12+seed%5:11+seed%10
    let b=1+(seed*5+slot+d)%Math.min(9,total-1)
    if(stage===2) b=1+seed%(total-10)
    if(stage>=3 && total<19) b=total-9+seed%(19-total)
    const a=total-b
    let q,answer,hint,choices
    if(kind==='plus'){
      q=a+' + '+b+' = ?';answer=total
      hint=a<10 && total>10?'Ajungi la 10 dacă adaugi '+(10-a)+'. Apoi adună ce rămâne.':'Începe de la '+a+' și numără încă '+b+'.'
    }else if(kind==='minus'){
      q=total+' − '+b+' = ?';answer=a
      hint='Numără înapoi cu '+b+' de la '+total+'. Verifică prin adunare.'
    }else if(kind==='order'){
      const step=1+(seed%Math.min(4,stage+2))
      const start=seed%(cap-3*step+1)
      const list=[0,1,2,3].map(i=>start+i*step)
      if((d+slot)%2)list.reverse()
      answer=list[2];list[2]='?'
      q=list.join(',  ')
      hint='Compară primele două numere. Cu cât se schimbă fiecare număr?'
    }else if(kind==='gap'){
      const sub=seed%2===0
      q=sub?total+' − ? = '+a:a+' + ? = '+total;answer=b
      hint='Numără pașii de la '+a+' până la '+total+'.'
    }else if(kind==='story'){
      const [item,verb]=[['stele','lipește'],['bilete','împarte'],['flori','oferă'],['cuburi','folosește'],['plicuri','trimite']][seed%5]
      const sub=seed%2===1
      q=sub?'Mira are '+total+' '+item+'. Ea '+verb+' '+b+'. Câte îi rămân?':'Daria are '+a+' '+item+'. Mai primește '+b+'. Câte are acum?'
      if(!sub && a===1) q='Daria are '+b+' '+item+'. Mai primește unul. Câte are acum?'
      q=q.replace('20 '+item,'20 de '+item).replace('unul.',item==='stele'||item==='flori'?'una.':'unul.')
      answer=sub?a:total
      hint=sub?'Scade ce a folosit Mira din ce avea la început.':'Pune cele două grupe împreună.'
    }else{
      const c=1+(seed+slot)%Math.min(6,total-1)
      q=a+' + '+b+' − '+c+' = ?';answer=total-c
      hint='Începe cu '+a+' + '+b+'. Apoi scade '+c+'.'
      if(stage===4 && seed%2){
        q='Sunt '+a+' copii. Vin '+b+' și pleacă '+c+'. Câți copii rămân?'
        q=q.replace('Sunt 1 copii.', 'Este un copil.')
      }
    }
    const pool=[answer]
    for(let i=1;pool.length<4;i++){
      for(const n of [answer+i,answer-i]) if(n>=0 && n<=cap && pool.length<4) pool.push(n)
    }
    choices=pool.slice(1)
    if(seed%2)choices.reverse()
    choices.splice((seed+Math.floor(seed/4))%4,0,answer)
    return [q,choices,answer,hint,kind]
  }
  function plan(d){
    const saved=get('plan:'+d)
    if(Array.isArray(saved) && saved.length===10 && saved.every(row=>Array.isArray(row)&&row[1]?.includes(row[2]))) return saved
    const weak=needs(d).filter(k=>labels[k]).slice(0,3)
    const base=level(d)
    const chosen=[]
    const adapted=[0,3,6]
    for(let i=0;i<10;i++){
      const review=weak[adapted.indexOf(i)]
      const kind=review||first[d]?.[i]||skills[i]
      let row
      if(!review && first[d]) row=[...rounds[d][i],kind]
      else{
        const stage=review?Math.max(0,base-1):base
        for(let attempt=0;attempt<80;attempt++){
          row=make(d,i,kind,stage,attempt)
          if(!chosen.some(r=>r[0]===row[0]) && !rounds[d]?.some(r=>r[0]===row[0])) break
        }
        if(review)row.push(true)
      }
      chosen.push(row)
    }
    return chosen
  }
  function start(d,rows){
    if(!get('plan:'+d))put('plan:'+d,rows)
  }
  function extras(d,set){
    const base=plan(d)
    const used=new Set(base.map(r=>r[0]))
    const rows=[]
    for(let i=0;i<10;i++){
      const skill=skills[(i+d)%skills.length]
      for(let j=0;j<120;j++){
        const row=make(d,10+i,skill,level(d),j)
        if(used.has(row[0]))continue
        used.add(row[0])
        rows.push(row)
        break
      }
    }
    return rows.slice(set*5,set*5+5)
  }
  function levelName(n,total){
    const percent=n*100/total
    return percent>=90?'Foarte bine':percent>=70?'Bine':percent>=50?'În progres':'Cu sprijin'
  }
  function report(d,score){
    const tries=get('tries:'+d)||{}
    const keys=['read0','read1','logic0','logic1','logic2']
    if(score===null || !keys.every(k=>tries[k]))return ''
    const n=score+keys.filter(k=>tries[k]===true).length
    return 'Lecția de azi · '+levelName(n,15)+'! Ai rezolvat '+n+' din 15 din prima.'+(n<15?' Ai reușit și la restul după indicii.':'')
  }
  function advice(d){
    const history=get('day:'+d)||{}
    const letter=Object.keys(history).find(k=>k.startsWith('letter:')&&!history[k])
    if(letter)return 'Mai trasează încet litera „'+letter.slice(7)+'”.'
    if(history.read===false)return 'Recitește biletul și caută indiciul care te-a ajutat.'
    if(history.logic===false)return 'Spune regula cu voce tare înainte să alegi.'
    const focus=Object.keys(labels).find(k=>history[k]===false)
    if(focus)return 'Mai încercăm împreună câteva exerciții de '+labels[focus]+'.'
    return 'Arată-i cuiva cum ai găsit un răspuns.'
  }
  return {record,needs,level,plan,start,labels,make,extras,advice,get,put,report,levelName}
})()
