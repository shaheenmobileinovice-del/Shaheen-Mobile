import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Edit2,
  ExternalLink,
  LogOut,
  Plus,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { IMAGE_PRESETS, MEDIA, PAKISTAN_CITIES } from '../data/seed';
import { useStore } from '../context/StoreContext';
import { formatPKR, formatShortDate } from '../lib/format';
import { ProfileAvatar } from './Media';
import type { OrderStatus, Product } from '../types';

type SellerTab = 'products' | 'orders' | 'payouts' | 'profile';

const SELLER_STATUSES: OrderStatus[] = [
  'Confirmed',
  'Processing',
  'Dispatched',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export function SellerView() {
  const {
    state,
    currentUser,
    isApprovedSeller,
    isAdmin,
    login,
    signInWithGoogle,
    applySeller,
    logout,
    upsertProduct,
    deleteProduct,
    updateOrderStatus,
    requestWithdrawal,
    updateProfile,
    navigate,
  } = useStore();

  const [authMode, setAuthMode] = useState<'login' | 'register'>('register');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authMsg, setAuthMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  const [regForm, setRegForm] = useState({
    shopName: '',
    ownerName: '',
    phone: '',
    whatsapp: '',
    city: 'Lahore',
    address: '',
    cnicOrTaxId: '',
    payoutNote: '',
    email: '',
    password: '',
  });

  const [tab, setTab] = useState<SellerTab>('products');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [variationsDraft, setVariationsDraft] = useState('');
  const [isNewProduct, setIsNewProduct] = useState(false);

  // Withdrawal form
  const [wdAmount, setWdAmount] = useState<number>(1000);
  const [wdMethod, setWdMethod] = useState<'Bank Transfer' | 'JazzCash' | 'Easypaisa'>('Bank Transfer');
  const [wdAccount, setWdAccount] = useState('');
  const [wdMsg, setWdMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [shopForm, setShopForm] = useState({
    shopName: currentUser?.shopName || currentUser?.businessName || '',
    name: currentUser?.name || '',
    phone: currentUser?.phone || '',
    whatsapp: currentUser?.whatsapp || '',
    city: currentUser?.city || 'Lahore',
    address: currentUser?.address || '',
    payoutNote: currentUser?.payoutNote || '',
  });

  React.useEffect(() => {
    if (currentUser) {
      setShopForm({
        shopName: currentUser.shopName || currentUser.businessName || '',
        name: currentUser.name,
        phone: currentUser.phone,
        whatsapp: currentUser.whatsapp || '',
        city: currentUser.city || 'Lahore',
        address: currentUser.address || '',
        payoutNote: currentUser.payoutNote || '',
      });
    }
  }, [currentUser]);

  const myProducts = useMemo(() => {
    if (!currentUser) return [];
    if (isAdmin) return state.products;
    return state.products.filter((p) => p.sellerId === currentUser.id);
  }, [state.products, currentUser, isAdmin]);

  const myProductIds = useMemo(() => new Set(myProducts.map((p) => p.id)), [myProducts]);

  const myOrders = useMemo(() => {
    return state.orders
      .map((o) => {
        const matchedItems = o.items.filter((i) => myProductIds.has(i.productId));
        if (matchedItems.length === 0) return null;
        const sellerSubtotal = matchedItems.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
        return { ...o, matchedItems, sellerSubtotal };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [state.orders, myProductIds]);

  const myWithdrawals = useMemo(() => {
    if (!currentUser) return [];
    if (isAdmin) return state.withdrawals;
    return state.withdrawals.filter((w) => w.sellerId === currentUser.id);
  }, [state.withdrawals, currentUser, isAdmin]);

  const commissionRate = currentUser?.commissionRate ?? state.settings.defaultCommissionRate ?? 5;
  const totalSales = myOrders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.sellerSubtotal, 0);
  const commissionAmount = Math.round((totalSales * commissionRate) / 100);
  const netEarnings = totalSales - commissionAmount;
  const totalWithdrawnOrPending = myWithdrawals
    .filter((w) => w.status !== 'Rejected')
    .reduce((sum, w) => sum + w.amount, 0);
  const availableBalance = Math.max(0, netEarnings - totalWithdrawnOrPending);

  // Seller Login / Registration Portal
  if (!currentUser || (currentUser.role !== 'seller' && currentUser.role !== 'admin')) {
    return (
      <div className="bg-[#F4F6F9] py-12 px-4 min-h-[75vh]">
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            <ProfileAvatar size="lg" alt="Shaheen Mobile Center profile" />
            <h1 className="font-display text-[30px] font-bold text-[#0B1F3A] leading-tight">
              Sell on Shaheen Mobile Center
            </h1>
            <p className="text-[14px] text-slate-600 leading-relaxed">
              Open your partner storefront to list smartphones, mobile accessories, smart watches, or spare parts, manage orders, track commissions, and request payouts.
            </p>
            <button
              type="button"
              disabled={googleLoading}
              onClick={async () => {
                setAuthMsg(null);
                setGoogleLoading(true);
                const res = await signInWithGoogle();
                setGoogleLoading(false);
                if (!res.ok) setAuthMsg({ type: 'error', text: res.error || 'Google Sign-In failed.' });
              }}
              className="w-full max-w-xs h-11 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#0B1F3A] text-[13px] font-semibold inline-flex items-center justify-center gap-2.5 disabled:opacity-60 transition-colors"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
              </svg>
              <span>{googleLoading ? 'Connecting...' : 'Sign in with Google'}</span>
            </button>
            <div className="bg-white border border-slate-200 rounded-xl p-4 text-[12px] text-slate-600 space-y-1">
              <p className="font-semibold text-[#0B1F3A]">Local Demo Seller Account</p>
              <p>Email: <span className="font-mono">seller@shaheenmobile.demo</span></p>
              <p>Password: <span className="font-mono">seller</span></p>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
            <div className="grid grid-cols-2 p-1 bg-[#EAEFF5] border-b border-slate-200 gap-1">
              <button
                type="button"
                onClick={() => { setAuthMode('register'); setAuthMsg(null); }}
                className={`h-10 rounded-lg text-[13px] font-semibold ${authMode === 'register' ? 'bg-white text-[#0B1F3A] shadow-sm' : 'text-slate-600'}`}
              >
                Register Seller Account
              </button>
              <button
                type="button"
                onClick={() => { setAuthMode('login'); setAuthMsg(null); }}
                className={`h-10 rounded-lg text-[13px] font-semibold ${authMode === 'login' ? 'bg-white text-[#0B1F3A] shadow-sm' : 'text-slate-600'}`}
              >
                Seller Sign In
              </button>
            </div>

            {authMode === 'register' ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const res = applySeller(regForm);
                  if (!res.ok) setAuthMsg({ type: 'error', text: res.error || 'Could not register seller account.' });
                  else setAuthMsg({ type: 'success', text: 'Seller application submitted. Pending admin approval.' });
                }}
                className="p-6 space-y-3.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <input required placeholder="Shop / Store Name *" value={regForm.shopName} onChange={(e) => setRegForm({ ...regForm, shopName: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300 text-[13px]" />
                  <input required placeholder="Owner Full Name *" value={regForm.ownerName} onChange={(e) => setRegForm({ ...regForm, ownerName: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300 text-[13px]" />
                  <input required type="tel" placeholder="Mobile Number *" value={regForm.phone} onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300 text-[13px]" />
                  <input type="tel" placeholder="WhatsApp Number" value={regForm.whatsapp} onChange={(e) => setRegForm({ ...regForm, whatsapp: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300 text-[13px]" />
                  <select value={regForm.city} onChange={(e) => setRegForm({ ...regForm, city: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-[13px]">
                    {PAKISTAN_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <input placeholder="CNIC / NTN (Optional)" value={regForm.cnicOrTaxId} onChange={(e) => setRegForm({ ...regForm, cnicOrTaxId: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300 text-[13px]" />
                </div>
                <input required placeholder="Complete Shop Address *" value={regForm.address} onChange={(e) => setRegForm({ ...regForm, address: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <input required type="email" placeholder="Email Address *" value={regForm.email} onChange={(e) => setRegForm({ ...regForm, email: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300 text-[13px]" />
                  <input required type="password" minLength={4} placeholder="Password *" value={regForm.password} onChange={(e) => setRegForm({ ...regForm, password: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300 text-[13px]" />
                </div>
                {authMsg && (
                  <p className={`text-[12px] p-3 rounded-lg border ${authMsg.type === 'error' ? 'bg-red-50 border-red-200 text-red-700' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
                    {authMsg.text}
                  </p>
                )}
                <button type="submit" className="w-full h-11 rounded-lg bg-[#1D4ED8] hover:bg-[#0EA5E9] text-white text-[14px] font-semibold">
                  Apply for Seller Account
                </button>
              </form>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const res = login(loginEmail, loginPassword);
                  if (!res.ok) setAuthMsg({ type: 'error', text: res.error || 'Sign in failed.' });
                }}
                className="p-6 space-y-4"
              >
                <input required type="email" placeholder="Seller Email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]" />
                <input required type="password" placeholder="Password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]" />
                {authMsg && <p className="text-[12px] text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{authMsg.text}</p>}
                <button type="submit" className="w-full h-11 rounded-lg bg-[#050811] text-white text-[14px] font-semibold">
                  Sign In to Seller Dashboard
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (currentUser.role === 'seller' && !isApprovedSeller) {
    return (
      <div className="bg-[#F4F6F9] py-16 px-4 min-h-[70vh]">
        <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <Clock className="w-10 h-10 text-amber-600 mx-auto" />
          <h1 className="font-display text-[22px] font-bold text-[#0B1F3A]">
            Seller Account {currentUser.sellerStatus === 'suspended' ? 'Suspended' : 'Pending Approval'}
          </h1>
          <p className="text-[14px] text-slate-600">
            Admin approval is required before <strong>{currentUser.shopName || currentUser.name}</strong> can publish products.
          </p>
          <button type="button" onClick={logout} className="h-10 px-5 rounded-lg border border-slate-300 text-[13px] font-medium">
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  const openNewListing = () => {
    setIsNewProduct(true);
    setVariationsDraft('');
    setEditingProduct({
      id: `p-s-${Date.now()}`,
      sku: `SL-${Math.floor(1000 + Math.random() * 9000)}`,
      name: '',
      brand: 'Samsung',
      category: 'smartphones',
      categoryLabel: 'Android Mobiles',
      group: 'phones',
      model: '',
      compatibleModels: [],
      retailPrice: 0,
      previousPrice: undefined,
      dealerPrice: 0,
      wholesaleMinQty: 3,
      stock: 5,
      isFeatured: false,
      isNewArrival: true,
      popularity: 50,
      rating: 4.5,
      images: [MEDIA.phone],
      description: '',
      specs: [{ label: 'Warranty', value: 'Specify terms' }],
      variations: [],
      sellerId: currentUser.id,
      sellerName: currentUser.shopName || currentUser.businessName || currentUser.name,
      createdAt: new Date().toISOString().slice(0, 10),
    });
  };

  return (
    <div className="bg-[#F4F6F9] py-8 min-h-[75vh]">
      <div className="max-w-7xl mx-auto px-4 lg:px-6 space-y-6">
        {/* Banner */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-[24px] font-bold text-[#0B1F3A]">
                {currentUser.shopName || currentUser.businessName || 'Seller Dashboard'}
              </h1>
              <p className="text-[13px] text-slate-600 flex items-center gap-1.5 mt-0.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Approved Seller · Platform Commission: {commissionRate}%</span>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate({ path: '/store', sellerId: currentUser.id })}
              className="h-10 px-3.5 rounded-lg border border-slate-300 text-[#0B1F3A] text-[13px] font-medium inline-flex items-center gap-1.5 hover:border-[#1D4ED8]"
            >
              <ExternalLink className="w-4 h-4" />
              <span>View Store Page</span>
            </button>
            <button
              type="button"
              onClick={openNewListing}
              className="h-10 px-4 rounded-lg bg-[#1D4ED8] hover:bg-[#0EA5E9] text-white text-[13px] font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </button>
            <button
              type="button"
              onClick={logout}
              className="h-10 px-3.5 rounded-lg border border-slate-300 text-slate-700 text-[13px] font-medium inline-flex items-center gap-1.5"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Earnings & Sales KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            { label: 'Total Sales', value: formatPKR(totalSales) },
            { label: `Commission (${commissionRate}%)`, value: formatPKR(commissionAmount) },
            { label: 'Net Earnings', value: formatPKR(netEarnings) },
            { label: 'Available Balance', value: formatPKR(availableBalance) },
            { label: 'Active Listings', value: `${myProducts.length} SKUs` },
          ].map((k) => (
            <div key={k.label} className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-[11px] font-medium text-slate-500">{k.label}</p>
              <p className="font-mono text-[19px] font-bold text-[#0B1F3A] mt-1 tabular-nums truncate">{k.value}</p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3">
          {(
            [
              ['products', `My Products (${myProducts.length})`],
              ['orders', `Orders (${myOrders.length})`],
              ['payouts', `Earnings & Withdrawals (${myWithdrawals.length})`],
              ['profile', 'Shop Profile'],
            ] as [SellerTab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-4 py-2 rounded-lg text-[13px] font-medium ${tab === key ? 'bg-[#050811] text-white' : 'bg-white border border-slate-200 text-slate-700 hover:border-[#0B1F3A]'}`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Products Tab */}
        {tab === 'products' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {myProducts.length === 0 ? (
              <div className="p-10 text-center text-[14px] text-slate-600">No listings yet. Click Add Product to publish your first item.</div>
            ) : (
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
                    {myProducts.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 px-4 font-medium text-[#0B1F3A] max-w-xs truncate">{p.name}</td>
                        <td className="py-3 px-3 font-mono text-[12px] text-slate-500">{p.sku}</td>
                        <td className="py-3 px-3 text-end font-mono tabular-nums">{formatPKR(p.retailPrice)}</td>
                        <td className="py-3 px-3 text-end font-mono tabular-nums text-[#1D4ED8]">{formatPKR(p.dealerPrice)}</td>
                        <td className="py-3 px-3 text-end font-mono tabular-nums">{p.stock}</td>
                        <td className="py-3 px-4 text-end whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setIsNewProduct(false);
                              setEditingProduct(p);
                              setVariationsDraft((p.variations || []).join(', '));
                            }}
                            className="p-1.5 text-slate-600 hover:text-[#1D4ED8]"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button type="button" onClick={() => deleteProduct(p.id)} className="p-1.5 text-slate-400 hover:text-red-600">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Orders Tab (Accept / Reject / Update Status) */}
        {tab === 'orders' && (
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            {myOrders.length === 0 ? (
              <div className="p-10 text-center text-[14px] text-slate-600">No orders for your products yet.</div>
            ) : (
              myOrders.map((o) => (
                <div key={o.id} className="p-5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-mono font-bold text-[#0B1F3A]">{o.orderNumber}</p>
                      <p className="text-[12px] text-slate-500">
                        {o.customerName} · {o.city} · {formatShortDate(o.createdAt)} · Payment: {o.paymentStatus || 'Pending'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {o.status === 'Pending' && (
                        <>
                          <button type="button" onClick={() => updateOrderStatus(o.id, 'Confirmed')} className="h-8 px-3 rounded-lg bg-emerald-600 text-white text-[12px] font-semibold">
                            Accept
                          </button>
                          <button type="button" onClick={() => updateOrderStatus(o.id, 'Cancelled')} className="h-8 px-3 rounded-lg border border-red-300 text-red-600 text-[12px] font-semibold">
                            Reject
                          </button>
                        </>
                      )}
                      <select
                        value={o.status}
                        onChange={(e) => updateOrderStatus(o.id, e.target.value as OrderStatus)}
                        className="h-8 px-2.5 rounded-lg border border-slate-300 bg-white text-[12px] font-medium"
                      >
                        <option value="Pending">Pending</option>
                        {SELLER_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="text-[13px] text-slate-700 flex flex-wrap justify-between gap-2">
                    <span>{o.matchedItems.map((i) => `${i.name} ×${i.quantity}`).join(', ')}</span>
                    <span className="font-mono font-semibold text-[#0B1F3A] tabular-nums">{formatPKR(o.sellerSubtotal)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Withdrawals & Payment History Tab */}
        {tab === 'payouts' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const res = requestWithdrawal({ amount: wdAmount, method: wdMethod, accountDetails: wdAccount });
                if (!res.ok) setWdMsg({ ok: false, text: res.error || 'Request failed.' });
                else {
                  setWdMsg({ ok: true, text: 'Withdrawal request sent to Admin for payout processing.' });
                  setWdAccount('');
                }
              }}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <h2 className="font-display text-[17px] font-semibold text-[#0B1F3A]">Request Withdrawal</h2>
              <p className="text-[12px] text-slate-600">
                Available Balance: <strong className="font-mono text-[#0B1F3A]">{formatPKR(availableBalance)}</strong>
              </p>
              <input
                type="number"
                min={100}
                required
                value={wdAmount}
                onChange={(e) => setWdAmount(Number(e.target.value))}
                placeholder="Amount in PKR"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono text-[13px]"
              />
              <select
                value={wdMethod}
                onChange={(e) => setWdMethod(e.target.value as 'Bank Transfer' | 'JazzCash' | 'Easypaisa')}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-[13px]"
              >
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="JazzCash">JazzCash</option>
                <option value="Easypaisa">Easypaisa</option>
              </select>
              <input
                required
                placeholder="Account title & IBAN / Mobile wallet number"
                value={wdAccount}
                onChange={(e) => setWdAccount(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
              />
              {wdMsg && (
                <p className={`text-[12px] p-2.5 rounded-lg border ${wdMsg.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-700'}`}>
                  {wdMsg.text}
                </p>
              )}
              <button type="submit" className="w-full h-10 rounded-lg bg-[#1D4ED8] hover:bg-[#0EA5E9] text-white text-[13px] font-semibold">
                Submit Withdrawal Request
              </button>
            </form>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
              <div className="p-4 border-b border-slate-200 font-display font-semibold text-[#0B1F3A]">
                Payment &amp; Withdrawal History
              </div>
              {myWithdrawals.length === 0 ? (
                <div className="p-8 text-center text-[13px] text-slate-500">No withdrawal requests yet.</div>
              ) : (
                myWithdrawals.map((w) => (
                  <div key={w.id} className="p-4 flex flex-wrap items-center justify-between gap-2 text-[13px]">
                    <div>
                      <p className="font-mono font-bold text-[#0B1F3A] tabular-nums">{formatPKR(w.amount)}</p>
                      <p className="text-[12px] text-slate-500">
                        {w.method} · {w.accountDetails} · {formatShortDate(w.createdAt)}
                      </p>
                    </div>
                    <span className={`text-[12px] font-semibold ${w.status === 'Paid' ? 'text-emerald-700' : w.status === 'Rejected' ? 'text-red-600' : 'text-amber-700'}`}>
                      {w.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Shop Profile Tab */}
        {tab === 'profile' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateProfile(shopForm);
            }}
            className="bg-white border border-slate-200 rounded-xl p-6 max-w-2xl space-y-4"
          >
            <h2 className="font-display text-[17px] font-semibold text-[#0B1F3A]">Shop Profile Settings</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-[13px]">
              <input required placeholder="Shop Name" value={shopForm.shopName} onChange={(e) => setShopForm({ ...shopForm, shopName: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300" />
              <input required placeholder="Owner Name" value={shopForm.name} onChange={(e) => setShopForm({ ...shopForm, name: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300" />
              <input placeholder="Mobile" value={shopForm.phone} onChange={(e) => setShopForm({ ...shopForm, phone: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300" />
              <input placeholder="WhatsApp" value={shopForm.whatsapp} onChange={(e) => setShopForm({ ...shopForm, whatsapp: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300" />
              <select value={shopForm.city} onChange={(e) => setShopForm({ ...shopForm, city: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300 bg-white">
                {PAKISTAN_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input placeholder="Shop Address" value={shopForm.address} onChange={(e) => setShopForm({ ...shopForm, address: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300" />
            </div>
            <textarea rows={2} placeholder="Payout notes / Bank / Wallet details" value={shopForm.payoutNote} onChange={(e) => setShopForm({ ...shopForm, payoutNote: e.target.value })} className="w-full p-3 rounded-lg border border-slate-300 text-[13px]" />
            <button type="submit" className="h-10 px-6 rounded-lg bg-[#1D4ED8] text-white text-[13px] font-semibold">
              Save Shop Profile
            </button>
          </form>
        )}
      </div>

      {/* Product Listing Editor Modal with Variations & Discount Price */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-[#050811]/65 flex items-center justify-center p-4" onClick={() => setEditingProduct(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const cat = state.categories.find((c) => c.slug === editingProduct.category);
              const parsedVars = variationsDraft
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean);
              upsertProduct({
                ...editingProduct,
                categoryLabel: cat?.name || editingProduct.categoryLabel,
                group: cat?.group || editingProduct.group,
                variations: parsedVars,
                sellerId: editingProduct.sellerId || currentUser.id,
                sellerName: editingProduct.sellerName || currentUser.shopName || currentUser.name,
              });
              setEditingProduct(null);
            }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display text-[18px] font-bold text-[#0B1F3A]">
                {isNewProduct ? 'Add Seller Listing' : 'Edit Listing'}
              </h3>
              <button type="button" onClick={() => setEditingProduct(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
              <input required placeholder="Product Name" value={editingProduct.name} onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })} className="sm:col-span-2 h-10 px-3 rounded-lg border border-slate-300" />
              <input required placeholder="SKU" value={editingProduct.sku} onChange={(e) => setEditingProduct({ ...editingProduct, sku: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300 font-mono" />
              <input required placeholder="Brand" value={editingProduct.brand} onChange={(e) => setEditingProduct({ ...editingProduct, brand: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300" />
              <input required placeholder="Model" value={editingProduct.model} onChange={(e) => setEditingProduct({ ...editingProduct, model: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300" />
              <select value={editingProduct.category} onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300 bg-white">
                {state.categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
              </select>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Retail Price (PKR)</label>
                <input required type="number" value={editingProduct.retailPrice} onChange={(e) => setEditingProduct({ ...editingProduct, retailPrice: Number(e.target.value) })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono" />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Original / Previous Price (optional)</label>
                <input type="number" value={editingProduct.previousPrice ?? ''} onChange={(e) => setEditingProduct({ ...editingProduct, previousPrice: e.target.value ? Number(e.target.value) : undefined })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono" />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Wholesale Dealer Price (PKR)</label>
                <input required type="number" value={editingProduct.dealerPrice} onChange={(e) => setEditingProduct({ ...editingProduct, dealerPrice: Number(e.target.value) })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono" />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Stock Quantity</label>
                <input required type="number" value={editingProduct.stock} onChange={(e) => setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })} className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-slate-500 mb-0.5">Variations (comma-separated, e.g. Black, Blue, 256GB)</label>
                <input placeholder="e.g. Black, Silver, 256GB" value={variationsDraft} onChange={(e) => setVariationsDraft(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-slate-500 mb-0.5">Image Preset</label>
                <select value={editingProduct.images[0] || MEDIA.phone} onChange={(e) => setEditingProduct({ ...editingProduct, images: [e.target.value] })} className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white">
                  {IMAGE_PRESETS.map((p) => <option key={p.url} value={p.url}>{p.label}</option>)}
                </select>
              </div>
              <textarea rows={3} placeholder="Description" value={editingProduct.description} onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })} className="sm:col-span-2 p-3 rounded-lg border border-slate-300" />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button type="button" onClick={() => setEditingProduct(null)} className="h-10 px-4 rounded-lg border border-slate-300 text-[13px]">Cancel</button>
              <button type="submit" className="h-10 px-5 rounded-lg bg-[#1D4ED8] text-white text-[13px] font-semibold">Save Listing</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
