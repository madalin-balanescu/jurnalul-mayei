'use strict'
const finance=(()=>{
  // Each pair links a spending decision to a calculation with pretend money.
  const cards=[
    ['Scena cade. Ai 10 lei. Ce cumperi întâi?','Suportul de 6 lei','Decorul de 5 lei','O fundă de 2 lei','Ce ține scena în picioare?',10,-6],
    ['Daria are deja pantofi de dans. Cum păstrează banii pentru sală?','Îi folosește pe cei de acasă','Cumpără o pereche nouă','Cumpără două perechi','Verifică ce are deja.',5,2],
    ['Luma vrea stele de hârtie. Cum află cât costă?','Citește prețul','Numără culorile','Măsoară cutia','Caută eticheta cu lei.',5,-3],
    ['Mira vinde bilete de hârtie la joc. Unde ține banii ca să îi poată număra?','În caseta de la tejghea','Amestecați cu biletele','Pe podea','Caută un loc doar pentru încasări.',4,4],
    ['Decorul costă 7 lei. Ai doar 5 lei. Ce poți face?','Mai strâng bani','Plătesc doar 5 lei','Cer rest','Prețul este mai mare decât suma ta.',7,-5,'gap'],
    ['Sala se închiriază pe oră. Cum afli prețul înainte să rezervi?','Întreb cât costă o oră','Număr ferestrele','Aleg sala cea mai mare','Ce trebuie să știi ca să faci un buget?',10,-4],
    ['Ai 9 lei. Ce poți cumpăra pentru premieră fără să depășești bugetul?','Bilete de 8 lei','Un afiș de 10 lei','Două seturi de câte 5 lei','Bugetul e suma pe care o poți folosi.',9,-8],
    ['Mura are o cutie bună acasă. Cum economisești pentru decor?','Refolosesc cutia','Cumpăr una la fel','Cumpăr două noi','Ce obiect poți folosi din nou?',6,3],
    ['Piu vrea o tobă. Ce înseamnă să economisească?','Pune bani deoparte','Cheltuie tot azi','Pierde portofelul','Cum păstrează bani pentru mai târziu?',4,6],
    ['Mira și Daria cumpără împreună o minge. Cum află câți bani au în total?','Adună sumele','Scad o sumă din alta','Numără buzunarele','Pun banii la un loc.',5,5],
    ['Aceeași panglică este 4 lei la un magazin și 6 lei la altul. Unde plătești mai puțin?','La cel de 4 lei','La cel de 6 lei','Prețul este egal','Compară prețurile pentru aceeași lungime.',6,-4,'difference'],
    ['Un umeraș costă 3 lei. Ce sumă dai ca să nu primești rest?','3 lei','5 lei','10 lei','Plata exactă este egală cu prețul.',10,-3],
    ['Ai 12 lei pentru felicitări. Vrei să păstrezi 4 lei. Ce faci întâi?','Pun 4 lei deoparte','Cheltui 12 lei','Cumpăr de 10 lei','Separă economiile de banii de cumpărături.',12,-4,'reserve'],
    ['Ai nevoie de două plicuri. Ce preț compari cu oferta pentru două?','Prețul a două plicuri separate','Prețul unui singur plic','Prețul unei cărți','Compară același număr de obiecte.',6,6],
    ['Daria are o sticlă cu apă. Ce alegere o ajută să economisească?','Folosește sticla ei','Cumpără apă deși are','Cumpără încă o sticlă','Caută ce poate folosi deja.',15,-5,'reserve'],
    ['Un bilet costă 8 lei. Ai dat 10. Cum verifici restul?','Adun prețul și restul','Adun prețul de două ori','Număr biletele','Trebuie să obții suma dată.',10,-8],
    ['Florile costă 14 lei. Ai 9 lei. Ce întrebare te ajută să faci un plan?','Cât mai am de strâns?','Ce culoare are casa?','Câte scaune sunt?','Compară suma ta cu prețul.',14,-9,'gap'],
    ['O floare de hârtie s-a desprins. Cum eviți o cheltuială dacă ai lipici?','O lipesc la loc','Cumpăr un panou nou','Arunc toate florile','Se poate repara?',7,8],
    ['Podul cere cuburi de 11 lei și lipici de 4 lei. Cum afli costul întreg?','Adun ambele prețuri','Număr doar cuburile','Scad lipiciul','Trebuie plătite ambele materiale.',11,4],
    ['Două echipe pun câte 8 lei pentru muzică. Unde notează suma ca să nu o uite?','În jurnalul de cheltuieli','Pe o foaie pe care o aruncă','Nicăieri','Caută un loc în care poți verifica mai târziu.',8,8],
    ['Două ghirlande identice costă 18 lei și 13 lei. Care lasă mai mulți bani în portofel?','Cea de 13 lei','Cea de 18 lei','Ambele la fel','Prețul mai mic lasă un rest mai mare.',18,-13,'difference'],
    ['Mira rezervă 7 lei pentru lumini din cei 16 lei. Poate folosi toți cei 16 lei pentru decor?','Nu, păstrează banii pentru lumini','Da, îi poate cheltui de două ori','Da, prețul nu contează','Un leu poate fi cheltuit o singură dată.',16,-7,'reserve'],
    ['Piu a strâns 12 lei. Toba costă 19 lei. Ce face ca să ajungă la țintă?','Mai pune bani în pușculiță','Cumpără altceva de 12 lei','Golește pușculița','Ținta este prețul tobei.',19,-12,'gap'],
    ['Mira primește un bon pentru gustări. Ce verifică pe el?','Produsele și suma plătită','Ora dansului','Numele tuturor colegilor','Bonul arată ce ai cumpărat.',20,-13],
    ['Un loc costă 9 lei. Vrei două locuri. Ce preț trebuie să afli?','Totalul pentru două locuri','Doar primul loc','Prețul pentru trei locuri','Fiecare loc are același preț.',9,9],
    ['Vinzi bilete la joc. Cum afli ce bani rămân după ce plătești hârtia?','Scad costul hârtiei din încasări','Adun costul la încasări','Ignor costul','Încasările sunt banii primiți.',8,6,-3],
    ['Ai 20 de lei. Pălăria costă 9 lei și funda 4 lei. Cum verifici dacă îți ajung?','Compar totalul cu 20 de lei','Verific doar pălăria','Verific doar funda','Include ambele prețuri.',20,-9,-4],
    ['Pentru invitații ai două cheltuieli. Cum eviți să uiți una?','Le scriu pe amândouă','O notez doar pe cea mică','O notez doar pe cea mare','O listă completă te ajută să faci planul.',18,-8,-6],
    ['A rămas o sumă pentru repetiție. Cum te pregătești pentru o cheltuială neașteptată?','Păstrez o rezervă','Cheltui tot imediat','Ignor ce a rămas','O rezervă îți poate fi utilă mai târziu.',19,-7,-5],
    ['După spectacol vreți să cumpărați o carte împreună. Ce faceți înainte să alegeți?','Numărăm banii rămași','Promitem orice sumă','Alegem cea mai scumpă carte','Aflați mai întâi cât aveți.',7,8,-4]
  ]
  const lei=n=>n===1?'1 leu':n===20?'20 de lei':n+' lei'
  function row(prompt,options,hint,why,d,labels){
    const answer=(d+Math.floor(d/4))%3
    options.splice(answer,0,options.shift())
    return [prompt,options,answer,hint,why,labels]
  }
  function lesson(d){
    const [q,yes,no,other,tip,a,b,type]=cards[d%cards.length]
    const c=Number.isInteger(type)?type:0
    const sum=a+b+c
    const display=[a,b,...(c?[c]:[])].map((n,i)=>(i?(n<0?'− ':'+ '):'')+lei(Math.abs(n)))
    let prompt='Plătești cu '+lei(a)+'. Prețul este '+lei(-b)+'. Ce rest primești?'
    let hint='Numără de la preț până la suma dată.'
    if(c){
      prompt='Ai '+lei(a)+(b>0?', primești '+lei(b):', cheltuiești '+lei(-b))+' și apoi plătești '+lei(-c)+'. Cât îți rămâne?'
      hint='După primul pas ai '+lei(a+b)+'. Acum scade ultima plată.'
    }else if(type==='gap'){
      prompt='Ținta ta este de '+lei(a)+'. Ai strâns '+lei(-b)+'. Cât mai lipsește?'
      hint='Numără de la economiile tale până la țintă.'
    }else if(type==='reserve'){
      prompt='Din '+lei(a)+' păstrezi '+lei(-b)+'. Cât mai poți cheltui?'
      hint='Scade din buget banii puși deoparte.'
    }else if(type==='difference'){
      prompt='Prețurile sunt '+lei(a)+' și '+lei(-b)+'. Cât economisești alegând prețul mic?'
      hint='Scade prețul mic din cel mare.'
    }else if(b>0){
      prompt='Mira pune '+lei(a)+' în pușculiță. Daria adaugă '+lei(b)+'. Cât au împreună?'
      hint='Adună cele două sume.'
    }
    const details={
      3:'La casetă erau 4 lei. Mira mai încasează 4 lei. Câți lei sunt acum?',
      9:'Mira are 5 lei și Daria are 5 lei. Cât au pentru minge?',
      13:'Un plic costă 6 lei. Cât costă două plicuri la același preț?',
      18:'Cuburile costă 11 lei și lipiciul 4 lei. Cât costă împreună?',
      19:'Fiecare echipă pune 8 lei. Cât adună cele două echipe?',
      24:'Dai câte 9 lei pentru fiecare dintre cele două locuri. Cât plătești?',
      25:'Ai încasat întâi 8 lei, apoi 6 lei. Hârtia a costat 3 lei. Cât rămâne?'
    }
    prompt=details[d%cards.length]||prompt
    return [row(q,[yes,no,other],tip,yes+'. '+tip,d,[]),
      row(prompt,[sum,sum-1,sum+1].map(lei),hint,display.join(' ')+' = '+lei(sum)+'.',d+2,display)]
  }
  return {lesson}
})()
