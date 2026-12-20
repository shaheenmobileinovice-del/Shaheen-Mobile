import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  DEFAULT_SETTINGS,
  SEED_BANNERS,
  SEED_CATEGORIES,
  SEED_NEWS,
  SEED_ORDERS,
  SEED_PRODUCTS,
  SEED_QUOTATIONS,
  SEED_REVIEWS,
  SEED_USERS,
  SEED_WITHDRAWALS,
} from '../data/seed';
import { generateCode } from '../lib/format';
import {
  ADMIN_EMAIL,
  auth,
  signInWithGooglePopup,
  signOutFirebase,
  testConnection,
} from '../lib/firebase';
import {
  createMessageDoc,
  createNewsletterDoc,
  createOrderDoc,
  createQuotationDoc,
  createReviewDoc,
  createWithdrawalDoc,
  ensureUserProfileDoc,
  fetchPrivateUserData,
  fetchPublicCatalog,
  isFirebaseAdminUser,
  removeBannerDoc,
  removeCategoryDoc,
  removeNewsDoc,
  removeProductDoc,
  removeReviewDoc,
  saveBannerDoc,
  saveCategoryDoc,
  saveNewsDoc,
  saveProductDoc,
  saveSettingsDoc,
  seedCatalogToFirestore,
  syncSellerPublicProfile,
  updateOrderDoc,
  updateQuotationDoc,
  updateUserDoc,
  updateWithdrawalDoc,
} from '../lib/firestoreSync';
import type {
  BannerSlide,
  CartItem,
  Category,
  ContactMessage,
  DealerStatus,
  Language,
  NewsItem,
  NewsletterEntry,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  Quotation,
  QuotationItem,
  ReviewItem,
  RoutePath,
  RouteState,
  SavedAddress,
  SellerStatus,
  StoreSettings,
  ToastMessage,
  UserAccount,
  WithdrawalRequest,
  WithdrawalStatus,
} from '../types';

const STORAGE_KEY = 'shaheen_mobile_state_v1';

interface PersistedState {
  settings: StoreSettings;
  banners: BannerSlide[];
  categories: Category[];
  products: Product[];
  news: NewsItem[];
  reviews: ReviewItem[];
  cart: CartItem[];
  wishlist: string[];
  searchHistory: string[];
  users: UserAccount[];
  currentUserId: string | null;
  orders: Order[];
  quotations: Quotation[];
  withdrawals: WithdrawalRequest[];
  newsletter: NewsletterEntry[];
  messages: ContactMessage[];
  language: Language;
}

function loadInitialState(): PersistedState {
  const defaults: PersistedState = {
    settings: DEFAULT_SETTINGS,
    banners: SEED_BANNERS,
    categories: SEED_CATEGORIES,
    products: SEED_PRODUCTS,
    news: SEED_NEWS,
    reviews: SEED_REVIEWS,
    cart: [],
    wishlist: [],
    searchHistory: [],
    users: SEED_USERS,
    currentUserId: null,
    orders: SEED_ORDERS,
    quotations: SEED_QUOTATIONS,
    withdrawals: SEED_WITHDRAWALS,
    newsletter: [],
    messages: [],
    language: 'en',
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const rawSettings = { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) };
    if (!rawSettings.phone || rawSettings.phone === 'Configure in Admin') {
      rawSettings.phone = DEFAULT_SETTINGS.phone;
    }
    if (!rawSettings.whatsapp) {
      rawSettings.whatsapp = DEFAULT_SETTINGS.whatsapp;
    }
    if (!rawSettings.email || rawSettings.email === 'Configure in Admin') {
      rawSettings.email = DEFAULT_SETTINGS.email;
    }
    const existingBanners = parsed.banners?.length ? parsed.banners : [];
    const oldDefaultIds = new Set(['slide-1', 'slide-2', 'slide-3', 'slide-cover-1']);
    const cleanedBanners = existingBanners.filter(
      (b) => !oldDefaultIds.has(b.id) && !b.image.includes('cover_website_1_6768733c.png')
    );
    const mergedBanners = cleanedBanners.length ? cleanedBanners : SEED_BANNERS;
    return {
      ...defaults,
      ...parsed,
      settings: rawSettings,
      banners: mergedBanners,
      categories: parsed.categories?.length ? parsed.categories : SEED_CATEGORIES,
      products: parsed.products?.length ? parsed.products : SEED_PRODUCTS,
      news: parsed.news?.length ? parsed.news : SEED_NEWS,
      reviews: parsed.reviews?.length ? parsed.reviews : SEED_REVIEWS,
      users: parsed.users?.length ? parsed.users : SEED_USERS,
      withdrawals: parsed.withdrawals ?? SEED_WITHDRAWALS,
    };
  } catch {
    return defaults;
  }
}

function parseHashToRoute(): RouteState {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [pathname, queryStr] = raw.split('?');
  const params = new URLSearchParams(queryStr || '');
  const validPaths: RoutePath[] = [
    '/',
    '/shop',
    '/product',
    '/cart',
    '/checkout',
    '/quotations',
    '/account',
    '/orders',
    '/wishlist',
    '/contact',
    '/seller',
    '/store',
    '/admin',
  ];
  const path = (validPaths.includes(pathname as RoutePath) ? pathname : '/') as RoutePath;
  return {
    path,
    productId: params.get('id') || undefined,
    sellerId: params.get('seller') || undefined,
    category: params.get('category') || undefined,
    brand: params.get('brand') || undefined,
    model: params.get('model') || undefined,
    search: params.get('search') || undefined,
    tab: params.get('tab') || undefined,
    newArrivals: params.get('new') === '1' ? true : undefined,
  };
}

function routeToHash(route: RouteState): string {
  const params = new URLSearchParams();
  if (route.productId) params.set('id', route.productId);
  if (route.sellerId) params.set('seller', route.sellerId);
  if (route.category) params.set('category', route.category);
  if (route.brand) params.set('brand', route.brand);
  if (route.model) params.set('model', route.model);
  if (route.search) params.set('search', route.search);
  if (route.tab) params.set('tab', route.tab);
  if (route.newArrivals) params.set('new', '1');
  const q = params.toString();
  return `#${route.path}${q ? `?${q}` : ''}`;
}

interface StoreContextValue {
  state: PersistedState;
  route: RouteState;
  currentUser: UserAccount | null;
  isApprovedDealer: boolean;
  isApprovedSeller: boolean;
  isSeller: boolean;
  isAdmin: boolean;
  firebaseUser: User | null;
  authReady: boolean;
  firebaseConnected: boolean;
  isFirebaseAdmin: boolean;
  cartCount: number;
  wishlistCount: number;
  toasts: ToastMessage[];
  navigate: (next: RouteState) => void;
  notify: (text: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  setLanguage: (lang: Language) => void;
  signInWithGoogle: () => Promise<{ ok: boolean; error?: string; isAdmin?: boolean }>;
  syncCatalogToCloud: () => Promise<{ ok: boolean; count?: number; error?: string }>;
  // Cart & wishlist
  addToCart: (productId: string, quantity?: number) => void;
  updateCartQty: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  // Search history
  addSearchHistory: (term: string) => void;
  clearSearchHistory: () => void;
  // Pricing helper
  getUnitPrice: (product: Product) => { price: number; isDealer: boolean };
  // Auth & dealer
  login: (email: string, password: string) => { ok: boolean; error?: string };
  registerCustomer: (data: { name: string; email: string; phone: string; password: string; city?: string }) => { ok: boolean; error?: string };
  applyDealer: (data: {
    businessName: string;
    ownerName: string;
    phone: string;
    whatsapp: string;
    city: string;
    address: string;
    businessType: string;
    email: string;
    password: string;
  }) => { ok: boolean; error?: string };
  applySeller: (data: {
    shopName: string;
    ownerName: string;
    phone: string;
    whatsapp: string;
    city: string;
    address: string;
    cnicOrTaxId?: string;
    payoutNote?: string;
    email: string;
    password: string;
  }) => { ok: boolean; error?: string };
  logout: () => void;
  updateProfile: (
    updates: Partial<
      Pick<
        UserAccount,
        'name' | 'phone' | 'whatsapp' | 'city' | 'address' | 'shopName' | 'payoutNote'
      >
    >
  ) => void;
  addSavedAddress: (addr: Omit<SavedAddress, 'id'>) => void;
  removeSavedAddress: (id: string) => void;
  // Orders
  placeOrder: (input: {
    customerName: string;
    phone: string;
    whatsapp: string;
    email: string;
    city: string;
    address: string;
    notes?: string;
    paymentMethod: 'COD' | 'Bank Transfer';
  }) => Order | null;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  updatePaymentStatus: (orderId: string, status: PaymentStatus) => void;
  // Withdrawals
  requestWithdrawal: (input: {
    amount: number;
    method: 'Bank Transfer' | 'JazzCash' | 'Easypaisa';
    accountDetails: string;
  }) => { ok: boolean; error?: string };
  updateWithdrawalStatus: (id: string, status: WithdrawalStatus, adminNote?: string) => void;
  // Quotations
  submitQuotation: (input: {
    customerName: string;
    businessName?: string;
    email: string;
    phone: string;
    notes?: string;
    items: QuotationItem[];
  }) => Quotation;
  respondToQuotation: (quoteId: string, status: 'Accepted' | 'Rejected') => void;
  adminUpdateQuotation: (quoteId: string, items: QuotationItem[], adminNote: string) => void;
  // Reviews, newsletter, contact
  addReview: (review: Omit<ReviewItem, 'id' | 'date'>) => void;
  deleteReview: (id: string) => void;
  subscribeNewsletter: (email: string) => { ok: boolean; message: string };
  submitContactMessage: (msg: Omit<ContactMessage, 'id' | 'createdAt'>) => void;
  // Admin management
  upsertProduct: (product: Product) => void;
  deleteProduct: (id: string) => void;
  upsertCategory: (category: Category) => void;
  deleteCategory: (id: string) => void;
  upsertBanner: (slide: BannerSlide) => void;
  deleteBanner: (id: string) => void;
  moveBanner: (id: string, direction: 'up' | 'down') => void;
  updateAdminCredentials: (data: { name?: string; email: string; password?: string }) => { ok: boolean; error?: string };
  setDealerStatus: (userId: string, status: DealerStatus) => void;
  setSellerStatus: (userId: string, status: SellerStatus) => void;
  setSellerCommission: (userId: string, rate: number) => void;
  updateSettings: (updates: Partial<StoreSettings>) => void;
  upsertNews: (item: NewsItem) => void;
  deleteNews: (id: string) => void;
  resetDemoData: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [route, setRoute] = useState<RouteState>(() => parseHashToRoute());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [firebaseConnected, setFirebaseConnected] = useState(false);

  const firebaseUserRef = useRef<User | null>(null);
  firebaseUserRef.current = firebaseUser;

  const stateRef = useRef(state);
  stateRef.current = state;

  // Persist state in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [state]);

  // Sync Urdu RTL direction on document root
  useEffect(() => {
    document.documentElement.dir = state.language === 'ur' ? 'rtl' : 'ltr';
    document.documentElement.lang = state.language === 'ur' ? 'ur' : 'en';
  }, [state.language]);

  // Hash navigation listener
  useEffect(() => {
    const onHash = () => setRoute(parseHashToRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const notify = useCallback((text: string, type: ToastMessage['type'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const runCloudWrite = useCallback(
    (task: () => Promise<void>, fallbackMsg: string) => {
      void task().catch((err) => {
        console.warn(fallbackMsg, err);
        notify(fallbackMsg, 'error');
      });
    },
    [notify]
  );

  // Test Firestore connectivity & load public catalog once on boot
  useEffect(() => {
    let active = true;
    void (async () => {
      const ok = await testConnection();
      if (!active) return;
      setFirebaseConnected(ok);

      const cloud = await fetchPublicCatalog();
      if (!active) return;

      setState((prev) => {
        let next = prev;
        if (cloud.settings) {
          const mergedSettings: StoreSettings = {
            ...prev.settings,
            ...Object.fromEntries(
              Object.entries(cloud.settings).filter(([, v]) => v !== undefined && v !== '')
            ),
          };
          next = { ...next, settings: mergedSettings };
        }
        if (cloud.banners.length > 0) {
          next = { ...next, banners: cloud.banners };
        }
        if (cloud.categories.length > 0) {
          next = { ...next, categories: cloud.categories };
        }
        if (cloud.products.length > 0) {
          next = { ...next, products: cloud.products };
        }
        if (cloud.news.length > 0) {
          next = { ...next, news: cloud.news };
        }
        if (cloud.reviews.length > 0) {
          next = { ...next, reviews: cloud.reviews };
        }
        if (cloud.sellerCards.length > 0) {
          const userMap = new Map(next.users.map((u) => [u.id, u]));
          cloud.sellerCards.forEach((sc) => {
            if (!sc.id) return;
            const existing = userMap.get(sc.id);
            if (!existing) {
              userMap.set(sc.id, {
                id: sc.id,
                name: sc.name || sc.shopName || 'Partner Shop',
                shopName: sc.shopName || 'Partner Shop',
                email: '',
                phone: '',
                city: sc.city || 'Pakistan',
                businessDetails: sc.businessDetails || '',
                role: 'seller',
                dealerStatus: 'none',
                sellerStatus: sc.sellerStatus || 'approved',
                password: '',
                addresses: [],
                createdAt: new Date().toISOString(),
              });
            }
          });
          next = { ...next, users: Array.from(userMap.values()) };
        }
        return next;
      });
    })();
    return () => {
      active = false;
    };
  }, []);

  // Listen to Firebase Authentication state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) return;

      try {
        const profile = await ensureUserProfileDoc(user);
        const asAdmin = isFirebaseAdminUser(user);
        const priv = await fetchPrivateUserData(user.uid, asAdmin);

        setState((prev) => {
          const usersById = new Map(prev.users.map((u) => [u.id, u]));
          usersById.set(profile.id, { ...usersById.get(profile.id), ...profile });
          if (asAdmin && priv.users.length > 0) {
            priv.users.forEach((u) => {
              usersById.set(u.id, { ...usersById.get(u.id), ...u });
            });
          }

          const mergeById = <T extends { id: string }>(localArr: T[], cloudArr: T[]): T[] => {
            if (cloudArr.length === 0) return localArr;
            const map = new Map(localArr.map((item) => [item.id, item]));
            cloudArr.forEach((item) => map.set(item.id, item));
            return Array.from(map.values());
          };

          return {
            ...prev,
            users: Array.from(usersById.values()),
            currentUserId: profile.id,
            orders: mergeById(prev.orders, priv.orders),
            quotations: mergeById(prev.quotations, priv.quotations),
            withdrawals: mergeById(prev.withdrawals, priv.withdrawals),
            messages: asAdmin ? mergeById(prev.messages, priv.messages) : prev.messages,
          };
        });
      } catch (error) {
        console.warn('Could not hydrate Firebase user profile:', error);
      }
    });
    return () => unsubscribe();
  }, []);

  const navigate = useCallback((next: RouteState) => {
    window.location.hash = routeToHash(next);
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === state.currentUserId) ?? null,
    [state.users, state.currentUserId]
  );

  const isFirebaseAdmin = isFirebaseAdminUser(firebaseUser);

  const isApprovedDealer = Boolean(
    currentUser && (currentUser.role === 'admin' || (currentUser.role === 'dealer' && currentUser.dealerStatus === 'approved'))
  );
  const isSeller = Boolean(currentUser && (currentUser.role === 'seller' || currentUser.role === 'admin'));
  const isApprovedSeller = Boolean(
    currentUser && (currentUser.role === 'admin' || (currentUser.role === 'seller' && currentUser.sellerStatus === 'approved'))
  );
  const isAdmin = Boolean(currentUser && currentUser.role === 'admin');

  const getUnitPrice = useCallback(
    (product: Product) => {
      if (isApprovedDealer && product.dealerPrice > 0) {
        return { price: product.dealerPrice, isDealer: true };
      }
      return { price: product.retailPrice, isDealer: false };
    },
    [isApprovedDealer]
  );

  const cartCount = useMemo(
    () => state.cart.reduce((sum, item) => sum + item.quantity, 0),
    [state.cart]
  );
  const wishlistCount = state.wishlist.length;

  const setLanguage = useCallback((language: Language) => {
    setState((prev) => ({ ...prev, language }));
  }, []);

  const addToCart = useCallback(
    (productId: string, quantity = 1) => {
      const product = state.products.find((p) => p.id === productId);
      if (!product) return;
      if (product.stock <= 0) {
        notify(`${product.name} is currently out of stock.`, 'error');
        return;
      }
      setState((prev) => {
        const existing = prev.cart.find((c) => c.productId === productId);
        const nextQty = Math.min(product.stock, (existing?.quantity ?? 0) + Math.max(1, quantity));
        const nextCart = existing
          ? prev.cart.map((c) => (c.productId === productId ? { ...c, quantity: nextQty } : c))
          : [...prev.cart, { productId, quantity: nextQty }];
        return { ...prev, cart: nextCart };
      });
      notify(`Added ${product.name} to cart.`);
    },
    [state.products, notify]
  );

  const updateCartQty = useCallback(
    (productId: string, quantity: number) => {
      const product = state.products.find((p) => p.id === productId);
      if (quantity <= 0) {
        setState((prev) => ({ ...prev, cart: prev.cart.filter((c) => c.productId !== productId) }));
        return;
      }
      const capped = product ? Math.min(product.stock, quantity) : quantity;
      setState((prev) => ({
        ...prev,
        cart: prev.cart.map((c) => (c.productId === productId ? { ...c, quantity: capped } : c)),
      }));
    },
    [state.products]
  );

  const removeFromCart = useCallback(
    (productId: string) => {
      setState((prev) => ({ ...prev, cart: prev.cart.filter((c) => c.productId !== productId) }));
      notify('Removed item from cart.', 'info');
    },
    [notify]
  );

  const clearCart = useCallback(() => {
    setState((prev) => ({ ...prev, cart: [] }));
  }, []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setState((prev) => {
        const exists = prev.wishlist.includes(productId);
        const next = exists ? prev.wishlist.filter((id) => id !== productId) : [...prev.wishlist, productId];
        notify(exists ? 'Removed from wishlist.' : 'Saved to wishlist.', 'info');
        return { ...prev, wishlist: next };
      });
    },
    [notify]
  );

  const addSearchHistory = useCallback((term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      searchHistory: [clean, ...prev.searchHistory.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 6),
    }));
  }, []);

  const clearSearchHistory = useCallback(() => {
    setState((prev) => ({ ...prev, searchHistory: [] }));
  }, []);

  const login = useCallback(
    (email: string, password: string) => {
      const normalized = email.trim().toLowerCase();
      const user = state.users.find((u) => u.email.toLowerCase() === normalized);
      if (!user || user.password !== password) {
        return { ok: false, error: 'Invalid email or password.' };
      }
      if (user.role === 'dealer' && user.dealerStatus === 'suspended') {
        return { ok: false, error: 'This dealer account has been suspended by an administrator.' };
      }
      if (user.role === 'seller' && user.sellerStatus === 'suspended') {
        return { ok: false, error: 'This seller account has been suspended by an administrator.' };
      }
      setState((prev) => ({ ...prev, currentUserId: user.id }));
      notify(`Signed in as ${user.name}.`);
      return { ok: true };
    },
    [state.users, notify]
  );

  const registerCustomer = useCallback(
    (data: { name: string; email: string; phone: string; password: string; city?: string }) => {
      const normalized = data.email.trim().toLowerCase();
      if (state.users.some((u) => u.email.toLowerCase() === normalized)) {
        return { ok: false, error: 'An account with this email already exists.' };
      }
      const user: UserAccount = {
        id: `u-${Date.now()}`,
        name: data.name.trim(),
        email: normalized,
        phone: data.phone.trim(),
        city: data.city?.trim() || '',
        role: 'customer',
        dealerStatus: 'none',
        password: data.password,
        addresses: [],
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, users: [...prev.users, user], currentUserId: user.id }));
      notify('Account created successfully.');
      return { ok: true };
    },
    [state.users, notify]
  );

  const applyDealer = useCallback(
    (data: {
      businessName: string;
      ownerName: string;
      phone: string;
      whatsapp: string;
      city: string;
      address: string;
      businessType: string;
      email: string;
      password: string;
    }) => {
      const normalized = data.email.trim().toLowerCase();
      if (state.users.some((u) => u.email.toLowerCase() === normalized)) {
        return { ok: false, error: 'An account with this email already exists.' };
      }
      const user: UserAccount = {
        id: `u-d-${Date.now()}`,
        name: data.ownerName.trim(),
        email: normalized,
        phone: data.phone.trim(),
        whatsapp: data.whatsapp.trim(),
        city: data.city.trim(),
        address: data.address.trim(),
        businessName: data.businessName.trim(),
        businessType: data.businessType.trim(),
        role: 'dealer',
        dealerStatus: 'pending',
        password: data.password,
        addresses: [
          {
            id: `addr-${Date.now()}`,
            label: data.businessName.trim(),
            fullName: data.ownerName.trim(),
            phone: data.phone.trim(),
            city: data.city.trim(),
            address: data.address.trim(),
          },
        ],
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, users: [...prev.users, user], currentUserId: user.id }));
      notify('Dealer application submitted. Wholesale rates unlock after admin approval.');
      return { ok: true };
    },
    [state.users, notify]
  );

  const applySeller = useCallback(
    (data: {
      shopName: string;
      ownerName: string;
      phone: string;
      whatsapp: string;
      city: string;
      address: string;
      cnicOrTaxId?: string;
      payoutNote?: string;
      email: string;
      password: string;
    }) => {
      const normalized = data.email.trim().toLowerCase();
      if (state.users.some((u) => u.email.toLowerCase() === normalized)) {
        return { ok: false, error: 'An account with this email already exists.' };
      }
      const user: UserAccount = {
        id: `u-s-${Date.now()}`,
        name: data.ownerName.trim(),
        email: normalized,
        phone: data.phone.trim(),
        whatsapp: data.whatsapp.trim(),
        city: data.city.trim(),
        address: data.address.trim(),
        shopName: data.shopName.trim(),
        businessName: data.shopName.trim(),
        businessType: 'Marketplace Seller',
        cnicOrTaxId: data.cnicOrTaxId?.trim() || '',
        payoutNote: data.payoutNote?.trim() || '',
        role: 'seller',
        dealerStatus: 'none',
        sellerStatus: 'pending',
        password: data.password,
        addresses: [
          {
            id: `addr-${Date.now()}`,
            label: data.shopName.trim(),
            fullName: data.ownerName.trim(),
            phone: data.phone.trim(),
            city: data.city.trim(),
            address: data.address.trim(),
          },
        ],
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, users: [...prev.users, user], currentUserId: user.id }));
      notify('Seller account application submitted. Pending admin approval.');
      return { ok: true };
    },
    [state.users, notify]
  );

  const signInWithGoogle = useCallback(async () => {
    try {
      const cred = await signInWithGooglePopup();
      const profile = await ensureUserProfileDoc(cred.user);
      const adminOk = isFirebaseAdminUser(cred.user);
      setState((prev) => {
        const usersById = new Map(prev.users.map((u) => [u.id, u]));
        usersById.set(profile.id, { ...usersById.get(profile.id), ...profile });
        return { ...prev, users: Array.from(usersById.values()), currentUserId: profile.id };
      });
      notify(adminOk ? `Signed in as Admin (${cred.user.email}).` : `Signed in with Google as ${profile.name}.`);
      return { ok: true, isAdmin: adminOk };
    } catch (error) {
      const rawMsg = error instanceof Error ? error.message : 'Google Sign-In failed.';
      const msg = rawMsg.includes('popup-closed-by-user')
        ? 'Google sign-in popup was closed before completing.'
        : rawMsg.includes('unauthorized-domain')
        ? 'This preview domain is not yet authorized in Firebase Authentication.'
        : rawMsg;
      return { ok: false, error: msg };
    }
  }, [notify]);

  const syncCatalogToCloud = useCallback(async () => {
    const user = firebaseUserRef.current;
    if (!user || !isFirebaseAdminUser(user)) {
      return {
        ok: false,
        error: `Please sign in with Google using ${ADMIN_EMAIL} first.`,
      };
    }
    try {
      const cur = stateRef.current;
      const count = await seedCatalogToFirestore({
        settings: cur.settings,
        banners: cur.banners,
        categories: cur.categories,
        products: cur.products,
        news: cur.news,
      });
      notify(`Synced ${count} records to Firebase Firestore.`);
      return { ok: true, count };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to sync catalog to Firestore.';
      notify('Could not sync catalog to Firebase.', 'error');
      return { ok: false, error: msg };
    }
  }, [notify]);

  const logout = useCallback(() => {
    if (firebaseUserRef.current) {
      void signOutFirebase().catch((err) => console.warn('Firebase sign-out error:', err));
    }
    setState((prev) => ({ ...prev, currentUserId: null }));
    notify('Signed out.', 'info');
  }, [notify]);

  const updateProfile = useCallback(
    (
      updates: Partial<
        Pick<
          UserAccount,
          'name' | 'phone' | 'whatsapp' | 'city' | 'address' | 'shopName' | 'payoutNote'
        >
      >
    ) => {
      if (!state.currentUserId) return;
      const uid = state.currentUserId;
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === uid ? { ...u, ...updates } : u)),
      }));
      const fbUser = firebaseUserRef.current;
      if (fbUser && fbUser.uid === uid) {
        runCloudWrite(
          () => updateUserDoc(uid, { ...updates }),
          'Profile saved locally, but failed to sync to Firebase.'
        );
      }
      notify('Profile updated.');
    },
    [state.currentUserId, notify, runCloudWrite]
  );

  const addSavedAddress = useCallback(
    (addr: Omit<SavedAddress, 'id'>) => {
      if (!state.currentUserId) return;
      const item: SavedAddress = { ...addr, id: `addr-${Date.now()}` };
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === prev.currentUserId ? { ...u, addresses: [...u.addresses, item] } : u)),
      }));
      notify('Address saved.');
    },
    [state.currentUserId, notify]
  );

  const removeSavedAddress = useCallback(
    (id: string) => {
      if (!state.currentUserId) return;
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === prev.currentUserId ? { ...u, addresses: u.addresses.filter((a) => a.id !== id) } : u
        ),
      }));
      notify('Address removed.', 'info');
    },
    [state.currentUserId, notify]
  );

  const placeOrder = useCallback(
    (input: {
      customerName: string;
      phone: string;
      whatsapp: string;
      email: string;
      city: string;
      address: string;
      notes?: string;
      paymentMethod: 'COD' | 'Bank Transfer';
    }) => {
      if (state.cart.length === 0) return null;
      const items = state.cart
        .map((c) => {
          const p = state.products.find((prod) => prod.id === c.productId);
          if (!p) return null;
          const { price, isDealer } = getUnitPrice(p);
          return {
            productId: p.id,
            sku: p.sku,
            name: p.name,
            model: p.model,
            unitPrice: price,
            isDealerPrice: isDealer,
            quantity: c.quantity,
            image: p.images[0] || '',
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x));

      const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
      const shipping = subtotal >= state.settings.freeShippingThreshold ? 0 : state.settings.shippingFee;
      const discount = 0;
      const order: Order = {
        id: `ord-${Date.now()}`,
        orderNumber: generateCode('SM'),
        userId: state.currentUserId ?? undefined,
        customerName: input.customerName.trim(),
        phone: input.phone.trim(),
        whatsapp: input.whatsapp.trim(),
        email: input.email.trim(),
        city: input.city.trim(),
        address: input.address.trim(),
        notes: input.notes?.trim() || '',
        paymentMethod: input.paymentMethod,
        status: 'Pending',
        items,
        subtotal,
        discount,
        shipping,
        total: subtotal - discount + shipping,
        createdAt: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        orders: [order, ...prev.orders],
        cart: [],
        products: prev.products.map((p) => {
          const bought = items.find((i) => i.productId === p.id);
          return bought ? { ...p, stock: Math.max(0, p.stock - bought.quantity) } : p;
        }),
      }));
      const fbUser = firebaseUserRef.current;
      if (fbUser) {
        runCloudWrite(
          () => createOrderDoc(order, fbUser.uid),
          'Order saved locally, but failed to sync to Firebase.'
        );
      }
      notify(`Order ${order.orderNumber} placed successfully.`);
      return order;
    },
    [state.cart, state.products, state.settings, state.currentUserId, getUnitPrice, notify, runCloudWrite]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === orderId ? { ...o, status } : o)),
      }));
      if (isFirebaseAdminUser(firebaseUserRef.current)) {
        runCloudWrite(
          () => updateOrderDoc(orderId, { status }),
          'Status updated locally; Firebase update requires Admin sign-in.'
        );
      }
      notify(`Order status updated to ${status}.`);
    },
    [notify, runCloudWrite]
  );

  const updatePaymentStatus = useCallback(
    (orderId: string, paymentStatus: PaymentStatus) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === orderId ? { ...o, paymentStatus } : o)),
      }));
      if (isFirebaseAdminUser(firebaseUserRef.current)) {
        runCloudWrite(
          () => updateOrderDoc(orderId, { paymentStatus }),
          'Payment status updated locally; Firebase update requires Admin sign-in.'
        );
      }
      notify(`Payment marked as ${paymentStatus}.`);
    },
    [notify, runCloudWrite]
  );

  const requestWithdrawal = useCallback(
    (input: {
      amount: number;
      method: 'Bank Transfer' | 'JazzCash' | 'Easypaisa';
      accountDetails: string;
    }) => {
      if (!currentUser || (currentUser.role !== 'seller' && currentUser.role !== 'admin')) {
        return { ok: false, error: 'Sign in as an approved seller to request a withdrawal.' };
      }
      if (!Number.isFinite(input.amount) || input.amount <= 0) {
        return { ok: false, error: 'Enter a valid withdrawal amount.' };
      }
      if (!input.accountDetails.trim()) {
        return { ok: false, error: 'Enter your bank or mobile wallet account details.' };
      }
      const req: WithdrawalRequest = {
        id: `wd-${Date.now()}`,
        sellerId: currentUser.id,
        sellerName: currentUser.shopName || currentUser.businessName || currentUser.name,
        amount: Math.round(input.amount),
        method: input.method,
        accountDetails: input.accountDetails.trim(),
        status: 'Pending',
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, withdrawals: [req, ...prev.withdrawals] }));
      const fbUser = firebaseUserRef.current;
      if (fbUser) {
        runCloudWrite(
          () => createWithdrawalDoc(req, fbUser.uid),
          'Withdrawal saved locally, but failed to sync to Firebase.'
        );
      }
      notify('Withdrawal request submitted for admin approval.');
      return { ok: true };
    },
    [currentUser, notify, runCloudWrite]
  );

  const updateWithdrawalStatus = useCallback(
    (id: string, status: WithdrawalStatus, adminNote?: string) => {
      setState((prev) => ({
        ...prev,
        withdrawals: prev.withdrawals.map((w) =>
          w.id === id
            ? { ...w, status, adminNote: adminNote ?? w.adminNote, processedAt: new Date().toISOString() }
            : w
        ),
      }));
      if (isFirebaseAdminUser(firebaseUserRef.current)) {
        runCloudWrite(
          () => updateWithdrawalDoc(id, status, adminNote),
          'Withdrawal updated locally; Firebase sync failed.'
        );
      }
      notify(`Withdrawal marked as ${status}.`);
    },
    [notify, runCloudWrite]
  );

  const submitQuotation = useCallback(
    (input: {
      customerName: string;
      businessName?: string;
      email: string;
      phone: string;
      notes?: string;
      items: QuotationItem[];
    }) => {
      const q: Quotation = {
        id: `q-${Date.now()}`,
        quoteNumber: generateCode('QT'),
        userId: state.currentUserId ?? undefined,
        customerName: input.customerName.trim(),
        businessName: input.businessName?.trim() || '',
        email: input.email.trim(),
        phone: input.phone.trim(),
        notes: input.notes?.trim() || '',
        status: 'Requested',
        items: input.items,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, quotations: [q, ...prev.quotations] }));
      const fbUser = firebaseUserRef.current;
      if (fbUser) {
        runCloudWrite(
          () => createQuotationDoc(q, fbUser.uid),
          'Quotation saved locally, but failed to sync to Firebase.'
        );
      }
      notify(`Quotation ${q.quoteNumber} submitted.`);
      return q;
    },
    [state.currentUserId, notify, runCloudWrite]
  );

  const respondToQuotation = useCallback(
    (quoteId: string, status: 'Accepted' | 'Rejected') => {
      setState((prev) => ({
        ...prev,
        quotations: prev.quotations.map((q) => (q.id === quoteId ? { ...q, status } : q)),
      }));
      if (firebaseUserRef.current) {
        runCloudWrite(
          () => updateQuotationDoc(quoteId, { status }),
          'Quotation updated locally, but failed to sync to Firebase.'
        );
      }
      notify(`Quotation marked as ${status}.`);
    },
    [notify, runCloudWrite]
  );

  const adminUpdateQuotation = useCallback(
    (quoteId: string, items: QuotationItem[], adminNote: string) => {
      const totalQuoted = items.reduce(
        (sum, i) => sum + (i.quotedPrice ?? i.requestedPrice) * i.quantity,
        0
      );
      setState((prev) => ({
        ...prev,
        quotations: prev.quotations.map((q) =>
          q.id === quoteId ? { ...q, items, adminNote, totalQuoted, status: 'Quoted' } : q
        ),
      }));
      if (isFirebaseAdminUser(firebaseUserRef.current)) {
        runCloudWrite(
          () => updateQuotationDoc(quoteId, { items, adminNote, totalQuoted, status: 'Quoted' }),
          'Quotation updated locally; Firebase sync failed.'
        );
      }
      notify('Quotation priced and sent.');
    },
    [notify, runCloudWrite]
  );

  const addReview = useCallback(
    (review: Omit<ReviewItem, 'id' | 'date'>) => {
      const next: ReviewItem = {
        ...review,
        id: `rev-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
      };
      setState((prev) => ({ ...prev, reviews: [next, ...prev.reviews] }));
      const fbUser = firebaseUserRef.current;
      if (fbUser) {
        runCloudWrite(
          () => createReviewDoc(next, fbUser.uid),
          'Review saved locally, but failed to sync to Firebase.'
        );
      }
      notify('Thank you for sharing your review.');
    },
    [notify, runCloudWrite]
  );

  const deleteReview = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, reviews: prev.reviews.filter((r) => r.id !== id) }));
      if (isFirebaseAdminUser(firebaseUserRef.current)) {
        runCloudWrite(
          () => removeReviewDoc(id),
          'Review deleted locally; Firebase sync failed.'
        );
      }
      notify('Review removed.', 'info');
    },
    [notify, runCloudWrite]
  );

  const subscribeNewsletter = useCallback(
    (email: string) => {
      const clean = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
        return { ok: false, message: 'Please enter a valid email address.' };
      }
      if (state.newsletter.some((n) => n.email === clean)) {
        return { ok: true, message: 'This email is already subscribed.' };
      }
      setState((prev) => ({
        ...prev,
        newsletter: [{ email: clean, createdAt: new Date().toISOString() }, ...prev.newsletter],
      }));
      const fbUser = firebaseUserRef.current;
      if (fbUser) {
        runCloudWrite(
          () => createNewsletterDoc(clean, fbUser.uid),
          'Subscription saved locally; Firebase sync failed.'
        );
      }
      notify('Subscribed to stock updates.');
      return { ok: true, message: 'Subscribed successfully. You will receive stock & arrival updates.' };
    },
    [state.newsletter, notify, runCloudWrite]
  );

  const submitContactMessage = useCallback(
    (msg: Omit<ContactMessage, 'id' | 'createdAt'>) => {
      const entry: ContactMessage = {
        ...msg,
        id: `msg-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, messages: [entry, ...prev.messages] }));
      const fbUser = firebaseUserRef.current;
      if (fbUser) {
        runCloudWrite(
          () => createMessageDoc(entry, fbUser.uid),
          'Message saved locally; sign in with Google to send to cloud inbox.'
        );
      }
      notify('Message received. Our team will review it shortly.');
    },
    [notify, runCloudWrite]
  );

  const upsertProduct = useCallback(
    (product: Product) => {
      setState((prev) => {
        const exists = prev.products.some((p) => p.id === product.id);
        return {
          ...prev,
          products: exists
            ? prev.products.map((p) => (p.id === product.id ? product : p))
            : [product, ...prev.products],
        };
      });
      const fbUser = firebaseUserRef.current;
      if (fbUser && (isFirebaseAdminUser(fbUser) || product.sellerId === fbUser.uid)) {
        runCloudWrite(
          () => saveProductDoc(product),
          'Product saved locally, but failed to sync to Firebase.'
        );
      }
      notify(`Saved product "${product.name}".`);
    },
    [notify, runCloudWrite]
  );

  const deleteProduct = useCallback(
    (id: string) => {
      const target = stateRef.current.products.find((p) => p.id === id);
      setState((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== id),
        cart: prev.cart.filter((c) => c.productId !== id),
        wishlist: prev.wishlist.filter((w) => w !== id),
      }));
      const fbUser = firebaseUserRef.current;
      if (fbUser && (isFirebaseAdminUser(fbUser) || target?.sellerId === fbUser.uid)) {
        runCloudWrite(
          () => removeProductDoc(id),
          'Product deleted locally, but failed to delete from Firebase.'
        );
      }
      notify('Product deleted.', 'info');
    },
    [notify, runCloudWrite]
  );

  const upsertCategory = useCallback(
    (category: Category) => {
      setState((prev) => {
        const exists = prev.categories.some((c) => c.id === category.id);
        return {
          ...prev,
          categories: exists
            ? prev.categories.map((c) => (c.id === category.id ? category : c))
            : [...prev.categories, category],
        };
      });
      if (isFirebaseAdminUser(firebaseUserRef.current)) {
        runCloudWrite(
          () => saveCategoryDoc(category),
          'Category saved locally; Firebase sync failed.'
        );
      }
      notify(`Saved category "${category.name}".`);
    },
    [notify, runCloudWrite]
  );

  const deleteCategory = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        categories: prev.categories.filter((c) => c.id !== id),
      }));
      if (isFirebaseAdminUser(firebaseUserRef.current)) {
        runCloudWrite(
          () => removeCategoryDoc(id),
          'Category deleted locally; Firebase sync failed.'
        );
      }
      notify('Category deleted.', 'info');
    },
    [notify, runCloudWrite]
  );

  const setDealerStatus = useCallback(
    (userId: string, status: DealerStatus) => {
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, dealerStatus: status } : u)),
      }));
      if (isFirebaseAdminUser(firebaseUserRef.current)) {
        runCloudWrite(
          () => updateUserDoc(userId, { dealerStatus: status }),
          'Dealer status updated locally; Firebase sync failed.'
        );
      }
      notify(`Dealer status updated to ${status}.`);
    },
    [notify, runCloudWrite]
  );

  const setSellerStatus = useCallback(
    (userId: string, status: SellerStatus) => {
      const target = stateRef.current.users.find((u) => u.id === userId);
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, sellerStatus: status } : u)),
      }));
      if (isFirebaseAdminUser(firebaseUserRef.current)) {
        runCloudWrite(async () => {
          await updateUserDoc(userId, { sellerStatus: status });
          if (target) {
            await syncSellerPublicProfile(userId, {
              shopName: target.shopName || target.businessName || target.name,
              city: target.city,
              businessDetails: target.businessDetails,
              sellerStatus: status,
            });
          }
        }, 'Seller status updated locally; Firebase sync failed.');
      }
      notify(`Seller status updated to ${status}.`);
    },
    [notify, runCloudWrite]
  );

  const updateSettings = useCallback(
    (updates: Partial<StoreSettings>) => {
      const nextSettings = { ...stateRef.current.settings, ...updates };
      setState((prev) => ({ ...prev, settings: { ...prev.settings, ...updates } }));
      if (isFirebaseAdminUser(firebaseUserRef.current)) {
        runCloudWrite(
          () => saveSettingsDoc(nextSettings),
          'Settings saved locally, but failed to sync to Firebase.'
        );
      }
      notify('Website settings saved.');
    },
    [notify, runCloudWrite]
  );

  const upsertNews = useCallback(
    (item: NewsItem) => {
      setState((prev) => {
        const exists = prev.news.some((n) => n.id === item.id);
        return {
          ...prev,
          news: exists ? prev.news.map((n) => (n.id === item.id ? item : n)) : [item, ...prev.news],
        };
      });
      if (isFirebaseAdminUser(firebaseUserRef.current)) {
        runCloudWrite(
          () => saveNewsDoc(item),
          'News saved locally; Firebase sync failed.'
        );
      }
      notify('News article saved.');
    },
    [notify, runCloudWrite]
  );

  const deleteNews = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, news: prev.news.filter((n) => n.id !== id) }));
      if (isFirebaseAdminUser(firebaseUserRef.current)) {
        runCloudWrite(
          () => removeNewsDoc(id),
          'News deleted locally; Firebase sync failed.'
        );
      }
      notify('News article deleted.', 'info');
    },
    [notify, runCloudWrite]
  );

  const upsertBanner = useCallback(
    (slide: BannerSlide) => {
      const curBanners = stateRef.current.banners;
      const existingIdx = curBanners.findIndex((b) => b.id === slide.id);
      const order = existingIdx >= 0 ? existingIdx : curBanners.length;
      setState((prev) => {
        const exists = prev.banners.some((b) => b.id === slide.id);
        return {
          ...prev,
          banners: exists
            ? prev.banners.map((b) => (b.id === slide.id ? slide : b))
            : [...prev.banners, slide],
        };
      });
      if (isFirebaseAdminUser(firebaseUserRef.current)) {
        runCloudWrite(
          () => saveBannerDoc(slide, order),
          'Cover saved locally; Firebase sync failed.'
        );
      }
      notify('Promotional banner saved.');
    },
    [notify, runCloudWrite]
  );

  const deleteBanner = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        banners: prev.banners.filter((b) => b.id !== id),
      }));
      if (isFirebaseAdminUser(firebaseUserRef.current)) {
        runCloudWrite(
          () => removeBannerDoc(id),
          'Cover deleted locally; Firebase sync failed.'
        );
      }
      notify('Banner removed.', 'info');
    },
    [notify, runCloudWrite]
  );

  const moveBanner = useCallback(
    (id: string, direction: 'up' | 'down') => {
      const cur = stateRef.current.banners;
      const idx = cur.findIndex((b) => b.id === id);
      if (idx === -1) return;
      const target = direction === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= cur.length) return;
      const next = [...cur];
      [next[idx], next[target]] = [next[target], next[idx]];
      setState((prev) => ({ ...prev, banners: next }));
      if (isFirebaseAdminUser(firebaseUserRef.current)) {
        runCloudWrite(async () => {
          await saveBannerDoc(next[idx], idx);
          await saveBannerDoc(next[target], target);
        }, 'Banner order updated locally; Firebase sync failed.');
      }
    },
    [runCloudWrite]
  );

  const updateAdminCredentials = useCallback(
    (data: { name?: string; email: string; password?: string }) => {
      const normalized = data.email.trim().toLowerCase();
      if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
        return { ok: false, error: 'Enter a valid admin email address.' };
      }
      if (data.password && data.password.length < 4) {
        return { ok: false, error: 'Password must be at least 4 characters.' };
      }
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => {
          if (u.role !== 'admin') return u;
          return {
            ...u,
            name: data.name?.trim() || u.name,
            email: normalized,
            password: data.password ? data.password : u.password,
          };
        }),
      }));
      notify('Owner admin login details updated.');
      return { ok: true };
    },
    [notify]
  );

  const setSellerCommission = useCallback(
    (userId: string, rate: number) => {
      const clamped = Math.max(0, Math.min(50, Math.round(rate * 10) / 10));
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, commissionRate: clamped } : u)),
      }));
      if (isFirebaseAdminUser(firebaseUserRef.current)) {
        runCloudWrite(
          () => updateUserDoc(userId, { commissionRate: clamped }),
          'Commission updated locally; Firebase sync failed.'
        );
      }
      notify(`Seller commission updated to ${clamped}%.`);
    },
    [notify, runCloudWrite]
  );

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      settings: DEFAULT_SETTINGS,
      banners: SEED_BANNERS,
      categories: SEED_CATEGORIES,
      products: SEED_PRODUCTS,
      news: SEED_NEWS,
      reviews: SEED_REVIEWS,
      cart: [],
      wishlist: [],
      searchHistory: [],
      users: SEED_USERS,
      currentUserId: null,
      orders: SEED_ORDERS,
      quotations: SEED_QUOTATIONS,
      withdrawals: SEED_WITHDRAWALS,
      newsletter: [],
      messages: [],
      language: 'en',
    });
    notify('Demonstration store data restored.');
  }, [notify]);

  const value: StoreContextValue = {
    state,
    route,
    currentUser,
    isApprovedDealer,
    isApprovedSeller,
    isSeller,
    isAdmin,
    firebaseUser,
    authReady,
    firebaseConnected,
    isFirebaseAdmin,
    cartCount,
    wishlistCount,
    toasts,
    navigate,
    notify,
    dismissToast,
    setLanguage,
    signInWithGoogle,
    syncCatalogToCloud,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    toggleWishlist,
    addSearchHistory,
    clearSearchHistory,
    getUnitPrice,
    login,
    registerCustomer,
    applyDealer,
    applySeller,
    logout,
    updateProfile,
    addSavedAddress,
    removeSavedAddress,
    placeOrder,
    updateOrderStatus,
    updatePaymentStatus,
    requestWithdrawal,
    updateWithdrawalStatus,
    submitQuotation,
    respondToQuotation,
    adminUpdateQuotation,
    addReview,
    deleteReview,
    subscribeNewsletter,
    submitContactMessage,
    upsertProduct,
    deleteProduct,
    upsertCategory,
    deleteCategory,
    upsertBanner,
    deleteBanner,
    moveBanner,
    updateAdminCredentials,
    setDealerStatus,
    setSellerStatus,
    setSellerCommission,
    updateSettings,
    upsertNews,
    deleteNews,
    resetDemoData,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
