const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const script=name=>fs.readFileSync(__dirname+'/docs/'+name+'.js','utf8')
function setup(data=new Map()){
  const localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)}
  return vm.runInNewContext(['exercitii','program','adaptare'].map(script).join('\n;\n')+'\n;({curriculum,tutor})',{localStorage})
}
test('30 de zile, câte 10 calcule și două seturi de câte 5',()=>{
  const {curriculum,tutor}=setup()
  assert.equal(new Set(curriculum.map(l=>l.title)).size,27)
  for(const l of curriculum){
    assert.ok(l.result>=0 && l.result<=20)
    assert.equal(l.reading[1][1][l.reading[1][2]],l.word)
    assert.ok(l.face>=0 && l.face<=3)
  }
  for(let d=0;d<30;d++){
    const rows=[...tutor.plan(d),...tutor.extras(d,0),...tutor.extras(d,1)]
    assert.equal(rows.length,20)
    assert.equal(new Set(rows.map(r=>r[0])).size,20,'Ziua '+(d+1))
    for(const [q,choices,answer,hint] of rows){
      assert.equal(new Set(choices).size,4)
      assert.ok(choices.includes(answer)&&hint)
      if(/^[0-9 +−?=]+$/.test(q)){
        const [left,right]=q.replace('? ',answer+' ').replace('?',answer).split('=')
        const sum=left.replaceAll(' ','').replaceAll('−','-').match(/[+-]?\d+/g).reduce((a,b)=>a+Number(b),0)
        assert.equal(sum,Number(right),q)
      }
    }
  }
})
test('Recapitulare după greșeli, reluare stabilă și revenire după două zile bune',()=>{
  const data=new Map(),{tutor:t}=setup(data)
  t.record(0,'minus',false)
  t.record(0,'minus',true)
  const rows=t.plan(1)
  assert.equal(rows[0][4],'minus')
  assert.equal(rows[0][5],true)
  t.start(1,rows)
  t.record(0,'plus',false)
  assert.equal(JSON.stringify(setup(data).tutor.plan(1)),JSON.stringify(rows))
  t.record(1,'minus',true)
  assert.ok(t.needs(2).includes('minus'))
  t.record(2,'minus',true)
  assert.ok(!t.needs(3).includes('minus'))
})
test('Calificativ doar pe răspunsuri verificate, cu recunoașterea corecturilor',()=>{
  const {tutor:t}=setup()
  assert.equal(t.report(1,10),'')
  t.record(1,'logic',false,2)
  for(let i=0;i<3;i++)t.record(1,'logic',true,i)
  for(let i=0;i<2;i++)t.record(1,'read',true,i)
  t.record(1,'letter:ș',false)
  assert.match(t.report(1,9),/Bine!.*13 din 15/)
  assert.match(t.advice(1),/ș/)
})
test('Firebase separă copiile vechi și restaurează numai paginile și stelele ediției noi',()=>{
  const backup=script('backup30')
  const source=backup.slice(backup.indexOf('const validKey'),backup.indexOf('function display'))
  const {cloudKey,editionRecords}=vm.runInNewContext(source+'\n;({cloudKey,editionRecords})',{lessons:Array(30)})
  const data={'0:3':'old','star:0':'old','star:1':'old','29999:4':'old','star:30030':'future'}
  assert.equal(Object.keys(editionRecords(data)).length,0)
  for(let i=0;i<30;i++){
    for(const id of [i+':0','star:'+i]){
      const key=cloudKey(id)
      assert.match(key,/^(star|[0-9]+):[0-9]+$/)
      data[key]='new'
      assert.equal(editionRecords(data)[id],'new')
    }
  }
  assert.equal(Object.keys(editionRecords(data)).length,60)
})
test('Educație financiară · 30 de situații și calcule în bugetul de 20 de lei',()=>{
  const finance=vm.runInNewContext(script('bani')+'\n;finance')
  const seen=new Set()
  for(let day=0;day<30;day++){
    const pair=finance.lesson(day)
    assert.equal(pair.length,2)
    seen.add(pair[0][0])
    for(const [q,choices,answer,hint,why,amounts] of pair){
      assert.ok(q&&hint&&why)
      assert.equal(new Set(choices).size,3)
      assert.ok(choices[answer])
      if(amounts.length){
        const value=amounts.reduce((sum,n)=>sum+parseInt(n.replace('− ','-').replace('+ ','')),0)
        assert.ok(value>=0&&value<=20)
        assert.equal(parseInt(choices[answer]),value)
      }
    }
  }
  assert.equal(seen.size,30)
})
test('Fiecare zi are patru scene distincte, fără duplicate între zile',()=>{
  const files=new Set()
  for(let d=1;d<=30;d++){
    for(const kind of ['story','logic','money','feelings']){
      const path=__dirname+'/docs/media/scenes/'+String(d).padStart(2,'0')+'-'+kind+'.webp'
      const bytes=fs.readFileSync(path)
      assert.equal(bytes.toString('ascii',8,12),'WEBP')
      files.add(bytes.toString('base64'))
    }
  }
  assert.equal(files.size,120)
})
test('Raportul combină două dispozitive, fără dubluri, fără a reîncărca datele primite',()=>{
  function browser(device){
    const storage={'maya30:v1:device':device}
    Object.defineProperty(storage,'getItem',{value:key=>storage[key]??null})
    const reports=vm.runInNewContext(script('raport')+'\n;reports',{
      prefix:'maya30:v1:',localStorage:storage,$:()=>({open:false}),tutor:{get:()=>null}
    })
    storage['maya30:pareri:1']=JSON.stringify([{zi:1,stare:device,data:'2026-12-20'}])
    return reports
  }
  const a=browser('tablet'),b=browser('laptop')
  const rows=Object.fromEntries(Object.entries(a.patch({})).map(([key,value])=>[key,{value}]))
  b.receive(rows,true)
  b.receive(rows,true)
  assert.equal(b.exportData().raspunsuri.length,2)
  assert.deepEqual(Object.keys(b.patch(rows)),['f-laptop-0'])
  assert.deepEqual(Object.keys(a.patch(rows)),[])
  b.receive({},false)
  assert.equal(b.exportData().raspunsuri.length,1)
  assert.equal(b.exportData().raspunsuri[0].stare,'laptop')
})
test('Modelele sunt corecte și rezervă câte o celulă pentru fiecare cifră',()=>{
  const {curriculum}=setup()
  const notebook=vm.runInNewContext(script('caiet').split(';(()=>')[0]+'\n;notebook')
  const sum=text=>text.replaceAll('−','-').match(/[+-]?\d+/g).reduce((a,b)=>a+Number(b),0)
  for(let d=0;d<30;d++){
    const lesson=curriculum[d-3]
    const {sample,tasks,lines}=notebook.exercise(d,lesson)
    const [left,right]=sample.split('=')
    assert.equal(sum(left),Number(right))
    assert.equal(tasks.length,lines.length)
    tasks.forEach((task,i)=>{
      const number=lines[i].match(/\d+/)[0]
      assert.equal(task.match(/□/g).length,number.length)
      const [a,b]=task.replace(/□+/,number).split('=')
      assert.equal(sum(a),Number(b))
      assert.notEqual(sample,a+'='+b)
      assert.match(lines[i],/\.$/)
      assert.doesNotMatch(lines[i],/_/)
    })
  }
})

test('Raportul păstrează inclusiv rândurile neconfirmate și exemplele peste limita profilului',()=>{
  const localStorage={
    getItem(k){return this[k]??null},
    setItem(k,v){this[k]=v},
    removeItem(k){delete this[k]}
  }
  const ui={close(){},replaceChildren(){}}
  const memory=vm.runInNewContext(script('statistici')+'\n;'+script('memorie')+'\n;inkMemory',{
    location:{protocol:'https:'},trial:false,localStorage,$:()=>ui
  })
  const snapshot={}
  for(let i=0;i<205;i++){
    const shape=Array.from({length:8},(_,j)=>i&(1<<j)?'B':'A').join('').padEnd(384,'A')
    const sample={day:1,number:1,raw:'acasa',shown:'acasa',created:i,image:'data:image/png;base64,AAAA',
      features:[{kind:'line',ratio:2,shape,original:'acasa'}]}
    snapshot['s-'+i]={time:i,value:JSON.stringify(sample)}
    if(i)snapshot['a-'+i]={time:i,value:JSON.stringify({text:'acasa'})}
  }
  snapshot['p-204']={time:210,value:JSON.stringify({text:'acasă',nonce:'private'})}
  memory.receive(snapshot)
  assert.equal(JSON.parse(localStorage['maya-handwriting-v1']).length,200)
  const data=memory.exportData()
  assert.equal(data.total,205)
  assert.equal(data.exemple.length,205)
  assert.equal(data.exemple[0].confirmareExercitiu,'acasa')
  assert.equal(data.exemple[0].transcriereConfirmata,'acasă')
  assert.equal(data.exemple[0].sursaConfirmarii,'părinte')
  assert.equal(data.exemple.at(-1).transcriereConfirmata,null)
  assert.equal(data.exemple[0].scorOCR,null)
  assert.doesNotMatch(JSON.stringify(data),/private|features/)
  memory.disconnect()
  assert.equal(memory.exportData(),null)
})

test('Citirea nesigură folosește un prag strict și ține cont de personalizare',()=>{
  const uncertain=vm.runInNewContext(script('memorie')+'\n;inkMemory.uncertain',{
    location:{protocol:'https:'},trial:false,$:()=>({})
  })
  assert.equal(uncertain('Mira',.77999,false),true)
  assert.equal(uncertain('Mira',.78,false),false)
  assert.equal(uncertain('Mira',.42,true),false)
  assert.equal(uncertain('Mira',null,false),false)
  assert.equal(uncertain('Mira',undefined,false),false)
  assert.equal(uncertain('  ',.9,false),true)
})

test('Statistici · compară aceleași rânduri și separă citirile ulterioare corecturilor',()=>{
  const analyze=vm.runInNewContext(script('statistici')+'\n;readingStats.analyze')
  const week=Date.parse('2026-12-20T21:59:00Z')
  const first={created:week,raw:'Mura',shown:'Mura',parent:{text:'Mira'},reviewedAt:week+1000}
  const stats=analyze([first,
    {...first,created:week+120000,shown:'Mira',reviewedAt:null},
    {...first,created:week+240000,raw:'Mira',shown:'Mara'},
    {...first,created:week+360000,raw:'Mira',shown:'Mira'},
    {...first,parent:null,child:{text:'Mira'}},{...first,legacy:true}])
  assert.equal(stats.total.randuri,4)
  assert.equal(stats.total.corecteInitial,2)
  assert.equal(stats.total.corecteAfisate,2)
  assert.equal(stats.total.reparate,1)
  assert.equal(stats.total.deteriorate,1)
  assert.equal(stats.dupaCorecturi.randuri,3)
  assert.equal(stats.saptamani.length,2)
  assert.equal(stats.saptamani[1].luni,'2026-12-21')
  assert.equal(stats.primaCitire.cuvinte[0].aparitii,2)
  assert.equal(stats.textAfisat.litere[0].aparitii,1)
  assert.equal(analyze([]).total.randuri,0)
})
test('Statistici · aliniază cuvintele, omisiunile și diacriticele',()=>{
  const analyze=vm.runInNewContext(script('statistici')+'\n;readingStats.analyze')
  const stats=analyze([{created:1,raw:'Ana are mere',shown:'Ana are mere',parent:{text:'Ana are multe mere'}},
    {created:2,raw:'şi casa',shown:'și casa',parent:{text:'și casă'}},
    {created:3,raw:'cat',shown:'cat',parent:{text:'cart'}},
    {created:4,raw:'Ana are o o carte',shown:'Ana are o o carte',parent:{text:'Ana are o carte'}}])
  assert.equal(stats.primaCitire.litere.length,2)
  assert.ok(stats.textAfisat.litere.some(e=>e.citit==='a'&&e.corect==='ă'))
  assert.ok(stats.textAfisat.litere.some(e=>e.citit===null&&e.corect==='r'))
  assert.ok(stats.textAfisat.cuvinte.some(e=>e.citit===null&&e.corect==='multe'))
  assert.ok(stats.textAfisat.cuvinte.some(e=>e.citit==='o'&&e.corect===null))
})

test('Confuzii · păstrează pozițiile exacte și grupează aparițiile după rând și etapă',()=>{
  const stats=vm.runInNewContext(script('statistici')+'\n;readingStats')
  const rows=[
    {id:'1',created:1,raw:'casa casa',shown:'casă casa',parent:{text:'casă casă'}},
    {id:'2',created:2,raw:'casa',shown:'casă',parent:{text:'casă'}},
    {id:'3',created:3,raw:'casa',shown:'casa'}
  ]
  const data=stats.analyze(rows)
  const pair=data.primaCitire.litere[0]
  assert.equal(pair.aparitii,3)
  const matches=stats.matches(pair)
  assert.equal(matches.length,2)
  assert.equal(matches[0].row,rows[0])
  assert.deepEqual(Array.from(matches[0].hits,h=>h.left).sort(),[3,8])
  assert.equal(stats.matches(data.textAfisat.litere[0])[0].hits[0].right,8)
  assert.equal(stats.matches(data.textAfisat.cuvinte[0])[0].hits[0].left,5)
  assert.doesNotMatch(JSON.stringify(data),/"hits"|"row"|"parent"/)
})
test('Confuzii · distinge omisiunile de adaosuri în texte cu diacritice',()=>{
  const stats=vm.runInNewContext(script('statistici')+'\n;readingStats')
  const data=stats.analyze([{created:1,raw:'Și cat',shown:'Și un cart',parent:{text:'Și cart'}}])
  const missing=stats.matches(data.primaCitire.litere[0])[0].hits[0]
  assert.equal(missing.left,null)
  assert.equal(missing.right,5)
  const extra=stats.matches(data.textAfisat.cuvinte[0])[0].hits[0]
  assert.equal(extra.left,3)
  assert.equal(extra.right,null)
})

test('Istoric · trimite toate reviziile offline și păstrează o editare făcută în timpul sincronizării',()=>{
  const storage={
    getItem(k){return this[k]??null},
    setItem(k,v){this[k]=v},
    removeItem(k){delete this[k]}
  }
  const memory=vm.runInNewContext(script('memorie')+'\n;inkMemory',{
    location:{protocol:'https:'},trial:false,localStorage:storage,$:()=>({})
  })
  const sample='00000000-0000-4000-8000-000000000001'
  function add(text,at,archived=false){
    const nonce=sample.slice(0,-1)+at
    storage.setItem('maya30:ink:h-'+nonce,JSON.stringify({sample,text,nonce,at,archived}))
  }
  add('Maia',2)
  add('Mara',1,true)
  const sent=memory.pending()
  assert.equal(Object.keys(sent).length,3)
  assert.equal(JSON.parse(sent['p-'+sample]).text,'Maia')
  add('Mira',3)
  assert.equal(Object.keys(memory.pending()).length,4)
  memory.acknowledge(sent)
  assert.equal(JSON.parse(memory.pending()['p-'+sample]).text,'Mira')
  assert.equal(Object.keys(memory.pending()).length,2)
  memory.acknowledge(memory.pending())
  assert.equal(Object.keys(memory.pending()).length,0)
})
