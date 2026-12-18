import { el, table, modal, field, input, select, toast, confirmBox, mask, fmtDate } from "../ui.js";
import { S, isAdmin, myBranches, refresh } from "../app.js";
import { getAll, getOne, create, patch, remove, put } from "../fire.js";
import { GRADES } from "../config.js";

/* البيانات الحسّاسة (الهوية + الميلاد) في مجموعة منفصلة يقرأها المدير فقط */
const PRIV = "studentsPrivate";

function form(s = {}, branches, priv = {}) {
  const f = {
    name: input("s_name", { value: s.name || "" }),
    branchId: select("s_branch", branches.map(b => [b.id, b.town]), s.branchId),
    grade: select("s_grade", [["", "—"], ...GRADES.map(g => [g, "الصف " + g])], s.grade),
    parentPhone: input("s_pp", { value: s.parentPhone || "", inputmode: "numeric", placeholder: "05XXXXXXXX" }),
    phone: input("s_ph", { value: s.phone || "", inputmode: "numeric", placeholder: "05XXXXXXXX" }),
    note: input("s_note", { value: s.note || "" }),
    active: select("s_active", [["true", "فعّال"], ["false", "غير فعّال"]], String(s.active !== false))
  };
  const sens = isAdmin() ? {
    nid: input("s_nid", { value: priv.nid || "", inputmode: "numeric", maxlength: "9" }),
    dob: input("s_dob", { value: priv.dob || "", type: "date" })
  } : null;

  const body = el("div", {},
    el("div", { class: "grid g2" },
      field("اسم الطالب", f.name, true), field("الفرع", f.branchId, true),
      field("الصف", f.grade), field("هاتف ولي الأمر", f.parentPhone),
      field("هاتف الطالب", f.phone), field("الحالة", f.active)),
    field("ملاحظات", f.note),
    sens ? el("div", {},
      el("div", { class: "note warn" }, "🔒 بيانات حسّاسة — يراها المدير العام فقط"),
      el("div", { class: "grid g2" }, field("رقم الهوية", sens.nid), field("تاريخ الميلاد", sens.dob)))
      : null);

  const read = () => {
    const o = {};
    for (const [k, n] of Object.entries(f)) o[k] = n.value.trim();
    o.active = o.active === "true";
    o.grade = o.grade ? Number(o.grade) : null;
    o.parentPhone = o.parentPhone.replace(/\D/g, "");
    o.phone = o.phone.replace(/\D/g, "");
    return o;
  };
  const readPriv = () => sens ? { nid: sens.nid.value.replace(/\D/g, ""), dob: sens.dob.value } : null;
  return { body, read, readPriv, ok: () => f.name.value.trim() && f.branchId.value };
}

export default {
  title: "الطلاب",
  sub: "سجلّ طلاب الفروع",
  async render({ actions }) {
    const pre = (location.hash.split("/")[1]) || "";
    const [allB, allS] = await Promise.all([getAll("branches").catch(() => []), getAll("students").catch(() => [])]);
    const branches = myBranches(allB);
    const ids = new Set(branches.map(b => b.id));
    const mine = allS.filter(s => ids.has(s.branchId));
    const nameOf = id => branches.find(b => b.id === id)?.town || "—";

    if (!branches.length) return el("div", { class: "note warn" }, "لا توجد فروع متاحة لك بعد.");

    actions.append(el("button", { class: "btn gold", onclick: () => {
      const F = form({ branchId: pre || branches[0].id }, branches);
      modal({ title: "إضافة طالب", wide: true, body: F.body, actions: [
        { label: "حفظ", run: async c => {
            if (!F.ok()) return toast("الاسم والفرع مطلوبان", "err");
            const id = await create("students", F.read());
            const p = F.readPriv();
            if (p && (p.nid || p.dob)) await put(PRIV, id, p);
            c(); toast("أُضيف الطالب", "ok"); refresh(); } },
        { label: "إلغاء", kind: "ghost", run: c => c() } ] });
    } }, "+ طالب جديد"));

    const open = async s => {
      const priv = isAdmin() ? (await getOne(PRIV, s.id).catch(() => null)) || {} : {};
      const F = form(s, branches, priv);
      modal({ title: s.name, wide: true, body: F.body, actions: [
        { label: "حفظ", run: async c => {
            await patch("students", s.id, F.read());
            const p = F.readPriv(); if (p) await put(PRIV, s.id, p);
            c(); toast("حُفظ", "ok"); refresh(); } },
        ...(isAdmin() ? [{ label: "حذف", kind: "danger", run: c => { c();
            confirmBox(`حذف الطالب «${s.name}» نهائياً؟`, async () => {
              await remove("students", s.id); await remove(PRIV, s.id).catch(() => {});
              toast("حُذف", "ok"); refresh(); }, "حذف"); } }] : []),
        { label: "إغلاق", kind: "ghost", run: c => c() } ] });
    };

    const fB = select("fb", [["", "كل الفروع"], ...branches.map(b => [b.id, b.town])], pre);
    const fG = select("fg", [["", "كل الصفوف"], ...GRADES.map(g => [g, "الصف " + g])], "");
    const q  = input("q", { placeholder: "بحث بالاسم أو الهاتف…" });
    const host = el("div", {}), count = el("span", { class: "tag navy" });

    const draw = () => {
      let rows = mine;
      if (fB.value) rows = rows.filter(s => s.branchId === fB.value);
      if (fG.value) rows = rows.filter(s => String(s.grade) === fG.value);
      const t = q.value.trim();
      if (t) rows = rows.filter(s => (s.name + (s.phone || "") + (s.parentPhone || "")).includes(t));
      rows = [...rows].sort((a, b) => a.name.localeCompare(b.name, "ar"));
      count.textContent = `${rows.length} طالب`;
      host.innerHTML = "";
      host.append(table([
        { key: "name", label: "الاسم", wrap: true },
        { label: "الفرع", fmt: s => nameOf(s.branchId) },
        { label: "الصف", fmt: s => s.grade ? "الصف " + s.grade : "—" },
        { label: "هاتف ولي الأمر", fmt: s => s.parentPhone || "—" },
        { label: "هاتف الطالب", fmt: s => s.phone || "—" },
        { label: "الحالة", fmt: s => el("span", { class: "tag " + (s.active === false ? "grey" : "") },
            s.active === false ? "غير فعّال" : "فعّال") }
      ], rows, { onRow: open, empty: "لا يوجد طلاب مطابقون" }));
    };
    [fB, fG].forEach(n => n.addEventListener("change", draw));
    q.addEventListener("input", draw);
    draw();

    return el("div", {},
      el("div", { class: "card" },
        el("div", { class: "row" },
          el("div", { style: "min-width:160px" }, fB),
          el("div", { style: "min-width:130px" }, fG),
          el("div", { class: "grow" }, q), count)),
      isAdmin() ? null : el("div", { class: "note info" },
        "🔒 أرقام الهوية وتواريخ الميلاد محجوبة — يراها المدير العام فقط."),
      host);
  }
};
