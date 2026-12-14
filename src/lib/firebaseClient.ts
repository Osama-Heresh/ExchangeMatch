import { getApp, getApps, initializeApp } from 'firebase/app';
import type { FirebaseApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import type { Auth, User } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import type { Firestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import type { FirebaseStorage } from 'firebase/storage';

export interface FirebaseClientConfigStatus {
  configured: boolean;
  missingKeys: string[];
  projectId: string | null;
  authDomain: string | null;
  storageBucket: string | null;
}

const env = import.meta.env ?? {};

function readEnvStr(key: string): string {
  const val = env[key];
  return typeof val === 'string' ? val.trim() : '';
}

const rawFirebaseConfig = {
  apiKey: readEnvStr('VITE_FIREBASE_API_KEY'),
  authDomain: readEnvStr('VITE_FIREBASE_AUTH_DOMAIN'),
  projectId: readEnvStr('VITE_FIREBASE_PROJECT_ID'),
  storageBucket: readEnvStr('VITE_FIREBASE_STORAGE_BUCKET'),
  messagingSenderId: readEnvStr('VITE_FIREBASE_MESSAGING_SENDER_ID'),
  appId: readEnvStr('VITE_FIREBASE_APP_ID'),
};

const firestoreDatabaseId = readEnvStr('VITE_FIREBASE_DATABASE_ID');

const REQUIRED_CLIENT_KEYS: Array<[keyof typeof rawFirebaseConfig, string]> = [
  ['apiKey', 'VITE_FIREBASE_API_KEY'],
  ['authDomain', 'VITE_FIREBASE_AUTH_DOMAIN'],
  ['projectId', 'VITE_FIREBASE_PROJECT_ID'],
  ['appId', 'VITE_FIREBASE_APP_ID'],
];

export function getFirebaseClientStatus(): FirebaseClientConfigStatus {
  const missingKeys = REQUIRED_CLIENT_KEYS.filter(
    ([prop]) => !rawFirebaseConfig[prop] || rawFirebaseConfig[prop].startsWith('MY_')
  ).map(([, envName]) => envName);

  return {
    configured: missingKeys.length === 0,
    missingKeys,
    projectId: rawFirebaseConfig.projectId || null,
    authDomain: rawFirebaseConfig.authDomain || null,
    storageBucket: rawFirebaseConfig.storageBucket || null,
  };
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;
let cachedStorage: FirebaseStorage | null = null;
let connectionTested = false;

export function getFirebaseClient(): {
  configured: boolean;
  app: FirebaseApp | null;
  auth: Auth | null;
  db: Firestore | null;
  storage: FirebaseStorage | null;
} {
  const status = getFirebaseClientStatus();
  if (!status.configured) {
    return { configured: false, app: null, auth: null, db: null, storage: null };
  }

  if (!cachedApp) {
    cachedApp = getApps().length ? getApp() : initializeApp(rawFirebaseConfig);
    cachedAuth = getAuth(cachedApp);
    cachedDb =
      firestoreDatabaseId && firestoreDatabaseId !== '(default)'
        ? getFirestore(cachedApp, firestoreDatabaseId)
        : getFirestore(cachedApp);
    cachedStorage = rawFirebaseConfig.storageBucket ? getStorage(cachedApp) : null;
  }

  return {
    configured: true,
    app: cachedApp,
    auth: cachedAuth,
    db: cachedDb,
    storage: cachedStorage,
  };
}

export type FirestoreOperationType = 'create' | 'update' | 'delete' | 'list' | 'get' | 'write';

export interface FirestoreErrorInfo {
  error: string;
  operationType: FirestoreOperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: FirestoreOperationType,
  path: string | null
): never {
  const { auth } = getFirebaseClient();
  const currentUser = auth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: currentUser?.uid ?? null,
      email: currentUser?.email ?? null,
      emailVerified: currentUser?.emailVerified ?? null,
      isAnonymous: currentUser?.isAnonymous ?? null,
    },
  };
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnectionOnce(): Promise<{
  ok: boolean;
  message?: string;
}> {
  const { configured, db } = getFirebaseClient();
  if (!configured || !db) {
    return { ok: false, message: 'Firebase client config not set.' };
  }
  if (connectionTested) return { ok: true };
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, '_health', 'ping'));
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('client is offline')) {
      return { ok: false, message: 'Firestore client appears offline. Check project configuration.' };
    }
    // Permission denied on _health/ping still confirms live reachability to Firestore
    return { ok: true };
  }
}

export async function registerWithEmail(params: {
  email: string;
  password: string;
  displayName: string;
}): Promise<User> {
  const { configured, auth } = getFirebaseClient();
  if (!configured || !auth) {
    throw new Error('Firebase Authentication is not configured in environment variables.');
  }
  const cred = await createUserWithEmailAndPassword(auth, params.email.trim(), params.password);
  if (params.displayName.trim()) {
    await updateProfile(cred.user, { displayName: params.displayName.trim() });
  }
  await sendEmailVerification(cred.user).catch(() => undefined);
  return cred.user;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const { configured, auth } = getFirebaseClient();
  if (!configured || !auth) {
    throw new Error('Firebase Authentication is not configured in environment variables.');
  }
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function signInWithGooglePopup(): Promise<User> {
  const { configured, auth } = getFirebaseClient();
  if (!configured || !auth) {
    throw new Error('Firebase Authentication is not configured in environment variables.');
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function sendPasswordReset(email: string): Promise<void> {
  const { configured, auth } = getFirebaseClient();
  if (!configured || !auth) {
    throw new Error('Firebase Authentication is not configured in environment variables.');
  }
  await sendPasswordResetEmail(auth, email.trim());
}

export async function resendVerification(): Promise<void> {
  const { configured, auth } = getFirebaseClient();
  if (!configured || !auth || !auth.currentUser) {
    throw new Error('No active authenticated user to verify.');
  }
  await sendEmailVerification(auth.currentUser);
}

export async function signOutFirebaseUser(): Promise<void> {
  const { configured, auth } = getFirebaseClient();
  if (!configured || !auth) return;
  await signOut(auth);
}

export async function getFreshIdToken(forceRefresh = false): Promise<string | null> {
  const { configured, auth } = getFirebaseClient();
  if (!configured || !auth || !auth.currentUser) return null;
  try {
    return await auth.currentUser.getIdToken(forceRefresh);
  } catch {
    return null;
  }
}
