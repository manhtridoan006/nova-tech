import { api, byId, connectForm, escapeText, categories, formatMoney } from "../../dung-chung/js/core.js?v=29";
import { formatSpecifications, parseSpecifications } from "../../dung-chung/js/product-specs.js?v=29";

const suggestions = {
  "Điện thoại": ["Dòng máy", "Chip xử lý", "RAM", "Bộ nhớ", "Màn hình", "Camera", "Pin", "Hệ điều hành"],
  "Laptop": ["Model", "CPU", "RAM", "Ổ cứng", "GPU", "Màn hình", "Pin", "Hệ điều hành"],
  "Âm thanh": ["Kết nối", "Công suất", "Thời lượng pin", "Chống ồn"],
  "Đồng hồ": ["Kích thước", "Màn hình", "Thời lượng pin", "Chống nước"],
  "Phụ kiện": ["Công suất", "Cổng kết nối", "Thiết bị tương thích"]
};

export async function setupProductEditor() {
  const params = new URLSearchParams(location.search);
  const rawId = params.get("id");
  const id = Number(rawId);
  const state = byId("editor-state");
  const { user } = await api("session");
  if (!["admin","staff"].includes(user?.role)) {
    state.replaceChildren("Cần tài khoản quản trị. ");
    const link = document.createElement("a");
    link.className = "text-button";
    link.href = "quan-ly.html#san-pham";
    link.textContent = "Vào trang quản lý";
    state.append(link);
    return;
  }
  if (rawId !== null && (!/^[1-9]\d{0,9}$/.test(rawId) || id > 2147483647)) {
    throw new Error("Mã sản phẩm không hợp lệ.");
  }

  const item = id ? (await api("admin-product&id=" + id)).product : { stock: 0, active: 1, category: categories[0] };
  const form = byId("product-form");
  form.elements.category.replaceChildren(...categories.map(category => new Option(category, category)));
  for (const field of ["sku", "name", "brand", "category", "price", "old_price", "stock", "badge", "image", "description"]) {
    form.elements.namedItem(field).value = item[field] ?? "";
  }
  form.elements.namedItem("image").value=String(item.image||"").replace(/^assets\//,"");
  form.elements.active.checked = Boolean(Number(item.active));
  byId("editor-title").textContent = id ? "Sửa sản phẩm" : "Thêm sản phẩm";
  byId("editor-saved").hidden = !(id && params.get("saved") === "1");
  const preview = byId("preview-product");
  if (id && Number(item.active)) {
    preview.href = "san-pham.html?id=" + id;
    preview.hidden = false;
  }

  const specRows = byId("specification-rows");
  function addRow({ label = "", value = "" } = {}) {
    const row = document.createElement("div");
    row.className = "specification-row";
    row.innerHTML = `
      <label>Tên thông số<input data-spec-label list="spec-labels" placeholder="Ví dụ RAM" value="${escapeText(label)}"></label>
      <label>Giá trị<input data-spec-value placeholder="Ví dụ 16 GB" value="${escapeText(value)}"></label>
      <button type="button" class="text-button" data-remove-specification>Xóa dòng</button>`;
    specRows.append(row);
    return row.querySelector("[data-spec-label]");
  }
  for (const spec of parseSpecifications(item.specifications)) addRow(spec);
  if (!specRows.children.length) addRow();
  byId("add-specification").onclick = () => addRow().focus();
  specRows.addEventListener("click", event => {
    const button = event.target.closest("[data-remove-specification]");
    if (!button) return;
    button.closest(".specification-row").remove();
    byId("add-specification").focus();
  });
  function showSuggestions() {
    const names = suggestions[form.elements.category.value] || [];
    byId("spec-labels").replaceChildren(...names.map(name => new Option(name, name)));
  }
  form.elements.category.addEventListener("change", showSuggestions);
  showSuggestions();

  const image=byId("editor-image"),miniImage=byId("mini-image");
  const imageField=form.elements.namedItem("image"),file=byId("product-image-file");
  const imageStatus=byId("editor-image-status"),saveButton=form.querySelector('[type="submit"]');
  let imageRequest=0,uploading=false,previewTimer;
  function showImage(path){
    image.hidden=miniImage.hidden=!path;
    byId("editor-image-empty").hidden=byId("mini-image-placeholder").hidden=Boolean(path);
    if(path){image.src=miniImage.src=path;}
    else{image.removeAttribute("src");miniImage.removeAttribute("src");}
  }
  function imageFeedback(message,error=false){imageStatus.textContent=message;imageStatus.classList.toggle("is-error",error);}
  async function updateImage(){
    const request=++imageRequest,name=imageField.value.trim();
    if(!name){showImage("");imageFeedback("");return;}
    try{
      const result=await api("product-image&name="+encodeURIComponent(name));
      if(request!==imageRequest)return;
      showImage(result.image);imageFeedback("Đã tìm thấy "+result.name);
    }catch(error){if(request===imageRequest){showImage("");imageFeedback(error.message,true);}}
  }
  imageField.oninput=()=>{imageRequest++;clearTimeout(previewTimer);previewTimer=setTimeout(updateImage,300);};
  imageField.onchange=()=>{clearTimeout(previewTimer);updateImage();};
  image.onerror=()=>{showImage("");imageFeedback("Không tải được ảnh. Kiểm tra tên tệp.",true);};
  file.onchange=async ()=>{
    const chosen=file.files[0];file.value="";
    if(!chosen||uploading)return;
    if(chosen.size>8*1024*1024){imageFeedback("Ảnh tải lên tối đa 8 MB.",true);return;}
    uploading=true;saveButton.disabled=true;imageRequest++;clearTimeout(previewTimer);imageFeedback("Đang tải ảnh…");
    try{
      const fields=new FormData();fields.set("image",chosen);
      const result=await api("product-image",fields);
      imageField.value=result.name;showImage(result.image);imageFeedback("Đã tải ảnh: "+result.name);
    }catch(error){imageFeedback(error.message,true);}
    finally{uploading=false;saveButton.disabled=false;}
  };
  updateImage();
  const display=()=>{
    const fields=form.elements;
    const price=Number(fields.price.value),old=Number(fields.old_price.value);
    const discount=price>0&&old>price?Math.round((1-price/old)*100):0;
    byId("mini-name").textContent=fields.name.value.trim()||"Tên sản phẩm";
    byId("mini-category").textContent=fields.category.value;
    byId("mini-price").textContent=price>0?formatMoney(price):"—";
    byId("mini-old-price").hidden=!(old>price&&price>0);
    byId("mini-old-price").textContent=old?formatMoney(old):"";
    byId("discount-preview").textContent=discount?discount+"%":"—";
    byId("mini-stock").textContent="Tồn kho: "+(fields.stock.value||"0");
    byId("preview-badge").textContent=discount?"−"+discount+"%":fields.badge.value;
    byId("preview-badge").hidden=!byId("preview-badge").textContent;
    byId("description-count").textContent=Array.from(fields.description.value).length+" / 3000";
  };
  form.addEventListener("input",display);form.addEventListener("change",display);display();
  let savedId;
  connectForm(form, async fields => {
    if(uploading)throw new Error("Chờ ảnh tải lên hoàn tất.");
    const specifications = formatSpecifications([...specRows.children].map(row => ({
      label: row.querySelector("[data-spec-label]").value,
      value: row.querySelector("[data-spec-value]").value
    })));
    if (Array.from(specifications).length > 2000) throw new Error("Thông số kỹ thuật tối đa 2.000 ký tự.");
    const saved = await api("save-product", { ...fields, id, specifications, original_stock: Number(item.stock) });
    savedId = saved.id;
  }, () => location.replace("quan-ly-san-pham.html?id=" + savedId + "&saved=1"));
  state.hidden = true;
  form.hidden = false;
}
