import { api, user, escapeText, openDialog, orderCode, formatMoney, connectForm } from "../../dung-chung/js/core.js?v=29";
import { startPayment } from "./thanh-toan-dich-vu.js?v=29";
import { selectionKey, freeShippingAt, standardShipping } from "./luu-gio-hang.js?v=29";

// Checkout sở hữu khóa chống tạo đơn lặp và trạng thái gửi đơn.
export function createCheckout({ dialog, status, cart, selectedIds, updateCart, renderCart, loadProducts, getProducts, selectedEntries, productsLoaded }) {
  let checkoutKey = "";
  let submittingOrder = false;

  function showCheckout() {
    const chosen = selectedEntries();
    if (!productsLoaded() || !chosen.length || submittingOrder || document.querySelector(".cart-checkout").disabled) return;
    if (!user) {
      try { sessionStorage.setItem(selectionKey, JSON.stringify([...selectedIds])); } catch {}
      location.assign("dang-nhap.html?tiep-tuc=gio-hang");
      return;
    }
    if (user.role !== "customer") {
      openDialog(dialog, "Không khả dụng", '<p class="form-message" role="alert">Tài khoản quản trị không thể đặt mua sản phẩm.</p>');
      return;
    }
    const subtotal = chosen.reduce((sum, [id, quantity]) =>
      sum + Number(getProducts().find(item => Number(item.id) === id)?.price || 0) * quantity, 0);
    const shipping = subtotal >= freeShippingAt ? 0 : standardShipping;
    const totalQty = chosen.reduce((amount, [, quantity]) => amount + quantity, 0);
    const body = openDialog(dialog, "Đặt hàng (" + totalQty + " sản phẩm)", `<form class="shop-form">
      <label>Người nhận<input name="recipient" value="${escapeText(user.name)}" autocomplete="name" maxlength="100" required></label>
      <label>Số điện thoại<input name="phone" type="tel" autocomplete="tel" maxlength="24" required></label>
      <label>Địa chỉ giao hàng<textarea name="address" autocomplete="street-address" maxlength="255" required></textarea></label>
      <p class="checkout-unboxing">Hãy quay video khi khui hàng để làm bằng chứng nếu cần đổi trả.</p>
      <p>Phí giao hàng <strong>${formatMoney(shipping)}</strong></p>
      <label>Voucher<input name="voucher" maxlength="32" placeholder="Nhập mã giảm giá"></label><label>Phương thức thanh toán<select name="payment_method"><option value="cod">COD – khi nhận hàng</option></select></label><button class="button" type="button" data-quote>Kiểm tra giá / voucher</button><p data-total>Tổng tạm tính <strong>${formatMoney(subtotal + shipping)}</strong></p>
      <p class="form-message" role="alert"></p>
      <button class="button button-purple" type="submit">Xác nhận đặt hàng</button>
      <button class="text-button" type="button" data-action="cart">Về giỏ hàng</button>
    </form>`);
    const form = body.querySelector("form");
    const items=chosen.map(([id,quantity])=>({id,quantity}));
    const labels={momo:"MoMo (sandbox)",vnpay:"VNPay (sandbox)",bank:"QR / chuyển khoản ngân hàng"};
    api("payment-options").then(({methods})=>{for(const m of methods)if(m!=="cod")form.elements.payment_method.add(new Option(labels[m],m));}).catch(()=>{});
    let quoted=null,quotedCode="";
    async function quote(){
      const code=form.elements.voucher.value.trim();
      const q=await api("checkout-quote",{items,voucher:code});
      quoted=q.total;quotedCode=code;
      form.querySelector("[data-total]").textContent="Giảm: "+formatMoney(q.discount)+" · Tổng: "+formatMoney(q.total);
      return q;
    }
    form.querySelector("[data-quote]").onclick=()=>quote().catch(e=>form.querySelector(".form-message").textContent=e.message);
    api("delivery").then(({ delivery }) => {
      if (!delivery || !form.isConnected || !dialog.open) return;
      if (!form.elements.phone.value) form.elements.phone.value = delivery.phone;
      if (!form.elements.address.value) form.elements.address.value = delivery.address;
    }).catch(() => {});
    let placed;
    connectForm(form, async fields => {
      if (submittingOrder) throw new Error("Đơn hàng đang được gửi.");
      if(quoted===null || quotedCode!==fields.voucher.trim()){
        await quote();throw new Error("Đã cập nhật tổng tiền. Vui lòng kiểm tra và bấm xác nhận lần nữa.");
      }
      submittingOrder = true;
      checkoutKey ||= crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, "0")).join("").replace(/^(........)(....)(....)(....)(............)$/, "$1-$2-$3-$4-$5");
      try {
        placed = (await api("checkout", {
          ...fields, request_key: checkoutKey, items, expected_total:quoted
        })).order;
      } catch(error){quoted=null;throw error;} finally {
        submittingOrder = false;
      }
    }, () => {
      for (const [id] of chosen) {
        cart.delete(id);
        selectedIds.delete(id);
      }
      checkoutKey = "";
      updateCart();
      renderCart();
      openDialog(dialog, "Đặt hàng thành công", `<p>Đơn <strong>#${orderCode(placed.id)}</strong> · ${formatMoney(placed.total)}</p><div class="dialog-actions"><button class="button button-purple" type="button" data-action="orders">Xem đơn hàng</button></div>`);
      if(placed.payment)startPayment(dialog,Number(placed.id));
      loadProducts().catch(error => { status.textContent = error.message; });
    });
  }


  return { showCheckout, resetKey() { checkoutKey = ""; }, get busy() { return submittingOrder; } };
}
