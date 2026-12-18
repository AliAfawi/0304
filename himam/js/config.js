/* ===== إعدادات المشروع ===== */
export const firebaseConfig = {
  apiKey: "AIzaSyCa677ukVm8pvz6_yB_gKSHJeEWnDOEJEw",
  authDomain: "osaka-ae985.firebaseapp.com",
  projectId: "osaka-ae985",
  storageBucket: "osaka-ae985.firebasestorage.app",
  messagingSenderId: "52524251209",
  appId: "1:52524251209:web:38a0f949d7e6d51a73a798",
  measurementId: "G-X8P8D9XC6T"
};

export const APP = {
  name: "شبيبة همم",
  tagline: "نظام إدارة الفروع والمنهاج",
  movement: "حركة همم — حركة شبيبة إسلامية",
  /* مدّة اللقاء الأسبوعي بين المغرب والعشاء (بالدقائق) */
  sessionMinutes: 75,
  /* يوم تجهيز الحقيبة الأسبوعية: 6 = السبت */
  packDay: 6,
  budgetDefault: 500
};

export const REGIONS = ["المركز", "الشمال", "الجنوب"];
export const GRADES  = [5, 6, 7, 8, 9, 10];
export const DAYS    = ["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];

export const ROLES = {
  admin:  { label: "مدير عام",     rank: 3 },
  region: { label: "مركز منطقة",   rank: 2 },
  guide:  { label: "مرشد",         rank: 1 }
};

/* قالب اللقاء الأسبوعي — يُستعمل في حقيبة المرشد والعرض */
export const SESSION_TEMPLATE = [
  { min: 10, key: "open",      title: "افتتاحية وقراءة قرآن",  hint: "ترحيب، تلاوة قصيرة، مراجعة تحدي الأسبوع الماضي" },
  { min: 10, key: "ice",       title: "كسر الجليد",            hint: "لعبة قصيرة تهيّئ المجموعة" },
  { min: 10, key: "warmup",    title: "مدخل ذهني",             hint: "سؤال أو سيناريو يفتح الموضوع" },
  { min: 15, key: "core",      title: "المحور الأساسي",        hint: "آيات، أحاديث، تفكيك المفهوم" },
  { min: 20, key: "activity",  title: "الفعالية المركزية",     hint: "عمل مجموعات + عرض" },
  { min: 10, key: "close",     title: "تلخيص وتحدٍّ عملي",     hint: "جملة من كل طالب + تحدي الأسبوع + تقييم سريع" }
];
