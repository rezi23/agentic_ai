import React, { createContext, useContext, useEffect, useState } from 'react';
import { APP_CONFIG } from '../config/app.config';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  companyName: string;
  whatsapp: string;
  roleLabel: string;
  provider: 'email' | 'google' | 'demo';
  createdAt: string;
}

interface StoredAccount extends AuthUser {
  passwordHash: string;
}

interface SignUpPayload {
  fullName: string;
  companyName?: string;
  email: string;
  password: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (
    email: string,
    password: string
  ) => { ok: boolean; error?: string; user?: AuthUser };
  signUp: (payload: SignUpPayload) => {
    ok: boolean;
    error?: string;
    user?: AuthUser;
  };
  loginWithGoogle: () => AuthUser;
  loginDemo: () => AuthUser;
  logout: () => void;
}

const SESSION_STORAGE_KEY = 'mesin_proposal_vde_auth_session_v1';
const ACCOUNTS_STORAGE_KEY = 'mesin_proposal_vde_auth_accounts_v1';

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function getStoredAccounts(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

function saveStoredAccounts(accounts: StoredAccount[]) {
  try {
    localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    // ignore
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem(SESSION_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return null;
  });

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  }, [user]);

  const login = (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return { ok: false, error: 'Masukkan format alamat email yang valid.' };
    }
    if (password.length < 6) {
      return { ok: false, error: 'Password minimal harus 6 karakter.' };
    }

    const accounts = getStoredAccounts();
    const existing = accounts.find(
      (acc) => acc.email.toLowerCase() === cleanEmail
    );

    if (existing) {
      if (existing.passwordHash !== password) {
        return {
          ok: false,
          error: 'Password yang Anda masukkan tidak sesuai dengan akun ini.',
        };
      }
      const { passwordHash: _omitted, ...sessionUser } = existing;
      setUser(sessionUser);
      return { ok: true, user: sessionUser };
    }

    // Jika email belum terdaftar di localStorage, buat sesi otomatis dari email tersebut agar demo/testing lancar
    const derivedName = cleanEmail
      .split('@')[0]
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (l) => l.toUpperCase());

    const autoAccount: StoredAccount = {
      id: `USR-${Date.now()}`,
      fullName: derivedName || APP_CONFIG.defaultUser.fullName,
      email: cleanEmail,
      companyName: APP_CONFIG.defaultUser.companyName,
      whatsapp: APP_CONFIG.defaultUser.whatsapp,
      roleLabel: APP_CONFIG.defaultUser.roleLabel,
      provider: 'email',
      createdAt: new Date().toISOString(),
      passwordHash: password,
    };

    saveStoredAccounts([...accounts, autoAccount]);
    const { passwordHash: _pw, ...sessionUser } = autoAccount;
    setUser(sessionUser);
    return { ok: true, user: sessionUser };
  };

  const signUp = ({
    fullName,
    companyName,
    email,
    password,
  }: SignUpPayload) => {
    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanCompany = (companyName || '').trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!cleanName) {
      return { ok: false, error: 'Nama lengkap wajib diisi.' };
    }
    if (!emailRegex.test(cleanEmail)) {
      return { ok: false, error: 'Masukkan format alamat email yang valid.' };
    }
    if (password.length < 6) {
      return { ok: false, error: 'Password minimal harus 6 karakter.' };
    }

    const accounts = getStoredAccounts();
    const newAccount: StoredAccount = {
      id: `USR-${Date.now()}`,
      fullName: cleanName,
      email: cleanEmail,
      companyName: cleanCompany || cleanName,
      whatsapp: APP_CONFIG.defaultUser.whatsapp,
      roleLabel: 'Project Owner & Pengusul Investasi',
      provider: 'email',
      createdAt: new Date().toISOString(),
      passwordHash: password,
    };

    const filtered = accounts.filter(
      (a) => a.email.toLowerCase() !== cleanEmail
    );
    saveStoredAccounts([...filtered, newAccount]);

    const { passwordHash: _pw, ...sessionUser } = newAccount;
    setUser(sessionUser);
    return { ok: true, user: sessionUser };
  };

  const loginWithGoogle = (): AuthUser => {
    const googleUser: AuthUser = {
      id: `USR-GOOGLE-${Date.now()}`,
      fullName: APP_CONFIG.defaultUser.fullName,
      email: APP_CONFIG.defaultUser.email,
      companyName: APP_CONFIG.defaultUser.companyName,
      whatsapp: APP_CONFIG.defaultUser.whatsapp,
      roleLabel: APP_CONFIG.defaultUser.roleLabel,
      provider: 'google',
      createdAt: new Date().toISOString(),
    };
    setUser(googleUser);
    return googleUser;
  };

  const loginDemo = (): AuthUser => {
    const demoUser: AuthUser = {
      id: 'USR-DEMO-VDE',
      fullName: APP_CONFIG.defaultUser.fullName,
      email: APP_CONFIG.defaultUser.email,
      companyName: APP_CONFIG.defaultUser.companyName,
      whatsapp: APP_CONFIG.defaultUser.whatsapp,
      roleLabel: APP_CONFIG.defaultUser.roleLabel,
      provider: 'demo',
      createdAt: new Date().toISOString(),
    };
    setUser(demoUser);
    return demoUser;
  };

  const logout = () => {
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        login,
        signUp,
        loginWithGoogle,
        loginDemo,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider');
  }
  return ctx;
}
