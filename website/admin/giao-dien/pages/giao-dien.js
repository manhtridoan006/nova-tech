import {showIcons} from "../../../dung-chung/js/core.js?v=29";
const sections={
  "mau-shop":{title:"Màu sắc cửa hàng",desc:"Màu chủ đạo, nút bấm và nền trên các trang khách hàng.",icon:"settings",kind:"shop",file:()=>import("./bang-mau.js?v=29")},
  "mau-admin":{title:"Màu sắc Admin",desc:"Tùy chỉnh thanh menu, nút bấm và nền trang quản trị.",icon:"grid",kind:"admin",file:()=>import("./bang-mau.js?v=29")},
  "thong-bao":{title:"Thông báo trang chủ",desc:"Tùy chỉnh màu sắc, kích thước, biểu tượng và bố cục cửa sổ thông báo.",icon:"bell",kind:"notice",file:()=>import("./giao-dien-thong-bao.js?v=29")},
  "banner":{title:"Banner trang chủ",desc:"Quản lý banner chính và hai banner phụ, hình ảnh, GIF, video và thời gian chuyển.",icon:"image",kind:"banner",file:()=>import("./banner.js?v=29")},
  "login":{title:"Đăng nhập / đăng ký",desc:"Chỉnh nội dung giới thiệu, ảnh, màu sắc và bố cục form.",icon:"lock",kind:"login",file:()=>import("./giao-dien-trang.js?v=29")},
  "support":{title:"Trang hỗ trợ",desc:"Tùy chỉnh ảnh, bố cục, FAQ và nội dung gửi yêu cầu.",icon:"headphones",kind:"support",file:()=>import("./giao-dien-trang.js?v=29")},
  "brand":{title:"Thương hiệu & logo",desc:"Đổi tên shop, logo, tagline và màu chữ thương hiệu.",icon:"image",kind:"brand",file:()=>import("./cai-dat.js?v=29")},
};
export default async function hub(ctx){
 const {detail,signal,subview}=ctx;
 if(!Object.prototype.hasOwnProperty.call(sections,subview)){
   detail.innerHTML='<div class="theme-hub"><div class="theme-hub-grid">'+Object.entries(sections).map(([id,s])=>`<a href="#giao-dien/${id}" class="theme-tool"><div class="theme-tile-visual" data-kind="${s.kind}"><span class="theme-demo-window"><i></i><i></i><i></i></span><div class="theme-tile-art"><span></span><span></span><span></span><span></span></div></div><div class="theme-tool-content"><span class="theme-tool-icon"><i data-icon="${s.icon}"></i></span><h2>${s.title}</h2><p>${s.desc}</p><span class="theme-link">Mở quản lý <span aria-hidden="true">→</span></span></div></a>`).join("")+'</div></div>';
   showIcons(detail);return;
 }
 const section=sections[subview];
 detail.innerHTML='<div class="theme-subhead"><a class="theme-back" href="#giao-dien">← Tất cả giao diện</a><div><h2>'+section.title+'</h2><p>'+section.desc+'</p></div></div><div data-theme-editor></div>';
 const editor=detail.querySelector("[data-theme-editor]");
 const {default:render}=await section.file();
 if(signal.aborted)return;
 await render({...ctx,detail:editor,area:section.kind,initialPage:section.kind});
}
