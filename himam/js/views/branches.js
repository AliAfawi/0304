import { el, table, modal, field, input, select, toast, confirmBox } from "../ui.js";
import { S, isAdmin, canEdit, myBranches, refresh } from "../app.js";
import { getAll, create, patch, remove } from "../fire.js";
import { REGIONS, DAYS } from "../config.js";

function form(b = {}) {
  const f = {
    town: input("f_town", { value: b.town || "" }),
    region: select("f_region", REGIONS, b.region),
    regionHead: input("f_rh", { value: b.regionHead || "" }),
    guide: input("f_guide", { value: b.guide || "" }),
    guidePhone: input("f_gp", { value: b.guidePhone || "", inputmode: "numeric", placeholder: "05XXXXXXXX" }),
    guideEmail: input("f_ge", { value: b.guideEmail || "", type: "email" }),
    venue: input("f_venue", { value: b.venue || "" }),
    townLead: input("f_tl", { value: b.townLead || "" }),
    townLeadPhone: input("f_tlp", { value: b.townLeadPhone || "", inputmode: "numeric" }),
    day: select("f_day", ["", ...DAYS], b.day),
    time: input("f_time", { value: b.time || "", placeholder: "بعد المغرب / 19:00" }),
    shirt: select("f_shirt", ["", "S", "M", "L", "XL", "2XL"], b.shirt),
    active: select("f_active", [["true", "فعّال"], ["false", "مغلق"]], String(b.active !== false))
  };
  const body = el("div", {},
    el("div", { class: "grid g2" },
      field("البلدة", f.town, true), field("المنطقة", f.region, true),
      field("مركز المنطقة", f.regionHead), field("اسم المرشد", f.guide, true),
      field("هاتف المرشد", f.guidePhone), field("بريد المرشد", f.guideEmail),
      field("مكان اللقاء", f.venue), field("مدير الحركة في البلدة", f.townLead),
      field("هاتف مدير البلدة", f.townLeadPhone), field("يوم اللقاء", f.day),
      field("ساعة اللقاء", f.time), field("مقاس اللباس", f.shirt),
      field("الحالة", f.active)));
  const read = () => {
    const o = {}; for (const [k, n] of Object.entries(f)) o[k] = n.value.trim();
    o.active = o.active === "true";
    for (const k of ["guidePhone", "townLeadPhone"]) o[k] = o[k].replace(/\D/g, "");
    return o;
  };
  return { body, read, ok: () => f.town.value.trim() && f.guide.value.trim() };
}

export default {
  title: "الفروع",
  sub: "إدارة فروع الحركة",
  async render({ actions }) {
    const all = await getAll("branches").catch(() => []);
    const list = myBranches(all);

    if (isAdmin()) actions.append(el("button", {
      class: "btn gold", onclick: () => {
        const F = form();
        modal({ title: "إضافة فرع", wide: true, body: F.body, actions: [
          { label: "حفظ", run: async c => {
              if (!F.ok()) return toast("البلدة واسم المرشد مطلوبان", "err");
              await create("branches", F.read()); c(); toast("أُضيف الفرع", "ok"); refresh(); } },
          { label: "إلغاء", kind: "ghost", run: c => c() } ] });
      } }, "+ فرع جديد"));

    const open = b => {
      const can = isAdmin() || (S.me.role === "region" && b.region === S.me.region);
      const F = can ? form(b) : null;
      const info = el("div", { class: "grid g2" },
        ...[["المنطقة", b.region], ["مركز المنطقة", b.regionHead], ["المرشد", b.guide],
            ["هاتف المرشد", b.guidePhone], ["البريد", b.guideEmail], ["مكان اللقاء", b.venue],
            ["مدير البلدة", b.townLead], ["هاتفه", b.townLeadPhone],
            ["اليوم", b.day], ["الساعة", b.time], ["اللباس", b.shirt]]
          .map(([k, v]) => el("div", {}, el("div", { class: "xs muted" }, k),
                                          el("div", { style: "font-weight:600" }, v || "—"))));
      const extra = (b.guides || []).slice(1);
      const extraBox = extra.length ? el("div", { class: "note info mt" },
        "مرشدون آخرون في هذا الفرع: " + extra.map(g => g.name + (g.phone ? ` (${g.phone})` : "")).join("، ")) : null;
      const bodyNode = el("div", {}, can ? F.body : info, ...(extraBox ? [extraBox] : []));
      modal({ title: b.town, wide: true, body: bodyNode,
        actions: can ? [
          { label: "حفظ", run: async c => { await patch("branches", b.id, F.read()); c(); toast("حُفظ", "ok"); refresh(); } },
          { label: "الطلاب", kind: "ghost", run: c => { c(); location.hash = "#students/" + b.id; } },
          ...(isAdmin() ? [{ label: "حذف", kind: "danger", run: c => { c();
              confirmBox(`حذف فرع «${b.town}»؟ لن تُحذف بيانات الطلاب.`,
                async () => { await remove("branches", b.id); toast("حُذف الفرع", "ok"); refresh(); }, "حذف"); } }] : []),
          { label: "إغلاق", kind: "ghost", run: c => c() }
        ] : [{ label: "الطلاب", run: c => { c(); location.hash = "#students/" + b.id; } },
             { label: "إغلاق", kind: "ghost", run: c => c() }] });
    };

    const search = input("q", { placeholder: "بحث بالبلدة أو المرشد…" });
    const host = el("div", {});
    const draw = () => {
      const q = search.value.trim();
      const rows = q ? list.filter(b => (b.town + " " + b.region + " " + (b.guides || []).map(g => g.name).join(" ") + " " + (b.guide || "")).includes(q)) : list;
      host.innerHTML = "";
      host.append(table([
        { key: "town", label: "البلدة" },
        { key: "region", label: "المنطقة" },
        { label: "المرشد", wrap: true, fmt: b => (b.guides?.length > 1)
            ? el("span", {}, b.guide + " ", el("span", { class: "tag" }, "+" + (b.guides.length - 1)))
            : (b.guide || "—") },
        { key: "venue", label: "مكان اللقاء", wrap: true },
        { key: "day", label: "اليوم" },
        { key: "time", label: "الساعة" },
        { label: "الحالة", fmt: b => el("span", { class: "tag " + (b.active === false ? "red" : "") },
            b.active === false ? "مغلق" : "فعّال") }
      ], rows, { onRow: open, empty: "لا توجد فروع مطابقة" }));
    };
    search.addEventListener("input", draw); draw();

    return el("div", {},
      el("div", { class: "card" }, el("div", { class: "row" },
        el("div", { class: "grow" }, search),
        el("span", { class: "tag navy" }, `${list.length} فرع`))),
      host);
  }
};
