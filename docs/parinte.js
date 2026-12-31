'use strict'
const parentJournal=(()=>{
  const panel=$('observationsPanel'),gate=$('obsGate'),view=$('obsView'),result=$('obsResults')
  const status=$('obsStatus'),code=$('obsCode'),confirm=$('obsConfirm')
  const key='maya30:codObservatii:1'
  const local=trial || location.protocol==='file:'
  let online=false,range=7,session=0,timer
  observations.bind()
  function connection(ok){
    online=ok
    if(!panel.open)return
    if(!local && !ok)panel.close()
    else if(!view.hidden)render()
    else if(gate.hidden)showGate()
  }
  function showGate(){
    const setup=!localStorage.getItem(key)
    status.textContent=setup?'Alege un cod de 6 cifre pentru acest browser. Păstrează-l separat de tabletă.':'Introdu codul de 6 cifre al acestui browser.'
    gate.hidden=false
    $('obsRepeat').hidden=!setup
    confirm.required=setup
    $('obsUnlock').textContent=setup?'Salvează codul':'Deschide'
    code.focus()
  }
  async function digest(pin,salt){
    const encoder=new TextEncoder()
    const secret=await crypto.subtle.importKey('raw',encoder.encode(pin),'PBKDF2',false,['deriveBits'])
    const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:encoder.encode(salt),iterations:600000},secret,256)
    return btoa(String.fromCharCode(...new Uint8Array(bits)))
  }
  $('openObservations').onclick=()=>{
    panel.showModal()
    if(!local && !online){
      status.textContent='Conectează contul părintelui în Backup și așteaptă sincronizarea.'
      return
    }
    showGate()
  }
  $('obsClose').onclick=()=>panel.close()
  panel.addEventListener('close',()=>{
    session++
    clearTimeout(timer)
    gate.reset()
    gate.hidden=view.hidden=true
    result.replaceChildren()
    status.textContent=''
  })
  document.addEventListener('visibilitychange',()=>{if(document.hidden && panel.open)panel.close()})
  function lockLater(){
    clearTimeout(timer)
    timer=setTimeout(()=>panel.close(),300000)
  }
  for(const type of ['pointerdown','keydown','scroll'])panel.addEventListener(type,lockLater)
  gate.onsubmit=async e=>{
    e.preventDefault()
    const token=session
    $('obsUnlock').disabled=true
    try{
      const saved=JSON.parse(localStorage.getItem(key)||'null')
      if(!saved && confirm.value!==code.value){status.textContent='Codurile diferă. Repetă același cod.';return}
      const salt=saved?.salt||crypto.randomUUID()
      const hash=await digest(code.value,salt)
      if(!panel.open || token!==session || (!local && !online))return
      gate.reset()
      if(saved && saved.hash!==hash){status.textContent='Cod incorect.';code.focus();return}
      if(!saved)localStorage.setItem(key,JSON.stringify({salt,hash}))
      gate.hidden=true
      view.hidden=false
      lockLater()
      render()
    }catch{status.textContent='Nu am putut deschide jurnalul. Verifică spațiul liber și conexiunea securizată.'}
    finally{$('obsUnlock').disabled=false}
  }
  function add(parent,tag,text){
    const el=document.createElement(tag)
    el.textContent=text
    parent.append(el)
    return el
  }
  const date=d=>d.split('-').reverse().join('.')
  const duration=ms=>{
    const s=Math.floor(ms/1000)
    return s>=60?Math.floor(s/60)+' min '+s%60+' s':ms && !s?'<1 s':s+' s'
  }
  const list=obj=>Object.entries(obj).map(([k,n])=>k+' × '+n).join(', ')||'—'
  function render(){
    const {periods,daily}=reports.observationReport()
    const {current,previous}=periods[range]
    for(const button of panel.querySelectorAll('[data-days]'))button.setAttribute('aria-pressed',String(+button.dataset.days===range))
    status.textContent=(online?'Date sincronizate și locale':'Doar acest browser')+' · '+date(current.start)+' – '+date(current.end)+' · Azi este o zi în curs.'
    result.replaceChildren()
    const heading=text=>add(result,'h3',text)
    const hint=text=>add(result,'p',text).className='obsHint'
    if(!current.days && !previous.days){
      hint('Încă nu avem observații în aceste două perioade. Jurnalul începe la prima vizită în Lumea Mayei sau la primul joc după actualizare.')
      return
    }
    if(!current.days || !previous.days)hint('Lipsesc date pentru una dintre perioade. Zilele fără înregistrări nu înseamnă că Maya a renunțat la joacă.')
    if(current.partial||previous.partial)hint('Cel puțin o zi a depășit limita de 600 de acțiuni. Numărul acțiunilor este incomplet.')
    function table(title,rows){
      heading(title)
      const table=add(result,'table','')
      const head=table.createTHead().insertRow()
      for(const label of ['Indicator','Acum','Înainte'])add(head,'th',label).scope='col'
      const body=table.createTBody()
      for(const [label,get] of rows){
        const tr=body.insertRow()
        add(tr,'th',label).scope='row'
        for(const p of [current,previous])add(tr,'td',p.days?get(p):'Fără date')
      }
    }
    const recent=daily.filter(d=>d.date>=current.start)
    if(recent.length){
      heading('Timp activ pe zile')
      const max=Math.max(1,...recent.map(d=>d.worldMs+(d.active.Jocuri||0)))
      add(result,'p','Mov pentru Lumea Mayei și verde pentru jocuri. Alege o zi pentru a vedea acțiunile.')
      for(const d of recent){
        const games=d.active.Jocuri||0
        const button=add(result,'button','')
        button.className='obsDay'
        add(button,'span',date(d.date).slice(0,5))
        const track=add(button,'span','')
        track.className='obsBar'
        for(const ms of [d.worldMs,games])add(track,'span','').style.width=(100*ms/max)+'%'
        add(button,'span',duration(d.worldMs+games))
        button.setAttribute('aria-label',date(d.date)+' · Lumea Mayei '+duration(d.worldMs)+' · Jocuri '+duration(games))
        button.onclick=()=>{
          const details=$('obs-'+d.date)
          details.open=true
          details.querySelector('summary').focus()
          details.scrollIntoView({block:'start'})
        }
      }
    }
    table('În ansamblu',[
      ['Interval',p=>date(p.start)+' – '+date(p.end)],
      ['Zile cu date',p=>p.days+' din '+range],
      ['Timp activ în Lumea Mayei',p=>duration(p.ms)],
      ['Prima zonă deschisă în fiecare zi',p=>list(p.firstArea)],
      ['Prima cameră sau primul joc al zilei',p=>list(p.first)],
      ['Jocuri după Lumea Mayei în aceeași zi',p=>list(p.afterWorld)]
    ])
    const names=[...new Set([...current.rooms,...previous.rooms].map(r=>r.name))]
    table('Locuri și reveniri',names.map(name=>[name,p=>{
      const r=p.rooms.find(r=>r.name===name)
      return r?duration(r.ms)+' · '+r.visits+' intrări în '+r.days+' zile'+
        (['Jocuri','Harta'].includes(name)?'':'\n'+r.free+' libere · '+(r.visits-r.free)+' ghidate sau automate'):'—'
    }]))
    hint('Timp estimat pe dispozitive. Numărăm cel mult 30 de secunde după fiecare interacțiune și oprim cronometrul când pagina pierde focusul. O intrare ghidată urmează pasul propus de poveste.')
    table('Creații și explorare',[
      ['Timp în modul Construiesc',p=>duration(p.building)],
      ['Timp în modul Decorez',p=>duration(p.decorating)],
      ['Zile cu modificări la creații din zile anterioare',p=>list(p.edits)],
      ['Piese adăugate / mutate',p=>p.added+' / '+p.moved],
      ['Șterse / puse la loc',p=>p.removed+' / '+p.restored],
      ['Obiecte adăugate',p=>list(p.objects)],
      ['La prima apariție în cele 60 de zile',p=>p.newItems.join(' ')||'—'],
      ['Linii desenate / șterse',p=>p.lines+' / '+p.erased],
      ['Culori folosite',p=>list(p.colors)],
      ['Plante puse / udate / culese',p=>[p.plants,p.water,p.harvest].join(' / ')]
    ])
    table('Aventuri și încercări',[
      ['Durate alese în pași',p=>list(p.lengths)],
      ['Schimbări de durată',p=>list(p.adjustments)],
      ['Încheiate din cele începute în interval',p=>p.starts?p.completedHere+' din '+p.starts:'—'],
      ['Aventuri reluate / finalizate',p=>p.resumed+' / '+p.completed],
      ['Pași încheiați',p=>p.steps],
      ['Încercări / răspunsuri greșite',p=>p.tries+' / '+p.mistakes],
      ['Reîncercări după o greșeală',p=>p.retries+' · '+p.later+' în altă zi'],
      ['Răspuns schimbat la reîncercare',p=>p.retries?p.changed+' din '+p.retries:'—'],
      ['Răspuns corect la reîncercare',p=>p.retries?p.corrected+' din '+p.retries:'—'],
      ['Ce a ales pentru Piu',p=>list(p.social)]
    ])
    hint('O reîncercare se numără în ziua noului răspuns la același pas. O alegere pentru Piu nu primește calificativ. Poți întreba „Ce ai fi vrut să încerci și altfel?”')
    table('Cele 19 jocuri opționale',[
      ['Zile cu jocuri',p=>p.gameDays],['Jocuri deschise',p=>list(p.games)],
      ['Timp activ pe joc',p=>Object.entries(p.gameTimes).map(([name,ms])=>name+' · '+duration(ms)).join('\n')||'—'],
      ['Partide reluate',p=>list(p.gameReturns)],['Partide terminate',p=>p.gameEnds]
    ])
    heading('Pe zile · de la cea mai recentă')
    for(const d of recent.reverse()){
      const details=add(result,'details','')
      details.id='obs-'+d.date
      add(details,'summary',date(d.date)+' · '+duration(Object.values(d.active).reduce((a,b)=>a+b,0))+' cu jocuri · '+d.events.length+' acțiuni'+(d.partial?' · incomplet':''))
      details.ontoggle=()=>{
        if(!details.open || details.querySelector('ol'))return
        add(details,'p',Object.entries(d.active).map(([k,v])=>k+' · '+duration(v)).join(' / '))
        const ol=add(details,'ol','')
        for(const [time,place,type,value] of d.events){
          let info=value
          if(type==='Încercare')info='pas '+String(value[0]).split('.')[0]+' · '+value[1]+' · '+(value[2]?'corect':'de reluat')
          if(type==='Rest liber')info=value[0]+' lei · '+(value[2]?'corect':'de reluat')
          add(ol,'li',[new Date(time).toLocaleTimeString('ro-RO'),place,type,info].filter(v=>v!=='').join(' · '))
        }
      }
    }
  }
  for(const button of panel.querySelectorAll('[data-days]'))button.onclick=()=>{range=+button.dataset.days;render()}
  $('obsExport').onclick=()=>{
    if(!panel.open || view.hidden || (!local && !online))return
    const link=document.createElement('a')
    const data={versiune:1,exportat:new Date().toISOString(),sursa:online?'Firebase și acest browser':'Date locale',
      campuriEveniment:['timpUnixMs','loc','acțiune','detaliu','idAventurăSauPartidăSauDataCreației'],...reports.observationReport()}
    link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
    link.download='Observatii-Maya-'+observations.calendar(new Date())+'.json'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),60000)
  }
  return {connection}
})()
