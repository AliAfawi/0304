// Builds alsana-guide/index.html: one self-contained page (data + code inlined), no server, no accounts.
// Reuses the institution list, Hebrew major names, guides and Hebrew dictionary from ../alumni-platform.
const fs = require("fs");
const dir = __dirname, plat = dir + "/../alumni-platform";
const read = (f) => fs.readFileSync(f, "utf8");

// Hebrew names of majors only (the unverified per-major figures in majors-data.js are not shipped).
const { MAJOR_HE } = new Function(read(plat + "/majors-data.js") + "; return { MAJOR_HE };")();

// Guides: correct the old psychometric description, and give the file its own registration-link helper.
let guides = read(plat + "/modules/37-0-guides-data.js")
  .replace(/regUrl\(/g, "__regUrl(")
  .replace(/"اعرف شو هو البسيخومتري وكيف مبني: كمّي، كلامي، وإنجليزي[^"]*"/,
    '"اعرف شو هو البسيخومتري: منذ كانون الأول 2026 صار «دو-تخصصي» (تفكير لفظي وتفكير كمي)، والإنجليزي صار امتحان منفصل اسمه «אמירנט». الامتحان متوفر بالعربي، ومواعيده بموقع المركز القُطري."');
if (guides.includes("كمّي، كلامي، وإنجليزي")) throw new Error("psychometric sentence in guides was not replaced");

const HE_ALL = new Function(read(plat + "/he-dict.js") + "; return HE;")();
const extra = fs.existsSync(dir + "/data/he-extra.json") ? JSON.parse(read(dir + "/data/he-extra.json")) : {};
const HE = { ...HE_ALL, ...extra };

const data = [
  read(plat + "/institutions.js").replace("const GENERAL_REQ =", "const __PLATFORM_GENERAL_REQ ="),
  "const MAJOR_HE = " + JSON.stringify(MAJOR_HE) + ";",
  read(dir + "/data/majors-verified.js"),
  read(dir + "/data/content.js"),
  "const __regUrl = (i) => i.reg || \"https://www.google.com/search?q=\" + encodeURIComponent(i.he);",
  guides,
].join("\n");
const app = read(dir + "/src/app.js");

// Ship only the dictionary entries this page can show.
const used = { ...extra };
const corpus = data + app + read(dir + "/src/page.html");
for (const [k, v] of Object.entries(HE)) if (corpus.includes(k.replace(/#/g, "")) || corpus.includes(k)) used[k] = v;
const out = read(dir + "/src/page.html")
  .replace("/*DATA*/", () => data + "\nconst HE = " + JSON.stringify(used) + ";")
  .replace("/*APP*/", () => app);
fs.writeFileSync(dir + "/index.html", out);
console.log(`built index.html (${(out.length / 1024).toFixed(0)} KB, ${Object.keys(used).length} Hebrew entries)`);

// Artifact version: the claude.ai viewer adds its own document skeleton, so drop ours (keep title, metas, styles, body).
const art = out.replace(/^<!doctype html>\s*<html[^>]*>\s*<head>\s*<meta charset="utf-8">\s*<meta name="viewport"[^>]*>\s*/i, "")
  .replace(/<\/head>\s*<body>/i, "").replace(/<\/body>\s*<\/html>\s*$/i, "")
  .replace("<style>", "<style>\nhtml { direction: rtl; }");
fs.writeFileSync(dir + "/artifact.html", art);
