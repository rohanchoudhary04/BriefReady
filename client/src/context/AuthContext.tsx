import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import {
  AuthContext,
  type AuthActionResult,
  type AuthContextValue,
  type SessionMode,
  type SessionUser,
} from './auth-context';
import { getSupabaseClient, getSupabaseConfig } from '@/lib/supabase';

const GUEST_STORAGE_KEY = 'briefready_guest_demo';

const GUEST_USER: SessionUser = {
  name: 'Guest Judge',
  initials: 'GJ',
  roleLabel: 'Guest Demo Mode',
};

const EMPTY_USER: SessionUser = {
  name: 'Visitor',
  initials: 'BR',
  roleLabel: 'Signed Out',
};

function hasStoredGuestSession(): boolean {
  try {
    return window.sessionStorage.getItem(GUEST_STORAGE_KEY) === 'guest';
  } catch {
    return false;
  }
}

function setStoredGuestFlag(value: 'guest' | 'none') {
  try {
    if (value === 'guest') {
      window.sessionStorage.setItem(GUEST_STORAGE_KEY, 'guest');
    } else {
      window.sessionStorage.removeItem(GUEST_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

function buildInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'BR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function mapSupabaseUser(sbUser: User): SessionUser {
  const meta = sbUser.user_metadata as
    | { full_name?: string; display_name?: string }
    | undefined;
  const rawName =
    meta?.full_name?.trim() ||
    meta?.display_name?.trim() ||
    sbUser.email?.split('@')[0] ||
    'BriefReady User';

  return {
    id: sbUser.id,
    email: sbUser.email ?? undefined,
    name: rawName,
    initials: buildInitials(rawName),
    roleLabel: sbUser.email ?? 'Authenticated Account',
  };
}

function formatAuthError(error: unknown, fallback: string): string {
  if (!(error instanceof Error)) return fallback;
  const msg = error.message;
  if (/invalid login credentials/i.test(msg)) {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }
  if (/email not confirmed/i.test(msg)) {
    return 'Please confirm your email address from your inbox before signing in.';
  }
  if (/user already registered/i.test(msg)) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (/rate limit|too many requests/i.test(msg)) {
    return 'Too many authentication attempts. Please wait a moment and try again.';
  }
  return msg || fallback;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const supabaseConfigured = getSupabaseConfig().isConfigured;

  const [mode, setMode] = useState<SessionMode>(() =>
    hasStoredGuestSession() ? 'guest' : 'none',
  );
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(supabaseConfigured);

  useEffect(() => {
    if (!supabaseConfigured) {
      return;
    }

    let isMounted = true;
    const supabase = getSupabaseClient();

    const applySession = (
      session: Session | null,
      explicitSignOut = false,
    ) => {
      if (!isMounted) return;

      if (session?.user) {
        setStoredGuestFlag('none');
        setAuthUser(session.user);
        setMode('authenticated');
        setIsLoading(false);
        return;
      }

      setAuthUser(null);
      if (explicitSignOut) {
        setStoredGuestFlag('none');
        setMode('none');
      } else {
        setMode(hasStoredGuestSession() ? 'guest' : 'none');
      }
      setIsLoading(false);
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      applySession(session, event === 'SIGNED_OUT');
    });

    void supabase.auth
      .getSession()
      .then(({ data }) => {
        applySession(data.session ?? null, false);
      })
      .catch(() => {
        applySession(null, false);
      });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [supabaseConfigured]);

  const signUpWithEmail = useCallback(
    async (input: {
      fullName: string;
      email: string;
      password: string;
    }): Promise<AuthActionResult> => {
      try {
        const supabase = getSupabaseClient();
        const { data, error } = await supabase.auth.signUp({
          email: input.email.trim(),
          password: input.password,
          options: {
            data: {
              full_name: input.fullName.trim(),
            },
            emailRedirectTo: `${window.location.origin}/login`,
          },
        });

        if (error) {
          return {
            ok: false,
            error: formatAuthError(error, 'Unable to create your account.'),
          };
        }

        // Handle duplicate email when Supabase returns obfuscated empty identities
        if (
          data.user &&
          Array.isArray(data.user.identities) &&
          data.user.identities.length === 0
        ) {
          return {
            ok: false,
            error:
              'An account with this email already exists. Please sign in or reset your password.',
          };
        }

        if (data.session?.user) {
          setStoredGuestFlag('none');
          setAuthUser(data.session.user);
          setMode('authenticated');
          return {
            ok: true,
            requiresEmailConfirmation: false,
            message: 'Account created and signed in.',
          };
        }

        return {
          ok: true,
          requiresEmailConfirmation: true,
          message: `Account created! We sent a confirmation link to ${input.email.trim()}. Please confirm your email before signing in.`,
        };
      } catch (err) {
        return {
          ok: false,
          error: formatAuthError(
            err,
            'Supabase Auth is unavailable. Check client/.env configuration.',
          ),
        };
      }
    },
    [],
  );

  const signInWithEmail = useCallback(
    async (input: {
      email: string;
      password: string;
    }): Promise<AuthActionResult> => {
      try {
        const supabase = getSupabaseClient();
        const { data, error } = await supabase.auth.signInWithPassword({
          email: input.email.trim(),
          password: input.password,
        });

        if (error) {
          return {
            ok: false,
            error: formatAuthError(error, 'Unable to sign in.'),
          };
        }

        if (data.session?.user) {
          setStoredGuestFlag('none');
          setAuthUser(data.session.user);
          setMode('authenticated');
        }

        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: formatAuthError(
            err,
            'Supabase Auth is unavailable. Check client/.env configuration.',
          ),
        };
      }
    },
    [],
  );

  const sendPasswordReset = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      try {
        const supabase = getSupabaseClient();
        const { error } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo: `${window.location.origin}/app/settings`,
          },
        );
        if (error) {
          return {
            ok: false,
            error: formatAuthError(
              error,
              'Unable to send password reset email.',
            ),
          };
        }
        return {
          ok: true,
          message: `If an account exists for ${email.trim()}, a password reset link has been sent.`,
        };
      } catch (err) {
        return {
          ok: false,
          error: formatAuthError(
            err,
            'Supabase Auth is unavailable. Check client/.env configuration.',
          ),
        };
      }
    },
    [],
  );

  const enterGuestDemo = useCallback(() => {
    if (authUser) {
      return;
    }
    setStoredGuestFlag('guest');
    setMode('guest');
  }, [authUser]);

  const exitSession = useCallback(async () => {
    const wasAuthenticated = mode === 'authenticated' || Boolean(authUser);
    setStoredGuestFlag('none');
    setAuthUser(null);
    setMode('none');

    if (wasAuthenticated && supabaseConfigured) {
      try {
        const supabase = getSupabaseClient();
        await supabase.auth.signOut();
      } catch {
        // Local session state is already cleared
      }
    }
  }, [mode, authUser, supabaseConfigured]);

  const user = useMemo<SessionUser>(() => {
    if (mode === 'authenticated' && authUser) {
      return mapSupabaseUser(authUser);
    }
    if (mode === 'guest') {
      return GUEST_USER;
    }
    return EMPTY_USER;
  }, [mode, authUser]);

  const value = useMemo<AuthContextValue>(
    () => ({
      mode,
      isLoading,
      isAuthenticated: mode === 'authenticated',
      isGuest: mode === 'guest',
      user,
      authUser,
      signUpWithEmail,
      signInWithEmail,
      sendPasswordReset,
      enterGuestDemo,
      exitSession,
    }),
    [
      mode,
      isLoading,
      user,
      authUser,
      signUpWithEmail,
      signInWithEmail,
      sendPasswordReset,
      enterGuestDemo,
      exitSession,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
