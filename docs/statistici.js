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
      if(i&&j&&costs[i-1][j-1]===prev)visit(a[--i],b[--j])
      else if(i&&costs[i-1][j]===prev)visit(a[--i],null)
      else visit(null,b[--j])
    }
  }
  function count(map,citit,corect){
    const key=JSON.stringify([citit,corect])
    if(!map.has(key))map.set(key,{citit,corect,aparitii:0})
    map.get(key).aparitii++
  }
  function mistakes(lists,read,truth){
    const words=s=>s.match(/\p{L}+/gu)||[]
    differences(words(read),words(truth),(a,b)=>{
      count(lists.cuvinte,a,b)
      if(a&&b)differences([...a],[...b],(x,y)=>count(lists.litere,x,y))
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
      if(raw!==truth)mistakes(initial,raw,truth)
      if(displayed!==truth)mistakes(shown,displayed,truth)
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
  function render(stats){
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
          const item=node('div')
          item.append(node('span',(pair.citit??'∅')+' → '+(pair.corect??'∅')),node('b','×'+pair.aparitii))
          col.append(item)
        }
        pairs.append(col)
      }
    }
    choice.onchange=refresh
    refresh()
    out.append(node('h3','Cele mai frecvente confuzii'),choice,node('p','Citirea Mirei → textul confirmat de tine. ∅ indică o omisiune sau un adaos.'),pairs,
      node('p','Comparăm aceleași rânduri revizuite, inclusiv majusculele și punctuația. Procentul poate varia mult dacă verifici puține rânduri sau doar citirile nesigure. „pp” înseamnă puncte procentuale.'))
  }
  return {analyze,render}
})()
