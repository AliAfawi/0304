import { el, kpi, table, toast } from "../ui.js";
import { S, isAdmin, myBranches, loadStatic } from "../app.js";
import { getAll } from "../fire.js";
import { weekOfPlan } from "./pack.js";

export default {
  title: "لوحة القيادة",
  sub: "نظرة عامة على الحركة",
  async render() {
    const [branchesAll, students, plan] = await Promise.all([
      getAll("branches").catch(() => []),
      getAll("students").catch(() => []),
      loadStatic("plan")
    ]);
    const branches = myBranches(branchesAll);
    const ids = new Set(branches.map(b => b.id));
    const mine = students.filter(s => ids.has(s.branchId));
    const active = branches.filter(b => b.active !== false);

    if (!branchesAll.length) {
      return el("div", {},
        el("div", { class: "note warn" },
          "قاعدة البيانات فارغة. " + (isAdmin()
            ? "انتقل إلى «الإعدادات والاستيراد» لرفع بيانات الفروع والطلاب."
            : "تواصل مع المدير العام لإضافة فرعك.")),
        isAdmin() ? el("a", { class: "btn gold", href: "#settings" }, "الذهاب إلى الاستيراد") : null);
    }

    const byRegion = {};
    for (const b of branches) (byRegion[b.region || "غير محدد"] ??= []).push(b);
    const byGrade = {};
    for (const s of mine) if (s.grade) byGrade[s.grade] = (byGrade[s.grade] || 0) + 1;

    const wk = weekOfPlan(plan);

    return el("div", {},
      el("div", { class: "grid g4 mb" },
        kpi(active.length, "فرع فعّال", "navy"),
        kpi(mine.length, "طالب مسجّل"),
        kpi(Object.keys(byRegion).length, "مناطق", "gold"),
        kpi(wk ? `${wk.week}/36` : "—", "أسبوع الخطة", "gold")),

      wk ? el("div", { class: "card" },
        el("h3", {}, "🗓 لقاء هذا الأسبوع"),
        el("div", { class: "row between" },
          el("div", {},
            el("div", { style: "font-size:19px;font-weight:800;color:var(--navy)" }, wk.title),
            el("div", { class: "sm muted" }, `المحور: ${wk.unit} — الأسبوع ${wk.week} من 36`)),
          el("a", { class: "btn gold", href: "#pack" }, "فتح حقيبة المرشد"))) : null,

      el("div", { class: "grid g2" },
        el("div", { class: "card" },
          el("h3", {}, "📍 الفروع حسب المنطقة"),
          table(
            [{ key: "r", label: "المنطقة" }, { key: "n", label: "الفروع" }, { key: "s", label: "الطلاب" }],
            Object.entries(byRegion).map(([r, bs]) => ({
              r, n: bs.length,
              s: mine.filter(x => bs.some(b => b.id === x.branchId)).length
            })))),

        el("div", { class: "card" },
          el("h3", {}, "🎓 الطلاب حسب الصف"),
          Object.keys(byGrade).length
            ? table([{ key: "g", label: "الصف" }, { key: "n", label: "العدد" }],
                Object.entries(byGrade).sort((a, b) => a[0] - b[0])
                  .map(([g, n]) => ({ g: `الصف ${g}`, n })))
            : el("p", { class: "muted" }, "لم تُسجَّل الصفوف بعد."))),

      el("div", { class: "card" },
        el("h3", {}, "🏷 فروعي"),
        table([
          { key: "town", label: "البلدة" },
          { key: "region", label: "المنطقة" },
          { key: "guide", label: "المرشد", wrap: true },
          { key: "day", label: "اليوم" },
          { key: "time", label: "الساعة" },
          { label: "الطلاب", fmt: b => mine.filter(s => s.branchId === b.id).length },
          { label: "الحالة", fmt: b => el("span", { class: "tag " + (b.active === false ? "red" : "") },
              b.active === false ? "مغلق" : "فعّال") }
        ], branches, { onRow: b => (location.hash = "#students/" + b.id) })));
  }
};
