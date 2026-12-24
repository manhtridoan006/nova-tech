import {setLanguage} from "./ngon-ngu.js?v=29";
let csrf = "";
let user = null;

function syncAdminHeader() {
  const isAdmin = ["admin","staff"].includes(user?.role);
  for (const el of document.querySelectorAll(".cart-button")) {
    el.hidden = isAdmin;
  }
}

let initial=null;
const pendingKeys=new Set();
const inFlight=new Map();
const coalesce=new Set(["bootstrap","products","product","theme","branding","season","music","contact-channels"]);
export function primePublic(){
  if(initial)return;
  for(const key of ["theme","branding","season","contact-channels","music"])pendingKeys.add(key);
  initial=request("bootstrap").then(r=>r.initial||{}).catch(()=>({}));
}
async function api(action,body){
  if(body===undefined&&pendingKeys.delete(action)){
    const items=await initial;
    if(Object.prototype.hasOwnProperty.call(items,action))return items[action];
  }
  if(body===undefined&&coalesce.has(action.split("&")[0])){
    if(inFlight.has(action))return inFlight.get(action);
    const p=request(action,body).finally(()=>inFlight.delete(action));inFlight.set(action,p);return p;
  }
  return request(action,body);
}
async function request(action, body) {
  const response = await fetch("api.php?action=" + action, body === undefined ? {} : {
    method: "POST",
    headers: body instanceof FormData ? { "X-CSRF-Token": csrf } :
      { "Content-Type": "application/json", "X-CSRF-Token": csrf },
    body: body instanceof FormData ? body : JSON.stringify(body)
  });
  const data = await response.json().catch(() => {
    const label=action.split("&")[0];
    throw new Error("API "+label+" trả phản hồi không hợp lệ (HTTP "+response.status+"). Kiểm tra Apache/PHP error.log; nếu vừa sao lưu, làm mới lịch sử trước khi thử lại.");
  });
  if (!response.ok) {
    if(response.status===503 && data.maintenance===true && action!=="login") {
      document.dispatchEvent(new Event("store:maintenance"));
    }
    const error=new Error(data.error || "Không thực hiện được yêu cầu.");
    if ((response.status===429||response.status===503)&&data.guard_limited===true) {
      error.guardLimited=true;
      error.retryAfter=Math.max(1,Math.min(60,Number(data.retry_after)||1));
    }
    throw error;
  }
  if ("csrf" in data) {
    csrf = data.csrf;
    user = data.user;
    syncAdminHeader();
    if(user && (data.language==="vi"||data.language==="en"))setLanguage(data.language);
  }
  if (action === "session") document.dispatchEvent(new CustomEvent("store:session", { detail: data }));
  if (Array.isArray(data.shopMenu)) {
    document.dispatchEvent(new CustomEvent("shop:menu", { detail: data.shopMenu }));
  }
  return data;
}
export { api, user };
