// Thousands separators for money fields: any <input data-money> shows 1,000,000 while typing.
// Such inputs are type="text" (number inputs cannot show commas); read them with raw().
export function formatMoney(text){
  const clean=String(text??'').replace(/[^\d.]/g,'');
  if(!clean)return '';
  const [whole,...rest]=clean.split('.');
  return (whole.replace(/^0+(?=\d)/,'')||'0').replace(/\B(?=(\d{3})+$)/g,',')+(rest.length?'.'+rest.join('').slice(0,2):'');
}
export const plain=text=>String(text??'').replace(/,/g,'');
export const raw=el=>el.dataset.money===undefined?el.value:plain(el.value);
function apply(input){
  const next=formatMoney(input.value);
  if(next===input.value)return;
  // Keep the cursor after the same number of digits it followed before.
  const before=plain(input.value.slice(0,input.selectionStart??input.value.length)).length;
  input.value=next;
  if(document.activeElement!==input)return;
  let pos=0;for(let seen=0;pos<next.length&&seen<before;pos++)if(next[pos]!==',')seen++;
  input.setSelectionRange(pos,pos);
}
export function initMoney(){
  // Capture phase: the value is already formatted when page handlers read it.
  document.addEventListener('input',e=>{if(e.target.dataset?.money!==undefined)apply(e.target)},true);
  const all=node=>{if(node.matches?.('input[data-money]'))apply(node);node.querySelectorAll?.('input[data-money]').forEach(apply)};
  new MutationObserver(list=>{for(const m of list)m.addedNodes.forEach(all)}).observe(document.body,{childList:true,subtree:true});
  all(document.body);
}
