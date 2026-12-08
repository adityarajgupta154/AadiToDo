import {
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { FirebaseError } from 'firebase/app';
import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { useToast } from '@/components/ui';
import { playSignInSound, playWrongPasswordSound } from '@/lib/audio';
import { auth, db, isFirebaseConfigured } from '@/lib/firebase';
import type { UserProfile } from '@/types';
import {
  loadCachedNotificationSettings,
  parseNotificationSettings,
  saveCachedNotificationSettings,
} from '@/utils/streakNotifications';
import { AuthContext } from './useAuth';
import { ensureUserDoc } from './userService';

const ALLOWED_EMAIL = (import.meta.env.VITE_ALLOWED_EMAIL ?? '').trim().toLowerCase();

function isAllowedEmail(email: string | null | undefined): boolean {
  if (!ALLOWED_EMAIL) return true;
  return (email ?? '').trim().toLowerCase() === ALLOWED_EMAIL;
}

function formatAuthError(err: unknown): string {
  if (err instanceof FirebaseError) {
    if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password') {
      return 'Incorrect email or password. Please check your credentials and try again.';
    }
    if (err.code === 'auth/user-not-found') {
      return 'Account not found. Please check your email address.';
    }
    if (err.code === 'auth/operation-not-allowed') {
      return 'Sign-in is currently disabled for this account.';
    }
    if (err.code === 'auth/too-many-requests') {
      return 'Too many attempts. Wait a moment and try again.';
    }
    if (err.code === 'permission-denied') {
      return 'Access denied for this account. Please sign in with the authorized email.';
    }
    return 'Authentication failed. Please try again.';
  }
  return err instanceof Error ? err.message : 'Authentication failed.';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    const cachedTheme = window.localStorage.getItem('ai-roadmap-theme');
    const activeTheme = profile?.theme ?? (cachedTheme === 'dark' ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark', activeTheme === 'dark');
    if (profile?.theme) {
      window.localStorage.setItem('ai-roadmap-theme', profile.theme);
    }
  }, [profile?.theme]);

  useEffect(() => {
    if (!auth || !isFirebaseConfigured) {
      setLoading(false);
      return;
    }

    let unsubscribeProfile: (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(auth, async (nextUser) => {
      unsubscribeProfile?.();
      unsubscribeProfile = undefined;

      if (nextUser && !isAllowedEmail(nextUser.email)) {
        await signOut(auth!);
        setUser(null);
        setProfile(null);
        setLoading(false);
        toast.error('Access restricted to the owner account.');
        return;
      }

      setUser(nextUser);
      if (nextUser) {
        try {
          const initialDoc = await ensureUserDoc(nextUser);
          setProfile(initialDoc);
          if (db) {
            unsubscribeProfile = onSnapshot(doc(db, 'users', nextUser.uid), (snap) => {
              if (!snap.exists()) return;
              const data = snap.data();
              const parsedNotif = data.notificationSettings
                ? parseNotificationSettings(data.notificationSettings)
                : undefined;
              if (parsedNotif) {
                saveCachedNotificationSettings(parsedNotif);
              }
              setProfile((prev) => ({
                displayName:
                  typeof data.displayName === 'string'
                    ? data.displayName
                    : prev?.displayName ?? initialDoc.displayName,
                email:
                  typeof data.email === 'string' ? data.email : prev?.email ?? initialDoc.email,
                startDate:
                  typeof data.startDate === 'string'
                    ? data.startDate
                    : prev?.startDate ?? initialDoc.startDate,
                dailyTargetHours:
                  typeof data.dailyTargetHours === 'number'
                    ? data.dailyTargetHours
                    : prev?.dailyTargetHours ?? 3.5,
                theme: data.theme === 'dark' ? 'dark' : 'light',
                createdAt: prev?.createdAt ?? initialDoc.createdAt,
                lastBriefingDate:
                  typeof data.lastBriefingDate === 'string'
                    ? data.lastBriefingDate
                    : undefined,
                showDailyBriefing: data.showDailyBriefing !== false,
                notificationSettings:
                  parsedNotif ?? prev?.notificationSettings ?? initialDoc.notificationSettings,
              }));
            });
          }
        } catch (err) {
          toast.error(formatAuthError(err));
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      unsubscribeProfile?.();
      unsubscribeAuth();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signInWithEmail = async (email: string, password: string) => {
    if (!auth || !isFirebaseConfigured) {
      toast.error('Sign-in service is not configured yet.');
      return;
    }
    const notif = loadCachedNotificationSettings();
    const effectiveVolume = notif.volume > 0 ? notif.volume : 0.85;

    const cleanEmail = email.trim();
    if (!isAllowedEmail(cleanEmail)) {
      void playWrongPasswordSound(effectiveVolume);
      toast.error('Only the authorized owner email can sign in.');
      return;
    }
    setSigningIn(true);
    try {
      await signInWithEmailAndPassword(auth, cleanEmail, password);
      void playSignInSound(effectiveVolume);
      toast.success('Signed in! Welcome back.');
    } catch (err) {
      if (
        err instanceof FirebaseError &&
        (err.code === 'auth/invalid-credential' ||
          err.code === 'auth/wrong-password' ||
          err.code === 'auth/user-not-found')
      ) {
        void playWrongPasswordSound(effectiveVolume);
      }
      toast.error(formatAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const resetPassword = async (email: string): Promise<boolean> => {
    if (!auth || !isFirebaseConfigured) {
      toast.error('Password reset service is not configured yet.');
      return false;
    }
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      toast.error('Enter your account email first.');
      return false;
    }
    if (!isAllowedEmail(cleanEmail)) {
      toast.error('Only the authorized owner email can reset this account password.');
      return false;
    }
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      toast.success('Password reset link sent! Check your inbox.');
      return true;
    } catch (err) {
      toast.error(formatAuthError(err));
      return false;
    }
  };

  const logout = async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      setProfile(null);
      toast.info('Signed out.');
    } catch (err) {
      toast.error(formatAuthError(err));
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        signingIn,
        isConfigured: isFirebaseConfigured,
        allowedEmail: import.meta.env.VITE_ALLOWED_EMAIL ?? '',
        signInWithEmail,
        resetPassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
