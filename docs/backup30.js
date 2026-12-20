const config = {
  "apiKey": "AIzaSyCVTikPyy9d73Fbxu3-But2cb7T_8yzGP4",
  "projectId": "jurnal-maya-z6sehp",
  "appId": "1:91631577633:web:3f1066c0220956a4c19160",
  "authDomain": "jurnal-maya-z6sehp.firebaseapp.com",
  "databaseURL": "https://jurnal-maya-z6sehp-default-rtdb.firebaseio.com"
}
import {initializeApp,getAuth,GoogleAuthProvider,onAuthStateChanged,signInWithPopup,signOut,
  getDatabase,ref,get,update,serverTimestamp,onValue} from './firebase.js'

const app = initializeApp(config)
const auth = getAuth(app)
const db = getDatabase(app)
const journal = ref(db,'journal')
// Keep reports outside the lesson range and under the existing parent-only rules.
const reportKey='31000:0'
const reportRef=ref(db,'journal/'+reportKey)
let reportRows={}, stopReports
const memoryKey='31001:0'
const memoryRef=ref(db,'journal/'+memoryKey)
let stopMemory
function pauseMemory(){
  stopMemory?.()
  stopMemory=null
  inkMemory.offline()
}
let connected = false, running = false, pending = false, timer, unsubscribe
let remote = null, restored = 0, session = 0, queuedAt = 0
const validKey = /^(star|\d+):\d+$/

// Firebase accepts only numeric page keys and star:<number>.
// Reserve a separate day range for this edition, including its stars.
const editionBase = 30000
function cloudKey(id){
  const [a,b]=id.split(':')
  return a==='star'?'star:'+(editionBase+Number(b)):(editionBase+Number(a))+':'+b
}
function editionRecords(snapshot){
  const records={}
  for(const [id,versions] of Object.entries(snapshot)){
    if(!validKey.test(id))continue
    const [a,b]=id.split(':')
    const d=Number(a==='star'?b:a)-editionBase
    if(d<0 || d>=lessons.length)continue
    const local=a==='star'?'star:'+d:d+':'+b
    if(cloudKey(local)===id)records[local]=versions
  }
  return records
}

function display(label,info,state='wait'){
  $('cloudLabel').textContent = label
  $('cloudInfo').textContent = info
  $('cloud').dataset.state = state
}
function waiting(){
  display('În așteptare','Copia din cloud nu este confirmată. Reiau automat când revine conexiunea, cu jurnalul deschis.')
}
function schedule(delay=1500){
  if(!auth.currentUser) return
  if(!pending) queuedAt = Date.now()
  pending = true
  clearTimeout(timer)
  if(!connected) return waiting()
  display('Se salvează…','Păstrează jurnalul deschis până când apare confirmarea.')
  timer = setTimeout(sync,Math.min(delay,Math.max(250,queuedAt+10000-Date.now())))
}
function validValue(id,value){
  if(typeof value!=='string') return false
  if(id.startsWith('star:')) return value==='1'
  try{
    const lines = JSON.parse(value)
    return Array.isArray(lines) && lines.length>0 && lines.some(s=>s.color) &&
      lines.every(s=>(s.color===null || /^#[0-9a-f]{6}$/i.test(s.color)) &&
        Array.isArray(s.points) && s.points.length>=2 && s.points.length%2===0 && s.points.every(Number.isFinite))
  }catch{return false}
}
function restore(records){
  let redraw = false
  try{
    for(const [id,versions] of Object.entries(records)){
      if(!validKey.test(id) || localStorage.getItem(prefix+id)!==null) continue
      const best = Object.values(versions).sort((a,b)=>b.time-a.time).find(v=>validValue(id,v.value))
      if(!best) continue
      localStorage.setItem(prefix+id,best.value)
      restored++
      if(key()===prefix+id) redraw = true
    }
  }finally{
    menu()
    if(redraw) openPage(day,page)
    if($('album').open){
      $('album').close()
      showAlbum(true)
    }
  }
}
function changes(device){
  const patch = {}
  for(const name of Object.keys(localStorage)){
    if(!name.startsWith(prefix)) continue
    const id = name.slice(prefix.length)
    if(!validKey.test(id)) continue
    const value = localStorage.getItem(name)
    const versions = remote[id] || {}
    if(versions[device]?.value===value || (!versions[device] && Object.values(versions).some(v=>v.value===value))) continue
    if(!validValue(id,value)) continue
    if(!id.startsWith('star:') && !preview(...id.split(':').map(Number))) continue
    patch[id+'/'+device] = {value,time:serverTimestamp()}
  }
  return patch
}
async function sync(){
  if(!auth.currentUser || !connected || running || !pending) return
  if(active || dirty) return schedule()
  const current = session
  pending = false
  running = true
  try{
    if(!remote){
      const snapshot = await get(journal)
      if(current!==session) return
      if(active || dirty) return schedule()
      const data=snapshot.val()||{}
      reportRows=data[reportKey]||{}
      inkMemory.receive(data[memoryKey]||{})
      const records = editionRecords(data)
      restore(records)
      remote = records
    }
    if(!stopMemory){
      stopMemory=onValue(memoryRef,snap=>{
        if(current!==session||!connected)return
        try{inkMemory.receive(snap.val()||{})}
        catch{display('Memoria în pauză','Nu am putut salva memoria pe acest dispozitiv. Verifică spațiul disponibil.')}
      },()=>{
        if(current!==session)return
        pauseMemory()
        inkMemory.disconnect()
        remote=null
        schedule(0)
      })
    }
    if(!stopReports){
      reports.receive(reportRows,true)
      stopReports=onValue(reportRef,snap=>{
        if(current!==session)return
        reportRows=snap.val()||{}
        reports.receive(reportRows,true)
      },()=>{
        if(current!==session)return
        stopReports=null
        reportRows={}
        reports.receive({},false)
        remote=null
        schedule(0)
      })
    }
    const device = localStorage.getItem(prefix+'device') || crypto.randomUUID()
    localStorage.setItem(prefix+'device',device)
    const patch = changes(device)
    const additions=reports.patch(reportRows)
    const memory=inkMemory.pending()
    if(Object.keys(patch).length || Object.keys(additions).length || Object.keys(memory).length){
      const outgoing = {}
      for(const [id,value] of Object.entries(memory))outgoing[memoryKey+'/'+id]={value,time:serverTimestamp()}
      for(const [id,value] of Object.entries(additions)) outgoing[reportKey+'/'+id]={value,time:serverTimestamp()}
      for(const [id,entry] of Object.entries(patch)) outgoing[cloudKey(id.split('/')[0])+'/'+device]=entry
      await update(journal,outgoing)
      if(current!==session) return
      inkMemory.acknowledge(memory)
      for(const [path,entry] of Object.entries(patch)){
        const [id] = path.split('/')
        remote[id] ??= {}
        remote[id][device] = {...entry,time:Date.now()}
      }
    }
    if(!connected) return waiting()
    const time = new Date().toLocaleTimeString('ro-RO',{hour:'2-digit',minute:'2-digit'})
    const ids = Object.keys(remote)
    const stars = ids.filter(id=>id.startsWith('star:')).length
    const drawings = ids.length-stars
    const message = 'La '+time+' ai în cloud '+drawings+(drawings===1?' pagină':' pagini')+
      ' și '+stars+(stars===1?' steluță.':' steluțe.')+' Raportul și memoria Mirei sunt sincronizate.'
    if(!pending) display('Backup ✓',message+(restored?' Am recuperat '+restored+(restored===1?' element.':' elemente.') : ''),'ok')
  }catch(error){
    if(current!==session) return
    if(/permission.denied/i.test(error.code+' '+error.message)){
      await signOut(auth)
      display('Acces refuzat','Acest cont nu are acces la jurnal. Conectează contul Google al părintelui.')
    }else if(error.name==='QuotaExceededError'){
      display('Spațiu insuficient','Nu am putut recupera toate paginile. Încearcă pe alt dispozitiv. Copia din cloud rămâne disponibilă.')
    }else{
      display('Backup în pauză','Nu am primit confirmarea din cloud. Reîncerc automat în 30 de secunde.')
      clearTimeout(timer)
      timer = setTimeout(()=>schedule(0),30000)
    }
  }finally{
    running = false
    if(pending && connected) schedule(250)
  }
}
onAuthStateChanged(auth,user=>{
  session++
  clearTimeout(timer)
  unsubscribe?.()
  pauseMemory()
  inkMemory.disconnect()
  $('resetJournal').disabled=!!user
  stopReports?.()
  stopReports=null
  reportRows={}
  reports.receive({},false)
  remote = null
  restored = 0
  connected = pending = false
  $('login').hidden = !!user
  $('login').disabled = false
  $('sync').hidden = $('logout').hidden = !user
  if(!user){
    display('Backup','Backupul este oprit. Conectează contul părintelui pentru salvare sau restaurare.','')
    return
  }
  waiting()
  const token=session
  unsubscribe = onValue(ref(db,'.info/connected'),snapshot=>{
    if(token!==session)return
    connected = snapshot.val()===true
    if(connected) schedule(0)
    else{
      pauseMemory()
      stopReports?.()
      stopReports=null
      remote=null
      waiting()
    }
  })
})
$('login').onclick = async ()=>{
  $('login').disabled = true
  try{
    const provider = new GoogleAuthProvider()
    provider.setCustomParameters({prompt:'select_account'})
    await signInWithPopup(auth,provider)
  }catch{
    display('Backup','Conectarea nu s-a încheiat. Verifică internetul și permite fereastra Google, apoi reîncearcă.')
  }finally{$('login').disabled = false}
}
$('logout').onclick = ()=>signOut(auth)
$('sync').onclick = ()=>{
  if(running) return
  pauseMemory()
  stopReports?.()
  stopReports=null
  remote = null
  schedule(0)
}
window.addEventListener('journalchange',()=>schedule())
window.addEventListener('online',()=>schedule(0))
document.addEventListener('visibilitychange',()=>{
  if(pending && document.hidden) schedule(0)
})
