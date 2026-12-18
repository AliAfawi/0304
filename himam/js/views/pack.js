/* ===== حقيبة المرشد الأسبوعية ===== */
import { el, select, toast, fmtDate, table } from "../ui.js";
import { S, myBranches, loadStatic } from "../app.js";
import { getAll } from "../fire.js";
import { SESSION_TEMPLATE, APP } from "../config.js";
import { renderBlocks, timeline } from "./curriculum.js";
import { startPresent } from "./present.js";

/** بداية السنة الحركية: أول أحد من أيلول */
export function seasonStart(d = new Date()) {
  const y = d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1;
  const s = new Date(y, 8, 1);
  while (s.getDay() !== 0) s.setDate(s.getDate() + 1);
  return s;
}
/** أسبوع الخطة الحالي (1..36) */
export function weekOfPlan(plan, when = new Date()) {
  const diff = Math.floor((when - seasonStart(when)) / 86400000 / 7) + 1;
  const w = Math.min(Math.max(diff, 1), plan.weeks.length);
  return plan.weeks.find(x => x.week === w) || plan.weeks[0];
}
/** تاريخ السبت القادم (يوم تجهيز الحقيبة) */
export function nextPackDay(d = new Date()) {
  const x = new Date(d);
  x.setDate(x.getDate() + ((APP.packDay - x.getDay() + 7) % 7 || 7));
  return x;
}

/** يبني محتوى الحقيبة لأسبوع معيّن */
export function buildPack(week, cur, bank) {
  const lesson = week.type === "lesson" ? cur.lessons.find(l => l.id === week.ref) : null;
  const act    = week.type === "activity" ? bank.activities.find(a => a.no === week.ref) : null;
  const ice    = bank.games["كسر الجمود"][week.week % bank.games["كسر الجمود"].length];
  const meet   = bank.games["تعارف"][week.week % bank.games["تعارف"].length];
  return { week, lesson, act, ice, meet };
}

function packNode(p, cur, bank, branch) {
  const { week, lesson, act, ice } = p;
  const head = el("div", { class: "card" },
    el("div", { class: "row between" },
      el("div", {},
        el("div", { class: "xs muted" }, `${week.unit} — الأسبوع ${week.week} من 36`),
        el("h2", { style: "margin:4px 0 0;color:var(--navy)" }, week.title),
        branch ? el("div", { class: "sm muted" }, `${branch.town} • ${branch.day || "—"} • ${branch.time || "—"} • ${branch.venue || ""}`) : null),
      el("div", { class: "row no-print" },
        el("button", { class: "btn gold", onclick: () => startPresent(p) }, "▶ العرض"),
        el("button", { class: "btn ghost", onclick: () => window.print() }, "🖨 طباعة"))));

  const plan75 = el("div", { class: "card" },
    el("h3", {}, `⏱ خطة اللقاء — ${APP.sessionMinutes} دقيقة (بين المغرب والعشاء)`), timeline());

  const prep = el("div", { class: "card" },
    el("h3", {}, "🎒 ما يجب تحضيره قبل اللقاء"),
    el("ul", { style: "padding-inline-start:20px;margin:0" },
      ...[act?.materials, lesson ? "طباعة بطاقات الفعالية إن وُجدت" : null,
          "أوراق وأقلام ملوّنة", "علبة/صندوق للتحدي الأسبوعي",
          "مكبّر صوت أو هاتف لتشغيل الفيديو إن لزم", "ضيافة خفيفة"]
        .filter(Boolean).flatMap(x => String(x).split("\n")).filter(Boolean)
        .map(x => el("li", { style: "margin-bottom:5px" }, x))));

  const iceCard = el("div", { class: "card" },
    el("h3", {}, "🧊 كسر الجليد المقترح"), el("p", {}, ice));

  const content = lesson
    ? lessonCards(lesson)
    : act ? el("div", { class: "card" },
        el("h3", {}, `الفعالية ${act.no}: ${act.title}`),
        ...[["الأهداف", act.goals], ["المواد اللازمة", act.materials],
            ["سير الفعالية", act.steps], ["أسئلة النقاش", act.questions]]
          .filter(([, v]) => v).map(([k, v]) => el("div", { class: "mb" },
            el("h3", { style: "color:var(--green-2)" }, k),
            ...String(v).split("\n").filter(Boolean).map(t => el("p", {}, t)))))
      : el("div", { class: "card" }, el("div", { class: "note info" },
          week.ref === "expectations" ? "لقاء مُلاءمة التوقعات — راجع «المنهاج ← بنك الفعاليات»."
          : week.ref === "constitution" ? "بناء دستور المجموعة: اكتبوا البنود ووقّعوا عليها وعلّقوها في مكان اللقاء."
          : "لقاء ختامي: تقييم السنة، شهادات شكر، وصور جماعية."));

  const videos = lesson?.videos?.length ? el("div", { class: "card" },
    el("h3", {}, "🎬 روابط مساعدة"),
    ...lesson.videos.map(u => el("div", {}, el("a", { href: u, target: "_blank", rel: "noopener" }, u)))) : null;

  return el("div", {}, head, plan75, prep, iceCard, content, videos);
}


/* مختصر اللقاء: محاور + آيات + أحاديث + أسئلة، والنص الكامل مطويّ */
function lessonCards(lesson) {
  const txt = b => String(b.x || "");
  const uniq = a => [...new Set(a.map(x => x.trim()).filter(Boolean))];
  const heads = uniq(lesson.blocks.filter(b => b.t === "h" && txt(b).trim().length > 2).map(txt))
    .filter(h => h !== lesson.title && h !== lesson.fullTitle);
  const ayat  = uniq(lesson.blocks.filter(b => /[﴿﴾]/.test(txt(b))).map(txt));
  const hadith = uniq(lesson.blocks.filter(b => /(قال رسول الله|صلى الله عليه وسلم|عن النبي|رواه )/.test(txt(b)) && !/[﴿﴾]/.test(txt(b))).map(txt));
  const qs = uniq(lesson.blocks.filter(b => {
    const t = txt(b).trim();
    return /؟$/.test(t) && t.length >= 14 && t.length < 160;
  }).map(txt));

  const list = (title, items, cls) => items.length ? el("div", { class: "mb" },
    el("h3", { style: "color:var(--green-2)" }, title),
    ...items.slice(0, 8).map(t => el("p", { class: cls || "" }, t))) : null;

  const brief = el("div", { class: "card" },
    el("h3", {}, "🧭 مختصر اللقاء"),
    heads.length ? el("div", { class: "mb" },
      el("h3", { style: "color:var(--green-2)" }, "محاور اللقاء"),
      el("ol", { style: "padding-inline-start:20px;line-height:2;margin:0" },
        ...heads.slice(0, 12).map(h => el("li", {}, h)))) : null,
    list("آيات", ayat, "aya"),
    list("أحاديث", hadith, "hadith"),
    list("أسئلة للنقاش", qs));

  const full = el("details", { class: "card full-lesson" },
    el("summary", {}, "📖 النص الكامل للقاء — اضغط للفتح (" + (lesson.chars || 0).toLocaleString("ar") + " حرفاً)"),
    el("div", { class: "lesson mt" }, renderBlocks(lesson.blocks)));

  return el("div", {}, brief, full);
}

export default {
  title: "حقيبة المرشد",
  sub: "مادة اللقاء جاهزة للتمرير",
  async render() {
    const [cur, bank, plan, allB] = await Promise.all([
      loadStatic("curriculum"), loadStatic("bank"), loadStatic("plan"), getAll("branches").catch(() => [])]);
    const branches = myBranches(allB);
    const nowWeek = weekOfPlan(plan);

    const fW = select("pw", plan.weeks.map(w => [w.week, `أسبوع ${w.week} — ${w.title}`]), nowWeek.week);
    const fB = select("pb", [["", "— بدون فرع —"], ...branches.map(b => [b.id, b.town])], S.me.branchId || branches[0]?.id || "");
    const host = el("div", {});
    const draw = () => {
      const w = plan.weeks.find(x => x.week === Number(fW.value));
      const b = branches.find(x => x.id === fB.value);
      host.innerHTML = ""; host.append(packNode(buildPack(w, cur, bank), cur, bank, b));
    };
    [fW, fB].forEach(n => n.addEventListener("change", draw)); draw();

    return el("div", {},
      el("div", { class: "card no-print" },
        el("div", { class: "row" },
          el("div", { style: "min-width:260px" }, fW),
          el("div", { style: "min-width:160px" }, fB),
          el("span", { class: "tag gold" }, `تجهيز الحقيبة: السبت ${fmtDate(nextPackDay().toISOString().slice(0,10))}`))),
      host);
  }
};
