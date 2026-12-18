/* ===== Firebase: المصادقة وقاعدة البيانات ===== */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged, sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore, collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc,
  deleteDoc, query, where, orderBy, writeBatch, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./config.js";

const app  = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db   = getFirestore(app);

/* ---------- المصادقة ---------- */
export const login  = (email, pass) => signInWithEmailAndPassword(auth, email.trim(), pass);
export const logout = () => signOut(auth);
export const resetPassword = email => sendPasswordResetEmail(auth, email.trim());
export const onUser = cb => onAuthStateChanged(auth, cb);

export const AUTH_ERRORS = {
  "auth/invalid-email": "البريد الإلكتروني غير صحيح",
  "auth/user-not-found": "لا يوجد حساب بهذا البريد",
  "auth/wrong-password": "كلمة المرور غير صحيحة",
  "auth/invalid-credential": "البريد أو كلمة المرور غير صحيحة",
  "auth/too-many-requests": "محاولات كثيرة — انتظر قليلاً ثم أعد المحاولة",
  "auth/network-request-failed": "تعذّر الاتصال بالشبكة",
  "auth/user-disabled": "هذا الحساب معطّل"
};
export const authMsg = e => AUTH_ERRORS[e?.code] || "تعذّر تسجيل الدخول";

/* ---------- عمليات عامة ---------- */
const snapDoc = s => (s.exists() ? { id: s.id, ...s.data() } : null);
const snapAll = s => s.docs.map(d => ({ id: d.id, ...d.data() }));

export const getOne   = (path, id) => getDoc(doc(db, path, id)).then(snapDoc);
export const getAll   = path => getDocs(collection(db, path)).then(snapAll);
export const findWhere = (path, ...conds) =>
  getDocs(query(collection(db, path), ...conds)).then(snapAll);
export const create   = (path, data) =>
  addDoc(collection(db, path), { ...data, createdAt: serverTimestamp() }).then(r => r.id);
export const put      = (path, id, data) =>
  setDoc(doc(db, path, id), { ...data, updatedAt: serverTimestamp() }, { merge: true }).then(() => id);
export const patch    = (path, id, data) =>
  updateDoc(doc(db, path, id), { ...data, updatedAt: serverTimestamp() });
export const remove   = (path, id) => deleteDoc(doc(db, path, id));

/** كتابة جماعية بدفعات 400 مستند */
export async function bulkPut(path, rows, idOf) {
  let n = 0;
  for (let i = 0; i < rows.length; i += 400) {
    const b = writeBatch(db);
    for (const r of rows.slice(i, i + 400)) {
      const id = idOf ? idOf(r) : doc(collection(db, path)).id;
      const { _id, ...rest } = r;                       // _id حقل مساعد لا يُحفظ
      b.set(doc(db, path, id), { ...rest, updatedAt: serverTimestamp() }, { merge: true });
      n++;
    }
    await b.commit();
  }
  return n;
}

export { where, orderBy, serverTimestamp };
