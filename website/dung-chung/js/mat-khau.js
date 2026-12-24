// Giới hạn theo Unicode code point thay vì số byte hoặc UTF-16 (emoji).
export function limitPasswords(form) {
  for(const field of form.querySelectorAll("[data-password-limit]")){
    const update=()=>{
      const chars=Array.from(field.value);
      if(chars.length>35)field.value=chars.slice(0,35).join("");
      const counter=form.querySelector("[data-password-count='"+field.name+"']");
      if(counter)counter.textContent=Array.from(field.value).length+" / 35";
    };
    field.addEventListener("input",event=>{if(!event.isComposing)update();});
    field.addEventListener("compositionend",update);
    form.addEventListener("reset",()=>setTimeout(update,0));
    update();
  }
}
export const passwordLengthOk=value=>Array.from(value).length>=8&&Array.from(value).length<=35;
