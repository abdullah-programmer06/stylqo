import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as fbSignOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  writeBatch,
  deleteDoc,
} from 'firebase/firestore';

export const ADMIN_EMAIL = 'stylqo@gmail.com';

export function isOwnerEmail(email) {
  return String(email || '').trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

export function isAdminEmail(email, additionalAdmins = []) {
  const normalized = String(email || '').trim().toLowerCase();
  if (!normalized) return false;
  if (normalized === ADMIN_EMAIL.toLowerCase()) return true;
  return (additionalAdmins || []).some(
    (e) => String(e || '').trim().toLowerCase() === normalized
  );
}

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyCyUX9Lg3Zw_zFmkEG2A1E4Npq3mV96ZtY',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'stylqo-3e7ee.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'stylqo-3e7ee',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'stylqo-3e7ee.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '143944420396',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:143944420396:web:1fd45ca30389829ecdd589',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId
);

let app = null;
let auth = null;
let db = null;
let googleProvider = null;

if (isFirebaseConfigured) {
  app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });
}

export { auth, db, googleProvider };

export async function loginWithGoogle() {
  if (!auth || !googleProvider) {
    throw new Error('Firebase is not configured. Add your Firebase keys to .env');
  }
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function loginWithEmail(email, password) {
  if (!auth) throw new Error('Firebase is not configured');
  const result = await signInWithEmailAndPassword(auth, email, password);
  return result.user;
}

export async function registerWithEmail({ name, email, password }) {
  if (!auth) throw new Error('Firebase is not configured');
  const result = await createUserWithEmailAndPassword(auth, email, password);
  if (name) {
    await updateProfile(result.user, { displayName: name });
  }
  return result.user;
}

export async function logoutFirebase() {
  if (!auth) return;
  await fbSignOut(auth);
}

export function subscribeAuth(callback) {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

// Firestore Store Document (collection: "stylqo", doc: "store")
export async function fetchStoreFromFirestore() {
  if (!db) return null;
  const snap = await getDoc(doc(db, 'stylqo', 'store'));
  return snap.exists() ? snap.data() : null;
}

export async function saveStoreToFirestore(storeData) {
  if (!db) return false;
  await setDoc(doc(db, 'stylqo', 'store'), storeData);
  return true;
}

export function subscribeStoreFirestore(callback) {
  if (!db) return () => {};
  return onSnapshot(doc(db, 'stylqo', 'store'), (snap) => {
    if (snap.exists()) callback(snap.data());
  });
}

// Firestore Orders Collection (collection: "orders")
export async function fetchOrdersFromFirestore() {
  if (!db) return [];
  const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data());
}

export async function saveOrderToFirestore(order) {
  if (!db || !order?.id) return false;
  await setDoc(doc(db, 'orders', order.id), order);
  return true;
}

export async function saveAllOrdersToFirestore(orders) {
  if (!db) return false;
  const existingSnap = await getDocs(collection(db, 'orders'));
  const batch = writeBatch(db);
  const keepIds = new Set(orders.map((o) => o.id));
  existingSnap.docs.forEach((d) => {
    if (!keepIds.has(d.id)) {
      batch.delete(d.ref);
    }
  });
  orders.forEach((order) => {
    if (order?.id) {
      batch.set(doc(db, 'orders', order.id), order);
    }
  });
  await batch.commit();
  return true;
}

export async function deleteOrderFromFirestore(orderId) {
  if (!db || !orderId) return false;
  await deleteDoc(doc(db, 'orders', orderId));
  return true;
}

export function subscribeOrdersFirestore(callback) {
  if (!db) return () => {};
  const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => d.data()));
  });
}
