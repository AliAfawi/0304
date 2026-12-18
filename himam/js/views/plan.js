import { el, table, select, toast, fmtDate } from "../ui.js";
import { S, isAdmin, loadStatic, myBranches } from "../app.js";
import { getAll, put, getOne } from "../fire.js";
import { seasonStart, weekOfPlan } from "./pack.js";

export default {
  title: "التخطيط",
  sub: "الخطة السنوية والشهرية للقاءات",
  async render({ actions }) {
    const [plan, cur, bank, allB] = await Promise.all([
      loadStatic("plan"), loadStatic("curriculum"), loadStatic("bank"), getAll("branches").catch(() => [])]);
    const branches = myBranches(allB);
    const now = weekOfPlan(plan);
    const start = seasonStart();

    /* نطاق الخطة: عامة للجميع أو خاصة بمنطقة */
    const scopes = [["global", "خطة موحّدة لكل الفروع"],
      ...(isAdmin() ? ["المركز", "الشمال", "الجنوب"].map(r => ["region:" + r, "خطة منطقة " + r])
        : S.me.role === "region" ? [["region:" + S.me.region, "خطة منطقة " + S.me.region]] : [])];
    const fScope = select("ps", scopes, "global");

    const dateOf = w => {
      const d = new Date(start); d.setDate(d.getDate() + (w - 1) * 7);
      return d.toISOString().slice(0, 10);
    };
    const refName = w => w.type === "lesson"
      ? (cur.lessons.find(l => l.id === w.ref)?.title || w.ref)
      : w.type === "activity" ? (bank.activities.find(a => a.no === w.ref)?.title || "فعالية " + w.ref)
      : "لقاء خاص";

    const host = el("div", {});
    const draw = async () => {
      const key = fScope.value;
      const saved = (await getOne("plans", key).catch(() => null))?.weeks || {};
      const rows = plan.weeks.map(w => ({ ...w, ...(saved[w.week] || {}) }));

      const months = {};
      for (const w of rows) {
        const m = dateOf(w.week).slice(0, 7);
        (months[m] ??= []).push(w);
      }

      host.innerHTML = "";
      host.append(el("div", { class: "note info" },
        `الأسبوع الحالي: ${now.week} — ${now.title}. بداية السنة الحركية: ${fmtDate(start.toISOString().slice(0,10))}.`));

      for (const [m, ws] of Object.entries(months)) {
        const d = new Date(m + "-01");
        host.append(el("div", { class: "card" },
          el("h3", {}, "📅 " + d.toLocaleDateString("ar", { month: "long", year: "numeric" })),
          table([
            { label: "أسبوع", fmt: w => w.week },
            { label: "التاريخ", fmt: w => fmtDate(dateOf(w.week)) },
            { key: "title", label: "عنوان اللقاء", wrap: true },
            { label: "المصدر", fmt: w => el("span", { class: "tag " + (w.type === "lesson" ? "gold" : w.type === "activity" ? "" : "grey") }, refName(w)) },
            { key: "unit", label: "المحور", wrap: true },
            { label: "", fmt: w => w.week === now.week ? el("span", { class: "tag navy" }, "الحالي") : "" }
          ], ws, { onRow: w => { location.hash = "#pack"; } })));
      }
    };
    fScope.addEventListener("change", draw);
    await draw();

    if (isAdmin()) actions.append(el("button", { class: "btn ghost", onclick: async () => {
      await put("plans", fScope.value, { weeks: {}, by: S.me.name });
      toast("أُعيدت الخطة إلى الافتراضي", "ok"); draw();
    } }, "إعادة ضبط"));

    return el("div", {},
      el("div", { class: "card" }, el("div", { class: "row" },
        el("div", { style: "min-width:230px" }, fScope),
        el("span", { class: "tag gold" }, `${plan.weeks.length} أسبوعاً`),
        el("span", { class: "tag navy" }, `${plan.units.length} محاور`))),
      host);
  }
};
