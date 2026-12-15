import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
} from 'firebase/firestore';
import {
  getDownloadURL,
  getStorage,
  ref,
  uploadBytes,
} from 'firebase/storage';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
auth.useDeviceLanguage();
export const storage = getStorage(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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
  path: string | null,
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

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return result.user;
}

export interface EmailRegistrationResult {
  user: User;
  verificationEmailSent: boolean;
  verificationError: string | null;
}

function formatAuthError(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err && 'message' in err) {
    return `[${String((err as { code: unknown }).code)}] ${String((err as { message: unknown }).message)}`;
  }
  return err instanceof Error ? err.message : String(err);
}

async function dispatchVerificationEmail(user: User): Promise<void> {
  if (typeof window !== 'undefined' && window.location?.origin) {
    try {
      await sendEmailVerification(user, {
        url: `${window.location.origin}/#login`,
        handleCodeInApp: false,
      });
      return;
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (
        code !== 'auth/unauthorized-continue-uri' &&
        code !== 'auth/invalid-continue-uri' &&
        code !== 'auth/missing-continue-uri'
      ) {
        throw err;
      }
    }
  }
  await sendEmailVerification(user);
}

export async function registerUserWithEmail(
  displayName: string,
  email: string,
  password: string,
): Promise<EmailRegistrationResult> {
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password);

  let verificationEmailSent = false;
  let verificationError: string | null = null;
  try {
    await dispatchVerificationEmail(result.user);
    verificationEmailSent = true;
  } catch (err) {
    console.error('[Firebase Auth] sendEmailVerification failed:', err);
    verificationError = formatAuthError(err);
  }

  const cleanName = displayName.trim();
  if (cleanName) {
    try {
      await updateProfile(result.user, { displayName: cleanName });
    } catch {
      // Keep account creation and verification dispatch intact if profile update fails.
    }
  }

  return {
    user: result.user,
    verificationEmailSent,
    verificationError,
  };
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function resendVerificationWithEmail(
  email: string,
  password: string,
): Promise<{ user: User; alreadyVerified: boolean; verificationSent: boolean }> {
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  await result.user.reload();
  if (result.user.emailVerified) {
    await result.user.getIdToken(true);
    return { user: result.user, alreadyVerified: true, verificationSent: false };
  }
  await dispatchVerificationEmail(result.user);
  return { user: result.user, alreadyVerified: false, verificationSent: true };
}

export async function sendVerificationToCurrentUser(): Promise<{
  sent: boolean;
  alreadyVerified: boolean;
}> {
  if (!auth.currentUser) {
    throw new Error('No signed-in user session found.');
  }
  await auth.currentUser.reload();
  if (auth.currentUser.emailVerified) {
    await auth.currentUser.getIdToken(true);
    return { sent: false, alreadyVerified: true };
  }
  await dispatchVerificationEmail(auth.currentUser);
  return { sent: true, alreadyVerified: false };
}

export async function reloadCurrentUser(): Promise<User | null> {
  if (!auth.currentUser) return null;
  await auth.currentUser.reload();
  await auth.currentUser.getIdToken(true);
  return auth.currentUser;
}

export async function signOutUser(): Promise<void> {
  await firebaseSignOut(auth);
}

/**
 * Resizes an uploaded image cleanly on an offscreen canvas before uploading to Firebase Storage
 * so college logos and team photos stay fast and bandwidth-efficient.
 */
async function optimizeImageBlob(file: File, maxDimension = 800): Promise<Blob> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid PNG, JPG, or WebP image file.');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Unable to read the selected image.'));
      image.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, targetW, targetH);
    const outputType = file.type === 'image/png' ? 'image/png' : 'image/webp';
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, outputType, 0.88),
    );
    return blob ?? file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadPortalImage(
  file: File,
  storagePath: string,
): Promise<string> {
  const optimizedBlob = await optimizeImageBlob(file);
  const storageRef = ref(storage, storagePath);
  const snapshot = await uploadBytes(storageRef, optimizedBlob, {
    contentType: optimizedBlob.type || file.type,
  });
  return getDownloadURL(snapshot.ref);
}
