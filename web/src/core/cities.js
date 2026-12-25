// How much floor area a sum buys in every city at the average price, largest first.
export function cityAreas(sum,prices,market){
  return (prices??[]).map(r=>({city:r.city,price:market==='new'?r.new_price:r.resale_price})).filter(r=>r.price>0&&sum>0).map(r=>({...r,area:sum/r.price})).sort((a,b)=>b.area-a.area);
}
