// Official marks of banks and developers, stored locally so no visitor data goes to their sites.
// A company without a file gets a neutral tile with its initials, never an imitation of its logo.
const FILES={
 'Halyk':'halyk.png','Банк ЦентрКредит':'bcc.svg','Отбасы банк':'otbasy.svg','Freedom Bank':'freedom.svg','ForteBank':'forte.svg','Kaspi Bank':'kaspi.svg','ҚФУ / КФУ':'kfu.jpg',
 'Svoy Dom':'svoydom.png','Sensata Group':'sensata.png','Ulytau Group':'ulytau.png','Beles':'beles.png','NAK':'nak.png','SAT-NS':'satns.png','Tumar Group':'tumar.png',
 'Galamat Group':'galamat.png','Orda Invest':'orda.png','Aiva Group':'aiva.svg','Sardar Group':'sardar.png','The Akan Building':'akan.png','GBG · Grand Building Group':'gbg.png','GBG':'gbg.png'
};
const WIDE=new Set(['bcc.svg','otbasy.svg','freedom.svg','forte.svg','sensata.png','orda.png','gbg.png']);
// The Otbasy file is white artwork made for a dark background.
const DARK=new Set(['otbasy.svg']);
const BANK_IDS={'halyk-fee':'Halyk','halyk-no-fee':'Halyk',bcc:'Банк ЦентрКредит',freedom:'Freedom Bank',otbasy:'Отбасы банк'};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const logoFiles=()=>[...new Set(Object.values(FILES))];
export function initials(name){
  const words=String(name||'').replace(/[«»"]/g,'').split(/[\s·,/-]+/).filter(w=>w&&!/^(ТОО|ЖСК|ЖШС|LLP|LTD)$/i.test(w));
  return ((words[0]||'?').length<=3&&words[0]?words[0]:words.slice(0,2).map(w=>w[0]).join('')).toUpperCase().slice(0,3)||'?';
}
// The name always stands next to the mark, so the picture itself is decorative for screen readers.
export function logo(name){
  const file=FILES[name];
  return file?`<span class="co-logo${WIDE.has(file)?' is-wide':''}${DARK.has(file)?' is-dark':''}"><img src="/logos/${file}" alt="" loading="lazy" decoding="async"></span>`:`<span class="co-logo is-text" aria-hidden="true">${esc(initials(name))}</span>`;
}
export const named=(name,label=esc(name))=>`<span class="co">${name?logo(name):''}<span>${label}</span></span>`;
export const bankLogo=id=>BANK_IDS[id]?logo(BANK_IDS[id]):'';
