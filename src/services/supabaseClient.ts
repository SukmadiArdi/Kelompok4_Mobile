/**
 * Re-export Supabase Client from src/lib/supabase
 * Memastikan kompatibilitas backward antara modul service dan lib.
 */
import {
  supabase,
  isSupabaseConfigured,
  isSupabaseSecretKeyUsed,
  ExpoSecureStoreAdapter,
} from '../lib/supabase';

export { supabase, isSupabaseConfigured, isSupabaseSecretKeyUsed, ExpoSecureStoreAdapter };

export const getSupabaseStatus = () => {
  const configured = isSupabaseConfigured();
  const hasSecretKeyWarning = isSupabaseSecretKeyUsed();
  return {
    status: !configured
      ? 'Mode Demo (Mock Local Store)'
      : hasSecretKeyWarning
        ? 'Tersambung (Perlu Anon/Publishable Key)'
        : 'Tersambung ke Supabase Cloud',
    isLive: configured,
    hasSecretKeyWarning,
    projectUrl: configured ? process.env.EXPO_PUBLIC_SUPABASE_URL : 'https://app.supabase.com',
  };
};

export default supabase;
