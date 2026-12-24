const cartStorageKey = "nova-xampp-cart";
const selectionKey = "code-lo:selection:" + new URL(".", location.href).pathname;
const lastAddedKey = "nova-xampp-last-added";
const freeShippingAt = 1000000;
const standardShipping = 30000;

function readCart() {
  const cart = new Map();
  try {
    const saved = JSON.parse(localStorage.getItem(cartStorageKey) || "{}");
    for (const [id, amount] of Object.entries(saved || {})) {
      if (/^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id)) &&
          Number.isInteger(amount) && amount > 0 && amount <= 999) cart.set(Number(id), amount);
    }
  } catch {
    // A malformed or inaccessible saved cart starts empty.
  }
  return cart;
}

function updateCartBadge(cart) {
  const total = [...cart.values()].reduce((sum, quantity) => sum + quantity, 0);
  const badge = document.getElementById("cart-count");
  if (badge) {
    badge.hidden = false;
    badge.textContent = total;
  }
  return total;
}


export { cartStorageKey, selectionKey, lastAddedKey, freeShippingAt, standardShipping, readCart, updateCartBadge };
