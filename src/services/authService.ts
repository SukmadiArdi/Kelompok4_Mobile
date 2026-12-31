import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { User, AuthResponse } from '../types';
import { firebaseConfig, isFirebaseConfigured } from './firebaseConfig';
import { API_BASE_URL } from './apiConfig';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { tokenStorage } from '../utils/tokenStorage';
export { tokenStorage };

const DEFAULT_SUPABASE_AVATAR =
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80';

function isNetworkFetchError(message?: string): boolean {
  const m = (message || '').toLowerCase();
  return (
    m.includes('failed to fetch') ||
    m.includes('network request failed') ||
    m.includes('fetch failed') ||
    m.includes('load failed')
  );
}

/**
 * Memetakan objek user dari Supabase Auth ke tipe User aplikasi LokalTrip.
 */
export function mapSupabaseUser(sbUser: SupabaseUser, existingUser?: User | null): User {
  const email = sbUser.email || existingUser?.email || '';
  const metadata = sbUser.user_metadata || {};
  const fallbackName = email ? email.split('@')[0] : 'Penjelajah';

  return {
    id: sbUser.id,
    name: metadata.name || metadata.full_name || existingUser?.name || fallbackName,
    email,
    phone: metadata.phone ?? existingUser?.phone ?? '',
    avatar: metadata.avatar_url || existingUser?.avatar || DEFAULT_SUPABASE_AVATAR,
    bio: metadata.bio ?? existingUser?.bio ?? '',
    badge: existingUser?.badge || 'Penjelajah Nusantara',
    role: metadata.role || existingUser?.role || 'traveler',
    createdAt:
      sbUser.created_at?.split('T')[0] ||
      existingUser?.createdAt ||
      new Date().toISOString().split('T')[0],
    provider: 'supabase',
  };
}

/**
 * Helper untuk membuat mock JWT string (Task 01)
 */
export function generateMockJwt(userId: string, email: string): string {
  const base64Url = (str: string): string => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
    let output = '';
    for (
      let block = 0, charCode, i = 0, map = chars;
      str.charAt(i | 0) || ((map = '='), i % 1);
      output += map.charAt(63 & (block >> (8 - (i % 1) * 8)))
    ) {
      charCode = str.charCodeAt((i += 3 / 4));
      block = (block << 8) | charCode;
    }
    return output.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };

  const header = base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64Url(
    JSON.stringify({
      sub: userId,
      email,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60,
    })
  );
  const signature = 'sec_sign_' + Math.random().toString(36).substring(2, 15);
  return `${header}.${payload}.${signature}`;
}

const CURRENT_USER_KEY = '@lokaltrip_auth_user';
const USERS_DB_KEY = '@lokaltrip_users_store';

// Default Demo User (Arya Wibowo)
export const DEFAULT_DEMO_USER: User = {
  id: 'user-demo-01',
  name: 'Arya Wibowo',
  email: 'arya.wibowo@lokaltrip.id',
  phone: '+62 812-3456-7890',
  avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80',
  bio: 'Pecinta kearifan lokal, wastra Nusantara, dan penjelajah desa adat.',
  badge: 'Penjelajah Budaya Nusantara',
  role: 'traveler',
  createdAt: '2024-01-15',
  provider: 'local',
};

// Default Demo Admin / Kurator LokalTrip
export const DEFAULT_DEMO_ADMIN: User = {
  id: 'admin-demo-01',
  name: 'Admin Kurator LokalTrip',
  email: 'admin@lokaltrip.id',
  phone: '+62 811-2233-4455',
  avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80',
  bio: 'Kurator destinasi budaya Nusantara & pengelola mitra UMKM pengrajin LokalTrip.',
  badge: 'Admin & Kurator LokalTrip',
  role: 'admin',
  createdAt: '2024-01-10',
  provider: 'local',
};

const BUILTIN_DEMO_CREDENTIALS: { user: User; password: string }[] = [
  { user: DEFAULT_DEMO_USER, password: 'password123' },
  { user: DEFAULT_DEMO_ADMIN, password: 'Demo1234!' },
];

/**
 * Salted hash function untuk mengamankan password mock agar tidak pernah
 * tersimpan dalam bentuk plain-text di AsyncStorage (Audit Keamanan Modul 4).
 */
export function hashPassword(password: string): string {
  let hash = 0x811c9dc5;
  const prime = 0x01000193;
  const salted = `lokaltrip_sec_salt_2026_${password}`;
  for (let i = 0; i < salted.length; i++) {
    hash ^= salted.charCodeAt(i);
    hash = Math.imul(hash, prime);
  }
  return 'lthash_' + (hash >>> 0).toString(16);
}

interface StoredUserAccount extends User {
  passwordHash: string;
}

// Helper to get all registered accounts from local storage
async function getStoredUsers(): Promise<StoredUserAccount[]> {
  const defaultAccounts: StoredUserAccount[] = BUILTIN_DEMO_CREDENTIALS.map(({ user, password }) => ({
    ...user,
    passwordHash: hashPassword(password),
  }));
  try {
    const raw = await AsyncStorage.getItem(USERS_DB_KEY);
    if (!raw) {
      // Seed initial demo accounts (password di-hash, tidak plain text)
      await AsyncStorage.setItem(USERS_DB_KEY, JSON.stringify(defaultAccounts));
      return defaultAccounts;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.warn('Failed to read users database:', e);
    return defaultAccounts;
  }
}

// Helper to save registered accounts
async function saveStoredUsers(users: StoredUserAccount[]): Promise<void> {
  try {
    await AsyncStorage.setItem(USERS_DB_KEY, JSON.stringify(users));
  } catch (e) {
    console.error('Failed to save users database:', e);
  }
}

class AuthService {
  /**
   * Mengambil sesi user yang sedang aktif saat aplikasi dimulai
   */
  async getCurrentUser(): Promise<User | null> {
    try {
      const userJson = await AsyncStorage.getItem(CURRENT_USER_KEY);
      if (userJson) {
        return JSON.parse(userJson);
      }
      return null;
    } catch (e) {
      console.warn('Failed to restore user session:', e);
      return null;
    }
  }

  /**
   * Menyimpan sesi user saat ini ke AsyncStorage
   */
  async persistUserSession(user: User): Promise<void> {
    try {
      await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
    } catch (e) {
      console.error('Failed to persist user session:', e);
    }
  }

  /**
   * Menghapus sesi user aktif dari AsyncStorage
   */
  async clearCurrentUserSession(): Promise<void> {
    try {
      await AsyncStorage.removeItem(CURRENT_USER_KEY);
    } catch (e) {
      console.error('Failed to clear current user session:', e);
    }
  }

  /**
   * Login dengan Email & Password (Task 01 - Supabase & Token-Based Authentication)
   * Menggunakan supabase.auth.signInWithPassword, menangkap data.session.access_token,
   * menyimpan ke SecureStore, dan mencetak log Supabase JWT Token.
   */
  async login(email: string, password: string): Promise<AuthResponse> {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = password.trim();

    if (!cleanEmail || !cleanPass) {
      return { success: false, message: 'Email dan password wajib diisi.' };
    }

    const matchedDemo = BUILTIN_DEMO_CREDENTIALS.find(
      (entry) =>
        entry.user.email.toLowerCase() === cleanEmail && entry.password === cleanPass
    );

    // 1. Coba Autentikasi Menggunakan Supabase Client
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: cleanPass,
      });

      if (!error && data?.session?.access_token && data?.user) {
        const accessToken = data.session.access_token;
        console.log('Supabase JWT Token:', accessToken);

        await tokenStorage.saveToken(accessToken);

        const supabaseUser = mapSupabaseUser(data.user);
        await this.persistUserSession(supabaseUser);
        return { success: true, user: supabaseUser, access_token: accessToken };
      } else if (error && isSupabaseConfigured()) {
        if (isNetworkFetchError(error.message) || matchedDemo) {
          console.warn(
            'Supabase signIn fallback ke akun lokal/demo:',
            error.message
          );
        } else {
          console.warn('Supabase signInWithPassword gagal:', error.message);
          return { success: false, message: error.message };
        }
      }
    } catch (sbErr) {
      console.warn('Supabase connection attempt error:', sbErr);
    }

    // 2. Fallback REST API backend endpoint /login via POST jika API_BASE_URL tersedia
    if (API_BASE_URL) {
      try {
        const loginUrl = `${API_BASE_URL}/login`;
        const resp = await fetch(loginUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            email: cleanEmail,
            password: cleanPass,
          }),
        });

        if (resp.ok) {
          const data = await resp.json();
          const accessToken = data.access_token || data.token || data.accessToken;
          if (accessToken) {
            console.log('Supabase JWT Token:', accessToken);
            await tokenStorage.saveToken(accessToken);
            const user: User = data.user || {
              id: data.id || `usr-${Date.now()}`,
              name: data.name || cleanEmail.split('@')[0],
              email: cleanEmail,
              badge: 'Penjelajah Nusantara',
              role: 'traveler',
              createdAt: new Date().toISOString().split('T')[0],
              provider: 'local',
            };
            await this.persistUserSession(user);
            return { success: true, user, access_token: accessToken };
          }
        } else if (resp.status === 401) {
          return { success: false, message: 'Email atau kata sandi tidak sesuai (401 Unauthorized).' };
        }
      } catch (apiErr) {
        console.warn('REST API /login tidak terhubung, fallback ke provider lokal:', apiErr);
      }
    }

    // 3. Fallback Firebase Auth via REST API jika konfigurasi valid
    if (isFirebaseConfigured() && firebaseConfig.apiKey) {
      try {
        const firebaseUrl = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${firebaseConfig.apiKey}`;
        const resp = await fetch(firebaseUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: cleanEmail,
            password: cleanPass,
            returnSecureToken: true,
          }),
        });

        const data = await resp.json();
        if (resp.ok && data.localId) {
          const accessToken = data.idToken;
          if (accessToken) {
            console.log('Supabase JWT Token:', accessToken);
            await tokenStorage.saveToken(accessToken);
          }
          const firebaseUser: User = {
            id: data.localId,
            name: data.displayName || cleanEmail.split('@')[0],
            email: data.email || cleanEmail,
            avatar: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80`,
            badge: 'Penjelajah Nusantara',
            role: 'traveler',
            createdAt: new Date().toISOString().split('T')[0],
            provider: 'firebase',
          };
          await this.persistUserSession(firebaseUser);
          return { success: true, user: firebaseUser, access_token: accessToken };
        } else if (data.error && data.error.message) {
          const errCode = data.error.message;
          if (errCode.includes('EMAIL_NOT_FOUND') || errCode.includes('INVALID_PASSWORD') || errCode.includes('INVALID_LOGIN_CREDENTIALS')) {
            return { success: false, message: 'Email atau kata sandi tidak sesuai.' };
          }
        }
      } catch (err) {
        console.warn('Firebase login failed, falling back to local database:', err);
      }
    }

    // 4. Fallback ke Local Mock Store (Untuk testing & demo offline)
    const users = await getStoredUsers();
    const targetHash = hashPassword(cleanPass);
    const matched = users.find(
      (u) =>
        u.email.toLowerCase() === cleanEmail &&
        (u.passwordHash === targetHash || u.passwordHash === cleanPass)
    );

    if (matched) {
      const { passwordHash: _, ...safeUser } = matched;
      const accessToken = generateMockJwt(safeUser.id, safeUser.email);
      console.log('Supabase JWT Token:', accessToken);
      await tokenStorage.saveToken(accessToken);
      await this.persistUserSession(safeUser);
      return { success: true, user: safeUser, access_token: accessToken };
    }

    // Khusus akun demo bawaan (User & Admin)
    if (matchedDemo) {
      const demoUser = matchedDemo.user;
      const accessToken = generateMockJwt(demoUser.id, demoUser.email);
      console.log('Supabase JWT Token:', accessToken);
      await tokenStorage.saveToken(accessToken);
      await this.persistUserSession(demoUser);
      return { success: true, user: demoUser, access_token: accessToken };
    }

    return {
      success: false,
      message: 'Email atau kata sandi salah. Coba gunakan akun demo atau daftar akun baru.',
    };
  }

  /**
   * Registrasi Akun Baru
   */
  async register(
    name: string,
    email: string,
    password: string,
    phone?: string
  ): Promise<AuthResponse> {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = password.trim();

    if (!cleanName) {
      return { success: false, message: 'Nama lengkap wajib diisi.' };
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { success: false, message: 'Format alamat email tidak valid.' };
    }
    if (cleanPass.length < 6) {
      return { success: false, message: 'Kata sandi minimal 6 karakter.' };
    }

    // 1. Coba Supabase signUp jika dikonfigurasi
    try {
      if (isSupabaseConfigured()) {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: cleanPass,
          options: {
            data: { name: cleanName, phone: phone?.trim() || '' },
          },
        });

        if (error) {
          if (isNetworkFetchError(error.message)) {
            console.warn('Supabase signUp tidak dapat dijangkau (fallback ke akun lokal):', error.message);
          } else {
            console.warn('Supabase signUp gagal:', error.message);
            return { success: false, message: error.message };
          }
        }

        if (data?.session?.access_token && data?.user) {
          const accessToken = data.session.access_token;
          console.log('Supabase JWT Token:', accessToken);
          await tokenStorage.saveToken(accessToken);
          const sbUser = mapSupabaseUser(data.user);
          await this.persistUserSession(sbUser);
          return { success: true, user: sbUser, access_token: accessToken };
        }

        if (data?.user && !data?.session) {
          return {
            success: true,
            requiresEmailConfirmation: true,
            message:
              'Pendaftaran berhasil! Silakan periksa kotak masuk email Anda untuk konfirmasi sebelum masuk.',
          };
        }
      }
    } catch (sbErr) {
      console.warn('Supabase signUp attempt error:', sbErr);
    }

    // 2. Coba Firebase Sign-up jika dikonfigurasi
    if (isFirebaseConfigured() && firebaseConfig.apiKey) {
      try {
        const firebaseUrl = `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${firebaseConfig.apiKey}`;
        const resp = await fetch(firebaseUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: cleanEmail,
            password: cleanPass,
            returnSecureToken: true,
          }),
        });

        const data = await resp.json();
        if (resp.ok && data.localId) {
          const accessToken = data.idToken;
          if (accessToken) {
            console.log('Supabase JWT Token:', accessToken);
            await tokenStorage.saveToken(accessToken);
          }
          const firebaseUser: User = {
            id: data.localId,
            name: cleanName,
            email: cleanEmail,
            phone: phone || '',
            avatar: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80`,
            badge: 'Penjelajah Pemula',
            role: 'traveler',
            createdAt: new Date().toISOString().split('T')[0],
            provider: 'firebase',
          };
          await this.persistUserSession(firebaseUser);
          return { success: true, user: firebaseUser, access_token: accessToken };
        }
      } catch (err) {
        console.warn('Firebase registration fallback to local:', err);
      }
    }

    // 3. Local Mock DB
    const users = await getStoredUsers();
    const exists = users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (exists) {
      return { success: false, message: 'Email ini sudah terdaftar. Silakan login.' };
    }

    const newUser: StoredUserAccount = {
      id: `usr-${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      phone: phone || '',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&auto=format&fit=crop&q=80',
      bio: 'Baru bergabung menjelajahi keindahan budaya lokal Indonesia.',
      badge: 'Penjelajah Nusantara Baru',
      role: 'traveler',
      createdAt: new Date().toISOString().split('T')[0],
      provider: 'local',
      passwordHash: hashPassword(cleanPass), // Terenkripsi hash (BUKAN plain text di AsyncStorage)
    };

    users.push(newUser);
    await saveStoredUsers(users);

    const { passwordHash: _, ...safeUser } = newUser;
    const accessToken = generateMockJwt(safeUser.id, safeUser.email);
    console.log('Supabase JWT Token:', accessToken);
    await tokenStorage.saveToken(accessToken);
    await this.persistUserSession(safeUser);
    return { success: true, user: safeUser, access_token: accessToken };
  }

  /**
   * 1-Click Demo Login (Traveler)
   */
  async loginDemo(): Promise<User> {
    const accessToken = generateMockJwt(DEFAULT_DEMO_USER.id, DEFAULT_DEMO_USER.email);
    console.log('Supabase JWT Token:', accessToken);
    await tokenStorage.saveToken(accessToken);
    await this.persistUserSession(DEFAULT_DEMO_USER);
    return DEFAULT_DEMO_USER;
  }

  /**
   * 1-Click Demo Login (Admin / Kurator untuk demonstrasi RBAC)
   */
  async loginDemoAdmin(): Promise<User> {
    const accessToken = generateMockJwt(DEFAULT_DEMO_ADMIN.id, DEFAULT_DEMO_ADMIN.email);
    console.log('Supabase JWT Token:', accessToken);
    await tokenStorage.saveToken(accessToken);
    await this.persistUserSession(DEFAULT_DEMO_ADMIN);
    return DEFAULT_DEMO_ADMIN;
  }

  /**
   * Logout (Task 03 - Supabase & SecureStore)
   * Memanggil signOut pada Supabase Client dan menghapus access_token dari SecureStore.
   */
  async logout(): Promise<void> {
    try {
      await supabase.auth.signOut().catch(() => {});
    } catch (e) {
      console.warn('Supabase signOut error:', e);
    }
    try {
      await tokenStorage.deleteToken();
    } catch (e) {
      console.warn('Failed to delete access_token:', e);
    }
    await this.clearCurrentUserSession();
  }

  /**
   * Perbarui Data Profil User
   */
  async updateProfile(
    userId: string,
    updates: Partial<User>,
    fallbackUser?: User
  ): Promise<AuthResponse> {
    try {
      let current = await this.getCurrentUser();
      if (!current || current.id !== userId) {
        current = fallbackUser ? { ...fallbackUser, id: userId } : { ...DEFAULT_DEMO_USER, id: userId };
      }

      const updated: User = {
        ...current,
        ...updates,
      };

      await this.persistUserSession(updated);

      // Sinkronkan ke Supabase Auth metadata jika terkonfigurasi & ada sesi aktif
      if (isSupabaseConfigured()) {
        try {
          const { data: sessionData } = await supabase.auth.getSession();
          if (sessionData?.session) {
            await supabase.auth.updateUser({
              data: {
                name: updated.name,
                full_name: updated.name,
                phone: updated.phone || '',
                bio: updated.bio || '',
                avatar_url: updated.avatar || '',
              },
            });
          }
        } catch (sbErr) {
          console.warn('Supabase updateUser metadata warning:', sbErr);
        }
      }

      // Sinkronkan ke local DB jika akun lokal
      const users = await getStoredUsers();
      const idx = users.findIndex((u) => u.id === userId);
      if (idx > -1) {
        users[idx] = { ...users[idx], ...updates };
        await saveStoredUsers(users);
      } else {
        users.push({ ...updated, passwordHash: hashPassword('password123') });
        await saveStoredUsers(users);
      }

      return { success: true, user: updated };
    } catch (e) {
      console.error('Failed to update profile:', e);
      return { success: false, message: 'Gagal memperbarui profil.' };
    }
  }

  /**
   * Reset Password
   */
  async resetPassword(email: string): Promise<AuthResponse> {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { success: false, message: 'Masukkan alamat email yang valid.' };
    }

    if (isFirebaseConfigured() && firebaseConfig.apiKey) {
      try {
        const firebaseUrl = `https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${firebaseConfig.apiKey}`;
        await fetch(firebaseUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            requestType: 'PASSWORD_RESET',
            email: cleanEmail,
          }),
        });
      } catch (e) {
        console.warn('Firebase reset password error:', e);
      }
    }

    return {
      success: true,
      message: `Tautan pemulihan kata sandi telah dikirim ke ${cleanEmail}. Periksa kotak masuk atau spam Anda.`,
    };
  }
}

export const authService = new AuthService();
export default authService;
