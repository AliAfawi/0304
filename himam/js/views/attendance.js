import { el, table, select, input, toast, kpi, todayISO, fmtDate } from "../ui.js";
import { S, myBranches, loadStatic } from "../app.js";
import { getAll, findWhere, put, where } from "../fire.js";
import { weekOfPlan } from "./pack.js";

export default {
  title: "الحضور",
  sub: "دفتر اليوميات الأسبوعي",
  async render() {
    const [allB, allS, plan] = await Promise.all([
      getAll("branches").catch(() => []), getAll("students").catch(() => []), loadStatic("plan")]);
    const branches = myBranches(allB);
    if (!branches.length) return el("div", { class: "note warn" }, "لا توجد فروع متاحة لك.");

    const fB   = select("ab", branches.map(b => [b.id, b.town]), S.me.branchId || branches[0].id);
    const fD   = input("ad", { type: "date", value: todayISO() });
    const host = el("div", {});

    const draw = async () => {
      const bid = fB.value, date = fD.value;
      if (!bid || !date) return;
      host.innerHTML = ""; host.append(el("div", { class: "note info" }, "جارٍ التحميل…"));
      const roster = allS.filter(s => s.branchId === bid && s.active !== false)
                         .sort((a, b) => a.name.localeCompare(b.name, "ar"));
      const recId = `${bid}_${date}`;
      const rec = (await findWhere("attendance", where("key", "==", recId)))[0] || { present: [], note: "" };
      const chosen = new Set(rec.present || []);
      const wk = weekOfPlan(plan, new Date(date));

      const counter = el("b", {}, String(chosen.size));
      const rows = roster.map(s => {
        const cb = el("input", { type: "checkbox", style: "width:20px;height:20px;cursor:pointer",
          checked: chosen.has(s.id) ? "" : null,
          onchange: e => { e.target.checked ? chosen.add(s.id) : chosen.delete(s.id);
                           counter.textContent = String(chosen.size); } });
        return el("tr", {},
          el("td", {}, cb), el("td", { class: "wrap" }, s.name),
          el("td", {}, s.grade ? "الصف " + s.grade : "—"),
          el("td", {}, s.parentPhone || "—"));
      });

      const note = input("anote", { value: rec.note || "", placeholder: "ملاحظات اللقاء…" });
      host.innerHTML = "";
      host.append(
        el("div", { class: "grid g4 mb" },
          kpi(roster.length, "مسجّلون", "navy"),
          el("div", { class: "kpi" }, counter, el("span", {}, "حاضرون")),
          kpi(wk ? `${wk.week}/36` : "—", "أسبوع الخطة", "gold"),
          kpi(fmtDate(date), "التاريخ")),
        wk ? el("div", { class: "note info" }, `موضوع اللقاء: ${wk.title} — ${wk.unit}`) : null,
        roster.length
          ? el("div", { class: "tbl-wrap" }, el("table", {},
              el("thead", {}, el("tr", {}, el("th", { style: "width:46px" }, "✓"),
                el("th", { class: "wrap" }, "الاسم"), el("th", {}, "الصف"), el("th", {}, "هاتف ولي الأمر"))),
              el("tbody", {}, ...rows)))
          : el("div", { class: "note warn" }, "لا يوجد طلاب في هذا الفرع."),
        el("div", { class: "card mt" }, el("h3", {}, "ملاحظات"), note,
          el("div", { class: "row mt" },
            el("button", { class: "btn gold", onclick: async e => {
                e.target.disabled = true;
                await put("attendance", recId, { key: recId, branchId: bid, date,
                  week: wk?.week || null, topic: wk?.title || "",
                  present: [...chosen], count: chosen.size, total: roster.length,
                  note: note.value.trim(), by: S.me.name || S.user.email });
                e.target.disabled = false; toast("حُفظ الحضور", "ok"); } }, "حفظ الحضور"),
            el("button", { class: "btn ghost", onclick: () => {
                roster.forEach(s => chosen.add(s.id));
                host.querySelectorAll('input[type=checkbox]').forEach(c => c.checked = true);
                counter.textContent = String(chosen.size); } }, "تحديد الكل"),
            el("button", { class: "btn ghost", onclick: () => {
                chosen.clear();
                host.querySelectorAll('input[type=checkbox]').forEach(c => c.checked = false);
                counter.textContent = "0"; } }, "إلغاء الكل"))));
    };
    fB.addEventListener("change", draw); fD.addEventListener("change", draw);
    await draw();

    return el("div", {},
      el("div", { class: "card" }, el("div", { class: "row" },
        el("div", { style: "min-width:170px" }, fB),
        el("div", { style: "min-width:160px" }, fD))),
      host);
  }
};
