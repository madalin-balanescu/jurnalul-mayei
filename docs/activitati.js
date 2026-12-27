'use strict'
const activities=(()=>{
  const logic=[
    [
      ['Mira pune pe scenă un cub, o stea, un cub, o stea. Ce urmează?', ['O stea','Un cub','Un cerc'],1,'Spune perechea „cub, stea” de două ori.','După fiecare stea vine un cub.'],
      ['Daria este înaintea Mirei. Mira este înaintea Lumei. Cine este la mijloc?', ['Mira','Daria','Luma'],0,'Imaginează-ți cele trei prietene în șir.','Daria, Mira, Luma. Mira este între celelalte două.'],
      ['Am trei laturi și trei colțuri. Ce formă am?', ['Cerc','Pătrat','Triunghi'],2,'Caută forma cu trei linii drepte.','Un triunghi are trei laturi. Un pătrat are patru.']
    ],[
      ['Pas, pas, bat. Pas, pas, bat. Pas, pas… Ce urmează?', ['Mă așez','Fac un pas','Bat din palme'],2,'Repetă doar primele trei mișcări.','După doi pași, Daria bate din palme.'],
      ['Mira dansează după Daria. Luma dansează după Mira. Cine dansează prima?', ['Luma','Daria','Mira'],1,'Cine începe înaintea Mirei?','Ordinea este Daria, Mira, Luma.'],
      ['Găsește perechea care respectă regula „unul în plus”.', ['3 și 4','4 și 6','5 și 3'],0,'Numără încă un pas după primul număr.','După 3 vine 4.']
    ],[
      ['O stea mică, două mari, o stea mică, două mari. Ce urmează?', ['O stea mică','Două mici','O stea mare'],0,'Privește ce se repetă după două stele mari.','Un grup nou începe cu o stea mică.'],
      ['Steaua este într-o cutie. Nu este în cea roz sau în cea verde. Toate cutiile sunt roz, verzi sau albastre. Ce culoare are cutia ei?', ['Roz','Verde','Albastră'],2,'Elimină cele două culori pe care le cunoști.','Rămâne doar albastrul.'],
      ['Toate stelele de pe cortină sunt aurii. Aleg una dintre ele. Ce știu sigur?', ['Este mică','Este aurie','Este sus'],1,'Ce au în comun toate stelele?','Știm culoarea. Nu știm cât de mare este sau unde stă.']
    ]
  ]
  const feelings=[
    [
      ['Scena Mirei cade. Cum te-ai putea simți în locul ei?',[
        ['Tristă','Ce ai vrea să auzi de la o prietenă?'],
        ['Furioasă','Poți lua o pauză. Ce te ajută să te liniștești?'],
        ['Curioasă','Ce ai vrea să afli despre piesa care a căzut?']]],
      ['Mira tace și se uită la piesele căzute. Ce i-ai putea spune?',[
        ['„Pot să te ajut?”','Așteaptă răspunsul ei. Poate își dorește să încerce singură.'],
        ['„Sunt aici.”','Uneori e de ajuns să stai lângă cineva.'],
        ['„Cum te simți?”','Ascultă până termină. Cum i-ai arăta că ai înțeles?']]]
    ],[
      ['Ai uitat un pas chiar înainte de spectacol. Ce simți?',[
        ['Teamă','Poți spune „Am emoții. Repetăm împreună?”'],
        ['Rușine','O greșeală face parte din învățare. Ce i-ai spune Dariei dacă ar greși?'],
        ['Nerăbdare','Care este primul pas pe care vrei să îl încerci?']]],
      ['Daria vrea să danseze. Tu ai nevoie de liniște. Cum îi spui?',[
        ['„Am nevoie de o pauză.”','Spune-i și când ați putea relua dansul.'],
        ['„Putem da muzica mai încet?”','Ai propus o schimbare. Ascultă și ideea Dariei.'],
        ['„Ne jucăm mai târziu?”','Ce moment ar fi potrivit pentru amândouă?']]]
    ],[
      ['Luma privește dansul de la margine. Ce ai vrea să îi spui?',[
        ['„Vrei să dansezi?”','Las-o să aleagă. Poate vrea doar să privească.'],
        ['„Pot sta cu tine?”','Dacă vrea, întreab-o ce i-a plăcut până acum.'],
        ['„Cum te simți?”','O întrebare te ajută să afli ce simte, fără să ghicești.']]],
      ['Fetele au terminat cortina. Ce vrei să sărbătorești?',[
        ['Am lucrat împreună','Spune-i unei prietene ce a făcut și cum te-a ajutat.'],
        ['Am avut răbdare','Ce a fost greu? Cum ai reușit să continui?'],
        ['Am cerut ajutor','Pe cine ai întrebat? Cum te-ai simțit după aceea?']]]
    ]
  ]
  function puzzles(d){
    const stage=Math.max(0,tutor.level(d)-Number(tutor.needs(d).includes('logic')))
    const symbols=['★','●','▲','◆','■']
    const tiles=[0,1,2].map(n=>symbols[(d+n*(1+d%3))%5])
    const pattern=[[0,1],[0,0,1],[0,1,2],[0,1,0,2],[0,1,2,2,1]][stage]
    const strip=pattern.concat(pattern)
    const hole=stage<2?strip.length:pattern.length+d%pattern.length
    const key=pattern[hole%pattern.length]
    strip[hole]=null
    const cycle=pattern.map(k=>tiles[k]).join(' ')
    const line=strip.map(k=>k===null?'?':tiles[k]).join(' ')
    const sequence=['Ce piesă lipsește din modelul Mirei?',tiles,key,'Repetă grupul de '+pattern.length+' piese.','Se repetă grupul '+cycle+'.',line,0]
    const cast=['Mira','Daria','Piu','Luma','Mura']
    const [a,b,c]=[0,1,2].map(i=>cast[(d+i*(1+d%3))%5])
    const positions=['primul loc','locul din mijloc','ultimul loc']
    const target=(d+Math.floor(d/3))%3
    const clues=stage<2?a+' intră înainte de '+b+'. '+b+' intră înainte de '+c+'.':c+' intră după '+b+'. '+a+' intră înainte de '+b+'.'
    const order=[clues+' Cine ocupă '+positions[target]+'?',[c,a,b],(target+1)%3,'Caută cine intră înaintea celorlalți.',[a,b,c].join(' → ')+'.','1 → 2 → 3',1]
    const colors=['mov','roz','verde','galben','albastru']
    const picks=[0,1,2].map(i=>colors[(d+i*(1+d%3))%5])
    const right=(d+Math.floor(d/5))%3
    const x=picks[(right+1)%3],y=picks[(right+2)%3]
    const item=d%2?'panglica':'steaua'
    const clue=stage<2?'Elimină cutiile cu semn '+x+' și '+y+'.':'În cutia cu semn '+x+' e un cub. În cea cu semn '+y+' e un cerc. Fiecare are o singură piesă.'
    const box=[clue+' Ce semn are cutia cu '+item+'?',picks,right,'Acoperă pe rând cele două variante excluse.','Rămâne doar semnul '+picks[right]+'.','▣   ▣   ▣',d%2?3:2]
    return [sequence,order,box]
  }
  function conversation(l){
    const moods=[
      [['Tristețe','Ce ai vrea să auzi acum?'],['Rușine','Cui i-ai putea povesti?'],['Supărare','Ce ai schimba dacă ai putea?']],
      [['Teamă','Hai să respirăm încet. Ce te-ar ajuta?'],['Curaj','Care ar fi primul pas mic?'],['Nerăbdare','Unde simți asta în corp?']],
      [['Frustrare','Cum spui ce vrei fără să strigi?'],['Curiozitate','Ce vrei să afli de la celălalt?'],['Nedumerire','Pe cine ai ruga să te ajute?']],
      [['Bucurie','Cum arată bucuria pe chipul tău?'],['Mândrie','De ce ești mândră?'],['Ușurare','Ce a fost greu la început?']]
    ]
    const actions=[
      [['Ascult','Cum arăți că asculți?'],['Ofer ajutor','Întreabă întâi dacă e nevoie. Ce ai spune?'],['Rămân aproape','Cum poți fi alături de cineva în liniște?']],
      [['Respir încet','Inspiră și expiră ușor. Ce observi?'],['Cer ajutor','Completează „Mă ajuți să…”'],['Încerc în pași mici','Spune cu voce tare primul pas.']],
      [['Facem cu rândul','Cum hotărâți cine începe?'],['Ascult ambele idei','Spune ce dorește fiecare.'],['Căutăm altă idee','Ce ar putea funcționa pentru amândouă?']],
      [['Mulțumesc','Spune „Mulțumesc pentru…”'],['Aplaud','Pentru ce efort ai aplauda?'],['Povestesc acasă','Ce ai vrea să ții minte?']]
    ]
    return [[l.scene+' Ce ai putea simți tu?',moods[l.face]],[l.scene+' Ce ai face tu?',actions[l.face]]]
  }
  const clues=[
    ['🧊 ★ 🧊 ★ ?','1 → 2 → 3','● ■ ▲'],
    ['👣 👣 👏 👣 👣 ?','1 → 2 → 3','+ 1'],
    ['⋆ ★ ★ ⋆ ★ ★ ?','🩷 💚 💙','★ ★ ★']
  ]
  function illustrate(){
    const art=$('sceneArt')
    const kind=emotion?'feelings':money?'money':'logic'
    art.style.backgroundImage='url("'+dailyArt(day,kind)+'")'
    art.setAttribute('aria-label','Mira și Daria · '+lessons[day].title+' · '+(emotion?'Emoții':money?'Banii mei':'Logică'))
    art.replaceChildren()
    const line=emotion?'':items[index][5]||clues[day%3][index]
    $('sequence').replaceChildren(...(money?items[index][5]:line.split(/ +/).filter(Boolean)).map((token,i)=>{
      const tile=document.createElement('span')
      tile.textContent=token
      tile.style.animationDelay=i*.11+'s'
      return tile
    }))
  }
  let emotion,money,index,items
  function start(mode){
    if(active || !save()) return
    emotion=mode===true
    money=mode==='money'
    index=0
    items=money?finance.lesson(day):lessons[day].scene?(emotion?conversation(lessons[day]):puzzles(day)):(emotion?feelings:logic)[day%logic.length]
    if(!$('challengeBox').open) $('challengeBox').showModal()
    present()
  }
  function present(){
    const [prompt,options,answer,hint,why]=items[index]
    illustrate()
    $('activityName').textContent=money?'Educație financiară':emotion?'Vorbim despre emoții':'Descopăr regula'
    $('activityStep').textContent=(emotion?'2 min':'3 min')+' · '+(index+1)+' din '+items.length
    $('activityPrompt').textContent=prompt
    $('activityHint').textContent=money && tutor.needs(day).includes('finance')?hint:emotion?'Poți alege, poți răspunde cu vorbele tale sau poți trece mai departe.':'Alege un răspuns și spune cum ai gândit.'
    $('nextActivity').hidden=true
    $('nextActivity').textContent=index<items.length-1?'Mai departe →':emotion?'Scriu în jurnal →':money?'La emoții →':'La bani →'
    $('passActivity').hidden=false
    const buttons=options.map((option,i)=>{
      const b=document.createElement('button')
      b.textContent=emotion?option[0]:option
      b.onclick=()=>{
        if(!emotion){
          tutor.record(day,money?'finance':'logic',i===answer,index)
          reports.track(day,money?'educație financiară':'logică',prompt,option,options[answer],i===answer,{variante:options,numar:index+1,ajutor:hint,enunt:Array.from($('sequence').children,el=>el.textContent).join(' ')})
        }
        if(!emotion && i!==answer){
          b.disabled=true
          $('activityHint').textContent=hint
          return
        }
        const glow=document.createElement('span')
        glow.textContent=emotion?'♥':'★'
        glow.setAttribute('aria-hidden','true')
        $('sceneArt').replaceChildren(glow)
        buttons.forEach(other=>{other.disabled=!emotion;other.setAttribute('aria-pressed',String(other===b))})
        $('activityHint').textContent=emotion?option[1]:why
        $('nextActivity').hidden=false
        $('passActivity').hidden=true
      }
      return b
    })
    $('activityAnswers').replaceChildren(...buttons)
    $('activityPrompt').focus()
  }
  function next(){
    if(++index<items.length) return present()
    if(!emotion) return start(money?true:'money')
    $('challengeBox').close()
    openPage(day,lessons[day].mathPage+2)
  }
  $('startFinance').onclick=()=>start('money')
  $('startLogic').onclick=()=>start(false)
  $('startFeelings').onclick=()=>start(true)
  $('nextActivity').onclick=$('passActivity').onclick=next
  $('exitActivity').onclick=()=>$('challengeBox').close()
  return {start}
})()

;(()=>{
  const missions=[
    ['O mână de ajutor pentru mama','Întreab-o pe mama dacă poți pune șervețelele pe masă. Numără locurile și pune câte unul la fiecare.','Câte șervețele ai folosit? Ce ți-a spus mama?'],
    ['O echipă cu fratele meu','Întreabă-l pe fratele tău dacă vrea să strângeți împreună câteva jucării. Lasă-l să aleagă ce pune el la loc.','Cum ați împărțit treaba?'],
    ['Ghiozdanul de mâine','Pregătește-ți penarul. Verifică dacă ai creion, radieră și creioane colorate. Pune-le în ghiozdan.','Ce îți va fi mai ușor mâine?'],
    ['Un bilet de mulțumire','Scrie pe hârtie „Mulțumesc pentru…” și completează cu un lucru pe care l-a făcut cineva pentru tine. Dă-i biletul.','Ce gest ți-a făcut ziua mai frumoasă?'],
    ['Detectivul de perechi','Întreab-o pe mama dacă te lasă să o ajuți cu șosetele curate. Găsește trei perechi și pune-le una lângă alta.','Câte șosete sunt în trei perechi?'],
    ['O poveste în doi','Invită-l pe fratele tău să alegeți o carte. Citește-i o propoziție sau povestiți pe rând ce vedeți în imagini.','Ce a observat el și tu nu ai văzut de la început?'],
    ['Loc pentru învățat','Strânge de pe birou cinci lucruri și pune-le la locul lor. Păstrează aproape doar ce îți trebuie pentru scris.','Ce vei găsi mai ușor acum?'],
    ['Ascult până la capăt','Întreabă pe cineva de acasă ce i-a plăcut azi. Ascultă până termină, apoi spune cu vorbele tale ce ai auzit.','Ce ai aflat despre persoana pe care ai ascultat-o?'],
    ['Tu alegi primul','Invită-l pe fratele tău la un joc scurt. Întreabă-l ce vrea să jucați și încercați să faceți cu rândul.','Cum te-ai simțit când ai așteptat să îți vină rândul?'],
    ['Biblioteca mea','Alege cinci cărți ușoare. Așază-le de la cea mai mică la cea mai mare și citește un titlu.','Cum ai hotărât care este prima carte?'],
    ['Un ajutor ales de mama','Întreab-o pe mama „Cu ce te pot ajuta acum?”. Propune să împăturești două prosoape mici sau să aranjezi pernele.','Ce ai putut face singură?'],
    ['O pauză de mișcare','Fă patru pași pe loc și bate din palme de două ori. Repetă seria. Dacă vrei, fă doar mișcările cu mâinile.','Ce s-a schimbat după a doua încercare?'],
    ['Un compliment sincer','Spune-i cuiva din familie ce ai apreciat azi. Încearcă „Mi-a plăcut când ai…”. Povestește un moment anume.','Cum te-ai simțit când ai spus asta?'],
    ['Îmi pregătesc hainele','Alege împreună cu un adult hainele pentru mâine. Așază-le în ordinea în care te vei îmbrăca.','Ce vei pune prima dată? Dar la final?'],
    ['Masa în doi','Pune câte un șervețel și o lingură la fiecare loc, împreună cu mama.','Sunt tot atâtea linguri câte șervețele?'],
    ['Un joc pentru fratele meu','Ascunde o jucărie la vedere și dă-i două indicii. Apoi schimbați rolurile.','Ce indiciu v-a ajutat?'],
    ['Lista noastră','Întreabă un adult ce lipsește din cămară. Scrie două produse și citește lista.','Ce cuvânt ai scris mai ușor?'],
    ['Colțul de lectură','Așază două perne și invită pe cineva să citiți împreună.','Ce ați citit?'],
    ['Haine în ordine','Împăturește trei tricouri mici împreună cu mama.','Ce pas ai învățat?'],
    ['Ecoul familiei','Bate un ritm din palme. Invită-l pe fratele tău să îl repete, apoi urmează ritmul lui.','Ce ritm ai ținut minte?'],
    ['Un loc pentru fiecare','Potrivește trei perechi de pantofi la intrare.','Cum ai găsit perechile?'],
    ['Poșta de acasă','Scrie numele cuiva pe un bilet și adaugă un gând bun. Oferă-l.','Cum ai ales cuvintele?'],
    ['Cinci minute de liniște','Întreabă pe cineva dacă vrea să stați împreună în liniște. Ascultați trei sunete.','Ce ați auzit diferit?'],
    ['Fac loc altcuiva','Eliberează un loc pentru jocul fratelui tău. Întreabă-l unde vrea să stea.','Ce a ales el?'],
    ['Șirul de creioane','Ordonează cinci creioane după lungime și invită un adult să verifice.','Care două seamănă cel mai mult?'],
    ['Cuvinte de familie','Cere cuiva să spună un cuvânt. Găsește altul cu aceeași literă la început. Faceți schimb.','Ce pereche ai găsit?'],
    ['Un plan pentru mâine','Alege cu mama două treburi mici pentru mâine. Scrie primul lucru pe un bilet.','Când îl vei face?'],
    ['Jocul recunoștinței','Spuneți pe rând câte un lucru pentru care sunteți recunoscători.','Ce ai aflat despre familia ta?'],
    ['Invitație la spectacol','Scrie „Te invit la dans.” și oferă invitația cuiva de acasă. Repetați doi pași.','Ce pas ați ales?'],
    ['Spectacol în sufragerie','Invită familia la un dans scurt. Lasă pe fiecare să aleagă un gest și mulțumește pentru ajutor.','Ce ați reușit împreună?']
  ]
  const dateId=()=>{
    const now=new Date()
    return Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000)
  }
  let today,task,key
  const memory=new Map()
  function refreshTask(){
    const id=dateId()
    if(id===today) return
    today=id
    key='maya30:mission:1:'+id
    let first=id,stored=memory.get(id)
    try{
      const anchor='maya30:mission:first'
      if(!localStorage.getItem(anchor)) localStorage.setItem(anchor,String(id))
      first=Number(localStorage.getItem(anchor)) || id
      stored=stored || JSON.parse(localStorage.getItem(key))
    }catch{}
    task=Number.isInteger(stored?.index) && missions[stored.index]?stored:{index:((today-first)%missions.length+missions.length)%missions.length,done:false}
    display()
  }
  function display(){
    const [title,text,reflect]=missions[task.index]
    $('missionName').textContent=$('outTitle').textContent=title
    $('missionLabel').textContent=task.done?'Misiune îndeplinită azi':'Misiunea de azi · 5 min fără tabletă'
    $('missionOpen').textContent=task.done?'Povestim →':'Văd misiunea →'
    $('outText').textContent=text
    $('outReflect').textContent=task.done?reflect:'Lasă tableta deoparte. Dacă cineva nu poate sau nu vrea acum, alege altă misiune.'
    $('swapMission').hidden=task.done
    $('didMission').textContent=task.done?'Înapoi acasă':'Am făcut misiunea'
    $('mission').classList.toggle('completed',task.done)
  }
  function storeTask(){
    memory.set(today,task)
    try{localStorage.setItem(key,JSON.stringify(task))}catch{statusMessage('Misiunea se păstrează doar pe pagina deschisă.',true)}
    display()
  }
  $('missionOpen').onclick=()=>{refreshTask();$('missionDialog').showModal()}
  $('swapMission').onclick=()=>{
    if(today!==dateId()) return refreshTask()
    task.index=(task.index+1)%missions.length
    storeTask()
  }
  $('closeMission').onclick=()=>$('missionDialog').close()
  $('didMission').onclick=()=>{
    if(today!==dateId()) return refreshTask()
    if(task.done) return $('missionDialog').close()
    task.done=true
    storeTask()
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      for(let i=0;i<14;i++){
        const star=document.createElement('span')
        star.setAttribute('aria-hidden','true')
        star.className='spark'
        star.textContent='★'
        star.style.left=(5+Math.random()*87)+'%'
        $('missionDialog').append(star)
        star.animate([{transform:'translateY(0)',opacity:1},{transform:'translateY(-180px) rotate(150deg)',opacity:0}],{duration:900,delay:35*i}).onfinish=()=>star.remove()
      }
    }
  }
  refreshTask()
  window.addEventListener('focus',refreshTask)
  setInterval(refreshTask,60000)
})()
