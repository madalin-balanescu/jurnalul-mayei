'use strict'
const readingStats=(()=>{
  function clean(s){
    return s.normalize('NFC').replaceAll('ş','ș').replaceAll('ţ','ț').replaceAll('Ş','Ș').replaceAll('Ţ','Ț').replace(/\s+/gu,' ').trim()
  }
  // Align before counting differences so an omission does not shift every later token.
  function differences(a,b,visit){
    const costs=Array.from({length:a.length+1},()=>new Uint16Array(b.length+1))
    for(let i=0;i<=a.length;i++)costs[i][0]=i
    for(let j=0;j<=b.length;j++)costs[0][j]=j
    for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
      costs[i][j]=a[i-1]===b[j-1]?costs[i-1][j-1]:
        1+Math.min(costs[i-1][j-1],costs[i][j-1],costs[i-1][j])
    }
    let i=a.length,j=b.length
    while(i||j){
      if(i&&j&&a[i-1]===b[j-1]){i--;j--;continue}
      const prev=costs[i][j]-1
      if(i&&j&&costs[i-1][j-1]===prev)visit(a[--i],b[--j],i,j)
      else if(i&&costs[i-1][j]===prev)visit(a[--i],null,i,j)
      else visit(null,b[--j],i,j)
    }
  }
  // Keep the link to the original rows out of serialized statistics.
  const examples=new WeakMap()
  function count(map,citit,corect,row,left,right){
    const key=JSON.stringify([citit,corect])
    if(!map.has(key)){
      const pair={citit,corect,aparitii:0}
      map.set(key,pair)
      examples.set(pair,[])
    }
    const pair=map.get(key),list=examples.get(pair)
    pair.aparitii++
    if(list.at(-1)?.row!==row)list.push({row,hits:[]})
    list.at(-1).hits.push({left,right})
  }
  function mistakes(lists,read,truth,row){
    const words=s=>Array.from(s.matchAll(/\p{L}+/gu))
    const left=words(read),right=words(truth)
    const tokens=matches=>matches.map(m=>m[0])
    differences(tokens(left),tokens(right),(a,b,i,j)=>{
      const x=a?left[i].index:null,y=b?right[j].index:null
      count(lists.cuvinte,a,b,row,x,y)
      if(!a||!b)return
      const lettersA=[...a],lettersB=[...b]
      // Word offsets and DOM text slices use UTF-16 indices.
      const offset=(letters,n)=>letters.slice(0,n).join('').length
      differences(lettersA,lettersB,(from,to,k,l)=>{
        count(lists.litere,from,to,row,from?x+offset(lettersA,k):null,to?y+offset(lettersB,l):null)
      })
    })
  }
  const date=new Intl.DateTimeFormat('ro-RO',{timeZone:'Europe/Bucharest',year:'numeric',month:'2-digit',day:'2-digit'})
  function monday(t){
    const parts=Object.fromEntries(date.formatToParts(t).map(p=>[p.type,p.value]))
    const start=new Date(Date.UTC(+parts.year,+parts.month-1,+parts.day))
    start.setUTCDate(start.getUTCDate()-(start.getUTCDay()+6)%7)
    return start.toISOString().slice(0,10)
  }
  function metrics(){
    return {randuri:0,corecteInitial:0,corecteAfisate:0,reparate:0,deteriorate:0}
  }
  function record(stat,first,shown){
    stat.randuri++
    if(first)stat.corecteInitial++
    if(shown)stat.corecteAfisate++
    if(!first&&shown)stat.reparate++
    if(first&&!shown)stat.deteriorate++
  }
  function analyze(entries){
    const rows=entries.filter(e=>!e.legacy && e.parent?.text?.trim() &&
      typeof e.raw==='string' && typeof e.shown==='string' && Number.isFinite(e.created))
    const total=metrics(),later=metrics(),weeks=new Map()
    const lists=()=>({litere:new Map(),cuvinte:new Map()})
    const initial=lists(),shown=lists()
    // Only the most recent saved review of each row is available in Firebase.
    const corrections=rows.filter(e=>Number.isFinite(e.reviewedAt)&&clean(e.shown)!==clean(e.parent.text))
      .sort((a,b)=>a.reviewedAt-b.reviewedAt)
    for(const row of rows){
      const truth=clean(row.parent.text),raw=clean(row.raw),displayed=clean(row.shown)
      const key=monday(row.created)
      if(!weeks.has(key))weeks.set(key,{luni:key,...metrics()})
      const prior=corrections[0]===row?corrections[1]:corrections[0]
      if(prior && prior.reviewedAt<row.created)record(later,raw===truth,displayed===truth)
      record(total,raw===truth,displayed===truth)
      record(weeks.get(key),raw===truth,displayed===truth)
      if(raw!==truth)mistakes(initial,raw,truth,row)
      if(displayed!==truth)mistakes(shown,displayed,truth,row)
    }
    function rank(list){
      const sorted=m=>Array.from(m.values()).sort((a,b)=>b.aparitii-a.aparitii)
      return {litere:sorted(list.litere),cuvinte:sorted(list.cuvinte)}
    }
    return {total,dupaCorecturi:later,saptamani:[...weeks.values()].sort((a,b)=>a.luni.localeCompare(b.luni)),
      primaCitire:rank(initial),textAfisat:rank(shown)}
  }
  const number=n=>n.toLocaleString('ro-RO',{maximumFractionDigits:1})
  const pct=(n,total)=>number(100*n/total)+'%'
  const delta=(m)=>((m.corecteAfisate>m.corecteInitial)?'+':'')+number(100*(m.corecteAfisate-m.corecteInitial)/m.randuri)
  function node(tag,text,cls){
    const el=document.createElement(tag)
    if(text!==undefined)el.textContent=text
    if(cls)el.className=cls
    return el
  }
  function bars(m){
    const group=node('div',undefined,'statBars')
    for(const [name,n] of [['Prima citire',m.corecteInitial],['Cu memorie',m.corecteAfisate]]){
      const bar=node('progress')
      bar.max=m.randuri
      bar.value=n
      bar.setAttribute('aria-label',name)
      group.append(node('span',name),bar,node('b',pct(n,m.randuri)+' ('+n+'/'+m.randuri+')'))
    }
    return group
  }
  const matches=pair=>examples.get(pair)||[]
  const pairLabel=pair=>(pair.citit??'∅')+' → '+(pair.corect??'∅')
  function marked(label,text,token,hits,side){
    const line=node('p'),value=node('span')
    line.append(node('b',label),value)
    let pos=0
    if(token){
      const starts=hits.map(hit=>hit[side]).sort((a,b)=>a-b)
      for(const start of starts){
        value.append(text.slice(pos,start),node('mark',text.slice(start,start+token.length)))
        pos=start+token.length
      }
    }
    value.append(text.slice(pos)||(!text?'Fără transcriere':''))
    return line
  }
  function showExamples(pair,stage,key,preview,editor){
    const dialog=$('confusionDialog'),list=$('confusionRows')
    const rows=matches(pair),first=stage==='primaCitire'
    const heading=pairLabel(pair)
    dialog.dataset.stage=stage
    dialog.dataset.kind=key
    dialog.dataset.pair=heading
    $('confusionTitle').textContent=heading
    $('confusionInfo').textContent=(first?'Prima citire':'Ce a afișat Mira')+' · '+
      pair.aparitii+(pair.aparitii===1?' apariție':' apariții')+' · '+rows.length+(rows.length===1?' rând':' rânduri')
    const limit=dialog.open?Math.max(10,list.childElementCount):10
    list.replaceChildren()
    function add(amount){
      const from=list.childElementCount
      for(const {row,hits} of rows.slice(from,from+amount)){
        const block=node('section')
        const title='Ziua '+row.day+' · '+(row.diary?'Jurnalul meu':'Scriu')+' · Rândul '+row.number
        const context=new Date(row.created).toLocaleString('ro-RO')+(hits.length>1?' · '+hits.length+' apariții':'')
        block.append(node('strong',title),node('small',context),preview(row))
        block.append(marked(first?'Prima citire':'Mira a afișat',clean(first?row.raw:row.shown),pair.citit,hits,'left'))
        block.append(marked('Ai confirmat',clean(row.parent.text),pair.corect,hits,'right'))
        if(row.raw!==row.shown){
          block.append(node('small',(first?'Mira a afișat „':'Prima citire a fost „')+(first?row.shown:row.raw)+'”.'))
        }
        block.append(editor(row))
        list.append(block)
      }
      $('confusionMore').hidden=list.childElementCount>=rows.length
    }
    add(limit)
    $('confusionMore').onclick=()=>add(10)
    function canDiscard(){
      const input=list.querySelector('form input')
      return !input || input.value===input.defaultValue || confirm('Renunți la modificările nesalvate?')
    }
    $('confusionBack').onclick=()=>{if(canDiscard())dialog.close()}
    dialog.oncancel=e=>{if(!canDiscard())e.preventDefault()}
    dialog.onclose=()=>{if(!dialog.open)clearExamples()}
    if(!dialog.open){
      dialog.showModal()
      dialog.scrollTop=0
    }
  }
  function clearExamples(){
    const dialog=$('confusionDialog')
    if(dialog.open)dialog.close()
    dialog.oncancel=null
    $('confusionBack').onclick=null
    $('confusionFeedback').textContent=''
    delete $('confusionFeedback').dataset.saved
    $('confusionMore').onclick=null
    $('confusionRows').replaceChildren()
    $('confusionTitle').textContent=$('confusionInfo').textContent=''
    delete dialog.dataset.pair
  }
  function render(stats,preview,editor){
    const dialog=$('confusionDialog')
    // Keep an active editor intact while Firebase refreshes the counts behind it.
    if(dialog.open && !$('confusionRows').querySelector('form')){
      const {stage,kind,pair}=dialog.dataset
      const current=stats[stage][kind].find(item=>pairLabel(item)===pair)
      if(current)showExamples(current,stage,kind,preview,editor)
      else{
        $('confusionRows').replaceChildren()
        $('confusionMore').hidden=true
        $('confusionMore').onclick=null
        $('confusionInfo').textContent='Această confuzie nu mai apare în rândurile verificate.'
      }
    }
    const out=$('statBody'),m=stats.total
    const stage=$('statStage')?.value||'textAfisat'
    out.replaceChildren()
    if(!m.randuri){
      out.append(node('p','Confirmă sau corectează un rând pentru a vedea statisticile. Exemplele vechi fără data citirii nu intră în calcul.'))
      return
    }
    out.append(node('h3','Rânduri citite exact'),bars(m),
      node('p','Schimbare de '+delta(m)+' puncte procentuale. Din '+m.randuri+' rânduri, memoria a corectat '+m.reparate+' și a schimbat greșit '+m.deteriorate+'.'))
    const later=stats.dupaCorecturi
    out.append(node('h3','Citiri după corecturile tale'))
    if(later.randuri){
      out.append(bars(later),node('p','Schimbare de '+delta(later)+' puncte procentuale pe rândurile citite după o corectură salvată la un alt rând.'))
    }else out.append(node('p','Aici vei vedea comparația după ce verifici și rânduri citite ulterior unei corecturi salvate.'))
    out.append(node('h3','Evoluție săptămânală'))
    const recent=stats.saptamani.at(-1),previous=stats.saptamani.at(-2)
    if(previous){
      const trend=100*(recent.corecteAfisate/recent.randuri-previous.corecteAfisate/previous.randuri)
      out.append(node('p','Cu memorie, în ultimele două săptămâni cu date, proporția rândurilor citite exact a fost '+
        pct(previous.corecteAfisate,previous.randuri)+' → '+pct(recent.corecteAfisate,recent.randuri)+
        ' ('+(trend>0?'+':'')+number(trend)+' pp).'))
    }else out.append(node('p','Vei vedea evoluția când ai rânduri verificate din cel puțin două săptămâni.'))
    const weeks=node('div',undefined,'statWeeks')
    for(const w of [...stats.saptamani].reverse()){
      const label=w.luni.split('-').reverse().join('.')
      weeks.append(node('strong','Săptămâna din '+label+' · '+delta(w)+' pp'),bars(w))
    }
    out.append(weeks)
    const choice=node('select')
    choice.setAttribute('aria-label','Etapa recunoașterii')
    choice.add(new Option('Ce a afișat Mira','textAfisat'))
    choice.add(new Option('Prima citire','primaCitire'))
    choice.id='statStage'
    choice.value=stage
    const pairs=node('div',undefined,'statPairs')
    function refresh(){
      pairs.replaceChildren()
      for(const [key,title] of [['litere','Litere'],['cuvinte','Cuvinte']]){
        const col=node('div')
        col.append(node('strong',title))
        const data=stats[choice.value][key]
        if(!data.length)col.append(node('p','Nicio confuzie observată.'))
        for(const pair of data.slice(0,5)){
          const item=node('button')
          item.type='button'
          item.setAttribute('aria-haspopup','dialog')
          item.setAttribute('aria-label','Vezi rândurile pentru '+pairLabel(pair)+' ×'+pair.aparitii)
          item.onclick=()=>showExamples(pair,choice.value,key,preview,editor)
          item.append(node('span',pairLabel(pair)),node('b','×'+pair.aparitii+' ›'))
          col.append(item)
        }
        pairs.append(col)
      }
    }
    choice.onchange=refresh
    refresh()
    out.append(node('h3','Cele mai frecvente confuzii'),choice,node('p','Apasă pe o pereche pentru a vedea scrisul Mayei și textul confirmat de tine. ∅ indică o omisiune sau un adaos.'),pairs,
      node('p','Comparăm aceleași rânduri revizuite, inclusiv majusculele și punctuația. Procentul poate varia mult dacă verifici puține rânduri sau doar citirile nesigure. „pp” înseamnă puncte procentuale.'))
  }
  return {analyze,render,matches,clearExamples}
})()
