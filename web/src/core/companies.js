// Official marks of banks and developers, stored locally so no visitor data goes to their sites.
// A company without a file gets a neutral tile with its initials, never an imitation of its logo.
const FILES={
 'Halyk':'halyk.png','Банк ЦентрКредит':'bcc.svg','Отбасы банк':'otbasy.svg','Freedom Bank':'freedom.svg','ForteBank':'forte.svg','Kaspi Bank':'kaspi.svg','ҚФУ / КФУ':'kfu.jpg',
 'Svoy Dom':'svoydom.png','Sensata Group':'sensata.png','Ulytau Group':'ulytau.png','Beles':'beles.png','NAK':'nak.png','SAT-NS':'satns.png','Tumar Group':'tumar.png',
 'Galamat Group':'galamat.png','Orda Invest':'orda.png','Aiva Group':'aiva.svg','Sardar Group':'sardar.png','The Akan Building':'akan.png','GBG · Grand Building Group':'gbg.png','GBG':'gbg.png',
 'BI Group':'bigroup.webp','BAZIS-A':'bazis.webp','Pangaea Construction':'pangaea.webp','Aizia Invest':'aizia.webp','Qazaq Stroy':'qazaqstroy.webp','Ken Qurylys':'kenqurylys.webp',
 'VIP жилье':'vipzhile.webp','BR Building':'brbuilding.webp','Tevis Group':'tevis.webp','Шар-Құрылыс':'sharqurylys.webp','Favorite Group':'favorite.webp','Ferrum':'ferrum.webp',
 'Асем Кала':'asemkala.webp','Uidomhome Development':'uidomhome.webp','A-Group Development':'agroup.webp','JM Capital':'jmcapital.webp','Алуа-Строй':'aluastroy.webp','VAO Group':'vao.webp',
 'Mabex Trade LTD':'mabex.webp','Isma Invest':'isma.webp','Safi-K Group':'safik.webp','Meridian Stroy LTD':'meridian.webp','DDDgroup':'dddgroup.webp'
};
const WIDE=new Set(['bcc.svg','otbasy.svg','freedom.svg','forte.svg','sensata.png','orda.png','gbg.png','bigroup.webp','pangaea.webp','qazaqstroy.webp','tevis.webp','sharqurylys.webp','favorite.webp','jmcapital.webp','vao.webp','isma.webp','ferrum.webp','aluastroy.webp']);
// The Otbasy file is white artwork made for a dark background.
const DARK=new Set(['otbasy.svg']);
const BANK_IDS={'halyk-fee':'Halyk','halyk-no-fee':'Halyk',bcc:'Банк ЦентрКредит',freedom:'Freedom Bank',otbasy:'Отбасы банк'};
export const logoFiles=()=>[...new Set(Object.values(FILES))];
export function initials(name){
  const words=String(name||'').replace(/[«»"]/g,'').split(/[\s·,/-]+/).filter(w=>w&&!/^(ТОО|ЖСК|ЖШС|LLP|LTD)$/i.test(w));
  return ((words[0]||'?').length<=3&&words[0]?words[0]:words.slice(0,2).map(w=>w[0]).join('')).toUpperCase().slice(0,3)||'?';
}
export const companyMark=name=>{const file=FILES[name];return file?{file:'/logos/'+file,wide:WIDE.has(file),dark:DARK.has(file)}:null};
export const bankNameById=id=>BANK_IDS[id]??null;
