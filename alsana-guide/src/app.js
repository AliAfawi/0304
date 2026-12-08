// ---------- Al-Sana 12th-grade university guide: a static single page, no accounts, nothing sent anywhere ----------
// Element.append & co. ignore null/false children so optional pieces can be written inline.
for (const m of ["append", "prepend", "replaceChildren"]) {
  const orig = Element.prototype[m];
  Element.prototype[m] = function (...n) { return orig.apply(this, n.filter((x) => x != null && x !== false)); };
}
// Keep number ranges and dates (2026-2027, 18-19.4.2027) left-to-right inside Arabic and Hebrew text.
const bidi = (t) => String(t).replace(/[\u2066-\u2069]/g, "").replace(/\d+(?:[.\-–/:]\d+)+/g, (m) => "\u2066" + m + "\u2069");
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  kids = kids.flat().map((k) => (typeof k === "string" ? bidi(k) : k));
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "text") el.textContent = bidi(v);
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...kids);
  return el;
}
const $ = (s, r = document) => r.querySelector(s);
const lsGet = (k, d) => { try { const v = localStorage.getItem("sana:" + k); return v == null ? d : JSON.parse(v); } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem("sana:" + k, JSON.stringify(v)); } catch {} };
const opt = (v, label, sel) => h("option", { value: v, selected: sel ? true : null, text: label ?? v });
const fmt = (n) => Math.round(n).toLocaleString("en-US");
const hue = (s) => { let x = 0; for (const c of String(s)) x = (x * 31 + c.charCodeAt(0)) % 360; return x; };
const norm = (s) => String(s || "").replace(/[ً-ْـ]/g, "").replace(/[إأآا]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").toLowerCase();
const matches = (hay, q) => !q || norm(hay).includes(norm(q));
let LANG = lsGet("lang", "ar") === "he" ? "he" : "ar";
const L = (ar, he) => (LANG === "he" && he ? he : ar);
const ext = (href, text, cls) => h("a", { href, target: "_blank", rel: "noopener", class: cls, text });
const srcLink = (url) => url ? h("a", { class: "src", href: url, target: "_blank", rel: "noopener", text: "المصدر الرسمي" }) : null;
let toastT;
function toast(t) { const el = $("#toast"); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (el.hidden = true), 2400); }
function modal(title, body) {
  const close = () => { $("#modal-root").replaceChildren(); document.removeEventListener("keydown", esc); };
  const esc = (e) => e.key === "Escape" && close();
  document.addEventListener("keydown", esc);
  $("#modal-root").replaceChildren(h("div", { class: "modal", onclick: (e) => e.target.classList.contains("modal") && close() },
    h("div", { class: "modal-box", role: "dialog", "aria-modal": "true", "aria-label": title },
      h("div", { class: "spread" }, h("h2", { text: title }), h("button", { class: "btn sm ghost", type: "button", onclick: close, text: "إغلاق" })), body)));
  $(".modal-box button").focus();
}
const eyebrow = (t) => h("p", { class: "eyebrow", text: t });
const head = (eb, title, lede) => h("header", { class: "head" }, eyebrow(eb), h("h1", { text: title }), lede ? h("p", { class: "lede", text: lede }) : null);
const empty = (t, d) => h("div", { class: "empty" }, h("b", { text: t }), d);
const list = (items) => h("ul", { class: "req" }, items.map((x) => h("li", { text: x })));

// ---------- data helpers ----------
const TYPES = { u: "جامعة", c: "كلية", e: "معهد هندسائيين" };
const REGIONS = ["الجنوب", "المركز", "الشمال", "القدس", "المثلث", "عن بُعد"];
const majorsOf = (i) => Object.values(i.majors).flat();
const verified = (i, m) => MAJOR_VERIFIED[i.ar + "|" + m] || null;
const majorHe = (m) => MAJOR_HE[m] || MAJOR_HE[m.replace(/\s*\(.*\)$/, "")] || "";
const regUrl = (i) => i.reg || "https://www.google.com/search?q=" + encodeURIComponent((i.dom ? "site:" + i.dom + " " : i.he + " ") + "הרשמה לתואר ראשון");
const officialReqUrl = (i, m) => "https://www.google.com/search?q=" + encodeURIComponent((i.dom ? "site:" + i.dom + " " : i.he + " ") + `"${majorHe(m) || m}" תנאי קבלה`);
const INST_LIVE = INST.filter((i) => !/وايزمن/.test(i.ar));

// ---------- navigation ----------
const SECTIONS = [
  ["home", "الرئيسية"], ["inst", "الجامعات والكليات"], ["req", "شروط القبول"], ["psycho", "البسيخومتري"],
  ["grants", "المنح"], ["tools", "حاسبات وأدوات"], ["guides", "أدلة"],
];
let view = "home";
function nav() {
  $("#tabs").replaceChildren(...SECTIONS.map(([id, label]) => h("a", { class: "tab", href: "#" + id, "aria-current": view === id ? "page" : null, "data-go": id, text: label })));
}
function go(v, noScroll) {
  view = SECTIONS.some(([id]) => id === v) ? v : "home";
  nav();
  $("#main").replaceChildren(VIEWS[view]());
  if (!noScroll) window.scrollTo({ top: 0 });
  try { history.replaceState(null, "", "#" + view); } catch {}
  $(`.tab[aria-current="page"]`)?.scrollIntoView({ inline: "center", block: "nearest" });
}
document.addEventListener("click", (e) => {
  const g = e.target.closest("[data-go]");
  if (g) { e.preventDefault(); go(g.getAttribute("data-go")); }
});

// ---------- views ----------
const VIEWS = {};

VIEWS.home = () => {
  const counts = { u: 0, c: 0, e: 0 }; INST_LIVE.forEach((i) => counts[i.t]++);
  const next = PSYCHO_DATES[0];
  return h("div", { class: "view" },
    h("section", { class: "hero" },
      eyebrow(`${SCHOOL} · دليل طلاب الثاني عشر`),
      h("h1", { text: "من الثاني عشر إلى الجامعة، خطوة بخطوة" }),
      h("p", { class: "lede", text: "كل ما تحتاجه للتسجيل للجامعات والكليات في مكان واحد: المؤسسات والتخصصات وشروط القبول وروابط التسجيل الرسمية ومواعيد البسيخومتري والمنح، مع ذكر المصدر الرسمي لكل معلومة." }),
      h("div", { class: "row" },
        h("button", { class: "btn blue", type: "button", "data-go": "inst", text: "ابحث عن تخصص" }),
        h("button", { class: "btn ghost", type: "button", "data-go": "psycho", text: "مواعيد البسيخومتري" }))),
    h("section", { class: "grid-3" },
      h("div", { class: "stat" }, h("b", { text: counts.u }), h("span", { text: "جامعة" })),
      h("div", { class: "stat" }, h("b", { text: counts.c }), h("span", { text: "كلية" })),
      h("div", { class: "stat" }, h("b", { text: counts.e }), h("span", { text: "معهد هندسائيين" }))),
    h("section", { class: "card alert" },
      h("div", { class: "spread" }, h("h3", { text: "الموعد القادم للبسيخومتري" }), srcLink(NITE_DATES)),
      h("p", { class: "big num", text: next.exam }),
      h("p", { text: `آخر موعد للتسجيل: ${next.deadline}. الامتحان متوفر بالعربية. رسوم التسجيل ${PSYCHO_FEE}.` })),
    h("section", { class: "section" },
      h("h2", { text: "خطة السنة: ماذا تفعل ومتى" }),
      h("ol", { class: "timeline" }, ROADMAP.map((s) => h("li", null,
        h("span", { class: "when num", text: s.when }),
        h("div", { class: "tl-body" }, h("h3", { text: s.title }), h("p", { text: s.text }), srcLink(s.src)))))),
    h("section", { class: "section" },
      h("h2", { text: "ابدأ من هنا" }),
      h("div", { class: "cards" },
        [["inst", "الجامعات والكليات", "ابحث باسم المؤسسة أو التخصص، واعرف شروط القبول ورابط التسجيل."],
         ["req", "شروط القبول", "ما هو السيخم والبجروت الموزون وامتحانات العبري والإنجليزي."],
         ["grants", "المنح", "مصادر منح موثوقة، وكيف تقدّم."],
         ["tools", "حاسبات وأدوات", "معدّل البجروت، تكلفة الدراسة، اختبار الميول والقاموس."],
         ["guides", "أدلة", "السكن، السنة الأولى، المكيناه، التمويل وغيرها."]]
          .map(([id, t, d]) => h("button", { class: "tile", type: "button", "data-go": id }, h("b", { text: t }), h("span", { text: d }))))),
    trustNote(),
  );
};
function trustNote() {
  return h("section", { class: "banner" },
    h("b", { text: "عن دقّة المعلومات" }),
    h("p", { text: `المعلومات جُمعت من المواقع الرسمية للمؤسسات وللمركز القُطري للامتحانات، وآخر تحديث كان بتاريخ ${UPDATED}. شروط القبول ومواعيد التسجيل تتغيّر كل سنة، والمرجع النهائي دائمًا هو موقع المؤسسة. أرقام القبول المعروضة هي لعام 2026-2027 (תשפ\"ז)، وتُنشر أرقام العام القادم لاحقًا.` }));
}

// institutions
const instState = { type: "all", region: "all", q: "", onlyVerified: false };
VIEWS.inst = () => {
  const v = h("div", { class: "view" },
    head("الجامعات والكليات", "ابحث عن مؤسسة أو تخصص", "اضغط على المؤسسة لترى التخصصات ورابط التسجيل، واضغط على التخصص لترى شروط القبول. التخصصات المعلّمة بنقطة خضراء لها أرقام قبول منقولة من الموقع الرسمي."),
    h("div", { class: "filters" },
      h("div", { class: "chips" }, [["all", "الكل"], ["u", "جامعات"], ["c", "كليات"], ["e", "هندسائيين"]].map(([k, l]) =>
        h("button", { class: "chip", type: "button", "aria-pressed": String(instState.type === k), onclick: () => { instState.type = k; go("inst", true); }, text: l }))),
      h("div", { class: "form" },
        h("label", { class: "field" }, h("span", { text: "بحث باسم المؤسسة أو التخصص" }), h("input", { type: "search", id: "inst-q", value: instState.q, placeholder: "مثال: تمريض، علوم الحاسوب، أشكلون" })),
        h("label", { class: "field" }, h("span", { text: "المنطقة" }), h("select", { id: "inst-region" }, opt("all", "كل المناطق", instState.region === "all"), REGIONS.map((r) => opt(r, r, instState.region === r)))),
        h("label", { class: "check" }, h("input", { type: "checkbox", id: "inst-ver", checked: instState.onlyVerified ? true : null }), "فقط ما له أرقام قبول رسمية"))),
    h("p", { class: "muted small", id: "inst-count", "aria-live": "polite" }),
    h("div", { id: "inst-list", class: "inst-list" }));
  queueMicrotask(() => {
    $("#inst-q").addEventListener("input", (e) => { instState.q = e.target.value; drawInst(); });
    $("#inst-region").addEventListener("change", (e) => { instState.region = e.target.value; drawInst(); });
    $("#inst-ver").addEventListener("change", (e) => { instState.onlyVerified = e.target.checked; drawInst(); });
    drawInst();
  });
  return v;
};
function drawInst() {
  const q = instState.q.trim();
  const rows = INST_LIVE.filter((i) => (instState.type === "all" || i.t === instState.type) && (instState.region === "all" || i.r === instState.region)
    && (!q || matches(i.ar + " " + i.he, q) || majorsOf(i).some((m) => matches(m + " " + majorHe(m), q)))
    && (!instState.onlyVerified || majorsOf(i).some((m) => verified(i, m))));
  $("#inst-count").textContent = `${rows.length} مؤسسة`;
  $("#inst-list").replaceChildren(...(rows.length ? rows.map((i) => {
    const hits = q ? majorsOf(i).filter((m) => matches(m + " " + majorHe(m), q)) : [];
    const nv = majorsOf(i).filter((m) => verified(i, m)).length;
    return h("button", { class: "inst-card", type: "button", onclick: () => openInst(i) },
      h("span", { class: "mono", style: `--h:${hue(i.he)}`, "aria-hidden": "true", text: i.ar.replace(/^(جامعة|كلية|الجامعة|معهد|المركز الأكاديمي|مركز|الكلية|أكاديمية|هندسائيين –|مدرسة الهندسائيين في)\s+/, "").charAt(0) }),
      h("span", { class: "inst-main" },
        h("b", { text: L(i.ar, i.he) }),
        h("span", { class: "muted small", text: `${TYPES[i.t]} · ${i.r}` }),
        hits.length ? h("span", { class: "small hit-line", text: "فيها: " + hits.slice(0, 3).join("، ") }) : null),
      nv ? h("span", { class: "pill good", text: `${nv} بأرقام رسمية` }) : null);
  }) : [empty("لا توجد نتائج", "جرّب كلمة أخرى، أو اختر «كل المناطق».")]));
}
function regButton(i) {
  return ext(regUrl(i), i.reg ? (i.regLabel || "رابط التسجيل الرسمي") : "ابحث عن صفحة التسجيل", "btn blue sm");
}
function openInst(i) {
  const q = instState.q.trim();
  modal(L(i.ar, i.he), h("div", { class: "stack" },
    h("div", { class: "row" }, h("span", { class: "pill", text: TYPES[i.t] }), h("span", { class: "pill grey", text: i.r }), h("span", { class: "he muted small", "data-i18n-skip": "", text: LANG === "he" ? i.ar : i.he })),
    h("p", { text: i.about }),
    h("div", { class: "row" }, regButton(i), REG_CHECKED.has(i.reg) ? h("span", { class: "muted small", text: `فُحص الرابط بتاريخ ${CHECKED_ON}` }) : null),
    !i.reg ? h("p", { class: "muted small", text: "لم نجد صفحة تسجيل رسمية مؤكدة لهذه المؤسسة، لذلك يفتح الزر بحثًا عنها." }) : null,
    h("h3", { text: "التخصصات" }),
    h("p", { class: "muted small", text: "قائمة بأبرز التخصصات. القائمة الكاملة والمحدّثة في موقع المؤسسة. اضغط على التخصص لترى شروط القبول." }),
    ...Object.entries(i.majors).map(([fac, ms]) => h("div", { class: "fac" }, h("span", { class: "fac-name", text: fac }),
      h("div", { class: "chips" }, ms.map((m) => h("button", { type: "button", class: "tag" + (verified(i, m) ? " ok" : "") + (q && matches(m, q) ? " hit" : ""), onclick: () => openMajor(i, m), text: L(m, majorHe(m)) }))))),
  ));
}
function openMajor(i, m) {
  const r = verified(i, m);
  const others = INST_LIVE.filter((x) => x !== i && majorsOf(x).includes(m));
  modal(L(m, majorHe(m)), h("div", { class: "stack" },
    h("button", { class: "link", type: "button", onclick: () => openInst(i), text: "→ " + L(i.ar, i.he) }),
    majorHe(m) && LANG !== "he" ? h("p", { class: "he muted small", "data-i18n-skip": "", text: majorHe(m) }) : null,
    r ? h("div", { class: "card ok-card stack" },
          h("h3", { text: "أرقام القبول من الموقع الرسمي" }),
          list(r.req),
          r.note ? h("p", { class: "muted small", text: r.note }) : null,
          h("p", { class: "muted small" }, `نُقلت من صفحة المؤسسة بتاريخ ${CHECKED_ON}. `, srcLink(r.src)))
      : h("div", { class: "banner" }, h("b", { text: "شروط هذا التخصص في موقع المؤسسة" }),
          h("p", { text: "لم ننشر أرقامًا لهذا التخصص لأننا لم نتمكن من التحقق منها في الصفحة الرسمية. الزر التالي يفتح بحثًا داخل موقع المؤسسة عن صفحة شروط القبول لهذا التخصص." })),
    h("div", { class: "row" }, ext(officialReqUrl(i, m), "صفحة شروط القبول الرسمية", "btn ghost sm"), regButton(i)),
    h("h3", { text: "الشروط العامة" }), list(GENERAL_REQ[i.t]),
    others.length ? h("div", { class: "stack" }, h("h3", { text: `مؤسسات أخرى تدرّس هذا التخصص (${others.length})` }),
      h("div", { class: "chips" }, others.map((x) => h("button", { class: "tag" + (verified(x, m) ? " ok" : ""), type: "button", onclick: () => openMajor(x, m), text: L(x.ar, x.he) })))) : null,
  ));
}

// requirements
VIEWS.req = () => h("div", { class: "view" },
  head("شروط القبول", "كيف يتم القبول للجامعات والكليات؟", "مفاهيم أساسية تحتاج أن تفهمها قبل التسجيل. الأرقام الدقيقة لكل تخصص موجودة في صفحة المؤسسة."),
  h("div", { class: "grid" },
    [["u", "الجامعات"], ["c", "الكليات"], ["e", "معاهد الهندسائيين"]].map(([t, label]) => h("section", { class: "card stack" }, h("h2", { text: label }), list(GENERAL_REQ[t])))),
  h("section", { class: "section" },
    h("h2", { text: "قاموس المصطلحات" }),
    h("p", { class: "muted", text: "مصطلحات بالعبرية ستراها في مواقع التسجيل، مع معناها." }),
    h("div", { class: "table-wrap" }, h("table", null,
      h("thead", null, h("tr", null, h("th", { text: "بالعبرية" }), h("th", { text: "المعنى" }))),
      h("tbody", null, DICT.map(([he, ar]) => h("tr", null, h("td", { class: "he", "data-i18n-skip": "", text: he }), h("td", { text: ar }))))))),
  trustNote());

// psychometric
VIEWS.psycho = () => h("div", { class: "view" },
  head("البسيخومتري", "الامتحان الجديد ومواعيده", "منذ كانون الأول 2026 يُعقد البسيخومتري بصيغة جديدة. كل ما في هذه الصفحة منقول من موقع المركز القُطري للامتحانات والتقييم."),
  h("section", { class: "section" },
    h("h2", { text: "المواعيد القادمة" }),
    h("div", { class: "dates" }, PSYCHO_DATES.map((d) => h("article", { class: "card date-card" },
      h("span", { class: "muted small", text: "موعد الامتحان" }), h("b", { class: "big num", text: d.exam }),
      h("p", null, h("span", { class: "muted", text: "آخر موعد للتسجيل: " }), h("b", { class: "num", text: d.deadline })),
      h("p", { class: "small" }, h("span", { class: "muted", text: "اللغات: " }), d.langs),
      h("p", { class: "small" }, h("span", { class: "muted", text: "المناطق: " }), d.where)))),
    h("p", { class: "muted small" }, `رسوم التسجيل: ${PSYCHO_FEE}. `, srcLink(NITE_DATES))),
  h("section", { class: "grid" }, PSYCHO_FACTS.map((f) => h("div", { class: "card stack" }, h("h3", { text: f.t }), h("p", { text: f.d }), srcLink(f.src)))),
  h("section", { class: "row" }, ext("https://www.nite.org.il/two-domain-psychometric-entrance-test/preparation-1", "امتحانات تدريبية رسمية", "btn blue"), ext(NITE, "صفحة الامتحان الرسمية", "btn ghost")));

// scholarships
VIEWS.grants = () => h("div", { class: "view" },
  head("المنح", "منح ومساعدات للطلاب", "مصادر منح يمكنك البدء منها. شروط المنح ومواعيدها تتغيّر كل سنة، فاقرأها في المصدر قبل التقديم."),
  h("div", { class: "grid" }, SCHOLARSHIPS.map((s) => h("article", { class: "card stack" },
    h("div", { class: "spread" }, h("h3", { text: s.t }), s.official ? h("span", { class: "pill good", text: "موقع رسمي" }) : null),
    h("p", { text: s.d }),
    s.go ? h("button", { class: "btn ghost sm", type: "button", "data-go": s.go, text: "افتح قسم المؤسسات" })
      : s.url ? ext(s.url, s.official ? "افتح الموقع" : "ابحث", "btn ghost sm") : null))),
  h("section", { class: "card stack" }, h("h2", { text: "نصائح للتقديم" }), list([
    "ابدأ مبكرًا: كثير من المنح تُغلق قبل بداية السنة الدراسية.",
    "جهّز مستندات أساسية مرة واحدة: بطاقة هوية، شهادة بجروت، تأكيد تعليم، ومستندات دخل الأسرة.",
    "اقرأ شروط الالتزام: بعض المنح تشترط ساعات تطوع خلال السنة.",
    "اكتب رسالة قصيرة وصادقة عن نفسك وأهدافك، وراجعها مع معلّم أو مرشد.",
    "قدّم لأكثر من منحة، وسجّل لنفسك المواعيد والردود.",
  ])));

// tools
let tool = "bagrut";
const TOOLS = [["bagrut", "معدّل البجروت", "المعدّل الموزون مع العلاوات"], ["cost", "تكلفة الدراسة", "احسب التكلفة السنوية التقريبية"], ["quiz", "اختبار الميول", "أي مجال يناسبك؟"]];
VIEWS.tools = () => {
  const body = h("div", { class: "card", id: "tool-body" });
  queueMicrotask(() => ({ bagrut: toolBagrut, cost: toolCost, quiz: toolQuiz })[tool](body));
  return h("div", { class: "view" },
    head("حاسبات وأدوات", "أدوات تساعدك على التخطيط", "كل الحسابات تتم على جهازك فقط، ولا يُرسل أي شيء."),
    h("div", { class: "cards" }, TOOLS.map(([id, t, d]) => h("button", { class: "tile", type: "button", "aria-pressed": String(tool === id), onclick: () => { tool = id; go("tools", true); } }, h("b", { text: t }), h("span", { text: d })))),
    body);
};
function toolBagrut(el) {
  const rows = lsGet("bagrut", [["رياضيات", 4, ""], ["إنجليزي", 5, ""], ["عربي", 3, ""], ["عبري", 3, ""], ["مدنيات", 2, ""], ["تاريخ", 2, ""], ["", 5, ""]]);
  const tbody = h("tbody");
  const out = h("div", { class: "result", "aria-live": "polite" });
  const bonusFor = (subj, u, g) => (g < 60 ? 0 : u >= 5 ? (/رياض/.test(subj) ? +$("#b-math").value : +$("#b-5").value) : u === 4 ? +$("#b-4").value : 0);
  const calc = () => {
    const r = [...tbody.querySelectorAll("tr")].map((tr) => [tr.querySelector(".s").value, +tr.querySelector(".u").value, tr.querySelector(".g").value]);
    lsSet("bagrut", r);
    let su = 0, plain = 0, withB = 0;
    r.forEach(([s, u, g]) => { if (g === "" || isNaN(+g)) return; g = Math.min(100, Math.max(0, +g)); su += u; plain += g * u; withB += (g + bonusFor(s, u, g)) * u; });
    out.replaceChildren(h("span", { class: "muted", text: "المعدّل الموزون مع العلاوات (تقريبي)" }), h("b", { text: su ? (withB / su).toFixed(2) : "—" }),
      h("span", { class: "small", text: su ? `بدون علاوات: ${(plain / su).toFixed(2)} · مجموع الوحدات: ${su}` : "أدخل علاماتك لترى النتيجة." }));
  };
  const addRow = ([s, u, g]) => tbody.append(h("tr", null,
    h("td", null, h("input", { class: "s", type: "text", value: s, placeholder: "الموضوع", "aria-label": "الموضوع", oninput: calc })),
    h("td", null, h("select", { class: "u", "aria-label": "الوحدات", onchange: calc }, [1, 2, 3, 4, 5].map((x) => opt(x, String(x), x === u)))),
    h("td", null, h("input", { class: "g", type: "number", min: 0, max: 100, value: g, placeholder: "0-100", "aria-label": "العلامة", oninput: calc })),
    h("td", null, h("button", { class: "link danger", type: "button", "aria-label": "إزالة", onclick: (e) => { e.target.closest("tr").remove(); calc(); }, text: "×" }))));
  rows.forEach(addRow);
  el.replaceChildren(
    h("h2", { text: "حاسبة معدّل البجروت الموزون" }),
    h("p", { class: "muted", text: "كل مؤسسة تحسب العلاوات (בונוס) بطريقتها. القيم الافتراضية هنا شائعة لكنها ليست رسمية لمؤسسة معيّنة، ويمكنك تغييرها. للحساب الرسمي استخدم حاسبة المؤسسة." }),
    h("div", { class: "form" },
      h("label", { class: "field" }, h("span", { text: "علاوة 5 وحدات" }), h("input", { type: "number", id: "b-5", value: 25, min: 0, max: 40, oninput: calc })),
      h("label", { class: "field" }, h("span", { text: "علاوة 4 وحدات" }), h("input", { type: "number", id: "b-4", value: 12.5, min: 0, max: 40, step: 0.5, oninput: calc })),
      h("label", { class: "field" }, h("span", { text: "علاوة رياضيات 5 وحدات" }), h("input", { type: "number", id: "b-math", value: 35, min: 0, max: 40, oninput: calc }))),
    h("div", { class: "table-wrap" }, h("table", null, h("thead", null, h("tr", null, h("th", { text: "الموضوع" }), h("th", { text: "وحدات" }), h("th", { text: "العلامة" }), h("th"))), tbody)),
    h("div", { class: "row" }, h("button", { class: "btn sm ghost", type: "button", onclick: () => { addRow(["", 2, ""]); calc(); }, text: "+ موضوع" }),
      ext("https://ims.tau.ac.il/Md/calc/Bagrut.aspx", "حاسبة جامعة تل أبيب الرسمية", "btn sm ghost")),
    out);
  calc();
}
function toolCost(el) {
  const f = [["years", "عدد سنوات اللقب", 3], ["tuition", "رسوم التعليم بالسنة (₪)", 0], ["rent", "سكن بالشهر (₪)", 0], ["months", "أشهر السكن بالسنة", 10], ["travel", "مواصلات بالشهر (₪)", 0], ["books", "كتب ومعدات بالسنة (₪)", 0], ["grant", "منح متوقعة بالسنة (₪)", 0]];
  const saved = lsGet("cost", {});
  const out = h("div", { class: "result", "aria-live": "polite" });
  const calc = () => {
    const v = {}; f.forEach(([k]) => (v[k] = Math.max(0, +$("#c-" + k).value || 0))); lsSet("cost", v);
    const y = v.tuition + v.rent * v.months + v.travel * 12 + v.books - v.grant;
    out.replaceChildren(h("span", { class: "muted", text: "التكلفة التقديرية للقب كله" }), h("b", { text: "₪ " + fmt(Math.max(0, y * v.years)) }), h("span", { class: "small", text: `بالسنة: ₪ ${fmt(Math.max(0, y))} · بالشهر: ₪ ${fmt(Math.max(0, y / 12))}` }));
  };
  el.replaceChildren(h("h2", { text: "حاسبة تكلفة الدراسة" }),
    h("p", { class: "muted", text: "أدخل أرقامك. رسوم التعليم تُنشر كل سنة في صفحة «שכר לימוד» في موقع كل مؤسسة." }),
    h("div", { class: "form" }, f.map(([k, l, d]) => h("label", { class: "field" }, h("span", { text: l }), h("input", { type: "number", min: 0, id: "c-" + k, value: saved[k] ?? d, oninput: calc })))), out);
  calc();
}
const QUIZ = [
  ["أحب أن أفهم كيف تعمل الأجهزة وأصلحها", "R"], ["أفضّل العمل باليدين على العمل المكتبي", "R"],
  ["أستمتع بحل المسائل الصعبة والبحث عن الأسباب", "I"], ["أحب العلوم والتجارب", "I"],
  ["أحب الرسم أو التصميم أو الكتابة", "A"], ["عندي أفكار جديدة وأحب التعبير عنها", "A"],
  ["أحب مساعدة الناس والاستماع لهم", "S"], ["أحب أن أشرح وأعلّم غيري", "S"],
  ["أحب الإقناع وقيادة مجموعة", "E"], ["أفكّر بمشروع خاص أو تجارة", "E"],
  ["أحب الترتيب والجداول والدقة", "C"], ["أتابع التفاصيل وأنهي المهام في وقتها", "C"],
];
const RIASEC = {
  R: ["عملي وتقني", "هندسائي كهرباء أو ميكانيكا، هندسة مدنية، تكنولوجيا طبية"],
  I: ["بحثي وعلمي", "طب، صيدلة، علوم الحاسوب، علوم الحياة، هندسة برمجيات"],
  A: ["فني وإبداعي", "تصميم، عمارة، إعلام، لغات وأدب"],
  S: ["اجتماعي وإنساني", "تربية وتعليم، عمل اجتماعي، تمريض، علاج وظيفي، علم النفس"],
  E: ["قيادي وريادي", "إدارة أعمال، حقوق، اقتصاد، علوم سياسية"],
  C: ["تنظيمي ودقيق", "محاسبة، نظم معلومات، إحصاء، لوجستيكا"],
};
function toolQuiz(el) {
  const ans = lsGet("quiz", {});
  const out = h("div", { class: "stack", "aria-live": "polite" });
  const calc = () => {
    lsSet("quiz", ans);
    if (Object.keys(ans).length < QUIZ.length) { out.replaceChildren(h("p", { class: "muted", text: `أجبت عن ${Object.keys(ans).length} من ${QUIZ.length}.` })); return; }
    const sc = {}; QUIZ.forEach(([, t], i) => (sc[t] = (sc[t] || 0) + +ans[i]));
    out.replaceChildren(h("h3", { text: "النتيجة" }), ...Object.entries(sc).sort((a, b) => b[1] - a[1]).map(([t, s], i) => h("div", { class: "stack tight" },
      h("div", { class: "spread" }, h("b", { text: RIASEC[t][0] }), h("span", { class: "num muted", text: `${s}/4` })),
      h("div", { class: "bar" }, h("i", { style: `width:${s * 25}%` })),
      i < 2 ? h("span", { class: "small", text: "مجالات قد تناسبك: " + RIASEC[t][1] }) : null)),
      h("p", { class: "muted small", text: "هذا اختبار قصير للتوجيه فقط وليس تشخيصًا. تحدّث مع مستشارة المدرسة قبل القرار." }));
  };
  el.replaceChildren(h("h2", { text: "اختبار الميول المهنية" }), h("p", { class: "muted", text: "اختر إلى أي حد تصفك كل جملة." }),
    h("div", null, QUIZ.map(([q], i) => h("div", { class: "q" }, h("span", { text: `${i + 1}. ${q}` }),
      h("div", { class: "chips", role: "group", "aria-label": q }, [["0", "لا تصفني"], ["1", "قليلًا"], ["2", "تصفني جدًا"]].map(([v, l]) => h("button", { class: "chip", type: "button", "aria-pressed": String(ans[i] === v),
        onclick: (e) => { ans[i] = v; e.target.parentNode.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c === e.target))); calc(); }, text: l })))))),
    out, h("button", { class: "btn sm ghost", type: "button", onclick: () => { lsSet("quiz", {}); toolQuiz(el); }, text: "ابدأ من جديد" }));
  calc();
}

// guides
const GUIDE_IDS = ["plan", "mechina", "gap", "first-year", "hebrew", "dean", "arab-support", "access", "housing", "dorms", "women", "transport", "sch-apply", "loans", "rights", "switch-college", "change-major", "open-u", "nursing", "abroad"];
VIEWS.guides = () => {
  const gs = GUIDE_IDS.map((id) => GUIDES.find((g) => g.id === id)).filter(Boolean);
  return h("div", { class: "view" },
    head("أدلة", "أدلة عملية للطريق إلى الجامعة", "إرشادات عامة كتبها فريق الدليل. للتفاصيل الرسمية والمحدّثة ارجع دائمًا إلى المؤسسة."),
    ...GD_CATS.map(([cat, label, d]) => {
      const items = gs.filter((g) => g.cat === cat);
      return items.length ? h("section", { class: "section" }, h("h2", { text: label }), h("p", { class: "muted", text: d }),
        h("div", { class: "cards" }, items.map((g) => h("button", { class: "tile", type: "button", onclick: () => openGuide(g) }, h("b", { text: g.title }), h("span", { text: g.lede }))))) : null;
    }));
};
function openGuide(g) {
  const body = (b) => typeof b === "string" ? h("p", { text: b }) : b.ul ? list(b.ul) : b.note ? h("p", { class: "note", text: b.note }) : null;
  modal(g.title, h("div", { class: "stack guide" },
    h("p", { class: "lede", text: g.lede }),
    g.tip ? h("p", { class: "tip", text: g.tip }) : null,
    ...g.sections.map((s) => h("section", { class: "stack" }, h("h3", { text: s.h }), ...s.body.map(body))),
    g.steps?.length ? h("section", { class: "stack" }, h("h3", { text: "قائمة تحقق" }), list(g.steps)) : null,
    g.links?.length ? h("section", { class: "stack" }, h("h3", { text: "روابط" }), h("div", { class: "row" }, g.links.map(([t, u]) => ext(u, t, "btn ghost sm")))) : null));
}

// ---------- theme and language ----------
const THEMES = ["auto", "light", "dark"];
const THEME_LABEL = { auto: "المظهر: حسب الجهاز", light: "المظهر: نهاري", dark: "المظهر: ليلي" };
const THEME_ICON = {
  auto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>',
  light: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  dark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
};
let theme = THEMES.includes(lsGet("theme", "auto")) ? lsGet("theme", "auto") : "auto";
function applyTheme() {
  if (theme === "auto") document.documentElement.removeAttribute("data-theme"); else document.documentElement.setAttribute("data-theme", theme);
  const b = $("#theme-btn"); b.innerHTML = THEME_ICON[theme]; b.setAttribute("aria-label", tr(THEME_LABEL[theme])); b.title = b.getAttribute("aria-label");
}
$("#theme-btn").addEventListener("click", () => { theme = THEMES[(THEMES.indexOf(theme) + 1) % 3]; lsSet("theme", theme); applyTheme(); toast(tr(THEME_LABEL[theme])); });

const ARABIC = /[؀-ۿ]/;
const SKIP = "script, style, textarea, input, [data-i18n-skip]";
const ORIG = new WeakMap();
const MISSING = new Set();
function tr(s) {
  if (LANG !== "he" || !s || !ARABIC.test(s)) return s;
  const plain = s.replace(/[\u2066-\u2069]/g, "");
  const key = plain.replace(/\s+/g, " ").trim();
  if (HE[key]) return bidi(HE[key]);
  const nums = key.match(/[\d.,-]*\d/g);
  if (nums) { const t = HE[key.replace(/[\d.,-]*\d/g, "#")]; if (t) { let i = 0; return bidi(t.replace(/#/g, () => nums[i++] ?? "")); } }
  MISSING.add(key);
  return s;
}
function trTree(root) {
  if (root.nodeType === 3) return trText(root);
  if (root.nodeType !== 1 || root.closest(SKIP)) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) trText(n);
  [root, ...root.querySelectorAll("[placeholder], [aria-label], [title]")].forEach(trAttrs);
}
function trText(n) {
  const v = n.nodeValue;
  if (!v || !ARABIC.test(v) || n.parentElement?.closest(SKIP)) return;
  const t = tr(v); if (t !== v) { ORIG.set(n, v); n.nodeValue = t; }
}
function trAttrs(el) {
  for (const a of ["placeholder", "aria-label", "title"]) {
    const v = el.getAttribute(a); if (!v || !ARABIC.test(v) || el.closest("[data-i18n-skip]")) continue;
    const t = tr(v); if (t !== v) { el.setAttribute("data-orig-" + a, v); el.setAttribute(a, t); }
  }
}
const obs = new MutationObserver((ms) => { if (LANG === "he") ms.forEach((m) => m.addedNodes.forEach(trTree)); });
function applyLang() {
  document.documentElement.lang = LANG;
  const b = $("#lang-btn"); b.textContent = LANG === "he" ? "العربية" : "עברית";
  b.setAttribute("aria-label", LANG === "he" ? "التبديل إلى العربية" : "מעבר לעברית");
  if (LANG === "he") { trTree(document.body); obs.observe(document.body, { childList: true, subtree: true }); document.title = HE[document.title] || document.title; }
  else { obs.disconnect(); document.title = PAGE_TITLE; }
  applyTheme();
}
const PAGE_TITLE = document.title;
$("#lang-btn").addEventListener("click", () => {
  LANG = LANG === "he" ? "ar" : "he"; lsSet("lang", LANG);
  $("#modal-root").replaceChildren();
  if (LANG === "ar") { obs.disconnect(); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) if (ORIG.has(n)) n.nodeValue = ORIG.get(n);
    document.querySelectorAll("[data-orig-placeholder],[data-orig-aria-label],[data-orig-title]").forEach((el) => ["placeholder", "aria-label", "title"].forEach((a) => { if (el.hasAttribute("data-orig-" + a)) { el.setAttribute(a, el.getAttribute("data-orig-" + a)); el.removeAttribute("data-orig-" + a); } })); }
  applyLang(); go(view, true);
});

// ---------- start ----------
$("#updated").textContent = UPDATED;
$("#footer-sources").append(...SOURCES.map(([t, u]) => h("li", null, ext(u, t))));
applyLang();
go(location.hash.slice(1) || "home", true);
