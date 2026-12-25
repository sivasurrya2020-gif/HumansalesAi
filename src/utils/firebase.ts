import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  doc,
  Firestore,
  FirestoreSettings,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

const firestoreSettings: FirestoreSettings & { useFetchStreams?: boolean } = {
  experimentalAutoDetectLongPolling: true,
  useFetchStreams: false,
};

function initDb(): Firestore {
  try {
    return initializeFirestore(app, firestoreSettings, firebaseConfig.firestoreDatabaseId);
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = initDb();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIRESTORE_DATABASE_ID = firebaseConfig.firestoreDatabaseId;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;
export async function testConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export function sanitizeDocId(raw: string): string {
  const cleaned = String(raw || 'item')
    .replace(/[^a-zA-Z0-9_\-]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 120);
  return cleaned || `doc_${Date.now()}`;
}

export function stripUndefined<T>(value: T): T {
  if (value === null || typeof value !== 'object') return value;
  if (value instanceof Date) return value.toISOString() as unknown as T;
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefined(item)) as unknown as T;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (v !== undefined) {
      out[k] = stripUndefined(v);
    }
  }
  return out as T;
}

export interface FormattedAuthError {
  message: string;
  code: string;
  emailPasswordDisabled?: boolean;
}

export function formatAuthError(err: unknown): FormattedAuthError {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code: string }).code) : '';

  switch (code) {
    case 'auth/email-already-in-use':
      return { code, message: 'An account with this email address already exists. Please log in instead.' };
    case 'auth/invalid-email':
      return { code, message: 'Please enter a valid email address.' };
    case 'auth/weak-password':
      return {
        code,
        message: 'Password is too weak. Use at least 8 characters with uppercase, lowercase, and a number.',
      };
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return { code, message: 'Incorrect email address or password. Please check and try again.' };
    case 'auth/missing-password':
      return { code, message: 'Please enter your password.' };
    case 'auth/user-disabled':
      return { code, message: 'This account has been disabled. Please contact support.' };
    case 'auth/user-token-expired':
    case 'auth/invalid-user-token':
      return { code, message: 'Your session has expired. Please sign in again to continue.' };
    case 'auth/too-many-requests':
      return { code, message: 'Too many attempts. Please wait a few minutes before trying again.' };
    case 'auth/popup-closed-by-user':
      return { code, message: 'Google sign-in window was closed before finishing.' };
    case 'auth/cancelled-popup-request':
      return { code, message: 'Another sign-in window is already open. Please finish or close it first.' };
    case 'auth/popup-blocked':
      return { code, message: 'Your browser blocked the sign-in popup. Please allow popups and try again.' };
    case 'auth/unauthorized-domain':
      return {
        code,
        message:
          'This domain is not yet authorized for sign-in. Add it in Firebase Console → Authentication → Settings → Authorized domains.',
      };
    case 'auth/requires-recent-login':
      return {
        code,
        message: 'For your security, please log out and log back in before updating sensitive account details.',
      };
    case 'auth/operation-not-allowed':
      return {
        code,
        emailPasswordDisabled: true,
        message:
          'Email/Password sign-in is not enabled yet in Firebase Console. Enable it under Authentication → Sign-in method → Email/Password, or use Continue with Google.',
      };
    case 'auth/network-request-failed':
      return { code, message: 'Network error. Please check your internet connection and try again.' };
    default:
      return {
        code: code || 'unknown',
        message:
          err instanceof Error
            ? err.message.replace(/^Firebase:\s*/i, '').replace(/\(auth\/[^)]+\)\.?/i, '').trim() ||
              'Authentication failed. Please try again.'
            : 'Authentication failed. Please try again.',
      };
  }
}
