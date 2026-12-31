import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import type { Session } from '@supabase/supabase-js';
import { router } from 'expo-router';
import { User, AuthResponse } from '../types';
import { authService, generateMockJwt, mapSupabaseUser } from '../services/authService';
import { supabase } from '../lib/supabase';
import { tokenStorage } from '../utils/tokenStorage';
import { getUserRole, hasPermission, isAdminUser, Permission, UserRole } from '../utils/rbac';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  role: UserRole;
  isAdmin: boolean;
  can: (permission: Permission) => boolean;
  isAuthenticated: boolean;
  isInitializing: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<AuthResponse>;
  register: (name: string, email: string, password: string, phone?: string) => Promise<AuthResponse>;
  loginDemo: () => Promise<void>;
  loginDemoAdmin: () => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<User>) => Promise<AuthResponse>;
  updateAvatar: (avatarUri: string) => Promise<AuthResponse>;
  resetPassword: (email: string) => Promise<AuthResponse>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);
  const [isActionLoading, setIsActionLoading] = useState<boolean>(false);

  // Rehidrasi sesi pada startup + langganan real-time onAuthStateChange
  useEffect(() => {
    let isMounted = true;

    const syncFromSupabaseSession = async (activeSession: Session) => {
      await tokenStorage.saveToken(activeSession.access_token).catch(() => {});
      const savedUser = await authService.getCurrentUser();
      const mergedUser = mapSupabaseUser(
        activeSession.user,
        savedUser?.id === activeSession.user.id ? savedUser : null
      );
      await authService.persistUserSession(mergedUser);
      if (isMounted) {
        setSession(activeSession);
        setUser(mergedUser);
        setIsAuthenticated(true);
      }
    };

    const restoreSession = async () => {
      try {
        let activeSession: Session | null = null;
        try {
          const { data } = await supabase.auth.getSession();
          activeSession = data?.session ?? null;
        } catch {
          // Abaikan jika offline / belum terkonfigurasi
        }

        if (activeSession?.user) {
          await syncFromSupabaseSession(activeSession);
          return;
        }

        // Fallback ke sesi lokal/demo yang tersimpan di SecureStore
        const token = await tokenStorage.getToken().catch(() => null);
        const savedUser = await authService.getCurrentUser();

        if (isMounted) {
          if (savedUser && savedUser.provider !== 'supabase') {
            if (!token) {
              const mockToken = generateMockJwt(savedUser.id, savedUser.email);
              await tokenStorage.saveToken(mockToken).catch(() => {});
            }
            setSession(null);
            setUser(savedUser);
            setIsAuthenticated(true);
          } else {
            setSession(null);
            setUser(null);
            setIsAuthenticated(false);
          }
        }
      } catch (err) {
        console.warn('Error restoring auth session:', err);
        if (isMounted) {
          setSession(null);
          setUser(null);
          setIsAuthenticated(false);
        }
      } finally {
        if (isMounted) {
          setIsInitializing(false);
        }
      }
    };

    void restoreSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (!isMounted) return;
      console.log('[AuthContext] Auth Event:', event);

      if (nextSession?.user) {
        await syncFromSupabaseSession(nextSession);
      } else if (event === 'SIGNED_OUT') {
        await tokenStorage.deleteToken().catch(() => {});
        await authService.clearCurrentUserSession();
        if (isMounted) {
          setSession(null);
          setUser(null);
          setIsAuthenticated(false);
        }
      } else if (isMounted) {
        setSession(null);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  /**
   * Login (Supabase Auth & Token-Based Authentication)
   */
  const login = useCallback(async (email: string, password: string): Promise<AuthResponse> => {
    setIsActionLoading(true);
    try {
      const res = await authService.login(email, password);
      if (res.success && res.user) {
        if (res.access_token) {
          await tokenStorage.saveToken(res.access_token).catch(() => {});
        }
        const { data } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
        setSession(data?.session ?? null);
        setUser(res.user);
        setIsAuthenticated(true);
      }
      return res;
    } finally {
      setIsActionLoading(false);
    }
  }, []);

  /**
   * Register (Supabase Auth Sign Up)
   */
  const register = useCallback(
    async (
      name: string,
      email: string,
      password: string,
      phone?: string
    ): Promise<AuthResponse> => {
      setIsActionLoading(true);
      try {
        const res = await authService.register(name, email, password, phone);
        if (res.success && res.user && !res.requiresEmailConfirmation) {
          if (res.access_token) {
            await tokenStorage.saveToken(res.access_token).catch(() => {});
          }
          const { data } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
          setSession(data?.session ?? null);
          setUser(res.user);
          setIsAuthenticated(true);
        }
        return res;
      } finally {
        setIsActionLoading(false);
      }
    },
    []
  );

  /**
   * 1-Click Demo Login (Traveler)
   */
  const loginDemo = useCallback(async (): Promise<void> => {
    setIsActionLoading(true);
    try {
      const demoUser = await authService.loginDemo();
      setSession(null);
      setUser(demoUser);
      setIsAuthenticated(true);
    } finally {
      setIsActionLoading(false);
    }
  }, []);

  /**
   * 1-Click Demo Login (Admin / Kurator untuk RBAC)
   */
  const loginDemoAdmin = useCallback(async (): Promise<void> => {
    setIsActionLoading(true);
    try {
      const adminUser = await authService.loginDemoAdmin();
      setSession(null);
      setUser(adminUser);
      setIsAuthenticated(true);
    } finally {
      setIsActionLoading(false);
    }
  }, []);

  /**
   * Logout (Supabase Sign Out + Hapus Token di SecureStore + Redirect ke Login)
   */
  const logout = useCallback(async (): Promise<void> => {
    setIsActionLoading(true);
    try {
      await authService.logout();
      setSession(null);
      setUser(null);
      setIsAuthenticated(false);
      console.log('Status token setelah logout:', null);
      router.replace('/auth/login' as any);
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setIsActionLoading(false);
    }
  }, []);

  const updateProfile = useCallback(
    async (updates: Partial<User>): Promise<AuthResponse> => {
      if (!user) {
        return { success: false, message: 'Tidak ada sesi pengguna aktif.' };
      }
      const res = await authService.updateProfile(user.id, updates, user);
      if (res.success && res.user) {
        setUser(res.user);
      }
      return res;
    },
    [user]
  );

  const updateAvatar = useCallback(
    async (avatarUri: string): Promise<AuthResponse> => {
      return updateProfile({ avatar: avatarUri });
    },
    [updateProfile]
  );

  const resetPassword = useCallback(async (email: string): Promise<AuthResponse> => {
    return authService.resetPassword(email);
  }, []);

  const isLoading = isInitializing || isActionLoading;
  const role = getUserRole(user);
  const isAdmin = isAdminUser(user);
  const can = useCallback((permission: Permission) => hasPermission(user, permission), [user]);

  const contextValue = useMemo<AuthContextType>(
    () => ({
      user,
      session,
      role,
      isAdmin,
      can,
      isAuthenticated,
      isInitializing,
      isLoading,
      login,
      register,
      loginDemo,
      loginDemoAdmin,
      logout,
      updateProfile,
      updateAvatar,
      resetPassword,
    }),
    [
      user,
      session,
      role,
      isAdmin,
      can,
      isAuthenticated,
      isInitializing,
      isLoading,
      login,
      register,
      loginDemo,
      loginDemoAdmin,
      logout,
      updateProfile,
      updateAvatar,
      resetPassword,
    ]
  );

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
