'use strict'
const missions=(()=>{
  const names=['Mira','Daria','Luma','Mura','Piu','Maya']
  const situations=[
    ['Ai pierdut la un joc. Ești supărată. Ce faci?',
      'Cer o pauză.','Respir și mă liniștesc. Pot reveni când sunt gata.',
      'Mai joc o tură.','Întreb ce aș putea încerca altfel. Pot învăța și când pierd.'],
    ['Mura vrea să se joace singură. Tu ai vrea să vă jucați împreună.',
      'Îi dau timp.','Mura are loc să se joace în liniște. O pot invita altă dată.',
      'Îl invit pe Piu.','Piu poate alege dacă vine. Și eu pot alege alt joc.'],
    ['În fața clasei ai uitat un vers. Simți că te înroșești.',
      'Cer primul cuvânt.','Daria îmi dă un indiciu și pot continua. Am voie să cer ajutor.',
      'Respir și reiau versul.','O pauză îmi dă timp să îmi amintesc. Toți mai uităm.'],
    ['Piu vorbește peste tine. Încă nu ai terminat povestea.',
      'Spun „Mai am puțin.”','Piu așteaptă și termin ideea. Îi pot spune calm ce am nevoie.',
      'Propun să vorbim pe rând.','Termin povestea, apoi îl ascult și eu. Fiecare are loc să vorbească.'],
    ['Aștepți să folosești pensula. Mira încă pictează.',
      'Pregătesc hârtia.','Când vine rândul meu, am totul pregătit.',
      'Întreb când pot picta.','Mira îmi spune că mai are o stea. Acum știu cât mai am de așteptat.'],
    ['Daria a primit rolul pe care îl voiai. Simți gelozie.',
      'Spun cum mă simt.','Un adult mă ascultă. Pot fi tristă și pot rămâne prietena Dariei.',
      'Cer să încerc la repetiție.','Pot exersa și eu rolul, chiar dacă azi îl joacă Daria.'],
    ['Ai vrea să dansezi, dar ți-e teamă de primul pas.',
      'Încerc doar un pas.','Am făcut un început. Pot alege când să încerc și al doilea pas.',
      'O invit pe Daria lângă mine.','Dansăm încet împreună. Pot cere sprijin când încerc ceva nou.'],
    ['Cineva vrea să te îmbrățișeze. Tu nu vrei.',
      'Spun „Nu vreau.”','Eu aleg dacă vreau o îmbrățișare. Pot spune nu și fără explicații.',
      'Fac un pas în spate.','Pot păstra distanța. Dacă persoana insistă, merg la un adult de încredere.'],
    ['Un copil te împinge iar, deși ai spus să se oprească.',
      'Merg la învățătoare.','Îi spun ce s-a întâmplat. Este în regulă să cer ajutor ca să fiu în siguranță.',
      'Merg lângă un adult de încredere.','Mă îndepărtez și povestesc ce s-a întâmplat. Dacă am nevoie, spun și altui adult.'],
    ['Ai rupt din greșeală desenul Mirei. Ea s-a supărat.',
      'Îmi cer scuze și o ascult.','Mira îmi spune de ce era important desenul. Îi las timp să se liniștească.',
      'Întreb dacă îl reparăm.','Ofer ajutor și aștept răspunsul. Mira poate alege dacă vrea să lipim foaia.']
  ]
  function create(mode,n,tier,random,shuffle,seed){
    if(mode===19){
      const [text,a,aa,b,bb]=situations[n]
      return {task:'Ce pot face când…?',text,lessons:[aa,bb],options:[a,b,'Prefer să trec']}
    }
    const numbers=(answer,max)=>shuffle([answer,...shuffle(Array.from({length:max+1},(_,i)=>i).filter(i=>i!==answer)).slice(0,3)])
    if(mode===15){
      const a=tier===5?5+random(11):tier===1?random(11):2+random(8)
      const b=tier===5?1+random(20-a):11-a+random(Math.max(1,a-1))
      const total=a+b
      const top=11+random(5),part=top-9+random(19-top)
      const take=1+random(total-1)
      const [left,op,right,last,answer,help]=[
        [a,'+',null,0,10-a,'Numără locurile goale până la 10.'],
        [part,'+',null,0,top-part,'Numără de la primul număr până la capătul podului.'],
        [a,'+',b,0,total,'Pune '+(10-a)+' lângă '+a+' ca să faci 10. Adaugă ce rămâne.'],
        [total,'−',b,0,a,'Scade întâi '+(total-10)+' ca să ajungi la 10. Mai scade '+(10-a)+'.'],
        [a,'+',b,take,total-take,'Fă mai întâi adunarea. Din rezultat scade '+take+'.']
      ][tier-1]
      const text=tier===1 && n%2?'? + '+left+' = 10':
        left+' '+op+' '+(right??'?')+(last?' − '+last:'')+' = '+(tier===1?10:tier===2?top:'?')
      return {task:right===null?'Câte scânduri lipsesc?':'Calculează ca să treci podul.',text,answer,help,
        skill:gameCoach.bridgeSkills[tier-1],options:numbers(answer,tier===1?10:tier===2?15:20),
        start:left,goal:right===null?left+answer:20,guide:n<6 && tier<=3}
    }
    if(mode===16){
      const who=names[random(names.length)]
      const things=['stele','funde','bilete','flori','cuburi','măști'][random(6)]
      const total=4+random([7,9,12][tier-1]),a=2+random(total-3),b=total-a
      const plus=((seed+Math.floor(n/2)*13)%7<3)===(n%2===0)
      const left=plus?a:total
      const action=plus?['Mai primește','Mai găsește','Mai cumpără']:['Dăruiește','Pune deoparte','Vinde']
      const verb=action[random(3)]
      const text=who+' are '+left+' '+things+(verb==='Pune deoparte'?' pe masă':'')+'. '+verb+' '+b+'. '+
        (verb==='Pune deoparte'?'Câte rămân pe masă?':plus?'Câte are acum?':'Câte mai are?')
      const answer=plus?total:a
      return {task:'Citește povestea cu voce tare.',text,answer,skill:'problemă în cuvinte',
        left,right:b,op:plus?'+':'−',options:numbers(answer,[10,12,15][tier-1]),
        help:plus?'Când primești, ai mai multe.':'Când dai, ai mai puține.'}
    }
    if(mode===17){
      const order=shuffle([...names]).slice(0,tier+2)
      const clues=order.slice(1).map((v,i)=>random(2)?order[i]+' e înainte de '+v+'.':v+' e după '+order[i]+'.')
      if(tier===1 && n%2)clues.splice(0,2,order[0]+' e la începutul șirului.',order[1]+' e între '+order[0]+' și '+order[2]+'.')
      return {task:'Atinge călătorii în ordine, de la primul la ultimul.',text:(tier>1?shuffle(clues):clues).join(' '),
        answer:order,options:shuffle([...order]),skill:'ordine logică',help:'Caută întâi cine este înaintea tuturor. Apoi verifică fiecare vecin.'}
    }
    const symbols=shuffle(['★ Stea','◆ Romb','● Cerc','▲ Triunghi','♥ Inimă','✿ Floare'])
    return {task:'Ține minte ordinea. Apasă „Sunt gata” când ai memorat-o.',text:symbols.slice(0,tier+1).join(' → '),
      answer:symbols.slice(0,tier+1),options:shuffle([...symbols]),skill:'memorie secvențială',help:'Privește din nou șirul.'}
  }
  function mount(mode,p,r,{save,answer,mark}){
    const board=$('playBoard'),tiles=$('playTiles'),hint=$('playHint'),controls=$('missionTools')
    const state=p.misiune??={picked:[],steps:[],views:0}
    const button=(parent,label,action)=>{
      const el=document.createElement('button')
      el.type='button'
      el.textContent=label
      el.onclick=action
      parent.append(el)
      return el
    }
    function clear(){
      tiles.replaceChildren()
      controls.replaceChildren()
      board.textContent=r.text
      hint.textContent=''
    }
    function submit(value,correct,expected,details,feedback){
      if(correct){
        delete p.misiune
        tiles.replaceChildren()
        controls.replaceChildren()
        board.textContent=feedback
      }
      answer(value,correct,expected,details)
    }
    function numeric(){
      for(const v of r.options){
        const el=button(tiles,v,()=>{
          mark()
          const ok=v===r.answer
          const detail={etapa:'calcul',eroare:ok?undefined:'calcul'}
          let feedback=r.text.replace('?',v)
          if(mode===16){
            detail.pasi=state.steps
            detail.operatie=r.op
            if(ok){
              state.steps.push({etapa:'calcul',raspuns:v,corect:true,ms:mark()})
              save()
              story()
              return
            }
          }else{
            detail.miscariPod=state.moves||0
            detail.suportVizual=state.count!==undefined
            detail.scanduri=state.count
          }
          submit(v,ok,r.answer,detail,feedback)
          if(!ok){
            el.disabled=true
            hint.textContent=mode===16?'Verifică pas cu pas calculul de mai sus.':r.help
          }
        })
      }
    }
    function bridge(){
      clear()
      numeric()
      const draw=()=>{
        controls.replaceChildren()
        const bar=document.createElement('div')
        bar.className='planks'
        bar.setAttribute('aria-label',state.count+' scânduri pe pod')
        for(let i=0;i<r.goal;i++){
          const plank=document.createElement('span')
          plank.className=i>=state.count?'empty':i<r.start?'fixed':'added'
          bar.append(plank)
        }
        controls.append(bar)
        const move=delta=>{
          state.count+=delta
          state.moves=(state.moves||0)+1
          draw()
          save()
        }
        button(controls,'− 1',()=>move(-1)).disabled=state.count===0
        const status=document.createElement('strong')
        status.textContent=state.count+' pe pod'
        controls.append(status)
        button(controls,'+ 1',()=>move(1)).disabled=state.count===r.goal
      }
      if(r.guide || state.count!==undefined){
        state.count??=r.start
        draw()
      }else button(controls,'Arată podul',()=>{
        p.indicii++
        state.count=r.start
        draw()
        save()
      })
      hint.textContent='Poți muta scândurile cu + și −. Alege rezultatul dedesubt.'
    }
    function story(){
      clear()
      const steps=[
        ['Ce știm la început?',[r.left,r.left+1,r.left-1],r.left,'date','Recitește prima propoziție.'],
        ['Ce trebuie să aflăm?',['Câte are la final','Câte avea la început'],'Câte are la final','întrebare','Recitește întrebarea de la sfârșit.'],
        ['Ce operație alegi?',['+','−'],r.op,'operație',r.help]
      ]
      const stage=state.steps.filter(x=>x.corect).length
      if(stage>steps.length){
        $('playTask').textContent='Verifică prin operația inversă. Ce număr obții?'
        const inverse=r.answer+(r.op==='+'?' − ':' + ')+r.right+' = '
        board.textContent=r.left+' '+r.op+' '+r.right+' = '+r.answer+'\n'+inverse+'?'
        const choices=[r.left-1,r.left,r.left+1]
        const start=(p.seed+p.index)%3
        for(const v of choices.slice(start).concat(choices.slice(0,start))){
          const el=button(tiles,v,()=>{
            const ok=v===r.left
            state.steps.push({etapa:'verificare',raspuns:v,corect:ok,ms:mark()})
            submit(ok?r.answer:v,ok,ok?r.answer:r.left,{etapa:ok?'rezolvare':'verificare',eroare:ok?undefined:'verificare',
              pasi:state.steps,operatie:r.op,...(ok?{}:{variante:choices,sarcina:inverse+'?'})},inverse+v+' · Ai regăsit numărul de la început!')
            if(!ok){
              el.disabled=true
              hint.textContent='Compară cu numărul de la începutul poveștii.'
            }
          })
        }
        return
      }
      if(stage===steps.length){
        $('playTask').textContent='Acum calculează.'
        board.textContent+='\n'+r.left+' '+r.op+' '+r.right+' = ?'
        numeric()
        return
      }
      const [task,options,expected,kind,tip]=steps[stage]
      $('playTask').textContent=stage===0?'Citește cu voce tare. '+task:task
      const offset=(p.seed+p.index+stage)%options.length
      for(const v of options.slice(offset).concat(options.slice(0,offset))){
        const el=button(tiles,v,()=>{
          const ok=v===expected
          state.steps.push({etapa:kind,raspuns:v,corect:ok,ms:mark()})
          if(ok){
            save()
            story()
          }else{
            submit(v,false,expected,{etapa:kind,eroare:'interpretare',pasi:state.steps,variante:options,sarcina:task})
            el.disabled=true
            hint.textContent=tip
          }
        })
      }
    }
    function sequence(preview=false){
      clear()
      const memory=mode===18
      if(preview){
        const shown=performance.now()
        $('playTask').textContent=r.task
        button(tiles,'Sunt gata',()=>{
          state.ready=true
          state.studyMs=(state.studyMs||0)+Math.round(performance.now()-shown)
          save()
          sequence()
        })
        return
      }
      if(memory){
        board.textContent='Atinge cele '+r.answer.length+' semne în ordinea memorată.'
        $('playTask').textContent='Refă misiunea.'
      }
      const row=document.createElement('div')
      row.className=memory?'slots':'slots wagons'
      controls.append(row)
      const moveBack=i=>{
        state.picked.splice(i,1)
        state.edits=(state.edits||0)+1
        save()
        sequence()
      }
      for(let i=0;i<r.answer.length;i++){
        const v=state.picked[i]
        const slot=button(row,v||String(i+1),()=>moveBack(i))
        slot.disabled=!v
        if(v)slot.setAttribute('aria-label','Scoate '+v+' de pe locul '+(i+1))
      }
      for(const v of r.options){
        button(tiles,v,()=>{
          mark()
          state.picked.push(v)
          save()
          sequence()
        }).disabled=state.picked.includes(v)||state.picked.length===r.answer.length
      }
      hint.textContent='Poți atinge un loc ocupat ca să îl eliberezi.'
      if(state.picked.length===r.answer.length){
        button(controls,'Verifică ordinea',()=>{
          const chosen=[...state.picked]
          const count=chosen.filter((v,i)=>v===r.answer[i]).length
          const ok=count===chosen.length
          const details={lungime:chosen.length,pozitiiCorecte:count,reafisari:state.views,
            modificari:state.edits||0,timpStudiuMs:state.studyMs,eroare:ok?undefined:r.skill}
          if(!ok)state.picked=[]
          submit(chosen,ok,r.answer,details,r.answer.join(' → '))
          if(!ok){
            sequence()
            hint.textContent=count+' din '+chosen.length+' la locul potrivit. Mai încearcă!'
          }
        }).className='primary'
      }
    }
    if(mode===15)bridge()
    if(mode===16)story()
    if(mode===17)sequence()
    if(mode===18)sequence(!state.ready)
    return ()=>{
      if(mode===18){
        state.views++
        state.ready=false
        state.picked=[]
        sequence(true)
      }else if(mode===16){
        const index=state.steps.filter(x=>x.corect).length
        hint.textContent=['Caută primul număr din poveste.','Recitește ultima propoziție.',r.help,
          'Poți desena obiectele și le poți număra.','Caută numărul de la începutul poveștii.'][index]
      }else hint.textContent=r.help
    }
  }
  return {create,mount}
})()
