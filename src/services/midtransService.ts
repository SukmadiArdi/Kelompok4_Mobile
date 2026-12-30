import { supabase, isSupabaseConfigured } from '../lib/supabase';

export type MidtransPaymentType = 'cart' | 'booking';

export type NormalizedPaymentStatus =
  | 'pending'
  | 'paid'
  | 'challenge'
  | 'failed'
  | 'expired'
  | 'cancelled';

export interface MidtransLineItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  category?: string;
}

export interface CreateMidtransTransactionInput {
  paymentType: MidtransPaymentType;
  grossAmount: number;
  items: MidtransLineItem[];
  customer: {
    name: string;
    email: string;
    phone?: string;
  };
  orderId?: string;
  referenceId?: string;
  metadata?: Record<string, unknown>;
}

export interface MidtransSnapSession {
  orderId: string;
  token: string;
  redirectUrl: string;
  grossAmount: number;
  environment: 'sandbox' | 'production';
  status: NormalizedPaymentStatus;
}

export interface MidtransStatusResult {
  orderId: string;
  status: NormalizedPaymentStatus;
  midtransStatus: string;
  paymentMethod: string | null;
  transactionId: string | null;
  grossAmount?: number | null;
  paidAt?: string | null;
  environment?: 'sandbox' | 'production';
  message?: string;
}

export const MIDTRANS_FINISH_URL = 'https://lokaltrip.app/payment/finish';

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  qris: 'QRIS',
  gopay: 'GoPay',
  shopeepay: 'ShopeePay',
  bank_transfer: 'Transfer Bank (Virtual Account)',
  echannel: 'Mandiri Bill Payment',
  permata: 'Permata Virtual Account',
  bca_va: 'BCA Virtual Account',
  bni_va: 'BNI Virtual Account',
  bri_va: 'BRI Virtual Account',
  cstore: 'Minimarket (Alfamart / Indomaret)',
  credit_card: 'Kartu Kredit / Debit',
  akulaku: 'Akulaku PayLater',
  kredivo: 'Kredivo',
};

export function formatMidtransPaymentMethod(method?: string | null): string {
  if (!method) return 'Midtrans Snap';
  const key = method.toLowerCase();
  return PAYMENT_METHOD_LABELS[key] || method.replace(/_/g, ' ').toUpperCase();
}

export function formatMidtransStatusLabel(status: NormalizedPaymentStatus): string {
  switch (status) {
    case 'paid':
      return 'Lunas (Berhasil)';
    case 'pending':
      return 'Menunggu Pembayaran';
    case 'challenge':
      return 'Dalam Verifikasi';
    case 'expired':
      return 'Kedaluwarsa';
    case 'cancelled':
      return 'Dibatalkan';
    case 'failed':
      return 'Pembayaran Gagal';
    default:
      return 'Menunggu Pembayaran';
  }
}

async function extractFunctionError(error: unknown, fallback: string): Promise<string> {
  if (!error || typeof error !== 'object') return fallback;
  const errObj = error as { message?: string; context?: Response };

  if (errObj.context && typeof errObj.context.json === 'function') {
    try {
      const cloned = errObj.context.clone ? errObj.context.clone() : errObj.context;
      const body = await cloned.json();
      if (body?.error === 'MIDTRANS_NOT_CONFIGURED') {
        return 'MIDTRANS_SERVER_KEY belum dipasang di Supabase Edge Function Secrets. Silakan lengkapi Server Key Midtrans Anda terlebih dahulu.';
      }
      if (body?.message) return String(body.message);
    } catch {
      // Ignore parse failure
    }
  }

  return errObj.message || fallback;
}

/**
 * Membuat sesi transaksi Midtrans Snap melalui Supabase Edge Function `midtrans-checkout`.
 * Server Key Midtrans tersimpan aman di Supabase Secrets (tidak pernah ada di klien).
 */
export async function createMidtransTransaction(
  input: CreateMidtransTransactionInput
): Promise<MidtransSnapSession> {
  if (!isSupabaseConfigured()) {
    throw new Error(
      'Supabase belum terkonfigurasi di .env sehingga gateway pembayaran Midtrans tidak dapat dihubungi.'
    );
  }

  const { data, error } = await supabase.functions.invoke('midtrans-checkout', {
    body: {
      action: 'create',
      paymentType: input.paymentType,
      grossAmount: Math.round(input.grossAmount),
      items: input.items,
      customer: input.customer,
      orderId: input.orderId,
      referenceId: input.referenceId,
      finishUrl: MIDTRANS_FINISH_URL,
      metadata: input.metadata,
    },
  });

  if (error) {
    const message = await extractFunctionError(
      error,
      'Gagal menghubungkan ke server pembayaran Midtrans.'
    );
    throw new Error(message);
  }

  if (!data?.token || !data?.redirectUrl || !data?.orderId) {
    throw new Error(
      data?.message || 'Respons Midtrans Snap tidak lengkap. Silakan coba lagi.'
    );
  }

  return {
    orderId: String(data.orderId),
    token: String(data.token),
    redirectUrl: String(data.redirectUrl),
    grossAmount: Number(data.grossAmount) || Math.round(input.grossAmount),
    environment: data.environment === 'production' ? 'production' : 'sandbox',
    status: (data.status as NormalizedPaymentStatus) || 'pending',
  };
}

/**
 * Memeriksa status pembayaran aktual langsung ke Midtrans Core Status API melalui Edge Function.
 */
export async function checkMidtransTransactionStatus(
  orderId: string
): Promise<MidtransStatusResult> {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase belum terkonfigurasi.');
  }

  const { data, error } = await supabase.functions.invoke('midtrans-checkout', {
    body: {
      action: 'status',
      orderId,
    },
  });

  if (error) {
    const message = await extractFunctionError(
      error,
      'Gagal memeriksa status pembayaran Midtrans.'
    );
    throw new Error(message);
  }

  return {
    orderId: String(data?.orderId || orderId),
    status: (data?.status as NormalizedPaymentStatus) || 'pending',
    midtransStatus: String(data?.midtransStatus || 'pending'),
    paymentMethod: data?.paymentMethod ? String(data.paymentMethod) : null,
    transactionId: data?.transactionId ? String(data.transactionId) : null,
    grossAmount: data?.grossAmount ?? null,
    paidAt: data?.paidAt ?? null,
    environment: data?.environment === 'production' ? 'production' : 'sandbox',
    message: data?.message ? String(data.message) : undefined,
  };
}
