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

În prima săptămână, calculele pornesc de la numere până la 10. Testele urcă apoi până la 12, 16 și 20. Ultimele cinci bilete cer două operații. Cel mult trei din zece întrebări reiau, cu alte numere, tipuri de calcul la care Maya a avut nevoie de ajutor. O dificultate adaugă două puncte de prioritate, până la patru. O zi fără greșeli la acel tip scade prioritatea cu un punct. Testul început rămâne stabil. La scris se poate relua o literă dificilă, la citire apar silabele, iar la logică modelul devine mai simplu. Acest istoric rămâne în browser.

La final, raportul folosește cel mai bun test complet de calcul, două întrebări de citire și trei de logică. Pragurile orientative sunt 90% pentru „Foarte bine”, 70% pentru „Bine” și 50% pentru „În progres”. Sub 50% apare „Cu sprijin”. Corecturile sunt recunoscute separat. Dacă lipsesc răspunsuri, se afișează doar rezultatul testului complet sau un mesaj pentru jurnal. Scrisul liber, emoțiile și misiunea nu primesc note.

Cele două seturi suplimentare de câte cinci calcule sunt opționale. Ele se pot relua separat, în afara celor 28 de minute, fără a schimba calificativul. Ilustrațiile pentru logică și emoții folosesc efecte care respectă preferința dispozitivului pentru mișcare redusă.

## Educație financiară și feedback

Fiecare zi are câte o scenă distinctă pentru poveste, logică, bani și emoții. La bani, Maya compară alternative, alege ce este necesar și calculează cu sume până la 20 de lei. Dacă a avut dificultăți, Mira afișează un indiciu de la începutul exercițiului următor dintr-o zi viitoare. Aceste răspunsuri nu schimbă calificativul de bază.

După test, „Cum m-am simțit?” deschide întrebările opționale. La finalul lecției, „Părerea mea” permite o nouă înregistrare. Maya poate sări peste întrebări, reveni la ele sau închide fără salvare. Butonul „Salvez răspunsurile” păstrează răspunsurile în browserul curent pe tabletă, separat de Firebase.

Pentru analiză, deschide „Albumul meu” și apasă „Exportă feedback”. Fișierul JSON include toate răspunsurile păstrate în acest browser, cu data în UTC, ziua, titlul, momentul, opțiunile alese și mesajul opțional. Verifică mesajele înainte de a partaja fișierul. Exportul nu șterge răspunsurile și nu include imagini, pagini scrise, contul sau notele. Descarcă fișierul înainte să ștergi datele browserului.

## Modele și date

În activitatea de scris, Maya poate alege un cuvânt sau alfabetul, de mână sau de tipar. După încercare, „Verific litera” compară urmele cu litera de referință. Portocaliul arată porțiunile neacoperite. Mira compară poziția și conturul. Nu recunoaște scrisul liber, ordinea trasăturilor sau pronunția. Modelele de mână folosesc Playwrite RO, distribuit sub licența din docs/fonts/PlaywriteRO-OFL.txt.

Ediția portabilă de 30 de zile pornește cu o memorie separată de prototip. Site-ul folosește un spațiu local separat, cu prefixul `maya30:`. În Firebase, ziua 1 folosește identificatorul 30000, iar ziua 30 folosește 30029. Paginile și steluțele vechi sunt ignorate inclusiv după reconectare. Paginile retrase sunt vizibile în album ca arhivă. Progresul la test, misiunea și ultima literă aleasă rămân în browser. Exercițiul de trasare este temporar. Testul, misiunile și trasarea nu intră în backupul Firebase.

## Verificare locală

Din acest director, pornește `python3 -m http.server 8472 --bind 127.0.0.1 --directory docs`. Deschide http://127.0.0.1:8472/ și rulează `node verifica.cjs` într-un al doilea terminal. Testul folosește Chrome și puppeteer-core din proiectul proba3d. Prima încărcare a site-ului necesită conexiune pentru salvarea resurselor offline.

Pentru o copie portabilă, rulează `python3 portabil.py`. Fișierul HTML rezultat include cele 30 de lecții și resursele pentru exerciții. Deschide-l în browser. Progresul din această copie este separat de site. Copia nu sincronizează conturi sau lecții noi.
