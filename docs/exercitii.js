'use strict'
// Each row contains the prompt, choices, correct answer and a hint for the next attempt.
const rounds = [
 [
  ['3 + 2 = ?', [4,5,6,7],5,'Pornește de la 3 și numără încă 2.'],
  ['7 − 3 = ?', [3,5,6,4],4,'Arată 7 degete. Îndoaie 3.'],
  ['Ce număr vine după 8?', [9,7,10,6],9,'Numără de la 6 până la 10.'],
  ['4 + ? = 7', [2,4,3,5],3,'Câți pași faci de la 4 până la 7?'],
  ['Mira are 5 cuburi roșii și 3 albastre. Câte cuburi are?', [7,8,2,9],8,'Pune cele două grupe împreună.'],
  ['Care este cel mai mic număr?', [9,6,8,4],4,'Care apare primul când numeri de la 1?'],
  ['9 − ? = 6', [3,2,4,5],3,'Numără înapoi de la 9 până la 6.'],
  ['Ce calcul dă 10?', ['4 + 5','8 − 2','7 + 3','6 + 3'],'7 + 3','Verifică fiecare calcul pe degete.'],
  ['Pe scenă sunt 2 rânduri a câte 5 cuburi. Câte sunt în total?', [7,10,5,9],10,'Adună cuburile din cele două rânduri.'],
  ['Mira are 10 lei. Dă 3 lei pe hârtie și 2 pe lipici. Câți lei mai are?', [8,7,6,5],5,'Scade întâi 3 lei, apoi încă 2.']
 ],
 [
  ['6 + 3 = ?', [8,7,9,10],9,'Numără 3 pași după 6.'],
  ['10 − 2 = ?', [8,6,9,7],8,'Fă doi pași înapoi de la 10.'],
  ['2, 4, 6, 8, …', [9,12,7,10],10,'Șirul crește din doi în doi.'],
  ['? + 3 = 9', [7,6,5,4],6,'Dacă iei 3 din 9, ce rămâne?'],
  ['Daria bate din palme de 3 ori, apoi încă de 3 ori. De câte ori bate?', [3,9,6,5],6,'Adună cele două serii.'],
  ['Care număr este între 6 și 8?', [7,9,6,8],7,'Numără înainte de la 6.'],
  ['4 + 4 = ?', [6,5,7,8],8,'Numără cele două grupe de 4 pași.'],
  ['Daria face 9 pași. Ultimii 2 sunt înapoi. Câți pași a făcut înainte?', [9,7,8,6],7,'Scade pașii făcuți înapoi.'],
  ['Care calcul dă cel mai mare rezultat?', ['5 + 2','9 − 1','6 + 4','3 + 6'],'6 + 4','Calculează fiecare sumă și diferență.'],
  ['Pe scenă sunt 7 fete. Vin 3, apoi pleacă 4. Câte rămân?', [6,4,7,8],6,'Adună întâi fetele care vin. Apoi scade 4.']
 ],
 [
  ['8 − 2 = ?', [5,7,6,4],6,'Numără înapoi de două ori.'],
  ['6 + 4 = ?', [10,9,8,11],10,'Câte degete ai la ambele mâini?'],
  ['Ce număr lipsește?  9, 8, …, 6', [8,6,5,7],7,'Șirul scade cu 1.'],
  ['5 + ? = 10', [4,5,6,7],5,'Câte degete mai ridici după primele cinci?'],
  ['Luma are 10 panglici. Dăruiește 3. Câte păstrează?', [6,9,7,8],7,'Numără înapoi de trei ori de la 10.'],
  ['Care este cel mai mare număr?', [4,9,2,5],9,'Care apare ultimul când numeri?'],
  ['2 + 5 = ?', [7,5,6,8],7,'Începe de la 5 și mai adaugă 2.'],
  ['Ce calcul dă 6?', ['2 + 1','7 − 2','1 + 3','8 − 2'],'8 − 2','Încearcă fiecare variantă.'],
  ['Pe cortină sunt 5 stele sus și 4 jos. Câte sunt în total?', [8,9,10,7],9,'Adună stelele de pe cele două rânduri.'],
  ['Luma are 10 mărgele. Folosește 5, apoi încă 3. Câte rămân?', [5,3,2,1],2,'Află câte a folosit în total. Scade din 10.']
 ]
]
