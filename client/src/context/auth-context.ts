import { createContext } from 'react';
import type { User } from '@supabase/supabase-js';

export type SessionMode = 'authenticated' | 'guest' | 'none';

export interface SessionUser {
  id?: string;
  email?: string;
  name: string;
  initials: string;
  roleLabel: string;
}

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  requiresEmailConfirmation?: boolean;
  message?: string;
}

export interface AuthContextValue {
  mode: SessionMode;
  isLoading: boolean;
  isAuthenticated: boolean;
  isGuest: boolean;
  user: SessionUser;
  authUser: User | null;
  signUpWithEmail: (input: {
    fullName: string;
    email: string;
    password: string;
  }) => Promise<AuthActionResult>;
  signInWithEmail: (input: {
    email: string;
    password: string;
  }) => Promise<AuthActionResult>;
  sendPasswordReset: (email: string) => Promise<AuthActionResult>;
  enterGuestDemo: () => void;
  exitSession: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
);
