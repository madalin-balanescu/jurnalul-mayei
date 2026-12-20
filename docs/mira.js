'use strict'
const mira=(()=>{
  // Half resolution is sufficient for handwriting, with one grid cell measuring 48 px.
  const width=1200,height=480,cell=48
  const layer=$('miraLayer'),guide=layer.getContext('2d',{willReadFrequently:true})
  const ink=document.createElement('canvas')
  ink.width=width
  ink.height=height
  const pen=ink.getContext('2d',{willReadFrequently:true})
  let model=[],revision=0,version=0,lastLogged='',visible=true
  function mask(context){
    const rgba=context.getImageData(0,0,width,height).data
    const sums=new Int32Array((width+1)*(height+1))
    for(let y=0;y<height;y++){
      let row=0
      for(let x=0;x<width;x++){
        if(rgba[(y*width+x)*4+3]>55)row++
        sums[(y+1)*(width+1)+x+1]=row+sums[y*(width+1)+x+1]
      }
    }
    function count(x,y,w,h){
      const a=Math.max(0,Math.floor(x)),b=Math.min(width,Math.ceil(x+w))
      const c=Math.max(0,Math.floor(y))*(width+1),d=Math.min(height,Math.ceil(y+h))*(width+1)
      if(b<=a||d<=c)return 0
      return sums[d+b]-sums[d+a]-sums[c+b]+sums[c+a]
    }
    function bounds(x=0,y=0,w=width,h=height){
      if(!count(x,y,w,h))return null
      while(!count(x,y,1,h)){x++;w--}
      while(!count(x+w-1,y,1,h))w--
      while(!count(x,y,w,1)){y++;h--}
      while(!count(x,y+h-1,w,1))h--
      return {x,y,w,h}
    }
    return {bounds,count}
  }
  function runs(start,end,exists,gap){
    const list=[]
    for(let n=start;n<end;n++){
      if(!exists(n))continue
      const last=list.at(-1)
      if(!last||n-last.end>gap)list.push({start:n,end:n+1})
      else last.end=n+1
    }
    return list
  }
  function boxes(data,y,h,gap){
    const groups=runs(0,width,x=>data.count(x,y,1,h)>0,gap)
    return groups.map(g=>data.bounds(g.start,y,g.end-g.start,h)).filter(b=>b&&data.count(b.x,b.y,b.w,b.h)>3)
  }
  function equations(d){
    const {tasks,lines}=notebook.exercise(d,lessons[d])
    return tasks.map((task,i)=>task.replace(/□+/,lines[i].match(/\d+/)[0]))
  }
  function issue(text,box,state='review',detected=''){
    return {text,box,state,detected}
  }
  function checkMath(data,d){
    const expected=equations(d)
    const groups=runs(0,height,y=>data.count(0,y,width,1)>1,11)
    const rows=groups.map(g=>boxes(data,g.start,g.end-g.start,1)).filter(r=>r.length)
    const found=rows.map(row=>row.map(box=>symbols.read(ink,box)).join(''))
    const detected=found.join(' / ')
    const tip=(text,box,state)=>issue(text,box,state,detected)
    if(!rows.length)return tip('Începe cu prima cifră din „Scrie tu”.',null,'empty')
    let spacing
    for(let r=0;r<expected.length;r++){
      const target=expected[r],row=rows[r],value=found[r]
      const prefix='Rândul '+(r+1)+'. '
      if(!row)return tip('Mai ai un calcul. Scrie-l pe rândul următor.',{x:48,y:48+r*96,w:target.length*48,h:48})
      if(value.length!==target.length){
        let i=0
        while(i<value.length&&value[i]===target[i])i++
        const prev=row[Math.max(0,i-1)]
        const next=row[i]||{x:Math.min(width-45,prev.x+cell),y:prev.y,w:40,h:prev.h}
        if(value.length<target.length && value===target.slice(0,i)+target.slice(i+1)){
          const mark={...next,x:i?Math.min(width-42,prev.x+cell):Math.max(0,next.x-cell),w:38}
          if(i>target.indexOf('=')||(d===2&&i===2))
            return tip(prefix+'Aici lipsește o cifră. Numără încă o dată.',mark)
          return tip(prefix+'Verifică dacă ai scris „'+target[i]+'” aici. Lasă o căsuță pentru fiecare semn.',mark)
        }
        if(i===value.length && i<target.length)return tip(prefix+'Continuă calculul aici. Scrie și rezultatul.',next)
        return tip(prefix+'Nu disting toate semnele. Scrie fiecare cifră și semn în pătrățelul lui.',next,'uncertain')
      }
      for(let i=0;i<row.length;i++){
        const b=row[i],ch=value[i]
        if(ch==='?')return tip(prefix+'Nu citesc sigur acest semn. Încearcă să îl scrii mai clar, în mijlocul căsuței.',b,'uncertain')
        if(ch!==target[i]){
          const rhs=i>target.indexOf('=')
          const hint=rhs?'Verifică rezultatul lui '+target.split('=')[0]+'.':d===2&&i===2?'Numără de la 5 la 8. Câți pași faci?':'În model apare „'+target[i]+'”.'
          return tip(prefix+'Aici văd „'+ch+'”. '+hint,b,'different')
        }
        if(!spacing && (b.w>cell+5||b.h>cell+5))spacing=tip('Încearcă să încadrezi semnul în pătrățel.',b)
        if(!spacing && i && b.x-(row[i-1].x+row[i-1].w)<3)spacing=tip('Lasă puțin loc între aceste două semne.',b)
      }
    }
    if(rows.length>expected.length)return tip('Mai văd semne aici. Verifică dacă fac parte din calcul.',rows[expected.length][0],'uncertain')
    return spacing||tip('Citesc '+found.join(' și ')+'. Calculele se potrivesc cu exercițiul!',null,'match')
  }
  function drawLine(text){
    const baseline=95
    guide.font='400 75px Playwrite'
    const size=Math.min(75,Math.floor(75*1100/guide.measureText(text).width))
    guide.font='400 '+size+'px Playwrite'
    guide.fillStyle='#5940b4'
    guide.fillText(text,42,baseline)
    let left=42
    model=Array.from(text,(ch,i)=>{
      const right=42+Math.round(guide.measureText(text.slice(0,i+1)).width)
      const part={ch,x:left,y:0,w:right-left,h:142,index:i}
      left=right
      return part
    })
  }
  function drawMath(d){
    guide.font='800 35px Nunito'
    guide.textAlign='center'
    notebook.exercise(d,lessons[d]).tasks.forEach((s,r)=>{
      for(let i=0;i<s.length;i++){
        const x=cell*(1+i),y=cell*(1+r*2)
        guide.fillStyle='#5633ae'
        if(s[i]==='□'){
          guide.fillStyle='#f3aa00'
          guide.fillRect(x+3,y+3,42,42)
        }else guide.fillText(s[i],x+24,y+36)
      }
    })
    guide.textAlign='left'
  }
  function missed(goal,data,b,radius=6){
    let total=0,lost=0
    for(let x=b.x;x<b.x+b.w;x+=2)for(let y=b.y;y<b.y+b.h;y+=2){
      if(!goal.count(x,y,2,2))continue
      total++
      if(!data.count(x-radius,y-radius,radius*2+2,radius*2+2))lost++
    }
    return total?lost/total:0
  }
  function checkLine(data){
    const bounds=data.bounds()
    const text=model.map(m=>m.ch).join('')
    const goal=mask(guide)
    const line=goal.bounds()
    if(!line)return issue('Modelul se încarcă. Mai încearcă o dată.',null,'uncertain')
    const actual=data.bounds(0,0,width,165)
    if(!actual)return issue('Începe pe primul rând. Așază literele pe linia albastră.',bounds)
    if(actual.w>line.w*.75 && actual.h>line.h*.7 && Math.abs(actual.y-line.y)>12 && Math.abs(actual.y+actual.h-line.y-line.h)>12){
      const offset=actual.y-line.y
      if(Math.sign(offset)===Math.sign(actual.y+actual.h-line.y-line.h))
        return issue((offset>0?'Ridică':'Coboară')+' puțin scrisul. Așază literele pe linia albastră.',{x:line.x,y:90,w:line.w,h:10})
    }
    const similar=missed(goal,data,line,9)<.46
    if(!similar && (!visible||actual.x>120||actual.w>line.w*.66)){
      return freeWriting(data,text,actual)
    }
    for(const part of model){
      const {x,w,ch,index}=part
      const box=goal.bounds(x,0,w,142)
      if(ch===' '){
        if(w>12&&data.count(x+5,45,w-10,52)>28 && missed(data,goal,{x:x+5,y:45,w:w-10,h:52},4)>.55)
          return issue('Lasă un mic spațiu între aceste cuvinte.',{x,y:45,w,h:52})
        continue
      }
      if(!box)continue
      if(index===text.length-1 && ch==='.'){
        const end=line.x+line.w
        if(!data.count(end-8,81,18,22))return issue('Pune punct după propoziție.',{x:end-10,y:83,w:14,h:16})
        continue
      }
      if(actual.x+actual.w<x-8)return issue('Continuă aici cu „'+ch+'”.',box)
      if(ch==='.' && !data.count(x-3,81,w+6,21))return issue('Pune punct după propoziție.',box)
      if(!data.count(x-2,0,w+4,142))return issue('Verifică dacă ai scris „'+ch+'” în locul marcat.',box)
      const top=/[ăâîÎij]/.test(ch),bottom=/[șț]/.test(ch)
      if(top||bottom){
        const mark=top?{x,y:box.y,w,h:12}:{x,y:box.y+box.h-12,w,h:12}
        if(!data.count(mark.x-3,mark.y-4,mark.w+6,mark.h+8))
          return issue('La „'+ch+'”, verifică semnul de '+(top?'sus.':'jos.'),mark)
      }
      if(/\d/.test(ch)){
        const digit=data.bounds(x,0,w,142)
        if(digit){
          const seen=symbols.read(ink,digit)
          if(/\d/.test(seen)&&seen!==ch)return issue('Cifra pare „'+seen+'”. Compar-o cu „'+ch+'” din model.',digit,'different',seen)
        }
      }
      const missing=missed(goal,data,box)
      if(missing>.29){
        const word=text.slice(0,index).split(' ').at(-1)+text.slice(index).split(' ')[0]
        if(index===0&&actual.y>box.y+15)return issue('Începe cu „'+ch+'” mare. Urcă până la linia de sus.',box)
        return issue('Privește „'+ch+'” din „'+word+'”. Urmărește încet forma din model.',box)
      }
      if(missed(data,goal,{x,y:0,w,h:142},7)>.35)
        return issue('La „'+ch+'”, încearcă să rămâi mai aproape de contur.',box)
    }
    if(actual.x+actual.w>line.x+line.w+28)return issue('Mai văd ceva după punct. Verifică sfârșitul rândului.',{x:line.x+line.w,y:25,w:actual.x+actual.w-line.x-line.w,h:90},'uncertain')
    return issue('Ai urmărit bine formele din model. Citește acum propoziția cu voce tare.',null,'match')
  }
  function freeWriting(data,text,actual){
    if(actual.h<25)return issue('Încearcă litere puțin mai înalte. Urcă până la linia subțire.',actual)
    const words=boxes(data,0,143,16)
    const last=words.at(-1)
    if(!last)return issue('Mai încearcă o dată pe primul rând.',actual,'uncertain')
    if(actual.w<140)return issue('Mai ai de scris. Citește modelul și continuă propoziția.',actual)
    if(actual.y+actual.h<81)return issue('Așază literele mai jos, pe linia albastră.',actual)
    if(words.length===1 && text.includes(' '))return issue('Lasă între cuvinte un loc cât o literă mică.',actual)
    if(words.length===text.split(' ').length){
      const expected=text.split(' ')
      for(let i=0;i<words.length;i++){
        const token=expected[i],b=words[i]
        if(/^\d+$/.test(token)){
          const value=boxes(data,0,143,1).filter(t=>t.x>=b.x&&t.x<b.x+b.w).map(t=>symbols.read(ink,t)).join('')
          if(/^\d+$/.test(value)&&value!==token)return issue('Citesc „'+value+'”. În model este „'+token+'”. Verifică numărul.',b,'different',value)
        }
        if(!/[gpqyjfșț]/.test(token) && b.y+b.h>110)return issue('Ridică puțin cuvântul „'+token+'” până la linia albastră.',b)
      }
    }
    const marks=boxes(data,0,143,0)
    const dot=marks.at(-1)
    if(dot&&dot.w>14&&dot.h>14)return issue('Verifică dacă ai pus punct după ultimul cuvânt.',{x:Math.min(1170,last.x+last.w),y:78,w:25,h:23},'uncertain')
    return issue('Nu disting sigur fiecare literă. Arată modelul și compară pe rând cuvintele.',actual,'uncertain')
  }
  function clear(changed=true){
    handwriting.cancel()
    if(changed)revision++
    $('hero').classList.remove('reviewing')
    $('miraNote').hidden=true
    $('miraMark').hidden=true
  }
  function toggle(){
    layer.hidden=!visible
    $('toggleTrace').textContent=visible?'Ascund ghidul':'Arată ghidul'
    $('toggleTrace').setAttribute('aria-pressed',String(visible))
  }
  function prepare(){
    clear()
    lastLogged=''
    const run=++version
    guide.clearRect(0,0,width,height)
    model=[]
    if($('paperModel').hidden)return
    toggle()
    const math=page===lessons[day].mathPage
    const render=()=>{
      if(run!==version)return
      guide.clearRect(0,0,width,height)
      if(math)drawMath(day)
      else drawLine($('copyLine').textContent)
    }
    const font=math?'800 35px Nunito':'400 75px Playwrite'
    if(document.fonts.check(font))render()
    else document.fonts.load(font).then(render).catch(()=>{})
  }
  function display(result){
    const {box,text,state}=result
    $('hero').classList.add('reviewing')
    $('miraNote').hidden=false
    $('miraTitle').textContent=state==='match'?'Mira · Ai reușit!':state==='empty'?'Mira · Începem împreună':'Mira · Hai să verificăm'
    $('miraText').textContent=text
    $('miraMark').hidden=!box
    if(box){
      const x=Math.max(0,box.x-7),y=Math.max(0,box.y-7)
      Object.assign($('miraMark').style,{left:x/12+'%',top:y/4.8+'%',width:Math.min(width-x,box.w+14)/12+'%',height:Math.min(height-y,box.h+14)/4.8+'%'})
    }
    if($('hero').getBoundingClientRect().bottom<60)$('hero').scrollIntoView({block:'start'})
  }
  function verify(){
    if(active)return
    const diary=day<30 && page===lessons[day].mathPage+2
    if(!diary && $('paperModel').hidden)return $('check').showModal()
    pen.clearRect(0,0,width,height)
    pen.drawImage(canvas,0,0,width,height)
    const data=mask(pen)
    const math=page===lessons[day].mathPage
    if(!data.bounds()||data.count(0,0,width,height)<18){
      if(diary)return $('check').showModal()
      return display(issue(math?'Scrie întâi calculul pe pătrățele.':'Scrie întâi propoziția pe primul rând.',null,'empty'))
    }
    if(diary || (!math && (!visible || data.count(0,170,width,height-170)>80))){
      const lines=runs(0,height,y=>data.count(0,y,width,1)>1,15).map(g=>({
        bounds:data.bounds,box:data.bounds(0,g.start,width,g.end-g.start),
        parts:boxes(data,g.start,g.end-g.start,0)
      })).filter(({box:b})=>b && b.w>=4 && b.h>=12)
      if(!lines.length)return display(issue('Încearcă litere puțin mai înalte. Urcă până la linia subțire.',data.bounds()))
      const target=diary?'':$('copyLine').textContent
      return handwriting.review(ink,lines,target,advice=>{
        display(advice)
        if(!diary && revision!==lastLogged){
          reports.track(day,'citirea scrisului liber',target,null,target,null,{verificareAutomata:true,ghid:visible})
          lastLogged=revision
        }
      })
    }
    const result=math?checkMath(data,day):checkLine(data)
    display(result)
    const expected=math?equations(day).join(' / '):$('copyLine').textContent
    const id=[day,page,revision,expected,result.text].join('|')
    if(id!==lastLogged){
      // A suggestion about a child's handwriting is not a scored error.
      reports.track(day,math?'calcul pe pătrățele':'scris pe rânduri',math?lessons[day].math:expected,
        result.detected||null,expected,result.state==='match'?true:null,
        {observatie:result.text,ghid:visible,verificareAutomata:true})
      lastLogged=id
    }
  }
  $('toggleTrace').onclick=()=>{clear(false);visible=!visible;toggle()}
  $('reveal').onclick=verify
  $('solution').onclick=()=>$('check').showModal()
  $('closeMira').onclick=()=>clear(false)
  return {prepare,clear,verify}
})()
