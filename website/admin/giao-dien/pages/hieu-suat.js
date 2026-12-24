export default async function renderPerformance({detail,signal}){
  detail.innerHTML='<section class="panel module-panel"><header class="module-head"><h2>Trung tâm hiệu suất V26</h2><p>Thông số tải trang hiện tại do trình duyệt đo trực tiếp.</p></header><div class="module-body"><div class="module-grid" data-metrics></div><button class="button button-outline" type="button" data-update>Đo lại</button></div></section><section class="panel module-panel"><header class="module-head"><h2>Tối ưu đang tích hợp</h2></header><div class="module-body"><ul><li>API bootstrap gộp dữ liệu công khai; gộp yêu cầu trùng đang chạy và giải phóng khóa phiên cho API chỉ đọc. Dữ liệu riêng không cache.</li><li>Tải giao diện, kiểm tra bảo trì và lấy màu song song.</li><li>WebP, lazy loading và nhạc chỉ tải khi phát.</li><li>Cache tài nguyên, nén HTTP và OPcache tùy cấu hình máy chủ.</li></ul><p class="module-hint">Kết quả phụ thuộc mạng, hosting và trình duyệt. Cấu hình cache/nén trên máy chủ, không tắt bảo mật từ giao diện.</p></div></section>';
  const measure=()=>{
    if(signal.aborted)return;
    const nav=performance.getEntriesByType("navigation")[0],r=performance.getEntriesByType("resource");
    const metrics=[["TTFB",nav?Math.round(nav.responseStart)+" ms":"—"],["DOMContentLoaded",nav?.domContentLoadedEventEnd?Math.round(nav.domContentLoadedEventEnd)+" ms":"—"],["Load",nav?.loadEventEnd?Math.round(nav.loadEventEnd)+" ms":"—"],["Tài nguyên",r.length+" request"],["Dung lượng đã truyền",Math.round(r.reduce((sum,e)=>sum+e.transferSize,0)/1024)+" KB"],["Thời gian đến hiện tại",Math.round(performance.now())+" ms"]];
    detail.querySelector("[data-metrics]").innerHTML=metrics.map(([label,value])=>'<article class="panel" style="padding:16px;margin-bottom:12px"><small>'+label+'</small><h2>'+value+'</h2></article>').join("");
  };
  detail.querySelector("[data-update]").onclick=measure;measure();
}
