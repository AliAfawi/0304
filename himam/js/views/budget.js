import { el, table, select, input, toast, kpi } from "../ui.js";
import { S, isAdmin, myBranches, refresh } from "../app.js";
import { getAll, put } from "../fire.js";
import { APP } from "../config.js";

const MONTHS = ["01","02","03","04","05","06","07","08","09","10","11","12"];
const MN = { "01":"كانون الثاني","02":"شباط","03":"آذار","04":"نيسان","05":"أيار","06":"حزيران",
             "07":"تموز","08":"آب","09":"أيلول","10":"تشرين الأول","11":"تشرين الثاني","12":"كانون الأول" };
const STATUS = [["pending","لم يستلم"],["received","استلم"],["spent","أُنفق"],["saved","بالتوفير"],["none","لا ميزانية"]];
const TAG = { pending:"red", received:"navy", spent:"", saved:"gold", none:"grey" };

export default {
  title: "الميزانية",
  sub: "متابعة شهرية لميزانيات الفروع",
  async render() {
    const [allB, recs] = await Promise.all([getAll("branches").catch(() => []), getAll("budget").catch(() => [])]);
    const branches = myBranches(allB).filter(b => b.active !== false);
    if (!branches.length) return el("div", { class: "note warn" }, "لا توجد فروع متاحة لك.");

    const now = new Date();
    const fY = select("by", [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1], now.getFullYear());
    const fM = select("bm", MONTHS.map(m => [m, MN[m]]), String(now.getMonth() + 1).padStart(2, "0"));
    const host = el("div", {});

    const draw = () => {
      const key = `${fY.value}-${fM.value}`;
      const byBranch = Object.fromEntries(recs.filter(r => r.month === key).map(r => [r.branchId, r]));
      const total = branches.reduce((a, b) => a + (byBranch[b.id]?.allocated ?? APP.budgetDefault), 0);
      const done  = branches.filter(b => ["received","spent","saved"].includes(byBranch[b.id]?.status)).length;

      const rows = branches.map(b => {
        const r = byBranch[b.id] || {};
        const al = input("a_" + b.id, { value: r.allocated ?? APP.budgetDefault, inputmode: "numeric", style: "width:100px" });
        const st = select("s_" + b.id, STATUS, r.status || "pending", { style: "width:140px" });
        const nt = input("n_" + b.id, { value: r.note || "", placeholder: "على ماذا أُنفق؟" });
        const can = isAdmin() || S.me.role === "region" || b.id === S.me.branchId;
        [al, st, nt].forEach(n => { if (!can) n.disabled = true; });
        const save = el("button", { class: "btn sm", disabled: !can || undefined, onclick: async e => {
          e.target.disabled = true;
          await put("budget", `${b.id}_${key}`, { branchId: b.id, month: key,
            allocated: Number(al.value) || 0, status: st.value, note: nt.value.trim(),
            by: S.me.name || S.user.email });
          e.target.disabled = false; toast(`حُفظ — ${b.town}`, "ok"); }, }, "حفظ");
        return el("tr", {},
          el("td", {}, b.town), el("td", {}, b.region || "—"), el("td", {}, al),
          el("td", {}, st), el("td", { class: "wrap" }, nt), el("td", {}, save));
      });

      host.innerHTML = "";
      host.append(
        el("div", { class: "grid g4 mb" },
          kpi(branches.length, "فروع", "navy"),
          kpi(total.toLocaleString("ar-EG") + " ₪", "إجمالي المخصّص", "gold"),
          kpi(done, "استلمت/أنفقت"),
          kpi(branches.length - done, "لم تستلم", "red")),
        el("div", { class: "tbl-wrap" }, el("table", {},
          el("thead", {}, el("tr", {}, el("th", {}, "الفرع"), el("th", {}, "المنطقة"),
            el("th", {}, "المخصّص ₪"), el("th", {}, "الحالة"), el("th", { class: "wrap" }, "ملاحظة"), el("th", {}, ""))),
          el("tbody", {}, ...rows))));
    };
    [fY, fM].forEach(n => n.addEventListener("change", draw));
    draw();

    return el("div", {},
      el("div", { class: "card" }, el("div", { class: "row" },
        el("div", { style: "min-width:120px" }, fY),
        el("div", { style: "min-width:150px" }, fM),
        el("span", { class: "sm muted" }, `المخصّص الافتراضي ${APP.budgetDefault} ₪ لكل فرع شهرياً`))),
      host);
  }
};
