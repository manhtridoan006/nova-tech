import { createCheckout } from "./thanh-toan.js?v=29";
import { byId, user, escapeText, showIcons, formatMoney } from "../../dung-chung/js/core.js?v=29";
import { readCart, updateCartBadge, cartStorageKey, selectionKey, lastAddedKey, freeShippingAt, standardShipping } from "./luu-gio-hang.js?v=29";
import { storefront } from "./danh-muc.js?v=29";

export function createCart({ dialog, status, loadProducts, getProducts }) {
  const cart = readCart();
  const selectedIds = new Set(cart.keys());
  const cartPage = document.body.dataset.page === "cart";
  const params = new URLSearchParams(location.search);
  let productsLoaded = false;

  // Khôi phục đúng các dòng đã chọn khi khách phải đăng nhập trước khi đặt hàng.
  if (cartPage && params.get("thanh-toan") === "1") {
    try {
      const selection = JSON.parse(sessionStorage.getItem(selectionKey) || "null");
      sessionStorage.removeItem(selectionKey);
      if (Array.isArray(selection)) {
        selectedIds.clear();
        for (const id of selection) if (cart.has(id)) selectedIds.add(id);
      }
    } catch {}
  }

  if(cartPage&&params.has("mua-ngay")){
    const id=Number(params.get("mua-ngay"));if(cart.has(id)){selectedIds.clear();selectedIds.add(id);}
  }
  updateCartBadge(cart);
  // Quay lại bằng nút Back của trình duyệt có thể khôi phục cả giỏ hàng cũ.
  window.addEventListener("pageshow", event => {
    if (!event.persisted) return;
    const current = readCart();
    cart.clear();
    selectedIds.clear();
    for (const [id, qty] of current) {
      cart.set(id, qty);
      selectedIds.add(id);
    }
    updateCartBadge(cart);
    if (cartPage && productsLoaded) renderCart();
  });

  function updateCart() {
    updateCartBadge(cart);
    for (const id of [...selectedIds]) {
      if (!cart.has(id)) selectedIds.delete(id);
    }
    try {
      localStorage.setItem(cartStorageKey, JSON.stringify(Object.fromEntries(cart)));
    } catch {
      // The current cart still works when browser storage is disabled.
    }
  }

  function changeCart(id, delta) {
    if (["admin","staff"].includes(user?.role)) return false;
    const amount = (cart.get(id) ?? 0) + delta;
    const product = getProducts().find(item => Number(item.id) === id);
    if (delta > 0 && (!product || amount > Math.min(999, Number(product.stock)))) {
      status.textContent = "Số lượng yêu cầu vượt số lượng còn trong kho.";
      if (!cartPage) storefront.toast(status.textContent);
      return false;
    }
    if (amount > 0) {
      const existed=cart.has(id);cart.set(id, amount);
      if(!cartPage||!existed)selectedIds.add(id);
    } else {
      cart.delete(id);
      selectedIds.delete(id);
    }
    checkout.resetKey();
    updateCart();
    if (!cartPage && delta > 0) {
      try {
        sessionStorage.setItem(lastAddedKey, String(id));
      } catch {
        // The notice is optional when browser storage is unavailable.
      }
    }
    status.textContent = !cartPage && delta > 0 ? product.name + " đã được thêm vào giỏ hàng." : "Đã cập nhật giỏ hàng.";
    if (!cartPage) storefront.toast(status.textContent);
    return true;
  }

  function selectedEntries() {
    return [...cart].filter(([id]) => selectedIds.has(id));
  }

  function renderCart() {
    const isAdmin = ["admin","staff"].includes(user?.role);
    const adminNotice = byId("cart-admin-notice");
    const cartContent = byId("cart-page-content");
    if (adminNotice) adminNotice.hidden = !isAdmin;
    if (cartContent) cartContent.hidden = isAdmin;
    if (isAdmin) {
      byId("cart-notice").hidden = true;
      byId("cart-shipping-banner").hidden = true;
      return;
    }

    const listEl = byId("cart-lines");
    let subtotal = 0;
    let selectedQty = 0;
    let selectedUnavailable = false;
    let lastAdded = 0;
    try {
      lastAdded = Number(sessionStorage.getItem(lastAddedKey));
    } catch {
      // The cart can be displayed without a notification.
    }
    const entries = [...cart].reverse();
    listEl.innerHTML = entries.map(([id, quantity]) => {
      const product = getProducts().find(item => Number(item.id) === id);
      const canBuy = product && quantity <= Number(product.stock);
      const name = escapeText(product?.name || "Sản phẩm đã ngừng bán");
      const checked = selectedIds.has(id);
      if (checked) {
        if (product) subtotal += Number(product.price) * quantity;
        selectedQty += quantity;
        selectedUnavailable ||= !canBuy;
      }

      return `<li class="cart-line">
        <label class="cart-check-wrap" aria-label="Chọn ${name}">
          <input type="checkbox" class="cart-check" data-select="${id}" ${checked ? "checked" : ""}>
        </label>
        <div class="cart-product">
          ${product ? '<a href="san-pham.html?id=' + Number(id) + '" class="cart-product-link">' : ""}
          ${product?.image ? `<img src="${escapeText(product.image)}" alt="" width="188" height="110" loading="lazy" decoding="async">` : '<span class="cart-image-placeholder"><i data-icon="box"></i></span>'}
          <div><h3 data-no-i18n>${name}</h3><p>${canBuy ? escapeText(product.category + " · " + product.brand) : "Đã ngừng bán hoặc không đủ hàng."}</p></div>
          ${product ? "</a>" : ""}
        </div>
        <div class="quantity"><button type="button" data-quantity="${id}" data-delta="-1" aria-label="Giảm số lượng ${name}">−</button>
          <span>${quantity}</span><button type="button" data-quantity="${id}" data-delta="1" ${product && quantity < Math.min(999, Number(product.stock)) ? "" : "disabled"} aria-label="Tăng số lượng ${name}">+</button></div>
        <strong class="price">${product ? formatMoney(Number(product.price) * quantity) : "—"}</strong>
        <button type="button" class="icon-button cart-remove" data-remove="${id}" aria-label="Xóa ${name}"><i data-icon="trash"></i></button>
      </li>`;
    }).join("");
    showIcons(listEl);

    const count = updateCartBadge(cart);
    const shipping = subtotal >= freeShippingAt || !selectedQty ? 0 : standardShipping;
    byId("cart-items-count").textContent = count + " sản phẩm";
    const selectAllWrap = byId("cart-select-all-wrap");
    const selectAllBox = byId("cart-select-all");
    if (selectAllWrap && selectAllBox) {
      selectAllWrap.hidden = count === 0;
      selectAllBox.checked = cart.size > 0 && selectedIds.size === cart.size;
      selectAllBox.indeterminate = selectedIds.size > 0 && selectedIds.size < cart.size;
    }
    byId("cart-empty").hidden = count > 0;
    const selCountEl = byId("cart-selected-count");
    if (selCountEl) selCountEl.textContent = selectedQty + " sản phẩm";
    byId("cart-subtotal").textContent = formatMoney(subtotal);
    byId("cart-total").textContent = formatMoney(subtotal + shipping);
    byId("cart-shipping").textContent = selectedQty && !shipping ? "Miễn phí" : formatMoney(shipping);
    byId("cart-shipping").classList.toggle("free-shipping", Boolean(selectedQty && !shipping));
    byId("cart-shipping-banner").hidden = selectedUnavailable || !selectedQty;
    byId("cart-shipping-text").textContent = shipping
      ? "Mua thêm " + formatMoney(freeShippingAt - subtotal) + " để được miễn phí giao hàng."
      : "Đơn hàng đã chọn đủ điều kiện miễn phí giao hàng.";
    document.querySelector(".cart-checkout").disabled = !selectedQty || selectedUnavailable;
    const progress=byId("shopping-shipping-progress");if(progress){progress.hidden=!selectedQty||selectedUnavailable;progress.value=Math.min(freeShippingAt,subtotal);}
    const remove=byId("shopping-remove-selected");if(remove){remove.hidden=!cart.size;remove.disabled=!selectedIds.size;}
    const added = getProducts().find(item => Number(item.id) === lastAdded);
    byId("cart-notice").hidden = !added || !cart.has(lastAdded);
    if (added) byId("cart-notice-text").textContent = added.name + " đã được thêm vào giỏ hàng của bạn.";
  }

  const checkout = createCheckout({
    dialog, status, cart, selectedIds, updateCart, renderCart, loadProducts, getProducts,
    selectedEntries, productsLoaded: () => productsLoaded
  });
  const showCheckout = checkout.showCheckout;

  if (cartPage) {
    document.querySelector(".cart-checkout").onclick = showCheckout;
    const remove=byId("shopping-remove-selected");if(remove)remove.onclick=()=>{if(checkout.busy||!selectedIds.size||!confirm("Xóa các sản phẩm đã chọn khỏi giỏ?"))return;for(const id of selectedIds)cart.delete(id);selectedIds.clear();checkout.resetKey();updateCart();renderCart();};
    const selectAllBox = byId("cart-select-all");
    if (selectAllBox) {
      selectAllBox.onchange = () => {
        selectedIds.clear();
        if (selectAllBox.checked) {
          for (const id of cart.keys()) selectedIds.add(id);
        }
        checkout.resetKey();
        renderCart();
      };
    }
    byId("cart-lines").onchange = event => {
      const box = event.target.closest("[data-select]");
      if (!box) return;
      const id = Number(box.dataset.select);
      if (box.checked) selectedIds.add(id);
      else selectedIds.delete(id);
      checkout.resetKey();
      renderCart();
    };
    byId("cart-lines").onclick = event => {
      const button = event.target.closest("button");
      if (!button || checkout.busy) return;
      const id = Number(button.dataset.quantity || button.dataset.remove);
      const product = getProducts().find(item => Number(item.id) === id);
      const name = product?.name || "sản phẩm này";
      const delta = button.dataset.remove ? -cart.get(id) : Number(button.dataset.delta);
      const willRemove = Boolean(button.dataset.remove) || ((cart.get(id) ?? 0) + delta <= 0);
      if (willRemove && !confirm('Bạn có chắc muốn xóa "' + name + '" khỏi giỏ hàng?')) return;
      changeCart(id, delta);
      renderCart();
      const next = byId("cart-lines").querySelector(`[data-quantity="${id}"][data-delta="${button.dataset.delta}"]:not(:disabled)`) ||
        byId("cart-lines").querySelector("button:not(:disabled)") || document.querySelector(".cart-continue");
      if (next) next.focus();
    };
  }

  return {
    renderCart, changeCart, showCheckout,
    onProductsReady() { productsLoaded = true; renderCart(); },
    get busy() { return checkout.busy; }
  };
}
