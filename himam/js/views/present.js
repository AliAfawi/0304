/* ===== عرض تقديمي يرافق المرشد أثناء اللقاء ===== */
import { el, $ } from "../ui.js";
import { SESSION_TEMPLATE, APP } from "../config.js";

/** يبني الشرائح من حقيبة الأسبوع */
function slidesOf({ week, lesson, act, ice }) {
  const S = [];
  S.push({ k: "title", h1: week.title, p: `${week.unit} — الأسبوع ${week.week}`, foot: APP.movement });

  let t = 0;
  S.push({ k: "agenda", h2: "خطة اللقاء", ul: SESSION_TEMPLATE.map(s => {
    const a = t; t += s.min; return `${a}–${t} دقيقة — ${s.title}`; }) });

  S.push({ k: "ice", h2: "🧊 كسر الجليد", p: ice });

  if (lesson) {
    const B = lesson.blocks;
    // المقدمة: أول فقرات قبل "سير اللقاء"
    const introEnd = B.findIndex(b => b.t === "h" && /سير اللقاء/.test(b.x));
    const intro = B.slice(0, introEnd > 0 ? introEnd : 8).filter(b => b.t === "p" && b.x.length > 60);
    intro.slice(0, 3).forEach(b => S.push({ k: "text", h2: "لماذا هذا الموضوع؟", p: b.x }));

    // الآيات والأحاديث
    const ayat = B.filter(b => /^[﴿(]/.test(b.x || "") || /﴾/.test(b.x || "")).slice(0, 5);
    ayat.forEach(a => S.push({ k: "aya", h2: "من القرآن الكريم", quote: a.x }));
    const had = B.filter(b => /قال رسول الله|صلى الله عليه وسلم|قال النبي/.test(b.x || "")).slice(0, 4);
    had.forEach(h => S.push({ k: "hadith", h2: "من السنّة النبوية", quote: h.x }));

    // العناوين الرئيسية كشرائح محاور
    const heads = B.map((b, i) => [b, i]).filter(([b]) => b.t === "h" && b.x.length < 70
      && !/سير اللقاء|الافتتاحي|المحور الاساسي|روابط/.test(b.x));
    heads.slice(0, 8).forEach(([h, i]) => {
      const body = [];
      for (let j = i + 1; j < B.length && body.length < 6; j++) {
        if (B[j].t === "h") break;
        if ((B[j].x || "").length > 8) body.push(B[j].x);
      }
      if (body.length) S.push({ k: "point", h2: h.x, ul: body.map(x => x.slice(0, 180)) });
    });
  }

  if (act) {
    S.push({ k: "act", h2: `الفعالية: ${act.title}`, p: (act.goals || "").slice(0, 300) || "فعالية مجموعات" });
    (act.steps || "").split("\n").filter(x => x.trim().length > 10).slice(0, 8)
      .forEach((x, i) => S.push({ k: "step", h2: `خطوة ${i + 1}`, p: x }));
    if (act.questions) S.push({ k: "q", h2: "أسئلة للنقاش", ul: act.questions.split("\n").filter(x => x.trim().length > 6).slice(0, 7) });
  }

  S.push({ k: "challenge", h2: "🎯 تحدي الأسبوع", p: "اختر موقفاً واحداً تطبّق فيه ما تعلّمناه اليوم — واكتبه في الورقة." });
  S.push({ k: "end", h1: "جزاكم الله خيراً", p: "إلى اللقاء الأسبوع القادم بإذن الله", foot: APP.movement });
  return S;
}

export function startPresent(pack) {
  const S = slidesOf(pack);
  let i = 0;
  const host = $("#presentHost");

  const slideBox = el("div", { class: "slide" });
  const prog = el("i", {});
  const label = el("b", {});
  const wrap = el("div", { id: "present" },
    el("div", { class: "prog" }, prog), slideBox,
    el("div", { class: "bar" },
      el("div", { class: "row" },
        el("button", { class: "btn ghost sm", onclick: () => move(-1) }, "السابق"),
        el("button", { class: "btn gold sm", onclick: () => move(1) }, "التالي")),
      label,
      el("button", { class: "btn ghost sm", onclick: close }, "إنهاء ✕")));

  function draw() {
    const s = S[i];
    const inn = el("div", { class: "in" });
    if (s.h1) inn.append(el("h1", {}, s.h1));
    if (s.h2) inn.append(el("h2", {}, s.h2));
    if (s.quote) inn.append(el("p", { style: "font-size:clamp(19px,3vw,32px);color:#F6E2AE;line-height:2" }, s.quote));
    if (s.p) inn.append(el("p", {}, s.p));
    if (s.ul) inn.append(el("ul", {}, ...s.ul.map(x => el("li", {}, x))));
    if (s.foot) inn.append(el("p", { style: "opacity:.6;font-size:16px;margin-top:28px" }, s.foot));
    slideBox.innerHTML = ""; slideBox.append(inn);
    prog.style.width = ((i + 1) / S.length * 100) + "%";
    label.textContent = `${i + 1} / ${S.length}`;
  }
  function move(d) { i = Math.min(Math.max(i + d, 0), S.length - 1); draw(); }
  function key(e) {
    if (e.key === "ArrowLeft" || e.key === " " || e.key === "PageDown") move(1);
    else if (e.key === "ArrowRight" || e.key === "PageUp") move(-1);
    else if (e.key === "Escape") close();
  }
  function close() { host.innerHTML = ""; document.removeEventListener("keydown", key); document.body.style.overflow = ""; }

  host.append(wrap);
  document.body.style.overflow = "hidden";
  document.addEventListener("keydown", key);
  // تمرير باللمس
  let x0 = null;
  wrap.addEventListener("touchstart", e => x0 = e.touches[0].clientX, { passive: true });
  wrap.addEventListener("touchend", e => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 55) move(dx > 0 ? -1 : 1);
    x0 = null;
  }, { passive: true });
  draw();
}
