import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  getAuth,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { Firestore, doc, getDoc, getFirestore, onSnapshot, setDoc } from 'firebase/firestore';
import type { Memo, MemoFolder, Task, UserProfile } from '../types';

export type FirebaseWorkspaceSnapshot = {
  profile: UserProfile;
  folders: MemoFolder[];
  tasks: Task[];
  memos: Memo[];
  updatedAt: number;
};

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY?.trim() || '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() || '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim() || '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() || '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID?.trim() || '',
};

export const googleOAuthConfig = {
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || '',
  androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID?.trim() || '',
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() || '',
};

export function isFirebaseConfigured(): boolean {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;

export function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured()) return null;
  if (cachedApp) return cachedApp;
  cachedApp = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  return cachedApp;
}

export function getFirebaseAuth(): Auth | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!cachedAuth) cachedAuth = getAuth(app);
  return cachedAuth;
}

export function getFirebaseDb(): Firestore | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!cachedDb) cachedDb = getFirestore(app);
  return cachedDb;
}

function initialsFromUser(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.trim().slice(0, 2).toUpperCase() || 'M';
}

export function profileFromFirebaseUser(user: User): UserProfile {
  const name = user.displayName?.trim() || user.email?.split('@')[0] || 'Memoa';
  const email = user.email?.trim() || '';
  return { name, email, initials: initialsFromUser(name) };
}

/** Strips `undefined` recursively because Firestore rejects `undefined` field values. */
function stripUndefined<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export async function firebaseRegister(name: string, email: string, password: string): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) throw new Error('Firebase belum dikonfigurasi di .env.local');
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (name.trim()) {
    await updateProfile(credential.user, { displayName: name.trim() });
  }
  return credential.user;
}

export async function firebaseLogin(email: string, password: string): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) throw new Error('Firebase belum dikonfigurasi di .env.local');
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  return credential.user;
}

export async function firebaseLoginWithGooglePopup(): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) throw new Error('Firebase belum dikonfigurasi di .env.local');
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function firebaseLoginWithGoogleIdToken(idToken: string): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) throw new Error('Firebase belum dikonfigurasi di .env.local');
  const credential = GoogleAuthProvider.credential(idToken);
  const result = await signInWithCredential(auth, credential);
  return result.user;
}

export async function firebaseSignOut(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) return;
  await signOut(auth);
}

export async function firebasePullUserData(uid: string): Promise<FirebaseWorkspaceSnapshot | null> {
  const db = getFirebaseDb();
  if (!db) return null;
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  return snap.data() as FirebaseWorkspaceSnapshot;
}

export async function firebasePushUserData(uid: string, payload: Omit<FirebaseWorkspaceSnapshot, 'updatedAt'>): Promise<number> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firestore tidak aktif');
  const updatedAt = Date.now();
  const clean = stripUndefined({
    profile: payload.profile,
    folders: payload.folders,
    tasks: payload.tasks,
    memos: payload.memos,
    updatedAt,
  });
  await setDoc(doc(db, 'users', uid), clean, { merge: true });
  return updatedAt;
}

export function firebaseSubscribeUserData(
  uid: string,
  onSnapshotData: (data: FirebaseWorkspaceSnapshot) => void,
): () => void {
  const db = getFirebaseDb();
  if (!db) return () => undefined;
  return onSnapshot(doc(db, 'users', uid), (snap) => {
    if (snap.exists()) {
      onSnapshotData(snap.data() as FirebaseWorkspaceSnapshot);
    }
  });
}
