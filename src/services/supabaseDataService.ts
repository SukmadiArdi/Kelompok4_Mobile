import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Booking, CartItem } from '../types';

export interface OrderRecord {
  id: string;
  userId?: string | null;
  courier: string;
  itemsCount: number;
  subtotal: number;
  shippingFee: number;
  discount: number;
  totalAmount: number;
  status: string;
  items: {
    productId: string;
    productName: string;
    quantity: number;
    price: number;
  }[];
  createdAt: string;
}

/**
 * Helper mengambil ID user aktif dari Supabase Auth (jika login via Supabase)
 * atau fallback ke local userId agar tetap kompatibel dengan mode demo.
 */
async function resolveEffectiveUserId(fallbackUserId?: string | null): Promise<string | null> {
  try {
    if (isSupabaseConfigured()) {
      const { data } = await supabase.auth.getUser();
      if (data?.user?.id) return data.user.id;
    }
  } catch {
    // Abaikan jika offline
  }
  return fallbackUserId ?? null;
}

// ============================================================================
// 1. BOOKINGS (public.bookings)
// ============================================================================
export async function fetchBookingsFromSupabase(
  fallbackUserId?: string | null
): Promise<Booking[] | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const userId = await resolveEffectiveUserId(fallbackUserId);
    let query = supabase
      .from('bookings')
      .select('*')
      .order('created_at', { ascending: false });

    if (userId) {
      query = query.eq('user_id', userId);
    }

    const { data, error } = await query;
    if (error || !Array.isArray(data)) {
      console.warn('[SupabaseData] select bookings fallback ke AsyncStorage:', error?.message);
      return null;
    }

    return data.map((row: any) => ({
      id: String(row.booking_code || row.id || `BOOK-${Date.now()}`),
      experienceId: String(row.experience_id || ''),
      experienceTitle: String(row.experience_title || 'Pengalaman Budaya'),
      experienceImage: String(
        row.experience_image ||
          'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=600&auto=format&fit=crop&q=80'
      ),
      location: String(row.location || 'Nusantara, Indonesia'),
      guideName: String(row.guide_name || 'Pemandu Lokal'),
      date: String(row.schedule_date || row.date || '-'),
      timeSlot: String(row.time_slot || '-'),
      guestsCount: Number(row.guests_count || 1),
      totalPrice: Number(row.total_price || 0),
      status: (row.status as Booking['status']) || 'Dikonfirmasi',
      createdAt: String(
        row.booked_at ||
          (typeof row.created_at === 'string'
            ? row.created_at.split('T')[0]
            : new Date().toISOString().split('T')[0])
      ),
    }));
  } catch (err) {
    console.warn('[SupabaseData] fetchBookingsFromSupabase error:', err);
    return null;
  }
}

export async function insertBookingToSupabase(
  booking: Booking,
  fallbackUserId?: string | null
): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  try {
    const userId = await resolveEffectiveUserId(fallbackUserId);
    const payload: Record<string, any> = {
      booking_code: booking.id,
      experience_id: booking.experienceId,
      experience_title: booking.experienceTitle,
      experience_image: booking.experienceImage,
      location: booking.location,
      guide_name: booking.guideName,
      schedule_date: booking.date,
      time_slot: booking.timeSlot,
      guests_count: booking.guestsCount,
      total_price: booking.totalPrice,
      status: booking.status,
      booked_at: booking.createdAt,
    };
    if (userId) payload.user_id = userId;

    const { error } = await supabase.from('bookings').insert(payload);
    if (error) {
      console.warn('[SupabaseData] insert bookings fallback ke AsyncStorage:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('[SupabaseData] insertBookingToSupabase error:', err);
    return false;
  }
}

// ============================================================================
// 2. ORDERS (public.orders)
// ============================================================================
export async function fetchOrdersFromSupabase(
  fallbackUserId?: string | null
): Promise<OrderRecord[] | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const userId = await resolveEffectiveUserId(fallbackUserId);
    let query = supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (userId) {
      query = query.eq('user_id', userId);
    }

    const { data, error } = await query;
    if (error || !Array.isArray(data)) {
      console.warn('[SupabaseData] select orders fallback ke AsyncStorage:', error?.message);
      return null;
    }

    return data.map((row: any) => ({
      id: String(row.order_code || row.id || `ORD-${Date.now()}`),
      userId: row.user_id ?? null,
      courier: String(row.courier || 'Kurir Desa Pengrajin'),
      itemsCount: Number(row.items_count || 1),
      subtotal: Number(row.subtotal || 0),
      shippingFee: Number(row.shipping_fee || 0),
      discount: Number(row.discount || 0),
      totalAmount: Number(row.total_amount || 0),
      status: String(row.status || 'Dikonfirmasi'),
      items: Array.isArray(row.items) ? row.items : [],
      createdAt: String(row.created_at || new Date().toISOString()),
    }));
  } catch (err) {
    console.warn('[SupabaseData] fetchOrdersFromSupabase error:', err);
    return null;
  }
}

export async function insertOrderToSupabase(
  order: {
    orderId: string;
    courier: string;
    cartItems: CartItem[];
    subtotal: number;
    shippingFee: number;
    discount: number;
    totalAmount: number;
  },
  fallbackUserId?: string | null
): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  try {
    const userId = await resolveEffectiveUserId(fallbackUserId);
    const itemsSummary = order.cartItems.map((item) => ({
      productId: item.product.id,
      productName: item.product.name,
      quantity: item.quantity,
      price: item.product.price,
    }));

    const payload: Record<string, any> = {
      order_code: order.orderId,
      courier: order.courier,
      items_count: order.cartItems.reduce((sum, i) => sum + i.quantity, 0),
      subtotal: order.subtotal,
      shipping_fee: order.shippingFee,
      discount: order.discount,
      total_amount: order.totalAmount,
      status: 'Dikonfirmasi',
      items: itemsSummary,
    };
    if (userId) payload.user_id = userId;

    const { error } = await supabase.from('orders').insert(payload);
    if (error) {
      console.warn('[SupabaseData] insert orders fallback ke AsyncStorage:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('[SupabaseData] insertOrderToSupabase error:', err);
    return false;
  }
}

// ============================================================================
// 3. SAVED GEMS (public.saved_gems)
// ============================================================================
export async function fetchSavedGemsFromSupabase(
  fallbackUserId?: string | null
): Promise<string[] | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const userId = await resolveEffectiveUserId(fallbackUserId);
    let query = supabase.from('saved_gems').select('gem_id');
    if (userId) {
      query = query.eq('user_id', userId);
    }

    const { data, error } = await query;
    if (error || !Array.isArray(data)) {
      console.warn('[SupabaseData] select saved_gems fallback ke AsyncStorage:', error?.message);
      return null;
    }

    return data
      .map((row: any) => String(row.gem_id || ''))
      .filter((id: string) => id.length > 0);
  } catch (err) {
    console.warn('[SupabaseData] fetchSavedGemsFromSupabase error:', err);
    return null;
  }
}

export async function syncSavedGemToSupabase(
  gemId: string,
  shouldSave: boolean,
  fallbackUserId?: string | null
): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  try {
    const userId = await resolveEffectiveUserId(fallbackUserId);
    if (shouldSave) {
      const payload: Record<string, any> = { gem_id: gemId };
      if (userId) payload.user_id = userId;
      const { error } = await supabase.from('saved_gems').insert(payload);
      if (error) {
        console.warn('[SupabaseData] insert saved_gems fallback ke AsyncStorage:', error.message);
        return false;
      }
      return true;
    } else {
      let query = supabase.from('saved_gems').delete().eq('gem_id', gemId);
      if (userId) query = query.eq('user_id', userId);
      const { error } = await query;
      if (error) {
        console.warn('[SupabaseData] delete saved_gems fallback ke AsyncStorage:', error.message);
        return false;
      }
      return true;
    }
  } catch (err) {
    console.warn('[SupabaseData] syncSavedGemToSupabase error:', err);
    return false;
  }
}
