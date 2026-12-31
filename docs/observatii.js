'use strict'
const observations=(()=>{
  const prefix='maya30:observatii:1:'
  const calendar=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
  const shift=(d,n)=>calendar(new Date(d.getFullYear(),d.getMonth(),d.getDate()+n))
  const slot=date=>Date.parse(date)/86400000%60
  const limit=600
  let room='',last=null,game='',paused=false,mode=''
  function write(time,event,ms=0){
    const date=calendar(new Date(time)),key=prefix+slot(date)
    try{
      let row=JSON.parse(localStorage.getItem(key)||'null')
      if(!row || row.date!==date)row={zi:day+1,date,events:[],active:{}}
      if(ms){
        row.active[room]=(row.active[room]||0)+ms
        if(mode){
          row.modes??={}
          row.modes[mode]=(row.modes[mode]||0)+ms
        }
      }
      if(event){
        if(row.events.length<limit)row.events.push([time,room,...event])
        else row.partial=true
      }
      localStorage.setItem(key,JSON.stringify(row))
      reports.changed()
    }catch{
      statusMessage('Jurnalul de observație este incomplet. Verifică spațiul liber.',true)
    }
  }
  function tick(stop=false){
    const now=Date.now()
    if(room && last!==null && now>last){
      const end=Math.min(now,last+30000)
      const d=new Date(last)
      const midnight=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1).getTime()
      write(last,null,Math.min(end,midnight)-last)
      if(end>midnight)write(midnight,null,end-midnight)
    }
    last=stop || document.hidden || !room?null:now
  }
  function note(type,value='',id=''){
    if(room)write(Date.now(),[type,value,id])
  }
  function enter(name,reason='',id=''){
    tick(true)
    mode=''
    room=name
    last=document.hidden?null:Date.now()
    note('Intrare',reason,id)
  }
  function activity(name){
    tick()
    mode=name
  }
  function leave(){
    if(!room)return
    tick(true)
    note('Ieșire')
    room=game=mode=''
  }
  function play(name,resume,id){
    game=name
    enter('Jocuri',name,id)
    mode=name
    if(resume)note('Joc reluat',name,id)
  }
  function endGame(){
    if(game)leave()
  }
  function bind(){
    for(const id of ['mayaWorld','playRoom']){
      const el=$(id)
      el.addEventListener('close',()=>{if((id==='playRoom')===!!game)leave()})
      for(const type of ['pointerdown','pointerup','keydown'])el.addEventListener(type,()=>{
        if(room && !paused)tick()
      },true)
    }
    function pause(){
      if(room && !paused){tick(true);paused=true}
    }
    function resume(){
      if(!document.hidden){paused=false;if(room && last===null)last=Date.now()}
    }
    document.addEventListener('visibilitychange',()=>document.hidden?pause():resume())
    window.addEventListener('pagehide',pause)
    window.addEventListener('pageshow',resume)
    window.addEventListener('blur',pause)
    window.addEventListener('focus',resume)
  }
  function valid(row){
    return typeof row?.date==='string' && /^\d{4}-\d\d-\d\d$/.test(row.date) &&
      Number.isFinite(slot(row.date)) && Array.isArray(row.events) && row.events.length<=limit &&
      row.events.every(e=>Array.isArray(e)&&Number.isFinite(e[0])&&typeof e[1]==='string'&&typeof e[2]==='string' &&
        (!['Încercare','Rest liber'].includes(e[2]) || (Array.isArray(e[3]) && e[3].length===3 && typeof e[3][2]==='boolean'))) &&
      row.active && [row.active,row.modes||{}].every(map=>Object.values(map).every(n=>Number.isFinite(n)&&n>=0))
  }
  function analyse(rows,today=new Date()){
    const from=shift(today,-59),to=calendar(today)
    const days=new Map()
    for(const row of rows){
      if(!valid(row)||row.date<from||row.date>to)continue
      if(!days.has(row.date))days.set(row.date,{date:row.date,events:[],active:{},modes:{},partial:false})
      const d=days.get(row.date)
      d.events.push(...row.events)
      d.partial ||= !!row.partial
      for(const field of ['active','modes']){
        for(const [name,time] of Object.entries(row[field]||{}))d[field][name]=(d[field][name]||0)+time
      }
    }
    const daily=[...days.values()].sort((a,b)=>a.date.localeCompare(b.date))
    for(const d of daily)d.events.sort((a,b)=>a[0]-b[0])
    const attempts=new Map(),seen=new Set()
    for(const d of daily){
      d.worldMs=Object.entries(d.active).reduce((sum,[name,n])=>name==='Jocuri'?sum:sum+n,0)
      d.first=''
      d.firstArea=''
      d.edits=new Set()
      let world=false
      d.newItems=[]
      d.retries=[]
      d.afterWorld=[]
      for(const [time,place,type,value,id] of d.events){
        if(type==='Intrare'){
          if(!d.firstArea)d.firstArea=place==='Jocuri'?'Jocuri':'Lumea Mayei'
          if(place==='Jocuri' && world)d.afterWorld.push(value)
          if(place!=='Jocuri')world=true
          if(!d.first && place!=='Harta' && value!=='Automat')d.first=place==='Jocuri'?value:place
        }
        if(['Mut','Șterg','Desenez','Șterg linia','Adaug'].includes(type) && id && id<d.date)d.edits.add(place)
        if(type==='Adaug' && !seen.has(value)){d.newItems.push(value);seen.add(value)}
        if(type==='Încercare'){
          const [step,answer,ok]=value
          const key=id+'-'+step
          const prev=attempts.get(key)
          if(prev && !prev.ok)d.retries.push({changed:prev.answer!==answer,ok,later:prev.date!==d.date})
          attempts.set(key,{answer,ok,date:d.date})
        }
      }
      d.edits=[...d.edits]
    }
    function period(start,end){
      const group=daily.filter(d=>d.date>=start&&d.date<=end)
      const events=group.flatMap(d=>d.events)
      const values=t=>events.filter(e=>e[2]===t).map(e=>e[3])
      const count=t=>values(t).length
      const tally=list=>{
        const m=new Map()
        for(const v of list)m.set(v,(m.get(v)||0)+1)
        return Object.fromEntries([...m].sort((a,b)=>b[1]-a[1]))
      }
      const places=[...new Set(group.flatMap(d=>[...Object.keys(d.active),...d.events.map(e=>e[1])]))]
      const entries=events.filter(e=>e[2]==='Intrare')
      const rooms=places.map(name=>{
        const visits=entries.filter(e=>e[1]===name)
        return {name,ms:group.reduce((sum,d)=>sum+(d.active[name]||0),0),visits:visits.length,
          free:visits.filter(e=>e[3]==='Liber').length,days:group.filter(d=>d.events.some(e=>e[1]===name&&e[2]==='Intrare')).length}
      }).sort((a,b)=>b.ms-a.ms)
      const tries=values('Încercare'),retries=group.flatMap(d=>d.retries)
      const mistakes=tries.filter(v=>!v[2]).length
      const games=entries.filter(e=>e[1]==='Jocuri')
      const gameTimes=new Map()
      for(const d of group)for(const [name,ms] of Object.entries(d.modes)){
        if(!['Construiesc','Decorez'].includes(name))gameTimes.set(name,(gameTimes.get(name)||0)+ms)
      }
      const starts=events.filter(e=>e[2]==='Aventură')
      const finished=new Set(events.filter(e=>e[2]==='Final').map(e=>e[4]))
      return {start,end,days:group.length,partial:group.some(d=>d.partial),rooms,
        ms:rooms.filter(r=>r.name!=='Jocuri').reduce((n,r)=>n+r.ms,0),
        firstArea:tally(group.map(d=>d.firstArea).filter(Boolean)),
        edits:tally(group.flatMap(d=>d.edits)),
        building:group.reduce((sum,d)=>sum+(d.modes.Construiesc||0),0),
        decorating:group.reduce((sum,d)=>sum+(d.modes.Decorez||0),0),
        first:tally(group.map(d=>d.first).filter(Boolean)),
        added:count('Adaug'),moved:count('Mut'),removed:count('Șterg'),restored:count('Pun la loc'),
        objects:tally(values('Adaug')),newItems:group.flatMap(d=>d.newItems),
        lines:count('Desenez'),erased:count('Șterg linia'),colors:tally(values('Desenez')),
        plants:count('Plantez'),water:count('Ud'),harvest:count('Culeg'),
        tries:tries.length,mistakes,retries:retries.length,changed:retries.filter(r=>r.changed).length,
        corrected:retries.filter(r=>r.ok).length,later:retries.filter(r=>r.later).length,
        starts:starts.length,lengths:tally(values('Aventură')),adjustments:tally(values('Schimb durata')),
        completed:finished.size,completedHere:starts.filter(e=>finished.has(e[4])).length,
        resumed:count('Reiau aventura'),steps:count('Pas încheiat'),social:tally(values('Piu')),
        gameTimes:Object.fromEntries(gameTimes),games:tally(games.map(e=>e[3])),gameDays:group.filter(d=>d.events.some(e=>e[1]==='Jocuri'&&e[2]==='Intrare')).length,
        gameReturns:tally(values('Joc reluat')),afterWorld:tally(group.flatMap(d=>d.afterWorld)),gameEnds:count('Joc terminat')}
    }
    const periods={}
    for(const n of [7,14,30])periods[n]={current:period(shift(today,1-n),to),previous:period(shift(today,1-2*n),shift(today,-n))}
    return {periods,daily}
  }
  return {prefix,bind,enter,activity,note,play,endGame,valid,analyse,calendar}
})()
