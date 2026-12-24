import { setBrandTitle } from "../../dung-chung/js/thuong-hieu.js?v=29";
import { api, byId, user, orderCode, escapeText, showIcons, openDialog, formatMoney } from "../../dung-chung/js/core.js?v=29";
import { storefront } from "./danh-muc.js?v=29";
import { createCart } from "./gio-hang.js?v=29";
import { customerOrders } from "../giao-dien/don-hang.js?v=29";
import { mountModule } from "../../dung-chung/js/module.js?v=29";

export async function setupStore(mode) {
  const list = byId("list");
  const status = byId("store-status");
  const dialog = byId("store-dialog");
  const cartPage = mode === "cart";
  const productPage = mode === "product";
  const params = new URLSearchParams(location.search);
  const moduleId = mode === "store" ? params.get("trang") : null;
  let products = [];
  let home = null;
  let refreshing = false;
  const basket = createCart({ dialog, status, loadProducts, getProducts: () => products });
  const { renderCart, changeCart, showCheckout } = basket;
  const { openCustomerOrder, openEditAddress } = customerOrders(dialog);

  async function loadProducts(deferRender=false) {
    if (productPage) {
      const id = new URLSearchParams(location.search).get("id") || "";
      if (!/^[1-9]\d{0,9}$/.test(id) || Number(id) > 2147483647) throw new Error("Không tìm thấy sản phẩm.");
      products = [(await api("product&id=" + id)).product];
      return;
    }
    if(!cartPage && !moduleId){
      const [catalog,content]=await Promise.all([api("products"),api("home-content").catch(()=>null)]);
      products=catalog.products;home=content||home;
    } else products=(await api("products")).products;
    if (cartPage) {if(!deferRender)basket.onProductsReady();}
    else if(!deferRender)render();
  }

  async function renderDetail() {
    const { renderProduct } = await import("../giao-dien/san-pham.js?v=29");
    renderProduct(products[0], ["admin","staff"].includes(user?.role), (id, amount) => changeCart(id, amount), { escapeText, formatMoney, showIcons, storefront });
  }

  function render() {
    if (moduleId) return;
    storefront.render(products, ["admin","staff"].includes(user?.role), home);
  }

  if (!cartPage && !productPage) {
    document.addEventListener("store:refresh", async () => {
      if(refreshing)return;
      refreshing=true;
      try {
        await loadProducts();
      } catch {
        storefront.toast("Chưa cập nhật được giá. Hãy tải lại trang.");
      } finally {refreshing=false;}
    });
    if(!moduleId){
      setInterval(()=>{if(!document.hidden)document.dispatchEvent(new Event("store:refresh"));},30000);
      document.addEventListener("visibilitychange",()=>{if(!document.hidden)document.dispatchEvent(new Event("store:refresh"));});
    }
    byId("home").parentElement.addEventListener("click", event => {
      const add = event.target.closest("[data-add]");
      if (add) changeCart(Number(add.dataset.add), 1);
    });
  }

  dialog.addEventListener("cancel", event => { if (basket.busy) event.preventDefault(); });
  dialog.onclick = async event => {
    const button = event.target.closest("button");
    if (!button || basket.busy) return;
    try {
      if (button.dataset.action === "cart") dialog.close();
      if (button.dataset.action === "orders") location.assign("trang-ca-nhan.html#don-hang");
      if (button.dataset.order) {
        await openCustomerOrder(Number(button.dataset.order));
      }
      if (button.dataset.editAddress) {
        await openEditAddress(Number(button.dataset.editAddress));
      }
      if (button.dataset.cancelOrder) {
        const id = Number(button.dataset.cancelOrder);
        if (!confirm("Bạn có chắc muốn hủy đơn hàng #" + orderCode(id) + "? Số lượng sản phẩm sẽ được hoàn lại kho.")) return;
        await api("cancel-order", { id });
        await openCustomerOrder(id);
        loadProducts().then(() => productPage && renderDetail()).catch(() => {});
      }
    } catch (error) {
      openDialog(dialog, "Không thực hiện được", `<p class="form-message" role="alert">${escapeText(error.message)}</p>`);
    }
  };
  try {
    const [session] = await Promise.all([api("session"),moduleId?Promise.resolve():loadProducts(true)]);
    if (moduleId) {
      const target = byId("shop-module");
      const item = session.shopMenu.find(item => item.id === moduleId);
      byId("home").hidden = byId("catalog").hidden = true;
      target.hidden = false;
      if (!item) {
        target.querySelector("h1").textContent = "Không tìm thấy trang";
        return;
      }
      setBrandTitle(item.title);
      target.querySelector("h1").textContent = item.title;
      await mountModule(byId("shop-content"), "shop", item);
      return;
    }
    if(cartPage)basket.onProductsReady();
    if(!cartPage&&!productPage)render();
    if (productPage) await renderDetail();
    if (params.get("don-hang") === "1") {
      if (!user) { location.replace("dang-nhap.html?tiep-tuc=don-hang"); return; }
      if (["admin","staff"].includes(user.role)) { location.replace("quan-ly.html#don-hang"); return; }
      location.replace("trang-ca-nhan.html#don-hang");
      return;
    }
    if (cartPage && params.get("thanh-toan") === "1" && user && user.role === "customer") {
      history.replaceState(null, "", "gio-hang.html");
      showCheckout();
    }
  } catch (error) {
    if (cartPage) byId("cart-error").textContent = error.message;
    else if (productPage) byId("product-state").textContent = error.message;
    else {
      console.error("Không tải được danh mục:",error);
      if(!list.querySelector(".product"))list.innerHTML = '<p class="empty" role="alert">Chưa tải được sản phẩm. Vui lòng tải lại trang.</p>';
    }
  }
}
