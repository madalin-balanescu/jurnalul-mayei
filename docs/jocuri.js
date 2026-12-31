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
    ['Prietenii se ajută','Găsește soluții.','feelings',7],
    ['Gândește înainte să alegi','Alege, verifică și confirmă.','logic',13],
    ['Elimină și descoperă','Scoate semnele pe rând.','logic',7],
    ['Pot să mai încerc','Aleg ce pot face.','feelings',12],
    ['Podul până la 20','Construiește podul.','logic',15],
    ['Detectivul poveștilor','Ce calcul se ascunde?','story',9],
    ['Trenulețul logicii','Așază călătorii.','logic',20],
    ['Ține minte misiunea','Refă șirul.','logic',11],
    ['Ce pot face când…?','Alege o continuare.','feelings',24]
  ]
  const room=$('playRoom'), board=$('playBoard'), tiles=$('playTiles'), hint=$('playHint')
  let mode,progress,round,picks,solved,key
  const limits=[10,12,15,15]
  let level=0
  const scene=$('playScene')
  const levels=$('playLevels')
  Array.from(levels.children).forEach((button,i)=>{
    button.onclick=()=>{level=i;menu();button.focus()}
  })
  let reviewItems=null,seenBeforeTurn=[],reviewSession=null
  function due(){
    const data=reports.exportData(false)
    return gameCoach.review(data)
  }
  function reviewBadge(items=due()){
    $('reviewDay').hidden=!items.length
    $('reviewInLesson').hidden=!items.length
    $('reviewInLesson').textContent='Mai exersez · '+Math.min(items.length,5)
    $('reviewDay').textContent='Mai exersez · '+Math.min(items.length,5)
    $('reviewMenu').hidden=!items.length || !room.open || $('playCards').hidden
  }
  function updateToday(){
    if(room.open && !$('playCards').hidden)menu()
    else reviewBadge()
  }
  function midnight(){
    const now=new Date()
    const next=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1)
    setTimeout(()=>{updateToday();midnight()},next-now+200)
  }
  midnight()
  window.addEventListener('focus',updateToday)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateToday()})
  function reviewEvent(action){
    if(!reviewSession)return
    reports.reviewEvent(day,action,{serie:reviewSession,total:progress.total,rezolvate:progress.index})
  }
  function finishReview(){
    if(reviewSession)reviewEvent(progress.index===progress.total?'terminată':'amânată')
    reviewSession=null
    reviewItems=null
  }
  function beginReview(){
    const items=due()
    if(!items.length)return updateToday()
    reviewSession=crypto.randomUUID()
    const firstByGame=new Map()
    for(const item of items){
      const group=item.source.nume||item.source.activitate
      if(!firstByGame.has(group))firstByGame.set(group,item)
    }
    reviewItems=[...new Set([...firstByGame.values(),...items])].slice(0,5)
    progress={index:0,total:reviewItems.length}
    mode=-1
    show(false)
    $('playBack').hidden=$('mentor').open
    $('playClose').textContent='Mai târziu'
    reviewEvent('afișată')
    draw()
  }
  $('reviewDay').onclick=$('reviewMenu').onclick=$('reviewInLesson').onclick=beginReview
  function reviewRound(){
    const item=reviewItems[progress.index]
    const a=item.source
    mode=[0,2,5,12].includes(item.mode)?item.mode:-1
    delete progress.indiciiInainte
    progress.incercari=item.tries
    progress.indicii=0
    const base={skill:a.abilitate||a.competenta,check:a.verificare,task:a.cerinta,options:item.options,answer:a.asteptat,
      help:a.ajutor||'Citește din nou cerința. Ce trebuie să afli?'}
    if(item.mode===7){
      return {...base,task:'Privește locurile cărților. Apasă când ești gata.',
        text:'Unde este perechea pentru '+a.raspuns[0]+'?',
        answer:item.location+1,preview:item.options,options:item.options.map((_,i)=>i+1),
        help:'Privește din nou cărțile și ține minte locul perechii.'}
    }
    if(mode===0 || mode===2){
      base.target=a.asteptat
      base.limit=a.monedeMaxime||Number(a.cerinta.match(/cel mult (\d+)/)?.[1])||undefined
      if(!a.ajutor)base.help=mode===0?'Alege primul număr și numără până la suma cerută.':'Încearcă întâi moneda cea mai mare care încape.'
    }else{
      base.text=a.enunt||'Alege răspunsul.'
      base.task=a.sarcina||a.cerinta
    }
    return base
  }
  function reviewAnswer(choice,correct,expected,details){
    const item=reviewItems[progress.index]
    const a=item.source
    reports.track(day,'recapitulare zilnică',a.cerinta,choice,expected,correct,{
      ...details,reia:item.id,partidaInitiala:a.partida||null,activitateInitiala:a.activitate,
      numarInitial:a.numar,nume:a.nume||a.activitate,competenta:a.competenta||a.activitate,
      incercare:++progress.incercari,indicii:progress.indicii
    })
    if(correct){
      progress.index++
      reviewBadge()
    }
  }
  function revealCards(){
    board.textContent=round.text
    tiles.replaceChildren()
    const cards=document.createElement('div')
    cards.className='reviewCards'
    round.preview.forEach((v,i)=>{
      const card=document.createElement('span')
      card.textContent=(i+1)+'.  '+v
      cards.append(card)
    })
    const ready=document.createElement('button')
    ready.textContent='Am reținut'
    ready.onclick=()=>{
      $('playTask').textContent='Alege numărul locului.'
      tiles.replaceChildren(...round.options.map((v,i)=>{
        const tile=document.createElement('button')
        tile.textContent=v
        tile.onclick=()=>choose(i)
        return tile
      }))
    }
    tiles.append(cards,ready)
  }
  function refresh(d){
    const extended=d>=4 && d<30
    $('dayLength').textContent=extended?'12 exerciții în plus · 5 min în familie':'23 min pe tabletă · 5 min în familie'
    $('dailyPlay').hidden=!extended
    if(!extended)return
    const n=tutor.get('play:daily:'+d)?.index||0
    const label=n===12?'Repet antrenamentul':n?'Continuă antrenamentul · '+n+'/12':'Antrenament · 12 exerciții'
    $('dailyPlay').textContent=$('dailyQuiz').textContent=label
  }
  const lengthChoice=$('playLength')
  let segmentStart=0
  function segmentEnd(){
    return lengthChoice.hidden?progress.total:Math.min(progress.total,segmentStart+Number(lengthChoice.value))
  }
  function showPosition(){
    const end=segmentEnd()
    const offset=lengthChoice.hidden?0:segmentStart
    $('playTitle').textContent=(reviewItems?'Mai exersez':games[mode][0])+(progress.nivel?' · Nivel '+progress.nivel:'')+' · '+(progress.index-offset+1)+' din '+(end-offset)
    if(progress.traseu?.[progress.index]?.type==='bonus')$('playTitle').textContent+=' · Bonus'
    $('playMeter').max=end-offset
    $('playMeter').value=progress.index-offset
  }
  lengthChoice.onchange=()=>{
    segmentStart=progress.index
    progress.lungimeRunda=Number(lengthChoice.value)
    saveProgress()
    showPosition()
  }
  function show(menu){
    clearInterval(timer)
    levels.hidden=!menu
    lengthChoice.hidden=menu || !!reviewItems || progress?.total!==20
    if(!lengthChoice.hidden){
      segmentStart=progress.index
      lengthChoice.value=String(progress.lungimeRunda||20)
    }
    if(!menu)$('reviewMenu').hidden=true
    $('playCards').hidden=!menu
    $('playRound').hidden=menu
    $('playBack').hidden=menu || mode===3
    $('playClose').textContent=menu?'Închide':'Pauză'
    if(!room.open)room.showModal()
    room.scrollTop=0
  }
  function pause(){
    if(!progress?.partida || reviewItems || progress.finalizat || progress.stare==='pauză')return
    progress.stare='pauză'
    progress.pauze=[...(progress.pauze||[]),{data:new Date().toISOString(),index:progress.index}]
    saveProgress()
  }
  function menu(){
    observations.endGame()
    if(room.open && !$('playRound').hidden)pause()
    finishReview()
    const data=reports.exportData(false)
    room.classList.remove('dailyReview')
    delete room.dataset.game
    $('playTitle').textContent='Ce jucăm, Maya?'
    $('playCards').replaceChildren()
    Array.from(levels.children).forEach((button,i)=>button.setAttribute('aria-pressed',String(level===i)))
    games.forEach(([name,info,kind,d],i)=>{
      if(i===3 || level>gameCoach.maxLevel(i))return
      const latest=data.partide.filter(p=>p.mode===i).at(-1)
      const active=latest && !latest.finalizat
      const tier=level || (active?latest.nivel:data.niveluri[i]) || 1
      const saved=tutor.get(storageKey(i,day,tier))
      const card=document.createElement('button'),img=document.createElement('img'),label=document.createElement('small')
      img.src=dailyArt(d,kind)
      img.alt=''
      label.textContent=saved?.finalizat?'Joacă din nou':saved?'Continuă · '+saved.index+'/'+saved.total:info
      if(!level && !gameCoach.calm(i))label.textContent='Nivel '+tier+(saved?.index && !saved.finalizat?' · '+saved.index+'/20':'')
      card.dataset.game=i
      card.append(img,name,label)
      card.onclick=()=>start(i,tier)
      $('playCards').append(card)
    })
    show(true)
    reviewBadge(gameCoach.review(data))
    $('playTitle').focus()
  }
  function storageKey(i,d,tier){
    return i===3?'play:daily:'+d:'play:game:'+i+(!gameCoach.calm(i) && tier>1?':'+tier:'')
  }
  function valid(p){
    return p && Number.isInteger(p.mode) && games[p.mode] && Number.isInteger(p.zi) && p.zi>0 && p.zi<=lessons.length &&
      p.total===gameCoach.total(p.mode) && Number.isInteger(p.index) && p.index>=0 && p.index<=p.total &&
      [10,12,15,16,20].includes(p.cap) && Number.isInteger(p.nivel??1) && (p.nivel??1)>=1 && (p.nivel??1)<=gameCoach.maxLevel(p.mode) && Number.isInteger(p.seed) && /^[a-f0-9-]{36}$/.test(p.partida) &&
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
  function restore(rows,synced){
    let updated=false
    for(const p of latest(rows)){
      const k=storageKey(p.mode,p.zi-1,p.nivel)
      if(!newer(p,tutor.get(k)))continue
      tutor.put(k,p)
      updated=true
    }
    if(updated)refresh(day)
    updateToday()
    const today=gameCoach.dateKey(new Date())
    if(synced && tutor.get('recapSync')!==today){
      const available=due().length
      if(available){
        tutor.put('recapSync',today)
        reports.reviewEvent(day,'disponibilă după sincronizare',{disponibile:available})
      }
    }
  }
  function saveProgress(){
    progress.data=new Date().toISOString()
    progress.finalizat=progress.index===progress.total
    if(progress.finalizat)progress.stare='terminată'
    else if(progress.stare==='deschisă' && (progress.index || progress.incercari || progress.misiune))progress.stare='în curs'
    const saved=tutor.get(key)
    if(newer(progress,saved) || (saved?.partida===progress.partida && saved.index===progress.index)){
      tutor.put(key,{...progress})
    }
    reports.savePlay(progress)
  }
  function start(i,tier=1){
    reviewItems=null
    mode=i
    key=storageKey(i,day,tier)
    const saved=tutor.get(key)
    if(saved && saved.index<saved.total && valid(saved)){
      progress=structuredClone(saved)
      progress.reluari=[...(progress.reluari||[]),{data:new Date().toISOString(),index:progress.index}]
      progress.stare='în curs'
      saveProgress()
    }else{
      const previous=saved && !saved.partida && saved.index<saved.total?saved:null
      progress={versiuneJoc:26,stare:'deschisă',index:previous?.index??0,total:gameCoach.total(i),cap:previous?.cap??(i===3?[10,12,16,20,20][tutor.level(day)]:gameCoach.cap(i,tier)),
        ...(i===3 || gameCoach.calm(i)?{}:{nivel:tier,alegere:level?'manual':'auto'}),
        seed:previous?.seed??Math.floor(Math.random()*100000),partida:crypto.randomUUID(),
        start:new Date().toISOString(),mode,zi:day+1,activitate:games[i][0],incercari:0,indicii:0}
      if(i!==3 && i!==7 && !gameCoach.calm(i)){
        progress.traseu=gameCoach.route(i,tier,reports.exportData(false),!!level)
      }
      saveProgress()
    }
    if(i!==3)observations.play(games[i][0],!!progress.reluari?.length,progress.partida)
    if(level>=4)level=0
    show(false)
    draw()
  }
  function recordAnswer(choice,correct,expected=round.target??round.answer,details={}){
    if(mode!==12)details={timpPrimaAlegereMs:firstAction??elapsed(),timpRaspunsMs:elapsed(),...details}
    if(mode===12)details={...details,...decision(choice,expected),timpRaspunsMs:elapsed()}
    if(reviewItems)return reviewAnswer(choice,correct,expected,details)
    progress.incercari++
    const task=[round.task,round.text].filter(Boolean).join(' ')
    const step=progress.traseu?.[progress.index]
    const retention=step?.revenire
    const gap=retention?(Date.parse(gameCoach.dateKey(new Date()))-Date.parse(retention.origine))/86400000:0
    const activity=mode===3?'antrenament':'joc'
    reports.track(day,activity,task,choice,expected,correct,{
      ...(mode===3?{}:{nivel:progress.nivel??1,limita:step?gameCoach.cap(mode,step.difficulty):progress.cap}),
      nivelExercitiu:step?.difficulty??progress.nivel,abilitate:round.skill||step?.name,
      revenire:retention?{...retention,zileReale:gap}:undefined,combinatie:round.signature,consolidare:step?.source,verificare:round.check,tipExercitiu:step?.type,
      sarcina:round.task,enunt:round.text,ajutor:round.help,monedeMaxime:round.limit,
      partida:progress.partida,nume:games[mode][0],numar:progress.index+1,total:progress.total,
      incercare:progress.incercari,indicii:progress.indicii,variante:round.options,...details,
      competenta:round.skill || (mode===3?['adunare','scădere','număr lipsă','problemă'][progress.index%4]:
        ['perechi',progress.index%2?'șir numeric':'model vizual','plată'][mode])
    })
    if(correct){
      if(step?.type)progress.enunturi=[...(progress.enunturi||[]),round.signature||[round.initialTask||round.task,round.text].filter(Boolean).join(' ')]
      progress.index++
      progress.incercari=0
      progress.indicii=0
    }else{
      firstAction=undefined
      started=performance.now()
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
      if(p.traseu && n%3===0){
        const clue=['Elimină semnul '+other+'. Alege cutia '+color+'.',
          'Nu lua cutia '+opposite+'. Păstrează semnul '+shape+'.',
          'Lasă deoparte toate cutiile cu '+other+'. Dintre cele rămase, nu lua cutia '+opposite+'.'][t-1]
        return {task:'Citește până la capăt. Unde e cheia?',text:clue,options,answer,
          skill:'excludere',help:'Acoperă variantele eliminate, apoi recitește ultimul indiciu.'}
      }
      const clues=[['Caută semnul '+shape+'.','Cutia e '+color+'.'],
        ['Cutia nu e '+opposite+'.','Pe ea vezi '+shape+'.'],
        ['Elimină cutiile cu '+other+'.','Lasă deoparte cutiile de culoare '+opposite+'.']][t-1]
      return {task:'Mura a ascuns cheia. În ce cutie este?',text:clues.join('\n'),options,answer,
        skill:t>1?'excludere':'deducție',help:'Aplică primul indiciu. Dintre cele două cutii rămase, alege după al doilea.'}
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
  const tryAgain=[
    ['Turnul Mirei cade. Mira e supărată. Ce poate face?',
      ['Respiră și pune o piesă mare jos.','Aruncă piesele.'],
      ['Cu o bază lată, turnul stă mai bine. Când sunt supărată, pot face o pauză și apoi încerc altfel.',
       'O piesă poate lovi pe cineva. Mira poate lăsa piesele jos, respira și începe cu una mare.']],
    ['Daria ține panglica. Maya vrea și ea să danseze. Cum își așteaptă rândul?',
      ['Trage de panglică.','Întreabă „După tine pot eu?”'],
      ['Panglica se poate rupe. Maya poate întreba când îi vine rândul și poate bate ritmul până atunci.',
       'Daria termină dansul și îi dă panglica. Cât aștept, pot învăța pașii.']],
    ['Piu pierde ritmul. Îi este rușine. Ce i-ai spune?',
      ['Hai să facem doi pași încet!','Mai bine stai pe scaun.'],
      ['Piu prinde ritmul. O greșeală îmi arată ce pas pot exersa.',
       'Piu poate crede că nu mai are voie să danseze. Îl poți invita să încerce un singur pas cu tine.']],
    ['Mura a vărsat vopseaua. E tristă. Ce faci?',
      ['Îi spun „Iar ai greșit!”','Întreb „Vrei să ștergem împreună?”'],
      ['Mura se întristează și mai tare. Pot să o întreb ce o ajută și să aduc o cârpă.',
       'Mura se simte ascultată. Când întreb, îi dau timp să îmi spună de ce are nevoie.']],
    ['Mira a încercat de două ori să lege funda. Încă se desface. Ce poate încerca?',
      ['Cere să vadă primul pas.','Ascunde funda.'],
      ['Daria îi arată prima buclă. Mira o face pe a doua. Pot cere un indiciu și pot continua singură.',
       'Funda rămâne nelegată. Mira poate spune „Îmi arăți cum încep?” și poate încerca din nou.']]
  ]
  function eliminateRound(n,tier,shuffle){
    const colors=shuffle(['roz','verde','mov','galben','albastru'])
    const shapes=shuffle(['★','●','▲','◆'])
    const [a,b,c,d]=colors,[s,t]=shapes
    const skill='excludere'
    const place=['Cortina Lumei','Cutia Murei','Scena Dariei','Atelierul Mirei','Dansul lui Piu'][n%5]
    if(tier===1){
      return {skill,options:shuffle([a,b,c]),answer:a,remove:[b,c],
        task:'Atinge semnul '+b+' ca să îl scoți.',text:place,
        help:'Scoate pe rând semnele cerute. La final atinge ce rămâne.'}
    }
    const grid=shuffle([s+' '+a,s+' '+b,t+' '+a,t+' '+b])
    if(tier===4 && progress.traseu[n].type==='bonus'){
      const extra=shapes[2]
      return {skill,task:'Luma caută un semn. Scoate în gând toate semnele '+extra+' și '+t+'. Apoi lasă deoparte culoarea '+b+'.',
        text:'Ce semn deschide cortina?',options:shuffle([...grid,extra+' '+a,extra+' '+b]),answer:s+' '+a,
        help:'Verifică întâi cele două forme care dispar. Ce culoare păstrezi?'}
    }
    if(tier===2)return {skill,options:grid,answer:s+' '+a,remove:[t+' '+a,t+' '+b,s+' '+b],
      task:'Scoate ambele semne '+t+'. Apoi scoate semnul '+b+'.',text:place,
      help:'Atinge fiecare '+t+'. Când dispar amândouă, caută culoarea '+b+'.'}
    if(tier===3){
      const clues=['Nu e '+b+', nici '+c+', nici '+d+'. Ce culoare este?',
        'Lasă deoparte '+c+' și '+d+'. Din cele două rămase alege ce nu e '+b+'.',
        'Pune în cutie toate semnele, în afară de cel '+a+'. Ce rămâne pe masă?']
      return {skill,task:clues[n%3],text:'Atinge doar răspunsul final.',options:shuffle([a,b,c,d]),answer:a,
        help:'Acoperă cu degetul culorile care pleacă. Ce rămâne?'}
    }
    const clues=[
      'Cheia e sub un semn care nu e '+t+'. Culoarea lui nu e '+b+'.',
      'Piu caută un bilet cu '+s+'. Biletele de culoare '+b+' sunt pentru Mira.',
      'Pe cadoul Dariei scrie „'+a+'”. Cadourile cu '+t+' sunt pentru Mura.',
      'Mira caută semnul de pe hartă. Are forma '+s+' și culoarea cerului din decor, '+a+'.'
    ]
    return {skill,task:clues[n%4],text:'Care este semnul secret?',options:grid,answer:s+' '+a,
      help:'Verifică forma, apoi culoarea. Un singur semn respectă ambele indicii.'}
  }
  function removalStep(){
    round.initialTask??=round.task
    const left=round.remove.filter(v=>!progress.scoase?.includes(v))
    const both=left.length===3
    round.answer=left[0]??round.options.find(v=>!round.remove.includes(v))
    if(left.length<round.remove.length){
      round.task=left.length?'Scoate acum semnul '+left[0]+'.':'Ce a rămas? Atinge ultimul semn.'
    }
    $('playTask').textContent=round.task
    Array.from(tiles.children).forEach((el,i)=>el.hidden=!!progress.scoase?.includes(round.options[i]))
    return both?left.slice(0,2):left.slice(0,1)
  }
  function calmRound(id,n){
    if(id===14){
      const [text,options,lessons]=tryAgain[n]
      return {task:'Ce ai putea încerca?',text,lessons,options:[...options,'Prefer să trec']}
    }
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
    if(!picks.length)seenBeforeTurn=progress.vazute||[]
    picks.push(i)
    tiles.children[i].removeAttribute('aria-label')
    tiles.children[i].textContent=card.label
    tiles.children[i].disabled=true
    if(picks.length===1){
      progress.vazute=[...new Set([...(progress.vazute||[]),i])]
      saveProgress()
      hint.textContent='Întoarce încă o carte.'
      return
    }
    const first=round.cards[picks[0]]
    const match=first.result===card.result
    const pair=picks.map(j=>round.cards[j].label)
    const remaining=2*(round.size-progress.index%round.size)
    const memory=gameCoach.memoryMove(round.options,[...picks],seenBeforeTurn,remaining)
    progress.vazute=[...new Set([...seenBeforeTurn,...picks])]
    if(match){
      if(remaining===2)progress.vazute=[]
      progress.found=[...(progress.found||[]),card.result]
      if(progress.found.length===round.size)progress.found=[]
    }
    recordAnswer(pair,match,first.result,{memorie:memory})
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
  function thinkRound(n,tier,random,shuffle){
    const cap=limits[tier-1]
    const colors=shuffle(['roz','verde','mov','galben','albastru'])
    if(n%4===0){
      const size=tier===1?3:4
      const options=colors.slice(0,size)
      const clues=[
        'Elimină culorile '+colors.slice(1,size-1).join(', ')+' și '+colors[size-1]+'. Ce culoare rămâne?',
        'Păstrează toate semnele în afară de '+colors[0]+'. Pe care îl scoți?',
        'Nu este '+colors[1]+', nici '+colors[2]+', nici '+colors[3]+'. Care este?',
        'Lasă deoparte '+colors[1]+' și '+colors[2]+'. Dintre cele rămase, alege semnul care nu este '+colors[3]+'.',
        'Pune toate semnele în cutie, mai puțin pe cel '+colors[0]+'. Ce culoare rămâne pe masă?'
      ]
      const i=Math.floor(n/4)
      const task=tier===1 && i===2?'Nu alege '+colors[1]+' sau '+colors[2]+'. Ce culoare poți lua?':
        tier===1 && i===3?'Elimină semnul '+colors[1]+'. Apoi scoate și semnul '+colors[2]+'. Ce rămâne?':clues[i]
      return {task,text:'Semnele de pe cortină',answer:colors[0],options:shuffle(options),skill:'excludere',
        check:'Recitește. Ce scoți și ce păstrezi?',help:'Acoperă pe rând culorile pe care le excluzi.'}
    }
    if(n%4===1){
      const jump=tier===3?3:2
      const first=random(cap-2*(1+jump)+1)
      const line=[first,first+1,first+1+jump,first+2+jump,first+2+2*jump]
      if(n%8===5)line.reverse()
      const pos=tier===3?2:4,answer=line[pos]
      line[pos]='?'
      return {task:'Daria alternează două salturi. Ce număr lipsește?',text:line.join('  ·  '),answer,
        options:shuffle([answer,...shuffle(line.filter(v=>v!=='?')).slice(0,3)]),skill:'salturi alternate',
        check:'Verifică ambele salturi. Care urmează acum?',
        help:(n%8===5?'Scade '+jump+', apoi 1.':'Adună 1, apoi '+jump+'.')+(tier===1?' Repetă cei doi pași.':'')}
    }
    const total=5+random(cap-4),paid=1+random(total-1),left=total-paid
    if(n%4===2){
      const coins=shuffle([1,2,5])
      const answer=left>=5?5:left>=2?2:1
      return {task:'Ce monedă este cea mai mare pe care o poți pune fără să dai prea mult?',
        text:'Preț '+lei(total)+' · Ai pus '+lei(paid),options:coins,answer,skill:'plată',
        help:'Scade ce ai pus din preț. Compară fiecare monedă cu ce lipsește.',
        check:'Adună moneda aleasă la ce ai pus. Depășești prețul?'}
    }
    const cost=tier===3 && paid>1?'Cumperi o fundă de 1 leu și un bilet de '+lei(paid-1)+'.':'Biletul costă '+lei(paid)+'.'
    const pool=shuffle(Array.from({length:cap+1},(_,i)=>i).filter(v=>v!==left))
    return {task:cost+' Ce rest aștepți?',text:'Plătești cu '+lei(total),options:shuffle([left,...pool.slice(0,3)]),
      answer:left,skill:'rest',check:'Prețul și restul trebuie să dea suma plătită.',
      help:'Numără de la preț până la suma cu care ai plătit.'}
  }
  let candidate=null,selectionLog,started,firstAction,missionHelp
  const elapsed=()=>Math.round(performance.now()-started)
  function mark(){
    const ms=elapsed()
    firstAction??=ms
    return ms
  }
  function resetChoice(){
    firstAction=undefined
    selectionLog=[]
    started=performance.now()
    candidate=null
  }
  function decision(choice,expected){
    const first=selectionLog[0]
    const before=progress.indiciiInainte??0
    const details={primaAlegere:first.valoare,istoricAlegeri:selectionLog,schimbari:selectionLog.length-1,
      timpPrimaAlegereMs:first.ms,timpVerificareMs:Math.round(performance.now()-started)-first.ms,
      autocorectare:first.valoare!==expected && choice===expected,
      corectataDupaFeedback:progress.incercari>0 && choice===expected,
      corectInGresit:first.valoare===expected && choice!==expected,
      indiciiInainteDeGreseala:before,indiciiDupaGreseala:progress.indicii-before}
    if(choice===expected)delete progress.indiciiInainte
    return details
  }
  function selectCandidate(i){
    if(candidate!==i)selectionLog.push({valoare:round.options[i],ms:Math.round(performance.now()-started)})
    candidate=i
    Array.from(tiles.children).forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)))
    hint.textContent=round.check
    $('confirmChoice').hidden=false
  }
  $('confirmChoice').onclick=()=>{
    if(candidate===null || solved)return
    const index=candidate
    candidate=null
    $('confirmChoice').hidden=true
    for(const tile of tiles.children)tile.removeAttribute('aria-pressed')
    choose(index,true)
    resetChoice()
  }
  function challenge(){
    const step=progress.traseu?.[progress.index]
    let next=generate(progress.seed)
    if(step?.type && !next.signature){
      const recent=new Set(progress.enunturi||[])
      if(step.avoid)recent.add(step.avoid)
      for(let i=1;i<=30 && recent.has([next.task,next.text].filter(Boolean).join(' '));i++){
        next=generate(progress.seed+104729*i)
      }
    }
    return next
  }
  function generate(seed){
    const n=progress.index
    const tier=progress.traseu?.[n]?.difficulty??progress.nivel??1
    const cap=progress.traseu?limits[tier-1]:progress.cap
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
    if(mode>=15)return missions.create(mode,n,tier,random,shuffle,progress.seed)
    if(mode===13)return eliminateRound(n,tier,shuffle)
    if(mode===12){
      const step=progress.traseu?.[n]
      const task=thinkRound(step?.template??n,tier,random,shuffle)
      if(step?.type==='consolidare'){
        task.task=task.task.replace('Daria','Piu').replace('Biletul','Cadoul')
        task.text=task.text.replace('Semnele de pe cortină','Baloanele de pe scenă').replace('Preț ','Decor de ')
      }
      return task
    }
    if(mode>=4)return adventureRound(mode,{...progress,cap,nivel:tier},random,shuffle)
    const decor=mode===3 && day===4 && n===7
    const total=decor?7:4+(seed+n)%(cap-3)
    const a=decor?5:1+random(total-1), b=total-a
    if(mode===0 && progress.versiuneJoc>=26){
      const used=new Set(progress.enunturi||[])
      const pairs=[]
      for(let target=4;target<=cap;target++){
        for(let first=1;first<=target/2;first++){
          const second=target-first
          if(!used.has(first+'+'+second))pairs.push([first,second])
        }
      }
      const [first,second]=pairs[random(pairs.length)]||[a,b]
      const target=first+second
      const options=[]
      for(const value of shuffle(Array.from({length:cap},(_,i)=>i+1))){
        if(value!==first && value!==second && !options.includes(target-value))options.push(value)
        if(options.length===4)break
      }
      return {task:'Alege două numere care fac '+target+'.',target,options:shuffle([first,second,...options]),
        signature:first+'+'+second,
        help:'Caută '+first+'. Numără de la '+first+' până la '+target+'. Cât ai adăugat?'}
    }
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
    round=reviewItems?reviewRound():challenge()
    $('missionTools').replaceChildren()
    missionHelp=null
    $('playHelp').textContent=mode===18?'Mai arată o dată':'Un indiciu'
    resetChoice()
    $('confirmChoice').hidden=true
    room.dataset.game=String(mode)
    landscape()
    picks=[]
    solved=false
    lengthChoice.disabled=false
    showPosition()
    $('playTask').textContent=round.task
    $('playNext').hidden=true
    $('playHelp').hidden=gameCoach.calm(mode)
    room.classList.toggle('dailyReview',!!reviewItems)
    $('playUndo').hidden=!round.target
    $('playUndo').textContent=mode===7?'Întorc cărțile':'Șterg'
    hint.textContent=mode===12?'Alege o variantă. O poți schimba înainte să confirmi.':mode===2?'Poți folosi o monedă de mai multe ori.':''
    tiles.replaceChildren()
    if(mode>=15 && mode<=18){
      missionHelp=missions.mount(mode,progress,round,{save:saveProgress,mark,answer:(value,ok,expected,details)=>{
        recordAnswer(value,ok,expected,details)
        if(ok){
          solved=true
          finishRound()
        }
      }})
      room.scrollTop=0
      $('playTask').focus({preventScroll:true})
      return
    }
    round.options.forEach((value,i)=>{
      const tile=document.createElement('button')
      tile.textContent=value
      if(mode===2 || (mode===12 && round.skill==='plată'))tile.className='coin'
      if((mode===12 || mode===13) && round.skill==='excludere'){
        const ink={roz:'#ef6ba4',verde:'#269e68',mov:'#9160d6',galben:'#ffc932',albastru:'#3785d8'}
        tile.className='signChoice'
        tile.style.setProperty('--swatch',ink[value.split(' ').at(-1)])
      }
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
    }else if(round.remove){
      board.textContent=round.text
      removalStep()
    }else if(round.preview){
      revealCards()
    }else if(gameCoach.calm(mode)){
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
  function choose(i,confirmed=false){
    if(solved)return
    mark()
    if(mode===12 && !confirmed)return selectCandidate(i)
    if(mode===7)return turnCard(i)
    if(gameCoach.calm(mode)){
      solved=true
      progress.index++
      saveProgress()
      hint.textContent=i===round.options.length-1 && mode!==9?'E în regulă să treci mai departe.':round.lessons?.[i]??round.lesson
      tiles.replaceChildren()
      return finishRound()
    }
    const value=round.options[i]
    if(round.remove){
      const allowed=removalStep()
      if(allowed.length){
        if(!allowed.includes(value)){
          recordAnswer(value,false,round.answer,{deEliminat:allowed})
          hint.textContent='Mai privește o dată. '+round.task
          return
        }
        progress.scoase=[...(progress.scoase||[]),value]
        saveProgress()
        removalStep()
        hint.textContent='Ai scos '+value+'.'
        return
      }
      round.task='Scoate pe rând '+progress.scoase.join(' → ')+'. Ce rămâne?'
      round.removed=progress.scoase
      delete progress.scoase
    }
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
    recordAnswer(round.target?picks.map(j=>round.options[j]):value,true,undefined,round.removed?{eliminate:round.removed}:{})
    refresh(day)
    updateBoard()
    if(round.preview)board.textContent='Locul '+value+' · '+round.preview[value-1]
    else if(round.text)board.textContent=round.text.includes('?')?round.text.replace('?',value):round.text+'  →  '+value
    finishRound()
  }
  function finishRound(){
    landscape()
    lengthChoice.disabled=true
    $('playMeter').value=progress.index-(lengthChoice.hidden?0:segmentStart)
    const done=progress.index===progress.total
    if(done && !reviewItems && mode!==3){
      observations.note('Joc terminat',games[mode][0],progress.partida)
      observations.endGame()
    }
    if(mode===7){
      hint.textContent=done?'Ai găsit toate perechile!':'Ai găsit perechea!'
    }else if(!gameCoach.calm(mode))hint.textContent=done?'Ai terminat toate cele '+progress.total+' provocări!':progress.index%5===0?'Ai rezolvat încă 5! Poți lua o pauză sau poți continua.':'Ai reușit!'
    $('playHelp').hidden=$('playUndo').hidden=true
    $('playNext').hidden=false
    $('playNext').textContent=done?(reviewItems?'Am terminat':mode===3?'Înapoi la lecție':'Aleg un joc'):'Mai departe →'
    if(!lengthChoice.hidden && progress.index===segmentEnd() && !done){
      hint.textContent='Ai terminat runda! Poți continua altă dată.'
      $('playNext').textContent='Aleg un joc'
    }
    $('playNext').focus()
  }
  $('playNext').onclick=()=>{
    if(!lengthChoice.hidden && progress.index===segmentEnd())return menu()
    if(progress.index<progress.total)return draw()
    if(reviewItems || mode===3)room.close()
    else menu()
  }
  $('playHelp').onclick=()=>{
    if(mode===12 && !progress.incercari)progress.indiciiInainte=(progress.indiciiInainte||0)+1
    progress.indicii++
    if(missionHelp){
      missionHelp()
      saveProgress()
      return
    }
    if(!reviewItems)saveProgress()
    if(round.preview)revealCards()
    hint.textContent=round.help || 'Mai ai de pus '+(round.target-sum())+'. Încearcă moneda cea mai mare care încape.'
  }
  $('playUndo').onclick=()=>{
    if(mode===7)return draw()
    picks.pop()
    hint.textContent=''
    updateBoard()
  }
  room.addEventListener('close',()=>{
    clearInterval(timer)
    if(!$('playRound').hidden)pause()
    finishReview()
    reviewBadge()
  })
  queueMicrotask(()=>reviewBadge())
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
