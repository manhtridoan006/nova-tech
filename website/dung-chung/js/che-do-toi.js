const key="store:display-mode:"+new URL(".",location.href).pathname;
function read(){try{return localStorage.getItem(key)==="dark";}catch{return false;}}
export function initDisplayMode(){
 const root=document.documentElement,button=document.createElement("button");button.type="button";button.className="v26-mode";button.setAttribute("aria-label","Đổi giao diện sáng/tối");
 const apply=dark=>{root.dataset.displayMode=dark?"dark":"light";button.textContent=dark?"☀":"☾";button.title=dark?"Giao diện sáng":"Giao diện tối";button.setAttribute("aria-pressed",String(dark));};
 apply(read());
 button.onclick=()=>{const dark=root.dataset.displayMode!=="dark";apply(dark);try{localStorage.setItem(key,dark?"dark":"light");}catch{}};
 window.addEventListener("storage",e=>{if(e.key===key)apply(read());});
 const anchor=document.querySelector(".admin-actions,.tools");
 if(anchor)anchor.prepend(button);else{button.classList.add("v26-mode-floating");document.body.append(button);}
}
