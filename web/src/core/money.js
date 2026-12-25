// Thousands separators for money fields: 1,000,000 while typing.
export function formatMoney(text){
  const clean=String(text??'').replace(/[^\d.]/g,'');
  if(!clean)return '';
  const [whole,...rest]=clean.split('.');
  return (whole.replace(/^0+(?=\d)/,'')||'0').replace(/\B(?=(\d{3})+$)/g,',')+(rest.length?'.'+rest.join('').slice(0,2):'');
}
export const plain=text=>String(text??'').replace(/,/g,'');
