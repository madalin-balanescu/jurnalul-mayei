'use strict'
const playRoom=(()=>{
  const games=[
    ['Perechi pentru Luma','Alege două numere.','story',2],
    ['Ritmul Dariei','Descoperă regula.','logic',1],
    ['La casierie','Plătește exact.','money',3],
    ['Antrenamentul zilei','12 exerciții','story',0]
  ]
  const room=$('playRoom'), board=$('playBoard'), tiles=$('playTiles'), hint=$('playHint')
  let mode,progress,round,picks,solved,key
  function refresh(d){
    const extended=d>=4 && d<30
    $('dayLength').textContent=extended?'12 exerciții în plus · 5 min în familie':'23 min pe tabletă · 5 min în familie'
    $('dailyPlay').hidden=!extended
    if(!extended)return
    const n=tutor.get('play:daily:'+d)?.index||0
    const label=n===12?'Repet antrenamentul':n?'Continuă antrenamentul · '+n+'/12':'Antrenament · 12 exerciții'
    $('dailyPlay').textContent=$('dailyQuiz').textContent=label
  }
  function show(menu){
    $('playCards').hidden=!menu
    $('playRound').hidden=menu
    $('playBack').hidden=menu || mode===3
    $('playClose').textContent=menu?'Închide':'Pauză'
    if(!room.open)room.showModal()
    room.scrollTop=0
  }
  function menu(){
    $('playTitle').textContent='Ce jucăm, Maya?'
    $('playCards').replaceChildren()
    games.slice(0,3).forEach(([name,info,kind,d],i)=>{
      const saved=tutor.get('play:game:'+i)
      const card=document.createElement('button'),img=document.createElement('img'),label=document.createElement('small')
      img.src=dailyArt(d,kind)
      img.alt=''
      label.textContent=saved?.index===20?'Joacă din nou':saved?.index?'Continuă · '+saved.index+'/20':info+' 20 de runde'
      card.append(img,name,label)
      card.onclick=()=>start(i)
      $('playCards').append(card)
    })
    show(true)
    $('playTitle').focus()
  }
  function storageKey(i,d){
    return i===3?'play:daily:'+d:'play:game:'+i
  }
  function valid(p){
    return p && Number.isInteger(p.mode) && games[p.mode] && Number.isInteger(p.zi) && p.zi>0 && p.zi<=lessons.length &&
      p.total===(p.mode===3?12:20) && Number.isInteger(p.index) && p.index>=0 && p.index<=p.total &&
      [10,12,16,20].includes(p.cap) && Number.isInteger(p.seed) && /^[a-f0-9-]{36}$/.test(p.partida) &&
      Number.isFinite(Date.parse(p.start)) && Number.isFinite(Date.parse(p.data)) &&
      Number.isInteger(p.incercari) && p.incercari>=0 && Number.isInteger(p.indicii) && p.indicii>=0
  }
  function newer(p,old){
    if(!valid(old))return true
    if(p.partida!==old.partida)return p.start>old.start || (p.start===old.start && p.partida>old.partida)
    if(p.index!==old.index)return p.index>old.index
    return p.data>old.data
  }
  function latest(rows){
    const byId=new Map()
    for(const p of rows)if(valid(p) && newer(p,byId.get(p.partida)))byId.set(p.partida,p)
    return [...byId.values()]
  }
  function restore(rows){
    let updated=false
    for(const p of latest(rows)){
      const k=storageKey(p.mode,p.zi-1)
      if(!newer(p,tutor.get(k)))continue
      tutor.put(k,p)
      updated=true
    }
    if(updated){
      refresh(day)
      if(room.open && !$('playCards').hidden)menu()
    }
  }
  function saveProgress(){
    progress.data=new Date().toISOString()
    progress.finalizat=progress.index===progress.total
    const saved=tutor.get(key)
    if(newer(progress,saved) || (saved?.partida===progress.partida && saved.index===progress.index)){
      tutor.put(key,{...progress})
    }
    reports.savePlay(progress)
  }
  function start(i){
    mode=i
    key=storageKey(i,day)
    const saved=tutor.get(key)
    if(saved && saved.index<saved.total && valid(saved)){
      progress={...saved}
    }else{
      const previous=saved && !saved.partida && saved.index<saved.total?saved:null
      progress={index:previous?.index??0,total:i===3?12:20,cap:previous?.cap??[10,12,16,20,20][tutor.level(day)],
        seed:previous?.seed??Math.floor(Math.random()*100000),partida:crypto.randomUUID(),
        start:new Date().toISOString(),mode,zi:day+1,activitate:games[i][0],incercari:0,indicii:0}
      saveProgress()
    }
    show(false)
    draw()
  }
  function recordAnswer(choice,correct){
    progress.incercari++
    const task=[round.task,round.text].filter(Boolean).join(' ')
    const activity=mode===3?'antrenament':'joc'
    reports.track(day,activity,task,choice,round.target??round.answer,correct,{
      partida:progress.partida,nume:games[mode][0],numar:progress.index+1,total:progress.total,
      incercare:progress.incercari,indicii:progress.indicii,variante:round.options,
      competenta:mode===3?['adunare','scădere','număr lipsă','problemă'][progress.index%4]:
        ['perechi',progress.index%2?'șir numeric':'model vizual','plată'][mode]
    })
    if(correct){
      progress.index++
      progress.incercari=0
      progress.indicii=0
    }
    saveProgress()
  }
  function challenge(){
    const {index:n,seed,cap}=progress
    let x=seed+7919*n
    function random(limit){
      x=(Math.imul(x,1664525)+1013904223)>>>0
      return Math.floor(x/4294967296*limit)
    }
    function shuffle(list){
      for(let i=list.length-1;i>0;i--){
        const j=random(i+1)
        ;[list[i],list[j]]=[list[j],list[i]]
      }
      return list
    }
    const decor=mode===3 && day===4 && n===7
    const total=decor?7:4+(seed+n)%(cap-3)
    const a=decor?5:1+random(total-1), b=total-a
    if(mode===0){
      const pool=shuffle(Array.from({length:cap},(_,i)=>i+1).filter(v=>v!==a && v!==b))
      return {task:'Alege două numere care fac '+total+'.',target:total,options:shuffle([a,b,...pool.slice(0,4)]),
        help:'Caută '+a+'. Numără de la '+a+' până la '+total+'. Cât ai adăugat?'}
    }
    if(mode===2){
      const items=['Panglica','Biletul','Masca','Floarea','Steaua']
      const price=3+(seed+7*n)%(cap-2)
      const options=n<10?[1,2,5]:[1,2,5].filter(v=>v!==(n%2?2:5))
      return {task:items[n%5]+' costă '+price+' lei. Pune suma exactă.',target:price,options}
    }
    if(mode===1 && n%2===0){
      const icons=shuffle(['★','●','▲','◆'])
      const pattern=[[0,1],[0,0,1],[0,1,2],[0,1,1],[0,1,2,1]][Math.floor(n/4)].map(i=>icons[i])
      const line=[...pattern,...pattern,...pattern.slice(0,random(pattern.length))]
      return {task:'Ce semn urmează?',text:line.join(' ')+' ?',answer:pattern[line.length%pattern.length],options:icons,
        help:'Repetă grupa '+pattern.join(' ')+' de la început.'}
    }
    if(mode===1){
      const step=n%4===1?1:2
      const first=random(cap-4*step+1)
      const line=Array.from({length:5},(_,i)=>first+i*step)
      if(n%8>=4)line.reverse()
      const pos=1+random(4), answer=line[pos]
      line[pos]='?'
      return {task:'Ce număr lipsește?',text:line.join('  ·  '),answer,
        options:shuffle([answer,...shuffle(line.filter(v=>v!=='?')).slice(0,3)]),
        help:(line[0]===first?'Adaugă ':'Scade ')+step+' la fiecare pas.'}
    }
    const k=Math.floor(n/4)
    const paths=[
      ['Adună.',a+' + '+b+' = ?',total,'Pornește de la '+a+' și numără încă '+b+'.'],
      ['Cât rămâne?',total+' − '+b+' = ?',a,'Pornește de la '+total+' și numără înapoi '+b+' pași.'],
      ['Găsește numărul ascuns.',k===1?total+' − ? = '+a:a+' + ? = '+total,b,'Numără de la '+a+' până la '+total+'.'],
      [
        ['Daria face '+total+' pași în total. Câți sunt înainte?',b+' înapoi · ? înainte',a,'Pune deoparte pașii înapoi.'],
        ['Mira strânge jetoane pentru decor. Câte lipsesc?','Are '+a+' · Preț '+total+' · Lipsesc ?',b,'Numără de la suma strânsă până la preț.'],
        ['Mira vinde bilete. Câte mai are?',total+' în total · '+a+' vândute · ? rămase',b,'Scade biletele vândute din total.']
      ][k]
    ]
    const [task,text,answer,help]=paths[n%4]
    const others=Array.from({length:cap+1},(_,i)=>i).filter(i=>i!==answer)
    return {task,text,answer,help,options:shuffle([answer,...shuffle(others).slice(0,3)])}
  }
  function draw(){
    const {index,total}=progress
    round=challenge()
    picks=[]
    solved=false
    $('playTitle').textContent=games[mode][0]+' · '+(index+1)+' din '+total
    $('playMeter').max=total
    $('playMeter').value=index
    $('playTask').textContent=round.task
    $('playNext').hidden=true
    $('playHelp').hidden=false
    $('playUndo').hidden=!round.target
    hint.textContent=mode===2?'Poți folosi o monedă de mai multe ori.':''
    tiles.replaceChildren()
    round.options.forEach((value,i)=>{
      const tile=document.createElement('button')
      tile.textContent=value
      if(mode===2)tile.className='coin'
      tile.onclick=()=>choose(i)
      tiles.append(tile)
    })
    updateBoard()
    room.scrollTop=0
    $('playTask').focus({preventScroll:true})
  }
  function sum(){return picks.reduce((s,i)=>s+round.options[i],0)}
  function updateBoard(){
    board.textContent=round.text || (mode===2?'Ai pus '+sum()+' din '+round.target+' lei':
      [0,1].map(i=>round.options[picks[i]]??'□').join(' + ')+' = '+round.target)
    $('playUndo').disabled=!picks.length
    Array.from(tiles.children).forEach((tile,i)=>{
      const selected=mode===0 && picks.includes(i)
      tile.disabled=solved || selected
      if(mode===0)tile.setAttribute('aria-pressed',String(selected))
    })
  }
  function choose(i){
    if(solved)return
    const value=round.options[i]
    if(round.target){
      if(mode===2 && sum()+value>round.target){
        recordAnswer([...picks,i].map(j=>round.options[j]),false)
        hint.textContent='E prea mult. Mai ai de pus '+(round.target-sum())+'.'
        return
      }
      picks.push(i)
      updateBoard()
      hint.textContent=''
      if((mode===0 && picks.length<2) || (mode===2 && sum()<round.target))return
      if(sum()!==round.target){
        recordAnswer(picks.map(j=>round.options[j]),false)
        hint.textContent=picks.map(j=>round.options[j]).join(' + ')+' = '+sum()+'. Încearcă altă pereche.'
        picks=[]
        updateBoard()
        return
      }
    }else if(value!==round.answer){
      recordAnswer(value,false)
      hint.textContent=round.help
      tiles.children[i].disabled=true
      return
    }
    solved=true
    recordAnswer(round.target?picks.map(j=>round.options[j]):value,true)
    refresh(day)
    updateBoard()
    if(round.text)board.textContent=round.text.replace('?',value)
    $('playMeter').value=progress.index
    const done=progress.index===progress.total
    hint.textContent=done?'Ai terminat toate cele '+progress.total+' provocări!':progress.index%5===0?'Ai terminat încă 5 provocări! Întinde brațele și privește în depărtare.':'Ai reușit!'
    $('playHelp').hidden=$('playUndo').hidden=true
    $('playNext').hidden=false
    $('playNext').textContent=done?(mode===3?'Înapoi la lecție':'Aleg un joc'):'Mai departe →'
    $('playNext').focus()
  }
  $('playNext').onclick=()=>{
    if(progress.index<progress.total)return draw()
    if(mode===3)room.close()
    else menu()
  }
  $('playHelp').onclick=()=>{
    progress.indicii++
    saveProgress()
    hint.textContent=round.help || 'Mai ai de pus '+(round.target-sum())+'. Încearcă moneda cea mai mare care încape.'
  }
  $('playUndo').onclick=()=>{picks.pop();hint.textContent='';updateBoard()}
  $('playMenu').onclick=$('playBack').onclick=menu
  $('dailyPlay').onclick=$('dailyQuiz').onclick=()=>start(3)
  $('playClose').onclick=()=>room.close()
  function beforeTest(d,continueTest){
    if(d<4 || d>=30 || tutor.get('play:daily:'+d)?.index===12)return false
    start(3)
    $('playClose').textContent='Trec la test'
    room.addEventListener('close',continueTest,{once:true})
    return true
  }
  return {refresh,beforeTest,restore,latest}
})()
