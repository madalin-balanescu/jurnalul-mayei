'use strict'
const opinions=(()=>{
  const storage='maya30:pareri:1'
  const subjects=['Scrisul','Calculele','Logica','Emoțiile','Banii','Cititul','Misiunea în familie']
  const prompts=[
    ['stare','Cum te-ai simțit?',['Bucuroasă','Liniștită','Curioasă','Obosită','Supărată']],
    ['dificultate','Cum ți s-a părut?',['Prea ușor','Potrivit','Prea greu']],
    ['preferat','Ce ți-a plăcut cel mai mult?',[...subjects,'Altceva']],
    ['maiMult','Ce ai vrea mai des?',[...subjects,'Mai multe pauze']]
  ]
  const icons=[['😄','😌','🤔','🥱','😟'],['🪶','🎯','⛰️'],['✍️','🔢','🧩','💛','🐷','📖','🏡','✨'],['✍️','🔢','🧩','💛','🐷','📖','🏡','🌿']]
  let step,draft
  function history(){
    const list=JSON.parse(localStorage.getItem(storage)||'[]')
    if(!Array.isArray(list))throw Error()
    return list
  }
  function show(){
    const complete=step===prompts.length
    $('opinionBack').hidden=!step
    $('opinionNext').hidden=!complete
    $('opinionSkip').hidden=complete
    $('opinionStatus').textContent=''
    $('opinionStep').textContent=complete?'Mira te ascultă':'Mira te întreabă · '+(step+1)+' din '+prompts.length
    $('opinionArt').style.backgroundImage='url("'+dailyArt(draft.zi-1,'story')+'")'
    $('opinionAnswers').replaceChildren()
    if(complete){
      $('opinionQuestion').textContent='Ce ai mai vrea să îmi spui?'
      $('opinionNote').hidden=false
      $('opinionStatus').textContent='Poți scrie câteva cuvinte sau poți salva direct. Părintele îți poate citi răspunsurile.'
    }else{
      $('opinionNote').hidden=true
      const [key,title,options]=prompts[step]
      $('opinionQuestion').textContent=title
      options.forEach((value,i)=>{
        const b=document.createElement('button')
        const face=document.createElement('span')
        face.setAttribute('aria-hidden','true')
        face.textContent=icons[step][i]
        b.append(face,value)
        b.setAttribute('aria-pressed',String(draft[key]===value))
        b.onclick=()=>{draft[key]=value;step++;show()}
        $('opinionAnswers').append(b)
      })
    }
    $('opinionQuestion').focus()
  }
  function open(source){
    draft={zi:day+1,lectie:lessons[day].title,moment:source}
    step=0
    $('opinionNote').value=''
    $('opinionBox').showModal()
    show()
  }
  $('opinionSkip').onclick=()=>{delete draft[prompts[step][0]];step++;show()}
  $('opinionBack').onclick=()=>{if(step){step--;show()}}
  $('opinionClose').onclick=()=>$('opinionBox').close()
  $('opinionNext').onclick=()=>{
    if(!$('opinionBox').open)return
    const note=$('opinionNote').value.trim()
    if(!note && !prompts.some(([key])=>draft[key]))return $('opinionBox').close()
    try{
      const data=history()
      data.push({...draft,mesaj:note,data:new Date().toISOString()})
      localStorage.setItem(storage,JSON.stringify(data))
      $('opinionBox').close()
      $(draft.moment==='test'?'testOpinion':'lessonOpinion').textContent='Mulțumesc pentru răspuns! ♥'
      reports.changed()
    }catch{
      $('opinionStatus').textContent='Nu am putut salva. Verifică spațiul de pe tabletă și încearcă din nou.'
    }
  }
  function count(){
    try{
      const data=reports.exportData(false)
      const memory=inkMemory.summary()
      $('memoryExportOption').hidden=!memory?.total
      const include=$('includeMemory').checked && memory?.total
      if(memory)$('memoryExportLabel').textContent='Include memoria Mirei · '+memory.total+' imagini · '+memory.revizuiteDeParinte+' revizuite de părinte'
      const last=data.partide.filter(p=>p.evaluareMemorie?.mutari).at(-1)?.evaluareMemorie
      const recall=last?' Ultima partidă de memorie · '+last.mutari+' mutări, '+last.explorari+' explorări, '+
        (last.ocazii?last.reamintite+' din '+last.ocazii+' perechi cunoscute regăsite.':'încă fără perechi cunoscute de evaluat.'):''
      const n=data.raspunsuri.length
      $('opinionExport').textContent='Exportă raportul · feedback ('+n+')'
      $('opinionExport').disabled=!include&&!n&&!data.rezultate.length&&!data.incercari.length&&!data.testeFinalizate.length&&!data.partide.length
      $('opinionExportStatus').textContent=data.sursa+' · '+data.rezultate.length+' rezultate · '+data.partide.length+' sesiuni de joc și antrenament · '+data.greseli.length+' încercări greșite cu detalii.'+recall+
        (include?' Fișierul conține scrisul și transcrierile Mayei.'+(!memory.sincronizat?' Sincronizare incompletă.':''):
          !memory && !trial && location.protocol!=='file:'?' Pentru imagini, conectează Backup și așteaptă sincronizarea.':'')
    }catch{$('opinionExportStatus').textContent='Răspunsurile locale nu sunt disponibile.'}
  }
  $('includeMemory').onchange=count
  $('opinionExport').onclick=()=>{
    try{
      const data=reports.exportData($('includeMemory').checked)
      const link=document.createElement('a')
      link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
      link.download='Raport-Maya-'+new Date().toISOString().slice(0,10)+'.json'
      $('album').append(link)
      link.click()
      link.remove()
      setTimeout(()=>URL.revokeObjectURL(link.href),60000)
      $('opinionExportStatus').textContent='Fișier pregătit. Îl poți atașa în conversație pentru analiză.'
    }catch{$('opinionExportStatus').textContent='Nu pot pregăti fișierul. Încearcă din nou.'}
  }
  $('testOpinion').onclick=()=>open('test')
  $('lessonOpinion').onclick=()=>open('lecție')
  return {count}
})()
