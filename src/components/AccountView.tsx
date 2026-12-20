import React, { useState } from 'react';
import { LogOut, Plus, Trash2 } from 'lucide-react';
import { PAKISTAN_CITIES } from '../data/seed';
import { useStore } from '../context/StoreContext';
import { formatPKR, formatShortDate } from '../lib/format';
import { ProfileAvatar } from './Media';

export function AccountView() {
  const {
    state,
    route,
    currentUser,
    isApprovedDealer,
    firebaseUser,
    navigate,
    login,
    signInWithGoogle,
    registerCustomer,
    logout,
    updateProfile,
    addSavedAddress,
    removeSavedAddress,
  } = useStore();

  const [authTab, setAuthTab] = useState<'login' | 'register' | 'forgot'>(
    route.tab === 'register' ? 'register' : 'login'
  );
  const [googleLoading, setGoogleLoading] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regForm, setRegForm] = useState({ name: '', email: '', phone: '', city: 'Lahore', password: '' });
  const [forgotEmail, setForgotEmail] = useState('');
  const [authMsg, setAuthMsg] = useState<{ type: 'error' | 'info' | 'success'; text: string } | null>(null);

  // Profile editor
  const [profileForm, setProfileForm] = useState({
    name: currentUser?.name || '',
    phone: currentUser?.phone || '',
    whatsapp: currentUser?.whatsapp || '',
    city: currentUser?.city || 'Lahore',
    address: currentUser?.address || '',
  });
  const [addrForm, setAddrForm] = useState({ label: 'Home', fullName: '', phone: '', city: 'Lahore', address: '' });

  React.useEffect(() => {
    if (currentUser) {
      setProfileForm({
        name: currentUser.name,
        phone: currentUser.phone,
        whatsapp: currentUser.whatsapp || '',
        city: currentUser.city || 'Lahore',
        address: currentUser.address || '',
      });
    }
  }, [currentUser]);

  if (!currentUser) {
    return (
      <div className="bg-[#F4F6F9] py-12 px-4 min-h-[70vh]">
        <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <div className="grid grid-cols-2 border-b border-slate-200 bg-[#F4F6F9] p-1 gap-1">
            <button
              type="button"
              onClick={() => {
                setAuthTab('login');
                setAuthMsg(null);
              }}
              className={`h-10 rounded-lg text-[13px] font-semibold transition-colors ${
                authTab === 'login' ? 'bg-white text-[#0B1F3A] shadow-sm' : 'text-slate-600'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('register');
                setAuthMsg(null);
              }}
              className={`h-10 rounded-lg text-[13px] font-semibold transition-colors ${
                authTab === 'register' ? 'bg-white text-[#0B1F3A] shadow-sm' : 'text-slate-600'
              }`}
            >
              Register
            </button>
          </div>

          <div className="p-6 space-y-4">
            {authTab === 'login' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const res = login(loginEmail, loginPassword);
                  if (!res.ok) setAuthMsg({ type: 'error', text: res.error || 'Sign in failed.' });
                }}
                className="space-y-4"
              >
                <div className="flex items-center gap-3">
                  <ProfileAvatar size="sm" />
                  <div>
                    <h1 className="font-display text-[20px] font-bold text-[#0B1F3A]">Sign In</h1>
                    <p className="text-[12px] text-slate-500 mt-0.5">
                      Access your orders, wishlist, saved addresses, and dealer tier pricing.
                    </p>
                  </div>
                </div>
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
                  className="w-full h-11 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#0B1F3A] text-[13px] font-semibold inline-flex items-center justify-center gap-2.5 disabled:opacity-60 transition-colors"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                  </svg>
                  <span>{googleLoading ? 'Connecting to Google...' : 'Continue with Google'}</span>
                </button>
                <div className="relative flex items-center py-0.5">
                  <div className="flex-grow border-t border-slate-200" />
                  <span className="px-2.5 text-[11px] text-slate-400">or local preview login</span>
                  <div className="flex-grow border-t border-slate-200" />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700 mb-1">Email</label>
                  <input
                    required
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-700 mb-1">Password</label>
                  <input
                    required
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                  />
                </div>

                {authMsg && (
                  <p className="text-[12px] text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                    {authMsg.text}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full h-11 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[14px] font-semibold"
                >
                  Sign In
                </button>

                <div className="flex items-center justify-between text-[12px]">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('forgot');
                      setAuthMsg(null);
                    }}
                    className="text-slate-600 hover:text-[#2563EB]"
                  >
                    Forgot password?
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigate({ path: '/' });
                      window.setTimeout(() => {
                        document.getElementById('dealer-registration')?.scrollIntoView({ behavior: 'smooth' });
                      }, 80);
                    }}
                    className="text-[#2563EB] font-medium hover:underline"
                  >
                    Apply as Dealer
                  </button>
                </div>

                <div className="pt-4 border-t border-slate-100 text-[12px] text-slate-500 space-y-1">
                  <p className="font-semibold text-slate-700">Local Demo Accounts:</p>
                  <p>Admin: <span className="font-mono">admin@shaheenmobile.demo</span> / <span className="font-mono">admin</span></p>
                  <p>Dealer: <span className="font-mono">dealer@shaheenmobile.demo</span> / <span className="font-mono">demo</span></p>
                  <p>Seller: <span className="font-mono">seller@shaheenmobile.demo</span> / <span className="font-mono">seller</span></p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate({ path: '/seller' })}
                  className="w-full h-9 rounded-lg border border-slate-300 hover:border-[#2563EB] text-[#0B1F3A] hover:text-[#2563EB] text-[12px] font-semibold transition-colors"
                >
                  Open Seller Center / Become a Seller
                </button>
              </form>
            )}

            {authTab === 'register' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const res = registerCustomer(regForm);
                  if (!res.ok) setAuthMsg({ type: 'error', text: res.error || 'Registration failed.' });
                }}
                className="space-y-3.5"
              >
                <div className="flex items-center gap-3">
                  <ProfileAvatar size="sm" />
                  <h1 className="font-display text-[20px] font-bold text-[#0B1F3A]">Create Account</h1>
                </div>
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
                  className="w-full h-11 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#0B1F3A] text-[13px] font-semibold inline-flex items-center justify-center gap-2.5 disabled:opacity-60 transition-colors"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                  </svg>
                  <span>{googleLoading ? 'Connecting to Google...' : 'Sign up with Google'}</span>
                </button>
                <input
                  required
                  type="text"
                  placeholder="Full Name"
                  value={regForm.name}
                  onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                />
                <input
                  required
                  type="email"
                  placeholder="Email Address"
                  value={regForm.email}
                  onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                />
                <input
                  required
                  type="tel"
                  placeholder="Phone Number"
                  value={regForm.phone}
                  onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                />
                <select
                  value={regForm.city}
                  onChange={(e) => setRegForm({ ...regForm, city: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-[13px]"
                >
                  {PAKISTAN_CITIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <input
                  required
                  type="password"
                  minLength={4}
                  placeholder="Password (min 4 characters)"
                  value={regForm.password}
                  onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                />
                {authMsg && (
                  <p className="text-[12px] text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                    {authMsg.text}
                  </p>
                )}
                <button
                  type="submit"
                  className="w-full h-11 rounded-lg bg-[#0B1F3A] hover:bg-[#112B50] text-white text-[14px] font-semibold"
                >
                  Register Account
                </button>
              </form>
            )}

            {authTab === 'forgot' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setAuthMsg({
                    type: 'info',
                    text: 'Please use Continue with Google on the Sign In tab for cloud-backed accounts. Local preview password resets are managed by the store administrator.',
                  });
                }}
                className="space-y-4"
              >
                <div className="flex items-center gap-3">
                  <ProfileAvatar size="sm" />
                  <h1 className="font-display text-[20px] font-bold text-[#0B1F3A]">Reset Password</h1>
                </div>
                <input
                  required
                  type="email"
                  placeholder="Account email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                />
                {authMsg && (
                  <p className="text-[12px] text-slate-700 bg-[#F4F6F9] border border-slate-200 rounded-lg p-3">
                    {authMsg.text}
                  </p>
                )}
                <button
                  type="submit"
                  className="w-full h-10 rounded-lg bg-[#0B1F3A] text-white text-[13px] font-semibold"
                >
                  Send Reset Request
                </button>
                <button
                  type="button"
                  onClick={() => setAuthTab('login')}
                  className="w-full text-[12px] text-[#2563EB] hover:underline"
                >
                  ← Back to Sign In
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  const userOrders = state.orders.filter(
    (o) => o.userId === currentUser.id || o.email.toLowerCase() === currentUser.email.toLowerCase()
  );

  return (
    <div className="bg-[#F4F6F9] py-8 min-h-[70vh]">
      <div className="max-w-7xl mx-auto px-4 lg:px-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-4">
            <ProfileAvatar size="lg" alt={`${currentUser.name} profile`} />
            <div>
              <h1 className="font-display text-[24px] font-bold text-[#0B1F3A]">{currentUser.name}</h1>
            <p className="text-[13px] text-slate-600">
              {currentUser.email} · Role: <span className="capitalize font-medium">{currentUser.role}</span>
              {currentUser.businessName ? ` · ${currentUser.businessName}` : ''}
            </p>
            {firebaseUser && (
              <p className="text-[11px] font-semibold text-emerald-700 mt-1">
                Synced with Firebase ({firebaseUser.email})
              </p>
            )}
            {currentUser.role === 'dealer' && (
              <p
                className={`text-[12px] font-semibold mt-1.5 ${
                  currentUser.dealerStatus === 'approved'
                    ? 'text-emerald-700'
                    : currentUser.dealerStatus === 'pending'
                    ? 'text-amber-700'
                    : 'text-red-600'
                }`}
              >
                Dealer Status: {currentUser.dealerStatus.toUpperCase()}
                {isApprovedDealer ? ' — Wholesale pricing is unlocked across the storefront.' : ' — Waiting for admin approval.'}
              </p>
            )}
            {currentUser.role === 'seller' && (
              <p
                className={`text-[12px] font-semibold mt-1.5 ${
                  currentUser.sellerStatus === 'approved'
                    ? 'text-emerald-700'
                    : currentUser.sellerStatus === 'pending'
                    ? 'text-amber-700'
                    : 'text-red-600'
                }`}
              >
                Seller Status: {(currentUser.sellerStatus || 'pending').toUpperCase()}
                {currentUser.shopName ? ` · Shop: ${currentUser.shopName}` : ''}
              </p>
            )}
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            {(currentUser.role === 'seller' || currentUser.role === 'admin') && (
              <button
                type="button"
                onClick={() => navigate({ path: '/seller' })}
                className="h-10 px-4 rounded-lg bg-[#0B1F3A] text-white text-[13px] font-semibold"
              >
                Seller Dashboard
              </button>
            )}
            {currentUser.role === 'admin' && (
              <button
                type="button"
                onClick={() => navigate({ path: '/admin' })}
                className="h-10 px-4 rounded-lg bg-[#2563EB] text-white text-[13px] font-semibold"
              >
                Admin Dashboard
              </button>
            )}
            <button
              type="button"
              onClick={logout}
              className="h-10 px-4 rounded-lg border border-slate-300 text-[#0B1F3A] text-[13px] font-medium inline-flex items-center gap-1.5"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Profile Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateProfile(profileForm);
            }}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
            <h2 className="font-display text-[17px] font-semibold text-[#0B1F3A]">My Profile</h2>
            <input
              type="text"
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              placeholder="Full Name"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
            />
            <input
              type="tel"
              value={profileForm.phone}
              onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
              placeholder="Phone"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
            />
            <input
              type="tel"
              value={profileForm.whatsapp}
              onChange={(e) => setProfileForm({ ...profileForm, whatsapp: e.target.value })}
              placeholder="WhatsApp"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
            />
            <select
              value={profileForm.city}
              onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-[13px]"
            >
              {PAKISTAN_CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <input
              type="text"
              value={profileForm.address}
              onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
              placeholder="Default address"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
            />
            <button
              type="submit"
              className="w-full h-10 rounded-lg bg-[#0B1F3A] hover:bg-[#112B50] text-white text-[13px] font-semibold"
            >
              Save Profile
            </button>
          </form>

          {/* Orders & Addresses */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-[17px] font-semibold text-[#0B1F3A]">
                  My Orders ({userOrders.length})
                </h2>
                <button
                  type="button"
                  onClick={() => navigate({ path: '/orders' })}
                  className="text-[12px] font-semibold text-[#2563EB] hover:underline"
                >
                  Track All Orders →
                </button>
              </div>
              {userOrders.length === 0 ? (
                <p className="text-[13px] text-slate-500">You have not placed any orders yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {userOrders.map((o) => (
                    <div key={o.id} className="py-3 flex items-center justify-between gap-3 text-[13px]">
                      <div>
                        <p className="font-mono font-semibold text-[#0B1F3A]">{o.orderNumber}</p>
                        <p className="text-[12px] text-slate-500">
                          {formatShortDate(o.createdAt)} · {o.items.length} items
                        </p>
                      </div>
                      <div className="text-end">
                        <p className="font-mono font-semibold text-[#0B1F3A] tabular-nums">{formatPKR(o.total)}</p>
                        <p className="text-[12px] text-[#2563EB] font-medium">{o.status}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-[17px] font-semibold text-[#0B1F3A]">Saved Addresses</h2>
              {currentUser.addresses.length > 0 && (
                <div className="space-y-2">
                  {currentUser.addresses.map((a) => (
                    <div key={a.id} className="border border-slate-200 rounded-lg p-3 flex items-start justify-between gap-3 text-[13px]">
                      <div>
                        <p className="font-semibold text-[#0B1F3A]">{a.label} · {a.fullName}</p>
                        <p className="text-slate-600">{a.address}, {a.city} · {a.phone}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeSavedAddress(a.id)}
                        className="text-slate-400 hover:text-red-600"
                        aria-label="Remove address"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!addrForm.address.trim()) return;
                  addSavedAddress(addrForm);
                  setAddrForm({ label: 'Shop', fullName: '', phone: '', city: 'Lahore', address: '' });
                }}
                className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100"
              >
                <input
                  required
                  type="text"
                  placeholder="Label (Home/Shop)"
                  value={addrForm.label}
                  onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                  className="h-9 px-3 rounded-lg border border-slate-300 text-[13px]"
                />
                <input
                  required
                  type="text"
                  placeholder="Recipient name"
                  value={addrForm.fullName}
                  onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                  className="h-9 px-3 rounded-lg border border-slate-300 text-[13px]"
                />
                <input
                  required
                  type="tel"
                  placeholder="Phone"
                  value={addrForm.phone}
                  onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                  className="h-9 px-3 rounded-lg border border-slate-300 text-[13px]"
                />
                <select
                  value={addrForm.city}
                  onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                  className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-[13px]"
                >
                  {PAKISTAN_CITIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <input
                  required
                  type="text"
                  placeholder="Street address"
                  value={addrForm.address}
                  onChange={(e) => setAddrForm({ ...addrForm, address: e.target.value })}
                  className="sm:col-span-2 h-9 px-3 rounded-lg border border-slate-300 text-[13px]"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 h-9 rounded-lg border border-[#0B1F3A] text-[#0B1F3A] hover:bg-[#F4F6F9] text-[13px] font-semibold inline-flex items-center justify-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Address</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
