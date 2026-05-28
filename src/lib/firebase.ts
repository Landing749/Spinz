import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import {
  getDatabase,
  ref,
  set,
  get,
  update,
  remove,
  push,
  onValue,
  type DatabaseReference,
  type DataSnapshot,
} from "firebase/database";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  type User as FirebaseUser,
} from "firebase/auth";

// ── Config (all values come from env vars) ────────────────────────────────────
const firebaseConfig = {
  apiKey:            process.env.NEXT_PUBLIC_FIREBASE_API_KEY!,
  authDomain:        process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!,
  databaseURL:       process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL!,
  projectId:         process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
  storageBucket:     process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET!,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!,
  appId:             process.env.NEXT_PUBLIC_FIREBASE_APP_ID!,
};

// ── Singleton init ────────────────────────────────────────────────────────────
const app: FirebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
const db   = getDatabase(app);
const auth = getAuth(app);

// ── Typed RTDB helpers ────────────────────────────────────────────────────────

/** Write (overwrite) a value at a path */
export const dbSet = (path: string, value: unknown) =>
  set(ref(db, path), value);

/** Partial update at a path */
export const dbUpdate = (path: string, value: Record<string, unknown>) =>
  update(ref(db, path), value);

/** Delete a node */
export const dbRemove = (path: string) =>
  remove(ref(db, path));

/** Push a new child and return its key */
export const dbPush = async (path: string, value: unknown): Promise<string> => {
  const r = await push(ref(db, path), value);
  return r.key!;
};

/** One-time read */
export const dbGet = async <T = unknown>(path: string): Promise<T | null> => {
  const snap: DataSnapshot = await get(ref(db, path));
  return snap.val() as T | null;
};

/** Real-time subscription — returns an unsubscribe function */
export const dbSub = <T = unknown>(
  path: string,
  cb: (value: T | null) => void
): (() => void) => {
  const r: DatabaseReference = ref(db, path);
  return onValue(r, (snap) => cb(snap.val() as T | null));
};

// ── Auth helpers ──────────────────────────────────────────────────────────────

export const signInEmail = (email: string, password: string) =>
  signInWithEmailAndPassword(auth, email, password);

export const registerEmail = (email: string, password: string) =>
  createUserWithEmailAndPassword(auth, email, password);

export const signInGoogle = () =>
  signInWithPopup(auth, new GoogleAuthProvider());

export const logOut = () => signOut(auth);

export const onAuthChange = (cb: (user: FirebaseUser | null) => void) =>
  onAuthStateChanged(auth, cb);

export { auth, db };
