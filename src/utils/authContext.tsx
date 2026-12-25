import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  User,
  verifyBeforeUpdateEmail,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  AccentPreference,
  AppSettings,
  DifficultyLevel,
  MarketCountry,
  WhisperCoachMode,
} from '../types';
import {
  auth,
  db,
  formatAuthError,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from './firebase';

export type EnglishPreference = 'British' | 'American' | 'Australian' | 'International';

export interface UserProfileDoc {
  ownerId: string;
  fullName: string;
  photoUrl: string;
  role: 'user';
  plan: 'free';
  workspaceType: 'personal';
  englishPreference: EnglishPreference;
  accentPreference: AccentPreference;
  defaultDifficulty: DifficultyLevel;
  defaultOfferPrice: number;
  defaultIndustry: string;
  defaultMarket: MarketCountry;
  showLiveEmotionPanel: boolean;
  realisticTypingSpeed: boolean;
  enableVoiceReadout: boolean;
  theme: 'dark' | 'light';
  whisperCoachMode: WhisperCoachMode;
  dailyGoals?: {
    conversations: number;
    completedRoleplays: number;
    appointments: number;
    objectionsHandled: number;
  };
  voiceSettings?: {
    autoReadReplies: boolean;
    preferredAccent: AccentPreference;
  };
  termsAcceptedAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfileDoc | null;
  privateEmail: string;
  authReady: boolean;
  authBusy: boolean;
  emailPasswordNotice: boolean;
  sessionNotice: string | null;
  clearSessionNotice: () => void;
  registerWithEmail: (input: {
    fullName: string;
    email: string;
    password: string;
    rememberMe?: boolean;
  }) => Promise<{ ok: boolean; error?: string; verificationSent?: boolean }>;
  loginWithEmail: (input: {
    email: string;
    password: string;
    rememberMe?: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  loginWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  requestPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  resendVerificationEmail: () => Promise<{ ok: boolean; error?: string }>;
  updateUserProfile: (patch: {
    fullName?: string;
    photoUrl?: string;
    englishPreference?: EnglishPreference;
    settings?: Partial<AppSettings>;
    dailyGoals?: UserProfileDoc['dailyGoals'];
    voiceSettings?: UserProfileDoc['voiceSettings'];
  }) => Promise<{ ok: boolean; error?: string }>;
  updateUserEmailSecure: (
    newEmail: string,
    currentPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  changeUserPassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function sanitizeHttpsUrl(url?: string | null): string {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';
  if (/^https:\/\//i.test(trimmed) && trimmed.length <= 500) return trimmed;
  return '';
}

function buildDefaultProfile(uid: string, fullName: string, photoUrl = ''): UserProfileDoc {
  return {
    ownerId: uid,
    fullName: (fullName || 'Sales Professional').trim().slice(0, 120) || 'Sales Professional',
    photoUrl: sanitizeHttpsUrl(photoUrl),
    role: 'user',
    plan: 'free',
    workspaceType: 'personal',
    englishPreference: 'British',
    accentPreference: 'british',
    defaultDifficulty: 'Beginner',
    defaultOfferPrice: 3000,
    defaultIndustry: 'Business Coaching',
    defaultMarket: 'UK',
    showLiveEmotionPanel: true,
    realisticTypingSpeed: true,
    enableVoiceReadout: false,
    theme: 'dark',
    whisperCoachMode: 'beginner',
    dailyGoals: {
      conversations: 6,
      completedRoleplays: 4,
      appointments: 1,
      objectionsHandled: 2,
    },
    voiceSettings: {
      autoReadReplies: false,
      preferredAccent: 'british',
    },
    termsAcceptedAt: new Date().toISOString(),
  };
}

async function ensureUserDocs(
  firebaseUser: User,
  overrideName?: string
): Promise<{ profile: UserProfileDoc; email: string }> {
  const uid = firebaseUser.uid;
  const userPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/account`;
  const userRef = doc(db, 'users', uid);
  const privateRef = doc(db, 'users', uid, 'private', 'account');

  let profileData: UserProfileDoc;
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      profileData = snap.data() as UserProfileDoc;
    } else {
      const defaults = buildDefaultProfile(
        uid,
        overrideName || firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Sales Professional',
        firebaseUser.photoURL || ''
      );
      await setDoc(userRef, {
        ...defaults,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      profileData = defaults;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }

  let storedEmail = firebaseUser.email || '';
  try {
    const pSnap = await getDoc(privateRef);
    if (!pSnap.exists() && firebaseUser.email) {
      await setDoc(privateRef, {
        ownerId: uid,
        email: firebaseUser.email.slice(0, 254),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      storedEmail = firebaseUser.email;
    } else if (pSnap.exists()) {
      const pData = pSnap.data();
      storedEmail = String(pData?.email || firebaseUser.email || '');
      // Keep private account email in sync after user verifies a new email
      if (firebaseUser.email && storedEmail !== firebaseUser.email) {
        await updateDoc(privateRef, {
          email: firebaseUser.email.slice(0, 254),
          updatedAt: serverTimestamp(),
        });
        storedEmail = firebaseUser.email;
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, privatePath);
  }

  return { profile: profileData, email: storedEmail };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileDoc | null>(null);
  const [privateEmail, setPrivateEmail] = useState('');
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [emailPasswordNotice, setEmailPasswordNotice] = useState(false);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);
  const busyRef = useRef(false);

  const clearSessionNotice = useCallback(() => setSessionNotice(null), []);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setProfile(null);
        setPrivateEmail('');
        setAuthReady(true);
        return;
      }
      setUser(fbUser);
      try {
        // Confirm session token is still valid when resuming a persisted login
        const { profile: loadedProfile, email } = await ensureUserDocs(fbUser);
        setProfile(loadedProfile);
        setPrivateEmail(email);
        setSessionNotice(null);
      } catch (err) {
        console.error('Could not load user profile:', err);
        const formatted = formatAuthError(err);
        if (
          formatted.code === 'auth/user-token-expired' ||
          formatted.code === 'auth/invalid-user-token'
        ) {
          setSessionNotice(formatted.message);
          await signOut(auth).catch(() => {});
          setUser(null);
          setProfile(null);
          setPrivateEmail('');
        }
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  const registerWithEmail: AuthContextValue['registerWithEmail'] = useCallback(
    async ({ fullName, email, password, rememberMe = true }) => {
      if (busyRef.current) return { ok: false, error: 'Please wait for the current request to finish.' };
      busyRef.current = true;
      setAuthBusy(true);
      setSessionNotice(null);
      try {
        await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const trimmedName = fullName.trim().slice(0, 120);
        await updateProfile(cred.user, { displayName: trimmedName });
        const { profile: created, email: storedEmail } = await ensureUserDocs(cred.user, trimmedName);
        setUser(cred.user);
        setProfile(created);
        setPrivateEmail(storedEmail);
        let verificationSent = false;
        try {
          await sendEmailVerification(cred.user);
          verificationSent = true;
        } catch {
          // Non-fatal if verification email rate limited
        }
        setEmailPasswordNotice(false);
        return { ok: true, verificationSent };
      } catch (err) {
        const f = formatAuthError(err);
        if (f.emailPasswordDisabled) setEmailPasswordNotice(true);
        return { ok: false, error: f.message };
      } finally {
        busyRef.current = false;
        setAuthBusy(false);
      }
    },
    []
  );

  const loginWithEmail: AuthContextValue['loginWithEmail'] = useCallback(
    async ({ email, password, rememberMe = true }) => {
      if (busyRef.current) return { ok: false, error: 'Please wait for the current request to finish.' };
      busyRef.current = true;
      setAuthBusy(true);
      setSessionNotice(null);
      try {
        await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        const { profile: loaded, email: storedEmail } = await ensureUserDocs(cred.user);
        setUser(cred.user);
        setProfile(loaded);
        setPrivateEmail(storedEmail);
        setEmailPasswordNotice(false);
        return { ok: true };
      } catch (err) {
        const f = formatAuthError(err);
        if (f.emailPasswordDisabled) setEmailPasswordNotice(true);
        return { ok: false, error: f.message };
      } finally {
        busyRef.current = false;
        setAuthBusy(false);
      }
    },
    []
  );

  const loginWithGoogle: AuthContextValue['loginWithGoogle'] = useCallback(async () => {
    if (busyRef.current) return { ok: false, error: 'Please wait for the current request to finish.' };
    busyRef.current = true;
    setAuthBusy(true);
    setSessionNotice(null);
    try {
      await setPersistence(auth, browserLocalPersistence);
      const cred = await signInWithPopup(auth, googleProvider);
      const { profile: loaded, email: storedEmail } = await ensureUserDocs(cred.user);
      setUser(cred.user);
      setProfile(loaded);
      setPrivateEmail(storedEmail);
      setEmailPasswordNotice(false);
      return { ok: true };
    } catch (err) {
      const f = formatAuthError(err);
      return { ok: false, error: f.message };
    } finally {
      busyRef.current = false;
      setAuthBusy(false);
    }
  }, []);

  const requestPasswordReset: AuthContextValue['requestPasswordReset'] = useCallback(async (email) => {
    if (busyRef.current) return { ok: false, error: 'Please wait for the current request to finish.' };
    busyRef.current = true;
    setAuthBusy(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return { ok: true };
    } catch (err) {
      const f = formatAuthError(err);
      return { ok: false, error: f.message };
    } finally {
      busyRef.current = false;
      setAuthBusy(false);
    }
  }, []);

  const resendVerificationEmail: AuthContextValue['resendVerificationEmail'] = useCallback(async () => {
    if (!auth.currentUser) return { ok: false, error: 'You are not signed in.' };
    try {
      await sendEmailVerification(auth.currentUser);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: formatAuthError(err).message };
    }
  }, []);

  const updateUserProfile: AuthContextValue['updateUserProfile'] = useCallback(
    async (patch) => {
      const fbUser = auth.currentUser;
      if (!fbUser || !profile) return { ok: false, error: 'You must be logged in.' };
      const uid = fbUser.uid;
      const updates: Record<string, unknown> = { updatedAt: serverTimestamp() };
      const localUpdates: Partial<UserProfileDoc> = {};

      if (patch.fullName !== undefined) {
        const clean = patch.fullName.trim().slice(0, 120);
        if (!clean) return { ok: false, error: 'Name cannot be empty.' };
        updates.fullName = clean;
        localUpdates.fullName = clean;
      }
      if (patch.photoUrl !== undefined) {
        const cleanUrl = patch.photoUrl.trim();
        if (cleanUrl && !/^https:\/\//i.test(cleanUrl)) {
          return { ok: false, error: 'Profile photo URL must start with https://' };
        }
        updates.photoUrl = cleanUrl.slice(0, 500);
        localUpdates.photoUrl = cleanUrl.slice(0, 500);
      }
      if (patch.englishPreference !== undefined) {
        updates.englishPreference = patch.englishPreference;
        localUpdates.englishPreference = patch.englishPreference;
      }
      if (patch.dailyGoals !== undefined) {
        updates.dailyGoals = patch.dailyGoals;
        localUpdates.dailyGoals = patch.dailyGoals;
      }
      if (patch.voiceSettings !== undefined) {
        updates.voiceSettings = patch.voiceSettings;
        localUpdates.voiceSettings = patch.voiceSettings;
      }
      if (patch.settings) {
        const s = patch.settings;
        if (s.displayName !== undefined && s.displayName.trim()) {
          updates.fullName = s.displayName.trim().slice(0, 120);
          localUpdates.fullName = s.displayName.trim().slice(0, 120);
        }
        if (s.defaultDifficulty !== undefined) {
          updates.defaultDifficulty = s.defaultDifficulty;
          localUpdates.defaultDifficulty = s.defaultDifficulty;
        }
        if (s.defaultOfferPrice !== undefined) {
          updates.defaultOfferPrice = Math.max(0, Math.min(10000000, Number(s.defaultOfferPrice) || 0));
          localUpdates.defaultOfferPrice = updates.defaultOfferPrice as number;
        }
        if (s.defaultIndustry !== undefined) {
          updates.defaultIndustry = s.defaultIndustry.slice(0, 100);
          localUpdates.defaultIndustry = updates.defaultIndustry as string;
        }
        if (s.defaultMarket !== undefined) {
          updates.defaultMarket = s.defaultMarket;
          localUpdates.defaultMarket = s.defaultMarket;
        }
        if (s.defaultAccent !== undefined) {
          updates.accentPreference = s.defaultAccent;
          localUpdates.accentPreference = s.defaultAccent;
        }
        if (s.showLiveEmotionPanel !== undefined) {
          updates.showLiveEmotionPanel = s.showLiveEmotionPanel;
          localUpdates.showLiveEmotionPanel = s.showLiveEmotionPanel;
        }
        if (s.realisticTypingSpeed !== undefined) {
          updates.realisticTypingSpeed = s.realisticTypingSpeed;
          localUpdates.realisticTypingSpeed = s.realisticTypingSpeed;
        }
        if (s.enableVoiceReadout !== undefined) {
          updates.enableVoiceReadout = s.enableVoiceReadout;
          localUpdates.enableVoiceReadout = s.enableVoiceReadout;
        }
        if (s.theme !== undefined) {
          updates.theme = s.theme;
          localUpdates.theme = s.theme;
        }
        if (s.whisperCoachMode !== undefined) {
          updates.whisperCoachMode = s.whisperCoachMode;
          localUpdates.whisperCoachMode = s.whisperCoachMode;
        }
      }

      try {
        await updateDoc(doc(db, 'users', uid), updates);
        if (localUpdates.fullName || localUpdates.photoUrl !== undefined) {
          await updateProfile(fbUser, {
            displayName: localUpdates.fullName ?? fbUser.displayName,
            photoURL: localUpdates.photoUrl !== undefined ? localUpdates.photoUrl || null : fbUser.photoURL,
          });
        }
        setProfile((prev) => (prev ? { ...prev, ...localUpdates } : prev));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Could not update profile.' };
      }
    },
    [profile]
  );

  const updateUserEmailSecure: AuthContextValue['updateUserEmailSecure'] = useCallback(
    async (newEmail, currentPassword) => {
      const fbUser = auth.currentUser;
      if (!fbUser || !fbUser.email) return { ok: false, error: 'Not signed in with an email account.' };
      try {
        const cred = EmailAuthProvider.credential(fbUser.email, currentPassword);
        await reauthenticateWithCredential(fbUser, cred);
        await verifyBeforeUpdateEmail(fbUser, newEmail.trim());
        return { ok: true };
      } catch (err) {
        return { ok: false, error: formatAuthError(err).message };
      }
    },
    []
  );

  const changeUserPassword: AuthContextValue['changeUserPassword'] = useCallback(
    async (currentPassword, newPassword) => {
      const fbUser = auth.currentUser;
      if (!fbUser || !fbUser.email) return { ok: false, error: 'Not signed in with an email account.' };
      try {
        const cred = EmailAuthProvider.credential(fbUser.email, currentPassword);
        await reauthenticateWithCredential(fbUser, cred);
        await updatePassword(fbUser, newPassword);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: formatAuthError(err).message };
      }
    },
    []
  );

  const refreshUser = useCallback(async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    setUser(auth.currentUser);
    const { profile: loaded, email } = await ensureUserDocs(auth.currentUser);
    setProfile(loaded);
    setPrivateEmail(email);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setUser(null);
    setProfile(null);
    setPrivateEmail('');
  }, []);

  const getIdToken = useCallback(async () => {
    if (!auth.currentUser) return null;
    try {
      return await auth.currentUser.getIdToken();
    } catch {
      return null;
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        privateEmail,
        authReady,
        authBusy,
        emailPasswordNotice,
        sessionNotice,
        clearSessionNotice,
        registerWithEmail,
        loginWithEmail,
        loginWithGoogle,
        requestPasswordReset,
        resendVerificationEmail,
        updateUserProfile,
        updateUserEmailSecure,
        changeUserPassword,
        refreshUser,
        logout,
        getIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
