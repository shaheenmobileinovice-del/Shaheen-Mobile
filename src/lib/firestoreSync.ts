import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { ADMIN_EMAIL, db, handleFirestoreError, OperationType } from './firebase';
import type {
  BannerSlide,
  Category,
  ContactMessage,
  NewsItem,
  Order,
  Product,
  Quotation,
  ReviewItem,
  StoreSettings,
  UserAccount,
  WithdrawalRequest,
} from '../types';

function clampStr(value: string | undefined, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

function sanitizeImageUrl(url: string | undefined, fallback = ''): string {
  const clean = (url ?? '').trim();
  if (!clean) return fallback;
  // Never store raw base64 blobs inside Firestore documents
  if (clean.startsWith('data:')) return fallback;
  return clean.slice(0, 1000);
}

function safeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-').slice(0, 120);
  return cleaned || `id-${Date.now()}`;
}

export function isFirebaseAdminUser(user: User | null): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );
}

function tsToIso(val: unknown): string {
  if (typeof val === 'string') return val;
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export async function fetchPublicCatalog(): Promise<{
  settings: Partial<StoreSettings> | null;
  banners: BannerSlide[];
  categories: Category[];
  products: Product[];
  news: NewsItem[];
  reviews: ReviewItem[];
  sellerCards: Partial<UserAccount>[];
}> {
  let settings: Partial<StoreSettings> | null = null;
  try {
    const settingsSnap = await getDoc(doc(db, 'store', 'settings'));
    if (settingsSnap.exists()) {
      const data = settingsSnap.data();
      settings = {
        storeName: data.storeName,
        tagline: data.tagline,
        announcement: data.announcement,
        phone: data.phone,
        whatsapp: data.whatsapp,
        email: data.email,
        address: data.address,
        city: data.city,
        ownerName: data.ownerName,
        ownerBio: data.ownerBio,
        profileImage: data.profileImage,
        heroHeadline: data.heroHeadline,
        heroSubtitle: data.heroSubtitle,
        shippingFee: data.shippingFee,
        freeShippingThreshold: data.freeShippingThreshold,
        defaultCommissionRate: data.defaultCommissionRate,
        bankDetails: data.bankDetails,
      };
    }
  } catch (error) {
    console.warn('Could not load store/settings from Firestore:', error);
  }

  const readCol = async <T,>(colName: string, maxDocs: number, mapFn: (id: string, d: Record<string, unknown>) => T): Promise<T[]> => {
    try {
      const snap = await getDocs(query(collection(db, colName), limit(maxDocs)));
      return snap.docs.map((docSnap) => mapFn(docSnap.id, docSnap.data() as Record<string, unknown>));
    } catch (error) {
      console.warn(`Could not read ${colName} from Firestore:`, error);
      return [];
    }
  };

  const [banners, categories, products, news, reviews, sellerCards] = await Promise.all([
    readCol<BannerSlide & { order?: number }>('banners', 20, (id, d) => ({
      id,
      eyebrow: String(d.eyebrow ?? ''),
      headline: String(d.headline ?? ''),
      subtitle: String(d.subtitle ?? ''),
      primaryLabel: String(d.primaryLabel ?? 'Shop Now'),
      primaryCategory: String(d.primaryCategory ?? ''),
      secondaryLabel: String(d.secondaryLabel ?? ''),
      secondaryCategory: String(d.secondaryCategory ?? ''),
      image: String(d.image ?? ''),
      isFullGraphic: Boolean(d.isFullGraphic),
      order: typeof d.order === 'number' ? d.order : 0,
    })),
    readCol<Category>('categories', 60, (id, d) => ({
      id,
      name: String(d.name ?? ''),
      slug: String(d.slug ?? id),
      group: (d.group as Category['group']) || 'accessories',
      description: String(d.description ?? ''),
      iconName: String(d.iconName ?? 'Smartphone'),
      image: d.image ? String(d.image) : undefined,
    })),
    readCol<Product>('products', 120, (id, d) => ({
      id,
      sku: String(d.sku ?? id),
      name: String(d.name ?? ''),
      brand: String(d.brand ?? ''),
      category: String(d.category ?? 'smartphones'),
      categoryLabel: String(d.categoryLabel ?? ''),
      group: (d.group as Product['group']) || 'phones',
      model: String(d.model ?? ''),
      compatibleModels: Array.isArray(d.compatibleModels) ? d.compatibleModels.map(String) : [],
      retailPrice: Number(d.retailPrice ?? 0),
      previousPrice: typeof d.previousPrice === 'number' ? d.previousPrice : undefined,
      dealerPrice: Number(d.dealerPrice ?? 0),
      wholesaleMinQty: Number(d.wholesaleMinQty ?? 1),
      stock: Number(d.stock ?? 0),
      isFeatured: Boolean(d.isFeatured),
      isNewArrival: Boolean(d.isNewArrival),
      popularity: Number(d.popularity ?? 50),
      rating: Number(d.rating ?? 4.5),
      images: Array.isArray(d.images) ? d.images.map(String) : [],
      description: String(d.description ?? ''),
      specs: Array.isArray(d.specs) ? (d.specs as Product['specs']) : [],
      variations: Array.isArray(d.variations) ? d.variations.map(String) : undefined,
      sellerId: d.sellerId ? String(d.sellerId) : undefined,
      sellerName: d.sellerName ? String(d.sellerName) : undefined,
      createdAt: String(d.createdAt ?? ''),
    })),
    readCol<NewsItem>('news', 20, (id, d) => ({
      id,
      title: String(d.title ?? ''),
      date: String(d.date ?? ''),
      category: String(d.category ?? ''),
      excerpt: String(d.excerpt ?? ''),
      body: String(d.body ?? ''),
      image: String(d.image ?? ''),
    })),
    readCol<ReviewItem>('reviews', 40, (id, d) => ({
      id,
      productId: d.productId ? String(d.productId) : undefined,
      author: String(d.author ?? ''),
      role: String(d.role ?? ''),
      city: String(d.city ?? ''),
      rating: Number(d.rating ?? 5),
      comment: String(d.comment ?? ''),
      date: String(d.date ?? ''),
      isSample: Boolean(d.isSample),
    })),
    readCol<Partial<UserAccount>>('seller_profiles', 40, (id, d) => ({
      id,
      role: 'seller',
      name: String(d.shopName ?? 'Partner Shop'),
      shopName: String(d.shopName ?? 'Partner Shop'),
      city: String(d.city ?? 'Pakistan'),
      businessDetails: String(d.businessDetails ?? ''),
      sellerStatus: (d.sellerStatus as UserAccount['sellerStatus']) || 'approved',
    })),
  ]);

  banners.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  return { settings, banners, categories, products, news, reviews, sellerCards };
}

const inFlightProfileEnsures = new Map<string, Promise<UserAccount>>();

function mapUserDoc(uid: string, d: Record<string, unknown>, user: User): UserAccount {
  const isAdminEmail = isFirebaseAdminUser(user);
  return {
    id: uid,
    name: String(d.name ?? user.displayName ?? 'Customer'),
    email: String(d.email ?? user.email ?? ''),
    phone: String(d.phone ?? ''),
    whatsapp: String(d.whatsapp ?? ''),
    city: String(d.city ?? ''),
    address: String(d.address ?? ''),
    role: isAdminEmail ? 'admin' : ((d.role as UserAccount['role']) || 'customer'),
    dealerStatus: (d.dealerStatus as UserAccount['dealerStatus']) || 'none',
    sellerStatus: (d.sellerStatus as UserAccount['sellerStatus']) || 'none',
    businessName: d.businessName ? String(d.businessName) : undefined,
    businessType: d.businessType ? String(d.businessType) : undefined,
    shopName: d.shopName ? String(d.shopName) : undefined,
    businessDetails: d.businessDetails ? String(d.businessDetails) : undefined,
    payoutNote: d.payoutNote ? String(d.payoutNote) : undefined,
    commissionRate: typeof d.commissionRate === 'number' ? d.commissionRate : undefined,
    password: '',
    addresses: [],
    createdAt: tsToIso(d.createdAt),
  };
}

export async function ensureUserProfileDoc(user: User): Promise<UserAccount> {
  const existingPromise = inFlightProfileEnsures.get(user.uid);
  if (existingPromise) return existingPromise;

  const task = (async (): Promise<UserAccount> => {
    const path = `users/${user.uid}`;
    const ref = doc(db, 'users', user.uid);
    const isAdminEmail = isFirebaseAdminUser(user);

    // Ensure the Firebase Auth ID token is fresh before Firestore evaluates rules
    await user.getIdToken();

    try {
      const snap = await getDocFromServer(ref);
      if (snap.exists()) {
        return mapUserDoc(user.uid, snap.data() as Record<string, unknown>, user);
      }
    } catch {
      try {
        const cached = await getDoc(ref);
        if (cached.exists()) {
          return mapUserDoc(user.uid, cached.data() as Record<string, unknown>, user);
        }
      } catch (readErr) {
        handleFirestoreError(readErr, OperationType.GET, path);
      }
    }

    const payload = {
      uid: user.uid,
      name: clampStr(user.displayName || user.email?.split('@')[0] || 'Customer', 120),
      email: clampStr(user.email || '', 160),
      phone: '',
      whatsapp: '',
      city: '',
      address: '',
      role: isAdminEmail ? 'admin' : 'customer',
      dealerStatus: isAdminEmail ? 'approved' : 'none',
      sellerStatus: 'none',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(ref, payload);
      return {
        id: user.uid,
        name: payload.name,
        email: payload.email,
        phone: '',
        whatsapp: '',
        city: '',
        address: '',
        role: payload.role as UserAccount['role'],
        dealerStatus: payload.dealerStatus as UserAccount['dealerStatus'],
        sellerStatus: payload.sellerStatus as UserAccount['sellerStatus'],
        password: '',
        addresses: [],
        createdAt: new Date().toISOString(),
      };
    } catch (writeErr) {
      // If another tab or concurrent auth listener created the doc first, fetch and return it
      try {
        const retrySnap = await getDocFromServer(ref);
        if (retrySnap.exists()) {
          return mapUserDoc(user.uid, retrySnap.data() as Record<string, unknown>, user);
        }
      } catch {
        // Fall through to report original write error
      }
      handleFirestoreError(writeErr, OperationType.CREATE, path);
    }
  })();

  inFlightProfileEnsures.set(user.uid, task);
  try {
    return await task;
  } finally {
    inFlightProfileEnsures.delete(user.uid);
  }
}

export async function fetchPrivateUserData(uid: string, asAdmin: boolean): Promise<{
  orders: Order[];
  quotations: Quotation[];
  withdrawals: WithdrawalRequest[];
  users: UserAccount[];
  messages: ContactMessage[];
}> {
  const safeQuery = async <T,>(colName: string, q: ReturnType<typeof query>, mapFn: (id: string, d: Record<string, unknown>) => T): Promise<T[]> => {
    try {
      const snap = await getDocs(q);
      return snap.docs.map((docSnap) => mapFn(docSnap.id, docSnap.data() as Record<string, unknown>));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, colName);
    }
  };

  const ordersQ = asAdmin
    ? query(collection(db, 'orders'), limit(100))
    : query(collection(db, 'orders'), where('userId', '==', uid), limit(50));

  const quotesQ = asAdmin
    ? query(collection(db, 'quotations'), limit(60))
    : query(collection(db, 'quotations'), where('userId', '==', uid), limit(40));

  const wdQ = asAdmin
    ? query(collection(db, 'withdrawals'), limit(60))
    : query(collection(db, 'withdrawals'), where('sellerId', '==', uid), limit(40));

  const [orders, quotations, withdrawals] = await Promise.all([
    safeQuery<Order>('orders', ordersQ, (id, d) => ({
      id,
      orderNumber: String(d.orderNumber ?? id),
      userId: String(d.userId ?? ''),
      customerName: String(d.customerName ?? ''),
      phone: String(d.phone ?? ''),
      whatsapp: String(d.whatsapp ?? ''),
      email: String(d.email ?? ''),
      city: String(d.city ?? ''),
      address: String(d.address ?? ''),
      notes: String(d.notes ?? ''),
      paymentMethod: (d.paymentMethod as Order['paymentMethod']) || 'COD',
      paymentStatus: (d.paymentStatus as Order['paymentStatus']) || 'Pending',
      status: (d.status as Order['status']) || 'Pending',
      items: Array.isArray(d.items) ? (d.items as Order['items']) : [],
      subtotal: Number(d.subtotal ?? 0),
      discount: Number(d.discount ?? 0),
      shipping: Number(d.shipping ?? 0),
      total: Number(d.total ?? 0),
      createdAt: tsToIso(d.createdAt),
    })),
    safeQuery<Quotation>('quotations', quotesQ, (id, d) => ({
      id,
      quoteNumber: String(d.quoteNumber ?? id),
      userId: String(d.userId ?? ''),
      customerName: String(d.customerName ?? ''),
      businessName: String(d.businessName ?? ''),
      email: String(d.email ?? ''),
      phone: String(d.phone ?? ''),
      notes: String(d.notes ?? ''),
      status: (d.status as Quotation['status']) || 'Requested',
      items: Array.isArray(d.items) ? (d.items as Quotation['items']) : [],
      totalQuoted: typeof d.totalQuoted === 'number' ? d.totalQuoted : undefined,
      adminNote: String(d.adminNote ?? ''),
      createdAt: tsToIso(d.createdAt),
    })),
    safeQuery<WithdrawalRequest>('withdrawals', wdQ, (id, d) => ({
      id,
      sellerId: String(d.sellerId ?? ''),
      sellerName: String(d.sellerName ?? ''),
      amount: Number(d.amount ?? 0),
      method: (d.method as WithdrawalRequest['method']) || 'Bank Transfer',
      accountDetails: String(d.accountDetails ?? ''),
      status: (d.status as WithdrawalRequest['status']) || 'Pending',
      adminNote: d.adminNote ? String(d.adminNote) : undefined,
      createdAt: tsToIso(d.createdAt),
    })),
  ]);

  let users: UserAccount[] = [];
  let messages: ContactMessage[] = [];
  if (asAdmin) {
    [users, messages] = await Promise.all([
      safeQuery<UserAccount>('users', query(collection(db, 'users'), limit(100)), (id, d) => ({
        id,
        name: String(d.name ?? ''),
        email: String(d.email ?? ''),
        phone: String(d.phone ?? ''),
        whatsapp: String(d.whatsapp ?? ''),
        city: String(d.city ?? ''),
        address: String(d.address ?? ''),
        role: (d.role as UserAccount['role']) || 'customer',
        dealerStatus: (d.dealerStatus as UserAccount['dealerStatus']) || 'none',
        sellerStatus: (d.sellerStatus as UserAccount['sellerStatus']) || 'none',
        businessName: d.businessName ? String(d.businessName) : undefined,
        businessType: d.businessType ? String(d.businessType) : undefined,
        shopName: d.shopName ? String(d.shopName) : undefined,
        businessDetails: d.businessDetails ? String(d.businessDetails) : undefined,
        payoutNote: d.payoutNote ? String(d.payoutNote) : undefined,
        commissionRate: typeof d.commissionRate === 'number' ? d.commissionRate : undefined,
        password: '',
        addresses: [],
        createdAt: tsToIso(d.createdAt),
      })),
      safeQuery<ContactMessage>('messages', query(collection(db, 'messages'), limit(60)), (id, d) => ({
        id,
        name: String(d.name ?? ''),
        phone: String(d.phone ?? ''),
        email: String(d.email ?? ''),
        subject: String(d.subject ?? ''),
        message: String(d.message ?? ''),
        createdAt: tsToIso(d.createdAt),
      })),
    ]);
  }

  return { orders, quotations, withdrawals, users, messages };
}

export async function saveSettingsDoc(settings: StoreSettings): Promise<void> {
  const path = 'store/settings';
  try {
    await setDoc(doc(db, 'store', 'settings'), {
      storeName: clampStr(settings.storeName, 120) || 'SHAHEEN MOBILE CENTER',
      tagline: clampStr(settings.tagline, 160),
      announcement: clampStr(settings.announcement, 300),
      phone: clampStr(settings.phone, 40),
      whatsapp: clampStr(settings.whatsapp, 40),
      email: clampStr(settings.email, 120),
      address: clampStr(settings.address, 240),
      city: clampStr(settings.city, 80),
      ownerName: clampStr(settings.ownerName, 120),
      ownerBio: clampStr(settings.ownerBio, 500),
      profileImage: sanitizeImageUrl(settings.profileImage, '/assets/aistudio/650119ed-a034-48a2-b13c-f1ef39b1012d_8c331c53.png'),
      heroHeadline: clampStr(settings.heroHeadline, 160),
      heroSubtitle: clampStr(settings.heroSubtitle, 360),
      shippingFee: Math.max(0, Number(settings.shippingFee) || 0),
      freeShippingThreshold: Math.max(0, Number(settings.freeShippingThreshold) || 0),
      defaultCommissionRate: Math.max(0, Math.min(50, Number(settings.defaultCommissionRate) || 5)),
      bankDetails: clampStr(settings.bankDetails, 600),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveBannerDoc(slide: BannerSlide, order: number): Promise<void> {
  const id = safeId(slide.id);
  const path = `banners/${id}`;
  const cleanImage = sanitizeImageUrl(slide.image, '/assets/aistudio/cover_website_2_50c38899.png');
  try {
    await setDoc(doc(db, 'banners', id), {
      id,
      eyebrow: clampStr(slide.eyebrow, 120),
      headline: clampStr(slide.headline, 160) || 'Shaheen Mobile Center',
      subtitle: clampStr(slide.subtitle, 400),
      primaryLabel: clampStr(slide.primaryLabel, 60),
      primaryCategory: clampStr(slide.primaryCategory, 80),
      secondaryLabel: clampStr(slide.secondaryLabel, 60),
      secondaryCategory: clampStr(slide.secondaryCategory, 80),
      image: cleanImage,
      isFullGraphic: Boolean(slide.isFullGraphic),
      order: Math.max(0, Math.min(1000, Math.round(order))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeBannerDoc(bannerId: string): Promise<void> {
  const path = `banners/${bannerId}`;
  try {
    await deleteDoc(doc(db, 'banners', bannerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveProductDoc(product: Product): Promise<void> {
  const id = safeId(product.id);
  const path = `products/${id}`;
  const images = (product.images || [])
    .map((u) => sanitizeImageUrl(u))
    .filter(Boolean)
    .slice(0, 6);
  try {
    await setDoc(doc(db, 'products', id), {
      id,
      sku: clampStr(product.sku, 64) || id,
      name: clampStr(product.name, 160) || 'Product',
      brand: clampStr(product.brand, 80) || 'Brand',
      category: clampStr(product.category, 100) || 'smartphones',
      categoryLabel: clampStr(product.categoryLabel, 100) || 'Smartphones',
      group: product.group,
      model: clampStr(product.model, 100) || 'Standard',
      compatibleModels: (product.compatibleModels || []).slice(0, 20).map((m) => clampStr(m, 100)),
      retailPrice: Math.max(0, Number(product.retailPrice) || 0),
      ...(product.previousPrice ? { previousPrice: Math.max(0, Number(product.previousPrice)) } : {}),
      dealerPrice: Math.max(0, Number(product.dealerPrice) || 0),
      wholesaleMinQty: Math.max(1, Math.round(Number(product.wholesaleMinQty) || 1)),
      stock: Math.max(0, Math.round(Number(product.stock) || 0)),
      isFeatured: Boolean(product.isFeatured),
      isNewArrival: Boolean(product.isNewArrival),
      popularity: Math.max(0, Math.min(10000, Number(product.popularity) || 50)),
      rating: Math.max(0, Math.min(5, Number(product.rating) || 4.5)),
      images: images.length ? images : ['/src/assets/images/prod_flagship_phone_1797671224287.jpg'],
      description: clampStr(product.description, 2000),
      specs: (product.specs || []).slice(0, 20),
      variations: (product.variations || []).slice(0, 20).map((v) => clampStr(v, 80)),
      ...(product.sellerId ? { sellerId: clampStr(product.sellerId, 128) } : {}),
      ...(product.sellerName ? { sellerName: clampStr(product.sellerName, 120) } : {}),
      createdAt: clampStr(product.createdAt, 40) || new Date().toISOString().slice(0, 10),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeProductDoc(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCategoryDoc(cat: Category): Promise<void> {
  const id = safeId(cat.id);
  const path = `categories/${id}`;
  try {
    await setDoc(doc(db, 'categories', id), {
      id,
      name: clampStr(cat.name, 100),
      slug: safeId(cat.slug || cat.name),
      group: cat.group,
      description: clampStr(cat.description, 300),
      iconName: clampStr(cat.iconName, 60) || 'Smartphone',
      ...(cat.image ? { image: sanitizeImageUrl(cat.image) } : {}),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeCategoryDoc(catId: string): Promise<void> {
  const path = `categories/${catId}`;
  try {
    await deleteDoc(doc(db, 'categories', catId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveNewsDoc(item: NewsItem): Promise<void> {
  const id = safeId(item.id);
  const path = `news/${id}`;
  try {
    await setDoc(doc(db, 'news', id), {
      id,
      title: clampStr(item.title, 160),
      date: clampStr(item.date, 40),
      category: clampStr(item.category, 80),
      excerpt: clampStr(item.excerpt, 400),
      body: clampStr(item.body, 2000),
      image: sanitizeImageUrl(item.image),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeNewsDoc(id: string): Promise<void> {
  const path = `news/${id}`;
  try {
    await deleteDoc(doc(db, 'news', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createOrderDoc(order: Order, uid: string): Promise<void> {
  const id = safeId(order.id);
  const path = `orders/${id}`;
  try {
    await setDoc(doc(db, 'orders', id), {
      id,
      orderNumber: clampStr(order.orderNumber, 40),
      userId: uid,
      customerName: clampStr(order.customerName, 120),
      phone: clampStr(order.phone, 40),
      whatsapp: clampStr(order.whatsapp, 40),
      email: clampStr(order.email, 160),
      city: clampStr(order.city, 80),
      address: clampStr(order.address, 300),
      notes: clampStr(order.notes, 500),
      paymentMethod: order.paymentMethod,
      paymentStatus: 'Pending',
      status: 'Pending',
      items: order.items.slice(0, 30),
      subtotal: Math.max(0, Number(order.subtotal) || 0),
      discount: Math.max(0, Number(order.discount) || 0),
      shipping: Math.max(0, Number(order.shipping) || 0),
      total: Math.max(0, Number(order.total) || 0),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateOrderDoc(orderId: string, updates: { status?: Order['status']; paymentStatus?: Order['paymentStatus'] }): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createQuotationDoc(q: Quotation, uid: string): Promise<void> {
  const id = safeId(q.id);
  const path = `quotations/${id}`;
  try {
    await setDoc(doc(db, 'quotations', id), {
      id,
      quoteNumber: clampStr(q.quoteNumber, 40),
      userId: uid,
      customerName: clampStr(q.customerName, 120),
      businessName: clampStr(q.businessName, 120),
      email: clampStr(q.email, 160),
      phone: clampStr(q.phone, 40),
      notes: clampStr(q.notes, 600),
      status: 'Requested',
      items: q.items.slice(0, 30),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateQuotationDoc(quoteId: string, updates: Record<string, unknown>): Promise<void> {
  const path = `quotations/${quoteId}`;
  try {
    await updateDoc(doc(db, 'quotations', quoteId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createWithdrawalDoc(req: WithdrawalRequest, uid: string): Promise<void> {
  const id = safeId(req.id);
  const path = `withdrawals/${id}`;
  try {
    await setDoc(doc(db, 'withdrawals', id), {
      id,
      sellerId: uid,
      sellerName: clampStr(req.sellerName, 120),
      amount: Math.max(1, Number(req.amount) || 1),
      method: req.method,
      accountDetails: clampStr(req.accountDetails, 300),
      status: 'Pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateWithdrawalDoc(id: string, status: WithdrawalRequest['status'], adminNote?: string): Promise<void> {
  const path = `withdrawals/${id}`;
  try {
    await updateDoc(doc(db, 'withdrawals', id), {
      status,
      ...(adminNote !== undefined ? { adminNote: clampStr(adminNote, 400) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserDoc(uid: string, updates: Record<string, unknown>): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncSellerPublicProfile(
  sellerId: string,
  data: { shopName: string; city?: string; businessDetails?: string; sellerStatus: UserAccount['sellerStatus'] }
): Promise<void> {
  const path = `seller_profiles/${sellerId}`;
  try {
    await setDoc(doc(db, 'seller_profiles', sellerId), {
      sellerId,
      shopName: clampStr(data.shopName, 120) || 'Partner Shop',
      city: clampStr(data.city, 80),
      businessDetails: clampStr(data.businessDetails, 500),
      sellerStatus: data.sellerStatus || 'pending',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createReviewDoc(rev: ReviewItem, uid: string): Promise<void> {
  const id = safeId(rev.id);
  const path = `reviews/${id}`;
  try {
    await setDoc(doc(db, 'reviews', id), {
      id,
      authorUid: uid,
      ...(rev.productId ? { productId: clampStr(rev.productId, 128) } : {}),
      author: clampStr(rev.author, 100),
      role: clampStr(rev.role, 80),
      city: clampStr(rev.city, 80),
      rating: Math.max(1, Math.min(5, Math.round(rev.rating))),
      comment: clampStr(rev.comment, 1000),
      date: rev.date || new Date().toISOString().slice(0, 10),
      isSample: Boolean(rev.isSample),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeReviewDoc(id: string): Promise<void> {
  const path = `reviews/${id}`;
  try {
    await deleteDoc(doc(db, 'reviews', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createMessageDoc(msg: ContactMessage, uid: string): Promise<void> {
  const id = safeId(msg.id);
  const path = `messages/${id}`;
  try {
    await setDoc(doc(db, 'messages', id), {
      id,
      senderUid: uid,
      name: clampStr(msg.name, 120),
      phone: clampStr(msg.phone, 40),
      email: clampStr(msg.email, 160),
      subject: clampStr(msg.subject, 160),
      message: clampStr(msg.message, 2000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createNewsletterDoc(email: string, uid: string): Promise<void> {
  const id = safeId(`nl-${uid}`);
  const path = `newsletter/${id}`;
  try {
    await setDoc(doc(db, 'newsletter', id), {
      uid,
      email: clampStr(email, 160),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Explicit admin-only sync button: seeds current settings, banners, categories,
 * products, and news to Firestore once. Never invoked automatically on mount.
 */
export async function seedCatalogToFirestore(payload: {
  settings: StoreSettings;
  banners: BannerSlide[];
  categories: Category[];
  products: Product[];
  news: NewsItem[];
}): Promise<number> {
  await saveSettingsDoc(payload.settings);
  const batch = writeBatch(db);
  let count = 1;

  payload.banners.slice(0, 10).forEach((b, idx) => {
    const id = safeId(b.id);
    batch.set(doc(db, 'banners', id), {
      id,
      eyebrow: clampStr(b.eyebrow, 120),
      headline: clampStr(b.headline, 160) || 'Shaheen Mobile Center',
      subtitle: clampStr(b.subtitle, 400),
      primaryLabel: clampStr(b.primaryLabel, 60),
      primaryCategory: clampStr(b.primaryCategory, 80),
      secondaryLabel: clampStr(b.secondaryLabel, 60),
      secondaryCategory: clampStr(b.secondaryCategory, 80),
      image: sanitizeImageUrl(b.image, '/assets/aistudio/cover_website_2_50c38899.png'),
      isFullGraphic: Boolean(b.isFullGraphic),
      order: idx,
      updatedAt: serverTimestamp(),
    });
    count += 1;
  });

  payload.categories.slice(0, 30).forEach((c) => {
    const id = safeId(c.id);
    batch.set(doc(db, 'categories', id), {
      id,
      name: clampStr(c.name, 100),
      slug: safeId(c.slug || c.name),
      group: c.group,
      description: clampStr(c.description, 300),
      iconName: clampStr(c.iconName, 60) || 'Smartphone',
      ...(c.image ? { image: sanitizeImageUrl(c.image) } : {}),
    });
    count += 1;
  });

  payload.products.slice(0, 40).forEach((p) => {
    const id = safeId(p.id);
    const images = (p.images || []).map((u) => sanitizeImageUrl(u)).filter(Boolean).slice(0, 6);
    batch.set(doc(db, 'products', id), {
      id,
      sku: clampStr(p.sku, 64) || id,
      name: clampStr(p.name, 160) || 'Product',
      brand: clampStr(p.brand, 80) || 'Brand',
      category: clampStr(p.category, 100) || 'smartphones',
      categoryLabel: clampStr(p.categoryLabel, 100) || 'Smartphones',
      group: p.group,
      model: clampStr(p.model, 100) || 'Standard',
      compatibleModels: (p.compatibleModels || []).slice(0, 20).map((m) => clampStr(m, 100)),
      retailPrice: Math.max(0, Number(p.retailPrice) || 0),
      ...(p.previousPrice ? { previousPrice: Math.max(0, Number(p.previousPrice)) } : {}),
      dealerPrice: Math.max(0, Number(p.dealerPrice) || 0),
      wholesaleMinQty: Math.max(1, Math.round(Number(p.wholesaleMinQty) || 1)),
      stock: Math.max(0, Math.round(Number(p.stock) || 0)),
      isFeatured: Boolean(p.isFeatured),
      isNewArrival: Boolean(p.isNewArrival),
      popularity: Math.max(0, Math.min(10000, Number(p.popularity) || 50)),
      rating: Math.max(0, Math.min(5, Number(p.rating) || 4.5)),
      images: images.length ? images : ['/src/assets/images/prod_flagship_phone_1797671224287.jpg'],
      description: clampStr(p.description, 2000),
      specs: (p.specs || []).slice(0, 20),
      variations: (p.variations || []).slice(0, 20).map((v) => clampStr(v, 80)),
      ...(p.sellerId ? { sellerId: clampStr(p.sellerId, 128) } : {}),
      ...(p.sellerName ? { sellerName: clampStr(p.sellerName, 120) } : {}),
      createdAt: clampStr(p.createdAt, 40) || new Date().toISOString().slice(0, 10),
      updatedAt: serverTimestamp(),
    });
    count += 1;
  });

  payload.news.slice(0, 10).forEach((n) => {
    const id = safeId(n.id);
    batch.set(doc(db, 'news', id), {
      id,
      title: clampStr(n.title, 160),
      date: clampStr(n.date, 40),
      category: clampStr(n.category, 80),
      excerpt: clampStr(n.excerpt, 400),
      body: clampStr(n.body, 2000),
      image: sanitizeImageUrl(n.image),
    });
    count += 1;
  });

  try {
    await batch.commit();
    return count;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_seed');
  }
}
