import {initLanguage} from "./ngon-ngu.js?v=29";
import {api} from "./api.js?v=29";
const checkButton=document.getElementById("maintenance-refresh");
const checkText=document.getElementById("maintenance-check");
const form=document.getElementById("maintenance-login");
const feedback=document.getElementById("maintenance-login-feedback");
let checking=false;
initLanguage();
async function check(manual=false){
  if(checking)return;
  checking=true;
  if(manual){checkButton.disabled=true;checkText.textContent="Đang kiểm tra…";}
  try{
    const state=await api("maintenance-status");
    if(!state.enabled||state.allowed){location.reload();return;}
    if(manual)checkText.textContent="Website vẫn đang bảo trì. Vui lòng quay lại sau.";
  }catch{if(manual)checkText.textContent="Chưa kết nối được máy chủ. Vui lòng thử lại.";}
  finally{checking=false;checkButton.disabled=false;}
}
checkButton.addEventListener("click",()=>check(true));
form.addEventListener("submit",async event=>{
  event.preventDefault();
  const button=form.querySelector("button");
  button.disabled=true;feedback.textContent="Đang đăng nhập…";
  try{
    await api("session");
    const result=await api("login",{email:form.email.value.trim(),password:form.password.value});
    if(result.user?.role!=="admin"){feedback.textContent="Chỉ Admin được phép truy cập trong thời gian bảo trì.";return;}
    location.replace("quan-ly.html#bao-tri");
  }catch(error){feedback.textContent=error.message;}
  finally{button.disabled=false;}
});
setInterval(()=>check(),20000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)check();});
