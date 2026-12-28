// Which developments the visitor picked to compare, as "company:name" keys in the order picked.
export const COMPARE_LIMIT=4;
export function toggleChoice(list,key){
 if(list.includes(key))return list.filter(item=>item!==key);
 return list.length<COMPARE_LIMIT?[...list,key]:list;
}
