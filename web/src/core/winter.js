// New Year decoration drawn over the house picture (SVG layer, 1050×1050 coordinates).
// Shown from 1 December to 31 January, so nobody has to remember to take it down.
export const isWinter=(date=new Date())=>date.getMonth()===11||date.getMonth()===0;
const rnd=(i,k)=>{const x=Math.sin(i*12.9898+k*78.233)*43758.5453;return x-Math.floor(x)};
const line=(p,q,n)=>Array.from({length:n},(_,i)=>[Math.round(p[0]+(q[0]-p[0])*(i+.5)/n),Math.round(p[1]+(q[1]-p[1])*(i+.5)/n)]);
const lightColors=['#ff4d5a','#ffd84d','#4dc3ff','#7dff6b','#ff8ad8'];
const garland=(p,q,n,seed)=>`<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="#0e3a2a" stroke-width="3"/>`+line(p,q,n).map(([x,y],i)=>{const c=lightColors[(i+seed)%5];return `<g class="winter-light" style="--k:${(i*3+seed)%8}"><circle cx="${x}" cy="${y+8}" r="17" fill="${c}" opacity=".35"/><circle cx="${x}" cy="${y+8}" r="7" fill="${c}"/></g>`}).join('');
const snowStrip=(pts,w)=>{const d=pts.map(p=>p.join(',')).join(' ');return `<polyline points="${d}" fill="none" stroke="#bcd3e6" stroke-width="${w+5}" stroke-linecap="round" stroke-linejoin="round" transform="translate(0,5)"/><polyline points="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`};
const snowBlobs=(p,q,n,r,seed)=>line(p,q,n).map(([x,y],i)=>`<circle cx="${x+Math.round((rnd(i,seed)-.5)*14)}" cy="${y-Math.round(rnd(i,seed+1)*6)}" r="${Math.round(r*(.7+rnd(i,seed+2)*.6))}" fill="#fff"/>`).join('');
const fir=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><rect x="-9" y="-6" width="18" height="26" rx="3" fill="#6b4a2e"/><path d="M0-150 L-52-76 H52Z" fill="#2f9a5d"/><path d="M0-112 L-70-30 H70Z" fill="#267f4c"/><path d="M0-72 L-88 10 H88Z" fill="#1f6a3f"/><path d="M0-150 L-20-122 Q0-114 20-122Z M0-112 L-26-86 Q0-76 26-86Z M0-72 L-34-44 Q0-34 34-44Z" fill="#fff"/><circle cx="-30" cy="-6" r="7" fill="#ff4d5a"/><circle cx="26" cy="-30" r="7" fill="#ffd84d"/><circle cx="-14" cy="-50" r="6" fill="#4dc3ff"/><circle cx="30" cy="2" r="6" fill="#ffd84d"/><circle cx="0" cy="-86" r="6" fill="#ff4d5a"/><path class="winter-light" style="--k:3" d="M0-172 l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1Z" fill="#ffd84d"/></g>`;
export const houseDecor=()=>`<svg class="absolute inset-0 size-full overflow-visible" viewBox="0 0 1050 1050" aria-hidden="true" focusable="false">
 ${snowStrip([[108,384],[160,332],[232,262],[302,192],[350,146],[430,160],[500,172]],22)}${snowBlobs([112,380],[348,148],8,15,1)}
 ${snowStrip([[596,190],[650,212],[700,236]],20)}${snowBlobs([600,192],[698,234],4,14,6)}
 ${snowStrip([[656,277],[830,257],[972,273]],16)}${snowBlobs([660,276],[968,272],8,10,9)}
 <ellipse cx="550" cy="146" rx="49" ry="12" fill="#fff"/><ellipse cx="550" cy="150" rx="49" ry="8" fill="#bcd3e6" opacity=".55"/>
 ${snowStrip([[184,461],[566,459]],11)}${snowStrip([[430,546],[720,524]],11)}
 ${snowStrip([[840,371],[958,371]],9)}${snowStrip([[840,491],[958,491]],9)}${snowStrip([[922,612],[958,612]],9)}
 ${garland([124,392],[358,160],10,0)}${garland([604,404],[746,408],5,2)}
 <path d="M510 146 Q514 92 572 72 Q606 66 612 98 Q582 104 594 148Z" fill="#e5322d"/><ellipse cx="552" cy="150" rx="52" ry="14" fill="#fff"/><circle cx="612" cy="92" r="15" fill="#fff"/>
 <g transform="translate(566 622)"><circle r="26" fill="none" stroke="#1f7a47" stroke-width="13"/><circle r="26" fill="none" stroke="#35b36a" stroke-width="5" stroke-dasharray="3 6"/><circle cx="-19" cy="-10" r="4.5" fill="#ff4d5a"/><circle cx="17" cy="-16" r="4.5" fill="#ff4d5a"/><circle cx="21" cy="12" r="4.5" fill="#ffd84d"/><path d="M0 24 l-17 16 7 -19Z M0 24 l17 16 -7 -19Z" fill="#e5322d"/><circle cy="24" r="5" fill="#c9231f"/></g>
 <g fill="#fff" opacity=".92"><circle cx="70" cy="560" r="18"/><circle cx="108" cy="528" r="26"/><circle cx="150" cy="512" r="26"/><circle cx="192" cy="530" r="22"/><circle cx="130" cy="552" r="22"/><circle cx="172" cy="555" r="18"/></g>
 <g fill="#fff" opacity=".92"><circle cx="838" cy="640" r="15"/><circle cx="872" cy="620" r="21"/><circle cx="910" cy="622" r="20"/><circle cx="944" cy="645" r="15"/><circle cx="890" cy="640" r="16"/></g>
 <g fill="#fff" opacity=".92"><ellipse cx="120" cy="752" rx="58" ry="11"/><ellipse cx="785" cy="808" rx="68" ry="11"/><ellipse cx="955" cy="772" rx="48" ry="9"/><ellipse cx="520" cy="862" rx="70" ry="10"/><ellipse cx="260" cy="812" rx="46" ry="8"/></g>
 ${fir(64,792,.5)}${fir(978,764,.56)}
</svg>`;
export const snowflakes=Array.from({length:30},(_,i)=>({left:Math.round(rnd(i,1)*100)+'%',size:(2+rnd(i,2)*4).toFixed(1)+'px',duration:(9+rnd(i,3)*9).toFixed(1)+'s',delay:'-'+(rnd(i,4)*14).toFixed(1)+'s',drift:Math.round((rnd(i,5)-.5)*90)+'px',opacity:(.35+rnd(i,6)*.5).toFixed(2)}));
