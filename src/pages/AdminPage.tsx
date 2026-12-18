import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  ClipboardList,
  Settings,
  Save,
  Download,
  Upload,
  RotateCcw,
  ExternalLink,
  Check,
  AlertTriangle,
  TrendingUp,
  Lock,
  Eye,
  EyeOff,
  LogOut,
  ArrowLeft,
  FolderTree,
} from 'lucide-react';
import { getSizeStock, getStoreCategories, getTotalStock, Order } from '../data/products';
import { useStore } from '../context/StoreContext';
import { RoyalCrest } from '../components/RoyalOrnaments';

const AdminProductsTab = lazy(() =>
  import('../components/admin/AdminProductsTab').then((m) => ({ default: m.AdminProductsTab }))
);
const AdminCategoriesTab = lazy(() =>
  import('../components/admin/AdminCategoriesTab').then((m) => ({ default: m.AdminCategoriesTab }))
);
const AdminStockTab = lazy(() =>
  import('../components/admin/AdminStockTab').then((m) => ({ default: m.AdminStockTab }))
);
const AdminOrdersTab = lazy(() =>
  import('../components/admin/AdminOrdersTab').then((m) => ({ default: m.AdminOrdersTab }))
);
const AdminSettingsTab = lazy(() =>
  import('../components/admin/AdminSettingsTab').then((m) => ({ default: m.AdminSettingsTab }))
);

const TabFallback = () => (
  <div className="bg-white rounded-3xl border border-[#E5D7B7] p-10 text-center text-xs font-semibold text-[#8E6A18]">
    Loading section...
  </div>
);

type AdminSection = 'overview' | 'products' | 'categories' | 'stock' | 'orders' | 'settings';

export const AdminPage: React.FC = () => {
  const {
    store,
    fetchAdminOrders,
    saveToDisk,
    resetToDefaults,
    importConfigJson,
    adminAuthenticated,
    adminAuthChecking,
    checkAdminSession,
    loginAdmin,
    logoutAdmin,
    cloudSyncWarning,
  } = useStore();

  const [section, setSection] = useState<AdminSection>('overview');
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);
  const importRef = useRef<HTMLInputElement | null>(null);

  const notify = (msg: string) => {
    setBannerMsg(msg);
    setTimeout(() => setBannerMsg(null), 3400);
  };

  useEffect(() => {
    void checkAdminSession();
  }, [checkAdminSession]);

  const refreshOrders = useCallback(async () => {
    if (!adminAuthenticated) return;
    setOrdersLoading(true);
    const list = await fetchAdminOrders();
    setOrders(list);
    setOrdersLoading(false);
  }, [adminAuthenticated, fetchAdminOrders]);

  useEffect(() => {
    if (adminAuthenticated) {
      void refreshOrders();
    }
  }, [adminAuthenticated, refreshOrders]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await loginAdmin(passwordInput);
      if (!res.ok) {
        setLoginError(res.error || 'Incorrect admin password.');
      } else {
        setPasswordInput('');
      }
    } finally {
      setLoggingIn(false);
    }
  };

  const metrics = useMemo(() => {
    let totalUnits = 0;
    const alerts: Array<{
      id: string;
      title: string;
      image: string;
      size: string;
      qty: number;
    }> = [];

    store.products.forEach((p) => {
      totalUnits += getTotalStock(p);
      p.sizes.forEach((sz) => {
        const qty = getSizeStock(p, sz);
        if (qty <= 4) {
          alerts.push({ id: p.id, title: p.title, image: p.image, size: sz, qty });
        }
      });
    });

    const activeOrders = orders.filter((o) => o.status !== 'Cancelled');
    const pendingOrders = orders.filter((o) => o.status === 'Pending' || o.status === 'Confirmed');
    const revenue = activeOrders.reduce((s, o) => s + (o.total || 0), 0);

    return { totalUnits, alerts, pendingCount: pendingOrders.length, revenue };
  }, [store.products, orders]);

  const handleSaveDisk = async () => {
    const res = await saveToDisk();
    notify(res.message);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `al-noor-jubba-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Store backup JSON downloaded!');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importConfigJson(text);
    notify(res.ok ? 'Backup restored! Click "Save Permanently" to write to disk.' : res.error || 'Invalid JSON');
    e.target.value = '';
  };

  const categories = getStoreCategories(store);

  const navItems = [
    { id: 'overview' as const, label: 'Dashboard Overview', icon: LayoutDashboard },
    { id: 'products' as const, label: `Products (${store.products.length})`, icon: ShoppingBag },
    { id: 'categories' as const, label: `Categories (${categories.length})`, icon: FolderTree },
    { id: 'stock' as const, label: 'Stock & Quantities', icon: Package },
    { id: 'orders' as const, label: `Orders (${orders.length})`, icon: ClipboardList },
    { id: 'settings' as const, label: 'Brand, Media & Size Guide', icon: Settings },
  ];

  if (adminAuthChecking) {
    return (
      <div className="min-h-screen bg-[#FAF6ED] flex flex-col items-center justify-center gap-3 p-6">
        <div className="w-10 h-10 rounded-full border-2 border-[#C89F3C] border-t-transparent animate-spin" />
        <p className="font-display text-xs uppercase tracking-[0.22em] text-[#8E6A18]">
          Checking Admin Session...
        </p>
      </div>
    );
  }

  if (!adminAuthenticated) {
    return (
      <div className="min-h-screen bg-royal-lattice bg-gold-filigree flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl border border-[#DFCCA2] shadow-[0_24px_70px_-18px_rgba(168,128,36,0.28)] p-7 sm:p-9 space-y-6">
          <div className="flex flex-col items-center text-center space-y-3">
            <RoyalCrest size={64} />
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF5EA] border border-[#E5D6B5] text-[10px] font-bold uppercase tracking-[0.2em] text-[#8E6A18]">
                <Lock className="w-3 h-3" />
                Owner Access Only
              </span>
              <h1 className="mt-2 font-display text-2xl font-semibold tracking-[0.06em] text-[#1A1611] uppercase">
                {store.brand.name} Admin
              </h1>
              <p className="text-xs text-[#6E6556] mt-1">
                Enter your password to manage products, stock quantities, and store settings.
              </p>
            </div>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-password-input"
                className="block text-[10px] uppercase tracking-[0.16em] font-semibold text-[#756A58] mb-1.5"
              >
                Admin Password
              </label>
              <div className="relative">
                <input
                  id="admin-password-input"
                  type={showPassword ? 'text' : 'password'}
                  autoFocus
                  required
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    if (loginError) setLoginError(null);
                  }}
                  placeholder="Enter admin password"
                  className="w-full pl-4 pr-11 py-3 rounded-2xl bg-[#FDFBF7] border border-[#DFCCA2] text-sm text-[#1A1611] focus:outline-none focus:border-[#C89F3C]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8A7E6A] hover:text-[#1A1611] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {loginError && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 text-center">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full btn-royal-gold py-3.5 rounded-full text-white text-xs font-bold uppercase tracking-[0.16em] shadow-md cursor-pointer disabled:opacity-60"
            >
              {loggingIn ? 'Verifying...' : 'Sign In to Admin Panel'}
            </button>
          </form>

          <div className="pt-2 border-t border-[#F2E9D6] text-center">
            <a
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8E6A18] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Storefront</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF6ED] text-[#1A1611] flex flex-col">
      {/* Top Admin Header Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E5D7B7] px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <RoyalCrest size={42} />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-lg sm:text-xl font-semibold uppercase tracking-[0.1em] text-[#1A1611]">
                {store.brand.name}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#1A1611] text-[#E6C775] text-[10px] font-bold uppercase tracking-wider">
                Admin Panel
              </span>
            </div>
            <p className="text-[11px] text-[#756A58]">
              Inventory, Orders, Product Edit &amp; Store Control Center
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSaveDisk}
            className="btn-royal-gold inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-white text-xs font-bold uppercase tracking-wider cursor-pointer shadow-xs"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Permanently</span>
          </button>

          <button
            type="button"
            onClick={handleExport}
            title="Download JSON Backup"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white border border-[#E2D1AA] hover:border-[#C89F3C] text-xs font-semibold text-[#5A5041] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#B08727]" />
            <span className="hidden sm:inline">Backup</span>
          </button>

          <button
            type="button"
            onClick={() => importRef.current?.click()}
            title="Restore JSON Backup"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white border border-[#E2D1AA] hover:border-[#C89F3C] text-xs font-semibold text-[#5A5041] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#B08727]" />
            <span className="hidden sm:inline">Restore</span>
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json"
            onChange={handleImport}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => {
              resetToDefaults();
              notify('Catalog reset to defaults. Click "Save Permanently" to sync.');
            }}
            title="Reset catalog defaults"
            className="p-2 rounded-full bg-white border border-[#E2D1AA] hover:border-red-300 text-[#6E6556] hover:text-red-600 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <a
            href="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FAF5EA] border border-[#D4B56A] hover:bg-[#F2E5C7] text-xs font-semibold text-[#7D5C13]"
          >
            <span>View Storefront</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <button
            type="button"
            onClick={() => void logoutAdmin()}
            title="Lock Admin Panel"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#1A1611] hover:bg-[#2C251D] text-[#F5E6BE] text-xs font-semibold cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      {/* Toast Notification Banner */}
      {bannerMsg && (
        <div className="bg-[#1A1611] text-[#F5E6BE] border-b border-[#C89F3C]/40 px-6 py-2.5 text-xs font-semibold flex items-center justify-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{bannerMsg}</span>
        </div>
      )}

      {cloudSyncWarning && (
        <div className="bg-amber-50 border-b border-amber-200 px-6 py-2.5 text-xs text-amber-900 flex items-center justify-center gap-2 text-center">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{cloudSyncWarning}</span>
        </div>
      )}

      {/* Body Grid: Sidebar + Main Content */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 space-y-2">
          <div className="bg-white rounded-3xl border border-[#E5D7B7] p-3 flex lg:flex-col gap-1.5 overflow-x-auto shadow-xs">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer text-left ${
                    active
                      ? 'btn-royal-gold text-white shadow-xs'
                      : 'text-[#5A5041] hover:bg-[#FAF5EA]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="lg:col-span-9 space-y-6">
          {section === 'overview' && (
            <div className="space-y-6">
              {/* KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-white rounded-3xl border border-[#E5D7B7] p-5 space-y-1">
                  <div className="flex items-center justify-between text-xs text-[#756A58]">
                    <span className="uppercase tracking-wider font-semibold">Total Products</span>
                    <ShoppingBag className="w-4 h-4 text-[#B08727]" />
                  </div>
                  <p className="font-display text-3xl font-semibold text-[#1A1611]">
                    {store.products.length}
                  </p>
                  <p className="text-[11px] text-[#8E6A18]">Active designs in catalog</p>
                </div>

                <div className="bg-white rounded-3xl border border-[#E5D7B7] p-5 space-y-1">
                  <div className="flex items-center justify-between text-xs text-[#756A58]">
                    <span className="uppercase tracking-wider font-semibold">Total Quantity</span>
                    <Package className="w-4 h-4 text-emerald-700" />
                  </div>
                  <p className="font-display text-3xl font-semibold text-[#1A1611]">
                    {metrics.totalUnits}
                  </p>
                  <p className="text-[11px] text-emerald-700">Available pieces across all sizes</p>
                </div>

                <div className="bg-white rounded-3xl border border-[#E5D7B7] p-5 space-y-1">
                  <div className="flex items-center justify-between text-xs text-[#756A58]">
                    <span className="uppercase tracking-wider font-semibold">Stock Alerts</span>
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                  </div>
                  <p className="font-display text-3xl font-semibold text-[#1A1611]">
                    {metrics.alerts.length}
                  </p>
                  <p className="text-[11px] text-amber-700">Sizes with ≤4 or 0 qty</p>
                </div>

                <div className="bg-white rounded-3xl border border-[#E5D7B7] p-5 space-y-1">
                  <div className="flex items-center justify-between text-xs text-[#756A58]">
                    <span className="uppercase tracking-wider font-semibold">Orders &amp; Revenue</span>
                    <TrendingUp className="w-4 h-4 text-[#B08727]" />
                  </div>
                  <p className="font-display text-3xl font-semibold text-[#1A1611]">
                    ₹{metrics.revenue.toLocaleString('en-IN')}
                  </p>
                  <p className="text-[11px] text-[#6E6556]">
                    {orders.length} total • {metrics.pendingCount} active
                  </p>
                </div>
              </div>

              {/* Quick Low-Stock & Unavailable Sizes Table */}
              <div className="bg-white rounded-3xl border border-[#E5D7B7] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F2E9D6] pb-3">
                  <div>
                    <h3 className="font-display text-lg text-[#1A1611]">
                      Low Stock &amp; Out-of-Stock Size Alerts
                    </h3>
                    <p className="text-xs text-[#6E6556]">
                      Turant quantity check karein ya &ldquo;Manage Stock&rdquo; par ja kar update karein.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSection('stock')}
                    className="btn-royal-gold px-4 py-2 rounded-full text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    Manage Stock →
                  </button>
                </div>

                {metrics.alerts.length === 0 ? (
                  <p className="text-xs text-emerald-700 font-semibold py-4 text-center">
                    All product sizes are well stocked!
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {metrics.alerts.slice(0, 12).map((al, i) => (
                      <div
                        key={`${al.id}-${al.size}-${i}`}
                        className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#FDFBF7] border border-[#EFE5D0]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={al.image}
                            alt={al.title}
                            className="w-10 h-12 rounded-xl object-cover border border-[#EADBC0] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#1A1611] truncate">
                              {al.title}
                            </p>
                            <p className="text-[11px] text-[#756A58]">Size {al.size}</p>
                          </div>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                            al.qty === 0
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {al.qty === 0 ? '0 (Unavailable)' : `${al.qty} left`}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <Suspense fallback={<TabFallback />}>
            {section === 'products' && <AdminProductsTab onNotify={notify} />}
            {section === 'categories' && <AdminCategoriesTab onNotify={notify} />}
            {section === 'stock' && <AdminStockTab onNotify={notify} />}
            {section === 'orders' && (
              <AdminOrdersTab
                orders={orders}
                loading={ordersLoading}
                onRefresh={refreshOrders}
                onNotify={notify}
              />
            )}
            {section === 'settings' && <AdminSettingsTab onNotify={notify} />}
          </Suspense>
        </main>
      </div>
    </div>
  );
};
