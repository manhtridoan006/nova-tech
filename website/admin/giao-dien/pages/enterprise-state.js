export function validLines(items){
 if(!Array.isArray(items)||!items.length||items.length>20)return false;
 const seen=new Set();
 for(const x of items){
   if(!Number.isInteger(x.id)||x.id<1||x.id>2147483647||seen.has(x.id)||!Number.isInteger(x.quantity)||x.quantity<1||x.quantity>100000||!Number.isInteger(x.unit_cost)||x.unit_cost<0||x.unit_cost>2000000000)return false;
   seen.add(x.id);
 }
 return true;
}
export function purchaseTotal(items){
 return items.reduce((sum,x)=>sum+(Number.isFinite(x.quantity)&&Number.isFinite(x.unit_cost)&&x.quantity>=0&&x.unit_cost>=0?x.quantity*x.unit_cost:0),0);
}
export function purchaseKey(){
 return Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,"0")).join("");
}
