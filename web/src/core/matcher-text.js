// Words for the matcher: field labels and the reason behind every check.
import {matcherText,conditionText,reasonText} from './matcher-i18n.js';
const languageIndex=lang=>Math.max(0,['kk','ru','en'].indexOf(lang));
export const mt=(key,lang)=>matcherText[key]?.[languageIndex(lang)]??key;
const context=lang=>{
 const n=languageIndex(lang);
 const number=v=>new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(v);
 return {n,number,money:v=>new Intl.NumberFormat('en-US',{maximumFractionDigits:0}).format(Math.ceil(v))+' ₸'};
};
export function matcherReason(check,lang){
 const {n,number,money}=context(lang),moneyKeys=['amount','required','limit','income','extraDown'];
 let value=reasonText[check.code]?.[n];
 if(!value&&check.code.endsWith('Unknown')){
  const label=conditionText[check.code.slice(0,-7)]?.[n]??mt('more',lang);
  value=['Нақтылау керек: ','Нужно уточнить: ','Confirm: '][n]+label+'.';
 }
 if(check.kind==='pass'){
  const base=check.code.slice(0,-4),label=conditionText[base]?.[n]??conditionText[base==='ageStart'?'ageStart':'market']?.[n];
  return ['Орындалды: ','Выполнено: ','Satisfied: '][n]+label;
 }
 return (value??mt('bankCalculation',lang)).replace(/\{(\w+)\}/g,(_,key)=>moneyKeys.includes(key)?money(check.params[key]):number(check.params[key]));
}
// Allowed range [min, max, step] of every numeric answer.
export const limits={income:[1,1e9],debtPayments:[0,1e9],age:[18,100,1],children:[0,30,1],downPayment:[0,1e11],price:[1,1e11],years:[1,50,1],builtYear:[1800,new Date().getFullYear(),1],area:[1,10000],depositMonths:[0,1200,1],depositBalance:[0,1e11],assessment:[0,10000],householdIncome:[1,1e9]};
