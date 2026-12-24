import fs from "node:fs/promises";
import fsSync from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {createInterface} from "node:readline/promises";
import {stdin, stdout} from "node:process";
import {randomUUID,randomBytes} from "node:crypto";
import {spawn} from "node:child_process";
import {chromium,request} from "playwright";

const root=path.dirname(fileURLToPath(import.meta.url));
const catalog=JSON.parse(await fs.readFile(path.join(root,"catalog.json"),"utf8"));
const runId=new Date().toISOString().replace(/[:.]/g,"-")+"-"+randomBytes(2).toString("hex");
const tag="QA"+Date.now().toString(36).toUpperCase()+randomBytes(2).toString("hex").toUpperCase();
const output=path.join(root,"ket-qua",runId);
await fs.mkdir(output,{recursive:true});
const results=new Map(catalog.map(c=>[c.id,{...c,status:"Not Run",observed:"Not Run",coverage:"None",evidence:"Chưa nằm trong phạm vi tự động hoặc chưa thực thi.",durationMs:0,executedAt:null}]));
const meta={runId,startedAt:new Date().toISOString(),node:process.version,mode:"read-only",website:null,sourceTests:false,browser:null,limitations:[],fixtureTag:null};
const clients=[];
let browser=null,base=null,guest,page=null,writeMode=false,admin=null;
let rl=process.env.QA_URL?null:createInterface({input:stdin,output:stdout});
const ask=async (question,def="")=>rl?((await rl.question(question)).trim()||def):def;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
class Blocked extends Error{}
class Assertion extends Error{}
function check(value,message){if(!value)throw new Assertion(message);}
function need(value,message){if(!value)throw new Blocked(message);}
const id=n=>"TC-"+String(n).padStart(3,"0");
function clean(s){return String(s??"").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g," ").slice(0,800);}
function safeError(e){
 if(e instanceof Blocked||e instanceof Assertion)return clean(e.message);
 if(e?.name==="TimeoutError")return "Hết thời gian chờ UI/API. Kiểm tra máy chủ và thử lại.";
 return "Không hoàn tất thao tác ("+clean(e?.name||"Error")+"). Xem console/nhật ký PHP trên máy nếu cần.";
}
async function tc(n,mode,fn,partial=false){
 const row=results.get(id(n));if(!row)throw new Error("Unknown test case");
 const start=Date.now();row.executedAt=new Date().toISOString();row.coverage=partial?"Partial":"Full";row.method=mode;
 try{
  const evidence=await fn();
  row.observed="Pass";row.status=partial?"Not Run":"Pass";
  row.evidence=(partial?"Đạt phần đã kiểm; chưa đủ toàn bộ tiêu chí Excel. ":"")+clean(evidence||"Các kiểm tra tự động đạt.");
 }catch(e){
  row.observed=e instanceof Blocked?"Blocked":"Fail";
  row.status=e instanceof Blocked?"Blocked":"Fail";
  row.evidence=safeError(e);
  if(e instanceof Blocked)row.coverage="None";
 }
 row.durationMs=Date.now()-start;
 console.log(row.id+" "+row.status+(partial&&row.observed==="Pass"?" (partial pass)":"")+" - "+row.name+" - "+row.evidence.slice(0,145));
}
function validateBase(raw){
 const u=new URL(raw);
 if(!["http:","https:"].includes(u.protocol)||!["localhost","127.0.0.1","[::1]"].includes(u.hostname)||u.username||u.password)throw new Blocked("Chỉ cho phép URL localhost/127.0.0.1/[::1] trên máy này.");
 u.hash="";u.search="";
 if(/\.(html?|php)$/i.test(u.pathname))u.pathname=u.pathname.replace(/[^/]+$/,"");
 if(!u.pathname.endsWith("/"))u.pathname+="/";
 return u;
}
function url(file,params={}){const u=new URL(file,base);for(const [k,v] of Object.entries(params))u.searchParams.set(k,String(v));return u.href;}
async function newClient(context=null){
 const req=context?context.request:await request.newContext({timeout:15000,ignoreHTTPSErrors:false});
 const c={req,csrf:"",user:null,owned:!context};clients.push(c);return c;
}
async function call(c,action,params={},data=undefined,csrf=true){
 need(c,"Không có phiên API.");
 const headers={Accept:"application/json"};
 if(data!==undefined&&csrf){need(c.csrf,"Không có token phiên; cần tải session.");headers["X-CSRF-Token"]=c.csrf;}
 const href=url("api.php",{action,...params});
 let res,body;
 for(let tries=0;tries<2;tries++){
  res=await c.req.fetch(href,{method:data===undefined?"GET":"POST",headers,...(data===undefined?{}:{data}),maxRedirects:0,timeout:15000});
  try{body=await res.json();}catch{body=null;}
  if(body?.guard_limited===true&&tries===0){
    const sec=Math.min(65,Math.max(1,Number(body.retry_after)||5));console.log("Máy chủ giới hạn thử nghiệm; đợi "+sec+" giây.");await sleep(sec*1000+300);continue;
  }break;
 }
 if(body?.guard_limited===true||res.status()===429)throw new Blocked("Bị giới hạn yêu cầu; đợi và chạy lại sau.");
 if(res.status()===503&&body?.maintenance===true)throw new Blocked("Website đang bật chế độ bảo trì.");
 if(body&&typeof body.csrf==="string")c.csrf=body.csrf;
 if(body&&Object.hasOwn(body,"user"))c.user=body.user;
 return {code:res.status(),body};
}
function ok(r,action,code=200){check(r.code===code&&r.body&&typeof r.body==="object",action+": mong HTTP "+code+", nhận "+r.code+(r.body?"":" (không phải JSON)"));return r.body;}
function deny(r,expected,label){check(expected.includes(r.code)&&typeof r.body?.error==="string",label+": mong HTTP "+expected.join("/")+", nhận "+r.code);return r.code;}
async function session(c){return ok(await call(c,"session"),"session");}
async function register(c,name,username,password){
 await session(c);
 return ok(await call(c,"register",{},{name,email:username,password,password_confirm:password}),"register");
}
async function login(c,email,password){
 await session(c);
 return ok(await call(c,"login",{},{email,password}),"login");
}
async function logout(c){return ok(await call(c,"logout",{},{}),"logout");}
const makeAccount=(suffix)=>({name:tag+" "+suffix,email:tag.toLowerCase()+"-"+suffix.toLowerCase()+"@example.test",password:"Qa!"+randomBytes(11).toString("hex")});
async function product(c,pid){return ok(await call(c,"product",{id:pid}),"product").product;}
async function order(c,oid){return ok(await call(c,"order",{id:oid}),"order").order;}
async function post(c,action,data,code=200){return ok(await call(c,action,{},data),action,code);}
async function goto(p,file,params={}){
 const r=await p.goto(url(file,params),{waitUntil:"domcontentloaded",timeout:20000});
 check(r&&r.status()<400,"Trang "+file+" trả HTTP "+(r?.status()??"không có phản hồi"));
 check(new URL(p.url()).origin===base.origin,"Trang chuyển hướng ngoài localhost đã cấu hình.");
}
async function visible(p,selector){await p.locator(selector).first().waitFor({state:"visible",timeout:12000});}
async function poll(fn,msg,timeout=7000){const until=Date.now()+timeout;while(Date.now()<until){if(await fn())return;await sleep(125);}throw new Assertion(msg);}
async function ids(p){return p.locator("#list .product [data-compare-id]").evaluateAll(els=>els.map(x=>Number(x.getAttribute("data-compare-id"))));}
async function catalogue(p){await goto(p,"index.html",{"danh-muc":"all"});await poll(async()=>await p.locator("#filter-list button").count()>0,"Danh mục không render.");}
async function closeNotice(p){const x=p.locator("#home-notice[open] [data-notice-close]").first();if(await x.isVisible().catch(()=>false))await x.click();}
async function screenshot(p,n){try{await p.screenshot({path:path.join(output,id(n)+"-guest.png"),fullPage:false,timeout:6000});}catch{}}
function spawnCapture(bin,args,cwd){return new Promise(resolve=>{
 let text="",error="",settled=false;const finish=(r)=>{if(settled)return;settled=true;clearTimeout(timer);resolve(r);};
 const child=spawn(bin,args,{cwd,windowsHide:true,stdio:["ignore","pipe","pipe"]});
 child.stdout.on("data",b=>{if(text.length<16000)text+=b.toString();});child.stderr.on("data",b=>{if(error.length<16000)error+=b.toString();});
 const timer=setTimeout(()=>{child.kill();finish({timeout:true});},60000);
 child.on("error",e=>finish({missing:e.code==="ENOENT",code:null}));
 child.on("close",code=>finish({code,passLines:text.split(/\r?\n/).filter(x=>/^PASS[: ]/.test(x)).map(clean)}));
});}
const scripts=[
 [6,"test-warehouse-fulfillment.mjs"],[7,"test-enterprise.mjs"],[8,"test-shopping-pro.mjs"],[9,"test-return-upload.mjs"],[10,"test-thong-bao-mobile.mjs"],[11,"test-nhac-lien-tuc.mjs"],[12,"test-ngon-ngu.mjs"],
 [13,"test-enterprise.php"],[14,"test-warehouse-fulfillment.php"],[15,"test-security-v26.php"],[16,"test-backup-policy.php"],[17,"test-lich-su-kien.php"],[18,"test-nhac.php"]
];
async function nativeTests(source,php){
 if(!source)return;
 meta.sourceTests=true;
 for(const [n,f] of scripts){
  await tc(n,f.endsWith(".php")?"PHP CLI":"Node CLI",async()=>{
   const p=path.join(source,"deploy",f);need(fsSync.existsSync(p),"Không thấy deploy/"+f+" trong source đã chọn.");
   const bin=f.endsWith(".php")?php:process.execPath;
   need(bin,"Không có PHP CLI.");
   const r=await spawnCapture(bin,[p],source);
   need(!r.missing,"Không tìm được chương trình "+(f.endsWith(".php")?"PHP":"Node"));
   need(!r.timeout,"Script chạy quá 60 giây.");
   check(r.code===0&&r.passLines?.length,"Script exit "+String(r.code)+", thiếu dòng PASS; chạy thủ công để xem lỗi PHP/Node.");
   return f+"; exit 0; "+r.passLines.join(" / ");
  });
 }
}
async function launch(headless){
 const attempts=[{headless},{headless,channel:"chrome"},{headless,channel:"msedge"}];
 if(process.env.QA_BROWSER_PATH)attempts.unshift({headless,executablePath:process.env.QA_BROWSER_PATH});
 for(const options of attempts){try{const b=await chromium.launch(options);meta.browser=options.channel||"Chromium";return b;}catch{}}
 throw new Blocked("Không mở được Chromium/Chrome/Edge; chạy npx playwright install chromium rồi thử lại.");
}
async function newBrowserContext(options={}){
 need(browser,"Không có trình duyệt.");
 const c=await browser.newContext({viewport:{width:1440,height:900},locale:"vi-VN",...options});
 // This test runner never needs third-party URLs or external payment pages.
 await c.route("**/*",async route=>{
  try{const u=new URL(route.request().url());if(u.origin===base.origin||["data:","blob:"].includes(u.protocol))await route.continue();else await route.abort();}
  catch{await route.abort().catch(()=>{});}
 });
 return c;
}
let products=[];
const haveCatalog=()=>need(products.length,"Danh mục chưa có sản phẩm hoặc kiểm tra API chưa thành công.");
async function publicTests(){
 await tc(19,"API + trình duyệt",async()=>{
  const b=ok(await call(guest,"bootstrap"),"bootstrap");
  check(b.initial&&typeof b.initial==="object"&&Object.keys(b.initial).length>0,"bootstrap thiếu dữ liệu công khai.");
  const cat=ok(await call(guest,"products"),"products");check(Array.isArray(cat.products),"products không trả mảng.");
  products=cat.products;await session(guest);
  if(page){await catalogue(page);await screenshot(page,19);}
  return "Bootstrap và danh mục phản hồi; "+products.length+" SKU; "+(page?"trình duyệt đã render.":"chưa kiểm tra trình duyệt.")+" Không tự import/xác minh DB.";
 },true);
 // Products are reloaded even if bootstrap failed after fetching.
 if(!products.length){try{const x=ok(await call(guest,"products"),"products");if(Array.isArray(x.products))products=x.products;}catch{}}
 await tc(34,"API + trình duyệt",async()=>{
  haveCatalog();need(page,"Thiếu trình duyệt.");const x=products[0];const d=await product(guest,x.id);
  check(Number(d.id)===Number(x.id)&&d.name===x.name&&Number(d.price)===Number(x.price)&&Number(d.stock)===Number(x.stock),"Chi tiết không khớp danh mục.");
  await goto(page,"san-pham.html",{id:x.id});await visible(page,"#product-detail h1");
  check((await page.locator("#product-detail h1").innerText()).trim()===x.name.trim(),"Tên hiển thị không khớp API.");
  await screenshot(page,34);return "Tên/ID/giá/tồn API khớp, UI chi tiết render; chưa đối chiếu trực tiếp hàng DB.";
 },true);
 await tc(35,"Trình duyệt",async()=>{
  haveCatalog();need(page,"Thiếu trình duyệt.");await catalogue(page);await closeNotice(page);
  const x=products[0],query=x.name.slice(0,75);
  await page.locator("#q").fill(query);
  await poll(async()=>(await ids(page)).includes(Number(x.id)),"Không tìm thấy SKU theo tên.");
  await page.locator("#q").fill("ZZZ-"+tag);
  await poll(async()=>!(await ids(page)).length,"Từ khóa không tồn tại vẫn có sản phẩm.");
  await page.locator("#q").fill("");await poll(async()=>(await ids(page)).length>0,"Xóa tìm kiếm không khôi phục danh mục.");
  return "Từ khóa tên SKU, không khớp và xóa tìm kiếm đều đúng.";
 });
 await tc(36,"Trình duyệt",async()=>{
  haveCatalog();need(page,"Thiếu trình duyệt.");await catalogue(page);
  const p=products.find(x=>+x.stock>0&&x.brand);need(p,"Cần SKU có hàng và thương hiệu.");
  const priceBand=+p.price<5000000?"0,5000000":+p.price<15000000?"5000000,15000000":+p.price<25000000?"15000000,25000000":"25000000,2000000001";
  await page.locator("#shopping-brand").selectOption(String(p.brand));await page.locator("#shopping-stock").check();
  await page.locator("#price").selectOption(priceBand);await page.locator("#order").selectOption("asc");
  const shown=await ids(page),[lo,hi]=priceBand.split(",").map(Number);
  need(shown.length,"Không có SKU phù hợp điều kiện lọc.");
  const matched=shown.map(x=>products.find(p=>+p.id===x));check(matched.every(x=>x&&x.brand===p.brand&&+x.stock>0&&+x.price>=lo&&+x.price<hi),"Danh sách chứa SKU sai bộ lọc.");
  check(matched.every((x,i)=>i===0||+matched[i-1].price<=+x.price),"Sắp xếp không tăng dần.");
  await page.locator("#shopping-reset").click();check(await page.locator("#shopping-brand").inputValue()===""&&!(await page.locator("#shopping-stock").isChecked()),"Không xóa được bộ lọc thương hiệu/tồn.");
  return "Bộ lọc hãng, khoảng giá thực có trong UI, tồn, sắp xếp và xóa lọc đạt.";
 });
 await tc(37,"Trình duyệt",async()=>{
  haveCatalog();need(page,"Thiếu trình duyệt.");need(products.length>10,"Cần ít nhất 11 SKU đang bán.");
  await catalogue(page);const first=await ids(page);check(first.length===10,"Trang đầu không có 10 SKU.");
  await page.locator('#product-pagination [data-page-number="2"]').first().click();
  await poll(async()=>!(await ids(page)).includes(first[0]),"Không chuyển sang trang 2.");
  const second=await ids(page);check(second.length===Math.min(10,products.length-10)&&second.every(x=>!first.includes(x)),"Trang 2 sai số lượng hoặc trùng trang 1.");
  await page.locator('#product-pagination [data-page-number="1"]').first().click();await poll(async()=>JSON.stringify(await ids(page))===JSON.stringify(first),"Quay lại trang 1 không đúng.");
  return "Phân trang 10/"+second.length+" theo "+products.length+" SKU thực tế (mốc 16 nếu dữ liệu có đúng 16).";
 });
 await tc(38,"Trình duyệt",async()=>{
  haveCatalog();need(page,"Thiếu trình duyệt.");need(products.length>=4,"Cần ít nhất 4 SKU.");await catalogue(page);
  const b=page.locator("#list [data-compare-id]");for(let i=0;i<4;i++)await b.nth(i).click();
  check(await page.locator("#list [data-compare-id][aria-pressed=true]").count()===3,"Vượt giới hạn 3 hoặc không chọn được 3.");
  await b.nth(1).click();await b.nth(3).click();
  check(await page.locator("#list [data-compare-id][aria-pressed=true]").count()===3,"Bỏ/thêm SKU không đúng.");
  await page.locator(".s27-launch").click();await visible(page,".s27-dialog table");
  check(await page.locator(".s27-dialog [data-remove-compare]").count()===3,"Bảng thiếu sản phẩm đã chọn.");
  await page.locator(".s27-dialog [data-clear-compare]").click();await page.locator(".s27-dialog [data-close-compare]").click();return "Chọn 3, chặn 4, bỏ/thêm và bảng so sánh đúng.";
 });
 await tc(39,"Trình duyệt",async()=>{
  haveCatalog();need(page,"Thiếu trình duyệt.");need(products.length>=13,"Cần 13 SKU đang bán.");
  const c=await newBrowserContext(),p=await c.newPage();
  try{
   for(const x of products.slice(0,13)){await goto(p,"san-pham.html",{id:x.id});await visible(p,"#product-detail h1");await sleep(350);}
   await goto(p,"san-pham.html",{id:products[4].id});await visible(p,"#product-detail h1");await catalogue(p);
   const links=await p.locator("#shopping-recent .s27-mini").evaluateAll(e=>e.map(x=>x.getAttribute("href")));
   check(links.length===12&&new Set(links).size===12&&links[0]?.includes("id="+products[4].id),"Lịch sử thiếu 12 mục, trùng hoặc sai thứ tự.");
   await p.locator("[data-clear-recent]").click();check(!(await p.locator("#shopping-recent").isVisible()),"Xóa lịch sử không hiệu lực.");return "13 SKU, giới hạn 12, mới nhất trước, không trùng và xóa thành công.";
  }finally{await c.close();}
 });
 await tc(40,"API",async()=>{
  haveCatalog();const x=products.find(p=>products.some(q=>q.category===p.category&&q.id!==p.id));need(x,"Cần nhiều SKU cùng danh mục.");
  const r=ok(await call(guest,"shopping-product",{id:x.id}),"shopping-product");check(Array.isArray(r.related)&&r.related.length<=6,"Gợi ý vượt giới hạn 6 hoặc không phải mảng.");
  check(r.related.length>0&&r.related.every(q=>q.category===x.category&&+q.id!==+x.id&&products.some(p=>+p.id===+q.id)),"Gợi ý không đúng danh mục/đang bán.");
  return "Gợi ý "+r.related.length+" SKU đúng danh mục và đang bán.";
 });
 await tc(44,"Trình duyệt",async()=>{
  haveCatalog();need(page,"Thiếu trình duyệt.");const x=products.find(p=>+p.stock>=3);need(x,"Cần 1 SKU tồn ít nhất 3.");
  await goto(page,"san-pham.html",{id:x.id});await visible(page,"#buy-qty");
  await page.locator("#buy-qty").fill("2");await page.locator("#add-detail-product").click();await page.locator("#buy-qty").fill("1");await page.locator("#add-detail-product").click();
  await goto(page,"gio-hang.html");await visible(page,"#cart-lines .cart-line");
  const l=page.locator("#cart-lines .cart-line");check(await l.count()===1&&await l.locator(".quantity span").innerText()==="3","Giỏ không gộp đúng 3 sản phẩm.");
  const total=Number((await page.locator("#cart-subtotal").innerText()).replace(/[^0-9]/g,""));check(total===+x.price*3,"Tạm tính giỏ không đúng.");
  await page.reload({waitUntil:"domcontentloaded"});await visible(page,"#cart-lines .cart-line");check(await l.locator(".quantity span").innerText()==="3","Reload mất giỏ.");return "Giỏ cục bộ của phiên trình duyệt: 2+1=3, tạm tính đúng, reload giữ nguyên.";
 },true);
 await tc(46,"Trình duyệt",async()=>{
  haveCatalog();need(browser,"Thiếu trình duyệt.");const ss=products.filter(x=>+x.stock>0).slice(0,2);need(ss.length===2,"Cần 2 SKU còn hàng.");
  const c=await newBrowserContext(),p=await c.newPage();
  try{await goto(p,"san-pham.html",{id:ss[1].id});await visible(p,"#add-detail-product");await p.locator("#add-detail-product").click();await goto(p,"san-pham.html",{id:ss[0].id});await visible(p,"#buy-now");await p.locator("#buy-now").click();await visible(p,"#cart-lines .cart-line");
   check(await p.locator('[data-select="'+ss[0].id+'"]').isChecked()&&!(await p.locator('[data-select="'+ss[1].id+'"]').isChecked()),"Mua ngay chọn sai SKU.");
   return "Mua ngay A chọn A, B vẫn trong giỏ; không gọi thanh toán.";
  }finally{await c.close();}
 });
 await tc(47,"Trình duyệt",async()=>{
  haveCatalog();need(browser,"Thiếu trình duyệt.");const ss=products.filter(x=>+x.stock>0).slice(0,3);need(ss.length===3,"Cần 3 SKU còn hàng.");
  const c=await newBrowserContext(),p=await c.newPage();
  try{for(const x of ss){await goto(p,"san-pham.html",{id:x.id});await visible(p,"#add-detail-product");await p.locator("#add-detail-product").click();}
   await goto(p,"gio-hang.html");await visible(p,"#cart-lines .cart-line");await p.locator('[data-select="'+ss[2].id+'"]').uncheck();
   p.once("dialog",d=>d.dismiss());await p.locator("#shopping-remove-selected").click();check(await p.locator("#cart-lines .cart-line").count()===3,"Hủy xác nhận vẫn xóa.");
   p.once("dialog",d=>d.accept());await p.locator("#shopping-remove-selected").click();await poll(async()=>await p.locator("#cart-lines .cart-line").count()===1,"Không xóa đúng 2 SKU.");
   check(await p.locator('[data-select="'+ss[2].id+'"]').count()===1,"Xóa nhầm SKU không chọn.");return "Hủy giữ 3 SKU; xác nhận xóa đúng 2 SKU.";
  }finally{await c.close();}
 });
 await tc(94,"Trình duyệt",async()=>{
  need(browser,"Thiếu trình duyệt.");const h=ok(await call(guest,"home-content"),"home-content");need(h.notice,"Chưa bật thông báo trang chủ.");
  for(const [width,height] of [[390,844],[1440,900]]){
   const c=await newBrowserContext({viewport:{width,height}}),p=await c.newPage();
   try{await catalogue(p);await visible(p,"#reopen-notice");await p.locator("#reopen-notice").click();await visible(p,"#home-notice[open]");await p.locator("#home-notice [data-snooze]").click();check(!(await p.locator("#home-notice[open]").count()),"Hoãn không đóng thông báo.");await p.locator("#reopen-notice").click();await visible(p,"#home-notice[open]");await p.locator("#home-notice [data-notice-close]").first().click();if(products.length)check((await ids(p)).length>0,"Thông báo phá danh mục.");
   }finally{await c.close();}
  }return "Dialog hoạt động tại 390×844 và 1440×900; hoãn, mở lại, đóng; danh mục còn.";
 });
 await tc(98,"API",async()=>{const x=ok(await call(guest,"contact-channels"),"contact-channels");check(Array.isArray(x.channels),"channels không phải mảng.");need(x.channels.length,"Không có kênh liên hệ được bật.");return "API trả "+x.channels.length+" kênh; không mở link bên ngoài hoặc xác minh điều hướng.";},true);
 await tc(107,"API",async()=>{deny(await call(guest,"qa-unknown-"+tag.toLowerCase()),[404],"Action không có");deny(await call(guest,"checkout"),[405],"GET checkout");return "Action sai HTTP 404; phương thức sai HTTP 405.";});
 await tc(111,"HTTP",async()=>{
  for(const f of ["config/database.php","views/index.html"]){
   const r=await guest.req.get(url(f),{maxRedirects:0,timeout:10000});
   const content=await r.body();check([403,404].includes(r.status())||(r.status()===200&&content.length===0),"File nội bộ "+f+" trả nội dung hoặc trạng thái không mong đợi (HTTP "+r.status()+").");
  }const r=await guest.req.get(url("index.html"),{maxRedirects:0});check(r.status()===200,"Trang công khai không tải.");return "Kiểm tra file cấu hình và views: không lộ nội dung; trang công khai 200.";
 });
}

let A,B,a,b;
const accountRequired=()=>need(a?.user&&b?.user,"Cần đăng ký thành công hai khách QA ở chế độ database test.");
let fixture=null,stockOne=null;
const adminRequired=()=>need(admin?.user?.role==="admin","Cần đăng nhập Admin thử nghiệm (chế độ database test).");
const fixtureRequired=()=>{adminRequired();need(fixture?.id,"Chưa tạo được SKU QA.");return fixture;};
async function customerTests(){
 A=makeAccount("A");B=makeAccount("B");a=await newClient();b=await newClient();
 await tc(21,"API",async()=>{
  const first=await register(a,A.name,A.email,A.password);check(first.user?.role==="customer"&&first.user?.id,"Đăng ký không tạo phiên khách.");
  const second=await register(b,B.name,B.email,B.password);check(second.user?.role==="customer"&&second.user?.id&&+second.user.id!==+first.user.id,"Không tạo được hai tài khoản khác nhau.");
  return "Hai tài khoản QA có ID riêng và phiên hợp lệ; không đọc cột password_hash trực tiếp từ SQL.";
 },true);
 async function badRegister(fields,expected=[422]){const c=await newClient();await session(c);return deny(await call(c,"register",{},fields),expected,"register");}
 await tc(22,"API",async()=>{const x=makeAccount("EMAIL");await badRegister({name:x.name,email:"qa-invalid",password:x.password,password_confirm:x.password});return "Email sai bị HTTP 422.";});
 await tc(24,"API",async()=>{const x=makeAccount("MISMATCH");await badRegister({name:x.name,email:x.email,password:x.password,password_confirm:x.password+"x"});return "Hai mật khẩu không khớp bị HTTP 422.";});
 await tc(23,"API",async()=>{
  for(const len of [7,8,35,36]){
   const c=await newClient(),x=makeAccount("P"+len);await session(c);const pw="x".repeat(len),r=await call(c,"register",{},{name:x.name,email:x.email,password:pw,password_confirm:pw});
   if(len===7||len===36)deny(r,[422],"Độ dài "+len);else check(ok(r,"Độ dài "+len).user?.role==="customer","Đăng ký hợp lệ không tạo phiên.");
  }return "7 và 36 ký tự bị từ chối; 8 và 35 được chấp nhận.";
 });
 await tc(25,"API",async()=>{accountRequired();await badRegister({name:A.name,email:A.email,password:A.password,password_confirm:A.password},[409]);const c=await newClient();const x=await login(c,A.email,A.password);check(+x.user.id===+a.user.id,"Tài khoản A không còn cùng ID.");return "Email trùng bị 409, đăng nhập vẫn cùng ID.";});
 await tc(26,"API + trình duyệt",async()=>{
  accountRequired();need(browser,"Thiếu trình duyệt.");const ctx=await newBrowserContext(),p=await ctx.newPage();
  try{await goto(p,"dang-nhap.html");await visible(p,"#auth-form");await p.locator("#auth-email").fill(A.email);await p.locator("#password").fill(A.password);
   await p.locator('#auth-form button[type="submit"]').click();const c=await newClient(ctx);await poll(async()=>{try{return +(await session(c)).user?.id===+a.user.id;}catch{return false;}},"Đăng nhập UI không tạo đúng phiên.");
   await p.reload({waitUntil:"domcontentloaded"});check(+(await session(c)).user?.id===+a.user.id,"Reload mất phiên.");
   await goto(p,"trang-ca-nhan.html");check(+(await session(c)).user?.id===+a.user.id,"Trang cá nhân không giữ đúng người dùng.");return "Form UI đăng nhập, reload và trang cá nhân giữ đúng phiên A.";
  }finally{await ctx.close();}
 });
 await tc(27,"API",async()=>{accountRequired();const c=await newClient();await session(c);deny(await call(c,"login",{},{email:A.email,password:"Wrong-"+A.password}),[401],"Sai mật khẩu");check(!(await session(c)).user,"Mật khẩu sai vẫn đăng nhập.");return "Sai mật khẩu bị 401; không tạo phiên.";});
 await tc(28,"API",async()=>{accountRequired();const c=await newClient();await login(c,A.email,A.password);await logout(c);check(!(await session(c)).user,"Đăng xuất vẫn có user.");deny(await call(c,"profile"),[401],"profile sau logout");return "Session mất user; profile trả 401.";});
 await tc(29,"API",async()=>{
  accountRequired();const before=ok(await call(b,"profile"),"profile B").user.name;
  const data={name:tag+" PROFILE",phone:"0900000001",address:"Địa chỉ kiểm thử QA",lang:"en"};
  await post(a,"save-profile",data);const after=ok(await call(a,"profile"),"profile A");
  check(after.user.name===data.name&&after.profile.phone===data.phone&&after.profile.address===data.address&&after.profile.lang==="en","Hồ sơ lưu không đúng.");
  check(ok(await call(b,"profile"),"profile B").user.name===before,"Tài khoản B bị thay đổi.");
  await post(a,"save-profile",{...data,lang:"vi"});return "Tên, điện thoại, địa chỉ và ngôn ngữ của A lưu được; B giữ nguyên.";
 });
 await tc(30,"API multipart",async()=>{
  accountRequired();
  const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aV1cAAAAASUVORK5CYII=","base64");
  const send=async(payload)=>a.req.post(url("api.php",{action:"save-profile"}),{headers:{"X-CSRF-Token":a.csrf},multipart:{name:tag+" PROFILE",phone:"0900000001",address:"Địa chỉ kiểm thử QA",lang:"vi",avatar:{name:"qa.png",mimeType:"image/png",buffer:payload}},maxRedirects:0,timeout:20000});
  const valid=await send(png);check(valid.status()===200,"PNG hợp lệ không được nhận: HTTP "+valid.status());
  const before=await a.req.get(url("api.php",{action:"avatar"}),{maxRedirects:0});check(before.status()===200&&Buffer.compare(await before.body(),png)===0,"Ảnh tải lên không đúng nội dung.");
  const large=await send(Buffer.alloc(2*1024*1024+1));check([413,422].includes(large.status()),"Tệp lớn hơn 2 MB không bị từ chối: HTTP "+large.status());
  const after=await a.req.get(url("api.php",{action:"avatar"}),{maxRedirects:0});check(after.status()===200&&Buffer.compare(await after.body(),png)===0,"File sai đã ghi đè avatar cũ.");
  return "PNG nhỏ được lưu và đọc lại; file >2 MiB bị từ chối, avatar cũ giữ nguyên.";
 });
 await tc(31,"API",async()=>{
  accountRequired();const next="Qa!"+randomBytes(11).toString("hex"),old=A.password;
  await post(a,"change-password",{current:old,password:next,confirm:next});A.password=next;
  const c=await newClient();await session(c);deny(await call(c,"login",{},{email:A.email,password:old}),[401],"Mật khẩu cũ");
  check((await login(c,A.email,next)).user?.id===a.user.id,"Mật khẩu mới không vào được đúng tài khoản.");
  return "Mật khẩu cũ bị 401; mật khẩu mới đăng nhập đúng A.";
 });
 await tc(42,"API",async()=>{
  accountRequired();haveCatalog();const p=products[0],pid=+p.id;
  const on=await post(a,"favorite",{id:pid,liked:1});check(on.ids.map(Number).includes(pid),"Không thêm được yêu thích.");
  check(ok(await call(a,"favorite-history"),"favorite-history").ids.map(Number).includes(pid),"Lịch sử không có sản phẩm yêu thích.");
  const off=await post(a,"favorite",{id:pid,liked:0});check(!off.ids.map(Number).includes(pid),"Không bỏ được yêu thích.");return "Thêm, đọc lại, bỏ yêu thích đúng SKU theo A.";
 });
 await tc(43,"API",async()=>{
  accountRequired();haveCatalog();const p=products[0];const r=await post(a,"comment-create",{product_id:+p.id,content:tag+" bình luận QA"},201);let cid=+r.id;check(cid>0,"Không tạo bình luận.");
  try{deny(await call(b,"comment-delete",{},{id:cid}),[403],"Khách B xóa bình luận A");check((await post(a,"comment-delete",{id:cid})).ok===true,"A không xóa được bình luận.");cid=0;return "Tạo bình luận; B bị 403; A xóa được.";}finally{if(cid)await call(a,"comment-delete",{},{id:cid}).catch(()=>{});}
 });
 await tc(112,"API + trình duyệt",async()=>{
  accountRequired();haveCatalog();need(page,"Thiếu trình duyệt.");const p=products[0],content=tag+" <b>QA</b>";
  const r=await post(a,"comment-create",{product_id:+p.id,content},201);const cid=+r.id;
  try{
   await goto(page,"san-pham.html",{id:p.id});const displayed=page.locator("#binh-luan .comment-main p").filter({hasText:content});
   await displayed.first().waitFor({state:"visible",timeout:12000});check((await displayed.first().innerText())===content&&await displayed.first().locator("b").count()===0,"Nội dung không được hiển thị như văn bản thuần.");
   return "Bình luận chứa thẻ b được hiển thị đúng chuỗi chữ; không tạo thẻ HTML.";
  }finally{await call(a,"comment-delete",{},{id:cid}).catch(()=>{});}
 });
 await tc(105,"API",async()=>{accountRequired();deny(await call(a,"admin-orders"),[403],"Khách vào danh sách Admin");deny(await call(a,"admin-product",{id:products[0]?.id||1}),[403],"Khách vào sản phẩm Admin");return "Hai API Admin trả HTTP 403 cho khách."});
 await tc(106,"API",async()=>{accountRequired();const old=ok(await call(a,"profile"),"profile").user.name;deny(await call(a,"save-profile",{},{name:tag+" CSRF",phone:"",address:"",lang:"vi"},false),[403],"Thiếu CSRF");check(ok(await call(a,"profile"),"profile").user.name===old,"Thiếu CSRF vẫn đổi dữ liệu.");return "POST thiếu CSRF bị 403; tên A giữ nguyên."});
}
async function loginAdmin(){
 if(!rl||!browser)return;
 const yes=(await ask("Có kiểm thử Admin trên DB TEST? Nhập ADMIN (hoặc Enter để bỏ qua): ")).toUpperCase();
 if(yes!=="ADMIN")return;
 const ctx=await newBrowserContext(),p=await ctx.newPage();
 await goto(p,"dang-nhap.html");
 console.log("Hãy đăng nhập ADMIN thử nghiệm trong cửa sổ Playwright. Không nhập thông tin quản trị thật. Nếu có OTP, nhập trong trình duyệt.");
 await ask("Đăng nhập xong, bấm Enter tại đây (không lưu mật khẩu): ");
 const c=await newClient(ctx);
 const s=await session(c);
 if(s.user?.role==="admin"){admin=c;console.log("Đã xác nhận vai trò Admin thử nghiệm.");}
 else{console.log("Không có phiên Admin hợp lệ; bỏ qua ca Admin.");await ctx.close();}
}
async function createSku(label,price,stock){
 adminRequired();
 const d={id:0,sku:tag+"-"+label,name:tag+" "+label,brand:"QA",category:"Điện thoại",price,old_price:"",stock,image:"",badge:"",active:1,description:"Sản phẩm tự động kiểm thử, không phải hàng thật.",specifications:"QA"};
 const r=await post(admin,"save-product",d);check(+r.id>0,"Không nhận ID SKU QA.");
 return {...d,id:+r.id,original_stock:stock};
}
async function adminProduct(x){return ok(await call(admin,"admin-product",{id:x.id}),"admin-product").product;}
async function saveSku(x,changes){const d=await adminProduct(x);return post(admin,"save-product",{...x,...d,...changes,id:x.id,old_price:d.old_price??"",original_stock:+d.stock});}
async function quote(c,items,voucher=""){return post(c,"checkout-quote",{items,voucher});}
function checkoutPayload(items,extra={}){return {request_key:randomUUID(),recipient:tag+" Test",phone:"0900000000",address:"Địa chỉ giả lập QA",items,voucher:"",payment_method:"cod",...extra};}
async function checkout(c,items,extra={}){const q=await quote(c,items,extra.voucher||"");const payload=checkoutPayload(items,{expected_total:+q.total,...extra});const r=await post(c,"checkout",payload,201);check(+r.order?.id>0,"Không tạo ID đơn hàng QA.");return {oid:+r.order.id,payload,quote:q};}
async function adminProductTests(){
 await tc(74,"API",async()=>{
  adminRequired();fixture=await createSku("PRODUCT",150000,10);
  const r=await product(guest,fixture.id);check(r.sku===fixture.sku&&+r.price===150000&&+r.stock===10,"SKU mới không có giá, kho đúng.");
  return "Đã tạo SKU QA duy nhất, API quản trị và công khai phản ánh đúng giá/tồn. Chưa nhập form UI.";
 },true);
 await tc(75,"API",async()=>{
  const x=fixtureRequired(),orig=await adminProduct(x);
  await saveSku(x,{description:tag+" updated",specifications:"QA: 1",price:160000});
  const r=await product(guest,x.id);check(r.description===tag+" updated"&&+r.price===160000&&+r.stock===+orig.stock,"Sửa thông tin không đúng hoặc đổi tồn.");
  await saveSku(x,{price:150000});return "Sửa mô tả/thông số/giá, API đọc lại đúng và tồn giữ nguyên.";
 });
 await tc(76,"API",async()=>{
  const x=fixtureRequired();const p={...x,id:0};
  deny(await call(admin,"save-product",{},p),[409],"SKU trùng");
  for(const [k,v] of [["price",0],["stock",-1],["category","INVALID"]]){
   deny(await call(admin,"save-product",{},{...p,sku:tag+"-BAD-"+k,[k]:v}),[422],"Dữ liệu sai "+k);
  }return "SKU trùng 409; giá 0, tồn -1, danh mục sai đều 422.";
 });
 await tc(77,"API",async()=>{
  const x=fixtureRequired(),p=await adminProduct(x),stock=+p.stock;const payload={...x,...p,id:x.id,old_price:p.old_price??"",original_stock:stock};
  await post(admin,"save-product",{...payload,stock:stock+1});
  deny(await call(admin,"save-product",{},{...payload,stock:stock+2}),[409],"Tồn kho stale");
  check(+(await adminProduct(x)).stock===stock+1,"Ghi đè tồn cũ.");await saveSku(x,{stock});return "Cập nhật lần 1 đúng; lần dùng tồn cũ 409; không ghi đè.";
 });
 await tc(79,"API",async()=>{adminRequired();const x=await createSku("DELETE",1000,1);await post(admin,"delete-product",{id:x.id});deny(await call(guest,"product",{id:x.id}),[404],"Chi tiết sau xóa");return "Chỉ SKU QA chưa có đơn bị xóa; API chi tiết 404."});
}
let orderOne=null,orderTwo=null,orderThree=null,highPriceSku=null;
async function orderTests(){
 const getFixture=()=>{accountRequired();return fixtureRequired();};
 await tc(45,"API",async()=>{
  const x=getFixture(),stock=+(await product(guest,x.id)).stock;need(stock>0&&stock<999,"Cần SKU QA tồn 1–998.");
  const valid=await quote(a,[{id:x.id,quantity:stock}]);check(+valid.subtotal>0,"Quote đúng tồn không thành công.");
  deny(await call(a,"checkout",{},checkoutPayload([{id:x.id,quantity:0}])),[422],"Số lượng 0");
  deny(await call(a,"checkout",{},checkoutPayload([{id:x.id,quantity:stock+1}])),[409],"Vượt tồn");
  check(+(await product(guest,x.id)).stock===stock,"Checkout sai làm đổi tồn.");return "Quote đúng tồn; số lượng 0 và vượt tồn bị từ chối; tồn không đổi.";
 });
 await tc(48,"API",async()=>{
  getFixture();const lo=await createSku("SHIP-LOW",999999,2),hi=await createSku("SHIP-HIGH",1000000,2);highPriceSku=hi;
  const l=await quote(a,[{id:lo.id,quantity:1}]),h=await quote(a,[{id:hi.id,quantity:1}]);
  check(+l.subtotal===999999&&+l.shipping===30000&&+h.subtotal===1000000&&+h.shipping===0,"Phí giao không đúng hai mốc.");
  return "999.999đ: ship 30.000đ; 1.000.000đ: ship 0đ.";
 });
 await tc(41,"API",async()=>{
  const x=getFixture();need(highPriceSku,"Thiếu SKU thứ hai để tạo nhóm.");
  const group=tag+" VARIANT",g=await post(admin,"admin-shopping-variants",{op:"save",group:"",title:group,items:[{id:x.id,label:"A"},{id:highPriceSku.id,label:"B"}]});
  const key=Object.keys(g.groups).find(k=>g.groups[k].title===group);check(key,"Không tìm được nhóm mới.");
  try{
   const r=ok(await call(guest,"shopping-product",{id:x.id}),"shopping-product");
   check(r.variants.length===2&&r.variants.some(v=>+v.id===x.id&&+v.price===150000)&&r.variants.some(v=>+v.id===highPriceSku.id&&+v.price===1000000),"Biến thể không đúng SKU/giá.");
  }finally{await post(admin,"admin-shopping-variants",{op:"delete",group:key});}
  check((await product(guest,x.id)).sku===x.sku&&(await product(guest,highPriceSku.id)).sku===highPriceSku.sku,"Xóa nhóm làm mất sản phẩm.");
  return "Tạo nhóm hai SKU QA có giá độc lập; API trả đủ biến thể; xóa nhóm không xóa SKU. Chưa thao tác UI đổi biến thể.";
 },true);
 await tc(50,"API",async()=>{const x=getFixture();const items=[{id:x.id,quantity:1}],voucher="INVALID"+tag;deny(await call(a,"checkout-quote",{},{items,voucher}),[409],"Voucher không tồn tại");deny(await call(a,"checkout",{},checkoutPayload(items,{voucher})),[409],"Checkout voucher sai");return "Mã không tồn tại bị 409 ở quote và checkout. Chưa tạo voucher hết hạn.";},true);
 await tc(51,"API",async()=>{
  const x=getFixture(),p=await product(guest,x.id),stock=+p.stock;need(stock>=2&&+p.price===150000,"SKU QA cần giá 150.000đ và tồn >=2.");
  orderOne=await checkout(a,[{id:x.id,quantity:2}]);
  const r=await order(a,orderOne.oid);check(r.status==="pending"&&+r.total===330000&&+r.items[0].quantity===2&&+(await product(guest,x.id)).stock===stock-2&&r.address===orderOne.payload.address,"COD, kho, tổng hoặc thông tin đơn sai.");
  orderOne.beforeStock=stock;return "COD ID "+orderOne.oid+"; pending; 330.000đ, tồn giảm 2, địa chỉ đúng.";
 });
 await tc(52,"API",async()=>{const x=getFixture();for(const items of [[],[{id:x.id,quantity:1},{id:x.id,quantity:1}],Array.from({length:51},(_,i)=>({id:i+1,quantity:1}))])deny(await call(a,"checkout",{},checkoutPayload(items)),[422],"Giỏ sai");return "Giỏ trống, trùng ID, 51 dòng đều HTTP 422.";});
 await tc(53,"API",async()=>{const x=getFixture();deny(await call(a,"checkout",{},checkoutPayload([{id:x.id,quantity:1}],{phone:"123"})),[422],"Số điện thoại sai");return "Điện thoại 123 bị HTTP 422.";});
 await tc(54,"API",async()=>{
  const x=getFixture(),items=[{id:x.id,quantity:1}],q=await quote(a,items),stock=+(await product(guest,x.id)).stock;
  await saveSku(x,{price:151000});try{deny(await call(a,"checkout",{},checkoutPayload(items,{expected_total:+q.total})),[409],"Giá cũ");check(+(await product(guest,x.id)).stock===stock,"Giá sai vẫn giảm tồn.");}finally{await saveSku(x,{price:150000});}
  return "Giá thay đổi sau quote, checkout 409; tồn giữ nguyên.";
 });
 await tc(55,"API",async()=>{
  const x=getFixture(),stock=+(await product(guest,x.id)).stock;const o=await checkout(a,[{id:x.id,quantity:1}]);
  const replay=await post(a,"checkout",o.payload,201);
  check(+replay.order.id===o.oid&&+(await product(guest,x.id)).stock===stock-1,"Gửi lại tạo đơn hoặc giảm kho lần hai.");
  await post(a,"cancel-order",{id:o.oid});return "Cùng UUID trả cùng order ID; kho giảm một lần; hủy đơn QA sau test.";
 });
 await tc(56,"API",async()=>{
  getFixture();stockOne=await createSku("RACE",10000,1);
  const items=[{id:stockOne.id,quantity:1}],rs=await Promise.all([call(a,"checkout",{},checkoutPayload(items)),call(b,"checkout",{},checkoutPayload(items))]);
  const created=rs.map((r,i)=>({r,i})).filter(x=>x.r.code===201);check(created.length===1&&rs.some(x=>x.code===409),"Hai khách mua SKU còn 1 không cho đúng một đơn.");
  check(+(await product(guest,stockOne.id)).stock===0,"Kho cuối không bằng 0.");const win=created[0];await post(win.i===0?a:b,"cancel-order",{id:+win.r.body.order.id});return "Hai yêu cầu đồng thời: 1 thành công, 1 xung đột, tồn 0. Đã hủy đơn QA.";
 });
 await tc(58,"API",async()=>{
  const x=getFixture(),opts=ok(await call(guest,"payment-options"),"payment-options").methods;const disabled=["momo","vnpay","bank"].find(v=>!opts.includes(v));need(disabled,"Mọi gateway đã cấu hình; không thử giao dịch online.");
  deny(await call(a,"checkout",{},checkoutPayload([{id:x.id,quantity:1}],{payment_method:disabled})),[409],"Gateway tắt");
  return "Gateway "+disabled+" không có trong options, checkout bị 409, không gọi gateway.";
 });
 await tc(59,"API",async()=>{
  getFixture();need(orderOne,"Thiếu đơn QA của A.");const ob=ok(await call(a,"my-orders"),"my-orders").orders;
  check(ob.some(x=>+x.id===orderOne.oid)&&+((await order(a,orderOne.oid)).id)===orderOne.oid,"A không thấy đơn của mình.");
  deny(await call(b,"order",{id:orderOne.oid}),[404],"B đọc đơn A");return "A xem đúng đơn; B nhận 404.";
 });
 await tc(61,"API",async()=>{getFixture();need(orderOne,"Thiếu đơn pending QA.");const next=tag+" địa chỉ mới";await post(a,"update-order-address",{id:orderOne.oid,recipient:tag+" Test",phone:"0900000000",address:next});check((await order(a,orderOne.oid)).address===next,"Địa chỉ không được lưu.");deny(await call(a,"update-order-address",{},{id:orderOne.oid,recipient:tag,phone:"0900000000",address:"abc"}),[422],"Địa chỉ ngắn");return "Đổi địa chỉ pending thành công; địa chỉ ngắn 422.";});
 await tc(73,"API",async()=>{getFixture();need(orderOne,"Thiếu đơn QA A.");deny(await call(b,"support-create",{},{subject:tag,category:"order",message:tag,order_id:orderOne.oid}),[404],"B gửi ticket gắn đơn A");return "Ticket của B liên kết đơn A bị 404.";});
 await tc(60,"API",async()=>{const x=getFixture();need(orderOne,"Thiếu đơn pending QA.");const stock=+(await product(guest,x.id)).stock;await post(a,"cancel-order",{id:orderOne.oid});check((await order(a,orderOne.oid)).status==="cancelled"&&+(await product(guest,x.id)).stock===stock+2,"Hủy không hoàn đúng 2 tồn.");deny(await call(a,"cancel-order",{},{id:orderOne.oid}),[409],"Hủy lần 2");check(+(await product(guest,x.id)).stock===stock+2,"Hủy lần 2 làm tăng kho.");return "Cancelled, hoàn 2 đúng một lần; hủy lần hai 409.";});
 await tc(64,"API",async()=>{
  const x=getFixture();orderTwo=await checkout(a,[{id:x.id,quantity:1}]);orderThree=await checkout(a,[{id:x.id,quantity:1}]);
  for(const status of ["confirmed","shipping","completed"]){await post(admin,"order-status",{id:orderThree.oid,status});check((await order(a,orderThree.oid)).status===status,"Không chuyển đúng "+status);}
  await post(admin,"order-status",{id:orderTwo.oid,status:"confirmed"});return "Đơn QA #"+orderThree.oid+" chuyển đủ 3 trạng thái; đơn thứ hai confirmed phục vụ ca vận đơn.";
 });
 await tc(62,"API",async()=>{getFixture();need(orderTwo,"Thiếu đơn confirmed QA.");const before=await order(a,orderTwo.oid);deny(await call(a,"cancel-order",{},{id:orderTwo.oid}),[409],"Hủy confirmed");deny(await call(a,"update-order-address",{},{id:orderTwo.oid,recipient:tag,phone:"0900000000",address:tag+" đổi"}),[409],"Sửa địa chỉ confirmed");const r=await order(a,orderTwo.oid);check(r.status==="confirmed"&&r.address===before.address,"Đơn confirmed bị thay đổi.");return "Không hủy hoặc đổi địa chỉ đơn confirmed.";});
 await tc(65,"API",async()=>{getFixture();need(orderThree,"Thiếu đơn completed QA.");deny(await call(admin,"order-status",{},{id:orderThree.oid,status:"shipping"}),[409],"Completed về shipping");check((await order(a,orderThree.oid)).status==="completed","Đơn completed đổi trạng thái.");return "Completed → shipping bị 409. Không tạo giao dịch online chưa paid.";},true);
 await tc(90,"API",async()=>{
  getFixture();need(orderTwo,"Thiếu đơn confirmed QA.");await post(admin,"admin-tracking",{id:orderTwo.oid,revision:0,carrier:"QA Carrier",tracking_code:tag+"-TRACK",estimated_date:"2028-02-29"});
  const tr=(await order(a,orderTwo.oid)).tracking;check(tr.carrier==="QA Carrier"&&tr.tracking_code===tag+"-TRACK"&&tr.estimated_date==="2028-02-29","Khách không đọc đúng vận đơn.");
  deny(await call(a,"admin-tracking",{},{id:orderTwo.oid,carrier:"QA",tracking_code:tag,revision:+tr.revision}),[403],"Khách sửa vận đơn");
  return "API Admin cập nhật hãng/mã/ngày; chủ đơn đọc đúng; khách sửa bị 403.";
 });
 await tc(92,"API",async()=>{
  getFixture();need(orderTwo,"Thiếu đơn QA.");const tr=(await order(a,orderTwo.oid)).tracking;need(tr,"Chưa có vận đơn.");
  const payload={id:orderTwo.oid,revision:+tr.revision,carrier:"QA Carrier",tracking_code:tag+"-UPDATED",estimated_date:"2028-02-29"};
  await post(admin,"admin-tracking",payload);deny(await call(admin,"admin-tracking",{},{...payload,tracking_code:tag+"-STALE"}),[409],"Revision cũ");
  check((await order(a,orderTwo.oid)).tracking.tracking_code===payload.tracking_code,"Revision cũ ghi đè vận đơn.");return "Revision cũ bị 409; vận đơn mới giữ nguyên.";
 });
 await tc(63,"API",async()=>{getFixture();need(orderTwo,"Thiếu đơn QA.");await post(admin,"order-status",{id:orderTwo.oid,status:"shipping"});await post(a,"confirm-received",{id:orderTwo.oid});const d=await order(a,orderTwo.oid);check(d.status==="completed"&&d.completed_at,"Khách xác nhận không hoàn thành.");return "Chủ đơn shipping xác nhận, completed và có completed_at.";});
 await tc(67,"API",async()=>{
  getFixture();need(highPriceSku,"Thiếu SKU giá 1 triệu.");
  const before=ok(await call(b,"shopping-loyalty"),"shopping-loyalty");need(+before.points===0,"Khách QA B đã có điểm, không còn là fixture mới.");
  const o=await checkout(b,[{id:highPriceSku.id,quantity:1}]);
  for(const status of ["confirmed","shipping","completed"])await post(admin,"order-status",{id:o.oid,status});
  const r=ok(await call(b,"shopping-loyalty"),"shopping-loyalty");
  check(+r.eligible===1000000&&+r.points===100&&r.tiers[r.rank].name==="Bạc","Điểm, chi tiêu đủ điều kiện hoặc hạng sai.");
  return "Chi tiêu đủ điều kiện 1.000.000đ, 100 điểm, hạng Bạc.";
 });
 await tc(91,"API",async()=>{getFixture();need(orderTwo,"Thiếu đơn QA.");const tr=(await order(a,orderTwo.oid)).tracking;need(tr,"Thiếu vận đơn.");deny(await call(admin,"admin-tracking",{},{id:orderTwo.oid,revision:+tr.revision,carrier:"QA Carrier",tracking_code:tag+"-CLOSED"}),[409],"Sửa vận đơn completed");check((await order(a,orderTwo.oid)).tracking.tracking_code===tr.tracking_code,"Đơn completed vẫn đổi vận đơn.");return "Đơn completed từ chối cập nhật (409); mã cũ không đổi."});
 await tc(72,"API",async()=>{
  getFixture();need(orderOne,"Thiếu đơn QA.");const t=await post(a,"support-create",{subject:tag+" QA",category:"order",message:"QA create",order_id:orderOne.oid},201);
  const ticket=+t.id;await post(admin,"support-reply",{id:ticket,message:"QA reply"});await post(a,"support-reply",{id:ticket,message:"QA followup"});
  const d=ok(await call(a,"support-detail",{id:ticket}),"support-detail");const thread=d.ticket||d;
  check(thread.messages?.length===3&&thread.messages[1].message==="QA reply"&&thread.messages[2].message==="QA followup","Ticket không chứa đúng phản hồi.");
  return "Ticket QA có ba tin nhắn theo thứ tự, Admin và khách phản hồi được.";
 });
 await tc(78,"API",async()=>{const x=getFixture();need(orderOne,"Chưa có đơn với SKU QA.");deny(await call(admin,"delete-product",{},{id:x.id}),[409],"Xóa SKU đã có đơn");await post(admin,"archive-product",{id:x.id});deny(await call(guest,"product",{id:x.id}),[404],"SKU ẩn");check((await order(a,orderOne.oid)).items.length>0,"Ẩn SKU làm mất lịch sử.");return "Xóa SKU đã có đơn 409; ẩn khỏi catalog, lịch sử đơn còn.";});
}

const ent=(data)=>post(admin,"admin-enterprise",data);
const hexKey=()=>randomBytes(16).toString("hex");
async function detailPurchase(pid){return ok(await call(admin,"admin-enterprise",{section:"purchase",id:pid}),"chi tiết phiếu");}
let supplier=null,warehouseSku=null,purchaseId=null,receiptPayload=null;
async function purchase(items){need(supplier,"Thiếu nhà cung cấp QA.");const p=await ent({op:"purchase-create",supplier_id:supplier.id,request_key:hexKey(),note:tag,items});check(+p.id>0,"Thiếu ID phiếu.");return +p.id;}
async function warehouseTests(){
 await tc(81,"API",async()=>{
  adminRequired();const data={op:"supplier-save",code:tag+"-NCC",name:tag+" NCC",active:1,phone:"",email:"",note:"QA"};
  const r=await ent({...data,id:0});supplier={id:+r.id,...data};check(supplier.id>0,"Không tạo NCC.");
  const lookup=async()=>{const l=ok(await call(admin,"admin-enterprise",{section:"suppliers",q:data.code}),"NCC").rows;return l.find(x=>+x.id===supplier.id);};
  let s=await lookup();check(s?.name===data.name,"NCC không đọc lại được.");
  await ent({...data,id:supplier.id,revision:+s.revision,name:tag+" NCC EDIT",active:0});s=await lookup();check(s.name===tag+" NCC EDIT"&&+s.active===0,"Sửa/vô hiệu hóa NCC không đúng.");
  const choices=ok(await call(admin,"admin-enterprise",{section:"supplier-options"}),"NCC options").rows;
  check(!choices.some(x=>+x.id===supplier.id),"NCC inactive vẫn được chọn.");
  await ent({...data,id:supplier.id,revision:+s.revision,active:1});return "Tạo, sửa, vô hiệu hóa NCC; danh sách lựa chọn bỏ NCC inactive. Đã bật lại NCC QA để kiểm nhập kho.";
 });
 await tc(82,"API",async()=>{
  adminRequired();need(supplier,"Thiếu NCC QA.");warehouseSku=await createSku("WAREHOUSE",160000,10);
  purchaseId=await purchase([{id:warehouseSku.id,quantity:5,unit_cost:100000}]);
  const d=await detailPurchase(purchaseId);check(d.purchase.status==="draft"&&+d.purchase.total===500000&&+d.items[0].remaining===5&&+(await adminProduct(warehouseSku)).stock===10,"Phiếu mới sai tổng, trạng thái hoặc tồn.");
  return "Phiếu "+purchaseId+": draft, 500.000đ, còn 5; tồn 10 chưa tăng.";
 });
 await tc(83,"API",async()=>{
  adminRequired();need(supplier&&warehouseSku,"Thiếu NCC/SKU QA.");
  const p={id:warehouseSku.id,quantity:1,unit_cost:100000};
  for(const items of [[],[p,p],[{...p,quantity:0}],[{...p,quantity:100001}],[{...p,unit_cost:-1}]])
   deny(await call(admin,"admin-enterprise",{},{op:"purchase-create",supplier_id:supplier.id,request_key:hexKey(),note:tag,items}),[422],"Phiếu sai");
  check(+(await adminProduct(warehouseSku)).stock===10,"Phiếu sai làm đổi tồn.");return "5 bộ dữ liệu sai bị từ chối; tồn không đổi.";
 });
 await tc(85,"API",async()=>{
  adminRequired();need(purchaseId&&warehouseSku,"Thiếu phiếu QA.");
  receiptPayload={op:"receive-part",id:purchaseId,request_key:hexKey(),items:[{id:warehouseSku.id,quantity:2}]};
  const first=await ent(receiptPayload),second=await ent(receiptPayload);
  const d=await detailPurchase(purchaseId);
  check(+first.receipt_id===+second.receipt_id&&second.replayed===true&&+d.items[0].remaining===3&&+(await adminProduct(warehouseSku)).stock===12,"Đợt nhận lặp bị cộng thêm hoặc nhận sai.");
  return "Nhận 2 một lần, gửi cùng key replayed và receipt ID giống nhau, tồn 12; còn 3.";
 });
 await tc(86,"API",async()=>{
  adminRequired();need(purchaseId&&warehouseSku&&receiptPayload,"Chưa nhập 2/5.");
  const before=await detailPurchase(purchaseId);need(+before.items[0].remaining===3,"Cần còn đúng 3.");
  deny(await call(admin,"admin-enterprise",{},{op:"receive-part",id:purchaseId,request_key:hexKey(),items:[{id:warehouseSku.id,quantity:4}]}),[409],"Nhận quá");
  const after=await detailPurchase(purchaseId);check(+after.items[0].remaining===3&&after.receipts.length===before.receipts.length&&+(await adminProduct(warehouseSku)).stock===12,"Nhận quá làm đổi phiếu hoặc kho.");return "Nhận 4 khi còn 3: HTTP 409; lịch sử, tồn 12, còn 3 giữ nguyên.";
 });
 await tc(84,"API",async()=>{
  adminRequired();need(purchaseId&&warehouseSku,"Thiếu phiếu QA.");
  let d=await detailPurchase(purchaseId);need(+d.items[0].received===2&&+d.items[0].remaining===3,"Cần đã nhận 2/5 từ TC-085.");
  check(d.purchase.status==="draft"&&+(await adminProduct(warehouseSku)).stock===12,"Trạng thái sau đợt 1 không đúng.");
  await ent({op:"receive-part",id:purchaseId,request_key:hexKey(),items:[{id:warehouseSku.id,quantity:3}]});
  d=await detailPurchase(purchaseId);check(d.purchase.status==="received"&&+d.items[0].remaining===0&&+d.items[0].received===5&&+(await adminProduct(warehouseSku)).stock===15,"Nhận đủ không đóng phiếu hoặc cộng tồn sai.");
  return "Đợt 1: tồn 12, còn 3/draft; đợt 2: tồn 15, còn 0/received.";
 });
 await tc(87,"API",async()=>{
  adminRequired();need(warehouseSku&&supplier,"Thiếu NCC/SKU QA.");
  const x=await createSku("ROLLBACK",100000,3);
  const p=await purchase([{id:warehouseSku.id,quantity:2,unit_cost:1},{id:x.id,quantity:2,unit_cost:1}]);
  const a0=+(await adminProduct(warehouseSku)).stock,b0=+(await adminProduct(x)).stock;
  deny(await call(admin,"admin-enterprise",{},{op:"receive-part",id:p,request_key:hexKey(),items:[{id:warehouseSku.id,quantity:1},{id:x.id,quantity:3}]}),[409],"Đợt có một dòng vượt");
  check(+(await adminProduct(warehouseSku)).stock===a0&&+(await adminProduct(x)).stock===b0&&!(await detailPurchase(p)).receipts.length,"Rollback không giữ nguyên cả hai SKU.");
  await ent({op:"cancel",id:p});return "Một SKU vượt số lượng, cả hai tồn giữ nguyên, không có receipt. Hủy phiếu QA sau test.";
 });
 await tc(88,"API",async()=>{
  adminRequired();need(supplier&&warehouseSku,"Thiếu NCC/SKU QA.");
  const lines=[{id:warehouseSku.id,quantity:2,unit_cost:1}],stock=+(await adminProduct(warehouseSku)).stock;
  const p=await purchase(lines);await ent({op:"cancel",id:p});
  check((await detailPurchase(p)).purchase.status==="cancelled"&&+(await adminProduct(warehouseSku)).stock===stock,"Hủy phiếu chưa nhận làm thay tồn.");
  const q=await purchase(lines);await ent({op:"receive-part",id:q,request_key:hexKey(),items:[{id:warehouseSku.id,quantity:1}]});
  deny(await call(admin,"admin-enterprise",{},{op:"cancel",id:q}),[409],"Hủy phiếu đã nhận một phần");
  return "Phiếu chưa nhận hủy được, tồn không đổi; phiếu đã nhận 1/2 bị từ chối hủy.";
 });
 await tc(89,"HTTP",async()=>{
  adminRequired();need(purchaseId&&warehouseSku,"Chưa tạo phiếu và receipt QA.");
  // Export endpoint is read-only; only check that the QA SKU appears, never persist the CSV contents.
  const csv=await admin.req.get(url("api.php",{action:"admin-warehouse-export"}),{maxRedirects:0,timeout:20000});
  check(csv.status()===200&&(await csv.text()).includes(warehouseSku.sku),"CSV không chứa SKU đợt QA.");
  return "CSV chứa SKU đợt nhập QA; chưa đối chiếu phiếu cũ V28.";
 },true);
}

function stats(rows){const out={Pass:0,Fail:0,Blocked:0,"Not Run":0,partialPass:0};for(const r of rows){out[r.status]++;if(r.observed==="Pass"&&r.coverage==="Partial")out.partialPass++;}return out;}
function csvField(x){let s=String(x??"");if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}
function htmlEscape(x){return String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function saveReport(){
 const list=[...results.values()];
 meta.finishedAt=new Date().toISOString();const summary=stats(list);const report={meta,summary,results:list};
 await fs.writeFile(path.join(output,"ket_qua.json"),JSON.stringify(report,null,2),"utf8");
 const fields=["id","module","name","priority","status","observed","coverage","method","evidence","durationMs","executedAt"];
 const csv=[fields.map(csvField).join(","),...list.map(r=>fields.map(k=>csvField(r[k])).join(","))].join("\r\n");
 await fs.writeFile(path.join(output,"ket_qua.csv"),"\ufeff"+csv,"utf8");
 const esc=htmlEscape;
 const parts=['<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Kiểm thử SRCWEB V29</title><style>body{font:15px system-ui,Arial;color:#203745;margin:36px;background:#f7fafc}h1{margin-bottom:6px}p{line-height:1.5}.cards{display:flex;gap:12px;flex-wrap:wrap;margin:20px 0}.card{background:white;padding:18px 24px;border:1px solid #d5e0e7;border-radius:10px;min-width:110px}.card b{display:block;font-size:26px;margin-top:6px}table{width:100%;border-collapse:collapse;background:white;font-size:13px}th,td{padding:10px;text-align:left;vertical-align:top;line-height:1.45;border-bottom:1px solid #e3e9ed}th{background:#233b50;color:white;position:sticky;top:0}.Pass{color:#166534;font-weight:bold}.Fail{color:#b91c1c;font-weight:bold}.Blocked{color:#a16207;font-weight:bold}.NotRun{color:#657581}code{background:#eaf0f5;padding:2px 5px}small{display:block;color:#506172}td:first-child{white-space:nowrap}tr:nth-child(even){background:#f5f8fa}</style></head><body><h1>Báo cáo kiểm thử SRCWEB V29</h1>',
 '<p>'+esc(meta.website||"Chưa cấu hình URL")+'<br>Chế độ: '+esc(meta.mode)+' | '+esc(meta.startedAt)+' | '+esc(meta.browser||"Không có browser")+'</p><div class="cards">'];
 for(const [k,v] of Object.entries(summary))parts.push('<div class="card">'+esc(k==="partialPass"?"Đạt một phần":k)+'<b>'+v+'</b></div>');
 parts.push('</div><p><strong>Diễn giải:</strong> Pass chỉ ghi khi kiểm tra tự động đáp ứng phạm vi ca. Not Run + observed=Pass + Partial là đã đạt một phần, không tính Pass toàn ca. Blocked nghĩa là thiếu điều kiện; Fail là kiểm tra không đạt hoặc lỗi thực thi cần xem lại. Dữ liệu thử khác với dữ liệu thật.</p>');
 if(meta.fixtureTag)parts.push('<p>Mã dữ liệu sinh ra: <code>'+esc(meta.fixtureTag)+'</code>. Các bản ghi QA có thể còn trong database thử nghiệm; không chạy trên DB thật.</p>');
 if(meta.limitations.length)parts.push('<p>Vướng mắc: '+esc(meta.limitations.join(" / "))+'</p>');
 parts.push('<table><thead><tr><th>Mã</th><th>Phân hệ / ca</th><th>Trạng thái</th><th>Quan sát</th><th>Phạm vi</th><th>Phương pháp</th><th>Bằng chứng</th><th>ms</th></tr></thead><tbody>');
 for(const r of list)parts.push('<tr><td>'+esc(r.id)+'</td><td><strong>'+esc(r.name)+'</strong><small>'+esc(r.module)+' / '+esc(r.priority)+'</small></td><td class="'+esc(r.status.replaceAll(" ",""))+'">'+esc(r.status)+'</td><td>'+esc(r.observed)+'</td><td>'+esc(r.coverage)+'</td><td>'+esc(r.method||"—")+'</td><td>'+esc(r.evidence)+'</td><td>'+r.durationMs+'</td></tr>');
 parts.push('</tbody></table></body></html>');
 await fs.writeFile(path.join(output,"bao_cao.html"),parts.join(""),"utf8");
 console.log("\nKẾT QUẢ:",JSON.stringify(summary),"\nThư mục:",output,"\nGửi ket_qua.json về ChatGPT để cập nhật Excel. Mở bao_cao.html để xem.");
 return summary;
}

let finalSummary;
try{
 console.log("\n=== SRCWEB V29 | KIỂM THỬ LOCALHOST ===\n");
 console.log("Chỉ chạy trên localhost. Mặc định không tạo đơn/tài khoản/sản phẩm. Không mở internet hoặc lưu mật khẩu.");
 const raw=process.env.QA_URL||(await ask("URL website localhost (ví dụ http://localhost/srcweb/website/): ","http://localhost/"));
 base=validateBase(raw);meta.website=base.href;
 const sourceRaw=process.env.QA_SOURCE_DIR||(await ask("Thư mục website bản SAO chứa deploy/ (Enter để bỏ 13 script nguồn): "));
 const src=sourceRaw.replace(/^"|"$/g,"");
 const guess=process.platform==="win32"&&fsSync.existsSync("C:\\xampp\\php\\php.exe")?"C:\\xampp\\php\\php.exe":"php";
 const php=process.env.QA_PHP||(src?await ask("Đường dẫn PHP CLI ["+guess+"]: ",guess):guess);
 if(src)await nativeTests(path.resolve(src),php.replace(/^"|"$/g,""));
 if(process.env.QA_MODE==="test")writeMode=process.env.QA_CONFIRM_ISOLATED==="TEST-DB";
 else writeMode=(await ask("Có DB RIÊNG, không dữ liệu thật? Nhập TEST-DB để cho phép ghi dữ liệu (Enter = chỉ đọc): ")).toUpperCase()==="TEST-DB";
 meta.mode=writeMode?"isolated-test-db":"read-only";
 if(writeMode){meta.fixtureTag=tag;console.log("Chỉ dùng tài khoản/đơn/SKU QA. Bản ghi thử có thể còn lại; bỏ database thử sau khi hoàn tất. Không thanh toán online và không gửi SMTP.");}
 guest=await newClient();
 try{
  const s=await session(guest);check(s.user===null&&typeof s.csrf==="string"&&s.csrf.length>0,"API session không đúng schema SRCWEB hoặc phiên không sạch.");
  need(!s.maintenance,"Website đang bảo trì.");
 }catch(e){
  await tc(19,"API preflight",async()=>{throw new Blocked("Không kết nối đúng API SRCWEB: "+safeError(e)+" Kiểm tra URL và Apache/MySQL.");},true);
  throw new Blocked("Preflight thất bại; không gửi thêm request tới địa chỉ chưa xác minh.");
 }
 try{
  if(process.env.QA_SKIP_BROWSER!=="1"){
   browser=await launch(process.env.QA_HEADLESS==="1");
   const c=await newBrowserContext();page=await c.newPage();
  }
 }catch(e){meta.limitations.push(safeError(e));}
 await publicTests();
 if(writeMode){
  await customerTests();
  try{await loginAdmin();}catch(e){meta.limitations.push("Đăng nhập Admin: "+safeError(e));}
  await adminProductTests();await orderTests();await warehouseTests();
 }else{
  meta.limitations.push("Chế độ chỉ đọc: không thực thi kịch bản cần tạo/sửa dữ liệu.");
 }
}catch(e){meta.limitations.push("Runner: "+safeError(e));console.log("Dừng sớm:",safeError(e));}
finally{
 if(rl)rl.close();
 if(browser)await browser.close().catch(()=>{});
 for(const c of clients)if(c.owned)await c.req.dispose().catch(()=>{});
 finalSummary=await saveReport();
}
process.exitCode=finalSummary.Fail>0?2:(finalSummary.Pass===0&&finalSummary.Blocked>0?3:0);
