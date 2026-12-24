import {api,escapeText as e,formatMoney} from "../../dung-chung/js/core.js?v=29";
export default async function render(ctx){
 const panel=ctx.root;
 const t=ctx.t||((vi)=>vi);
 const r=await api("shopping-loyalty");if(ctx.signal?.aborted)return;
 const rank=r.tiers[r.rank],next=r.next;
 const enRanks=["Member","Silver","Gold","Diamond"];
 const rankLabel=(x,i)=>t(x.name,enRanks[i]||x.name);
 panel.innerHTML=`<section class="s27-loyalty"><div class="s27-loyalty-head"><p>${t("Hạng hiện tại","Current tier")}</p><h2>${e(rankLabel(rank,r.rank))}</h2><strong>${Number(r.points).toLocaleString("vi-VN")} ${t("điểm","points")}</strong><small>${t("Điểm tính từ đơn đã hoàn thành","Points from completed orders")}</small></div><div class="s27-loyalty-details"><p>${t("Chi tiêu đủ điều kiện","Eligible spend")}: <strong>${formatMoney(r.eligible)}</strong></p><p>${t("Đơn đủ điều kiện","Eligible orders")}: <strong>${Number(r.orders)}</strong></p>${next===null?"":`<progress max="${Number(next)}" value="${Number(r.points)}"></progress><p>${t("Còn","Remaining")} ${Math.max(0,next-r.points)} ${t("điểm đến hạng tiếp theo","points to next tier")}</p>`}</div><div class="s27-tiers">${r.tiers.map((x,i)=>`<div class="${i===r.rank?"current":""}"><strong>${e(rankLabel(x,i))}</strong><small>${Number(x.min)}+ ${t("điểm","points")}</small></div>`).join("")}</div><p class="s27-hint">${t("10.000₫ chi tiêu đủ điều kiện = 1 điểm. Không tính phí vận chuyển, đơn hủy, đơn trả hàng đã giải quyết; khoản hoàn đã xác nhận được trừ. Điểm chỉ dùng xác định hạng, chưa quy đổi giảm giá hay tiền mặt.","10,000 VND eligible spend = 1 point. Excludes shipping, cancelled and resolved returned orders; confirmed refunds are deducted. Points indicate tier only and are not redeemable.")}</p></section>`;
}
