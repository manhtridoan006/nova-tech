const scope=new URL(".",location.href).pathname;
const key=name=>"store:shopping-v27:"+scope+":"+name;
export const productId=v=>Number.isSafeInteger(Number(v))&&Number(v)>0&&Number(v)<=2147483647&&/^\d+$/.test(String(v));
function read(name,limit){try{const v=JSON.parse(localStorage.getItem(key(name))||"[]");return cleanIds(v,limit);}catch{return [];}}
function write(name,ids){try{localStorage.setItem(key(name),JSON.stringify(ids));}catch{}return ids;}
export function cleanIds(v,limit){return Array.isArray(v)?[...new Set(v.filter(productId).map(Number))].slice(0,limit):[];}
let compare=read("compare",3),recent=read("recent",12);
export function compared(){return [...compare];}
export function recentlyViewed(){return [...recent];}
export function toggleCompare(id){if(!productId(id))return {ok:false,ids:compared()};id=Number(id);if(compare.includes(id))compare=compare.filter(v=>v!==id);else{if(compare.length>=3)return {ok:false,ids:compared()};compare=[...compare,id];}write("compare",compare);return {ok:true,ids:compared()};}
export function clearCompare(){compare=write("compare",[]);}
export function rememberProduct(id){if(productId(id))recent=write("recent",[Number(id),...recent.filter(v=>v!==Number(id))].slice(0,12));}
export function clearRecent(){recent=write("recent",[]);}
export function syncShoppingStorage(){compare=read("compare",3);recent=read("recent",12);}
export function isShoppingStorage(k){return k===key("compare")||k===key("recent");}
export function shopFilter(p,{brand="",inStock=false,min=0,max=Infinity}={}){
 return (!brand||String(p.brand)===brand)&&(!inStock||Number(p.stock)>0)&&Number(p.price)>=min&&Number(p.price)<max;
}
