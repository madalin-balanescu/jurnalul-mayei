'use strict'
const gameCoach=(()=>{
  function dateKey(date){
    return [date.getFullYear(),date.getMonth()+1,date.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
  }
  function yesterday(now){
    return dateKey(new Date(now.getFullYear(),now.getMonth(),now.getDate()-1))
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
  function analyse(sessions,attempts){
    const byId=new Map(),levels={}
    for(const a of attempts){
      if(a.activitate!=='joc' || !a.partida)continue
      if(!byId.has(a.partida))byId.set(a.partida,[])
      byId.get(a.partida).push(a)
    }
    for(const p of sessions){
      if(p.mode>=9 || p.mode===3)continue
      const moves=byId.get(p.partida)||[]
      if(p.mode===7)p.evaluareMemorie=memoryStats(moves)
      if(!p.finalizat || p.index!==p.total)continue
      const solved=new Set(moves.filter(a=>a.corect).map(a=>a.numar))
      if(solved.size!==p.total)continue
      const current=p.nivel??1
      let next=current
      if(p.mode===7){
        const {ocazii,reamintite}=p.evaluareMemorie
        if(ocazii>=5){
          if(reamintite/ocazii>=0.8)next++
          else if(reamintite/ocazii<0.5)next--
        }
      }else{
        const retried=new Set(moves.filter(a=>!a.corect || a.incercare>1).map(a=>a.numar))
        const helped=new Set(moves.filter(a=>a.indicii>0).map(a=>a.numar))
        const first=p.total-retried.size
        const independent=p.total-new Set([...retried,...helped]).size
        p.evaluare={dinPrima:first,faraAjutor:independent}
        if(first>=18 && independent>=17)next++
        else if(first<14 || independent<12)next--
      }
      p.nivelRecomandat=Math.max(1,Math.min(3,next))
      levels[p.mode]=p.nivelRecomandat
    }
    return levels
  }
  function error(a){
    return a.corect===false && (!a.memorie || a.memorie.tip==='reamintire') && !(a.nume==='Memoria unicornilor'&&!a.memorie)
  }
  function review(data,now=new Date()){
    const date=yesterday(now)
    const sessions=new Map(data.partide.map(p=>[p.partida,p]))
    const queue=new Map(),done=new Set(),counts=new Map()
    for(const a of data.incercari){
      if(a.reia){
        if(a.corect)done.add(a.reia)
        counts.set(a.reia,(counts.get(a.reia)||0)+1)
        continue
      }
      if(!error(a)||dateKey(new Date(a.data))!==date)continue
      if(!['joc','antrenament','calcul','calcul suplimentar','logică','educație financiară','citire'].includes(a.activitate))continue
      const p=sessions.get(a.partida)
      const mode=p?.mode
      if(mode>=9 || (a.partida && !p))continue
      const id=JSON.stringify([date,a.nume||a.activitate,a.cerinta,a.asteptat,mode===7?a.raspuns[0]:null])
      if(queue.has(id))continue
      const options=a.variante||[a.raspuns,a.asteptat]
      if(!Array.isArray(options)||options.length<2)continue
      const item={id,mode,source:a,options:[...options]}
      if(mode===7){
        item.location=a.memorie.pozitiePereche
        if(!(item.location>=0 && item.location<options.length))continue
      }else if(mode!==0 && mode!==2 && !options.includes(a.asteptat))continue
      queue.set(id,item)
    }
    return [...queue.values()].filter(item=>!done.has(item.id)).map(item=>({...item,tries:counts.get(item.id)||0}))
  }
  return {dateKey,analyse,review,error,memoryMove}
})()
