import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import {
  Experience,
  HiddenGem,
  ArtisanProduct,
  CartItem,
  Booking,
  BookingCraftItem,
  BookingCostBreakdown,
  GemReview,
  PaymentOrder,
} from '../types';
import {
  LocalStorage,
  LOCAL_STORAGE_KEYS,
  UserPreferences,
  DEFAULT_PREFERENCES,
} from '../services/localStorage';
import {
  SecureStorage,
  SECURE_STORAGE_KEYS,
  SecureUserSession,
} from '../services/secureStorage';
import {
  fetchAllAppDataApi,
  fetchUserBookingsFromSupabase,
  saveBookingToSupabase,
} from '../services/apiService';
import * as Network from 'expo-network';
import { networkService } from '../services/networkService';

export interface LifecycleLogEntry {
  state: AppStateStatus;
  timestamp: string;
  action: string;
}

interface AppContextType {
  experiences: Experience[];
  gems: HiddenGem[];
  products: ArtisanProduct[];
  cart: CartItem[];
  bookings: Booking[];
  paymentOrders: PaymentOrder[];
  pendingPaymentCount: number;
  savedGemIds: string[];
  favoriteProductIds: string[];

  // Storage Persistence state
  isStorageLoaded: boolean;
  userPreferences: UserPreferences;
  updateUserPreferences: (prefs: Partial<UserPreferences>) => Promise<void>;

  // App Lifecycle state (Sprint 10 - Task 03)
  appState: AppStateStatus;
  lifecycleLogs: LifecycleLogEntry[];
  
  // Secure Storage State
  userSession: SecureUserSession | null;
  securityPin: string | null;
  saveUserSession: (session: SecureUserSession) => Promise<boolean>;
  clearUserSession: () => Promise<boolean>;
  saveSecurityPin: (pin: string) => Promise<boolean>;

  // Storage Management & Debug inspection
  clearLocalStorageData: () => Promise<void>;
  clearSecureStorageData: () => Promise<void>;
  storageSnapshot: {
    local: Record<string, any>;
    secure: Record<string, string | null>;
  };
  refreshStorageSnapshot: () => Promise<void>;
  // Cart operations
  addToCart: (product: ArtisanProduct, quantity?: number, variant?: string) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;

  // Booking operations
  createBooking: (
    experience: Experience,
    date: string,
    timeSlot: string,
    guestsCount: number,
    options?: {
      selectedCrafts?: BookingCraftItem[];
      costBreakdown?: BookingCostBreakdown;
      status?: 'Dikonfirmasi' | 'Selesai' | 'Menunggu';
      paymentOrderId?: string;
    }
  ) => Promise<Booking>;

  // Midtrans Payment Orders (Menunggu Pembayaran & Riwayat Transaksi)
  addPaymentOrder: (order: PaymentOrder) => void;
  updatePaymentOrderStatus: (orderId: string, updates: Partial<PaymentOrder>) => void;

  // Dynamic REST API Data & Status (Task 02)
  isLoading: boolean;
  isSyncing: boolean;
  isOnline: boolean;
  apiError: string | null;
  isLiveFromApi: boolean;
  refreshApiData: () => Promise<void>;
  setExperiences: React.Dispatch<React.SetStateAction<Experience[]>>;
  setGems: React.Dispatch<React.SetStateAction<HiddenGem[]>>;
  setProducts: React.Dispatch<React.SetStateAction<ArtisanProduct[]>>;

  // Bookmarking, favorites & Hidden Gems moderation (RBAC + Persistence)
  customGemIds: string[];
  deletedGemIds: string[];
  toggleBookmarkGem: (gemId: string) => void;
  toggleFavoriteProduct: (productId: string) => void;
  addGemReview: (gemId: string, review: Omit<GemReview, 'id' | 'date'>) => void;
  addHiddenGem: (gem: Omit<HiddenGem, 'id' | 'likesCount' | 'reviewsCount' | 'rating' | 'reviews'>) => HiddenGem;
  deleteHiddenGem: (gemId: string) => Promise<void>;
  restoreDeletedGems: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [gems, setGems] = useState<HiddenGem[]>([]);
  const [products, setProducts] = useState<ArtisanProduct[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isLiveFromApi, setIsLiveFromApi] = useState<boolean>(false);
  // States with Local Storage Persistence
  const [cart, setCart] = useState<CartItem[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [paymentOrders, setPaymentOrders] = useState<PaymentOrder[]>([]);
  const [savedGemIds, setSavedGemIds] = useState<string[]>([]);
  const [favoriteProductIds, setFavoriteProductIds] = useState<string[]>([]);
  const [customGemIds, setCustomGemIds] = useState<string[]>([]);
  const [deletedGemIds, setDeletedGemIds] = useState<string[]>([]);
  const [userPreferences, setUserPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);

  // States with Secure Storage Persistence
  const [userSession, setUserSession] = useState<SecureUserSession | null>(null);
  const [securityPin, setSecurityPin] = useState<string | null>(null);

  const [isStorageLoaded, setIsStorageLoaded] = useState<boolean>(false);
  const [storageSnapshot, setStorageSnapshot] = useState<{
    local: Record<string, any>;
    secure: Record<string, string | null>;
  }>({ local: {}, secure: {} });

  // App Lifecycle state (Sprint 10 - Task 03)
  const initialAppState = (AppState.currentState || 'active') as AppStateStatus;
  const [appState, setAppState] = useState<AppStateStatus>(initialAppState);
  const [lifecycleLogs, setLifecycleLogs] = useState<LifecycleLogEntry[]>([
    {
      state: initialAppState,
      timestamp: new Date().toLocaleTimeString('id-ID'),
      action: 'Aplikasi diinisialisasi (Hydration dimulai)',
    },
  ]);

  const appStateRef = useRef<AppStateStatus>(initialAppState);
  const cartRef = useRef<CartItem[]>(cart);
  const bookingWritePending = useRef(false);
  const bookingsRef = useRef<Booking[]>(bookings);
  const savedGemIdsRef = useRef<string[]>(savedGemIds);
  const favoriteProductIdsRef = useRef<string[]>(favoriteProductIds);
  const userPreferencesRef = useRef<UserPreferences>(userPreferences);
  const customGemsRef = useRef<HiddenGem[]>([]);
  const deletedGemIdsRef = useRef<string[]>([]);

  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);

  useEffect(() => {
    savedGemIdsRef.current = savedGemIds;
  }, [savedGemIds]);

  useEffect(() => {
    favoriteProductIdsRef.current = favoriteProductIds;
  }, [favoriteProductIds]);

  useEffect(() => {
    userPreferencesRef.current = userPreferences;
  }, [userPreferences]);

  // 1. Initial Storage Load from Local Storage & Secure Storage
  useEffect(() => {
    const loadStoredAppData = async () => {
      try {
        // Local Storage Loads
        const storedCart = await LocalStorage.getItem<CartItem[]>(
          LOCAL_STORAGE_KEYS.CART,
          []
        );
        const storedBookings = await LocalStorage.getItem<Booking[]>(
          LOCAL_STORAGE_KEYS.BOOKINGS,
          []
        );
        const storedPaymentOrders = await LocalStorage.getItem<PaymentOrder[]>(
          LOCAL_STORAGE_KEYS.PAYMENT_ORDERS,
          []
        );
        const storedSavedGems = await LocalStorage.getItem<string[]>(
          LOCAL_STORAGE_KEYS.SAVED_GEMS,
          ['gem-1', 'gem-3']
        );
        const storedFavorites = await LocalStorage.getItem<string[]>(
          LOCAL_STORAGE_KEYS.FAVORITE_PRODUCTS,
          ['prod-1']
        );
        const storedPrefs = await LocalStorage.getItem<UserPreferences>(
          LOCAL_STORAGE_KEYS.USER_PREFERENCES,
          DEFAULT_PREFERENCES
        );
        const hydratedPrefs: UserPreferences = {
          ...DEFAULT_PREFERENCES,
          ...(storedPrefs || {}),
        };

        setCart(storedCart);
        bookingsRef.current = storedBookings;
        setBookings(storedBookings);
        setPaymentOrders(storedPaymentOrders);
        setSavedGemIds(storedSavedGems);
        setFavoriteProductIds(storedFavorites);
        setUserPreferences(hydratedPrefs);

        // Secure Storage Loads
        const session = await SecureStorage.getUserSession();
        const pin = await SecureStorage.getItem(SECURE_STORAGE_KEYS.SECURITY_PIN);

        // Demo default secure session if none exists yet
        if (!session) {
          const defaultSession: SecureUserSession = {
            userId: 'usr_883921',
            email: 'arya.wibowo@lokaltrip.id',
            authToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.lokaltrip_secure_token_demo',
            loginTimestamp: new Date().toISOString(),
            isBiometricEnabled: true,
          };
          await SecureStorage.saveUserSession(defaultSession);
          setUserSession(defaultSession);
        } else {
          setUserSession(session);
        }

        if (!pin) {
          await SecureStorage.setItem(SECURE_STORAGE_KEYS.SECURITY_PIN, '789012');
          setSecurityPin('789012');
        } else {
          setSecurityPin(pin);
        }
      } catch (err) {
        console.error('Error loading initial app storage:', err);
      } finally {
        setIsStorageLoaded(true);
      }
    };

    void loadStoredAppData();
  }, []);

  // Helper untuk menggabungkan kontribusi Hidden Gem persisten, daftar moderasi (hapus),
  // dan ulasan pengguna (beserta foto bukti kunjungan) yang tersimpan di Local Storage
  const mergeStoredGemsAndReviews = useCallback(async (rawGems: HiddenGem[]): Promise<HiddenGem[]> => {
    let combinedGems = rawGems;
    try {
      const [storedCustomGems, storedDeletedIds] = await Promise.all([
        LocalStorage.getItem<HiddenGem[]>(LOCAL_STORAGE_KEYS.CUSTOM_GEMS, []),
        LocalStorage.getItem<string[]>(LOCAL_STORAGE_KEYS.DELETED_GEM_IDS, []),
      ]);

      const deletedSet = new Set(storedDeletedIds);
      const validCustomGems = storedCustomGems.filter((g) => g && !deletedSet.has(g.id));
      const customIdSet = new Set(validCustomGems.map((g) => g.id));

      customGemsRef.current = validCustomGems;
      deletedGemIdsRef.current = storedDeletedIds;
      setCustomGemIds(validCustomGems.map((g) => g.id));
      setDeletedGemIds(storedDeletedIds);

      const visibleRemoteGems = rawGems.filter(
        (g) => !deletedSet.has(g.id) && !customIdSet.has(g.id)
      );
      combinedGems = [...validCustomGems, ...visibleRemoteGems];
    } catch {
      combinedGems = rawGems;
    }

    try {
      const storedReviews = await LocalStorage.getItem<Record<string, GemReview[]>>(
        LOCAL_STORAGE_KEYS.CUSTOM_REVIEWS,
        {}
      );
      if (!storedReviews || Object.keys(storedReviews).length === 0) return combinedGems;

      return combinedGems.map((g) => {
        const customList = storedReviews[g.id];
        if (customList && customList.length > 0) {
          const existingIds = new Set(g.reviews.map((r) => r.id));
          const newUnique = customList.filter((r) => !existingIds.has(r.id));
          return {
            ...g,
            reviews: [...newUnique, ...g.reviews],
            reviewsCount: g.reviewsCount + newUnique.length,
          };
        }
        return g;
      });
    } catch {
      return combinedGems;
    }
  }, []);

  // 2. Initial Data Load & Refresh from REST API (Task 02) dengan loading transisi jelas
  const refreshApiData = useCallback(async () => {
    setIsSyncing(true);
    setIsLoading(true);
    setApiError(null);
    try {
      // 1. Cek konektivitas internet nyata (expo-network + ping cloud)
      const net = await networkService.checkConnection();
      setIsOnline(net.isOnline);

      // 2. Muat data aplikasi
      const [result, cloudBookings] = await Promise.all([
        fetchAllAppDataApi(),
        fetchUserBookingsFromSupabase(),
      ]);
      const gemsWithLocalData = await mergeStoredGemsAndReviews(result.gems);
      setExperiences(result.experiences);
      setGems(gemsWithLocalData);
      setProducts(result.products);

      // Sinkronkan riwayat booking cloud dengan cache lokal (deduplikasi by ID)
      if (cloudBookings.length > 0) {
        const mergedMap = new Map<string, Booking>();
        for (const cb of cloudBookings) mergedMap.set(cb.id, cb);
        for (const lb of bookingsRef.current) {
          if (!mergedMap.has(lb.id)) mergedMap.set(lb.id, lb);
        }
        const mergedBookings = Array.from(mergedMap.values());
        bookingsRef.current = mergedBookings;
        setBookings(mergedBookings);
        void LocalStorage.setItem(LOCAL_STORAGE_KEYS.BOOKINGS, mergedBookings);
      }

      const reallyOnline = net.isOnline || result.isLiveFromApi;
      setIsLiveFromApi(reallyOnline);
      setIsOnline(reallyOnline);
    } catch (err: any) {
      console.warn('Error fetching dynamic data:', err);
      setApiError(err?.message || 'Gagal memuat data dari REST API');
      const net = await networkService.checkConnection();
      setIsOnline(net.isOnline);
      setIsLiveFromApi(net.isOnline);
    } finally {
      setIsSyncing(false);
      setIsLoading(false);
    }
  }, [mergeStoredGemsAndReviews]);

  useEffect(() => {
    let isMounted = true;
    let prevOnline = true;

    // 1. Initial check & load
    void (async () => {
      try {
        const initialNet = await networkService.checkConnection();
        if (isMounted) {
          setIsOnline(initialNet.isOnline);
          setIsLiveFromApi(initialNet.isOnline);
          prevOnline = initialNet.isOnline;
        }
        await refreshApiData();
      } catch (e) {
        console.warn('Initial load error:', e);
      }
    })();

    // 2. Listener realtime dari expo-network (tanpa polling 3 detik yang membebani JS thread)
    const subscription = Network.addNetworkStateListener(async (state) => {
      if (!isMounted) return;
      const isConnected = !!state.isConnected && state.isInternetReachable !== false;

      if (!isConnected) {
        setIsOnline(false);
        setIsLiveFromApi(false);
        prevOnline = false;
      } else {
        const verified = await networkService.checkConnection();
        if (!isMounted) return;
        if (verified.isOnline && !prevOnline) {
          prevOnline = true;
          void refreshApiData();
        } else {
          setIsOnline(verified.isOnline);
          setIsLiveFromApi(verified.isOnline);
          prevOnline = verified.isOnline;
        }
      }
    });

    return () => {
      isMounted = false;
      subscription.remove();
    };
  }, [refreshApiData]);

  // Sync snapshot helper
  const refreshStorageSnapshot = useCallback(async () => {
    const localData = await LocalStorage.getAllStoredData();
    const secureData = await SecureStorage.getSecureStorageSnapshot();
    setStorageSnapshot({ local: localData, secure: secureData });
  }, []);

  // 2. Persist Cart on change
  const saveCartToStorage = useCallback((newCart: CartItem[]) => {
    setCart(newCart);
    void LocalStorage.setItem(LOCAL_STORAGE_KEYS.CART, newCart).catch((err) =>
      console.error('Error saving cart to storage:', err)
    );
  }, []);

  const addToCart = useCallback(
    (product: ArtisanProduct, quantity: number = 1, variant?: string) => {
      setCart((prevCart) => {
        const existingIndex = prevCart.findIndex((item) => item.product.id === product.id);
        let updated: CartItem[];
        if (existingIndex > -1) {
          updated = prevCart.map((item, idx) =>
            idx === existingIndex ? { ...item, quantity: item.quantity + quantity } : item
          );
        } else {
          updated = [...prevCart, { product, quantity, selectedVariant: variant }];
        }
        void LocalStorage.setItem(LOCAL_STORAGE_KEYS.CART, updated).catch((err) =>
          console.error('Error saving cart to storage:', err)
        );
        return updated;
      });
    },
    []
  );

  const removeFromCart = useCallback((productId: string) => {
    setCart((prevCart) => {
      const updated = prevCart.filter((item) => item.product.id !== productId);
      void LocalStorage.setItem(LOCAL_STORAGE_KEYS.CART, updated).catch((err) =>
        console.error('Error saving cart to storage:', err)
      );
      return updated;
    });
  }, []);

  const updateCartQuantity = useCallback(
    (productId: string, quantity: number) => {
      if (quantity <= 0) {
        removeFromCart(productId);
        return;
      }
      setCart((prevCart) => {
        const updated = prevCart.map((item) =>
          item.product.id === productId ? { ...item, quantity } : item
        );
        void LocalStorage.setItem(LOCAL_STORAGE_KEYS.CART, updated).catch((err) =>
          console.error('Error saving cart to storage:', err)
        );
        return updated;
      });
    },
    [removeFromCart]
  );

  const clearCart = useCallback(() => {
    saveCartToStorage([]);
  }, [saveCartToStorage]);

  const cartCount = useMemo(() => cart.reduce((total, item) => total + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () => cart.reduce((total, item) => total + item.product.price * item.quantity, 0),
    [cart]
  );

  // 3. Persist Bookings on change
  const createBooking = useCallback(
    async (
      experience: Experience,
      date: string,
      timeSlot: string,
      guestsCount: number,
      options?: {
        selectedCrafts?: BookingCraftItem[];
        costBreakdown?: BookingCostBreakdown;
        status?: 'Dikonfirmasi' | 'Selesai' | 'Menunggu';
        paymentOrderId?: string;
      }
    ): Promise<Booking> => {
      if (!isStorageLoaded || bookingWritePending.current) {
        throw new Error('Penyimpanan sedang sibuk. Coba lagi sebentar.');
      }
      const selectedCrafts = options?.selectedCrafts?.filter((c) => c.quantity > 0) || [];
      const costBreakdown = options?.costBreakdown;
      const computedTotal =
        costBreakdown?.grandTotalEstimate ?? experience.price * guestsCount;

      const newBooking: Booking = {
        id: `book-${Date.now()}`,
        experienceId: experience.id,
        experienceTitle: experience.title,
        experienceImage: experience.image,
        location: experience.location,
        date,
        timeSlot,
        guestsCount,
        totalPrice: computedTotal,
        status: options?.status ?? 'Dikonfirmasi',
        guideName: experience.guide.name,
        createdAt: new Date().toISOString().split('T')[0],
        ...(selectedCrafts.length > 0 ? { selectedCrafts } : {}),
        ...(costBreakdown ? { costBreakdown } : {}),
        ...(options?.paymentOrderId ? { paymentOrderId: options.paymentOrderId } : {}),
      };

      bookingWritePending.current = true;
      try {
        const updated = [newBooking, ...bookingsRef.current];
        if (!(await LocalStorage.setItem(LOCAL_STORAGE_KEYS.BOOKINGS, updated))) {
          throw new Error('E-tiket gagal disimpan di perangkat. Silakan coba lagi.');
        }
        bookingsRef.current = updated;
        setBookings(updated);
        void saveBookingToSupabase(newBooking).catch(console.warn);
        return newBooking;
      } finally {
        bookingWritePending.current = false;
      }
    },
    [isStorageLoaded]
  );

  // 3b. Persist Midtrans Payment Orders (Menunggu Pembayaran & Riwayat Transaksi)
  const addPaymentOrder = useCallback((order: PaymentOrder) => {
    setPaymentOrders((prev) => {
      const existsIdx = prev.findIndex((o) => o.orderId === order.orderId);
      const updated =
        existsIdx >= 0
          ? prev.map((o, i) => (i === existsIdx ? { ...o, ...order } : o))
          : [order, ...prev];
      void LocalStorage.setItem(LOCAL_STORAGE_KEYS.PAYMENT_ORDERS, updated).catch((err) =>
        console.error('Error saving payment orders to storage:', err)
      );
      return updated;
    });
  }, []);

  const updatePaymentOrderStatus = useCallback(
    (orderId: string, updates: Partial<PaymentOrder>) => {
      setPaymentOrders((prev) => {
        const updated = prev.map((order) =>
          order.orderId === orderId ? { ...order, ...updates } : order
        );
        void LocalStorage.setItem(LOCAL_STORAGE_KEYS.PAYMENT_ORDERS, updated).catch((err) =>
          console.error('Error updating payment order in storage:', err)
        );
        return updated;
      });

      // Sinkronkan status Booking (Menunggu -> Dikonfirmasi) jika pembayaran booking sudah Lunas
      if (updates.status === 'paid') {
        setBookings((prevBookings) => {
          let changed = false;
          const nextBookings = prevBookings.map((b) => {
            if (
              (b.paymentOrderId === orderId || (updates.referenceId && b.id === updates.referenceId)) &&
              b.status !== 'Dikonfirmasi'
            ) {
              changed = true;
              return { ...b, status: 'Dikonfirmasi' as const };
            }
            return b;
          });
          if (changed) {
            bookingsRef.current = nextBookings;
            void LocalStorage.setItem(LOCAL_STORAGE_KEYS.BOOKINGS, nextBookings).catch(() => {});
          }
          return nextBookings;
        });
      }
    },
    []
  );

  const pendingPaymentCount = useMemo(
    () => paymentOrders.filter((o) => o.status === 'pending').length,
    [paymentOrders]
  );

  // 4. Persist Bookmark Gems on change
  const toggleBookmarkGem = useCallback((gemId: string) => {
    setSavedGemIds((prevIds) => {
      const updated = prevIds.includes(gemId)
        ? prevIds.filter((id) => id !== gemId)
        : [...prevIds, gemId];
      void LocalStorage.setItem(LOCAL_STORAGE_KEYS.SAVED_GEMS, updated).catch((err) =>
        console.error('Error saving saved gems to storage:', err)
      );
      return updated;
    });
  }, []);

  // 5. Persist Favorite Products on change
  const toggleFavoriteProduct = useCallback((productId: string) => {
    setFavoriteProductIds((prevIds) => {
      const updated = prevIds.includes(productId)
        ? prevIds.filter((id) => id !== productId)
        : [...prevIds, productId];
      void LocalStorage.setItem(LOCAL_STORAGE_KEYS.FAVORITE_PRODUCTS, updated).catch((err) =>
        console.error('Error saving favorite products to storage:', err)
      );
      return updated;
    });
  }, []);

  // 6. User Preferences Manager (Task 02 - Persistent AsyncStorage)
  const updateUserPreferences = useCallback(async (prefs: Partial<UserPreferences>) => {
    const updated: UserPreferences = { ...userPreferencesRef.current, ...prefs };
    userPreferencesRef.current = updated;
    setUserPreferences(updated);
    await LocalStorage.setItem(LOCAL_STORAGE_KEYS.USER_PREFERENCES, updated);
  }, []);

  // 6b. App Lifecycle Listener (Sprint 10 - Task 03: AppState)
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      const prevState = appStateRef.current;
      appStateRef.current = nextAppState;
      setAppState(nextAppState);

      const timeStr = new Date().toLocaleTimeString('id-ID');

      if (nextAppState === 'background' || nextAppState === 'inactive') {
        // Amankan state & preferensi penting ke AsyncStorage sebelum aplikasi dijeda/masuk background
        void Promise.all([
          LocalStorage.setItem(LOCAL_STORAGE_KEYS.USER_PREFERENCES, userPreferencesRef.current),
          LocalStorage.setItem(LOCAL_STORAGE_KEYS.CART, cartRef.current),
          LocalStorage.setItem(LOCAL_STORAGE_KEYS.SAVED_GEMS, savedGemIdsRef.current),
          LocalStorage.setItem(LOCAL_STORAGE_KEYS.FAVORITE_PRODUCTS, favoriteProductIdsRef.current),
        ]).catch((err) => {
          console.warn('[AppState] Gagal menyimpan state saat transisi ke background:', err);
        });

        const actionLabel =
          nextAppState === 'background'
            ? 'Masuk background — state & preferensi diamankan ke AsyncStorage'
            : 'Status inactive (interupsi sementara) — state diamankan';
        console.log(`[AppState] ${prevState} -> ${nextAppState}: ${actionLabel}`);
        setLifecycleLogs((prev) => [{ state: nextAppState, timestamp: timeStr, action: actionLabel }, ...prev].slice(0, 8));
      } else if (nextAppState === 'active') {
        const cameFromBackground = prevState === 'background' || prevState === 'inactive';
        const actionLabel = cameFromBackground
          ? `Kembali ke foreground (${prevState} -> active) — UI & state konsisten`
          : 'Aplikasi aktif di foreground';
        console.log(`[AppState] ${prevState} -> active: ${actionLabel}`);
        setLifecycleLogs((prev) => [{ state: nextAppState, timestamp: timeStr, action: actionLabel }, ...prev].slice(0, 8));

        if (cameFromBackground) {
          void networkService.checkConnection().then((status) => {
            setIsOnline(status.isOnline);
            setIsLiveFromApi(status.isOnline);
          });
        }
      }
    });

    // Wajib membersihkan listener saat unmount agar tidak terjadi memory leak / listener ganda
    return () => {
      subscription.remove();
    };
  }, []);

  // 7. Secure Storage Operations
  const handleSaveUserSession = useCallback(
    async (session: SecureUserSession): Promise<boolean> => {
      const success = await SecureStorage.saveUserSession(session);
      if (success) {
        setUserSession(session);
        await refreshStorageSnapshot();
      }
      return success;
    },
    [refreshStorageSnapshot]
  );

  const handleClearUserSession = useCallback(async (): Promise<boolean> => {
    const success = await SecureStorage.removeAuthToken();
    await SecureStorage.deleteItem(SECURE_STORAGE_KEYS.USER_CREDENTIALS);
    setUserSession(null);
    await refreshStorageSnapshot();
    return success;
  }, [refreshStorageSnapshot]);

  const handleSaveSecurityPin = useCallback(
    async (pin: string): Promise<boolean> => {
      const success = await SecureStorage.setItem(SECURE_STORAGE_KEYS.SECURITY_PIN, pin);
      if (success) {
        setSecurityPin(pin);
        await refreshStorageSnapshot();
      }
      return success;
    },
    [refreshStorageSnapshot]
  );

  // Reset Storage Handlers
  const clearLocalStorageData = useCallback(async () => {
    await LocalStorage.clearAllAppLocalData();
    setCart([]);
    bookingsRef.current = [];
    setBookings([]);
    setPaymentOrders([]);
    setSavedGemIds([]);
    setFavoriteProductIds([]);
    customGemsRef.current = [];
    deletedGemIdsRef.current = [];
    setCustomGemIds([]);
    setDeletedGemIds([]);
    setUserPreferences(DEFAULT_PREFERENCES);
    await refreshStorageSnapshot();
  }, [refreshStorageSnapshot]);

  const clearSecureStorageData = useCallback(async () => {
    await SecureStorage.clearAllSecureSession();
    setUserSession(null);
    setSecurityPin(null);
    await refreshStorageSnapshot();
  }, [refreshStorageSnapshot]);

  // Add Gem Review
  const addGemReview = useCallback((gemId: string, reviewData: Omit<GemReview, 'id' | 'date'>) => {
    const newReview: GemReview = {
      ...reviewData,
      id: `rev-${Date.now()}`,
      date: 'Baru saja',
    };

    setGems((prev) => {
      const updated = prev.map((g) => {
        if (g.id === gemId) {
          const updatedReviews = [newReview, ...g.reviews];
          return {
            ...g,
            reviews: updatedReviews,
            reviewsCount: g.reviewsCount + 1,
            likesCount: g.likesCount + 1,
          };
        }
        return g;
      });

      // Simpan review & foto bukti kunjungan ke Local Storage secara persisten
      void (async () => {
        try {
          const currentStored = await LocalStorage.getItem<Record<string, GemReview[]>>(
            LOCAL_STORAGE_KEYS.CUSTOM_REVIEWS,
            {}
          );
          const gemReviews = currentStored[gemId] || [];
          currentStored[gemId] = [newReview, ...gemReviews];
          await LocalStorage.setItem(LOCAL_STORAGE_KEYS.CUSTOM_REVIEWS, currentStored);
        } catch (e) {
          console.warn('Gagal menyimpan custom review ke local storage:', e);
        }
      })();

      return updated;
    });
  }, []);

  // Add New Hidden Gem (Community Contribution - Persisten ke AsyncStorage)
  const addHiddenGem = useCallback(
    (
      newGemData: Omit<
        HiddenGem,
        'id' | 'likesCount' | 'reviewsCount' | 'rating' | 'reviews'
      >
    ): HiddenGem => {
      const newGem: HiddenGem = {
        ...newGemData,
        id: `gem-${Date.now()}`,
        likesCount: 1,
        reviewsCount: 0,
        rating: 5.0,
        reviews: [],
      };
      setGems((prev) => [newGem, ...prev]);

      const nextCustomGems = [
        newGem,
        ...customGemsRef.current.filter((g) => g.id !== newGem.id),
      ];
      customGemsRef.current = nextCustomGems;
      setCustomGemIds(nextCustomGems.map((g) => g.id));

      void LocalStorage.setItem(LOCAL_STORAGE_KEYS.CUSTOM_GEMS, nextCustomGems).catch((e) =>
        console.warn('Gagal menyimpan kontribusi Hidden Gem ke local storage:', e)
      );

      return newGem;
    },
    []
  );

  // Delete Hidden Gem (Moderasi Admin / RBAC - Persisten ke AsyncStorage)
  const deleteHiddenGem = useCallback(async (gemId: string): Promise<void> => {
    setGems((prev) => prev.filter((g) => g.id !== gemId));

    if (savedGemIdsRef.current.includes(gemId)) {
      const nextSaved = savedGemIdsRef.current.filter((id) => id !== gemId);
      savedGemIdsRef.current = nextSaved;
      setSavedGemIds(nextSaved);
      await LocalStorage.setItem(LOCAL_STORAGE_KEYS.SAVED_GEMS, nextSaved);
    }

    const isCustom = customGemsRef.current.some((g) => g.id === gemId);
    if (isCustom) {
      const nextCustomGems = customGemsRef.current.filter((g) => g.id !== gemId);
      customGemsRef.current = nextCustomGems;
      setCustomGemIds(nextCustomGems.map((g) => g.id));
      await LocalStorage.setItem(LOCAL_STORAGE_KEYS.CUSTOM_GEMS, nextCustomGems);
    } else if (!deletedGemIdsRef.current.includes(gemId)) {
      const nextDeleted = [...deletedGemIdsRef.current, gemId];
      deletedGemIdsRef.current = nextDeleted;
      setDeletedGemIds(nextDeleted);
      await LocalStorage.setItem(LOCAL_STORAGE_KEYS.DELETED_GEM_IDS, nextDeleted);
    }
  }, []);

  // Restore Catalog Hidden Gems yang sebelumnya dihapus Admin
  const restoreDeletedGems = useCallback(async (): Promise<void> => {
    deletedGemIdsRef.current = [];
    setDeletedGemIds([]);
    await LocalStorage.removeItem(LOCAL_STORAGE_KEYS.DELETED_GEM_IDS);
    await refreshApiData();
  }, [refreshApiData]);

  const contextValue = useMemo(
    () => ({
      experiences,
      gems,
      products,
      // Dynamic REST API Data & Status (Task 02)
      isLoading,
      isSyncing,
      isOnline,
      apiError,
      isLiveFromApi,
      refreshApiData,
      setExperiences,
      setGems,
      setProducts,
      cart,
      bookings,
      paymentOrders,
      pendingPaymentCount,
      savedGemIds,
      favoriteProductIds,
      isStorageLoaded,
      userPreferences,
      updateUserPreferences,
      appState,
      lifecycleLogs,
      userSession,
      securityPin,
      saveUserSession: handleSaveUserSession,
      clearUserSession: handleClearUserSession,
      saveSecurityPin: handleSaveSecurityPin,

      clearLocalStorageData,
      clearSecureStorageData,
      storageSnapshot,
      refreshStorageSnapshot,

      addToCart,
      removeFromCart,
      updateCartQuantity,
      clearCart,
      cartCount,
      cartSubtotal,
      createBooking,
      addPaymentOrder,
      updatePaymentOrderStatus,
      toggleBookmarkGem,
      toggleFavoriteProduct,
      addGemReview,
      addHiddenGem,
      customGemIds,
      deletedGemIds,
      deleteHiddenGem,
      restoreDeletedGems,
    }),
    [
      experiences,
      gems,
      products,
      isLoading,
      isSyncing,
      isOnline,
      apiError,
      isLiveFromApi,
      refreshApiData,
      setExperiences,
      setGems,
      setProducts,
      cart,
      bookings,
      paymentOrders,
      pendingPaymentCount,
      savedGemIds,
      favoriteProductIds,
      isStorageLoaded,
      userPreferences,
      updateUserPreferences,
      appState,
      lifecycleLogs,
      userSession,
      securityPin,
      handleSaveUserSession,
      handleClearUserSession,
      handleSaveSecurityPin,
      clearLocalStorageData,
      clearSecureStorageData,
      storageSnapshot,
      refreshStorageSnapshot,
      addToCart,
      removeFromCart,
      updateCartQuantity,
      clearCart,
      cartCount,
      cartSubtotal,
      createBooking,
      addPaymentOrder,
      updatePaymentOrderStatus,
      toggleBookmarkGem,
      toggleFavoriteProduct,
      addGemReview,
      addHiddenGem,
      customGemIds,
      deletedGemIds,
      deleteHiddenGem,
      restoreDeletedGems,
    ]
  );

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};

export default AppContext;
