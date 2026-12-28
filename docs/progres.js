'use strict'
const gameCoach=(()=>{
  function dateKey(date){
    return [date.getFullYear(),date.getMonth()+1,date.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
  }

  function result(label){
    const parts=String(label).match(/^(\d+)(?: ([+−]) (\d+))?$/)
    return parts?Number(parts[1])+(parts[2]==='−'?-1:1)*Number(parts[3]||0):NaN
  }
  function memoryMove(labels,positions,seen,remaining){
    const [first,second]=positions
    const mate=labels.findIndex((v,i)=>i!==first && result(v)===result(labels[first]))
    const known=seen.includes(mate)
    return {pozitii:positions,primaVazuta:seen.includes(first),aDouaVazuta:seen.includes(second),
      perecheVazuta:known,pozitiePereche:mate,cartiRamase:remaining,
      tip:remaining===2?'ultima pereche':mate<0?'necunoscut':known?'reamintire':'explorare'}
  }
  // Old boards had unique labels. Replay exposures in move order without changing the saved events.
  function memoryStats(moves){
    const boards=new Map()
    const counts={mutari:0,explorari:0,ultimePerechi:0,ocazii:0,reamintite:0,revederi:0}
    const ordered=[...moves].sort((a,b)=>a.numar-b.numar || a.incercare-b.incercare)
    for(const a of ordered){
      if(!Array.isArray(a.variante)||!Array.isArray(a.raspuns))continue
      const size=a.variante.length/2
      const number=Math.floor((a.numar-1)/size)+1
      if(!boards.has(number))boards.set(number,{tabla:number,mutari:0,vazute:[]})
      const board=boards.get(number)
      const pos=a.raspuns.map(label=>a.variante.indexOf(label))
      if(pos.length!==2 || pos.includes(-1))continue
      const remaining=2*(size-(a.numar-1)%size)
      const m=a.memorie || memoryMove(a.variante,pos,board.vazute,remaining)
      a.memorie=m
      board.mutari++
      counts.mutari++
      counts.revederi+=Number(m.primaVazuta)+Number(m.aDouaVazuta)
      board.vazute=[...new Set([...board.vazute,...pos])]
      if(m.tip==='ultima pereche')counts.ultimePerechi++
      if(m.tip==='explorare')counts.explorari++
      if(m.tip==='reamintire'){
        counts.ocazii++
        if(a.corect)counts.reamintite++
      }
    }
    return {...counts,table: [...boards.values()].map(b=>({tabla:b.tabla,mutari:b.mutari,cartiVazute:b.vazute.length}))}
  }
  function skill(a){
    if(a.abilitate)return a.abilitate
    if(a.nume==='Ritmul Dariei' && a.competenta==='șir numeric' && a.nivel>=2)return 'salturi alternate'
    if(a.activitate==='logică' && /elimină|nu este|în afară/i.test(a.cerinta))return 'excludere'
    if(a.nume==='Detectivul Mura' && a.nivel>=2)return 'excludere'
    return a.competenta||a.activitate
  }
  // Count each challenge once, even when it took several choices to solve.
  function profile(attempts){
    const groups=new Map()
    const retries=new Set()
    for(const a of attempts){
      if(a.reia || a.memorie)continue
      const id=a.partida?a.partida+'-'+a.numar:[dateKey(new Date(a.data)),a.zi,a.cerinta].join('|')
      if(a.corect===false)retries.add(id)
      if(!a.corect || !['joc','logică','antrenament'].includes(a.activitate))continue
      const name=skill(a)
      if(!groups.has(name))groups.set(name,new Map())
      groups.get(name).set(id,{...a,id})
    }
    const result={}
    for(const [name,rows] of groups){
      const recent=[...rows.values()].slice(-10)
      const independent=recent.filter(a=>!retries.has(a.id) && !(a.incercare>1) && !a.indicii).length
      const last=recent.at(-1)
      const level=last.nivelExercitiu||last.nivel||1
      const assisted=recent.length-independent
      result[name]={total:recent.length,independente:independent,nivel:level,
        plafon:assisted>=2?Math.max(1,level-Number(assisted>recent.length/2)):3}
    }
    return result
  }
  const bridgeSkills=['completare la 10','descompunere','trecere peste 10','scădere peste 10','calcul în două etape']
  function maxLevel(id){return id===15?5:[13,18].includes(id)?4:3}
  function total(id){return id===3?12:id===19?10:calm(id)?5:20}
  function cap(id,tier){return (id===15?[10,15,20,20,20]:[10,12,15,15])[tier-1]}

  // Compare local calendar days, including across daylight saving changes.
  function followups(attempts,now=new Date()){
    const day=date=>Date.parse(dateKey(new Date(date)))/86400000
    const today=day(now),groups=new Map()
    for(const a of attempts){
      if(a.activitate!=='joc' || !a.corect || a.memorie || a.reia)continue
      const name=skill(a)
      if(!groups.has(name))groups.set(name,new Set())
      groups.get(name).add(day(a.data))
    }
    const due=new Map()
    for(const [name,days] of groups){
      if(days.has(today))continue
      let start
      for(const d of [...days].sort((a,b)=>a-b)){
        if(start===undefined || d-start>7)start=d
      }
      const elapsed=today-start
      if([1,3,7].includes(elapsed))due.set(name,{dupaZile:elapsed,origine:new Date(start*86400000).toISOString().slice(0,10)})
    }
    return due
  }
  function route(id,tier,data,manual=false){
    // New games may revisit today's mistakes. The separate review still waits until tomorrow.
    const tomorrow=new Date()
    tomorrow.setDate(tomorrow.getDate()+1)
    const pending=review(data,tomorrow,true).reverse()
    const skills=data.subcompetente
    const plan=[],due=followups(data.incercari)
    const practiced=new Set()
    const targeted=['excludere','salturi alternate','plată','rest']
    for(let n=0;n<20;n++){
      const practice=n%5===2,bonus=n%10===9
      const type=practice?'consolidare':bonus?'bonus':'nou'
      let name,template
      if(id===13)name='excludere'
      if(id===12){
        name=targeted[n%4]
        if(practice){
          const weak=pending.find(q=>targeted.includes(skill(q.source)) && !practiced.has(q.id))
          if(weak)name=skill(weak.source)
          template=4*Math.floor(n/4)+targeted.indexOf(name)
        }
      }
      function category(level){
        if(id===15)return bridgeSkills[level-1]
        if(id===16)return 'problemă în cuvinte'
        if(id===17)return 'ordine logică'
        if(id===18)return 'memorie secvențială'
        if(id===0)return 'perechi'
        if(id===1)return n%2?(level>1?'salturi alternate':'șir numeric'):'model vizual'
        if(id===2)return level>1?'plată cu monede limitate':'plată'
        if(id===4)return ['rest','buget','economisire'][level-1]
        if(id===5)return level>1 || n%3===0?'excludere':'deducție'
        if(id===6)return ['calcul','număr lipsă','două operații'][level-1]
        if(id===8)return ['șir crescător','șir descrescător','orientare'][level-1]
        return name
      }
      const focus=id===2 && practice && skills['plată']?.plafon===1?'plată':category(tier)
      const max=maxLevel(id)
      const base=manual || id>=13?tier:Math.min(tier,skills[focus]?.plafon||3)
      const difficulty=bonus && id!==15?Math.min(max,base+1):base
      name=category(difficulty)
      const item=practice && pending.find(q=>skill(q.source)===name && !practiced.has(q.id))
      const step={name,difficulty,type}
      if(due.has(name)){
        step.revenire=due.get(name)
        due.delete(name)
      }
      if(template!==undefined)step.template=template
      if(item){
        practiced.add(item.id)
        step.source=item.id
        step.avoid=item.source.cerinta
      }
      plan.push(step)
    }
    return plan
  }
  function analyse(sessions,attempts){
    const byId=new Map(),levels={},recent=new Map()
    for(const a of attempts){
      if(a.activitate!=='joc' || !a.partida)continue
      if(!byId.has(a.partida))byId.set(a.partida,[])
      byId.get(a.partida).push(a)
    }
    for(const p of sessions){
      p.stare=p.finalizat?'terminată':p.stare || (p.index?'în curs':'deschisă')
      if(calm(p.mode) || p.mode===3)continue
      const moves=byId.get(p.partida)||[]
      if(p.mode===7)p.evaluareMemorie=memoryStats(moves)
      if(p.mode!==7){
        const successes=moves.filter(a=>a.corect)
        const block=items=>({rezolvate:items.length,dinPrima:items.filter(a=>a.incercare===1).length,
          independente:items.filter(a=>a.incercare===1 && !a.indicii).length})
        p.comparatie={inceput:block(successes.filter(a=>a.numar<=5)),final:block(successes.filter(a=>a.numar>p.total-5)),
          distincte:new Set(successes.map(a=>a.combinatie||a.cerinta)).size}
      }
      if(!p.finalizat || p.index!==p.total)continue
      const solved=new Set(moves.filter(a=>a.corect).map(a=>a.numar))
      if(solved.size!==p.total)continue
      const current=p.nivel??1
      let vote=0
      if(p.mode===7){
        const {ocazii,reamintite}=p.evaluareMemorie
        if(ocazii>=5){
          if(reamintite/ocazii>=0.8)vote=1
          else if(reamintite/ocazii<0.5)vote=-1
        }
      }else{
        const retried=new Set(moves.filter(a=>!a.corect || a.incercare>1).map(a=>a.numar))
        const helped=new Set(moves.filter(a=>a.indicii>0).map(a=>a.numar))
        const first=p.total-retried.size
        const independent=p.total-new Set([...retried,...helped]).size
        p.evaluare={dinPrima:first,faraAjutor:independent}
        if(first>=18 && independent>=17)vote=1
        else if(first<14 || independent<12)vote=-1
      }
      const key=p.mode+'-'+current
      const votes=[...(recent.get(key)||[]),vote].slice(-3)
      recent.set(key,votes)
      // Two matching results at the same level are required for a change.
      const change=vote && votes.filter(v=>v===vote).length>=2?vote:0
      p.partideComparate=votes.length
      p.nivelRecomandat=Math.max(1,Math.min(maxLevel(p.mode),current+change))
      levels[p.mode]=p.nivelRecomandat
    }
    return levels
  }
  function error(a){
    return a.corect===false && (!a.memorie || a.memorie.tip==='reamintire') && !(a.nume==='Memoria unicornilor'&&!a.memorie)
  }
  function review(data,now=new Date(),integrated=false){
    const today=dateKey(now)
    const sessions=new Map(data.partide.map(p=>[p.partida,p]))
    const queue=new Map(),done=new Set(),counts=new Map()
    for(const a of data.incercari){
      if(a.consolidare && a.corect && a.incercare===1 && !a.indicii)done.add(a.consolidare)
      if(a.reia){
        if(a.corect)done.add(a.reia)
        counts.set(a.reia,(counts.get(a.reia)||0)+1)
        continue
      }
      const date=dateKey(new Date(a.data))
      if(!error(a)||date>=today)continue
      if(!['joc','antrenament','calcul','calcul suplimentar','logică','educație financiară','citire'].includes(a.activitate))continue
      const p=sessions.get(a.partida)
      const mode=p?.mode
      if((mode>=15 && !integrated) || calm(mode) || (a.partida && !p))continue
      const id=JSON.stringify([date,a.nume||a.activitate,a.cerinta,a.asteptat,mode===7?a.raspuns[0]:null])
      if(queue.has(id) || (a.deEliminat && a.deEliminat.length>1))continue
      const options=a.variante||[a.raspuns,a.asteptat]
      if(!Array.isArray(options)||options.length<2)continue
      const item={id,mode,source:a,options:[...options]}
      if(mode===7){
        item.location=a.memorie.pozitiePereche
        if(!(item.location>=0 && item.location<options.length))continue
      }else if(mode!==0 && mode!==2 && !(integrated && mode>=15) && !options.includes(a.asteptat))continue
      queue.set(id,item)
    }
    return [...queue.values()].filter(item=>!done.has(item.id)).map(item=>({...item,tries:counts.get(item.id)||0}))
  }
  function calm(id){return (id>=9 && id<=11) || id===14 || id===19}
  return {bridgeSkills,maxLevel,total,cap,dateKey,analyse,review,error,memoryMove,profile,route,calm}
})()
