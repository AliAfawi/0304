// Opens index.html at phone and desktop widths, light/dark, Arabic/Hebrew; visits every section,
// opens a few institutions and majors, and reports console errors, overflow and untranslated Hebrew strings.
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const issues = [];
  for (const [w, scheme, lang] of [[390, "light", "ar"], [390, "dark", "ar"], [1280, "light", "ar"], [390, "light", "he"]]) {
    const p = await b.newPage({ viewport: { width: w, height: 860 }, colorScheme: scheme });
    p.on("pageerror", (e) => issues.push(`[${w} ${scheme} ${lang}] ${e.message}`));
    p.on("console", (m) => m.type() === "error" && !/fonts\.(googleapis|gstatic)/.test(m.text()) && issues.push(`[${w} ${lang}] console: ${m.text()}`));
    await p.addInitScript((l) => { try { localStorage.setItem("sana:lang", JSON.stringify(l)); } catch {} }, lang);
    await p.goto("file://" + __dirname + "/index.html#home");
    await p.waitForTimeout(400);
    for (const v of ["home", "inst", "req", "psycho", "grants", "tools", "guides"]) {
      await p.evaluate((v) => go(v), v); await p.waitForTimeout(80);
      const sw = await p.evaluate(() => document.documentElement.scrollWidth);
      if (sw > w) issues.push(`[${w} ${lang}] overflow on ${v}: ${sw}`);
      const junk = await p.evaluate(() => /(^|\s)(null|undefined|NaN)(\s|$)|\[object Object\]/.test(document.querySelector("#main").innerText));
      if (junk) issues.push(`[${w} ${lang}] junk text on ${v}`);
    }
    for (const t of ["bagrut", "cost", "quiz"]) { await p.evaluate((t) => { tool = t; go("tools"); }, t); await p.waitForTimeout(60); }
    await p.evaluate(() => go("inst"));
    const n = await p.evaluate(() => document.querySelectorAll(".inst-card").length);
    for (let i = 0; i < n; i += 7) {
      await p.evaluate((i) => document.querySelectorAll(".inst-card")[i].click(), i); await p.waitForTimeout(40);
      await p.evaluate(() => document.querySelector(".modal .tag")?.click()); await p.waitForTimeout(40);
      await p.evaluate(() => document.querySelector("#modal-root").replaceChildren());
    }
    await p.evaluate(() => go("guides"));
    const gc = await p.evaluate(() => document.querySelectorAll("#main .tile").length);
    for (let i = 0; i < gc; i++) { await p.evaluate((i) => document.querySelectorAll("#main .tile")[i].click(), i); await p.waitForTimeout(30); await p.evaluate(() => document.querySelector("#modal-root").replaceChildren()); }
    if (lang === "he") { const miss = await p.evaluate(() => [...MISSING]); require("fs").writeFileSync(__dirname + "/data/he-missing.json", JSON.stringify(miss, null, 1)); issues.push(`[he] untranslated strings: ${miss.length}`); }
    await p.close();
  }
  console.log(issues.length ? issues.join("\n") : "no issues");
  await b.close();
})();
