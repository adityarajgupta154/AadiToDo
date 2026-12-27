// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-7VYMRBSHYF
import {
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { useLocation } from 'react-router-dom';
import type { User } from 'firebase/auth';
import { useToast } from '@/components/ui/Toast';
import { detectAppMode } from '@/hooks/useAppMode';
import { getFirebaseAuth, isFirebaseConfigured } from '@/lib/firebase';
import type { UserProfile } from '@/types';
import {
  loadCachedNotificationSettings,
  parseNotificationSettings,
  saveCachedNotificationSettings,
} from '@/utils/notificationSettingsStorage';
import { AuthContext } from './useAuth';
import {
  formatFirebaseAuthErrorCode,
  resolveAuthSoundConfig,
  shouldPlayWrongPasswordSound,
} from './authErrors';

const AUTH_SESSION_HINT_KEY = 'ai-roadmap-has-auth';

function hasAuthSessionHint(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(AUTH_SESSION_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

function setAuthSessionHint(active: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (active) window.localStorage.setItem(AUTH_SESSION_HINT_KEY, '1');
    else window.localStorage.removeItem(AUTH_SESSION_HINT_KEY);
  } catch {
    // Ignore storage errors
  }
}

function getFirebaseErrorCode(err: unknown): string | null {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    const code = (err as { code?: unknown }).code;
    return typeof code === 'string' ? code : null;
  }
  return null;
}

function formatAuthError(err: unknown): string {
  const code = getFirebaseErrorCode(err);
  if (code) {
    return formatFirebaseAuthErrorCode(code, err instanceof Error ? err.message : undefined);
  }
  return err instanceof Error ? err.message : 'Authentication failed.';
}

function shouldDeferAuthInit(pathname: string): boolean {
  return (
    (pathname === '/' || pathname === '/login') &&
    !detectAppMode() &&
    !hasAuthSessionHint()
  );
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const { pathname } = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [signingIn, setSigningIn] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [authInitialized, setAuthInitialized] = useState(false);
  const [authWoken, setAuthWoken] = useState(false);
  const authDeferred = !authInitialized && !authWoken && shouldDeferAuthInit(pathname);
  const effectiveLoading = isFirebaseConfigured && !authDeferred && loading;

  // On first-time /login visit (no cached auth session), render login form immediately
  // and wake Firebase Auth only on user interaction or idle (so LCP/TBT stay ultra-low).
  useEffect(() => {
    if (!authDeferred || pathname !== '/login' || typeof window === 'undefined') return;
    const wake = () => setAuthWoken(true);
    const timer = window.setTimeout(wake, 2400);
    window.addEventListener('pointerdown', wake, { once: true, passive: true });
    window.addEventListener('keydown', wake, { once: true, passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
    };
  }, [authDeferred, pathname]);

  useEffect(() => {
    const cachedTheme = window.localStorage.getItem('ai-roadmap-theme');
    const activeTheme = profile?.theme ?? (cachedTheme === 'dark' ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark', activeTheme === 'dark');
    if (profile?.theme) {
      window.localStorage.setItem('ai-roadmap-theme', profile.theme);
    }
  }, [profile?.theme]);

  useEffect(() => {
    if (!isFirebaseConfigured || authDeferred) return;

    let disposed = false;
    let unsubscribeAuth: (() => void) | undefined;
    let unsubscribeProfile: (() => void) | undefined;

    void (async () => {
      const [auth, { onAuthStateChanged, signOut }] = await Promise.all([
        getFirebaseAuth(),
        import('firebase/auth'),
      ]);
      if (disposed || !auth) {
        if (!disposed) {
          setAuthInitialized(true);
          setLoading(false);
        }
        return;
      }
      setAuthInitialized(true);

      unsubscribeAuth = onAuthStateChanged(auth, async (nextUser) => {
        unsubscribeProfile?.();
        unsubscribeProfile = undefined;

        setUser(nextUser);
        setEmailVerified(Boolean(nextUser?.emailVerified));
        setAuthSessionHint(Boolean(nextUser));

        if (nextUser) {
          try {
            // Load Firestore SDK & profile service only after authentication succeeds
            const [{ doc, onSnapshot }, { getFirestoreDb }, { ensureUserDoc }] = await Promise.all([
              import('firebase/firestore'),
              import('@/lib/firebaseDb'),
              import('./userService'),
            ]);
            if (disposed) return;

            const initialDoc = await ensureUserDoc(nextUser);
            if (disposed) return;
            setProfile(initialDoc);

            const db = await getFirestoreDb();
            if (db && !disposed) {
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
                  roadmapVersion:
                    typeof data.roadmapVersion === 'number'
                      ? data.roadmapVersion
                      : (prev?.roadmapVersion ?? initialDoc.roadmapVersion ?? 1),
                  lastBriefingDate:
                    typeof data.lastBriefingDate === 'string'
                      ? data.lastBriefingDate
                      : undefined,
                  showDailyBriefing: data.showDailyBriefing !== false,
                  accentTheme:
                    typeof data.accentTheme === 'string'
                      ? (data.accentTheme as UserProfile['accentTheme'])
                      : prev?.accentTheme,
                  mascotOutfit:
                    typeof data.mascotOutfit === 'string'
                      ? (data.mascotOutfit as UserProfile['mascotOutfit'])
                      : prev?.mascotOutfit,
                  notificationSettings:
                    parsedNotif ?? prev?.notificationSettings ?? initialDoc.notificationSettings,
                }));
              });
            }
          } catch (err) {
            if (getFirebaseErrorCode(err) === 'permission-denied') {
              await signOut(auth);
              setUser(null);
              setProfile(null);
              setAuthSessionHint(false);
              toast.error('This app is private.');
            } else {
              toast.error(formatAuthError(err));
            }
          }
        } else {
          setProfile(null);
        }
        if (!disposed) {
          setLoading(false);
        }
      });
    })();

    return () => {
      disposed = true;
      unsubscribeProfile?.();
      unsubscribeAuth?.();
    };
  }, [authDeferred, toast]);

  const signInWithEmail = async (email: string, password: string) => {
    const auth = await getFirebaseAuth();
    if (!auth || !isFirebaseConfigured) {
      toast.error('Sign-in service is not configured yet.');
      return;
    }
    const soundCfg = resolveAuthSoundConfig(
      profile?.notificationSettings ?? loadCachedNotificationSettings()
    );

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      toast.error('Enter your email address first.');
      return;
    }
    setSigningIn(true);
    try {
      const { signInWithEmailAndPassword } = await import('firebase/auth');
      await signInWithEmailAndPassword(auth, cleanEmail, password);
      setAuthSessionHint(true);
      if (soundCfg.enabled) {
        void import('@/lib/audio').then((m) => m.playSignInSound(soundCfg.volume)).catch(() => {});
      }
      toast.success('Signed in! Welcome back.');
    } catch (err) {
      const code = getFirebaseErrorCode(err);
      if (shouldPlayWrongPasswordSound(code) && soundCfg.enabled) {
        void import('@/lib/audio').then((m) => m.playWrongPasswordSound(soundCfg.volume)).catch(() => {});
      }
      toast.error(formatAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const resetPassword = async (email: string): Promise<boolean> => {
    const auth = await getFirebaseAuth();
    if (!auth || !isFirebaseConfigured) {
      toast.error('Password reset service is not configured yet.');
      return false;
    }
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      toast.error('Enter your account email first.');
      return false;
    }
    try {
      const { sendPasswordResetEmail } = await import('firebase/auth');
      await sendPasswordResetEmail(auth, cleanEmail);
      toast.success('Password reset link sent! Check your inbox.');
      return true;
    } catch (err) {
      toast.error(formatAuthError(err));
      return false;
    }
  };

  const resendVerificationEmail = async (): Promise<boolean> => {
    const auth = await getFirebaseAuth();
    if (!auth?.currentUser || !isFirebaseConfigured) {
      toast.error('No signed-in account found.');
      return false;
    }
    try {
      const { sendEmailVerification } = await import('firebase/auth');
      await sendEmailVerification(auth.currentUser);
      toast.success('Verification link sent! Check your inbox.');
      return true;
    } catch (err) {
      toast.error(formatAuthError(err));
      return false;
    }
  };

  const refreshEmailVerification = async (): Promise<boolean> => {
    const auth = await getFirebaseAuth();
    if (!auth?.currentUser) return false;
    try {
      await auth.currentUser.reload();
      const verified = Boolean(auth.currentUser.emailVerified);
      setEmailVerified(verified);
      if (verified) {
        toast.success('Email verified! You can now enable strict verification rules.');
      } else {
        toast.info('Email is not verified yet. Open the link sent to your inbox first.');
      }
      return verified;
    } catch (err) {
      toast.error(formatAuthError(err));
      return false;
    }
  };

  const logout = async () => {
    const auth = await getFirebaseAuth();
    if (!auth) return;
    try {
      const { signOut } = await import('firebase/auth');
      await signOut(auth);
      setProfile(null);
      setAuthSessionHint(false);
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
        loading: effectiveLoading,
        signingIn,
        isConfigured: isFirebaseConfigured,
        emailVerified,
        signInWithEmail,
        resetPassword,
        resendVerificationEmail,
        refreshEmailVerification,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
