'use strict'
const mayaWorld=(()=>{
  const dialog=$('mayaWorld'),stage=$('islandStage'),message=$('islandMessage'),actions=$('islandActions')
  const locations=['Harta','Atelierul','Căsuța','Piața','Grădina','Scena','Prietenii mei']
  const names=['Mura','Luma','Piu'],colors=['#ed597b','#6554cc','#138a76','#da7629','#397fc6']
  const inkNames=['Roz','Mov','Verde','Portocaliu','Albastru']
  const items=['🌼','🎈','🧸','🪴','⭐','🎀','🍰','💎','🦋','🏮','🎁','🌈','🟪','🟨','🟦','🔺','🟢']
  const chapters=['Invitația pentru Mura','Dans cu Luma','Surpriza lui Piu','Spectacolul Mayei']
  const key='maya30:lume:1'
  let world,place=0,stale=false,ink=1,selected=0,building=false
  const fresh=()=>({version:1,pet:0,color:0,hat:0,theme:0,stars:0,decor:[],strokes:[],flowers:[0,0,0,0,0],visits:[],shows:0})
  function valid(w){
    return w?.version===1 && [w.decor,w.strokes,w.flowers,w.visits].every(Array.isArray) &&
      names[w.pet] && colors[w.color] && Number.isFinite(w.stars) && (!w.quest || [5,10,20].includes(w.quest.length))
  }
  function load(){
    const saved=JSON.parse(localStorage.getItem(key)||'null')
    world=valid(saved)?saved:fresh()
    stale=false
  }
  function restore(rows){
    const newest=rows.filter(valid).sort((a,b)=>String(b.data).localeCompare(String(a.data)))[0]
    const current=JSON.parse(localStorage.getItem(key)||'null')
    if(!newest || (current && newest.data<=current.data))return
    localStorage.setItem(key,JSON.stringify(newest))
    if(dialog.open){
      stale=true
      message.textContent='Ai o salvare mai nouă. Redeschide lumea ca să continui.'
    }
  }
  function save(){
    if(stale)return
    world.zi=day+1
    world.data=new Date(Math.max(Date.now(),(Date.parse(world.data)||0)+1)).toISOString()
    try{
      localStorage.setItem(key,JSON.stringify(world))
      reports.changed()
    }catch{message.textContent='Nu am putut salva. Verifică spațiul liber pe tabletă.'}
  }
  function element(parent,tag,cls='',text=''){
    const el=document.createElement(tag)
    el.className=cls
    el.textContent=text
    parent.append(el)
    return el
  }
  function btn(parent,text,fn,cls=''){
    const el=element(parent,'button',cls,text)
    el.type='button'
    el.onclick=()=>{if(stale){load();go(0);return}fn()}
    return el
  }
  const action=(text,fn,primary=false)=>btn(actions,text,fn,primary?'primary':'')
  function pet(parent,id=world.pet){
    const holder=element(parent,'div','isPet')
    holder.innerHTML=islandArt.friend(id,colors[world.color],id===world.pet?world.hat:0)
    return holder
  }
  const note=observations.note
  const today=()=>observations.calendar(new Date())
  const earlier=parts=>parts.find(p=>p.created && p.created<today())?.created
  let resumeId
  function go(id,automatic=false){
    const q=current()
    const guided=q && target()===id
    observations.enter(locations[id],automatic?'Automat':guided?'Ghidat':'Liber',q?.id)
    if(guided && q.id===resumeId){
      note('Reiau aventura',q.step+1,q.id)
      resumeId=null
    }
    place=id
    if(id && !world.visits.includes(id)){world.visits.push(id);save()}
    render()
  }
  function render(){
    stage.onclick=null
    stage.classList.remove('isNight','isParty','isWalking')
    stage.replaceChildren()
    actions.replaceChildren()
    stage.dataset.place=place
    $('islandTitle').textContent=place?locations[place]:'Lumea Mayei'
    $('islandHome').hidden=!place
    $('islandCount').textContent='★ '+world.stars
    message.textContent=''
    ;[map,studio,room,shop,garden,theatre,companions][place]()
    dialog.scrollTop=0
  }
  const current=()=>world.quest && world.quest.step<world.quest.length?world.quest:null
  const path=[1,4,3,2,5]
  const target=()=>current()?path[current().step%5]:null
  function map(){
    stage.innerHTML=islandArt.map()
    const traveller=pet(stage)
    traveller.classList.add('isTraveller')
    traveller.hidden=true
    stage.onclick=e=>{
      if(e.target.closest('button'))return
      const box=stage.getBoundingClientRect()
      const x=Math.max(6,Math.min(94,100*(e.clientX-box.left)/box.width))
      const y=Math.max(14,Math.min(88,100*(e.clientY-box.top)/box.height))
      traveller.hidden=false
      stage.classList.add('isWalking')
      traveller.style.left=x+'%'
      traveller.style.top=y+'%'
    }
    const points=[[21,37],[50,35],[79,37],[21,73],[79,76],[50,77]]
    points.forEach(([x,y],i)=>{
      const el=btn(stage,locations[i+1],()=>go(i+1),'isPin')
      el.style.left=x+'%'
      el.style.top=y+'%'
      if(i===5)pet(el)
      if(target()===i+1)el.classList.add('isNext')
    })
    const q=current()
    if(q){
      message.textContent=chapters[Math.floor(q.step/5)]+' · '+q.step+' din '+q.length+' pași. '+names[world.pet]+' te așteaptă!'
      action('Continuă · '+locations[target()],()=>go(target()),true)
      action('Schimb durata',duration)
    }else{
      message.textContent=world.shows?'Petrecerea ta e gata! Poți să te joci sau să pregătești alta.':'Mura visează la o petrecere. Atinge harta ca să te plimbi sau alege un loc!'
      action(world.shows?'Altă petrecere':'Pregătim petrecerea',duration,true)
      action(world.shows?'Văd petrecerea':'Îmi aleg prietenul',()=>go(world.shows?2:6))
    }
  }
  function duration(){
    actions.replaceChildren()
    const q=current()
    message.textContent='Tu alegi cât jucăm. Fiecare poveste are 5 pași. Poți face pauză oricând.'
    for(const n of [5,10,20]){
      if(q && n<=q.step)continue
      action(n+' pași',()=>{
        if(q){note('Schimb durata',n,q.id);q.length=n;save();render();return}
        actions.replaceChildren()
        message.textContent='Ce fel de petrecere pregătim?'
        ;['Picnic cu flori','Balul stelelor'].forEach((label,i)=>action(label,()=>{
          world.theme=i
          world.quest={id:crypto.randomUUID(),length:n,step:0,start:new Date().toISOString(),tries:0}
          note('Aventură',n,world.quest.id)
          note('Temă',label,world.quest.id)
          save()
          go(1,true)
        },true))
      })
    }
    action('Explorez liber',render)
  }
  function next(){
    const q=current()
    if(!q || target()!==place)return
    delete q.move
    delete q.basket
    q.step++
    q.tries=0
    q.updated=new Date().toISOString()
    note('Pas încheiat',q.step,q.id)
    world.stars++
    if(q.step===q.length){
      note('Final',q.length,q.id)
      world.shows++
      world.lastShow=world.theme
      world.completed=[...(world.completed||[]),{id:q.id,start:q.start,end:q.updated,length:q.length}]
      save()
      go(2,true)
      return
    }
    save()
    go(0,true)
    message.textContent=(world.stars<=9?'Ai primit '+items[2+world.stars]+' pentru căsuță! ':'Încă o stea! ')+message.textContent
  }
  function check(task,value,expected){
    const q=current()
    if(!q || target()!==place)return false
    const ok=value===expected
    q.tries++
    note('Încercare',[q.step+1+'.'+(q.move||0),value,ok],q.id)
    reports.track(day,'Lumea Mayei',task,value,expected,ok,{aventura:q.id,loc:locations[place],numar:q.step+1,total:q.length,incercare:q.tries})
    if(!ok)save()
    return ok
  }
  function companions(){
    message.textContent='Pe cine iei în aventură? Alege prietenul, fundița și un accesoriu.'
    for(let i=0;i<3;i++){
      const choice=btn(stage,names[i],()=>{note('Prieten',names[i]);world.pet=i;save();render()},'isFriend')
      pet(choice,i)
      choice.setAttribute('aria-pressed',String(i===world.pet))
    }
    palette(world.color,i=>{note('Fundiță',inkNames[i]);world.color=i;save();render()})
    ;['Fără pălărie','Coroană','Coif','Stea'].forEach((label,i)=>{
      const el=action(label,()=>{note('Accesoriu',label);world.hat=i;save();render()})
      el.setAttribute('aria-pressed',String(i===world.hat))
    })
  }
  function palette(active,fn){
    colors.forEach((v,i)=>{
      const el=action(active===i?'✓':'',()=>fn(i))
      el.className='isInk'
      el.style.background=v
      el.setAttribute('aria-label',inkNames[i])
      el.setAttribute('aria-pressed',String(active===i))
    })
  }
  function paint(canvas){
    canvas.width=900
    canvas.height=380
    const ctx=canvas.getContext('2d')
    ctx.lineWidth=7
    ctx.lineCap=ctx.lineJoin='round'
    for(const stroke of world.strokes){
      ctx.strokeStyle=colors[stroke.ink]
      ctx.beginPath()
      for(const [x,y] of stroke.points)ctx.lineTo(x,y)
      ctx.stroke()
    }
  }
  function studio(){
    const task=target()===1
    const guest=['Mura','Luma','Piu','Daria'][Math.floor((current()?.step||0)/5)]
    const invitation=guest+', vino la '+(world.theme?'bal!':'picnic!')
    element(stage,'strong','isNote',task?invitation:'Atelierul meu')
    const canvas=element(stage,'canvas','isPaper')
    canvas.setAttribute('aria-label','Desenează sau scrie cu degetul ori cu creionul')
    paint(canvas)
    let stroke,pointer
    function add(e){
      if(!stroke || pointer!==e.pointerId || stroke.points.length>=450)return
      const box=canvas.getBoundingClientRect()
      const x=Math.round(900*(e.clientX-box.left)/box.width),y=Math.round(380*(e.clientY-box.top)/box.height)
      stroke.points.push([x,y])
      paint(canvas)
    }
    canvas.onpointerdown=e=>{
      if(stroke || stale)return
      if(world.strokes.length>=100){message.textContent='Foaia este plină. Poți șterge ultima linie.';return}
      pointer=e.pointerId
      canvas.setPointerCapture(pointer)
      stroke={ink,points:[],created:today()}
      world.strokes.push(stroke)
      add(e)
    }
    canvas.onpointermove=add
    canvas.onlostpointercapture=e=>{if(stroke && pointer===e.pointerId){note('Desenez',inkNames[stroke.ink],earlier(world.strokes));stroke=null;save()}}
    message.textContent=task?'Citește invitația. Scrie numele sau desenează un cadou. Pe cine invităm?':'Desenează un tablou. Îl vei găsi în căsuța ta.'
    palette(ink,i=>{ink=i;render()})
    action('Șterg o linie',()=>{const removed=world.strokes.pop();if(removed)note('Șterg linia','',removed.created);save();paint(canvas)})
    if(task){
      for(const name of ['Luma','Daria','Mura','Piu'])action(name,()=>{
        if(check(invitation,name,guest))next()
        else message.textContent='Recitește primul cuvânt de pe invitație.'
      },true)
    }else action('Văd tabloul',()=>go(2),true)
  }
  function garden(){
    const row=element(stage,'div','isPlot')
    const n=Math.floor((current()?.step||0)/5)+2
    const task=target()===4
    function update(){
      row.replaceChildren()
      const count=world.flowers.filter(x=>x===2).length
      message.textContent=task?'Pregătește exact '+n+' flori pentru masă. Atinge un ghiveci ca să plantezi, să uzi sau să culegi.':'Atinge pământul pentru a planta. Udă lăstarul, apoi culege floarea.'
      world.flowers.forEach((v,i)=>{
        const el=btn(row,['＋','🌱',['🌻','🌷','🌼','🌺','🌸'][i]][v],()=>{
          note(['Plantez','Ud','Culeg'][v],i+1)
          world.flowers[i]=(v+1)%3
          save()
          update()
        },'isPot')
        el.setAttribute('aria-label',['Plantează','Udă','Culege'][v]+' · '+(i+1))
      })
      actions.replaceChildren()
      if(task)action('Pun florile pe masă',()=>{
        if(check('Pregătește '+n+' flori',count,n)){
          world.bouquet=n
          next()
        }else message.textContent=count<n?'Mai ai de crescut '+(n-count)+' flori.':'Culege '+(count-n)+' flori și verifică din nou.'
      },true)
      else action('Pun un buchet în casă',()=>{note('Buchet',count);world.bouquet=count;save();go(2)})
    }
    update()
  }
  function shop(){
    const stock=['🍎','🧁','🍓','🥨'],food=['mere','brioșe','căpșuni','covrigi']
    const task=target()===3
    const chapter=Math.floor((current()?.step||0)/5)
    const budget=[8,10,12,15][chapter]
    const tray=element(stage,'div','isStall')
    const basket=element(stage,'div','isBasket')
    const chosen=task?[...(current().basket||[])]:[]
    const total=()=>chosen.reduce((sum,id)=>sum+2+id,0)
    function update(){
      if(task){current().basket=chosen;save()}
      basket.textContent=chosen.length?chosen.map(i=>stock[i]).join(' ')+' · '+total()+' lei':'Coșul tău este gol'
      message.textContent='Ai '+budget+' lei de joacă. Alege două produse pentru '+(world.theme?'bal.':'picnic.')
      actions.replaceChildren()
      if(chosen.length)action('Scot ultimul',()=>{note('Scot din coș',food[chosen.pop()]);update()})
      if(chosen.length<2)return
      const question='Ai '+budget+' lei. Plătești '+total()+' lei. Ce rest primești?'
      message.textContent=question
      const rest=budget-total()
      const options=[rest,rest+1,rest>0?rest-1:rest+2].sort((a,b)=>a-b)
      for(const v of options)action(v+(v===1?' leu':' lei'),()=>{
        if(!task)note('Rest liber',[v,rest,v===rest])
        const correct=task?check(question,v,rest):v===rest
        if(!correct){
          message.textContent='Numără de la '+total()+' până la '+budget+'. Câți lei ai adăugat?'
          return
        }
        world.food=chosen.map(i=>stock[i])
        if(task)next()
        else{save();go(2)}
      },true)
    }
    stock.forEach((v,i)=>{
      const el=btn(tray,v,()=>{
        if(chosen.length===2)return
        if(total()+2+i>budget){message.textContent='Nu ajung banii. Încearcă un produs mai ieftin.';return}
        note('Pun în coș',food[i])
        chosen.push(i)
        update()
      })
      element(el,'small','',food[i]+' · '+(2+i)+' lei')
    })
    update()
  }
  function room(){
    const task=target()===2
    if(!task)observations.activity(building?'Construiesc':'Decorez')
    const party=world.shows && !current()
    const n=3+Math.floor((current()?.step||0)/5)
    stage.classList.toggle('isNight',!!(party?world.lastShow:world.theme))
    stage.classList.toggle('isParty',!!party)
    const wall=element(stage,'div','isWall')
    const art=element(wall,'canvas','isFrame')
    paint(art)
    if(!world.strokes.length){
      const ctx=art.getContext('2d')
      ctx.font='150px sans-serif'
      ctx.textAlign='center'
      ctx.fillText(world.theme?'🌙 ✨ ⭐':'🌷 🌞 🌷',450,240)
    }
    if(party){
      const bunting=element(wall,'div','isBunting')
      for(let i=0;i<18;i++){
        const flag=element(bunting,'i')
        flag.style.background=colors[i%colors.length]
        flag.style.transform='translateY('+Math.round(Math.sin(Math.PI*(i%9)/8)*12)+'px)'
      }
    }
    const table=element(wall,'div','isTable')
    table.textContent='🌷'.repeat(world.bouquet||0)+(world.food||[]).join('')
    const family=element(wall,'div','isFamily')
    if(party){
      for(const id of [0,1,2])pet(family,id)
      element(wall,'strong','isBanner',world.lastShow?'Balul stelelor':'Picnicul Mayei')
    }else pet(family)
    const plates=element(wall,'div','isPlates')
    const showPlates=()=>plates.textContent='◉ '.repeat(world.plates||0)
    showPlates()
    message.textContent=task?'Vin '+(n-1)+' prieteni. Cu tine câți sunteți? Pune câte o farfurie pentru fiecare.':
      party?'Ai pregătit petrecerea! Mută decorațiunile și dansează cu prietenii tăi.':'Alege un obiect și atinge camera. Trage obiectele ca să le muți. Pentru a scoate un obiect, apasă „Șterg”.'
    let erasing=false
    const removed=[]
    const erase=action('Șterg',()=>{
      erasing=!erasing
      updateTools()
    })
    const undo=action('Pun la loc',()=>{
      const {d,index}=removed.pop()
      note('Pun la loc',items[d.id])
      world.decor.splice(index,0,d)
      const next=wall.querySelectorAll('.isToy')[index]
      const el=furniture(d)
      if(next)next.before(el)
      updateTools()
      save()
    })
    function updateTools(){
      erase.textContent=erasing?'Gata cu ștersul':'Șterg'
      erase.setAttribute('aria-pressed',String(erasing))
      erase.classList.toggle('primary',erasing)
      undo.hidden=!removed.length
      undo.disabled=world.decor.length>=36
      for(const pick of actions.querySelectorAll('.isPick')){
        pick.setAttribute('aria-pressed',String(!erasing && pick.dataset.item===String(selected)))
      }
      message.textContent=erasing?'Atinge ce vrei să ștergi. La final, apasă „Gata cu ștersul”.':instructions
    }
    function furniture(d){
      const el=element(wall,'button','isToy',items[d.id])
      if(d.id>=12)el.classList.add('isBlock')
      const draw=()=>{el.style.left=d.x+'%';el.style.top=d.y+'%'}
      draw()
      let origin
      el.onpointerdown=e=>{
        if(erasing || stale)return
        el.setPointerCapture(e.pointerId)
        origin=[e.clientX,e.clientY]
      }
      el.onpointermove=e=>{
        if(!origin || !el.hasPointerCapture(e.pointerId))return
        if(Math.hypot(e.clientX-origin[0],e.clientY-origin[1])<6)return
        const rect=wall.getBoundingClientRect()
        d.x=Math.min(95,Math.max(5,100*(e.clientX-rect.left)/rect.width))
        d.y=Math.min(89,Math.max(11,100*(e.clientY-rect.top)/rect.height))
        draw()
        origin.moved=true
      }
      el.onlostpointercapture=()=>{
        if(origin?.moved){note('Mut',items[d.id],d.created);save()}
        origin=null
      }
      el.onclick=e=>{
        e.stopPropagation()
        if(!erasing || stale)return
        const index=world.decor.indexOf(d)
        note('Șterg',items[d.id],d.created)
        removed.push({d,index})
        world.decor.splice(index,1)
        el.remove()
        updateTools()
        save()
      }
      return el
    }
    world.decor.forEach(furniture)
    wall.onclick=e=>{
      if(erasing || stale)return
      if(world.decor.length>=36){message.textContent='Apasă „Șterg” și atinge un obiect ca să faci loc.';return}
      const box=wall.getBoundingClientRect()
      const d={id:selected,created:today(),x:Math.min(95,Math.max(5,100*(e.clientX-box.left)/box.width)),y:Math.min(89,Math.max(11,100*(e.clientY-box.top)/box.height))}
      note('Adaug',items[d.id],earlier(world.decor))
      world.decor.push(d)
      furniture(d)
      updateTools()
      save()
    }
    if(task){
      action('− 1',()=>{world.plates=Math.max(0,(world.plates||0)-1);note('Farfurii',world.plates);showPlates();save()})
      action('+ 1',()=>{world.plates=Math.min(9,(world.plates||0)+1);note('Farfurii',world.plates);showPlates();save()})
      action('Masa e gata',()=>{
        if(check((n-1)+' prieteni și Maya',world.plates||0,n))next()
        else message.textContent='Numără prietenii și adaugă o farfurie și pentru tine.'
      },true)
    }else{
      action(building?'Decorez':'Construiesc',()=>{
        building=!building
        note(building?'Construiesc':'Decorez')
        selected=building?12:0
        render()
      })
      if(building)message.textContent='Alege o piesă și atinge camera. Trage piesele ca să le muți. Apasă „Șterg” ca să scoți o piesă.'
      items.forEach((v,i)=>{
        if(building?i<12:i>=Math.min(12,3+world.stars))return
        const el=action(v,()=>{selected=i;erasing=false;updateTools()})
        el.className='isPick'
        el.dataset.item=i
      })
      if(party)action('Dansăm!',()=>family.classList.toggle('isDance'),true)
    }
    const instructions=message.textContent
    updateTools()
  }
  function theatre(){
    const task=target()===5
    const scene=element(stage,'div','isActors')
    const chapter=Math.floor((current()?.step||0)/5)
    if(task && chapter>0){
      const orders=[[],[1,0,2],[2,1,2,0],[0,2,1,0,1]]
      const order=orders[chapter]
      const sequence=order.map(i=>names[i]).join(' · ')
      const cast=names.map((_,i)=>pet(scene,i))
      const cue=element(stage,'strong','isRhythm',sequence)
      const intro=['','Luma a inventat un dans.','Piu a pregătit un dans surpriză.','E seara spectacolului!']
      message.textContent=intro[chapter]+' Cheamă prietenii pe rând, în ordinea de sus.'
      let position=current().move||0
      cue.textContent=order.slice(position).map(i=>names[i]).join(' · ')
      names.forEach((name,id)=>action(name,()=>{
        if(id!==order[position]){
          check(sequence+' · pasul '+(position+1),name,names[order[position]])
          message.textContent='Privește primul nume din șirul rămas.'
          return
        }
        check(sequence+' · pasul '+(position+1),name,names[order[position]])
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
          cast[id].animate([{transform:'translateY(0)'},{transform:'translateY(-18%) rotate(9deg)'},{transform:'translateY(0)'}],{duration:480})
        }
        position++
        current().move=position%order.length
        save()
        cue.textContent=order.slice(position).map(i=>names[i]).join(' · ')
        if(position===order.length){
          cue.textContent='Bravo, echipă!'
          scene.classList.add('isDance')
          actions.replaceChildren()
          message.textContent='Ai condus dansul! Acum poți încerca pașii și tu.'
          action(current().step+1===current().length?'Începe petrecerea!':'Mai departe',next,true)
        }
      }))
      return
    }
    pet(scene,2)
    message.textContent='Piu a uitat pașii și îi este rușine să urce pe scenă. Cum îl ajuți?'
    function support(dance){
      note('Piu',dance?'Facem un pas împreună':'Îl ascult')
      actions.replaceChildren()
      pet(scene,world.pet===2?1:world.pet)
      if(dance)scene.classList.add('isDance')
      message.textContent=dance?'Piu încearcă un pas cu tine. Mai face unul și zâmbește. Împreună e mai ușor.':
        'Piu se așază lângă tine. Îți spune că are nevoie de o pauză. Îi lași timp și priviți scena împreună.'
      action(task?(current().step+1===current().length?'Începe petrecerea!':'Mai departe'):'La hartă',task?next:()=>go(0),true)
    }
    action('Facem un pas împreună',()=>support(true))
    action('Îl ascult',()=>support(false))
    action('Prefer să trec',()=>{note('Piu','Prefer să trec');if(task)next();else go(0)})
  }
  $('openIsland').onclick=()=>{
    load()
    resumeId=current()?.id
    selected=0
    building=false
    go(0)
    dialog.showModal()
  }
  $('islandHome').onclick=()=>go(0)
  $('islandClose').onclick=()=>dialog.close()
  return {restore}
})()
