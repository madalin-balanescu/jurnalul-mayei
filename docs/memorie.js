'use strict'
const inkMemory=(()=>{
  const profile='maya-handwriting-v1',outbox='maya30:ink:',migrated='maya30:inkMigrated'
  const portable=location.protocol==='file:'
  let incoming={},authorized=false,online=false,limit=10,entries=[]
  const panel=$('memoryPanel')
  let analysis,rendered,historyId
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
    const values={},latest=new Map()
    for(const k of Object.keys(localStorage)){
      if(!k.startsWith(outbox))continue
      const id=k.slice(outbox.length)
      if(!/^[saph]-[a-f0-9-]{36}$/.test(id))continue
      values[id]=localStorage.getItem(k)
      if(!id.startsWith('h-'))continue
      const version=parse(values[id])
      if(!version || version.archived || !/^[a-f0-9-]{36}$/.test(version.sample))continue
      const last=latest.get(version.sample)
      if(!last || version.at>last.at || (version.at===last.at && version.nonce>last.nonce))
        latest.set(version.sample,version)
    }
    // Send all offline edits and the current label in the same Firebase update.
    for(const [sample,version] of latest)values['p-'+sample]=JSON.stringify(version)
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
    const history=new Map()
    for(const key of all){
      if(!key.startsWith('h-'))continue
      const revision=value(key)
      if(!revision?.sample || !revision.text || key!=='h-'+revision.nonce)continue
      if(!history.has(revision.sample))history.set(revision.sample,new Map())
      history.get(revision.sample).set(revision.nonce,revision)
    }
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
      const byVersion=history.get(id)||new Map()
      if(parent)byVersion.set(parent.nonce,{...parent,at:parent.at??reviewedAt})
      const revisions=[...byVersion.values()].sort((a,b)=>
        Number(b.nonce===parent?.nonce)-Number(a.nonce===parent?.nonce) || b.at-a.at)
      entries.push({...sample,id,parent,child,text,revisions,reviewedAt,time:local[approval]?Date.now():incoming[approval]?.time||0})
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
    if(historyId)renderHistory()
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
    if(historyId)$('revisionSync').textContent=!online?'Offline · Modificările se trimit la reconectare.':
      Object.keys(pending()).length?'Salvat local · Se sincronizează…':'Sincronizat cu Firebase.'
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
    if(historyId)closeHistory()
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
  function saveReview(row,value,restoredFrom=null){
    const text=value.normalize('NFC').replace(/\s+/gu,' ').trim()
    if(!text)return 'Scrie transcrierea înainte de a salva.'
    if(!authorized)return 'Reconectează contul părintelui.'
    const current=entries.find(r=>r.id===row.id)
    if(!current || current.parent?.nonce!==row.parent?.nonce)
      return 'Transcrierea s-a schimbat pe alt dispozitiv. Copiază textul tău și redeschide rândul pentru a compara.'
    if(text===current.parent?.text)return
    try{
      const prior=current.revisions[0]
      // Preserve the last label written by a client without version history.
      if(prior && !incoming['h-'+prior.nonce] && !localStorage.getItem(outbox+'h-'+prior.nonce)){
        const nonce=prior.nonce||crypto.randomUUID()
        queue('h-'+nonce,{...prior,nonce,sample:row.id,archived:true})
      }
      const nonce=crypto.randomUUID()
      const at=Math.max(Date.now(),(prior?.at||0)+1)
      queue('h-'+nonce,{sample:row.id,nonce,text,at,restoredFrom,
        before:current.text||current.shown,previous:prior?.nonce||null})
      localStorage.removeItem(outbox+'p-'+row.id)
    }
    catch{return 'Spațiu insuficient. Corectura nu a fost salvată.'}
  }
  function historyButton(row){
    const button=document.createElement('button')
    button.className='revisionButton'
    button.textContent='Istoric ('+row.revisions.length+')'
    button.setAttribute('aria-haspopup','dialog')
    button.onclick=()=>{
      historyId=row.id
      $('revisionNotice').textContent=''
      renderHistory()
      status()
      $('revisionHistory').showModal()
      $('revisionHistory').scrollTop=0
    }
    return button
  }
  function closeHistory(){
    historyId=null
    $('revisionHistory').close()
    $('revisionList').replaceChildren()
    $('revisionOriginal').replaceChildren()
    $('revisionNotice').textContent=$('revisionSync').textContent=''
  }
  $('revisionClose').onclick=closeHistory
  $('revisionHistory').onclose=()=>{if(!$('revisionHistory').open && historyId)closeHistory()}
  function renderHistory(){
    const row=entries.find(e=>e.id===historyId)
    if(!row?.parent)return closeHistory()
    const original=document.createElement('strong')
    original.textContent=row.legacy?'Exemplu vechi · imagine redusă':
      'Ziua '+row.day+' · '+(row.diary?'Jurnalul meu':'Scriu')+' · Rândul '+row.number
    const reading=document.createElement('p')
    reading.textContent='Mira a citit „'+(row.shown||'…')+'”.'
    $('revisionOriginal').replaceChildren(original,preview(row),reading)
    const list=$('revisionList')
    list.replaceChildren()
    const versions=row.revisions.slice()
    if(row.shown?.trim())versions.push({text:row.shown,initial:true,at:row.legacy?null:row.created})
    for(const [i,v] of versions.entries()){
      const card=document.createElement('section')
      const title=document.createElement('strong'),when=document.createElement('small')
      title.textContent=v.initial?'Textul afișat de Mira':v.restoredFrom?'Revenire':v.archived||v.before===undefined?'Transcriere salvată':
        v.text===v.before?'Confirmare':'Corectură'
      if(!i){
        title.textContent+=' · Versiunea activă'
        card.className='activeRevision'
      }
      when.textContent=v.at?new Date(v.at).toLocaleString('ro-RO'):'Data nu este disponibilă'
      card.append(title,when)
      if(v.before && v.before!==v.text){
        const previous=document.createElement('p')
        previous.textContent='Înainte · '+v.before
        card.append(previous)
      }
      const text=document.createElement('p')
      text.className='revisionText'
      text.textContent=v.text
      card.append(text)
      if(v.text!==row.parent.text){
        const restore=document.createElement('button')
        restore.textContent='Revino la această versiune'
        restore.onclick=()=>{
          if(!confirm('Revii la „'+v.text+'”? Versiunea actuală rămâne în istoric.'))return
          const error=saveReview(row,v.text,v.initial?'initial':v.nonce)
          if(!error)rebuild()
          $('revisionNotice').textContent=error||'Am restaurat transcrierea și am actualizat memoria și statisticile.'
          $('revisionHistory').scrollTop=0
        }
        card.append(restore)
      }
      list.append(card)
    }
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
    const actions=document.createElement('div')
    actions.className='revisionActions'
    actions.append(edit,historyButton(row))
    return actions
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
    if(row.parent){
      const history=historyButton(row)
      input.addEventListener('input',()=>{history.disabled=input.value!==row.text})
      block.append(history)
    }
    return block
  }
  function render(){
    const filter=$('memoryFilter').value
    const flagged=filter==='uncertain'
    const list=entries.filter(row=>{
      if(flagged)return priority(row)
      if(filter==='changes')return row.parent && (row.revisions.length>1 || row.parent.text!==row.shown || (row.parent.before && row.parent.before!==row.parent.text))
      return filter==='all'||(filter==='done')===!!row.parent
    })
    if(filter==='changes')list.sort((a,b)=>b.revisions[0].at-a.revisions[0].at)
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
