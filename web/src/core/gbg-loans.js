// The Otbasy Bank programmes GBG sells with, worked out the way the bank does it. Read on 30–31.12.2026:
// terms: https://gbg.kz/en/stocks (nauryz, nauryz-askeri, svoi-dom-3070, svoi-dom-5050);
// payments: tables at https://hcsbk.kz/ru/to-get-a-loan/nauryz/ and .../nauryz-askeri/, https://hcsbk.kz/ru/most-important/promzaim/,
// and Krisha.kz's worked examples from the bank (2022 "Свой дом", 2025 "Наурыз").
//
// All of them have two stages, so the usual mortgage formula gives a wrong, too low figure. The loan covers the whole agreed sum;
// the buyer's share of it lies on a deposit as security. First the buyer pays interest on the whole sum (and, in Nauryz, saves up
// to half of it), then the deposit repays half and the rest is paid off at a low rate.
// A dearer flat is allowed: whatever the loan does not cover, the buyer pays with their own money.

const annuity=(sum,rate,months)=>sum*rate/1200/(1-(1+rate/1200)**-months);
const between=(points,x)=>{
 const next=points.findIndex(([limit])=>x<=limit),at=next<0?points.length-1:Math.max(1,next),[[x1,y1],[x2,y2]]=[points[at-1],points[at]];
 return y1+(x-x1)*(y2-y1)/(x2-x1);
};
/** Nauryz: loan sum and the payment of its last 11 years, from the bank's tables. */
const LATER=[[0,0],[15e6,58500],[20e6,81700],[30e6,128010],[36e6,155827],[40e6,171878],[50e6,217767],[60e6,263656],[70e6,309545]];
/** Above 36 million the bank prints a larger total than its own monthly figures add up to; the larger one is shown. */
const EXTRA=[[36e6,0],[40e6,3496448],[50e6,4055986],[60e6,4615524],[70e6,5175063]];
const FIRST=8,LAST=11,REST_RATE=3.8;
function nauryz(rate,limit){
 return {rate,share:.2,limit,years:[12,19],usual:19,plan(sum,years){
  // What is left after the first stage is read back from the table, so 19 years repeat it exactly and fewer years stay consistent.
  const last=between(LATER,sum),rest=last*(1-(1+REST_RATE/1200)**(-LAST*12))/(REST_RATE/1200);
  return {first:sum*(rate/1200+.0026),firstYears:FIRST,second:annuity(rest,REST_RATE,(years-FIRST)*12),laterYears:years-FIRST,extra:sum>36e6?between(EXTRA,sum):0};
 }};
}
/** Otbasy's scale: deposit score, rate of the second stage, its longest term. A deposit of half the price earns about 9 points a year
 *  (20 points in 26 months in the worked example), so a longer loan means waiting longer at the starting rate. */
const SCALE=[[25,4.5,8],[35,4,10],[45,3.7,12],[53,3.5,16],[61,3.5,21]];
const svoi=share=>({rate:8.5,share,limit:{astana:200e6,shymkent:200e6},years:[8,25],usual:11,plan(sum,years){
 for(let wait=3;;wait++){
  const [,rate,longest]=SCALE.findLast(([score])=>wait*9>=score);
  if(years-wait<=longest)return {first:sum*8.5/1200,firstYears:wait,second:annuity(sum/2,rate,(years-wait)*12),laterYears:years-wait,extra:0};
 }
}});
export const LOANS={
 social:nauryz(7,{astana:36e6,shymkent:30e6}),
 standard:nauryz(9,{astana:36e6,shymkent:30e6}),
 askeri:nauryz(9,{astana:80e6,shymkent:80e6}),
 // The bank and GBG add 10% each to a second deposit. GBG does not say who repays them, so no total is given.
 svoi30:{...svoi(.3),open:true},
 svoi50:svoi(.5)
};

/** The least own money a flat of this price takes: the share of the loan, and all that is above the limit. */
export const ownNeeded=(price,kind,city)=>Math.max(price*LOANS[kind].share,price-LOANS[kind].limit[city]*(1-LOANS[kind].share));
/** An ordinary mortgage calculation: price, own money and term in; payments, debt and overpayment out. */
export function calculate({price,own,years,kind,city}){
 const loan=LOANS[kind],needed=ownNeeded(price,kind,city),used=Math.min(price,Math.max(own,needed));
 const term=Math.min(loan.years[1],Math.max(loan.years[0],Math.round(years))),credit=price-used;
 const {extra,...plan}=loan.plan(credit/(1-loan.share),term);
 const paid=used+plan.first*plan.firstYears*12+plan.second*plan.laterYears*12+extra;
 return {...plan,own:used,needed,credit,years:term,overpaid:loan.open?null:paid-price,total:loan.open?null:paid};
}
/** Of the programmes open to anyone, the one that asks for the least own money. */
export function easiest(price,kinds,city){
 return kinds.filter(kind=>!['social','askeri'].includes(kind)).sort((a,b)=>ownNeeded(price,a,city)-ownNeeded(price,b,city))[0]??kinds[0];
}
