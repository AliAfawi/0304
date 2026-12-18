/* ===== شبيبة همم — نواة التطبيق ===== */
import { APP, ROLES } from "./config.js";
import { $, el, toast, modal } from "./ui.js";
import { onUser, login, logout, resetPassword, authMsg, getOne, put } from "./fire.js";
import { VIEWS, NAV } from "./views/index.js";

export const S = {           // حالة التطبيق المشتركة
  user: null,                // حساب Firebase
  me: null,                  // مستند users/{uid}
  data: {},                  // كاش: branches, students, ...
  static: {}                 // ملفات data/*.json
};

/* ---------- صلاحيات ---------- */
export const rank    = () => ROLES[S.me?.role]?.rank || 0;
export const isAdmin = () => S.me?.role === "admin";
export const canEdit = (lvl = 2) => rank() >= lvl;
/** الفروع التي يملك المستخدم حق رؤيتها */
export function myBranches(all) {
  if (isAdmin()) return all;
  if (S.me?.role === "region") return all.filter(b => b.region === S.me.region);
  return all.filter(b => b.id === S.me?.branchId);
}

/* ---------- تحميل المواد (المنهاج، بنك الفعاليات، الخطة) ----------
   تُقرأ من قاعدة البيانات المحمية لا من ملفات الموقع، كي لا تكون المواد
   ولا بيانات الشبيبة متاحة لأي زائر يعرف الرابط. */
export async function loadStatic(name) {
  if (S.static[name]) return S.static[name];
  const doc = await getOne("content", name).catch(() => null);
  if (doc?.json) return (S.static[name] = JSON.parse(doc.json));
  throw new Error(`لم تُستورد مادة «${name}» بعد — افتح الإعدادات والاستيراد ثم ارفع ملف المحتوى.`);
}

/* ---------- التنقّل ---------- */
let current = "";
export function go(route) {
  if (!VIEWS[route]) route = "dashboard";
  location.hash = "#" + route;
}
async function render() {
  const route = (location.hash.replace("#", "") || "dashboard").split("/")[0];
  const v = VIEWS[route] || VIEWS.dashboard;
  if (v.minRank && rank() < v.minRank) { toast("لا تملك صلاحية لهذه الصفحة", "err"); return go("dashboard"); }
  current = route;
  $("#pageTitle").textContent = v.title;
  $("#pageSub").textContent = v.sub || "";
  $("#pageActions").innerHTML = "";
  const host = $("#view");
  host.innerHTML = "";
  host.append(el("div", { class: "note info" }, "جارٍ التحميل…"));
  try {
    const node = await v.render({ actions: $("#pageActions") });
    host.innerHTML = ""; host.append(node);
  } catch (e) {
    host.innerHTML = "";
    host.append(el("div", { class: "note err" }, "خطأ: " + (e?.message || e)));
    console.error(e);
  }
  buildNav();
  $("#side")?.classList.remove("open");
  $(".backdrop")?.remove();
  window.scrollTo(0, 0);
}
export const refresh = () => render();

function buildNav() {
  const nav = $("#nav"); nav.innerHTML = "";
  for (const item of NAV) {
    if (item.sep) { nav.append(el("div", { class: "sep" }, item.sep)); continue; }
    const v = VIEWS[item.route];
    if (v?.minRank && rank() < v.minRank) continue;
    nav.append(el("a", {
      class: current === item.route ? "on" : "",
      href: "#" + item.route
    }, el("i", {}, item.icon), v?.title || item.route));
  }
}

/* ---------- الدخول ---------- */
$("#loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  const btn = $("#loginBtn"), err = $("#loginErr");
  err.classList.add("hidden"); btn.disabled = true; btn.textContent = "جارٍ الدخول…";
  try { await login($("#email").value, $("#pass").value); }
  catch (ex) { err.textContent = authMsg(ex); err.classList.remove("hidden"); }
  finally { btn.disabled = false; btn.textContent = "تسجيل الدخول"; }
});

$("#resetLink").addEventListener("click", async e => {
  e.preventDefault();
  const mail = $("#email").value.trim();
  if (!mail) return toast("اكتب بريدك الإلكتروني أولاً", "err");
  try { await resetPassword(mail); toast("أُرسل رابط إعادة التعيين إلى بريدك", "ok"); }
  catch (ex) { toast(authMsg(ex), "err"); }
});

$("#logout").addEventListener("click", () => logout());
$("#burger").addEventListener("click", () => {
  $("#side").classList.add("open");
  const b = el("div", { class: "backdrop", onclick: () => { $("#side").classList.remove("open"); b.remove(); } });
  document.body.append(b);
});

/* ---------- دورة حياة الجلسة ---------- */
onUser(async u => {
  S.user = u;
  if (!u) {
    S.me = null; S.data = {};
    $("#login").classList.remove("hidden");
    $("#shell").classList.add("hidden");
    return;
  }
  // ملف المستخدم — يُنشأ تلقائياً كمرشد بلا فرع إن لم يوجد
  let me = await getOne("users", u.uid).catch(() => null);
  if (!me) {
    me = { name: u.displayName || u.email.split("@")[0], email: u.email, role: "guide", branchId: "", region: "" };
    await put("users", u.uid, me).catch(() => {});
    me.id = u.uid;
  }
  S.me = me;
  $("#meName").textContent = me.name || u.email;
  $("#meRole").textContent = ROLES[me.role]?.label + (me.region ? " — " + me.region : "");
  $("#login").classList.add("hidden");
  $("#shell").classList.remove("hidden");
  render();
});

window.addEventListener("hashchange", render);
document.title = `${APP.name} — ${APP.tagline}`;
