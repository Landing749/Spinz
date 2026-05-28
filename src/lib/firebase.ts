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

// ── Guard: skip Firebase init during SSR / static export ─────────────────────
const isBrowser = typeof window !== "undefined";

const firebaseConfig = {
  apiKey:            process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain:        process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL:       process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
  projectId:         process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket:     process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId:             process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Only initialize on the client where env vars are present
const getFirebaseApp = (): FirebaseApp => {
  if (getApps().length) return getApp();
  return initializeApp(firebaseConfig);
};

const getDb   = () => getDatabase(getFirebaseApp());
const getAuthInstance = () => getAuth(getFirebaseApp());

// ── Typed RTDB helpers ────────────────────────────────────────────────────────

export const dbSet = (path: string, value: unknown) =>
  set(ref(getDb(), path), value);

export const dbUpdate = (path: string, value: Record<string, unknown>) =>
  update(ref(getDb(), path), value);

export const dbRemove = (path: string) =>
  remove(ref(getDb(), path));

export const dbPush = async (path: string, value: unknown): Promise<string> => {
  const r = await push(ref(getDb(), path), value);
  return r.key!;
};

export const dbGet = async <T = unknown>(path: string): Promise<T | null> => {
  const snap: DataSnapshot = await get(ref(getDb(), path));
  return snap.val() as T | null;
};

export const dbSub = <T = unknown>(
  path: string,
  cb: (value: T | null) => void
): (() => void) => {
  if (!isBrowser) return () => {};
  const r: DatabaseReference = ref(getDb(), path);
  return onValue(r, (snap) => cb(snap.val() as T | null));
};

// ── Auth helpers ──────────────────────────────────────────────────────────────

export const signInEmail = (email: string, password: string) =>
  signInWithEmailAndPassword(getAuthInstance(), email, password);

export const registerEmail = (email: string, password: string) =>
  createUserWithEmailAndPassword(getAuthInstance(), email, password);

export const signInGoogle = () =>
  signInWithPopup(getAuthInstance(), new GoogleAuthProvider());

export const logOut = () => signOut(getAuthInstance());

export const onAuthChange = (cb: (user: FirebaseUser | null) => void) =>
  isBrowser ? onAuthStateChanged(getAuthInstance(), cb) : () => {};

export const auth = isBrowser ? getAuthInstance() : null;
export const db   = isBrowser ? getDb() : null;
