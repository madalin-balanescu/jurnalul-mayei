'use strict'
// The first three entries retain their original page numbers and saved answers.
const curriculum=(()=>{
  // Title, story, syllables, operation, question, choices (correct first), written cue, emotional situation, illustration.
  const rows=[
    ['Atelierul de bilete','Mira încasează 8 jetoane. Hârtia costă 3 jetoane.','bi-le-te','8-3','Ce cumpără Mira?','Hârtie|Flori|Panglici','Îmi rămân ___ jetoane.','Mira a rupt primul bilet. Îl ascunde sub masă.',0],
    ['Banii pentru decor','Mira are cele 5 jetoane de ieri. Un decor costă 7 jetoane.','de-cor','7-5','Pentru ce strânge Mira jetoane?','Decor|Tobă|Carte','Mai strâng ___ jetoane.','Daria vrea decorul azi. Mira ar vrea să mai aștepte.',2],
    ['Ora de liniște','Daria are 6 minute de dans. După 2 minute, mama cere liniște.','li-niș-te','6-2','Ce îi cere mama Dariei?','Liniște|Apă|Muzică','Mai dansez ___ minute.','Daria vrea să danseze, dar mama are nevoie de liniște.',2],
    ['Premiera în familie','La dans vin 4 adulți și 5 copii. Mira pregătește locurile.','fa-mi-li-e','4+5','Cine pregătește locurile?','Mira|Mura|Daria','Așez ___ scaune.','Mira așteaptă să se ridice cortina. Simte fluturi în burtă.',1],
    ['Cutia Murei','Mura găsește 7 stele în cutia roz. Prinde 3 pe decorul nou.','cu-ti-e','7-3','Unde erau stelele?','În cutia roz|Pe masă|În sertar','În cutie rămân ___ stele.','Mira crede că a pierdut cutia. Daria o ajută să caute.',0],
    ['Dansul lui Piu','Piu face un pas pentru fiecare dintre cele 4 stele. Repetă seria o dată.','se-ri-e','4+4','Ce repetă Piu?','Seria de pași|Un cântec|O poezie','Piu face ___ pași.','Piu pierde ritmul. Daria îl invită să încerce iar.',1],
    ['Cercul prieteniei','La repetiție vin 8 copii. Mai sosesc 2. Daria îi așază în cerc.','prie-te-ni-e','8+2','Cum stau copiii?','În cerc|În perechi|În șir','În cerc sunt ___ copii.','Mira îi face loc unei colege noi. Colega îi zâmbește.',3],
    ['Atelierul de panglici','Daria aduce 10 panglici. Mira mai aduce 2 pentru costume.','pan-glici','10+2','La ce folosesc panglicile?','La costume|La bilete|La scaune','Avem ___ panglici.','Mira și Daria vor aceeași panglică mov.',2],
    ['Umerașele','Mira pune 12 costume pe umerașe. Daria ia 2 pentru probă.','pro-bă','12-2','De ce ia Daria costumele?','Pentru probă|Pentru spălat|Pentru vânzare','Pe umerașe rămân ___ costume.','Daria încearcă un costum nou și se teme că nu i se potrivește.',1],
    ['Felicitări pentru bunici','Pe masa Mirei sunt 10 felicitări. Daria scrie încă 4.','bu-nici','10+4','Cine scrie ultimele felicitări?','Daria|Mira|Luma','Trimitem ___ felicitări.','Bunicii le mulțumesc fetelor pentru invitație.',3],
    ['Plicurile colorate','Pentru 14 felicitări avem doar 10 plicuri. Mira caută restul.','pli-curi','14-10','Ce caută Mira?','Plicuri|Creioane|Baloane','Ne mai trebuie ___ plicuri.','Mira observă că a uitat să cumpere plicurile. Îi pare rău.',0],
    ['Pauza de apă','Mira aduce 11 pahare. Daria pune încă 3 pe tava albastră.','pa-ha-re','11+3','Ce culoare are tava?','Albastră|Roșie|Verde','Pe tavă sunt ___ pahare.','Daria are nevoie de o pauză. Îi e greu să le ceară fetelor să aștepte.',1],
    ['Oaspeții Lumei','La intrare sunt 15 invitați. Trei intră în sală. Ceilalți așteaptă.','in-vi-tați','15-3','Unde intră primii invitați?','În sală|În curte|În atelier','Mai așteaptă ___ invitați.','Un copil se teme să intre în sala plină. Mira rămâne lângă el.',1],
    ['Grădina de hârtie','Pentru grădină, Mira face 12 flori galbene. Daria adaugă 5 flori mov.','gră-di-nă','12+5','Ce culoare au florile Dariei?','Mov|Galbenă|Albă','Grădina are ___ flori.','Daria îi arată Mirei florile terminate. Au lucrat împreună.',3],
    ['Vântul din culise','Avem 17 flori. Vântul desprinde 6 de pe panou. Mura le adună.','pa-nou','17-6','Cine adună florile?','Mura|Piu|Daria','Pe panou rămân ___ flori.','Daria privește florile căzute. Muncise mult la ele.',0],
    ['Podul de cuburi','Mira așază 13 cuburi la baza podului și 6 deasupra. Piu îl va traversa.','po-dul','13+6','Cine va trece podul?','Piu|Mura|Luma','Am folosit ___ cuburi.','Mira vrea un pod înalt. Daria preferă un pod scund.',2],
    ['O repetiție în perechi','Din 19 copii, 5 cântă. Ceilalți dansează în perechi.','pe-rechi','19-5','Ce fac cei cinci copii?','Cântă|Dansează|Citesc','Dansează ___ copii.','O colegă rămâne fără pereche la primul dans. Daria o vede.',0],
    ['Lumini la fereastră','Luma aprinde 8 lumini albe și 5 lumini albastre. Se lasă seara.','lu-mini','8+5','Când aprinde Luma luminile?','Seara|La prânz|Dimineața','Strălucesc ___ lumini.','Fetele văd pentru prima dată decorul luminat. Daria aplaudă.',3],
    ['Semnalul de început','Din cele 13 lumini, Mira stinge 6. Cele rămase dau semnalul de dans.','sem-nal','13-6','Ce anunță luminile?','Dansul|Pauza|Plecarea','Las aprinse ___ lumini.','Daria se teme că va rata semnalul de început.',1],
    ['Toba lui Piu','Piu bate de 9 ori în tobă. După o pauză, mai bate de 7 ori. Daria ascultă.','to-bă','9+7','Ce face Daria?','Ascultă|Doarme|Scrie','Aud ___ bătăi.','Mira vrea să audă melodia. Daria vrea să se audă toba.',2],
    ['Pauza muzicienilor','Din 16 copii, 8 pleacă la apă. Ceilalți repetă în șoaptă.','șoap-tă','16-8','Cum repetă copiii rămași?','În șoaptă|Cu voce tare|La tobă','Mai repetă ___ copii.','Mira nu aude ce spune Daria. Îi este rușine să întrebe din nou.',1],
    ['Sala aproape plină','În sală sunt 20 de scaune. Nouă sunt ocupate. Mira numără locurile libere.','sca-u-ne','20-9','Ce numără Mira?','Locurile libere|Biletele vândute|Florile','Mai sunt ___ locuri libere.','Două prietene vor același loc din primul rând.',2],
    ['Bilete pentru prieteni','Mira are 8 bilete. Primește 6 și dăruiește 3. Păstrează restul în plic.','bi-le-te','8+6-3','Unde păstrează restul?','În plic|În buzunar|Pe scenă','În plic pun ___ bilete.','Daria află că prietena ei poate veni la spectacol.',3],
    ['Proba de costume','Sunt 15 pălării în cutie. Copiii iau 7 și aduc înapoi 2.','pă-lă-rii','15-7+2','Ce aduc înapoi copiii?','Pălării|Mănuși|Bentițe','Acum avem ___ pălării în cutie.','Mira alege o pălărie prea mare. Aude un râset în spate.',0],
    ['Ultimele invitații','Daria are 9 invitații. Scrie încă 8, apoi împarte 6 vecinilor.','ve-cini','9+8-6','Cine primește invitații?','Vecinii|Bunicii|Colegii','Mai am ___ invitații.','Daria vrea să invite o vecină nouă. Nu știe cum să înceapă.',1],
    ['Repetiția generală','Pe scenă sunt 18 copii. Coboară 9, apoi urcă 5. Mira pregătește finalul.','fi-nal','18-9+5','Ce pregătește Mira?','Finalul|Pauza|Decorul','Pe scenă sunt ___ copii.','Mira și Daria au idei diferite pentru ultimul pas.',2],
    ['Spectacolul nostru','În sală vin 7 prieteni, apoi 8 rude și încă 5 colegi. Fetele se înclină.','spec-ta-col','7+8+5','Ce fac fetele la final?','Se înclină|Pleacă acasă|Aprind luminile','Ne aplaudă ___ oameni.','Mira și Daria se privesc după ultimul pas. Sala aplaudă.',3]
  ]
  function calculate(expression){
    const nums=expression.match(/[+-]?\d+/g).map(Number)
    const result=nums.reduce((a,b)=>a+b)
    const math=expression.replaceAll('+',' + ').replaceAll('-',' − ')+' = '
    const check=nums.length===3?'Mai întâi obții '+(nums[0]+nums[1])+'. ':('Verifică invers. '+result+(nums[1]>0?' − ':' + ')+Math.abs(nums[1])+' = '+nums[0]+'. ')
    return {math:math+'___',check:check+math+result+'. Recitește biletul.',nums,result}
  }
  const plan=rows.map(([title,read,help,expression,ask,choices,start,scene,face],i)=>{
    const words=choices.split('|')
    const answer=(i+1)%3
    words.splice(answer,0,words.shift())
    const word=help.replaceAll('-','')
    const task=calculate(expression)
    const count='Completează „'+start+'” după ce scrii calculul.'
    const starters=['Azi am reușit să…','Mi-a fost greu să…','Mâine vreau să…']
    return {title,read,help,ask,start,scene,face,word,...task,count,starters,
      write:'Scrie propoziția întreagă. Citește-o cu voce tare.'+(i>=17?' Adaugă un gând al tău.':''),
      pages:[],reading:[ [ask,words,answer,'Recitește biletul încet. Caută cuvintele care răspund la întrebare.'],
        ['Ce cuvânt formează silabele „'+help+'”?',[],0,'Unește silabele și spune cuvântul întreg.'] ]}
  })
  plan.forEach((lesson,i)=>{
    const list=[lesson.word]
    for(let n=1;list.length<3;n++){
      const other=plan[(i+n)%plan.length].word
      if(!list.includes(other)) list.push(other)
    }
    const pos=(i+2)%3
    list.splice(pos,0,list.shift())
    lesson.reading[1][1]=list
    lesson.reading[1][2]=pos
  })
  return plan
})()

function artFile(name){
  const path='media/'+name+'.webp'
  return typeof resources==='undefined'?path:resources[path]
}

function dailyArt(d,kind){
  return artFile('scenes/'+String(d%30+1).padStart(2,'0')+'-'+kind)
}
