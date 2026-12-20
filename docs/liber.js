'use strict'
const handwriting=(()=>{
  let loading
  async function load(){
    const assets=window.ocrAssets
    const binary=async name=>{
      if(assets)return Uint8Array.from(atob(assets[name]),c=>c.charCodeAt(0))
      const response=await fetch('ocr/'+name)
      if(!response.ok)throw Error('Missing '+name)
      return new Uint8Array(await response.arrayBuffer())
    }
    const module='ort.wasm.bundle.min.mjs'
    const [ort,model,wasm,alphabet]=await Promise.all([
      import(assets?'data:text/javascript;base64,'+assets[module]:'./ocr/'+module),
      binary('latin.onnx'),binary('ort-wasm-simd-threaded.wasm'),binary('alphabet.json')
    ])
    ort.env.logLevel='error'
    ort.env.wasm.numThreads=1
    if(assets)ort.env.wasm.wasmPaths={mjs:'data:text/javascript;base64,'+assets['ort-wasm-simd-threaded.mjs']}
    ort.env.wasm.wasmBinary=wasm
    const session=await ort.InferenceSession.create(model,{executionProviders:['wasm'],logSeverityLevel:3})
    return {ort,session,letters:JSON.parse(new TextDecoder().decode(alphabet))}
  }
  function crop(source,b,w,h,pad=0){
    const c=document.createElement('canvas')
    c.width=w
    c.height=h
    const g=c.getContext('2d')
    g.imageSmoothingQuality='high'
    g.drawImage(source,b.x,b.y,b.w,b.h,pad,pad,w-pad*2,h-pad*2)
    return c
  }
  function normalize(s){
    return s.normalize('NFC').replaceAll('ş','ș').replaceAll('ţ','ț').replaceAll('Ş','Ș').replaceAll('Ţ','Ț').replace(/\s+/g,' ').trim()
  }
  async function read(source,b){
    loading??=load().catch(error=>{loading=null;throw error})
    const {ort,session,letters}=await loading
    const w=Math.min(1536,Math.max(32,Math.round(42*b.w/b.h)+6))
    const row=crop(source,b,w,48,3)
    const pixels=row.getContext('2d').getImageData(0,0,w,48).data
    const stride=Math.max(320,Math.ceil(w/8)*8)
    const plane=stride*48
    const input=new Float32Array(3*plane)
    for(let i=0;i<w*48;i++){
      const j=(i%w)+Math.floor(i/w)*stride
      input[j]=input[j+plane]=input[j+2*plane]=1-pixels[i*4+3]/127.5
    }
    const out=await session.run({[session.inputNames[0]]:new ort.Tensor('float32',input,[1,3,48,stride])})
    const {data,dims:[,steps,n]}=out[session.outputNames[0]]
    if(n!==letters.length)throw Error('Unexpected OCR alphabet '+n)
    const breaks=[]
    let prev=0,text='',score=0,count=0
    for(let t=0;t<steps;t++){
      const base=t*n
      let best=0
      for(let j=1;j<n;j++)if(data[base+j]>data[base+best])best=j
      if(best && best!==prev){
        if(letters[best]===' ' && text && !text.endsWith(' '))breaks.push(b.x+b.w*((t+.5)*stride/steps-3)/(w-6))
        text+=letters[best]
        score+=data[base+best]
        count++
      }
      prev=best
    }
    return {text:normalize(text),breaks,score:score/(count||1)}
  }
  // Only explicitly labelled examples enter the local nearest-neighbour index.
  const key='maya-handwriting-v1'
  function memory(){
    try{
      const list=JSON.parse(localStorage.getItem(key))
      if(Array.isArray(list))return list.filter(e=>typeof e?.text==='string' && typeof e.shape==='string' && e.shape.length===384).slice(-200)
    }catch{}
    return []
  }
  function feature(source,b,kind){
    const rgba=crop(source,b,32,12).getContext('2d').getImageData(0,0,32,12).data
    let shape=''
    for(let i=3;i<rgba.length;i+=4)shape+=String.fromCharCode(65+(rgba[i]>>4))
    return {shape,ratio:b.w/b.h,kind}
  }
  function nearest(f,examples,raw,uncertain=false){
    let best=.93,next=0,label=''
    for(const e of examples){
      // A confident new reading, especially a different number, wins over memory.
      const alternative=e.original!==raw
      if(alternative && (!uncertain || f.kind!=='word' || !/^\p{L}{3,}$/u.test(e.text) || /\d/.test(raw)))continue
      if(f.kind!==e.kind || Math.abs(Math.log(f.ratio/e.ratio))>.18)continue
      let dot=0,a=0,b=0
      for(let i=0;i<f.shape.length;i++){
        const x=f.shape.charCodeAt(i)-65,y=e.shape.charCodeAt(i)-65
        dot+=x*y
        a+=x*x
        b+=y*y
      }
      const score=dot/Math.sqrt(a*b)
      if(alternative && score<.965)continue
      if(score>best){
        if(e.text!==label)next=best===.93?next:best
        best=score
        label=e.text
      }else if(e.text!==label)next=Math.max(next,score)
    }
    return best-next>.025 && (f.kind==='word' || best>.981)?label:''
  }
  function wordBoxes(row,n){
    const {parts,box}=row
    if(n===1)return [box]

    const gaps=parts.slice(1).map((b,i)=>({i:i+1,size:b.x-parts[i].x-parts[i].w}))
      .sort((a,b)=>b.size-a.size).slice(0,n-1)
    if(gaps.length<n-1 || gaps.some(g=>g.size<Math.max(4,box.h*.08))){
      if(row.breaks.length!==n-1)return []
      const ends=[...row.breaks,box.x+box.w]
      let left=box.x
      const result=[]
      for(const end of ends){
        const right=Math.round(end)
        if(right-left<4 || right>box.x+box.w)return []
        const b=row.bounds(left,box.y,right-left,box.h)
        if(!b)return []
        result.push(b)
        left=right
      }
      return result
    }
    const ends=gaps.map(g=>g.i).sort((a,b)=>a-b).concat(parts.length)
    let start=0
    return ends.map(end=>{
      const group=parts.slice(start,end)
      start=end
      const x=group[0].x,y=Math.min(...group.map(p=>p.y))
      return {x,y,w:group.at(-1).x+group.at(-1).w-x,h:Math.max(...group.map(p=>p.y+p.h))-y}
    })
  }
  function examples(row,text){
    const words=text.split(' '),regions=wordBoxes(row,words.length)
    const original=row.text.split(' ')
    const result=[{...row.line,text,original:row.text}]
    if(original.length!==words.length)return result
    regions.forEach((box,i)=>{
      if(words[i].length>1 && box.w>=12 && box.h>=12)
        result.push({...feature(row.image,box,'word'),index:i,text:words[i],original:original[i]})
    })
    return result
  }
  function personalize(row,list){
    const exact=nearest(row.line,list,row.text)
    if(exact)return exact
    const words=row.text.split(' ')
    const regions=wordBoxes(row,words.length)
    regions.forEach((b,i)=>{
      const known=nearest(feature(row.image,b,'word'),list,words[i],row.score<.88)
      if(known)words[i]=known
    })
    return words.join(' ')
  }
  function feedback(rows,expected){
    const text=rows.map(r=>r.value).join(' ').trim()
    const first=rows[0]
    const tip=(text,box=first.box)=>({text,box,state:'uncertain'})
    const uncertain=rows.find(r=>inkMemory.uncertain(r.value,r.score,r.learned||r.confirmed))
    if(uncertain)return tip('Nu sunt sigură că am citit bine. Verifică rândul împreună cu mine.',uncertain.box)
    if(/^\p{Ll}/u.test(text))return tip('Începe propoziția cu literă mare.')
    if(expected){
      const target=expected.split(' '),got=text.split(' ')
      for(let i=0;i<target.length;i++){
        if(got[i]===target[i])continue
        if(!got[i])return tip('Continuă cu „'+target[i]+'”.',rows.at(-1).box)
        let j=i
        for(const row of rows){
          const n=row.value.split(' ').length
          if(j>=n){j-=n;continue}
          const b=wordBoxes(row,n)[j]||row.box
          if(got[i]+'.'===target[i])return tip('Verifică punctul după „'+got[i]+'”.',b)
          if(got[i]===target[i+1])return tip('Ai scris și „'+target[i]+'” înainte de „'+got[i]+'”?',b)
          if(got[i]===target[i]+target[i+1])return tip('Lasă loc între „'+target[i]+'” și „'+target[i+1]+'”.',b)
          const bare=s=>s.normalize('NFD').replace(/\p{M}/gu,'')
          if(bare(got[i])===bare(target[i]))return tip('Privește semnele literelor din „'+target[i]+'”.',b)
          return tip('Citesc „'+got[i]+'”. Compară cu „'+target[i]+'” din propoziție.',b)
        }
      }
      if(got.length===target.length)return {text:'Citesc aceeași propoziție. Citește-o și tu cu voce tare!',state:'match'}
    }
    if(!/[.!?]$/.test(text))return tip('Verifică semnul de la sfârșitul propoziției.',rows.at(-1).box)
    if(/[.!?]\s+\p{Ll}/u.test(text))return tip('Caută începutul fiecărei propoziții. Ai pus literă mare?')
    return {text:'Citește cu voce tare ce am înțeles. Ai spus tot ce voiai să povestești?',state:'review'}
  }
  const dialog=$('inkReader')
  let run=0,rows=[],expected='',result,show
  function cancel(){
    run++
    rows=[]
    result=null
    if(dialog.open)dialog.close()
  }
  function update(){
    result=feedback(rows,expected)
    $('inkStatus').textContent=result.text
  }
  function showRow(row,index){
    const label=document.createElement('label')
    label.textContent='Rândul '+(index+1)+(row.learned?' · Am recunoscut scrisul tău':' · Eu citesc')
    const b=row.box
    const preview=crop(row.image,b,b.w,b.h)
    row.preview=preview
    const input=document.createElement('input')
    input.value=row.value
    input.maxLength=160
    input.autocomplete='off'
    input.spellcheck=false
    input.placeholder='Ce ai scris aici?'
    input.oninput=()=>{
      row.value=normalize(input.value)
      row.confirmed=true
      update()
    }
    row.input=input
    label.append(preview,input)
    $('inkLines').append(label)
  }
  async function review(source,lines,target,display){
    cancel()
    const id=run
    expected=target
    show=display
    $('inkLines').replaceChildren()
    $('inkActions').hidden=true
    $('inkPrivacy').open=false
    $('inkStatus').textContent='Citesc ce ai scris…'
    dialog.showModal()
    const list=memory()
    const image=crop(source,{x:0,y:0,w:source.width,h:source.height},source.width,source.height)
    try{
      for(const {box,parts,bounds} of lines){
        const raw=await read(image,box)
        if(id!==run)return
        const row={...raw,box,parts,bounds,image,line:feature(image,box,'line')}
        row.value=personalize(row,list)
        row.learned=row.value!==raw.text
        rows.push(row)
      }
      rows.forEach(showRow)
      update()
      try{inkMemory.capture(rows,expected,examples)}
      catch{$('inkStatus').textContent+=' Nu am putut salva toate rândurile pentru verificare.'}
      $('inkActions').hidden=false
      $('inkLearn').disabled=false
    }catch(error){
      if(id!==run)return
      console.warn('OCR',error)
      $('inkStatus').textContent='Nu am putut porni citirea. Deschide jurnalul cu internet și încearcă din nou. Scrisul tău rămâne pe foaie.'
    }
  }
  $('inkLearn').onclick=()=>{
    if(!rows.length)return
    const empty=rows.find(row=>!row.value)
    if(empty){
      $('inkStatus').textContent='Completează mai întâi ce ai scris pe acest rând.'
      return empty.input.focus()
    }
    let list=memory()
    for(const row of rows){
      row.confirmed=true
      for(const e of examples(row,row.value)){
        list=list.filter(old=>old.kind!==e.kind || old.shape!==e.shape)
        list.push(e)
      }
    }
    try{localStorage.setItem(key,JSON.stringify(list.slice(-200)));inkMemory.confirmRows(rows)}
    catch{
      $('inkStatus').textContent='Nu am spațiu să țin minte exemplul. Pagina rămâne în jurnal.'
      return
    }
    update()
    $('inkStatus').textContent='Am reținut exemplul pe acest dispozitiv. '+result.text
    $('inkLearn').disabled=true
    for(const row of rows)row.input.readOnly=true
    dialog.scrollTop=0
  }
  $('inkForget').onclick=()=>{
    if(!confirm('Golești memoria locală? Paginile și datele pentru Backup rămân. Exemplele din Firebase pot reveni la sincronizare.'))return
    try{
      localStorage.removeItem(key)
      $('inkStatus').textContent='Am golit memoria locală.'
      result=null
    }catch{$('inkStatus').textContent='Nu am putut șterge exemplele.'}
  }
  $('inkClose').onclick=()=>dialog.close()
  dialog.onclose=()=>{
    if(dialog.open)return
    if(result)show(result)
    $('inkLines').replaceChildren()
    cancel()
  }
  return {review,cancel}
})()
