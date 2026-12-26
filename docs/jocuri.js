'use strict'
const playRoom=(()=>{
  const games=[
    ['Perechi pentru Luma','Alege două numere.','story',2],
    ['Ritmul Dariei','Descoperă regula.','logic',1],
    ['La casierie','Plătește exact.','money',3],
    ['Antrenamentul zilei','12 exerciții','story',0],
    ['Magazinul Mayei','Calculează restul.','money',4],
    ['Detectivul Mura','Găsește cutia.','logic',7],
    ['Castelul numerelor','Ridică turnurile.','story',18],
    ['Memoria unicornilor','Întoarce cărțile.','story',10],
    ['Insula comorilor','Urmează harta.','story',16],
    ['Floarea răbdării','Așteaptă semnul.','story',17],
    ['Ce simte Mira?','Descoperă emoții.','feelings',4],
    ['Prietenii se ajută','Găsește soluții.','feelings',7]
  ]
  const room=$('playRoom'), board=$('playBoard'), tiles=$('playTiles'), hint=$('playHint')
  let mode,progress,round,picks,solved,key
  const limits=[10,12,15]
  let level=1
  const scene=$('playScene')
  const levels=$('playLevels')
  Array.from(levels.children).forEach((button,i)=>{
    button.onclick=()=>{level=i+1;menu();button.focus()}
  })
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
    clearInterval(timer)
    levels.hidden=!menu
    $('playCards').hidden=!menu
    $('playRound').hidden=menu
    $('playBack').hidden=menu || mode===3
    $('playClose').textContent=menu?'Închide':'Pauză'
    if(!room.open)room.showModal()
    room.scrollTop=0
  }
  function menu(){
    delete room.dataset.game
    $('playTitle').textContent='Ce jucăm, Maya?'
    $('playCards').replaceChildren()
    Array.from(levels.children).forEach((button,i)=>button.setAttribute('aria-pressed',String(level===i+1)))
    games.forEach(([name,info,kind,d],i)=>{
      if(i===3)return
      const saved=tutor.get(storageKey(i,day,level))
      const card=document.createElement('button'),img=document.createElement('img'),label=document.createElement('small')
      img.src=dailyArt(d,kind)
      img.alt=''
      label.textContent=saved?.finalizat?'Joacă din nou':saved?'Continuă · '+saved.index+'/'+saved.total:info
      card.append(img,name,label)
      card.onclick=()=>start(i)
      $('playCards').append(card)
    })
    show(true)
    $('playTitle').focus()
  }
  function storageKey(i,d,tier){
    return i===3?'play:daily:'+d:'play:game:'+i+(i<9 && tier>1?':'+tier:'')
  }
  function valid(p){
    return p && Number.isInteger(p.mode) && games[p.mode] && Number.isInteger(p.zi) && p.zi>0 && p.zi<=lessons.length &&
      p.total===(p.mode===3?12:p.mode>=9?5:20) && Number.isInteger(p.index) && p.index>=0 && p.index<=p.total &&
      [10,12,15,16,20].includes(p.cap) && [1,2,3].includes(p.nivel??1) && Number.isInteger(p.seed) && /^[a-f0-9-]{36}$/.test(p.partida) &&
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
      const k=storageKey(p.mode,p.zi-1,p.nivel)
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
    key=storageKey(i,day,level)
    const saved=tutor.get(key)
    if(saved && saved.index<saved.total && valid(saved)){
      progress={...saved}
    }else{
      const previous=saved && !saved.partida && saved.index<saved.total?saved:null
      progress={index:previous?.index??0,total:i===3?12:i>=9?5:20,cap:previous?.cap??(i===3?[10,12,16,20,20][tutor.level(day)]:limits[level-1]),
        ...(i===3 || i>=9?{}:{nivel:level}),
        seed:previous?.seed??Math.floor(Math.random()*100000),partida:crypto.randomUUID(),
        start:new Date().toISOString(),mode,zi:day+1,activitate:games[i][0],incercari:0,indicii:0}
      saveProgress()
    }
    show(false)
    draw()
  }
  function recordAnswer(choice,correct,expected=round.target??round.answer){
    progress.incercari++
    const task=[round.task,round.text].filter(Boolean).join(' ')
    const activity=mode===3?'antrenament':'joc'
    reports.track(day,activity,task,choice,expected,correct,{
      ...(mode===3?{}:{nivel:progress.nivel??1,limita:progress.cap}),
      partida:progress.partida,nume:games[mode][0],numar:progress.index+1,total:progress.total,
      incercare:progress.incercari,indicii:progress.indicii,variante:round.options,
      competenta:round.skill || (mode===3?['adunare','scădere','număr lipsă','problemă'][progress.index%4]:
        ['perechi',progress.index%2?'șir numeric':'model vizual','plată'][mode])
    })
    if(correct){
      progress.index++
      progress.incercari=0
      progress.indicii=0
    }
    saveProgress()
  }
  function adventureRound(id,p,random,shuffle){
    const {index:n,cap,nivel:t}=p
    const total=5+random(cap-4),a=2+random(total-3),b=total-a
    function numbers(task,text,answer,skill,help){
      const pool=Array.from({length:cap+1},(_,i)=>i).filter(v=>v!==answer)
      return {task,text,answer,skill,help,options:shuffle([answer,...shuffle(pool).slice(0,3)])}
    }
    if(id===4){
      const goods=['Fundă','Bilet','Carte','Mască','Tobă','Floare']
      const one=goods[n%6],two=goods[(n+1)%6]
      if(t===1)return numbers('Plătești cu '+total+' lei. Ce rest primești?',one+' · '+a+' lei',b,'rest','Numără de la preț până la suma plătită.')
      const price=1+random(a-1)
      if(t===2)return numbers('Ai '+total+' lei. Câți îți rămân după ambele cumpărături?',
        one+' · '+lei(price)+'   +   '+two+' · '+lei(a-price),b,'buget','Adună prețurile. Scade suma din banii tăi.')
      return numbers('Ai '+total+' lei. Păstrezi '+lei(price)+' pentru spectacol. Cât mai poți cheltui după cumpărături?',
        one+' · '+lei(a-price),b,'economisire','Pune deoparte economiile. Apoi scade prețul.')
    }
    if(id===5){
      const icons=shuffle(['★','▲','◆','●'])
      const labels=shuffle(['roz','mov','aurie','verde'])
      const options=shuffle([0,1,2,3]).map(i=>icons[i%2]+' '+labels[Math.floor(i/2)])
      const answer=options[random(4)]
      const [shape,color]=answer.split(' ')
      const other=options.find(v=>!v.startsWith(shape)&&v.endsWith(color)).split(' ')[0]
      const opposite=labels.slice(0,2).find(v=>v!==color)
      const clues=[['Caută semnul '+shape+'.','Cutia e '+color+'.'],
        ['Cutia nu e '+opposite+'.','Pe ea vezi '+shape+'.'],
        ['Elimină cutiile cu '+other+'.','Lasă deoparte cutiile de culoare '+opposite+'.']][t-1]
      return {task:'Mura a ascuns cheia. În ce cutie este?',text:clues.join('\n'),options,answer,
        skill:'deducție',help:'Aplică primul indiciu. Dintre cele două cutii rămase, alege după al doilea.'}
    }
    if(id===6){
      const c=1+random(total-1)
      if(t===3)return numbers('Ridică o parte din castel.',a+' + '+b+' − '+c+' = ?',total-c,'două operații','Adună primele două numere, apoi scade.')
      if(t===2)return numbers('Găsește piatra lipsă.',n%2?total+' − ? = '+a:a+' + ? = '+total,b,'număr lipsă','Numără de la '+a+' la '+total+'.')
      return numbers('Pune o piatră în zid.',n%2?total+' − '+a+' = ?':a+' + '+b+' = ?',n%2?b:total,'calcul','Folosește degetele pentru a verifica.')
    }
    if(id===7){
      const size=[2,4,5][t-1]
      const sums=shuffle(Array.from({length:cap-1},(_,i)=>i+2)).slice(0,size)
      const cards=shuffle(sums.flatMap(result=>{
        const part=1+random(result-1)
        const expr=t===3 && result<cap?cap+' − '+(cap-result):(result-part)+' + '+part
        return [{label:expr,result},{label:String(result),result}]
      }))
      return {task:'Întoarce două cărți. Potrivește calculul cu rezultatul.',skill:'memorie și calcul',
        options:cards.map(c=>c.label),cards,size,help:'Ține minte locul unui calcul. Caută numărul care îi răspunde.'}
    }
    if(id===8){
      const step=1+random(t===1?2:3)
      const start=random(cap-3*step+1)
      const end=start+step*3
      if(t===1)return numbers('Sari din '+step+' în '+step+'. Unde ajungi?',start+' → '+(start+step)+' → '+(start+2*step)+' → ?',end,'șir crescător','Mai fă un salt de '+step+'.')
      if(t===2)return numbers('Mergi înapoi. Ce piatră lipsește?',end+' → '+(end-step)+' → ? → '+start,start+step,'șir descrescător','Numără înapoi cu '+step+'.')
      const back=1+random(a)
      return numbers('Unde e comoara? Pornești de la '+a+'.','Înainte '+b+' · Înapoi '+back,total-back,'orientare','Adună pașii înainte. Scade pașii înapoi.')
    }
    return calmRound(id,n,t)
  }
  function lei(n){return n+(n===1?' leu':' lei')}
  function landscape(){
    scene.replaceChildren()
    scene.hidden=mode!==6 && mode!==8
    if(scene.hidden)return
    const count=progress.index
    const castle=mode===6
    let shapes=''
    for(let i=0;i<20;i++){
      const fill=i<count?'#ffcd58':'#eee8ff'
      if(castle){
        const x=70+(i%5)*44,y=102-Math.floor(i/5)*23
        shapes+='<rect x="'+x+'" y="'+y+'" width="42" height="21" rx="4" fill="'+fill+'"/>'
      }else{
        const y=i<10?96:40,x=24+(i<10?i:19-i)*34
        shapes+='<circle cx="'+x+'" cy="'+y+'" r="13" fill="'+fill+'"/><text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" fill="#33235b" font-size="13">'+(i+1)+'</text>'
      }
    }
    const art=castle?
      '<path fill="#8160bf" d="M20 124V45H68V124M292 124V45H340V124"/><path fill="#e85772" d="M12 45L44 5L76 45M284 45L316 5L348 45"/><path fill="#58348a" d="M160 124V105a20 20 0 0 1 40 0v19"/>':
      '<path stroke="#105859" stroke-dasharray="4 5" stroke-width="3" fill="none" d="M24 96H330Q360 67 330 40H24"/><path fill="#844522" d="M10 25V9Q24 -2 38 9V25Z"/><path stroke="#ffda59" stroke-width="4" d="M10 14H38M24 12V20"/>'
    scene.innerHTML='<svg viewBox="0 0 360 130" aria-hidden="true">'+(castle?shapes+art:art+shapes)+'</svg>'
  }
  const feelings=[
    ['Mira urcă prima dată pe scenă. Îi bate inima tare.','Bucurie','Teamă','Pot să mă bucur și să am emoții în același timp.'],
    ['Daria a repetat mult. Azi i-a ieșit dansul.','Mândrie','Ușurare','Pot să spun ce am reușit și cine m-a ajutat.'],
    ['Murei i s-a rupt desenul.','Tristețe','Furie','Pot să spun că sunt supărată și să cer ajutor.'],
    ['Piu a uitat un pas. Se uită în jos.','Rușine','Tristețe','Un pas greșit se poate exersa. Pot să mai încerc.'],
    ['Spectacolul s-a terminat. Luma își strânge stelele.','Bucurie','Dor','Pot să păstrez o amintire și să spun ce mi-a plăcut.']
  ]
  const kindness=[
    ['Mira și Daria vor același creion.','Stabilim rândul','Căutăm încă unul','Întreb mai întâi ce își dorește și cealaltă persoană.'],
    ['Mura stă singură lângă scenă.','O invit la joc','O întreb ce vrea','Îi las timp să decidă. E în regulă să vrea puțină liniște.'],
    ['Am dărâmat turnul Mirei din greșeală.','Îmi cer scuze','Ajut la reparat','Pot să fac ambele lucruri. Spun ce s-a întâmplat și ajut.'],
    ['Piu spune că vrea o pauză de la dans.','Îi las timp','Oprim muzica','Când cineva spune «stop», mă opresc și ascult.'],
    ['Nu reușesc să leg panglica. Mă supăr.','Cer ajutor','Iau o pauză','Pot să mă opresc și să revin. Nu trebuie să îmi iasă totul din prima.']
  ]
  const patience=[
    ['Așteaptă să se deschidă floarea.','Pot să aștept puțin, chiar dacă sunt nerăbdătoare.'],
    ['Relaxează umerii și privește bobocul.','Când mă grăbesc, mă pot opri o clipă.'],
    ['Numără încet punctele care apar.','Lucrurile mari cresc pas cu pas.'],
    ['Ține degetul deasupra butonului. Așteaptă floarea.','Pot să aleg când să apăs.'],
    ['Așteaptă ultima floare. Apoi întinde brațele.','Când aștept să îmi vină rândul, pot privi ce fac ceilalți.']
  ]
  function calmRound(id,n){
    if(id===9){
      const [task,lesson]=patience[n]
      return {task,lesson,options:['Aștept…']}
    }
    const [text,a,b,lesson]=(id===10?feelings:kindness)[n]
    return {task:id===10?'Ce ar putea simți personajul?':'Cum ai putea ajuta?',text,lesson,
      options:[a,b,id===10?'Altceva':'Am altă idee','Prefer să trec']}
  }
  let timer
  function grow(){
    const tile=tiles.firstChild
    tile.disabled=true
    const steps=3+progress.index
    let petals=0
    board.textContent='🌱'
    timer=setInterval(()=>{
      petals++
      board.textContent=petals===steps?'🌸':'● '.repeat(petals)+'○ '.repeat(steps-petals)
      if(petals<steps)return
      clearInterval(timer)
      tile.disabled=false
      tile.textContent='A înflorit!'
    },1000)
  }
  function turnCard(i){
    const card=round.cards[i]
    if(picks.length===2){
      for(const j of picks){
        tiles.children[j].setAttribute('aria-label','Cartea '+(j+1))
        tiles.children[j].textContent='?'
        tiles.children[j].disabled=false
      }
      picks=[]
    }
    picks.push(i)
    tiles.children[i].removeAttribute('aria-label')
    tiles.children[i].textContent=card.label
    tiles.children[i].disabled=true
    if(picks.length===1){
      hint.textContent='Întoarce încă o carte.'
      return
    }
    const first=round.cards[picks[0]]
    const match=first.result===card.result
    const pair=picks.map(j=>round.cards[j].label)
    if(match){
      progress.found=[...(progress.found||[]),card.result]
      if(progress.found.length===round.size)progress.found=[]
    }
    recordAnswer(pair,match,first.result)
    if(!match){
      hint.textContent='Privește locurile lor. Alege o altă carte sau apasă „Întorc cărțile”.'
      $('playUndo').hidden=false
      $('playUndo').disabled=false
      return
    }
    solved=true
    board.textContent=pair.join(' = ')
    hint.textContent='Pereche găsită!'
    finishRound()
  }
  function challenge(){
    const {index:n,seed,cap}=progress
    const group=mode===7?[2,4,5][progress.nivel-1]:1
    let x=seed+7919*(n-n%group)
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
    const tier=progress.nivel??1
    if(mode>=4)return adventureRound(mode,progress,random,shuffle)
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
      if(tier>1){
        const minimum=Math.floor(price/5)+Math.floor(price%5/2)+price%5%2
        const limit=minimum+(tier===2?1:0)
        return {task:items[n%5]+' costă '+price+' lei. Folosește cel mult '+limit+' monede.',
          target:price,options:[1,2,5],limit,skill:'plată cu monede limitate',
          help:'Începe cu 5 dacă încape, apoi încearcă 2 și 1.'}
      }
      const options=n<10?[1,2,5]:[1,2,5].filter(v=>v!==(n%2?2:5))
      return {task:items[n%5]+' costă '+price+' lei. Pune suma exactă.',target:price,options}
    }
    if(mode===1 && n%2===0){
      const icons=shuffle(['★','●','▲','◆'])
      const pattern=[[0,1],[0,0,1],[0,1,2],[0,1,1],[0,1,2,1]][Math.floor(n/4)].map(i=>icons[i])
      if(tier>1){
        const group=(tier===2?[0,1,0,2]:[0,1,2,1,3]).map(i=>icons[i])
        const line=[...group,...group,...group]
        const pos=group.length+random(group.length),answer=line[pos]
        line[pos]='?'
        return {task:'Ce semn lipsește din grupa din mijloc?',text:line.join(' '),answer,options:icons,
          help:'Compară cu prima grupă de '+group.length+' semne.'}
      }
      const line=[...pattern,...pattern,...pattern.slice(0,random(pattern.length))]
      return {task:'Ce semn urmează?',text:line.join(' ')+' ?',answer:pattern[line.length%pattern.length],options:icons,
        help:'Repetă grupa '+pattern.join(' ')+' de la început.'}
    }
    if(mode===1){
      if(tier>1){
        const jump=tier===2?2:3
        const first=random(cap-2*(jump+1)+1)
        const line=[first,first+1,first+1+jump,first+2+jump,first+2+2*jump]
        if(n%4===3)line.reverse()
        const pos=tier===2?4:2,answer=line[pos]
        line[pos]='?'
        return {task:'Ce număr lipsește?',text:line.join(' · '),answer,
          options:shuffle([answer,...shuffle(line.filter(v=>v!=='?')).slice(0,3)]),
          help:n%4===3?'Scade pe rând '+jump+', apoi 1.':'Adună pe rând 1, apoi '+jump+'.'}
      }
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
    clearInterval(timer)
    round=challenge()
    room.dataset.game=String(mode)
    landscape()
    picks=[]
    solved=false
    $('playTitle').textContent=games[mode][0]+(progress.nivel?' · Nivel '+progress.nivel:'')+' · '+(index+1)+' din '+total
    $('playMeter').max=total
    $('playMeter').value=index
    $('playTask').textContent=round.task
    $('playNext').hidden=true
    $('playHelp').hidden=mode>=9
    $('playUndo').hidden=!round.target
    $('playUndo').textContent=mode===7?'Întorc cărțile':'Șterg'
    hint.textContent=mode===2?'Poți folosi o monedă de mai multe ori.':''
    tiles.replaceChildren()
    round.options.forEach((value,i)=>{
      const tile=document.createElement('button')
      tile.textContent=value
      if(mode===2)tile.className='coin'
      tile.onclick=()=>choose(i)
      tiles.append(tile)
    })
    if(mode===7){
      board.textContent='Perechi găsite · '+(index%round.size)+' din '+round.size
      Array.from(tiles.children).forEach((el,i)=>{
        const found=progress.found?.includes(round.cards[i].result)
        el.textContent=found?round.options[i]:'?'
        el.disabled=!!found
        if(!found)el.setAttribute('aria-label','Cartea '+(i+1))
      })
    }else if(mode>=9){
      board.textContent=round.text||''
      hint.textContent=mode===9?'Apasă când apare floarea.':'Poți alege mai multe idei în minte. Răspunsul tău rămâne privat.'
      if(mode===9)grow()
    }else updateBoard()
    room.scrollTop=0
    $('playTask').focus({preventScroll:true})
  }
  function sum(){return picks.reduce((s,i)=>s+round.options[i],0)}
  function updateBoard(){
    board.textContent=round.text || (mode===2?'Ai pus '+sum()+' din '+round.target+' lei':
      [0,1].map(i=>round.options[picks[i]]??'□').join(' + ')+' = '+round.target)
    if(round.limit)board.textContent+=' · '+picks.length+'/'+round.limit+' monede'
    $('playUndo').disabled=!picks.length
    Array.from(tiles.children).forEach((tile,i)=>{
      const selected=mode===0 && picks.includes(i)
      tile.disabled=solved || selected
      if(mode===0)tile.setAttribute('aria-pressed',String(selected))
    })
  }
  function choose(i){
    if(solved)return
    if(mode===7)return turnCard(i)
    if(mode>=9){
      solved=true
      progress.index++
      saveProgress()
      hint.textContent=i===3?'E în regulă să treci mai departe.':round.lesson
      tiles.replaceChildren()
      return finishRound()
    }
    const value=round.options[i]
    if(round.target){
      if(round.limit && picks.length+1===round.limit && sum()+value<round.target){
        recordAnswer([...picks,i].map(j=>round.options[j]),false)
        picks=[]
        updateBoard()
        hint.textContent='Cu aceste monede nu ajunge suma. Încearcă întâi o monedă mai mare.'
        return
      }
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
    if(round.text)board.textContent=round.text.includes('?')?round.text.replace('?',value):round.text+'  →  '+value
    finishRound()
  }
  function finishRound(){
    landscape()
    $('playMeter').value=progress.index
    const done=progress.index===progress.total
    if(mode<9)hint.textContent=done?'Ai terminat toate cele '+progress.total+' provocări!':progress.index%5===0?'Ai rezolvat încă 5! Poți lua o pauză sau poți continua.':'Ai reușit!'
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
  $('playUndo').onclick=()=>{
    if(mode===7)return draw()
    picks.pop()
    hint.textContent=''
    updateBoard()
  }
  room.addEventListener('close',()=>clearInterval(timer))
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
