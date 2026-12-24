export const noticeIcons={sparkle:"✦",bell:"🔔",gift:"🎁",info:"ℹ",tag:"🏷",heart:"♥",none:""};
export const noticeIconLabels={sparkle:"Ngôi sao",bell:"Chuông",gift:"Quà tặng",info:"Thông tin",tag:"Khuyến mãi",heart:"Trái tim",none:"Không biểu tượng"};
const hex=/^#[0-9a-f]{6}$/i;
export function applyNoticeAppearance(target,appearance={}){
  const colors={head_start:"head-start",head_end:"head-end",accent:"accent",background:"bg",card:"card"};
  for(const [key,name] of Object.entries(colors)){
    const value=appearance[key];const css="--notice-"+name;
    if(hex.test(value||""))target.style.setProperty(css,value);else target.style.removeProperty(css);
  }
  const numeric={radius:["radius",0,32,"px"],width:["width",480,1100,"px"],columns:["columns",1,3,""],blur:["blur",0,8,"px"],dim:["dim",30,85,"%"]};
  for(const [key,[name,min,max,unit]] of Object.entries(numeric)){
    const val=Number(appearance[key]);const css="--notice-"+name;
    if(appearance[key]!=null&&Number.isInteger(val)&&val>=min&&val<=max)target.style.setProperty(css,String(val)+unit);else target.style.removeProperty(css);
  }
  target.dataset.noticeColumns=String([1,2,3].includes(Number(appearance.columns))?Number(appearance.columns):3);
  const icon=Object.prototype.hasOwnProperty.call(noticeIcons,appearance.icon)?noticeIcons[appearance.icon]:noticeIcons.sparkle;
  const el=target.querySelector(".home-notice-symbol");
  if(el){el.textContent=icon;el.hidden=!icon;}
}
