# Jurnalul Mayei pe tabletă

„Încep ziua” deschide un parcurs ghidat de aproximativ 28 de minute. Mira oferă indicii în exerciții. Maya poate deschide și o activitate direct de pe prima pagină.

| Activitate | Minute orientative | Cum lucrează Maya |
| --- | ---: | --- |
| Citire | 2 | Citește biletul cu voce tare și răspunde la două întrebări. |
| Scriere | 7 | Trasează literele unui cuvânt, scrie propoziția lecției și încheie cu o notă în jurnal. |
| Calcul | 6 | Rezolvă zece exerciții și scrie pe pătrățele. Poate relua doar exercițiile la care a folosit indicii. |
| Logică | 3 | Descoperă reguli, ordonează sau elimină variante. |
| Educație financiară | 3 | Ia o decizie și rezolvă o problemă cu bani de joc. |
| Emoții | 2 | Explorează două situații și poate alege să nu răspundă. Răspunsurile rămân nesalvate și nu se notează. |
| Misiune în familie | 5 | Alege un gest concret, lasă tableta și revine pentru o întrebare de reflecție. |

Sunt 30 de lecții și 30 de misiuni care se rotesc după data locală. Misiunea poate fi schimbată. „Am făcut misiunea” este o confirmare voluntară. Nu există cronometru sau penalizare pentru pauze.

## Progres și feedback

În prima săptămână, calculele pornesc de la numere până la 10. Testele urcă apoi până la 12, 16 și 20. Ultimele cinci bilete cer două operații. Cel mult trei din zece întrebări reiau, cu alte numere, tipuri de calcul la care Maya a avut nevoie de ajutor. O dificultate adaugă două puncte de prioritate, până la patru. O zi fără greșeli la acel tip scade prioritatea cu un punct. Testul început rămâne stabil. La scris se poate relua o literă dificilă, la citire apar silabele, iar la logică modelul devine mai simplu. Adaptarea folosește istoricul local al dispozitivului de lucru.

La final, raportul folosește cel mai bun test complet de calcul, două întrebări de citire și trei de logică. Pragurile orientative sunt 90% pentru „Foarte bine”, 70% pentru „Bine” și 50% pentru „În progres”. Sub 50% apare „Cu sprijin”. Corecturile sunt recunoscute separat. Dacă lipsesc răspunsuri, se afișează doar rezultatul testului complet sau un mesaj pentru jurnal. Scrisul liber, emoțiile și misiunea nu primesc note.

Cele două seturi suplimentare de câte cinci calcule sunt opționale. Ele se pot relua separat, în afara celor 28 de minute, fără a schimba calificativul. Ilustrațiile pentru logică și emoții folosesc efecte care respectă preferința dispozitivului pentru mișcare redusă.

## Educație financiară și feedback

Fiecare zi are câte o scenă distinctă pentru poveste, logică, bani și emoții. La bani, Maya compară alternative, alege ce este necesar și calculează cu sume până la 20 de lei. Dacă a avut dificultăți, Mira afișează un indiciu de la începutul exercițiului următor dintr-o zi viitoare. Aceste răspunsuri nu schimbă calificativul de bază.

După test, „Cum m-am simțit?” deschide întrebările opționale. La finalul lecției, „Părerea mea” permite o nouă înregistrare. Maya poate sări peste întrebări, reveni la ele sau închide fără salvare. Butonul „Salvez răspunsurile” păstrează răspunsurile în browser și le pune în așteptare pentru sincronizare.

## Raportul părintelui

1. Pe tabletă, deschide versiunea actualizată a site-ului în browserul folosit la lecții. Conectează contul Google autorizat din „Backup” dacă nu este deja conectat. Așteaptă „Backup ✓”. La prima sincronizare sunt incluse și feedbackul și scorurile disponibile din ediția de 30 de zile. Pentru exercițiile dinaintea actualizării nu se pot recupera opțiunile greșite care nu au fost salvate.
2. Pe laptop, deschide site-ul cu același cont și așteaptă „Backup ✓”. În „Albumul meu” alege „Exportă raportul”. Datele noi apar și când pagina rămâne deschisă. Dacă tableta a fost offline, următoarea sincronizare necesită ca site-ul să fie deschis cu acces la internet.
3. Verifică mesajele înainte de a partaja fișierul JSON. Acesta include feedbackul, rezumate pe zi și dispozitiv, testele încheiate, încercările și greșelile. Secțiunea `greseli` este un extras din `incercari`. La scris se transmit litera și observația despre trasare, fără imaginea încercării. Opțiunile din activitatea Emoții nu sunt înregistrate. Nu se includ emailul sau paginile manuscrise în raport.

Firebase păstrează raportul sub `journal/31000:0`, cu aceleași reguli de acces ale părintelui. Înregistrările proprii sunt separate de cele primite, pentru a evita suprascrierea între dispozitive. Deconectarea închide sincronizarea și elimină din raport înregistrările primite de pe alte dispozitive. Datele create pe acest dispozitiv rămân locale. Exportul nu șterge datele.

## Foaia de lucru și protecția la atingeri

La „Calculez”, exemplul rezolvat arată cum se așază câte o cifră sau un semn în fiecare pătrățel. Maya scrie doar operațiile din „Scrie tu” și completează cifrele lipsă. La „Scriu”, modelul de mână arată propoziția completă. În prima zi se poate alege între suport și decor. Modelele rămân deasupra foii și nu intră în album sau PDF.

„Doar S Pen” este activ la deschiderea aplicației. Pe foile de calcul, scris și jurnal și la trasarea literelor, folosește vârful stylusului inclusiv pentru butoane. Pentru scrisul cu degetul, ține apăsat o secundă pe „Doar S Pen” și ridică degetul. Atinge „Activează S Pen” pentru a reveni. Se poate folosi și mouse-ul. Protecția depinde de identificarea stylusului de către browser și nu controlează gesturile sistemului de operare.

## Modele și date

În activitatea de scris, Maya poate alege un cuvânt sau alfabetul, de mână sau de tipar. După încercare, „Verific litera” compară urmele cu litera de referință. Portocaliul arată porțiunile neacoperite. Mira compară poziția și conturul. Exercițiul pentru o singură literă nu evaluează ordinea trasăturilor sau pronunția. Modelele de mână folosesc Playwrite RO, distribuit sub licența din docs/fonts/PlaywriteRO-OFL.txt.

Ediția portabilă de 30 de zile pornește cu o memorie separată de prototip. Site-ul folosește un spațiu local separat, cu prefixul `maya30:`. În Firebase, ziua 1 folosește identificatorul 30000, iar ziua 30 folosește 30029. Paginile și steluțele vechi sunt ignorate inclusiv după reconectare. Paginile retrase sunt vizibile în album ca arhivă. Progresul la test, misiunea și ultima literă aleasă rămân în browser. Exercițiul de trasare este temporar. Raportul nu transferă sesiunea de lucru, misiunile sau contururile de trasare pe alt dispozitiv.

## Verifică, Mira!

Pe paginile „Calculez” și „Scriu”, Maya poate urmări ghidul pal de pe foaie sau îl poate ascunde. După ce scrie, apasă „Verifică, Mira!” cu creionul. Mira marchează cu portocaliu un singur loc de revăzut. Maya poate șterge, corecta și verifica din nou. „Indiciu” deschide explicația lecției. „Înapoi” readuce cerința.

- Pe pătrățele, scrie tot calculul, câte un semn în fiecare căsuță. În prima zi, scrie cele două operații pe rânduri separate. Mira compară cifrele și semnele cu exercițiul, inclusiv numărul lipsă. Semnele suprapuse sau foarte apropiate pot fi greu de separat.
- Pe primul rând albastru, copiază propoziția în dreptul ghidului. Mira compară contururile, poziția, spațiile, unele diacritice și punctul. Când scrisul se îndepărtează de model, indiciile sunt mai generale. Mira poate interpreta greșit un scris diferit de model. Pentru mai multe rânduri, Mira trece la citirea scrisului liber.
- Verificarea rulează local pe cerneala vizibilă. Sugestiile pentru calcul și trasare apar la `incercari` în raport, cu `verificareAutomata`, `observatie` și starea ghidului. Ele nu scad calificativul. Sincronizarea existentă a paginilor și a raportului se aplică în continuare.

Modelul de cifre și semne este inclus în `docs/cifre.js`. Pentru reantrenare, `python3 antreneaza.py` folosește PyTorch, torchvision, OpenCV, NumPy, cifre MNIST și semne sintetice. Scorul imprimat în timpul antrenării măsoară doar clasificarea cifrelor MNIST izolate. Precizia pe scrisul Mayei trebuie evaluată separat.

## Mira citește scrisul liber

În „Scriu”, apasă „Ascund ghidul”, scrie propoziția oriunde pe foaie și apasă „Verifică, Mira!”. În „Jurnalul meu”, scrie direct și apasă același buton. Lasă puțin spațiu între rânduri. Mira afișează fiecare rând lângă transcriere. La exercițiu compară cu cerința, inclusiv numerele și diacriticele. În jurnal verifică majuscula și punctuația de bază. Nu evaluează sensul poveștii sau gramatica în ansamblu. Rândurile care se ating, literele legate și scrisul foarte mic pot fi citite greșit.

Dacă Mira a citit greșit, corectează în casetă textul ca să corespundă exact cernelii, chiar dacă Maya a greșit exercițiul. Pentru a corecta exercițiul, revino la foaie. „Confirm ce am scris” salvează etichetele și reprezentări vizuale reduse ale rândurilor și cuvintelor. Verifică toate rândurile înainte de confirmare. Poți ieși prin „Înapoi” fără să salvezi exemple.

Profilul folosește până la 200 de exemple recente în browserul curent (`maya-handwriting-v1`). Mira compară formele noi cu exemplele confirmate și reutilizează corecturile la potriviri apropiate. Modelul de bază rămâne fix. „Ce ține minte Mira?” → „Șterg exemplele” golește profilul. Ștergerea datelor browserului elimină și profilul. Transcrierile și profilul nu se adaugă în Firebase sau în raport. Paginile scrise continuă să folosească sincronizarea existentă. Verificarea unei propoziții cerute înregistrează doar activitatea și cerința, fără punctaj.

La prima conectare se descarcă aproximativ 19 MB suplimentari pentru citire offline. Este necesar un browser modern cu WebAssembly SIMD. [PaddleOCR latin PP-OCRv5 mobile](https://huggingface.co/PaddlePaddle/latin_PP-OCRv5_mobile_rec_onnx/tree/89d3a50e2c27e2e7cceeab0e944c25c807d5db4f) furnizează modelul ONNX și alfabetul extras din `inference.yml` cu simbolul gol și spațiul adăugate pentru decodarea CTC. [ONNX Runtime Web 1.22.0](https://github.com/microsoft/onnxruntime/tree/v1.22.0) execută modelul local. Licențele se găsesc în `docs/ocr`.

## Verificare locală

Din acest director, pornește `python3 -m http.server 8472 --bind 127.0.0.1 --directory docs`. Deschide http://127.0.0.1:8472/ și rulează `node verifica.cjs` într-un al doilea terminal. Pentru modelele tuturor zilelor și simularea simultană a stylusului și a palmei, rulează și `node verifica-scris.cjs`. Rulează și `node verifica-mira.cjs` pentru cele 30 de zile, corecturi cu radiera și indicii de scris. Pentru transcriere, învățare după confirmare, ștergere și reîncărcare offline, rulează `node verifica-liber.cjs`. Testele folosesc Chrome și puppeteer-core din proiectul proba3d. Prima încărcare a site-ului necesită conexiune pentru salvarea resurselor offline.

Pentru o copie portabilă, rulează `python3 portabil.py`. Fișierul HTML rezultat include cele 30 de lecții și resursele pentru exerciții. Deschide-l în browser. Progresul din această copie este separat de site. Copia nu sincronizează conturi sau lecții noi.
