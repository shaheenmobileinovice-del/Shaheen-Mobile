import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CloudUpload,
  Edit2,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { IMAGE_PRESETS, MEDIA, PAKISTAN_CITIES } from '../data/seed';
import { useStore } from '../context/StoreContext';
import { ADMIN_EMAIL, FIREBASE_PROJECT_ID } from '../lib/firebase';
import { formatPKR, formatShortDate } from '../lib/format';
import { readImageAsDataUrl } from '../lib/imageUpload';
import { ProfileAvatar } from './Media';
import { InvoiceModal } from './InvoiceModal';
import type { BannerSlide, Category, CategoryGroup, NewsItem, Order, OrderStatus, PaymentStatus, Product } from '../types';

type AdminTab = 'overview' | 'owner' | 'products' | 'categories' | 'orders' | 'dealers' | 'payouts' | 'banners' | 'quotations' | 'settings';

const PAYMENT_STATUSES: PaymentStatus[] = ['Pending', 'Paid', 'Refunded'];

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Dispatched',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export function AdminView() {
  const {
    state,
    route,
    isAdmin,
    firebaseUser,
    firebaseConnected,
    isFirebaseAdmin,
    login,
    signInWithGoogle,
    syncCatalogToCloud,
    upsertProduct,
    deleteProduct,
    upsertCategory,
    deleteCategory,
    upsertBanner,
    deleteBanner,
    moveBanner,
    updateAdminCredentials,
    updateOrderStatus,
    updatePaymentStatus,
    updateWithdrawalStatus,
    setDealerStatus,
    setSellerStatus,
    setSellerCommission,
    adminUpdateQuotation,
    updateSettings,
    upsertNews,
    deleteNews,
    deleteReview,
    resetDemoData,
    notify,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>((route.tab as AdminTab) || 'overview');
  const [adminEmail, setAdminEmail] = useState('admin@shaheenmobile.demo');
  const [adminPassword, setAdminPassword] = useState('admin');
  const [authError, setAuthError] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [syncStatus, setSyncStatus] = useState<{ ok: boolean; text: string } | null>(null);

  // Product modal editor
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  // Category modal editor
  const [newCat, setNewCat] = useState<{ name: string; slug: string; group: CategoryGroup; description: string }>({
    name: '',
    slug: '',
    group: 'accessories',
    description: '',
  });

  // Settings form
  const [settingsForm, setSettingsForm] = useState(state.settings);
  const [newsDraft, setNewsDraft] = useState<NewsItem>({
    id: '',
    title: '',
    date: new Date().toISOString().slice(0, 10),
    category: 'New Arrivals',
    excerpt: '',
    body: '',
    image: MEDIA.hero,
  });

  const [bannerDraft, setBannerDraft] = useState<BannerSlide>({
    id: '',
    eyebrow: 'Smart Choice • Better Technology',
    headline: '',
    subtitle: '',
    primaryLabel: 'Shop Now',
    primaryCategory: '',
    secondaryLabel: 'Explore Accessories',
    secondaryCategory: 'accessories',
    image: MEDIA.cover2,
    isFullGraphic: true,
  });
  const [editingBannerId, setEditingBannerId] = useState<string | null>(null);
  const [uploadingCover, setUploadingCover] = useState(false);

  // Owner profile & credentials state
  const adminAccount = state.users.find((u) => u.role === 'admin');
  const [ownerForm, setOwnerForm] = useState({
    ownerName: state.settings.ownerName || 'Shaheen Mobile Owner',
    storeName: state.settings.storeName,
    tagline: state.settings.tagline,
    email: state.settings.email,
    phone: state.settings.phone,
    whatsapp: state.settings.whatsapp,
    city: state.settings.city || 'Pakistan',
    address: state.settings.address,
    ownerBio: state.settings.ownerBio || '',
    profileImage: state.settings.profileImage || MEDIA.profile,
  });
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [credForm, setCredForm] = useState({
    name: adminAccount?.name || 'Store Administrator',
    email: adminAccount?.email || 'admin@shaheenmobile.demo',
    newPassword: '',
  });
  const [credMsg, setCredMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Quotation pricing state
  const [pricingQuoteId, setPricingQuoteId] = useState<string | null>(null);
  const [quotePrices, setQuotePrices] = useState<Record<string, number>>({});
  const [quoteAdminNote, setQuoteAdminNote] = useState('');

  React.useEffect(() => {
    setSettingsForm(state.settings);
    setOwnerForm({
      ownerName: state.settings.ownerName || 'Shaheen Mobile Owner',
      storeName: state.settings.storeName,
      tagline: state.settings.tagline,
      email: state.settings.email,
      phone: state.settings.phone,
      whatsapp: state.settings.whatsapp,
      city: state.settings.city || 'Pakistan',
      address: state.settings.address,
      ownerBio: state.settings.ownerBio || '',
      profileImage: state.settings.profileImage || MEDIA.profile,
    });
  }, [state.settings]);

  React.useEffect(() => {
    if (route.tab) {
      setTab(route.tab as AdminTab);
    }
  }, [route.tab]);

  React.useEffect(() => {
    if (adminAccount) {
      setCredForm((prev) => ({ ...prev, name: adminAccount.name, email: adminAccount.email }));
    }
  }, [adminAccount?.id, adminAccount?.email, adminAccount?.name]);

  const resetBannerDraft = () => {
    setEditingBannerId(null);
    setBannerDraft({
      id: '',
      eyebrow: 'Smart Choice • Better Technology',
      headline: '',
      subtitle: '',
      primaryLabel: 'Shop Now',
      primaryCategory: '',
      secondaryLabel: 'Explore Accessories',
      secondaryCategory: 'accessories',
      image: MEDIA.cover2,
      isFullGraphic: true,
    });
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setUploadingCover(true);
      const dataUrl = await readImageAsDataUrl(file, 1600, 0.84);
      setBannerDraft((prev) => ({ ...prev, image: dataUrl }));
      notify('Cover image loaded. Click Save Changes to apply.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load cover image.', 'error');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setUploadingAvatar(true);
      const dataUrl = await readImageAsDataUrl(file, 512, 0.88);
      setOwnerForm((prev) => ({ ...prev, profileImage: dataUrl }));
      notify('Profile picture loaded. Click Save Owner Profile to apply.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load profile picture.', 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="bg-[#F4F6F9] py-16 px-4 min-h-[70vh]">
        <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-xl p-8 space-y-5 shadow-sm">
          <div className="flex items-center gap-3">
            <ProfileAvatar size="md" alt="Admin profile" />
            <div>
              <p className="text-[12px] font-medium text-[#2563EB]">Protected Console</p>
              <h1 className="font-display text-[22px] font-bold text-[#0B1F3A] mt-0.5">Admin Sign In</h1>
            </div>
          </div>
          <p className="text-[13px] text-slate-600">
            Sign in with Google using the store owner email (<span className="font-mono text-[12px] text-[#0B1F3A]">{ADMIN_EMAIL}</span>) to manage Firebase Firestore live data.
          </p>
          <button
            type="button"
            disabled={googleLoading}
            onClick={async () => {
              setAuthError('');
              setGoogleLoading(true);
              const res = await signInWithGoogle();
              setGoogleLoading(false);
              if (!res.ok) {
                setAuthError(res.error || 'Google Sign-In failed.');
              } else if (!res.isAdmin) {
                setAuthError(`Signed in, but only ${ADMIN_EMAIL} has Admin permissions in Firebase.`);
              }
            }}
            className="w-full h-11 rounded-lg bg-[#1D4ED8] hover:bg-[#0EA5E9] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-2.5 disabled:opacity-60 transition-colors"
          >
            <svg className="w-4 h-4 shrink-0 bg-white rounded-full p-0.5" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
              <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
            </svg>
            <span>{googleLoading ? 'Connecting...' : 'Sign in with Google (Admin)'}</span>
          </button>
          <div className="relative flex items-center py-0.5">
            <div className="flex-grow border-t border-slate-200" />
            <span className="px-2.5 text-[11px] text-slate-400">or local preview sign-in</span>
            <div className="flex-grow border-t border-slate-200" />
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const res = login(adminEmail, adminPassword);
              if (!res.ok) setAuthError(res.error || 'Access denied.');
            }}
            className="space-y-3.5"
          >
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">Admin Email</label>
              <input
                required
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">Password</label>
              <input
                required
                type="password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
              />
            </div>
            {authError && (
              <p className="text-[12px] text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">{authError}</p>
            )}
            <button
              type="submit"
              className="w-full h-11 rounded-lg bg-[#0B1F3A] hover:bg-[#112B50] text-white text-[14px] font-semibold"
            >
              Sign In to Admin Dashboard
            </button>
          </form>
        </div>
      </div>
    );
  }

  const totalRevenue = state.orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((s, o) => s + o.total, 0);
  const pendingOrders = state.orders.filter((o) => o.status === 'Pending').length;
  const lowStockCount = state.products.filter((p) => p.stock <= 6).length;
  const totalCustomers = state.users.filter((u) => u.role === 'customer').length;
  const totalDealers = state.users.filter((u) => u.role === 'dealer').length;
  const totalSellers = state.users.filter((u) => u.role === 'seller').length;

  const openNewProduct = () => {
    setIsNewProduct(true);
    setEditingProduct({
      id: `p-${Date.now()}`,
      sku: `SM-NEW-${Math.floor(100 + Math.random() * 900)}`,
      name: '',
      brand: 'Samsung',
      category: 'smartphones',
      categoryLabel: 'Smartphones',
      group: 'phones',
      model: '',
      compatibleModels: [],
      retailPrice: 0,
      dealerPrice: 0,
      wholesaleMinQty: 3,
      stock: 10,
      isFeatured: false,
      isNewArrival: true,
      popularity: 50,
      rating: 4.5,
      images: [MEDIA.phone],
      description: '',
      specs: [{ label: 'Warranty', value: 'Configurable in Admin' }],
      createdAt: new Date().toISOString().slice(0, 10),
    });
  };

  return (
    <div className="bg-[#F4F6F9] py-8 min-h-[75vh]">
      <div className="max-w-7xl mx-auto px-4 lg:px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <ProfileAvatar size="md" alt="Admin profile" />
            <div>
              <h1 className="font-display text-[28px] font-bold text-[#0B1F3A]">Admin Dashboard</h1>
              <p className="text-[13px] text-slate-600 mt-0.5">
                Manage inventory, orders, dealer approvals, quotations, and storefront settings.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetDemoData}
            className="h-9 px-3.5 rounded-lg border border-slate-300 bg-white text-[12px] font-medium text-slate-700 hover:border-[#0B1F3A] inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo Data</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3">
          {(
            [
              ['overview', 'Overview'],
              ['owner', 'Owner Profile'],
              ['banners', `Covers / Sliders (${state.banners.length})`],
              ['products', `Products (${state.products.length})`],
              ['categories', `Categories (${state.categories.length})`],
              ['orders', `Orders (${state.orders.length})`],
              ['dealers', `Users, Dealers & Sellers (${state.users.length - 1})`],
              ['payouts', `Withdrawals (${state.withdrawals.length})`],
              ['quotations', `Quotations (${state.quotations.length})`],
              ['settings', 'Website Settings'],
            ] as [AdminTab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-3.5 py-2 rounded-lg text-[13px] font-medium whitespace-nowrap transition-colors ${
                tab === key
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-[#0B1F3A]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
              {[
                { label: 'Total Products', value: state.products.length },
                { label: 'Total Orders', value: state.orders.length },
                { label: 'Customers', value: totalCustomers },
                { label: 'Dealers', value: totalDealers },
                { label: 'Sellers', value: totalSellers },
                { label: 'Pending Orders', value: pendingOrders },
                { label: 'Low Stock', value: lowStockCount },
                { label: 'Total Revenue', value: formatPKR(totalRevenue) },
              ].map((kpi) => (
                <div key={kpi.label} className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-[11px] font-medium text-slate-500">{kpi.label}</p>
                  <p className="font-mono text-[18px] font-bold text-[#0B1F3A] mt-1 tabular-nums truncate">
                    {kpi.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Firebase Cloud Sync Panel */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="font-display text-[16px] font-semibold text-[#0B1F3A]">Firebase Cloud Database</h2>
                <p className="text-[12px] text-slate-600">
                  {firebaseConnected ? 'Connected to Firestore' : 'Checking connection...'} · Project:{' '}
                  <span className="font-mono text-[#0B1F3A]">{FIREBASE_PROJECT_ID}</span>
                  {isFirebaseAdmin && firebaseUser?.email
                    ? ` · Signed in as ${firebaseUser.email}`
                    : ` · Sign in with Google (${ADMIN_EMAIL}) to push live catalog updates.`}
                </p>
                {syncStatus && (
                  <p className={`text-[12px] font-medium ${syncStatus.ok ? 'text-emerald-700' : 'text-red-600'}`}>
                    {syncStatus.text}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {!isFirebaseAdmin ? (
                  <button
                    type="button"
                    disabled={googleLoading}
                    onClick={async () => {
                      setGoogleLoading(true);
                      const res = await signInWithGoogle();
                      setGoogleLoading(false);
                      if (!res.ok) {
                        setSyncStatus({ ok: false, text: res.error || 'Google Sign-In failed.' });
                      } else if (!res.isAdmin) {
                        setSyncStatus({ ok: false, text: `Please choose ${ADMIN_EMAIL} for Admin cloud sync.` });
                      } else {
                        setSyncStatus({ ok: true, text: 'Admin Google session active. Ready to sync.' });
                      }
                    }}
                    className="h-9 px-4 rounded-lg bg-[#0B1F3A] hover:bg-[#112B50] text-white text-[12px] font-semibold"
                  >
                    {googleLoading ? 'Connecting...' : 'Sign in with Google'}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={syncingCloud}
                    onClick={async () => {
                      setSyncingCloud(true);
                      setSyncStatus(null);
                      const res = await syncCatalogToCloud();
                      setSyncingCloud(false);
                      if (res.ok) {
                        setSyncStatus({ ok: true, text: `Synced ${res.count} documents to Firestore successfully.` });
                      } else {
                        setSyncStatus({ ok: false, text: res.error || 'Sync failed.' });
                      }
                    }}
                    className="h-9 px-4 rounded-lg bg-[#1D4ED8] hover:bg-[#0EA5E9] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                  >
                    <CloudUpload className="w-4 h-4" />
                    <span>{syncingCloud ? 'Syncing...' : 'Sync Store Catalog to Firebase'}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <h2 className="font-display text-[16px] font-semibold text-[#0B1F3A] mb-3">Low Stock Products</h2>
                <div className="divide-y divide-slate-100">
                  {state.products
                    .filter((p) => p.stock <= 6)
                    .map((p) => (
                      <div key={p.id} className="py-2.5 flex justify-between items-center text-[13px]">
                        <span className="text-slate-700 truncate">{p.name}</span>
                        <span className="font-mono font-semibold text-amber-700 tabular-nums shrink-0">
                          {p.stock} left
                        </span>
                      </div>
                    ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <h2 className="font-display text-[16px] font-semibold text-[#0B1F3A] mb-3">Recent Contact Messages</h2>
                {state.messages.length === 0 ? (
                  <p className="text-[13px] text-slate-500">No contact inquiries yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {state.messages.slice(0, 5).map((m) => (
                      <div key={m.id} className="py-2.5 text-[13px]">
                        <p className="font-semibold text-[#0B1F3A]">{m.name} · {m.subject}</p>
                        <p className="text-slate-600 line-clamp-1">{m.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* OWNER PROFILE */}
        {tab === 'owner' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateSettings(ownerForm);
              }}
              className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center gap-4 pb-4 border-b border-slate-200">
                <ProfileAvatar size="lg" alt={ownerForm.ownerName} srcOverride={ownerForm.profileImage} />
                <div className="space-y-2">
                  <div>
                    <h2 className="font-display text-[18px] font-bold text-[#0B1F3A]">Owner &amp; Website Profile</h2>
                    <p className="text-[12px] text-slate-500">
                      This profile picture and owner info appears in Account, Header, Contact, Seller Center, and Admin.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="h-8 px-3 rounded-lg bg-[#1D4ED8] hover:bg-[#0EA5E9] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingAvatar ? 'Loading...' : 'Upload Profile Picture'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarUpload}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setOwnerForm((prev) => ({ ...prev, profileImage: MEDIA.profile }))}
                      className="h-8 px-3 rounded-lg border border-slate-300 text-slate-700 hover:border-[#0B1F3A] text-[12px] font-medium"
                    >
                      Reset Default
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">Profile Picture URL (optional)</label>
                <input
                  value={ownerForm.profileImage.startsWith('data:') ? '' : ownerForm.profileImage}
                  placeholder={ownerForm.profileImage.startsWith('data:') ? 'Uploaded image active (paste URL to replace)' : 'https://... or /assets/...'}
                  onChange={(e) => setOwnerForm({ ...ownerForm, profileImage: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Device uploads preview locally on this device. Paste a hosted image URL or keep built-in paths to sync across all devices via Firebase.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[12px] font-medium text-slate-700 mb-1">Owner Full Name</label>
                  <input
                    required
                    value={ownerForm.ownerName}
                    onChange={(e) => setOwnerForm({ ...ownerForm, ownerName: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700 mb-1">Store Display Name</label>
                  <input
                    required
                    value={ownerForm.storeName}
                    onChange={(e) => setOwnerForm({ ...ownerForm, storeName: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[12px] font-medium text-slate-700 mb-1">Tagline</label>
                  <input
                    value={ownerForm.tagline}
                    onChange={(e) => setOwnerForm({ ...ownerForm, tagline: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700 mb-1">Contact Phone</label>
                  <input
                    value={ownerForm.phone}
                    onChange={(e) => setOwnerForm({ ...ownerForm, phone: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700 mb-1">WhatsApp Number</label>
                  <input
                    value={ownerForm.whatsapp}
                    onChange={(e) => setOwnerForm({ ...ownerForm, whatsapp: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700 mb-1">Owner / Contact Email</label>
                  <input
                    type="email"
                    value={ownerForm.email}
                    onChange={(e) => setOwnerForm({ ...ownerForm, email: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700 mb-1">City</label>
                  <select
                    value={ownerForm.city}
                    onChange={(e) => setOwnerForm({ ...ownerForm, city: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-[13px]"
                  >
                    <option value="Pakistan">Pakistan</option>
                    {PAKISTAN_CITIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[12px] font-medium text-slate-700 mb-1">Shop Address</label>
                  <input
                    value={ownerForm.address}
                    onChange={(e) => setOwnerForm({ ...ownerForm, address: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[12px] font-medium text-slate-700 mb-1">Owner Bio / Store Introduction</label>
                  <textarea
                    rows={3}
                    value={ownerForm.ownerBio}
                    onChange={(e) => setOwnerForm({ ...ownerForm, ownerBio: e.target.value })}
                    className="w-full p-3 rounded-lg border border-slate-300 text-[13px]"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="h-11 px-6 rounded-lg bg-[#1D4ED8] hover:bg-[#0EA5E9] text-white text-[14px] font-semibold transition-colors"
              >
                Save Owner Profile
              </button>
            </form>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const res = updateAdminCredentials({
                  name: credForm.name,
                  email: credForm.email,
                  password: credForm.newPassword || undefined,
                });
                if (!res.ok) {
                  setCredMsg({ ok: false, text: res.error || 'Could not update credentials.' });
                } else {
                  setCredMsg({ ok: true, text: 'Admin sign-in details updated successfully.' });
                  setCredForm((prev) => ({ ...prev, newPassword: '' }));
                }
              }}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <div>
                <h2 className="font-display text-[17px] font-semibold text-[#0B1F3A]">Owner Admin Login</h2>
                <p className="text-[12px] text-slate-500 mt-0.5">
                  Update your local administrator name, email, or password.
                </p>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">Admin Display Name</label>
                <input
                  required
                  value={credForm.name}
                  onChange={(e) => setCredForm({ ...credForm, name: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">Admin Sign-In Email</label>
                <input
                  required
                  type="email"
                  value={credForm.email}
                  onChange={(e) => setCredForm({ ...credForm, email: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">New Password (leave blank to keep current)</label>
                <input
                  type="password"
                  minLength={4}
                  placeholder="Enter new password"
                  value={credForm.newPassword}
                  onChange={(e) => setCredForm({ ...credForm, newPassword: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                />
              </div>
              {credMsg && (
                <p className={`text-[12px] p-2.5 rounded-lg border ${credMsg.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-700'}`}>
                  {credMsg.text}
                </p>
              )}
              <button
                type="submit"
                className="w-full h-10 rounded-lg bg-[#0B1F3A] hover:bg-[#112B50] text-white text-[13px] font-semibold"
              >
                Update Admin Login
              </button>
            </form>
          </div>
        )}

        {/* PRODUCTS */}
        {tab === 'products' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-[16px] font-semibold text-[#0B1F3A]">Product Inventory</h2>
              <button
                type="button"
                onClick={openNewProduct}
                className="h-9 px-3.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13px] font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-start text-[13px]">
                <thead className="bg-[#F4F6F9] text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4 text-start font-medium">Product</th>
                    <th className="py-2.5 px-3 text-start font-medium">SKU</th>
                    <th className="py-2.5 px-3 text-end font-medium">Retail</th>
                    <th className="py-2.5 px-3 text-end font-medium">Dealer</th>
                    <th className="py-2.5 px-3 text-end font-medium">Stock</th>
                    <th className="py-2.5 px-4 text-end font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.products.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F4F6F9]/50">
                      <td className="py-3 px-4 font-medium text-[#0B1F3A] max-w-xs truncate">{p.name}</td>
                      <td className="py-3 px-3 font-mono text-[12px] text-slate-500">{p.sku}</td>
                      <td className="py-3 px-3 text-end font-mono tabular-nums">{formatPKR(p.retailPrice)}</td>
                      <td className="py-3 px-3 text-end font-mono tabular-nums text-[#2563EB]">{formatPKR(p.dealerPrice)}</td>
                      <td className={`py-3 px-3 text-end font-mono tabular-nums ${p.stock <= 6 ? 'text-amber-700 font-semibold' : ''}`}>
                        {p.stock}
                      </td>
                      <td className="py-3 px-4 text-end whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setIsNewProduct(false);
                            setEditingProduct(p);
                          }}
                          className="p-1.5 text-slate-600 hover:text-[#2563EB]"
                          aria-label="Edit product"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteProduct(p.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600"
                          aria-label="Delete product"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CATEGORIES */}
        {tab === 'categories' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newCat.name.trim()) return;
                const slug = newCat.slug.trim() || newCat.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
                const cat: Category = {
                  id: `cat-${Date.now()}`,
                  name: newCat.name.trim(),
                  slug,
                  group: newCat.group,
                  description: newCat.description.trim(),
                  iconName: newCat.group === 'parts' ? 'Wrench' : newCat.group === 'gadgets' ? 'Headphones' : 'Smartphone',
                };
                upsertCategory(cat);
                setNewCat({ name: '', slug: '', group: 'accessories', description: '' });
              }}
              className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3"
            >
              <h2 className="font-display text-[16px] font-semibold text-[#0B1F3A]">Add Category</h2>
              <input
                required
                placeholder="Category name"
                value={newCat.name}
                onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
              />
              <input
                placeholder="Slug (optional)"
                value={newCat.slug}
                onChange={(e) => setNewCat({ ...newCat, slug: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
              />
              <select
                value={newCat.group}
                onChange={(e) => setNewCat({ ...newCat, group: e.target.value as CategoryGroup })}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-[13px]"
              >
                <option value="phones">Mobile Phones</option>
                <option value="accessories">Accessories</option>
                <option value="parts">Spare Parts</option>
                <option value="gadgets">Smart Gadgets</option>
              </select>
              <textarea
                rows={2}
                placeholder="Short description"
                value={newCat.description}
                onChange={(e) => setNewCat({ ...newCat, description: e.target.value })}
                className="w-full p-3 rounded-lg border border-slate-300 text-[13px]"
              />
              <button
                type="submit"
                className="w-full h-10 rounded-lg bg-[#2563EB] text-white text-[13px] font-semibold"
              >
                Add Category
              </button>
            </form>

            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
              {state.categories.map((c) => (
                <div key={c.id} className="p-4 flex items-center justify-between gap-3 text-[13px]">
                  <div>
                    <p className="font-semibold text-[#0B1F3A]">{c.name}</p>
                    <p className="text-[12px] text-slate-500 capitalize">
                      {c.group} · /{c.slug}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteCategory(c.id)}
                    className="text-slate-400 hover:text-red-600 p-1"
                    aria-label="Delete category"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ORDERS */}
        {tab === 'orders' && (
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            {state.orders.map((o) => (
              <div key={o.id} className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-mono font-bold text-[#0B1F3A]">{o.orderNumber}</p>
                    <p className="text-[12px] text-slate-500">
                      {o.customerName} ({o.phone}) · {o.city} · {formatShortDate(o.createdAt)} · {o.paymentMethod}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      value={o.status}
                      onChange={(e) => updateOrderStatus(o.id, e.target.value as OrderStatus)}
                      className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-[13px] font-medium"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                    <select
                      value={o.paymentStatus || 'Pending'}
                      onChange={(e) => updatePaymentStatus(o.id, e.target.value as PaymentStatus)}
                      aria-label="Payment status"
                      className="h-9 px-2.5 rounded-lg border border-slate-300 bg-[#F4F6F9] text-[12px] font-medium"
                    >
                      {PAYMENT_STATUSES.map((ps) => (
                        <option key={ps} value={ps}>Payment: {ps}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setInvoiceOrder(o)}
                      className="h-9 px-3 rounded-lg border border-slate-300 hover:border-[#0B1F3A] text-[12px] font-medium inline-flex items-center gap-1 no-print"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Invoice</span>
                    </button>
                  </div>
                </div>
                <div className="text-[13px] text-slate-700 flex flex-wrap justify-between gap-2">
                  <span>{o.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}</span>
                  <span className="font-mono font-bold text-[#0B1F3A] tabular-nums">{formatPKR(o.total)}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* DEALERS & CUSTOMERS */}
        {tab === 'dealers' && (
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            {state.users
              .filter((u) => u.role !== 'admin')
              .map((u) => (
                <div key={u.id} className="p-5 flex flex-wrap items-center justify-between gap-4 text-[13px]">
                  <div>
                    <p className="font-semibold text-[#0B1F3A]">
                      {u.name} {u.shopName || u.businessName ? `· ${u.shopName || u.businessName}` : ''}
                    </p>
                    <p className="text-[12px] text-slate-500">
                      {u.email} · {u.phone || 'No phone'} · {u.city || 'Pakistan'} · Role: {u.role}
                    </p>
                    {u.role === 'dealer' && (
                      <p className="text-[12px] font-medium mt-1 text-[#2563EB]">
                        Dealer status: {u.dealerStatus.toUpperCase()}
                      </p>
                    )}
                    {u.role === 'seller' && (
                      <p className="text-[12px] font-medium mt-1 text-[#2563EB]">
                        Seller status: {(u.sellerStatus || 'pending').toUpperCase()}
                      </p>
                    )}
                  </div>
                  {u.role === 'dealer' && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDealerStatus(u.id, 'approved')}
                        className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-semibold inline-flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDealerStatus(u.id, 'suspended')}
                        className="h-8 px-3 rounded-lg border border-red-300 text-red-600 hover:bg-red-50 text-[12px] font-semibold"
                      >
                        Suspend
                      </button>
                    </div>
                  )}
                  {u.role === 'seller' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1 text-[12px] text-slate-600 me-1">
                        <span>Comm %</span>
                        <input
                          type="number"
                          min={0}
                          max={50}
                          step={0.5}
                          value={u.commissionRate ?? state.settings.defaultCommissionRate}
                          onChange={(e) => setSellerCommission(u.id, Number(e.target.value))}
                          className="w-16 h-8 px-2 rounded border border-slate-300 font-mono text-[12px]"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setSellerStatus(u.id, 'approved')}
                        className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-semibold inline-flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSellerStatus(u.id, 'suspended')}
                        className="h-8 px-3 rounded-lg border border-red-300 text-red-600 hover:bg-red-50 text-[12px] font-semibold"
                      >
                        Suspend
                      </button>
                    </div>
                  )}
                </div>
              ))}
          </div>
        )}

        {/* WITHDRAWALS & PAYOUTS */}
        {tab === 'payouts' && (
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            {state.withdrawals.length === 0 ? (
              <div className="p-10 text-center text-[14px] text-slate-500">No withdrawal requests yet.</div>
            ) : (
              state.withdrawals.map((w) => (
                <div key={w.id} className="p-5 flex flex-wrap items-center justify-between gap-4 text-[13px]">
                  <div>
                    <p className="font-mono font-bold text-[#0B1F3A] tabular-nums">
                      {formatPKR(w.amount)} · {w.sellerName}
                    </p>
                    <p className="text-[12px] text-slate-500 mt-0.5">
                      {w.method} · {w.accountDetails} · {formatShortDate(w.createdAt)}
                    </p>
                    <p className={`text-[12px] font-semibold mt-1 ${w.status === 'Paid' ? 'text-emerald-700' : w.status === 'Rejected' ? 'text-red-600' : 'text-amber-700'}`}>
                      Status: {w.status}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateWithdrawalStatus(w.id, 'Paid')}
                      className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[12px] font-semibold"
                    >
                      Mark Paid
                    </button>
                    <button
                      type="button"
                      onClick={() => updateWithdrawalStatus(w.id, 'Rejected')}
                      className="h-8 px-3 rounded-lg border border-red-300 text-red-600 hover:bg-red-50 text-[12px] font-semibold"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* HOMEPAGE SLIDER BANNERS */}
        {tab === 'banners' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!bannerDraft.headline.trim()) return;
                upsertBanner({
                  ...bannerDraft,
                  id: editingBannerId || bannerDraft.id || `slide-${Date.now()}`,
                });
                resetBannerDraft();
              }}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-[13px]"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-[16px] font-semibold text-[#0B1F3A]">
                  {editingBannerId ? 'Edit Cover Banner' : 'Add Promotional Cover'}
                </h2>
                {editingBannerId && (
                  <button
                    type="button"
                    onClick={resetBannerDraft}
                    className="text-[12px] font-medium text-slate-500 hover:text-[#0B1F3A]"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              {/* Live Cover Preview */}
              <div className="rounded-lg overflow-hidden bg-[#02050B] border border-slate-200 aspect-[16/6] flex items-center justify-center">
                <img
                  src={bannerDraft.image}
                  alt="Cover preview"
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="h-9 px-3 rounded-lg bg-[#0B1F3A] hover:bg-[#1D4ED8] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingCover ? 'Loading...' : 'Upload New Cover'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCoverUpload}
                    className="hidden"
                  />
                </label>
                <span className="text-[11px] text-slate-500">PNG / JPG / WebP</span>
              </div>
              <p className="text-[11px] text-slate-500">
                Device uploads preview locally. To sync covers across all devices in Firebase, paste a hosted image URL or use built-in assets.
              </p>

              <select
                value={IMAGE_PRESETS.some((p) => p.url === bannerDraft.image) ? bannerDraft.image : ''}
                onChange={(e) => {
                  if (e.target.value) setBannerDraft({ ...bannerDraft, image: e.target.value });
                }}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white"
              >
                <option value="">Choose preset image...</option>
                {IMAGE_PRESETS.map((p) => (
                  <option key={p.url} value={p.url}>{p.label}</option>
                ))}
              </select>

              <input
                placeholder="Or paste custom cover image URL"
                value={bannerDraft.image.startsWith('data:') ? '' : bannerDraft.image}
                onChange={(e) => setBannerDraft({ ...bannerDraft, image: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-300"
              />

              <input placeholder="Eyebrow text" value={bannerDraft.eyebrow} onChange={(e) => setBannerDraft({ ...bannerDraft, eyebrow: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-300" />
              <input required placeholder="Headline" value={bannerDraft.headline} onChange={(e) => setBannerDraft({ ...bannerDraft, headline: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-300" />
              <textarea rows={2} placeholder="Subtitle" value={bannerDraft.subtitle} onChange={(e) => setBannerDraft({ ...bannerDraft, subtitle: e.target.value })} className="w-full p-2.5 rounded-lg border border-slate-300" />
              <div className="grid grid-cols-2 gap-2.5">
                <input placeholder="Primary CTA" value={bannerDraft.primaryLabel} onChange={(e) => setBannerDraft({ ...bannerDraft, primaryLabel: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-300" />
                <input placeholder="Target slug (blank=all)" value={bannerDraft.primaryCategory || ''} onChange={(e) => setBannerDraft({ ...bannerDraft, primaryCategory: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-300" />
                <input placeholder="Secondary CTA" value={bannerDraft.secondaryLabel} onChange={(e) => setBannerDraft({ ...bannerDraft, secondaryLabel: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-300" />
                <input placeholder="Secondary slug" value={bannerDraft.secondaryCategory || ''} onChange={(e) => setBannerDraft({ ...bannerDraft, secondaryCategory: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-300" />
              </div>
              <label className="flex items-center gap-2 text-[12px] text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(bannerDraft.isFullGraphic)}
                  onChange={(e) => setBannerDraft({ ...bannerDraft, isFullGraphic: e.target.checked })}
                  className="rounded border-slate-300"
                />
                <span>Full-artwork cover banner (hide text overlay)</span>
              </label>
              <button type="submit" className="w-full h-10 rounded-lg bg-[#1D4ED8] hover:bg-[#0EA5E9] text-white text-[13px] font-semibold">
                {editingBannerId ? 'Save Cover Changes' : 'Add Banner Slide'}
              </button>
            </form>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
              {state.banners.length === 0 ? (
                <div className="p-8 text-center text-[13px] text-slate-500">
                  No cover banners yet. Add one using the form on the left.
                </div>
              ) : (
                state.banners.map((b, idx) => (
                  <div
                    key={b.id}
                    className={`p-4 flex items-center justify-between gap-4 ${
                      editingBannerId === b.id ? 'bg-[#EFF6FF]/60' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={b.image}
                        alt={b.headline}
                        className="w-24 h-12 rounded object-cover bg-[#02050B] border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-[11px] text-[#1D4ED8] font-medium">
                          {idx === 0 ? 'Primary Cover · ' : ''}
                          {b.isFullGraphic ? 'Full Cover Artwork' : b.eyebrow}
                        </p>
                        <p className="font-display font-semibold text-[#0B1F3A] truncate">{b.headline}</p>
                        <p className="text-[12px] text-slate-500 line-clamp-1">{b.subtitle}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveBanner(b.id, 'up')}
                        className="text-slate-400 hover:text-[#0B1F3A] disabled:opacity-25 p-1.5"
                        aria-label="Move cover up"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === state.banners.length - 1}
                        onClick={() => moveBanner(b.id, 'down')}
                        className="text-slate-400 hover:text-[#0B1F3A] disabled:opacity-25 p-1.5"
                        aria-label="Move cover down"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBannerId(b.id);
                          setBannerDraft({ ...b });
                        }}
                        className="text-slate-500 hover:text-[#1D4ED8] p-1.5"
                        aria-label="Edit cover"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (editingBannerId === b.id) resetBannerDraft();
                          deleteBanner(b.id);
                        }}
                        className="text-slate-400 hover:text-red-600 p-1.5"
                        aria-label="Delete slide"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* QUOTATIONS */}
        {tab === 'quotations' && (
          <div className="space-y-4">
            {state.quotations.map((q) => (
              <div key={q.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono font-bold text-[#0B1F3A]">{q.quoteNumber}</p>
                    <p className="text-[12px] text-slate-500">
                      {q.customerName} {q.businessName ? `· ${q.businessName}` : ''} · {q.phone} · Status: {q.status}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPricingQuoteId(q.id);
                      const initial: Record<string, number> = {};
                      q.items.forEach((i) => {
                        initial[i.productId] = i.quotedPrice ?? i.requestedPrice;
                      });
                      setQuotePrices(initial);
                      setQuoteAdminNote(q.adminNote || '');
                    }}
                    className="h-8 px-3 rounded-lg bg-[#0B1F3A] text-white text-[12px] font-semibold"
                  >
                    Prepare Quote
                  </button>
                </div>

                {pricingQuoteId === q.id ? (
                  <div className="bg-[#F4F6F9] border border-slate-200 rounded-lg p-4 space-y-3">
                    {q.items.map((item) => (
                      <div key={item.productId} className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                        <span className="font-medium text-[#0B1F3A]">
                          {item.name} (Qty: {item.quantity})
                        </span>
                        <input
                          type="number"
                          value={quotePrices[item.productId] ?? item.requestedPrice}
                          onChange={(e) =>
                            setQuotePrices({ ...quotePrices, [item.productId]: Number(e.target.value) })
                          }
                          className="w-36 h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono text-[13px]"
                        />
                      </div>
                    ))}
                    <input
                      type="text"
                      placeholder="Admin note (validity, delivery terms...)"
                      value={quoteAdminNote}
                      onChange={(e) => setQuoteAdminNote(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-[13px]"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const updatedItems = q.items.map((i) => ({
                            ...i,
                            quotedPrice: quotePrices[i.productId] ?? i.requestedPrice,
                          }));
                          adminUpdateQuotation(q.id, updatedItems, quoteAdminNote);
                          setPricingQuoteId(null);
                        }}
                        className="h-9 px-4 rounded-lg bg-[#2563EB] text-white text-[13px] font-semibold"
                      >
                        Send Quotation
                      </button>
                      <button
                        type="button"
                        onClick={() => setPricingQuoteId(null)}
                        className="h-9 px-4 rounded-lg border border-slate-300 bg-white text-[13px]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-[13px] text-slate-700 space-y-1">
                    {q.items.map((i) => (
                      <div key={i.productId} className="flex justify-between">
                        <span>{i.name} × {i.quantity}</span>
                        <span className="font-mono tabular-nums">
                          {i.quotedPrice ? formatPKR(i.quotedPrice) : 'Pending'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* WEBSITE SETTINGS & NEWS */}
        {tab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateSettings(settingsForm);
              }}
              className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <h2 className="font-display text-[17px] font-semibold text-[#0B1F3A]">Store &amp; Contact Settings</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-slate-700 mb-1">Phone Number</label>
                  <input
                    value={settingsForm.phone}
                    onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700 mb-1">WhatsApp Number (with country code)</label>
                  <input
                    placeholder="e.g. 923001234567"
                    value={settingsForm.whatsapp}
                    onChange={(e) => setSettingsForm({ ...settingsForm, whatsapp: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700 mb-1">Contact Email</label>
                  <input
                    value={settingsForm.email}
                    onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700 mb-1">Shop Address</label>
                  <input
                    value={settingsForm.address}
                    onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700 mb-1">Shipping Fee (PKR)</label>
                  <input
                    type="number"
                    value={settingsForm.shippingFee}
                    onChange={(e) => setSettingsForm({ ...settingsForm, shippingFee: Number(e.target.value) })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700 mb-1">Free Shipping Threshold (PKR)</label>
                  <input
                    type="number"
                    value={settingsForm.freeShippingThreshold}
                    onChange={(e) => setSettingsForm({ ...settingsForm, freeShippingThreshold: Number(e.target.value) })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700 mb-1">Default Seller Commission (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    step={0.5}
                    value={settingsForm.defaultCommissionRate ?? 5}
                    onChange={(e) => setSettingsForm({ ...settingsForm, defaultCommissionRate: Number(e.target.value) })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px] font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">Announcement Bar Text</label>
                <input
                  value={settingsForm.announcement}
                  onChange={(e) => setSettingsForm({ ...settingsForm, announcement: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">Hero Headline</label>
                <input
                  value={settingsForm.heroHeadline}
                  onChange={(e) => setSettingsForm({ ...settingsForm, heroHeadline: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">Hero Subtitle</label>
                <textarea
                  rows={2}
                  value={settingsForm.heroSubtitle}
                  onChange={(e) => setSettingsForm({ ...settingsForm, heroSubtitle: e.target.value })}
                  className="w-full p-3 rounded-lg border border-slate-300 text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">Bank Transfer Instructions</label>
                <textarea
                  rows={2}
                  value={settingsForm.bankDetails}
                  onChange={(e) => setSettingsForm({ ...settingsForm, bankDetails: e.target.value })}
                  className="w-full p-3 rounded-lg border border-slate-300 text-[13px]"
                />
              </div>
              <button
                type="submit"
                className="h-11 px-6 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[14px] font-semibold"
              >
                Save Website Settings
              </button>
            </form>

            {/* News & Reviews management */}
            <div className="lg:col-span-5 space-y-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newsDraft.title.trim()) return;
                  upsertNews({ ...newsDraft, id: newsDraft.id || `news-${Date.now()}` });
                  setNewsDraft({
                    id: '',
                    title: '',
                    date: new Date().toISOString().slice(0, 10),
                    category: 'New Arrivals',
                    excerpt: '',
                    body: '',
                    image: MEDIA.hero,
                  });
                }}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
              >
                <h2 className="font-display text-[16px] font-semibold text-[#0B1F3A]">Publish News Item</h2>
                <input
                  required
                  placeholder="Headline"
                  value={newsDraft.title}
                  onChange={(e) => setNewsDraft({ ...newsDraft, title: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-[13px]"
                />
                <input
                  placeholder="Category (e.g. Spare Parts)"
                  value={newsDraft.category}
                  onChange={(e) => setNewsDraft({ ...newsDraft, category: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-[13px]"
                />
                <input
                  placeholder="Short excerpt"
                  value={newsDraft.excerpt}
                  onChange={(e) => setNewsDraft({ ...newsDraft, excerpt: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-[13px]"
                />
                <textarea
                  rows={2}
                  placeholder="Full article body"
                  value={newsDraft.body}
                  onChange={(e) => setNewsDraft({ ...newsDraft, body: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-[13px]"
                />
                <button
                  type="submit"
                  className="w-full h-9 rounded-lg bg-[#0B1F3A] text-white text-[13px] font-semibold"
                >
                  Add News Announcement
                </button>
                <div className="divide-y divide-slate-100 pt-2">
                  {state.news.map((n) => (
                    <div key={n.id} className="py-2 flex items-center justify-between gap-2 text-[12px]">
                      <span className="truncate font-medium text-[#0B1F3A]">{n.title}</span>
                      <button
                        type="button"
                        onClick={() => deleteNews(n.id)}
                        className="text-slate-400 hover:text-red-600"
                        aria-label="Delete news"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </form>

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                <h2 className="font-display text-[16px] font-semibold text-[#0B1F3A]">Manage Reviews</h2>
                <div className="divide-y divide-slate-100">
                  {state.reviews.map((r) => (
                    <div key={r.id} className="py-2 flex items-start justify-between gap-2 text-[12px]">
                      <div>
                        <p className="font-medium text-[#0B1F3A]">{r.author}</p>
                        <p className="text-slate-500 line-clamp-1">{r.comment}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteReview(r.id)}
                        className="text-slate-400 hover:text-red-600 shrink-0"
                        aria-label="Delete review"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Product Editor Modal */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 bg-[#071528]/60 flex items-center justify-center p-4"
          onClick={() => setEditingProduct(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const cat = state.categories.find((c) => c.slug === editingProduct.category);
              upsertProduct({
                ...editingProduct,
                categoryLabel: cat?.name || editingProduct.categoryLabel,
                group: cat?.group || editingProduct.group,
              });
              setEditingProduct(null);
            }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display text-[18px] font-bold text-[#0B1F3A]">
                {isNewProduct ? 'Add New Product' : 'Edit Product'}
              </h3>
              <button type="button" onClick={() => setEditingProduct(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
              <input
                required
                placeholder="Product Name"
                value={editingProduct.name}
                onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                className="sm:col-span-2 h-10 px-3 rounded-lg border border-slate-300"
              />
              <input
                required
                placeholder="SKU"
                value={editingProduct.sku}
                onChange={(e) => setEditingProduct({ ...editingProduct, sku: e.target.value })}
                className="h-10 px-3 rounded-lg border border-slate-300 font-mono"
              />
              <input
                required
                placeholder="Brand"
                value={editingProduct.brand}
                onChange={(e) => setEditingProduct({ ...editingProduct, brand: e.target.value })}
                className="h-10 px-3 rounded-lg border border-slate-300"
              />
              <input
                required
                placeholder="Model"
                value={editingProduct.model}
                onChange={(e) => setEditingProduct({ ...editingProduct, model: e.target.value })}
                className="h-10 px-3 rounded-lg border border-slate-300"
              />
              <select
                value={editingProduct.category}
                onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value })}
                className="h-10 px-3 rounded-lg border border-slate-300 bg-white"
              >
                {state.categories.map((c) => (
                  <option key={c.id} value={c.slug}>{c.name}</option>
                ))}
              </select>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Retail Price (PKR)</label>
                <input
                  required
                  type="number"
                  value={editingProduct.retailPrice}
                  onChange={(e) => setEditingProduct({ ...editingProduct, retailPrice: Number(e.target.value) })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Dealer Price (PKR)</label>
                <input
                  required
                  type="number"
                  value={editingProduct.dealerPrice}
                  onChange={(e) => setEditingProduct({ ...editingProduct, dealerPrice: Number(e.target.value) })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Stock Quantity</label>
                <input
                  required
                  type="number"
                  value={editingProduct.stock}
                  onChange={(e) => setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Wholesale MOQ</label>
                <input
                  required
                  type="number"
                  min={1}
                  value={editingProduct.wholesaleMinQty}
                  onChange={(e) => setEditingProduct({ ...editingProduct, wholesaleMinQty: Number(e.target.value) })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-slate-500 mb-0.5">Image Preset or URL</label>
                <select
                  value={editingProduct.images[0] || MEDIA.phone}
                  onChange={(e) => setEditingProduct({ ...editingProduct, images: [e.target.value] })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white"
                >
                  {IMAGE_PRESETS.map((p) => (
                    <option key={p.url} value={p.url}>{p.label}</option>
                  ))}
                </select>
              </div>
              <textarea
                rows={3}
                placeholder="Product description"
                value={editingProduct.description}
                onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                className="sm:col-span-2 p-3 rounded-lg border border-slate-300"
              />
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(editingProduct.isFeatured)}
                  onChange={(e) => setEditingProduct({ ...editingProduct, isFeatured: e.target.checked })}
                  className="accent-[#2563EB]"
                />
                <span>Featured on Homepage</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(editingProduct.isNewArrival)}
                  onChange={(e) => setEditingProduct({ ...editingProduct, isNewArrival: e.target.checked })}
                  className="accent-[#2563EB]"
                />
                <span>Mark as New Arrival</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="h-10 px-4 rounded-lg border border-slate-300 text-[13px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-lg bg-[#2563EB] text-white text-[13px] font-semibold"
              >
                Save Product
              </button>
            </div>
          </form>
        </div>
      )}

      {invoiceOrder && (
        <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
      )}
    </div>
  );
}
