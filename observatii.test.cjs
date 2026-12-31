const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const script=fs.readFileSync(__dirname+'/docs/observatii.js','utf8')
function setup(){
  let now=0
  const listeners={}
  const storage=new Map()
  class Clock extends Date{
    static now(){return now}
  }
  const element={addEventListener:(type,fn)=>listeners[type]=fn}
  const api=vm.runInNewContext(script+'\n;observations',{
    Date:Clock,day:1,window:element,document:element,$:()=>element,
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},reports:{changed(){}}
  })
  api.bind()
  return {api,rows:()=>[...storage.values()].map(s=>JSON.parse(s)),at:t=>now=t,fire:k=>listeners[k]()}
}
const today=new Date(2027,0,1,12)
const row=(date,events=[],active={})=>({date,events,active})
test('Perioade calendaristice consecutive, fără suprapuneri, inclusiv la schimbarea anului',()=>{
  const {api}=setup()
  const dates=Array.from({length:62},(_,i)=>row(api.calendar(new Date(2027,0,2-i)),[],{Scena:1000}))
  const {periods,daily}=api.analyse(dates,today)
  assert.equal(daily.length,60)
  for(const n of [7,14,30]){
    const {current,previous}=periods[n]
    assert.equal(current.days,n)
    assert.equal(previous.days,n)
    assert.equal(current.ms,1000*n)
    assert.equal(Date.parse(current.start)-Date.parse(previous.end),86400000)
  }
  const sparse=api.analyse([row('2027-01-01'),row('2026-12-29'),row('2026-12-01')],today).periods
  assert.equal(sparse[7].current.days,2)
  assert.equal(sparse[7].previous.days,0)
  assert.equal(sparse[30].previous.days,1)
})
test('Timpul se împarte la miezul nopții și exclude fundalul și inactivitatea prelungită',()=>{
  const {api,at,fire,rows}=setup()
  const t=new Date(2027,0,1).getTime()
  at(t-5000)
  api.enter('Atelierul','Liber')
  at(t+65000)
  fire('blur')
  at(t+165000)
  fire('focus')
  at(t+168000)
  api.enter('Căsuța','Ghidat')
  at(t+170000)
  fire('pagehide')
  const result=api.analyse(rows(),today)
  assert.equal(result.daily[0].active.Atelierul,5000)
  assert.equal(result.daily[1].active.Atelierul,28000)
  assert.equal(result.periods[7].current.ms,35000)
  assert.equal(result.periods[7].current.rooms.find(r=>r.name==='Căsuța').free,0)
})
test('Reîncercările respectă aventura, pasul și ordinea răspunsurilor între zile',()=>{
  const {api}=setup()
  const attempt=(time,id,step,answer,ok)=>[time,'Scena','Încercare',[step,answer,ok],id]
  const data=api.analyse([
    row('2026-12-25',[attempt(1,'a','5.1','Piu',false)]),
    row('2027-01-01',[attempt(4,'a','5.1','Mura',true),attempt(3,'a','5.1','Piu',false),
      attempt(2,'b','5.1','Mura',true),attempt(5,'a','5.2','Luma',true)])
  ],today).periods[7].current
  assert.deepEqual([data.tries,data.mistakes,data.retries,data.changed,data.corrected,data.later],[4,1,2,1,1,1])
})
test('Explorarea, opțiunile pentru Piu și jocurile sunt separate de traseul automat',()=>{
  const {api}=setup()
  const events=[[1,'Harta','Intrare','Liber'],[2,'Harta','Aventură',5,'a'],[3,'Atelierul','Intrare','Automat'],
    [4,'Scena','Intrare','Liber'],[5,'Scena','Piu','Prefer să trec'],[6,'Scena','Final',5,'a'],
    [7,'Căsuța','Adaug','cub'],[8,'Căsuța','Adaug','cub'],[9,'Jocuri','Intrare','Mura']]
  const data=api.analyse([row('2027-01-01',events,{Jocuri:1000,Scena:3000})],today).periods[14].current
  assert.equal(data.ms,3000)
  assert.equal(data.first.Scena,1)
  assert.equal(data.social['Prefer să trec'],1)
  assert.equal(data.completedHere,1)
  assert.equal(data.newItems.length,1)
  assert.equal(data.objects.cub,2)
  assert.equal(data.afterWorld.Mura,1)
  assert.equal(data.mistakes,0)
})
test('Limita zilnică marchează o zi incompletă, iar datele vechi nu intră în interval',()=>{
  const {api,at,rows}=setup()
  at(today.getTime())
  api.enter('Căsuța')
  for(let i=0;i<605;i++)api.note('Mut','cub')
  const result=api.analyse([...rows(),null,row('2025-01-01'),row('2026-12-31',[null])],today)
  assert.equal(result.daily.length,1)
  assert.equal(result.periods[7].current.partial,true)
  assert.equal(result.daily[0].events.length,600)
})
test('Modurile din Căsuță împart timpul fără dublare, iar modificările se numără o dată pe zi',()=>{
  const {api,at,rows,fire}=setup()
  const t=today.getTime()
  at(t)
  api.enter('Căsuța','Liber')
  api.activity('Construiesc')
  api.note('Mut','cub','2026-12-31')
  at(t+2000)
  api.activity('Decorez')
  api.note('Adaug','floare','2026-12-31')
  at(t+5000)
  fire('pagehide')
  const d=api.analyse(rows(),today).periods[7].current
  assert.deepEqual([d.ms,d.building,d.decorating,d.edits.Căsuța],[5000,2000,3000,1])
})
