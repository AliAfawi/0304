import { el, table, input, select, esc } from "../ui.js";
import { loadStatic } from "../app.js";
import { SESSION_TEMPLATE } from "../config.js";

/* ---- تحويل بلوكات اللقاء إلى HTML آمن ---- */
export function renderBlocks(blocks) {
  const out = el("div", { class: "lesson" });
  let ul = null;
  const flush = () => { if (ul) { out.append(ul); ul = null; } };
  for (const b of blocks) {
    if (b.t === "li") { (ul ??= el("ul", { style: "margin:0 0 10px;padding:0" })).append(el("li", {}, b.x)); continue; }
    flush();
    if (b.t === "h") out.append(el(b.lvl <= 1 ? "h2" : b.lvl === 2 ? "h2" : "h3", {}, b.x));
    else if (b.t === "table") {
      out.append(el("div", { class: "tbl-wrap", style: "margin:10px 0" }, el("table", {},
        el("tbody", {}, ...b.rows.map(r => el("tr", {}, ...r.map(c => el("td", { class: "wrap" }, c))))))));
    } else {
      const x = b.x || "";
      if (/^[﴿(]/.test(x) || /﴾/.test(x)) out.append(el("div", { class: "aya" }, x));
      else if (/قال رسول الله|صلى الله عليه وسلم|عن النبي|قال النبي/.test(x)) out.append(el("div", { class: "hadith" }, x));
      else if (/^https?:\/\//.test(x.trim())) out.append(el("p", {}, el("a", { href: x.trim(), target: "_blank", rel: "noopener" }, x.trim())));
      else out.append(el("p", {}, x));
    }
  }
  flush();
  return out;
}

/* ---- الجدول الزمني للقاء ---- */
export function timeline() {
  let t = 0;
  return el("div", { class: "timeline" }, ...SESSION_TEMPLATE.map(s => {
    const from = t; t += s.min;
    return el("div", { class: "tl" },
      el("b", {}, `${from}–${t}′`),
      el("div", {}, el("div", { style: "font-weight:700" }, s.title),
                    el("div", { class: "xs muted" }, s.hint)));
  }));
}

export function lessonCard(L) {
  return el("div", {},
    el("div", { class: "row between mb" },
      el("div", {},
        el("h2", { style: "margin:0;color:var(--navy)" }, L.title),
        L.subtitle ? el("div", { class: "muted" }, L.subtitle) : null),
      el("div", { class: "row" },
        el("span", { class: "tag gold" }, L.unitName),
        L.no < 99 ? el("span", { class: "tag navy" }, "لقاء " + L.no) : null)),
    L.videos?.length ? el("div", { class: "card" },
      el("h3", {}, "🎬 روابط مساعدة"),
      el("div", {}, ...L.videos.map(u => el("div", {},
        el("a", { href: u, target: "_blank", rel: "noopener" }, u))))) : null,
    el("div", { class: "card" }, el("h3", {}, "⏱ الجدول الزمني (75 دقيقة)"), timeline()),
    el("div", { class: "card" }, renderBlocks(L.blocks)));
}

export default {
  title: "المنهاج",
  sub: "اللقاءات والمواد التربوية",
  async render() {
    const [cur, bank] = await Promise.all([loadStatic("curriculum"), loadStatic("bank")]);
    const host = el("div", {});
    const tabs = el("div", { class: "row mb" });
    const mk = (label, fn) => {
      const b = el("button", { class: "btn ghost", onclick: () => {
        tabs.querySelectorAll("button").forEach(x => x.className = "btn ghost");
        b.className = "btn"; host.innerHTML = ""; host.append(fn()); } }, label);
      tabs.append(b); return b;
    };

    const viewLessons = () => {
      const q = input("lq", { placeholder: "بحث في اللقاءات…" });
      const unit = select("lu", [["", "كل المحاور"], ...cur.units.map(u => [u.id, u.title])], "");
      const list = el("div", {});
      const draw = () => {
        let rows = cur.lessons;
        if (unit.value) rows = rows.filter(l => l.unit === unit.value);
        const t = q.value.trim();
        if (t) rows = rows.filter(l => (l.title + (l.subtitle || "")).includes(t) ||
                                        l.blocks.some(b => (b.x || "").includes(t)));
        list.innerHTML = "";
        list.append(table([
          { label: "#", fmt: l => l.no < 99 ? l.no : "★" },
          { key: "title", label: "العنوان", wrap: true },
          { key: "unitName", label: "المحور" },
          { label: "فيديو", fmt: l => l.videos?.length || "—" },
          { label: "", fmt: () => el("span", { class: "tag" }, "فتح") }
        ], rows, { onRow: l => { host.innerHTML = "";
            host.append(el("button", { class: "btn ghost mb", onclick: () => { host.innerHTML = ""; host.append(viewLessons()); } }, "← رجوع"),
                        lessonCard(l)); } }));
      };
      [q, unit].forEach(n => n.addEventListener("input", draw));
      unit.addEventListener("change", draw); draw();
      return el("div", {}, el("div", { class: "card" }, el("div", { class: "row" },
        el("div", { style: "min-width:170px" }, unit), el("div", { class: "grow" }, q),
        el("span", { class: "tag navy" }, `${cur.lessons.length} لقاء`))), list);
    };

    const viewActs = () => {
      const q = input("aq", { placeholder: "بحث في الفعاليات…" });
      const list = el("div", {});
      const draw = () => {
        const t = q.value.trim();
        const rows = t ? bank.activities.filter(a => (a.title + a.full).includes(t)) : bank.activities;
        list.innerHTML = "";
        list.append(table([
          { key: "no", label: "#" }, { key: "title", label: "الفعالية", wrap: true },
          { label: "الجيل", fmt: a => a.ages || "—" },
          { label: "المدة", fmt: a => a.duration || "—" },
          { label: "", fmt: () => el("span", { class: "tag" }, "فتح") }
        ], rows, { onRow: a => { host.innerHTML = "";
            host.append(el("button", { class: "btn ghost mb", onclick: () => { host.innerHTML = ""; host.append(viewActs()); } }, "← رجوع"),
              el("div", { class: "card" }, el("h2", {}, `${a.no}. ${a.title}`),
                ...[["الأهداف", a.goals], ["الجيل المناسب", a.ages], ["المدة", a.duration],
                    ["المواد اللازمة", a.materials], ["سير الفعالية", a.steps], ["أسئلة النقاش", a.questions]]
                  .filter(([, v]) => v).map(([k, v]) => el("div", { class: "mb" },
                    el("h3", { style: "color:var(--green-2)" }, k),
                    ...String(v).split("\n").filter(Boolean).map(p => el("p", {}, p)))))); } }));
      };
      q.addEventListener("input", draw); draw();
      return el("div", {},
        el("div", { class: "note warn" }, bank.meta.note),
        el("div", { class: "card" }, el("div", { class: "row" }, el("div", { class: "grow" }, q),
          el("span", { class: "tag navy" }, `${bank.activities.length} فعالية`))), list);
    };

    const viewGames = () => el("div", {}, ...Object.entries(bank.games).map(([k, v]) =>
      el("div", { class: "card" }, el("h3", {}, `🎲 ألعاب ${k} (${v.length})`),
        el("ol", { style: "padding-inline-start:20px;margin:0" }, ...v.map(g => el("li", { style: "margin-bottom:8px" }, g))))));

    const viewGoals = () => el("div", {},
      el("div", { class: "card" }, el("h3", {}, "🎯 رسالة الحركة"),
        el("p", { style: "font-size:16px" }, bank.movementGoals.mission)),
      el("div", { class: "card" }, el("h3", {}, "أهداف حركة الشبيبة «همم»"),
        el("ol", { style: "padding-inline-start:20px" }, ...bank.movementGoals.goals.map(g => el("li", { style: "margin-bottom:6px" }, g)))),
      el("div", { class: "card" }, el("h3", {}, `📚 أساليب الإرشاد (${bank.methods.length})`),
        el("ol", { style: "padding-inline-start:20px" }, ...bank.methods.map(m => el("li", { style: "margin-bottom:8px" }, m)))));

    const first = mk("اللقاءات", viewLessons);
    mk("بنك الفعاليات", viewActs);
    mk("الألعاب", viewGames);
    mk("أهداف الحركة", viewGoals);
    first.click();
    return el("div", {}, tabs, host);
  }
};
