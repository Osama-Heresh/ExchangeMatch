import fs from 'node:fs';
import { cert, getApp, getApps, initializeApp } from 'firebase-admin/app';
import type { App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import type { Auth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import type { Firestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import type { Storage } from 'firebase-admin/storage';

export interface FirebaseAdminStatus {
  configured: boolean;
  authReady: boolean;
  firestoreReady: boolean;
  storageReady: boolean;
  projectId: string | null;
  databaseId: string;
  storageBucket: string | null;
  reason?: string;
}

let cachedAdminApp: App | null = null;
let initAttempted = false;
let initError: string | null = null;

function cleanEnv(name: string): string {
  const val = process.env[name];
  if (!val) return '';
  const trimmed = val.trim();
  if (trimmed.startsWith('MY_')) return '';
  return trimmed;
}

function getConfiguredProjectId(): string {
  return cleanEnv('FIREBASE_PROJECT_ID') || cleanEnv('VITE_FIREBASE_PROJECT_ID');
}

export function getConfiguredStorageBucket(): string {
  return cleanEnv('FIREBASE_STORAGE_BUCKET') || cleanEnv('VITE_FIREBASE_STORAGE_BUCKET');
}

export function getConfiguredDatabaseId(): string {
  return cleanEnv('FIREBASE_DATABASE_ID') || cleanEnv('VITE_FIREBASE_DATABASE_ID') || '(default)';
}

function initAdminApp(): App | null {
  if (cachedAdminApp) return cachedAdminApp;
  if (initAttempted) return null;
  initAttempted = true;

  const projectId = getConfiguredProjectId();
  const clientEmail = cleanEnv('FIREBASE_CLIENT_EMAIL');
  const rawPrivateKey = cleanEnv('FIREBASE_PRIVATE_KEY');
  const credsFile = cleanEnv('GOOGLE_APPLICATION_CREDENTIALS');
  const storageBucket = getConfiguredStorageBucket();

  if (!projectId && !credsFile) {
    initError =
      'Firebase Admin SDK is not configured. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY (or GOOGLE_APPLICATION_CREDENTIALS) in server secrets.';
    return null;
  }

  try {
    if (getApps().length > 0) {
      cachedAdminApp = getApp();
      return cachedAdminApp;
    }

    if (clientEmail && rawPrivateKey && projectId) {
      const privateKey = rawPrivateKey.replace(/\\n/g, '\n');
      cachedAdminApp = initializeApp({
        credential: cert({
          projectId,
          clientEmail,
          privateKey,
        }),
        projectId,
        storageBucket: storageBucket || undefined,
      });
      return cachedAdminApp;
    }

    if (credsFile && fs.existsSync(credsFile)) {
      cachedAdminApp = initializeApp({
        projectId: projectId || undefined,
        storageBucket: storageBucket || undefined,
      });
      return cachedAdminApp;
    }

    // Fallback when running inside GCP with Application Default Credentials + explicit projectId
    if (projectId && cleanEnv('FIREBASE_USE_ADC') === 'true') {
      cachedAdminApp = initializeApp({
        projectId,
        storageBucket: storageBucket || undefined,
      });
      return cachedAdminApp;
    }

    initError =
      'Firebase Admin credentials incomplete. Supply FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY or GOOGLE_APPLICATION_CREDENTIALS.';
    return null;
  } catch (err) {
    initError = err instanceof Error ? err.message : 'Firebase Admin initialization failed.';
    return null;
  }
}

export function getFirebaseAdminServices(): {
  configured: boolean;
  app: App | null;
  auth: Auth | null;
  db: Firestore | null;
  storage: Storage | null;
} {
  const app = initAdminApp();
  if (!app) {
    return { configured: false, app: null, auth: null, db: null, storage: null };
  }

  const dbId = getConfiguredDatabaseId();
  const db = dbId && dbId !== '(default)' ? getFirestore(app, dbId) : getFirestore(app);
  const auth = getAuth(app);
  const storage = getConfiguredStorageBucket() ? getStorage(app) : null;

  return { configured: true, app, auth, db, storage };
}

export function getFirebaseAdminStatus(): FirebaseAdminStatus {
  const services = getFirebaseAdminServices();
  const projectId = getConfiguredProjectId() || null;
  const storageBucket = getConfiguredStorageBucket() || null;
  return {
    configured: services.configured,
    authReady: Boolean(services.auth),
    firestoreReady: Boolean(services.db),
    storageReady: Boolean(services.storage && storageBucket),
    projectId,
    databaseId: getConfiguredDatabaseId(),
    storageBucket,
    reason: services.configured ? undefined : initError || 'Firebase Admin SDK not configured.',
  };
}
