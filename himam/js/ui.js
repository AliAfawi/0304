/* ===== أدوات واجهة صغيرة ===== */
export const $  = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") n.className = v;
    else if (k === "html") n.innerHTML = v;
    else if (k.startsWith("on") && typeof v === "function") n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  for (const k of kids.flat()) {
    if (k == null || k === false) continue;
    n.append(k.nodeType ? k : document.createTextNode(String(k)));
  }
  return n;
}

/** يمنع حقن HTML من أي قيمة قادمة من قاعدة البيانات */
export const esc = s => String(s ?? "").replace(/[&<>"']/g,
  c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));

export function toast(msg, kind = "") {
  const t = el("div", { class: "toast " + kind }, msg);
  $("#toast").append(t);
  setTimeout(() => { t.style.opacity = "0"; t.style.transition = ".3s"; }, 2600);
  setTimeout(() => t.remove(), 3000);
}

export function modal({ title, body, actions = [], wide }) {
  const host = $("#modalHost");
  const close = () => { host.innerHTML = ""; document.body.style.overflow = ""; };
  const box = el("div", { class: "box", style: wide ? "max-width:860px" : "" },
    el("header", {}, el("h3", {}, title), el("button", { class: "x", onclick: close, "aria-label": "إغلاق" }, "×")),
    el("div", { class: "body" }, body),
    actions.length ? el("footer", {}, ...actions.map(a =>
      el("button", { class: "btn " + (a.kind || ""), onclick: () => a.run?.(close) }, a.label))) : null
  );
  const wrap = el("div", { class: "modal", onclick: e => { if (e.target === wrap) close(); } }, box);
  host.append(wrap);
  document.body.style.overflow = "hidden";
  setTimeout(() => box.querySelector("input,select,textarea")?.focus(), 60);
  return close;
}

export function confirmBox(msg, onYes, yesLabel = "تأكيد") {
  modal({ title: "تأكيد", body: el("p", {}, msg), actions: [
    { label: yesLabel, kind: "danger", run: c => { c(); onYes(); } },
    { label: "إلغاء", kind: "ghost", run: c => c() } ] });
}

/** جدول بسيط: cols = [{key,label,wrap,fmt}] */
export function table(cols, rows, { empty = "لا توجد بيانات", onRow } = {}) {
  if (!rows.length) return el("div", { class: "note info" }, empty);
  const thead = el("tr", {}, ...cols.map(c => el("th", { class: c.wrap ? "wrap" : "" }, c.label)));
  const body = rows.map(r => el("tr", { style: onRow ? "cursor:pointer" : "", onclick: onRow ? () => onRow(r) : null },
    ...cols.map(c => {
      const v = c.fmt ? c.fmt(r) : r[c.key];
      return el("td", { class: c.wrap ? "wrap" : "" }, v?.nodeType ? v : (v ?? "—"));
    })));
  return el("div", { class: "tbl-wrap" }, el("table", {}, el("thead", {}, thead), el("tbody", {}, ...body)));
}

export function field(label, input, req) {
  return el("div", { class: "field" },
    el("label", {}, label, req ? el("span", { class: "req" }, " *") : null), input);
}
export const input = (id, opts = {}) => el("input", { class: "inp", id, ...opts });
export function select(id, options, value, opts = {}) {
  const s = el("select", { class: "inp", id, ...opts });
  for (const o of options) {
    const [v, l] = Array.isArray(o) ? o : [o, o];
    s.append(el("option", { value: v, selected: String(v) === String(value) ? "" : null }, l));
  }
  return s;
}
export const kpi = (n, label, kind = "") =>
  el("div", { class: "kpi " + kind }, el("b", {}, n), el("span", {}, label));

export function mask(v, keep = 4) {
  const s = String(v ?? "");
  if (!s) return "—";
  return s.length <= keep ? s : "•".repeat(Math.min(s.length - keep, 6)) + s.slice(-keep);
}
export const todayISO = () => new Date().toISOString().slice(0, 10);
export function fmtDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return isNaN(d) ? iso : d.toLocaleDateString("ar", { day: "2-digit", month: "2-digit", year: "numeric" });
}
