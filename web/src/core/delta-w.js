// Net-capital comparison "buy with a mortgage" vs "rent and invest the difference" (ΔW model).
// Conventions are fixed and documented: month-end contributions, monthly rent indexation
// R_t=R0(1+gR)^((t-1)/12), price P_t=P0(1+g)^(t/12), upkeep 1%/yr of current value, effective deposit rate.
export const DELTA_DEFAULTS={price:36000000,downPct:20,buyCostPct:1,rate:14,years:20,rent:200000,rentGrowth:6,priceGrowth:5,deposit:10,budget:550000,horizon:10,upkeepPct:1,salePct:2};
export const LIMITS={price:[1e6,1e10],downPct:[0,90],buyCostPct:[0,10],rate:[0,60],years:[1,40],rent:[1,1e8],rentGrowth:[0,40],priceGrowth:[-10,40],deposit:[0,60],budget:[1,1e9],horizon:[1,40],upkeepPct:[0,10],salePct:[0,20]};
export function deltaWValid(p){
  const errors=[];
  for(const [k,[lo,hi]] of Object.entries(LIMITS))if(!Number.isFinite(p[k])||p[k]<lo||p[k]>hi)errors.push(k);
  if(!errors.length&&(!Number.isInteger(p.years)||!Number.isInteger(p.horizon)))errors.push('horizon');
  return errors;
}
export function deltaW(p){
  const P0=p.price,down=P0*p.downPct/100,cost=P0*p.buyCostPct/100,loan=P0-down;
  const n=p.years*12,r=p.rate/1200;
  const pay=loan===0?0:r===0?loan/n:loan*r/(1-(1+r)**-n);
  const dm=(1+p.deposit/100)**(1/12)-1,T=p.horizon*12;
  let fundB=0,fundR=down+cost,debt=loan,shortfall=null;
  const rows=[{year:0,buy:down+cost>0?P0*(1-p.salePct/100)-loan:0,rent:fundR}];
  rows[0].buy=P0*(1-p.salePct/100)-loan;
  for(let m=1;m<=T;m++){
    const value=P0*(1+p.priceGrowth/100)**(m/12);
    const rent=p.rent*(1+p.rentGrowth/100)**((m-1)/12);
    const costB=pay+value*p.upkeepPct/1200;
    if(shortfall===null&&(p.budget<costB||p.budget<rent))shortfall=m;
    fundB=fundB*(1+dm)+Math.max(0,p.budget-costB);
    fundR=fundR*(1+dm)+Math.max(0,p.budget-rent);
    debt=r===0?debt-pay:debt*(1+r)-pay;
    if(m%12===0)rows.push({year:m/12,buy:fundB+value*(1-p.salePct/100)-Math.max(debt,0),rent:fundR});
  }
  const value=P0*(1+p.priceGrowth/100)**p.horizon;
  const equity=value*(1-p.salePct/100)-Math.max(debt,0);
  const buy=fundB+equity,rent=fundR;
  return {payment:pay,value,debt:Math.max(debt,0),fundB,equity,buy,rent,delta:buy-rent,shortfall,rows};
}
function root(f,lo,hi){
  const a=f(lo),b=f(hi);
  if(!Number.isFinite(a)||!Number.isFinite(b)||a*b>0)return null;
  for(let i=0;i<80;i++){const mid=(lo+hi)/2,v=f(mid);if(a*v<=0)hi=mid;else lo=mid;}
  return (lo+hi)/2;
}
export const breakEvenGrowth=p=>root(x=>deltaW({...p,priceGrowth:x}).delta,-10,40);
export const breakEvenRate=p=>root(x=>deltaW({...p,rate:x}).delta,0,60);
