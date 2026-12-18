import { el, table, toast, input, select, field, modal, confirmBox } from "../ui.js";
import { S, isAdmin, refresh, loadStatic } from "../app.js";
import { getAll, bulkPut, put, patch, remove } from "../fire.js";
import { ROLES, REGIONS, APP } from "../config.js";

export default {
  title: "الإعدادات والاستيراد",
  sub: "المستخدمون وبيانات النظام",
  minRank: 3,
  async render() {
    const [users, branches, students] = await Promise.all([
      getAll("users").catch(() => []), getAll("branches").catch(() => []), getAll("students").catch(() => [])]);

    /* ---------- استيراد ---------- */
    const log = el("div", { class: "sm muted" });
    const say = (html, kind) => { log.innerHTML = kind === "err"
      ? `<b style="color:var(--danger)">خطأ:</b> ${html}`
      : kind === "ok" ? `<b style="color:var(--ok)">✓</b> ${html}` : html; };

    const pick = (id, accept, run) => {
      const inp = el("input", { type: "file", id, accept, class: "hidden",
        onchange: async e => {
          const f = e.target.files?.[0]; if (!f) return;
          try { say("جارٍ قراءة الملف…"); await run(JSON.parse(await f.text())); }
          catch (ex) { say(ex.message, "err"); }
          finally { e.target.value = ""; }
        } });
      return inp;
    };

    /* المواد: المنهاج + بنك الفعاليات + الخطة السنوية */
    const contentInput = pick("f_content", ".json", async j => {
      const parts = j.curriculum && j.bank && j.plan ? j : null;
      if (!parts) throw new Error("هذا ليس ملف المواد — المطلوب himam-content.json");
      for (const k of ["curriculum", "bank", "plan"])
        await put("content", k, { json: JSON.stringify(parts[k]), by: S.me.name });
      S.static = {};
      say(`رُفعت المواد: ${parts.curriculum.lessons.length} لقاءً، ` +
          `${parts.bank.activities.length} فعالية، خطة ${parts.plan.weeks.length} أسبوعاً.`, "ok");
      toast("رُفعت المواد", "ok");
    });

    /* البيانات: الفروع والطلاب */
    const dataInput = pick("f_data", ".json", async seed => {
      if (!seed.branches || !seed.students) throw new Error("هذا ليس ملف البيانات — المطلوب himam-data.json");
      say(`الملف يحوي ${seed.branches.length} فرعاً و${seed.students.length} طالباً. جارٍ الكتابة…`);
      const slug = t => "b_" + String(t).replace(/\s+/g, "_");
      await bulkPut("branches", seed.branches, b => slug(b.town));
      const pub = [], priv = [], used = {};
      const key = st => {
        const base = slug(st.branch) + "__" + String(st.name || "").trim().replace(/\s+/g, "_");
        used[base] = (used[base] || 0) + 1;
        return used[base] > 1 ? base + "_" + used[base] : base;   // معرّف ثابت يتكرّر بنفس الملف
      };
      seed.students.forEach(st => {
        const id = key(st);
        const { nid, dob, ...rest } = st;
        pub.push({ ...rest, _id: id, branchId: slug(st.branch) });
        if (nid || dob) priv.push({ _id: id, nid: nid || "", dob: dob || "" });
      });
      await bulkPut("students", pub, r => r._id);
      if (priv.length) await bulkPut("studentsPrivate", priv, r => r._id);
      say(`تم الاستيراد: ${seed.branches.length} فرعاً، ${pub.length} طالباً` +
          (priv.length ? `، و${priv.length} سجلّ هوية/ميلاد في المجموعة المحمية (للمدير العام فقط).` : "."), "ok");
      toast("تم الاستيراد بنجاح", "ok");
    });

    const importCard = el("div", { class: "card" },
      el("h3", {}, "📥 الاستيراد"),
      el("p", { class: "sm muted" },
        "الملفات تُقرأ من جهازك مباشرة وتُكتب في قاعدة البيانات المحمية — لا تُرفع إلى الموقع، " +
        "فلا يصل إليها أحد بلا تسجيل دخول. الاستيراد آمن للتكرار: يحدّث الموجود ولا يكرّره."),
      el("div", { class: "row" },
        el("button", { class: "btn gold", onclick: () => contentInput.click() }, "رفع ملف المواد (himam-content.json)"),
        el("button", { class: "btn", onclick: () => dataInput.click() }, "رفع ملف البيانات (himam-data.json)")),
      contentInput, dataInput,
      el("div", { class: "mt" }, log));

    /* ---------- المستخدمون ---------- */
    const userForm = u => {
      const f = {
        name: input("u_n", { value: u?.name || "" }),
        email: input("u_e", { value: u?.email || "", type: "email", disabled: u ? "" : null }),
        role: select("u_r", Object.entries(ROLES).map(([k, v]) => [k, v.label]), u?.role || "guide"),
        region: select("u_g", [["", "—"], ...REGIONS], u?.region || ""),
        branchId: select("u_b", [["", "—"], ...branches.map(b => [b.id, b.town])], u?.branchId || "")
      };
      return { body: el("div", { class: "grid g2" },
          field("الاسم", f.name, true), field("البريد", f.email, true),
          field("الدور", f.role, true), field("المنطقة", f.region), field("الفرع", f.branchId)),
        read: () => ({ name: f.name.value.trim(), email: f.email.value.trim().toLowerCase(),
          role: f.role.value, region: f.region.value, branchId: f.branchId.value }) };
    };

    const usersCard = el("div", { class: "card" },
      el("h3", {}, "👥 المستخدمون والصلاحيات"),
      el("div", { class: "note info" },
        "الحسابات تُنشأ في Firebase Console ← Authentication. بعد أول دخول يظهر المستخدم هنا لتحديد دوره وفرعه."),
      table([
        { key: "name", label: "الاسم", wrap: true },
        { key: "email", label: "البريد", wrap: true },
        { label: "الدور", fmt: u => el("span", { class: "tag " + (u.role === "admin" ? "gold" : u.role === "region" ? "navy" : "") }, ROLES[u.role]?.label || u.role) },
        { label: "المنطقة", fmt: u => u.region || "—" },
        { label: "الفرع", fmt: u => branches.find(b => b.id === u.branchId)?.town || "—" }
      ], users, { empty: "لم يسجّل أي مستخدم دخوله بعد",
        onRow: u => { const F = userForm(u);
          modal({ title: u.name || u.email, wide: true, body: F.body, actions: [
            { label: "حفظ", run: async c => { await patch("users", u.id, F.read()); c(); toast("حُفظ", "ok"); refresh(); } },
            ...(u.id !== S.user.uid ? [{ label: "حذف الصلاحيات", kind: "danger", run: c => { c();
                confirmBox(`إزالة صلاحيات «${u.name || u.email}»؟ لن يُحذف حسابه من Firebase.`,
                  async () => { await remove("users", u.id); toast("أُزيلت", "ok"); refresh(); }, "إزالة"); } }] : []),
            { label: "إغلاق", kind: "ghost", run: c => c() } ] }); } }));

    return el("div", {},
      el("div", { class: "grid g4 mb" },
        el("div", { class: "kpi navy" }, el("b", {}, branches.length), el("span", {}, "فرع في النظام")),
        el("div", { class: "kpi" }, el("b", {}, students.length), el("span", {}, "طالب في النظام")),
        el("div", { class: "kpi gold" }, el("b", {}, users.length), el("span", {}, "مستخدم")),
        el("div", { class: "kpi" }, el("b", {}, APP.budgetDefault + " ₪"), el("span", {}, "الميزانية الافتراضية"))),

      importCard,

      usersCard,

      el("div", { class: "card" },
        el("h3", {}, "🔐 ملاحظات أمان"),
        el("ul", { style: "padding-inline-start:20px;margin:0;line-height:2" },
          el("li", {}, "البيانات مشفّرة أثناء النقل (HTTPS) وفي التخزين على خوادم Google."),
          el("li", {}, "أرقام الهوية وتواريخ الميلاد في مجموعة منفصلة لا يقرأها إلا المدير العام — مفروضة بقواعد Firestore، لا بالواجهة فقط."),
          el("li", {}, "المرشد يرى طلاب فرعه فقط؛ مركز المنطقة يرى فروع منطقته."),
          el("li", {}, "استعمل كلمة مرور قوية — النظام يحوي بيانات قاصرين."))));
  }
};
