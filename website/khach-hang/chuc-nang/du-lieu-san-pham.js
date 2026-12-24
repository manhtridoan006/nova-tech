// Danh sách sản phẩm dùng chung giữa tìm kiếm, banner và bộ lọc.
export const state = { catalog: [], ready: false, admin: false, category: "", productPage: 1, home: null };
export const $ = id => document.getElementById(id);
const page = document.body.dataset.page === "store" && new URLSearchParams(location.search).get("trang")
  ? "module" : document.body.dataset.page;
const params = new URLSearchParams(location.search);
const isFavoritePage = params.get("yeu-thich") === "1";
const salePage = params.get("khuyen-mai") === "1";
const flashPage = params.get("flash-sale") === "1";
export { page, params, isFavoritePage, salePage, flashPage };
