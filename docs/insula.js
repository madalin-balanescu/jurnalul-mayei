'use strict'
const islandArt=(()=>{
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  function friend(kind,color,hat){
    const cat=kind===0,bird=kind===2
    return `<svg viewBox="0 0 160 160" aria-hidden="true">
      <ellipse cx="80" cy="145" rx="56" ry="9" fill="#502250" opacity=".16"/>
      <g stroke="#653454" stroke-width="4" stroke-linejoin="round">
      ${cat?'<path d="M114 126 Q160 126 140 92" fill="none" stroke="#dc7c47" stroke-width="16" stroke-linecap="round"/>':''}
      <ellipse cx="80" cy="116" rx="44" ry="31" fill="${cat?'#ffc579':bird?'#ffe481':'#fff7f9'}"/>
      <path d="M49 138q10 -19 20 0m22 0q10 -19 20 0" fill="#fff3db"/>
      <path d="M34 70 L34 27 Q34 19 65 43 H95 Q126 19 126 27 L126 70" fill="${bird?'#ffcd57':'#ffc092'}"/>
      <rect x="26" y="39" width="108" height="77" rx="38" fill="${cat?'#ffbd73':bird?'#ffe584':'#fff9fa'}"/>
      ${kind===1?`<path d="M57 39Q65 10 94 25T131 60Q99 65 89 47Q78 64 43 57Z" fill="${color}"/><path d="M66 41 L79 4 91 39Z" fill="#ffd675"/>`:''}
      ${cat?'<path d="M62 43l5 11M80 43v11M98 43l-5 11" stroke="#d37744" stroke-linecap="round"/>':''}
      <g fill="#472e4f" stroke="none">${[57,103].map(x=>`<ellipse cx="${x}" cy="76" rx="6" ry="9"/><circle cx="${x+2}" cy="73" r="2" fill="white"/><ellipse cx="${x===57?45:115}" cy="91" rx="10" ry="5" fill="#ff9192"/>`).join('')}</g>
      ${bird?'<path d="M68 87L80 78 92 87 80 96Z" fill="#ff984b"/>':'<path d="M68 91q6 10 12 0q6 10 12 0M77 86h6l-3 3Z" fill="none" stroke-linecap="round" stroke-width="3"/>'}
      <path d="M80 118l-22 -8v20l22 -8 22 8v-20Z" fill="${color}"/>
      ${hat===1?'<path d="M30 43L20 13 40 22 47 5 54 25 73 18 65 43Z" fill="#ffda59"/>':hat===2?`<path d="M25 47L45 4 70 46Z" fill="${color}"/><circle cx="45" cy="7" r="6" fill="#ffe266"/>`:hat===3?'<path d="M113 20l5 12 14 2-10 9 2 14-11-7-13 7 2-14-10-9 14-2Z" fill="#ffe477"/>':''}
      </g></svg>`
  }
  function map(){
    return `<svg viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true">
      <defs>
      <linearGradient id="isSea" x2="0" y2="1"><stop stop-color="#98eaff"/><stop offset="1" stop-color="#4ec5e5"/></linearGradient>
      <linearGradient id="isHill" x2="0" y2="1"><stop stop-color="#d9f69d"/><stop offset="1" stop-color="#83d48e"/></linearGradient>
      <g id="isPine"><ellipse rx="25" ry="6" fill="#66b67d"/><path d="M0 0V-28" stroke="#965434" stroke-width="9"/><path d="M0 -88L-25 -37H-15L-32 -12Q0 0 32 -12L15 -37H25Z" fill="#208e76"/><path d="M0 -88L-25 -37H-15L-32 -12L0 -29Z" fill="#48bd82"/></g>
      <g id="isBloom"><path d="M0 0v-17m0 12l8-5" stroke="#278366" stroke-width="4"/><path d="M0-15h.1" stroke="#fff9dc" stroke-width="16" stroke-linecap="round"/><circle cy="-15" r="4" fill="#ffb02c"/></g>
      <g id="isHut"><ellipse rx="114" ry="20" fill="#77b77b"/>
      <rect x="-78" y="-89" width="156" height="94" rx="10" fill="#ffebba" stroke="#aa6448" stroke-width="4"/>
      <path d="M38-95V-144H64V-90" fill="#cc765b" stroke="#aa6448" stroke-width="5"/>
      <path d="M-98-82Q-109-91-87-102L-6-160Q0-166 8-160L99-94Q108-80 94-77Z" fill="currentColor" stroke="#814660" stroke-width="5"/>
      <path d="M-81-103L0-157 75-105" stroke="#fff3ce" stroke-width="7" fill="none" opacity=".6"/>
      <circle cy="-112" r="14" fill="#ffde75" stroke="#fff7df" stroke-width="6"/>
      <path d="M-22 4V-37A22 22 0 0 1 22-37V4Z" fill="#945470"/><circle cx="12" cy="-19" r="4" fill="#ffda76"/>
      ${[-52,52].map(x=>`<g transform="translate(${x} -43)" stroke="#b77148" stroke-width="4"><rect x="-15" y="-17" width="30" height="36" rx="8" fill="#95ecf3"/><path d="M-14 0h28M0 -16v33"/></g>`).join('')}</g>
      </defs>
      <rect width="1000" height="500" fill="url(#isSea)"/>
      ${repeat(90,i=>`<path d="M${i*113%1000} ${i*79%500}q8 6 16 0t16 0" fill="none" stroke="#ddfbff" stroke-width="4" opacity=".6"/>`)}
      <path id="isLand" d="M75 310Q-5 220 107 164Q138 53 302 76Q411-12 558 50Q715 14 812 109Q1013 163 916 315Q988 465 726 437Q591 507 448 445Q276 505 186 419Q32 425 75 310Z" fill="url(#isHill)" stroke="#fffce1" stroke-width="40"/>
      <use href="#isLand" transform="translate(0 -8)" style="opacity:.45"/>
      <path d="M199 320Q298 266 225 157Q390 252 514 175Q636 252 788 154Q723 272 804 330Q635 414 498 305Q392 388 199 320" fill="none" stroke="#fcdf9b" stroke-width="39" stroke-linejoin="round"/>
      <path d="M199 320Q298 266 225 157Q390 252 514 175Q636 252 788 154Q723 272 804 330Q635 414 498 305Q392 388 199 320" fill="none" stroke="#fff3bd" stroke-width="6" stroke-dasharray="4 16" stroke-linecap="round"/>
      ${[[105,220],[334,135],[623,137],[885,210],[360,380],[662,395],[96,345],[881,371]].map(([x,y])=>`<use href="#isPine" x="${x}" y="${y}"/><use href="#isPine" transform="translate(${x+32} ${y+10}) scale(.64)"/>`).join('')}
      ${repeat(22,i=>`<use href="#isBloom" x="${132+i*83%735}" y="${135+i*97%272}"/>`)}
      <use href="#isHut" transform="translate(502 164) scale(.93)" color="#f36a78"/>
      <use href="#isHut" transform="translate(214 171) scale(.71)" color="#9b78ee"/>
      <g transform="translate(785 170)"><rect x="-68" y="-78" width="136" height="85" rx="9" fill="#98556a"/><rect x="-78" y="-25" width="156" height="39" rx="6" fill="#f3a650"/>
      ${repeat(7,i=>`<path transform="translate(${i*23-80} 0)" d="M0-65L10-111H30L23-65Q11-46 0-65Z" fill="${i%2?'#fff5ce':'#f56268'}"/><circle cx="${i*20-60}" cy="-31" r="11" fill="${['#ff9390','#ffe76c','#98de61'][i%3]}"/>`)}</g>
      <g transform="translate(206 351)"><ellipse rx="102" ry="30" fill="#7cbd76"/><rect x="-86" y="-32" width="172" height="40" rx="14" fill="#ba734a"/>
      ${repeat(5,i=>`<use href="#isBloom" transform="translate(${i*33-68} -25) scale(${i%2?2.3:3})"/>`)}</g>
      <g transform="translate(784 331)"><path d="M-105-35Q0 67 105-35L89 13Q0 65-89 13Z" fill="#ba7656"/><ellipse rx="105" ry="34" fill="#ffe0a6"/><path d="M-82-9v-85Q0-42 82-94V-9" fill="none" stroke="#854863" stroke-width="7"/>
      ${repeat(7,i=>`<path d="M${i*21-73} ${-86+5*(9-(i-3)**2)/3}h19l-9 24Z" fill="${['#ffe470','#a478fa','#ff698e'][i%3]}"/>`)}</g>
      </svg>`
  }
  return {map,friend}
})()
