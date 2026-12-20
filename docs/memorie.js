'use strict'
const inkMemory=(()=>{
  const profile='maya-handwriting-v1',outbox='maya30:ink:',migrated='maya30:inkMigrated'
  const portable=location.protocol==='file:'
  let incoming={},authorized=false,online=false,limit=10,entries=[]
  const panel=$('memoryPanel')
  let analysis,rendered
  function statistics(){
    return analysis??=readingStats.analyze(entries)
  }
  function showStats(){
    if(!authorized || !panel.open || !$('memoryStats').open)return
    rendered=statistics()
    readingStats.render(rendered,preview,exampleEditor)
  }
  $('memoryStats').ontoggle=()=>{if(!rendered || rendered!==analysis)showStats()}
  function notify(){window.dispatchEvent(new Event('journalchange'))}
  function queue(id,data){
    localStorage.setItem(outbox+id,JSON.stringify(data))
    notify()
  }
  function pending(){
    const values={}
    for(const k of Object.keys(localStorage)){
      if(!k.startsWith(outbox))continue
      const id=k.slice(outbox.length)
      if(/^[sap]-[a-f0-9-]{36}$/.test(id))values[id]=localStorage.getItem(k)
    }
    return values
  }
  function valid(e){
    return e && ['line','word'].includes(e.kind) && /^[A-P]{384}$/.test(e.shape) &&
      Number.isFinite(e.ratio) && e.ratio>0 && typeof e.original==='string'
  }
  function migrate(){
    if(localStorage.getItem(migrated))return
    const old=parse(localStorage.getItem(profile))
    for(const f of (Array.isArray(old)?old:[]).filter(valid).slice(-200)){
      if(!f.text)continue
      queue('s-'+crypto.randomUUID(),{legacy:true,features:[f],raw:f.original,shown:f.text,created:Date.now()})
    }
    localStorage.setItem(migrated,'1')
  }
  function capture(rows,target,features){
    if(trial||portable)return
    migrate()
    rows.forEach((row,i)=>{
      const data={day:day+1,diary:!target,number:i+1,raw:row.text,shown:row.value,score:row.score,created:Date.now(),
        image:row.preview.toDataURL('image/png'),features:features(row,row.text)}
      const id=crypto.randomUUID()
      queue('s-'+id,data)
      row.sample=id
    })
  }
  function confirmRows(rows){
    for(const row of rows)if(row.sample)queue('a-'+row.sample,{text:row.value})
    if(authorized)rebuild()
  }
  function parse(v){
    try{return JSON.parse(v)}catch{return null}
  }
  function rebuild(){
    const local=pending()
    const value=k=>parse(local[k]??incoming[k]?.value)
    const all=new Set([...Object.keys(incoming),...Object.keys(local)])
    entries=[]
    for(const key of all){
      if(!key.startsWith('s-'))continue
      const sample=value(key)
      if(!Array.isArray(sample?.features)||!sample.features.length||!sample.features.every(valid))continue
      const id=key.slice(2)
      const parent=value('p-'+id),child=value('a-'+id)
      const text=parent?.text||child?.text||(sample.legacy?sample.shown:'')
      const approval=parent?'p-'+id:child?'a-'+id:key
      const reviewedAt=parent && !local['p-'+id]?incoming['p-'+id]?.time:null
      entries.push({...sample,id,parent,child,text,reviewedAt,time:local[approval]?Date.now():incoming[approval]?.time||0})
    }
    entries.sort((a,b)=>b.created-a.created)
    analysis=null
    showStats()
    const learned=new Map()
    // Parent labels win for identical shapes, even when a tablet reconnects later.
    const confirmed=entries.filter(e=>typeof e.text==='string' && e.text)
      .sort((a,b)=>Number(!!a.parent)-Number(!!b.parent)||a.time-b.time||a.id.localeCompare(b.id))
    for(const row of confirmed){
      const tokens=row.text.split(' ')
      for(const f of row.features){
        const text=f.index===undefined?row.text:tokens.length===row.raw.split(' ').length?tokens[f.index]:null
        if(!text)continue
        const k=f.kind+f.shape
        learned.delete(k)
        learned.set(k,{...f,text})
      }
    }
    const list=[...learned.values()].slice(-200)
    if(list.length)localStorage.setItem(profile,JSON.stringify(list))
    else localStorage.removeItem(profile)
    status()
    if($('album').open)opinions.count()
    if(panel.open){
      if(panel.querySelector('[data-draft]'))$('memoryRefresh').hidden=false
      else render()
    }
  }
  // Use the same decision for the first reading and for later parent review.
  const confidenceLimit=.78
  function uncertain(value,score,learned){
    return !value?.trim() || (!learned && Number.isFinite(score) && score>=0 && score<confidenceLimit)
  }
  function priority(row){
    return !row.parent && !row.legacy && uncertain(row.shown,row.score,row.shown!==row.raw)
  }
  function status(){
    const count=entries.filter(e=>!e.parent).length
    const flagged=entries.filter(priority).length
    $('uncertainOption').textContent='Citiri nesigure ('+flagged+')'
    $('reviewInk').textContent='Memoria Mirei · '+count+' de verificat'
    if($('confusionDialog').open && $('confusionFeedback').dataset.saved){
      $('confusionFeedback').textContent=!online?'Corectură salvată local. O trimit la reconectare.':
        Object.keys(pending()).length?'Corectură salvată local. Se sincronizează…':'Corectură sincronizată. Memoria și statisticile sunt actualizate.'
    }
    $('memoryStatus').textContent=entries.length+' exemple · '+count+' de verificat · '+flagged+' citiri nesigure. '+
      (!online?'Fără conexiune. Retrimit automat când revine internetul.':
        Object.keys(pending()).length?'Modificări în așteptare.':'Sincronizat cu Firebase.')
  }
  function receive(data){
    migrate()
    authorized=online=true
    incoming=data
    $('reviewInk').hidden=false
    rebuild()
  }
  function offline(){
    online=false
    if(authorized)status()
    if($('album').open)opinions.count()
  }
  function disconnect(){
    incoming={}
    if(authorized){
      try{rebuild()}catch{localStorage.removeItem(profile)}
    }
    online=authorized=false
    entries=[]
    if($('album').open)opinions.count()
    $('reviewInk').hidden=true
    rendered=analysis=null
    $('memoryStats').open=false
    $('statBody').replaceChildren()
    if($('confusionDialog').open)readingStats.clearExamples()
    panel.close()
    $('memoryList').replaceChildren()
  }
  function acknowledge(sent){
    for(const [id,value] of Object.entries(sent)){
      if(localStorage.getItem(outbox+id)===value)localStorage.removeItem(outbox+id)
    }
    if(authorized)rebuild()
  }
  function preview(row){
    if(/^data:image\/png;base64,/.test(row.image)){
      const img=document.createElement('img')
      img.alt='Rândul scris de Maya'
      img.src=row.image
      return img
    }
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
    canvas.width=256
    canvas.height=96
    const f=row.features[0]
    for(let i=0;i<384;i++){
      g.fillStyle='rgba(41,37,77,'+((f.shape.charCodeAt(i)-65)/15)+')'
      g.fillRect(i%32*8,Math.floor(i/32)*8,8,8)
    }
    return canvas
  }
  function summary(){
    if(!authorized)return null
    return {
      total:entries.length,
      revizuiteDeParinte:entries.filter(e=>e.parent).length,
      corectateDeParinte:entries.filter(e=>e.parent && e.parent.text!==e.shown).length,
      originale:entries.filter(e=>!e.legacy && e.image).length,
      sincronizat:online && !Object.keys(pending()).length
    }
  }
  function exportData(){
    const stats=summary()
    if(!stats)return null
    // Export the reviewed history, independent of filters and the active 200-example index.
    const exemple=entries.map(row=>{
      const original=!row.legacy && /^data:image\/png;base64,/.test(row.image)
      const parent=row.parent?.text??null
      const child=row.child?.text??null
      return {
        id:row.id,zi:row.day??null,rand:row.number??null,
        activitate:row.legacy?'import':row.diary?'Jurnalul meu':'Scriu',
        dataCitirii:!row.legacy && Number.isFinite(row.created)?new Date(row.created).toISOString():null,
        tipExemplu:row.features[0].kind==='word'?'cuvânt':'rând',
        tipImagine:original?'original':'miniatură reconstruită',
        imaginePng:original?row.image:preview(row).toDataURL('image/png'),
        dataRevizuirii:Number.isFinite(row.reviewedAt)?new Date(row.reviewedAt).toISOString():null,
        primaCitire:row.raw,textAfisat:row.shown,scorOCR:row.score??null,
        confirmareExercitiu:child,revizuireParinte:parent,
        transcriereConfirmata:parent??child??(row.legacy?row.shown:null),
        sursaConfirmarii:parent!==null?'părinte':child!==null?'exercițiu':row.legacy?'import':null
      }
    })
    return {...stats,statistici:statistics(),exemple}
  }
  function saveReview(row,value){
    const text=value.normalize('NFC').replace(/\s+/gu,' ').trim()
    if(!text)return 'Scrie transcrierea înainte de a salva.'
    if(!authorized)return 'Reconectează contul părintelui.'
    const current=entries.find(r=>r.id===row.id)
    if(!current || current.parent?.nonce!==row.parent?.nonce)
      return 'Transcrierea s-a schimbat pe alt dispozitiv. Copiază textul tău și redeschide rândul pentru a compara.'
    try{queue('p-'+row.id,{text,nonce:crypto.randomUUID()})}
    catch{return 'Spațiu insuficient. Corectura nu a fost salvată.'}
  }
  function exampleEditor(row){
    const edit=document.createElement('button')
    edit.className='editReading'
    edit.textContent='Modifică transcrierea'
    edit.onclick=()=>{
      const feedback=$('confusionFeedback')
      delete feedback.dataset.saved
      feedback.textContent=''
      const form=document.createElement('form')
      const input=document.createElement('input')
      const hint=document.createElement('small')
      hint.textContent='Scrie exact ce vezi în imagine, inclusiv eventualele greșeli ale Mayei.'
      input.setAttribute('aria-label','Transcrierea rândului')
      input.maxLength=160
      input.autocomplete='off'
      input.spellcheck=false
      input.defaultValue=row.parent.text
      const save=document.createElement('button'),cancel=document.createElement('button')
      save.className='primary'
      save.textContent='Salvează corectura'
      cancel.type='button'
      cancel.textContent='Anulează'
      const error=document.createElement('small')
      error.setAttribute('role','alert')
      cancel.onclick=()=>{
        form.remove()
        showStats()
        const button=Array.from($('confusionRows').querySelectorAll('.editReading')).find(el=>el.dataset.id===row.id)
        const target=button||$('confusionBack')
        target.focus({preventScroll:true})
      }
      form.onsubmit=e=>{
        e.preventDefault()
        const message=saveReview(row,input.value)
        if(message){
          error.textContent=message
          input.focus()
          return
        }
        form.remove()
        feedback.dataset.saved='1'
        rebuild()
        feedback.focus()
      }
      form.append(hint,input,save,cancel,error)
      edit.after(form)
      input.focus()
    }
    edit.dataset.id=row.id
    return edit
  }
  function card(row){
    const block=document.createElement('article')
    const title=document.createElement('strong'),source=document.createElement('small')
    title.textContent=row.legacy?'Exemplu vechi · imagine redusă':
      'Ziua '+row.day+' · '+(row.diary?'Jurnalul meu':'Scriu')+' · Rândul '+row.number+' · '+new Date(row.created).toLocaleString('ro-RO')
    source.textContent='Mira a citit „'+(row.shown||'…')+'”. '+
      (row.raw!==row.shown?'Prima citire „'+(row.raw||'…')+'”. ':'')+
      (row.child?'Confirmat pe tabletă „'+row.child.text+'”. ':'')+(row.parent?'Revizuit de părinte.':'De verificat.')
    const controls=document.createElement('div')
    controls.className='row'
    const input=document.createElement('input'),button=document.createElement('button')
    input.setAttribute('aria-label','Transcrierea corectă')
    input.maxLength=160
    input.value=row.text||row.shown
    input.autocomplete='off'
    input.oninput=()=>{block.dataset.draft='1';button.textContent='Salvează corectura'}
    button.className='primary'
    button.textContent='Confirmă'
    button.onclick=()=>{
      const message=saveReview(row,input.value)
      if(message){
        source.textContent=message
        input.focus()
        return
      }
      delete block.dataset.draft
      button.disabled=true
      button.textContent='Salvat local'
      rebuild()
    }
    controls.append(input,button)
    block.append(title)
    if(priority(row)){
      const badge=document.createElement('span')
      badge.className='readingFlag'
      const percent=Math.floor(row.score*1000)/10
      badge.textContent=row.shown?.trim()?'Citire nesigură · '+percent.toLocaleString('ro-RO')+'% încredere':'Fără transcriere'
      block.append(badge)
    }
    block.append(preview(row),source,controls)
    return block
  }
  function render(){
    const filter=$('memoryFilter').value
    const flagged=filter==='uncertain'
    const list=flagged?entries.filter(priority):entries.filter(e=>filter==='all'||(filter==='done')===!!e.parent)
    if(flagged){
      const rank=row=>row.shown?.trim()?row.score:-1
      list.sort((a,b)=>rank(a)-rank(b))
      $('memoryHint').textContent='Întâi apar rândurile fără transcriere, apoi citirile sub '+Math.round(confidenceLimit*100)+'% încredere, în ordine crescătoare. Scorul se referă la citirea Mirei.'
    }
    $('memoryHint').hidden=!flagged
    $('memoryList').replaceChildren(...list.slice(0,limit).map(card))
    if(!list.length)$('memoryList').textContent=flagged?'Nu mai ai citiri nesigure de verificat.':'Nu sunt rânduri în această listă.'
    $('memoryMore').hidden=list.length<=limit
    $('memoryRefresh').hidden=true
  }
  $('memoryFilter').onchange=()=>{limit=10;render()}
  $('memoryMore').onclick=()=>{limit+=10;render()}
  $('memoryRefresh').onclick=render
  $('reviewInk').onclick=()=>{if(authorized){render();panel.showModal();showStats()}}
  $('memoryBack').onclick=()=>panel.close()
  $('startTrial').onclick=()=>{
    const url=new URL(location.href)
    if(trial)url.searchParams.delete('proba')
    else{
      clearJournal(window.sessionStorage)
      url.searchParams.set('proba','1')
    }
    location.assign(url)
  }
  if(portable){
    $('cloud').hidden=false
    $('cloudLabel').textContent='Opțiuni'
    $('cloudTitle').textContent='Jurnal local'
    $('cloudInfo').textContent='Copia portabilă nu sincronizează datele cu Firebase.'
  }
  if(trial || portable){
    $('cloudButtons').hidden=true
    for(const p of document.querySelectorAll('#backup > p:not(#cloudInfo)'))p.hidden=true
  }
  if(trial){
    $('cloudLabel').textContent='Mod de probă'
    $('cloudTitle').textContent='Mod de probă'
    $('cloudInfo').textContent='Probele rămân numai în această filă. Backup este oprit.'
    $('startTrial').textContent='Înapoi la jurnalul Mayei'
    $('resetHelp').textContent='Poți relua proba fără să modifici jurnalul Mayei.'
  }
  function clearJournal(store){
    for(const k of Object.keys(store))if(k.startsWith('maya30:')||k===profile)store.removeItem(k)
  }
  $('resetJournal').onclick=()=>{
    if(authorized||!$('logout').hidden)return
    if(!confirm(trial?'Reiei proba de la ziua 1?':
      'Ștergi progresul, paginile, raportul, memoria și schimbările nesincronizate din acest browser? Datele din Firebase rămân și pot reveni la reconectare.'))return
    if(active)finish()
    dirty=false
    clearJournal(localStorage)
    location.reload()
  }
  return {uncertain,summary,exportData,capture,confirmRows,receive,pending,acknowledge,offline,disconnect}
})()
