import {api,escapeText,formatMoney,openDialog} from "../../dung-chung/js/core.js?v=29";
export async function startPayment(dialog,id){
  try{
    const r=await api("payment-start",{id});
    if(r.url){location.assign(r.url);return;}
    const b=r.bank;
    const qr=/^assets\/[a-zA-Z0-9_./-]+\.(png|jpg|jpeg|webp)$/i.test(b.qr||"")&&!b.qr.includes("..")?'<img style="max-width:220px;width:100%" alt="QR ngân hàng" src="'+escapeText(b.qr)+'">':"";
    openDialog(dialog,"Chuyển khoản ngân hàng",qr+'<p>Ngân hàng: '+escapeText(b.bank)+'<br>Chủ tài khoản: '+escapeText(b.name)+'<br>Số tài khoản: '+escapeText(b.account)+'<br>Số tiền: <strong>'+formatMoney(r.amount)+'</strong><br>Nội dung: <strong>'+escapeText(r.reference)+'</strong></p><p>Đơn chỉ được xác nhận sau khi cửa hàng đối soát. Đây là tài khoản do Admin cấu hình.</p>');
  }catch(e){openDialog(dialog,"Chưa mở được thanh toán",'<p>'+escapeText(e.message)+'</p><p>Vào chi tiết đơn hàng để thử lại.</p>');}
}
