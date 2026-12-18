/* سجلّ الشاشات والقائمة الجانبية — شبيبة هِمَم */
import dashboard  from "./dashboard.js";
import pack       from "./pack.js";
import curriculum from "./curriculum.js";
import plan       from "./plan.js";
import attendance from "./attendance.js";
import students   from "./students.js";
import branches   from "./branches.js";
import budget     from "./budget.js";
import settings   from "./settings.js";

export const VIEWS = {
  dashboard, pack, curriculum, plan, attendance, students, branches, budget, settings
};

export const NAV = [
  { sep: "المتابعة" },
  { route: "dashboard",  icon: "🏠" },
  { route: "pack",       icon: "🎒" },
  { sep: "المواد والتخطيط" },
  { route: "curriculum", icon: "📚" },
  { route: "plan",       icon: "🗓" },
  { sep: "الفروع والشبيبة" },
  { route: "attendance", icon: "✅" },
  { route: "students",   icon: "🧑‍🎓" },
  { route: "branches",   icon: "📍" },
  { route: "budget",     icon: "💰" },
  { sep: "النظام" },
  { route: "settings",   icon: "⚙️" }
];
