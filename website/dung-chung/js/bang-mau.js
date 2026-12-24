import {api} from "./api.js?v=29";
const KEY="store:theme:v12:"+new URL(".",location.href).pathname;
const hex=/^#[0-9a-f]{6}$/i;
const root=document.documentElement;
const mix=(a,b,p)=>"#"+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-p)+parseInt(b.slice(i,i+2),16)*p).toString(16).padStart(2,"0")).join("");
export function applyTheme(theme,area){
  const colors=theme?.[area];
  if(!colors||![colors.accent,colors.background,...(area==="admin"?[colors.sidebar]:[])].every(v=>hex.test(v||"")))return;
  root.style.setProperty("--purple",colors.accent);
  root.style.setProperty("--violet",mix(colors.accent,"#000000",.18));
  root.style.setProperty("--soft",mix(colors.accent,"#ffffff",.91));
  root.style.setProperty("--bg",colors.background);
  root.style.setProperty("--wash",colors.background);
  if(area==="admin")root.style.setProperty("--navy",colors.sidebar);
  root.dataset.storeTheme=area;
}
export function publishTheme(theme,area){
  applyTheme(theme,area);
  try{localStorage.setItem(KEY,JSON.stringify(theme));}catch{}
}
export async function initTheme(area){
  try{const saved=JSON.parse(localStorage.getItem(KEY)||"null");if(saved)applyTheme(saved,area);}catch{}
  const refresh=async()=>{try{const {theme}=await api("theme");publishTheme(theme,area);}catch{}};
  window.addEventListener("storage",e=>{if(e.key===KEY){try{applyTheme(JSON.parse(e.newValue),area);}catch{}}});
  await refresh();
}
