import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Check,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  Grid,
  Image as ImageIcon,
  Layers,
  Lock,
  LogOut,
  Package,
  Plus,
  RotateCcw,
  Save,
  Search,
  Shield,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  TicketPercent,
  Trash2,
  Truck,
  Undo2,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ALL_SIZES, formatBDT, generateId, slugify } from '../lib/format';
import { uploadImageFile } from '../lib/api';
import { ADMIN_EMAIL, isFirebaseConfigured } from '../lib/firebase';

const ORDER_STATUSES = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

const STATUS_BADGE = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Confirmed: 'bg-sky-50 text-sky-800 border-sky-200',
  Shipped: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Cancelled: 'bg-red-50 text-red-700 border-red-200',
};

function ImageUploadField({ value, onChange, label = 'Upload Image' }) {
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageFile(file);
      onChange(url);
    } catch {}
    setUploading(false);
    e.target.value = '';
  };

  return (
    <div className="flex items-center gap-3 p-2 rounded-lg border border-stone-200 bg-white">
      {value ? (
        <img
          src={value}
          alt=""
          className="w-11 h-11 rounded-md object-cover bg-stone-100 shrink-0 border border-stone-200"
        />
      ) : (
        <div className="w-11 h-11 rounded-md bg-stone-100 flex items-center justify-center text-stone-400 shrink-0">
          <ImageIcon className="w-4 h-4" />
        </div>
      )}
      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-stone-300 bg-stone-50 text-xs font-medium text-stone-800 cursor-pointer hover:border-stone-900 transition-colors">
        <Upload className="w-3.5 h-3.5" />
        <span>{uploading ? 'Uploading...' : value ? 'Change Image' : label}</span>
        <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
      </label>
    </div>
  );
}

export default function AdminPage() {
  const {
    store,
    orders,
    customer,
    isAdmin,
    isOwner,
    signInWithGoogle,
    signOutCustomer,
    saveStore,
    saveAllOrders,
    resetStoreToDefault,
    refreshOrders,
    navigate,
    showToast,
  } = useStore();

  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeNav, setActiveNav] = useState('orders');
  const [draftStore, setDraftStore] = useState(() => structuredClone(store));
  const [draftOrders, setDraftOrders] = useState(() => structuredClone(orders));
  const [hasChanges, setHasChanges] = useState(false);
  const [saving, setSaving] = useState(false);

  // Orders filter
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');
  const [invoiceOrder, setInvoiceOrder] = useState(null);

  // Product Editor Modal
  const [editingProduct, setEditingProduct] = useState(null);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [productSearch, setProductSearch] = useState('');

  // Coupon Creator
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponPct, setNewCouponPct] = useState(10);
  const [newCouponProductIds, setNewCouponProductIds] = useState([]);

  // Admin Access Update
  const [newAdminEmail, setNewAdminEmail] = useState('');

  useEffect(() => {
    if (!hasChanges) setDraftStore(structuredClone(store));
  }, [store, hasChanges]);

  useEffect(() => {
    if (!hasChanges) setDraftOrders(structuredClone(orders));
  }, [orders, hasChanges]);

  useEffect(() => {
    if (isAdmin) refreshOrders();
  }, [isAdmin, refreshOrders]);

  const mutateStore = (updater) => {
    setDraftStore((prev) => {
      const next = typeof updater === 'function' ? updater(structuredClone(prev)) : updater;
      return next;
    });
    setHasChanges(true);
  };

  const handleGoogleAdminLogin = async () => {
    setLoggingIn(true);
    setLoginError('');
    const res = await signInWithGoogle();
    setLoggingIn(false);
    if (!res.ok) {
      setLoginError(res.error || 'Google sign-in failed');
    } else if (res.user?.email?.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
      setLoginError(`Access denied for ${res.user?.email}. Only ${ADMIN_EMAIL} is authorized.`);
    }
  };

  const copyOrderField = async (label, value) => {
    try {
      await navigator.clipboard.writeText(String(value || ''));
      showToast(`${label} copied`);
    } catch {
      showToast('Failed to copy', 'error');
    }
  };

  const handleSaveAll = async () => {
    setSaving(true);
    await saveStore(draftStore);
    await saveAllOrders(draftOrders);
    setHasChanges(false);
    setSaving(false);
  };

  const handleDiscard = () => {
    setDraftStore(structuredClone(store));
    setDraftOrders(structuredClone(orders));
    setHasChanges(false);
    showToast('Draft changes discarded');
  };

  const handleResetDefault = async () => {
    if (!window.confirm('Reset all storefront data, products, and settings to defaults?')) {
      return;
    }
    await resetStoreToDefault();
    setHasChanges(false);
  };

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    return draftOrders.filter((o) => {
      if (orderStatusFilter !== 'All' && o.status !== orderStatusFilter) return false;
      if (orderSearch.trim()) {
        const q = orderSearch.trim().toLowerCase();
        return (
          String(o.id || '').toLowerCase().includes(q) ||
          String(o.customerName || '').toLowerCase().includes(q) ||
          String(o.customerPhone || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [draftOrders, orderStatusFilter, orderSearch]);

  // Filtered Products
  const filteredProducts = useMemo(() => {
    if (!productSearch.trim()) return draftStore.products;
    const q = productSearch.trim().toLowerCase();
    return draftStore.products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q)
    );
  }, [draftStore.products, productSearch]);

  const storeCoupons = useMemo(
    () => draftStore.coupons.filter((c) => c.scope !== 'specific'),
    [draftStore.coupons]
  );
  const productCoupons = useMemo(
    () => draftStore.coupons.filter((c) => c.scope === 'specific'),
    [draftStore.coupons]
  );

  // Overview stats
  const totalRevenue = useMemo(
    () =>
      draftOrders
        .filter((o) => o.status !== 'Cancelled')
        .reduce((sum, o) => sum + Number(o.total || 0), 0),
    [draftOrders]
  );
  const pendingCount = useMemo(
    () => draftOrders.filter((o) => o.status === 'Pending').length,
    [draftOrders]
  );

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white border border-stone-200 rounded-2xl p-8 space-y-6 text-center">
          <div className="w-12 h-12 rounded-full bg-stone-900 text-stone-50 flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <div className="space-y-2">
            <h1 className="font-serif text-3xl font-semibold text-stone-900">
              {customer ? 'Access Denied' : 'Admin Control Center'}
            </h1>
            <p className="text-xs text-stone-500 leading-relaxed">
              {customer
                ? `Signed in as ${customer.email}. Only ${ADMIN_EMAIL} is authorized to access the Admin Dashboard.`
                : `Restricted to ${ADMIN_EMAIL}. Continue with your authorized Google account to manage ${store.settings.brandName}.`}
            </p>
          </div>

          {loginError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 text-left">
              {loginError}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              disabled={loggingIn}
              onClick={handleGoogleAdminLogin}
              className="w-full py-3.5 px-4 bg-stone-900 text-stone-50 rounded-full text-xs font-semibold uppercase tracking-[0.14em] flex items-center justify-center gap-2.5 hover:bg-stone-800 disabled:opacity-60"
            >
              <svg className="w-4 h-4 bg-white rounded-full p-0.5" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
                <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
              </svg>
              {loggingIn ? 'Verifying...' : customer ? 'Switch Google Account' : 'Continue with Google'}
            </button>

            {customer && (
              <button
                type="button"
                onClick={async () => {
                  await signOutCustomer();
                  navigate('/');
                }}
                className="w-full py-2.5 rounded-full border border-stone-200 text-xs font-medium text-stone-700 hover:border-stone-900"
              >
                Sign Out &amp; Return to Store
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Product Editor Helpers
  const openNewProduct = () => {
    setEditingProduct({
      id: generateId('prod'),
      slug: '',
      name: '',
      sku: `STQ-${Date.now().toString().slice(-4)}`,
      category: 'Shirts',
      audience: 'men',
      season: 'all',
      price: 1200,
      originalPrice: 1500,
      badge: 'New',
      rating: 4.8,
      reviewCount: 1,
      bestSeller: false,
      colors: [{ name: 'Charcoal', hex: '#292524' }],
      sizes: { XS: 0, S: 5, M: 10, L: 10, XL: 5, XXL: 2 },
      fabric: '100% Combed Cotton',
      fit: 'Tailored Fit',
      description: '',
      images: ['/assets/media/banners/remi_cotton_shirt_banner.jpg'],
    });
  };

  const saveProductFromModal = (e) => {
    e.preventDefault();
    if (!editingProduct.name.trim()) return;
    const finalized = {
      ...editingProduct,
      slug: editingProduct.slug || slugify(editingProduct.name),
      price: Number(editingProduct.price) || 0,
      originalPrice: Number(editingProduct.originalPrice) || 0,
      rating: Number(editingProduct.rating) || 4.8,
      reviewCount: Number(editingProduct.reviewCount) || 1,
    };

    mutateStore((s) => {
      const exists = s.products.some((p) => p.id === finalized.id);
      s.products = exists
        ? s.products.map((p) => (p.id === finalized.id ? finalized : p))
        : [finalized, ...s.products];
      return s;
    });
    setEditingProduct(null);
  };

  const handleProductImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || !editingProduct) return;
    setUploadingImg(true);
    try {
      const uploaded = await Promise.all(files.map((f) => uploadImageFile(f)));
      setEditingProduct((prev) => ({
        ...prev,
        images: [...(prev.images || []), ...uploaded],
      }));
    } catch {
      showToast('Failed to upload image', 'error');
    }
    setUploadingImg(false);
    e.target.value = '';
  };

  const handleUpdateAdminAccess = async (e) => {
    e.preventDefault();
    setUpdatingAccess(true);
    try {
      const res = await fetch('/api/admin-update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: currAdminPw,
          newId: nextAdminId,
          newPassword: nextAdminPw,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast('Admin credentials updated');
        setCurrAdminPw('');
        setNextAdminId('');
        setNextAdminPw('');
      } else {
        showToast(data.error || 'Could not update credentials', 'error');
      }
    } catch {
      showToast('Server unavailable to update credentials', 'error');
    }
    setUpdatingAccess(false);
  };

  const sidebarGroups = [
    {
      title: 'DASHBOARD',
      items: [
        { id: 'overview', label: 'Overview', icon: BarChart3 },
        { id: 'orders', label: 'Orders', icon: ShoppingBag, count: draftOrders.length },
      ],
    },
    {
      title: 'STOREFRONT (TOP → BOTTOM)',
      items: [
        { id: 'hero', label: 'Hero Slider', icon: ImageIcon, count: draftStore.heroSlides.length },
        { id: 'promo', label: 'Promo Cards', icon: Sparkles, count: draftStore.audienceCards.length },
        { id: 'categories', label: 'Categories', icon: Grid, count: draftStore.topCategories.length },
        { id: 'products', label: 'Products', icon: Package, count: draftStore.products.length },
        { id: 'banner', label: 'Banner & Trust', icon: Layers },
        { id: 'sections', label: 'Site Sections', icon: FolderKanban, count: draftStore.customSections.length },
      ],
    },
    {
      title: 'OFFERS & SETTINGS',
      items: [
        { id: 'store-coupons', label: 'Store Coupons', icon: Tag, count: storeCoupons.length },
        { id: 'product-coupons', label: 'Product Coupons', icon: TicketPercent, count: productCoupons.length },
        { id: 'store-footer', label: 'Store & Footer', icon: Store },
        { id: 'delivery', label: 'Delivery & Promo', icon: Truck },
        { id: 'payments', label: 'Payments (COD/Mobile)', icon: Wallet },
        {
          id: 'access',
          label: 'Admin Access',
          icon: Shield,
          count: 1 + (draftStore.adminEmails?.length || 0),
        },
      ],
    },
  ];

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Top Control Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-2">
        <div className="flex items-center gap-4 sm:gap-6">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-stone-200 bg-white text-[11px] font-semibold uppercase tracking-[0.15em] text-stone-700 hover:border-stone-900 hover:text-stone-900 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Storefront
          </button>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-stone-400">
              Admin Control Center
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900 leading-tight">
              {draftStore.settings.brandName} Dashboard
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {hasChanges && (
            <>
              <button
                type="button"
                onClick={handleDiscard}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-stone-300 bg-white text-xs font-medium text-stone-700 hover:bg-stone-100"
              >
                <Undo2 className="w-3.5 h-3.5" /> Discard Changes
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveAll}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-stone-900 text-stone-50 text-xs font-semibold uppercase tracking-wider hover:bg-stone-800"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleResetDefault}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-stone-200 bg-white text-xs font-medium text-stone-700 hover:border-stone-400"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
          </button>
        </div>
      </div>

      {/* Main 2-Column Sidebar + Content Workspace */}
      <div className="flex flex-col lg:flex-row gap-5 lg:gap-6 items-start">
        {/* Mobile Horizontal Scroll Tabs */}
        <div className="lg:hidden w-full overflow-x-auto pb-1">
          <div className="flex items-center gap-2 min-w-max">
            {sidebarGroups.flatMap((g) => g.items).map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveNav(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-stone-900 text-stone-50 border-stone-900'
                      : 'bg-white text-stone-700 border-stone-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                  {item.count !== undefined && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                        active ? 'bg-stone-700 text-stone-100' : 'bg-stone-100 text-stone-500'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Desktop Left Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 bg-white border border-stone-200 rounded-2xl p-4 space-y-5">
          {sidebarGroups.map((group) => (
            <div key={group.title} className="space-y-1">
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400">
                {group.title}
              </p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveNav(item.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-full text-xs font-medium transition-all ${
                      active
                        ? 'bg-stone-900 text-stone-50 shadow-xs'
                        : 'text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.count !== undefined && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          active ? 'bg-stone-700 text-stone-100' : 'bg-stone-100 text-stone-500'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </aside>

        {/* Right Main Panel */}
        <section className="flex-1 w-full bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 min-h-[600px]">
          {/* 1. OVERVIEW */}
          {activeNav === 'overview' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-stone-900">Store Overview</h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Snapshot of revenue, orders, and active catalog.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Revenue', value: formatBDT(totalRevenue), sub: 'Excl. cancelled' },
                  { label: 'Total Orders', value: draftOrders.length, sub: `${pendingCount} pending` },
                  { label: 'Active Products', value: draftStore.products.length, sub: 'In catalog' },
                  {
                    label: 'Active Coupons',
                    value: draftStore.coupons.filter((c) => c.active).length,
                    sub: 'Promo codes',
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="p-5 rounded-xl border border-stone-200 bg-stone-50/70 space-y-1"
                  >
                    <p className="text-[11px] uppercase tracking-wider text-stone-500 font-semibold">
                      {stat.label}
                    </p>
                    <p className="font-sans tabular-nums text-2xl font-bold text-stone-900">{stat.value}</p>
                    <p className="text-xs text-stone-400">{stat.sub}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2. ORDERS (Matching Screenshot Layout) */}
          {activeNav === 'orders' && (
            <div className="space-y-5">
              {/* Filter Row */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search order ID, customer, phone..."
                    className="w-full pl-9 pr-3 py-2 rounded-full border border-stone-200 bg-stone-50 text-xs focus:outline-none focus:border-stone-900"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {['All', ...ORDER_STATUSES].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOrderStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition-colors ${
                        orderStatusFilter === st
                          ? 'bg-stone-900 text-stone-50'
                          : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Orders List */}
              {filteredOrders.length === 0 ? (
                <div className="border border-dashed border-stone-200 rounded-2xl p-12 text-center text-sm text-stone-500">
                  No matching orders found.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map((order) => (
                    <div
                      key={order.id}
                      className="border border-stone-200 rounded-2xl p-5 space-y-4 bg-stone-50/40"
                    >
                      {/* Order Header */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-200/70">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono text-sm font-bold text-stone-900">
                            {order.id}
                          </span>
                          <span className="text-xs text-stone-500">
                            {new Date(order.createdAt).toLocaleString()}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-stone-100 border border-stone-200 text-[11px] font-medium text-stone-700">
                            {order.zone === 'inside' ? 'Inside Dhaka' : 'Outside Dhaka'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="text-base font-bold text-stone-900">
                            {formatBDT(order.total)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setInvoiceOrder(order)}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-stone-200 bg-white text-[11px] font-medium text-stone-700 hover:border-stone-900"
                          >
                            <FileText className="w-3 h-3" /> Invoice
                          </button>
                          <select
                            value={order.status}
                            onChange={(e) => {
                              const nextStatus = e.target.value;
                              setDraftOrders((prev) =>
                                prev.map((o) =>
                                  o.id === order.id ? { ...o, status: nextStatus } : o
                                )
                              );
                              setHasChanges(true);
                            }}
                            className={`px-3 py-1 rounded-full text-[11px] font-semibold border focus:outline-none ${
                              STATUS_BADGE[order.status] || 'bg-white border-stone-200'
                            }`}
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              setDraftOrders((prev) => prev.filter((o) => o.id !== order.id));
                              setHasChanges(true);
                            }}
                            className="p-1.5 text-stone-400 hover:text-red-600"
                            aria-label="Delete order"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* 3-Column Order Body */}
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                        {/* Ordered Items */}
                        <div className="lg:col-span-5 space-y-2">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400">
                            Ordered Items ({(order.items || []).length})
                          </p>
                          <div className="space-y-2">
                            {(order.items || []).map((item, idx) => (
                              <div
                                key={idx}
                                className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white border border-stone-200"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <img
                                    src={item.image}
                                    alt={item.name}
                                    className="w-10 h-11 object-cover rounded-lg bg-stone-100 shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <p className="text-xs font-semibold text-stone-900 truncate">
                                      {item.name}
                                    </p>
                                    <p className="text-[11px] text-stone-500">
                                      {item.color} • Size {item.size} • Qty {item.quantity}
                                    </p>
                                  </div>
                                </div>
                                <span className="text-xs font-semibold text-stone-900 shrink-0">
                                  {formatBDT(item.price * item.quantity)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Customer & Location */}
                        <div className="lg:col-span-4 bg-white border border-stone-200 rounded-xl p-3.5 space-y-2">
                          <div className="flex items-center justify-between">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400">
                              Customer &amp; Location
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                copyOrderField(
                                  'Customer info',
                                  `${order.customerName}\n${order.customerPhone}\n${order.shippingAddress}`
                                )
                              }
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-stone-200 bg-stone-50 text-[10px] font-semibold text-stone-700 hover:border-stone-900"
                              title="Copy Name, Phone & Location"
                            >
                              <Copy className="w-2.5 h-2.5" /> Copy All
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-stone-900 truncate">
                              {order.customerName}
                            </p>
                            <button
                              type="button"
                              onClick={() => copyOrderField('Name', order.customerName)}
                              className="p-1 rounded hover:bg-stone-100 text-stone-400 hover:text-stone-800 shrink-0"
                              title="Copy Name"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs text-stone-600">Phone: {order.customerPhone}</p>
                            <button
                              type="button"
                              onClick={() => copyOrderField('Phone', order.customerPhone)}
                              className="p-1 rounded hover:bg-stone-100 text-stone-400 hover:text-stone-800 shrink-0"
                              title="Copy Phone"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                          </div>

                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs text-stone-600 leading-relaxed">
                              {order.shippingAddress}
                            </p>
                            <button
                              type="button"
                              onClick={() => copyOrderField('Location', order.shippingAddress)}
                              className="p-1 rounded hover:bg-stone-100 text-stone-400 hover:text-stone-800 shrink-0"
                              title="Copy Location"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        {/* Payment Details */}
                        <div className="lg:col-span-3 bg-white border border-stone-200 rounded-xl p-3.5 space-y-2">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400">
                            Payment Details
                          </p>
                          <p className="text-xs font-semibold text-stone-900">
                            {order.paymentMethod === 'COD'
                              ? `Cash on Delivery (${order.paymentChannel || 'bKash'} Adv)`
                              : `${order.paymentMethod} Send Money`}
                          </p>
                          {order.trxId && (
                            <p className="text-[11px] font-mono text-emerald-700">
                              TrxID: {order.trxId}
                            </p>
                          )}
                          {order.senderNumber && (
                            <p className="text-[11px] text-stone-500">
                              From: {order.senderNumber}
                            </p>
                          )}
                          <div className="pt-2 border-t border-stone-100 text-xs space-y-1">
                            <div className="flex justify-between text-stone-500">
                              <span>Subtotal</span>
                              <span>{formatBDT(order.subtotal ?? order.total)}</span>
                            </div>
                            {order.discountAmount > 0 && (
                              <div className="flex justify-between text-emerald-700">
                                <span>Discount</span>
                                <span>-{formatBDT(order.discountAmount)}</span>
                              </div>
                            )}
                            <div className="flex justify-between text-stone-500">
                              <span>Delivery</span>
                              <span>{formatBDT(order.deliveryCharge ?? 0)}</span>
                            </div>
                            {order.advancePaid > 0 && (
                              <div className="flex justify-between text-emerald-700 font-medium">
                                <span>Advance Paid</span>
                                <span>{formatBDT(order.advancePaid)}</span>
                              </div>
                            )}
                            {order.dueOnDelivery > 0 && (
                              <div className="flex justify-between text-stone-900 font-semibold">
                                <span>Due on Delivery</span>
                                <span>{formatBDT(order.dueOnDelivery)}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 3. HERO SLIDER */}
          {activeNav === 'hero' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl font-semibold text-stone-900">Hero Slider</h2>
                <button
                  type="button"
                  onClick={() =>
                    mutateStore((s) => {
                      s.heroSlides.push({
                        id: generateId('hero'),
                        eyebrow: 'New Collection',
                        headline: 'Editorial Headline',
                        subtitle: 'Subtitle copy for this seasonal banner.',
                        image: '/assets/media/banners/web_banner.jpg',
                        ctaText: 'Shop Now',
                        targetSeason: 'all',
                        targetCategory: 'all',
                      });
                      return s;
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-stone-900 text-stone-50 text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Slide
                </button>
              </div>

              <div className="space-y-3">
                {draftStore.heroSlides.map((slide, idx) => (
                  <div
                    key={slide.id}
                    className="p-4 rounded-xl border border-stone-200 bg-stone-50 grid grid-cols-1 md:grid-cols-2 gap-3"
                  >
                    <input
                      type="text"
                      value={slide.eyebrow}
                      onChange={(e) =>
                        mutateStore((s) => {
                          s.heroSlides[idx].eyebrow = e.target.value;
                          return s;
                        })
                      }
                      placeholder="Eyebrow"
                      className="px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={slide.headline}
                      onChange={(e) =>
                        mutateStore((s) => {
                          s.heroSlides[idx].headline = e.target.value;
                          return s;
                        })
                      }
                      placeholder="Headline"
                      className="px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs font-semibold"
                    />
                    <input
                      type="text"
                      value={slide.subtitle}
                      onChange={(e) =>
                        mutateStore((s) => {
                          s.heroSlides[idx].subtitle = e.target.value;
                          return s;
                        })
                      }
                      placeholder="Subtitle"
                      className="px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs md:col-span-2"
                    />
                    <ImageUploadField
                      value={slide.image}
                      onChange={(url) =>
                        mutateStore((s) => {
                          s.heroSlides[idx].image = url;
                          return s;
                        })
                      }
                      label="Upload Banner"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={slide.ctaText}
                        onChange={(e) =>
                          mutateStore((s) => {
                            s.heroSlides[idx].ctaText = e.target.value;
                            return s;
                          })
                        }
                        placeholder="CTA Text"
                        className="flex-1 px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs"
                      />
                      <select
                        value={slide.targetSeason}
                        onChange={(e) =>
                          mutateStore((s) => {
                            s.heroSlides[idx].targetSeason = e.target.value;
                            return s;
                          })
                        }
                        className="px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs"
                      >
                        <option value="all">All Seasons</option>
                        <option value="winter">Winter</option>
                        <option value="summer">Summer</option>
                      </select>
                      <input
                        type="text"
                        value={slide.targetCategory || 'all'}
                        onChange={(e) =>
                          mutateStore((s) => {
                            s.heroSlides[idx].targetCategory = e.target.value;
                            return s;
                          })
                        }
                        placeholder="Category (or all)"
                        className="w-28 px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          mutateStore((s) => {
                            s.heroSlides = s.heroSlides.filter((_, i) => i !== idx);
                            return s;
                          })
                        }
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. PROMO CARDS (Audience Cards) */}
          {activeNav === 'promo' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl font-semibold text-stone-900">
                  Promo &amp; Audience Cards
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    mutateStore((s) => {
                      s.audienceCards.push({
                        id: generateId('aud'),
                        title: 'New Capsule',
                        subtitle: 'Seasonal Essentials',
                        audience: 'all',
                        discountBadge: 'Featured',
                        image: '/assets/media/banners/web_banner.jpg',
                      });
                      return s;
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-stone-900 text-stone-50 text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Card
                </button>
              </div>
              <div className="space-y-3">
                {draftStore.audienceCards.map((card, i) => (
                  <div
                    key={card.id}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-stone-50 rounded-xl border border-stone-200"
                  >
                    <input
                      type="text"
                      value={card.title}
                      onChange={(e) =>
                        mutateStore((s) => {
                          s.audienceCards[i].title = e.target.value;
                          return s;
                        })
                      }
                      placeholder="Title"
                      className="px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs font-semibold"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={card.discountBadge}
                        onChange={(e) =>
                          mutateStore((s) => {
                            s.audienceCards[i].discountBadge = e.target.value;
                            return s;
                          })
                        }
                        placeholder="Discount Badge"
                        className="flex-1 px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs"
                      />
                      <select
                        value={card.audience || 'all'}
                        onChange={(e) =>
                          mutateStore((s) => {
                            s.audienceCards[i].audience = e.target.value;
                            return s;
                          })
                        }
                        className="px-2.5 py-2 rounded-lg border border-stone-200 bg-white text-xs"
                      >
                        <option value="all">All</option>
                        <option value="men">Men</option>
                        <option value="women">Women</option>
                        <option value="kids">Kids</option>
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          mutateStore((s) => {
                            s.audienceCards = s.audienceCards.filter((_, idx) => idx !== i);
                            return s;
                          })
                        }
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={card.subtitle}
                      onChange={(e) =>
                        mutateStore((s) => {
                          s.audienceCards[i].subtitle = e.target.value;
                          return s;
                        })
                      }
                      placeholder="Subtitle"
                      className="px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs"
                    />
                    <ImageUploadField
                      value={card.image}
                      onChange={(url) =>
                        mutateStore((s) => {
                          s.audienceCards[i].image = url;
                          return s;
                        })
                      }
                      label="Upload Card Image"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. TOP CATEGORIES */}
          {activeNav === 'categories' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl font-semibold text-stone-900">Top Categories</h2>
                <button
                  type="button"
                  onClick={() =>
                    mutateStore((s) => {
                      s.topCategories.push({
                        id: generateId('cat'),
                        name: 'New Category',
                        subtitle: 'Collection',
                        image: '/assets/media/banners/web_banner.jpg',
                      });
                      return s;
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-stone-900 text-stone-50 text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Category
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {draftStore.topCategories.map((cat, i) => (
                  <div
                    key={cat.id}
                    className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 space-y-2"
                  >
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={cat.name}
                        onChange={(e) =>
                          mutateStore((s) => {
                            s.topCategories[i].name = e.target.value;
                            return s;
                          })
                        }
                        className="flex-1 px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-xs font-semibold"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          mutateStore((s) => {
                            s.topCategories = s.topCategories.filter((_, idx) => idx !== i);
                            return s;
                          })
                        }
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={cat.subtitle}
                      onChange={(e) =>
                        mutateStore((s) => {
                          s.topCategories[i].subtitle = e.target.value;
                          return s;
                        })
                      }
                      placeholder="Subtitle"
                      className="w-full px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-xs"
                    />
                    <ImageUploadField
                      value={cat.image}
                      onChange={(url) =>
                        mutateStore((s) => {
                          s.topCategories[i].image = url;
                          return s;
                        })
                      }
                      label="Upload Category Image"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. PRODUCTS */}
          {activeNav === 'products' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search products..."
                    className="w-full pl-9 pr-3 py-2 rounded-full border border-stone-200 bg-stone-50 text-xs focus:outline-none focus:border-stone-900"
                  />
                </div>
                <button
                  type="button"
                  onClick={openNewProduct}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-stone-900 text-stone-50 rounded-full text-xs font-semibold uppercase tracking-wider"
                >
                  <Plus className="w-4 h-4" /> Add Product
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredProducts.map((p) => (
                  <div
                    key={p.id}
                    className="border border-stone-200 rounded-xl p-4 flex gap-4 items-start bg-stone-50/40"
                  >
                    <img
                      src={p.images?.[0] || '/assets/media/stylqo-logo.png'}
                      alt={p.name}
                      className="w-20 h-24 object-cover rounded-lg bg-stone-100 shrink-0"
                    />
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <h3 className="font-medium text-sm text-stone-900 line-clamp-2">{p.name}</h3>
                      <p className="text-xs text-stone-500">
                        {p.category} • {p.season} • {p.audience}
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {ALL_SIZES.map((sz) => {
                          const qty = Number(p.sizes?.[sz] || 0);
                          return (
                            <span
                              key={sz}
                              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                qty > 0
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : 'bg-stone-100 text-stone-400 line-through'
                              }`}
                            >
                              {sz}
                            </span>
                          );
                        })}
                      </div>
                      <p className="text-sm font-semibold text-stone-900">
                        {formatBDT(p.price)}{' '}
                        {p.originalPrice > p.price && (
                          <span className="text-xs text-stone-400 line-through font-normal">
                            {formatBDT(p.originalPrice)}
                          </span>
                        )}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 pt-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingProduct(structuredClone(p))}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-stone-200 bg-white text-xs font-medium text-stone-700 hover:border-stone-900"
                        >
                          <Edit3 className="w-3 h-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            mutateStore((s) => {
                              s.products = s.products.map((item) =>
                                item.id === p.id ? { ...item, bestSeller: !item.bestSeller } : item
                              );
                              return s;
                            })
                          }
                          className={`px-2.5 py-1 rounded-md text-xs font-medium border ${
                            p.bestSeller
                              ? 'bg-amber-50 text-amber-900 border-amber-200'
                              : 'bg-white text-stone-500 border-stone-200'
                          }`}
                        >
                          {p.bestSeller ? 'Best Seller ✓' : 'Best Seller'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            mutateStore((s) => {
                              s.products = s.products.filter((item) => item.id !== p.id);
                              return s;
                            })
                          }
                          className="ml-auto p-1.5 text-stone-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7. BANNER & TRUST + SECTION VISIBILITY */}
          {activeNav === 'banner' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-serif text-2xl font-semibold text-stone-900 mb-3">
                  Homepage Section Visibility
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {Object.entries(draftStore.sectionVisibility).map(([key, visible]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        mutateStore((s) => {
                          s.sectionVisibility[key] = !visible;
                          return s;
                        })
                      }
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-semibold capitalize ${
                        visible
                          ? 'bg-stone-900 text-stone-50 border-stone-900'
                          : 'bg-stone-50 text-stone-500 border-stone-200'
                      }`}
                    >
                      <span>{key.replace(/([A-Z])/g, ' $1')}</span>
                      {visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Catalog Filter Bar Controls */}
              <div className="pt-4 border-t border-stone-200 space-y-4">
                <h3 className="font-serif text-xl font-semibold text-stone-900">
                  Apparel Catalog Filter Bar (Add / Remove)
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {[
                    { key: 'showSeason', label: 'Season Filter' },
                    { key: 'showCategory', label: 'Category Filter' },
                    { key: 'showAudience', label: 'Audience Filter' },
                    { key: 'showWishlist', label: 'Wishlist Filter' },
                    { key: 'showSort', label: 'Sort Dropdown' },
                  ].map((item) => {
                    const visible =
                      draftStore.catalogFilterVisibility?.[item.key] ?? true;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() =>
                          mutateStore((s) => {
                            s.catalogFilterVisibility = {
                              showSeason: true,
                              showCategory: true,
                              showAudience: true,
                              showWishlist: true,
                              showSort: true,
                              ...(s.catalogFilterVisibility || {}),
                              [item.key]: !visible,
                            };
                            return s;
                          })
                        }
                        className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-semibold ${
                          visible
                            ? 'bg-stone-900 text-stone-50 border-stone-900'
                            : 'bg-stone-50 text-stone-500 border-stone-200'
                        }`}
                      >
                        <span>{item.label}</span>
                        {visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                    );
                  })}
                </div>

                {/* Seasons & Audiences Add/Remove */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl border border-stone-200 bg-stone-50 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                        Seasons
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          mutateStore((s) => {
                            const current = s.catalogSeasons || [
                              { id: 'winter', label: 'Winter' },
                              { id: 'summer', label: 'Summer' },
                            ];
                            s.catalogSeasons = [
                              ...current,
                              { id: `season-${Date.now().toString().slice(-3)}`, label: 'New Season' },
                            ];
                            return s;
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-stone-900 text-stone-50 text-[11px] font-semibold"
                      >
                        <Plus className="w-3 h-3" /> Add
                      </button>
                    </div>
                    {(
                      draftStore.catalogSeasons || [
                        { id: 'winter', label: 'Winter' },
                        { id: 'summer', label: 'Summer' },
                      ]
                    ).map((sec, idx) => (
                      <div key={sec.id} className="flex gap-2">
                        <input
                          type="text"
                          value={sec.label}
                          onChange={(e) =>
                            mutateStore((s) => {
                              const arr = s.catalogSeasons || [
                                { id: 'winter', label: 'Winter' },
                                { id: 'summer', label: 'Summer' },
                              ];
                              arr[idx] = {
                                id: slugify(e.target.value) || arr[idx].id,
                                label: e.target.value,
                              };
                              s.catalogSeasons = arr;
                              return s;
                            })
                          }
                          className="flex-1 px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            mutateStore((s) => {
                              const arr = s.catalogSeasons || [
                                { id: 'winter', label: 'Winter' },
                                { id: 'summer', label: 'Summer' },
                              ];
                              s.catalogSeasons = arr.filter((_, i) => i !== idx);
                              return s;
                            })
                          }
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="p-3.5 rounded-xl border border-stone-200 bg-stone-50 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                        Audiences
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          mutateStore((s) => {
                            const current = s.catalogAudiences || [
                              { id: 'men', label: 'Men' },
                              { id: 'women', label: 'Women' },
                              { id: 'kids', label: 'Kids' },
                            ];
                            s.catalogAudiences = [
                              ...current,
                              { id: `aud-${Date.now().toString().slice(-3)}`, label: 'Unisex' },
                            ];
                            return s;
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-stone-900 text-stone-50 text-[11px] font-semibold"
                      >
                        <Plus className="w-3 h-3" /> Add
                      </button>
                    </div>
                    {(
                      draftStore.catalogAudiences || [
                        { id: 'men', label: 'Men' },
                        { id: 'women', label: 'Women' },
                        { id: 'kids', label: 'Kids' },
                      ]
                    ).map((aud, idx) => (
                      <div key={aud.id} className="flex gap-2">
                        <input
                          type="text"
                          value={aud.label}
                          onChange={(e) =>
                            mutateStore((s) => {
                              const arr = s.catalogAudiences || [
                                { id: 'men', label: 'Men' },
                                { id: 'women', label: 'Women' },
                                { id: 'kids', label: 'Kids' },
                              ];
                              arr[idx] = {
                                id: slugify(e.target.value) || arr[idx].id,
                                label: e.target.value,
                              };
                              s.catalogAudiences = arr;
                              return s;
                            })
                          }
                          className="flex-1 px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            mutateStore((s) => {
                              const arr = s.catalogAudiences || [
                                { id: 'men', label: 'Men' },
                                { id: 'women', label: 'Women' },
                                { id: 'kids', label: 'Kids' },
                              ];
                              s.catalogAudiences = arr.filter((_, i) => i !== idx);
                              return s;
                            })
                          }
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-stone-200 space-y-3">
                <h3 className="font-serif text-xl font-semibold text-stone-900">
                  Wardrobe Promo Banner
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={draftStore.wardrobeBanner.eyebrow}
                    onChange={(e) =>
                      mutateStore((s) => {
                        s.wardrobeBanner.eyebrow = e.target.value;
                        return s;
                      })
                    }
                    placeholder="Eyebrow"
                    className="px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm"
                  />
                  <input
                    type="text"
                    value={draftStore.wardrobeBanner.headline}
                    onChange={(e) =>
                      mutateStore((s) => {
                        s.wardrobeBanner.headline = e.target.value;
                        return s;
                      })
                    }
                    placeholder="Headline"
                    className="px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm"
                  />
                  <input
                    type="text"
                    value={draftStore.wardrobeBanner.subtitle}
                    onChange={(e) =>
                      mutateStore((s) => {
                        s.wardrobeBanner.subtitle = e.target.value;
                        return s;
                      })
                    }
                    placeholder="Subtitle"
                    className="px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm sm:col-span-2"
                  />
                  <ImageUploadField
                    value={draftStore.wardrobeBanner.image}
                    onChange={(url) =>
                      mutateStore((s) => {
                        s.wardrobeBanner.image = url;
                        return s;
                      })
                    }
                    label="Upload Banner Image"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={draftStore.wardrobeBanner.ctaText}
                      onChange={(e) =>
                        mutateStore((s) => {
                          s.wardrobeBanner.ctaText = e.target.value;
                          return s;
                        })
                      }
                      placeholder="CTA Button Text"
                      className="flex-1 px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm"
                    />
                    <select
                      value={draftStore.wardrobeBanner.targetSeason || 'all'}
                      onChange={(e) =>
                        mutateStore((s) => {
                          s.wardrobeBanner.targetSeason = e.target.value;
                          return s;
                        })
                      }
                      className="px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-xs"
                    >
                      <option value="all">All Seasons</option>
                      <option value="winter">Winter</option>
                      <option value="summer">Summer</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-stone-200 space-y-3">
                <h3 className="font-serif text-xl font-semibold text-stone-900">
                  Section Headings &amp; Copy
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { key: 'categoriesEyebrow', label: 'Categories Eyebrow' },
                    { key: 'categoriesTitle', label: 'Categories Heading' },
                    { key: 'bestSellersEyebrow', label: 'Best Sellers Eyebrow' },
                    { key: 'bestSellersTitle', label: 'Best Sellers Heading' },
                    { key: 'catalogEyebrow', label: 'Catalog Eyebrow' },
                    { key: 'catalogTitle', label: 'Catalog Heading' },
                  ].map((f) => (
                    <div key={f.key}>
                      <label className="block text-[10px] font-semibold uppercase tracking-wider text-stone-400 mb-1">
                        {f.label}
                      </label>
                      <input
                        type="text"
                        value={draftStore.sectionCopy?.[f.key] ?? ''}
                        onChange={(e) =>
                          mutateStore((s) => {
                            s.sectionCopy = { ...(s.sectionCopy || {}), [f.key]: e.target.value };
                            return s;
                          })
                        }
                        className="w-full px-3 py-1.5 rounded-lg border border-stone-200 bg-stone-50 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-stone-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-xl font-semibold text-stone-900">Trust Badges</h3>
                  <button
                    type="button"
                    onClick={() =>
                      mutateStore((s) => {
                        s.trustItems.push({
                          id: generateId('trust'),
                          title: 'New Guarantee',
                          description: 'Describe this customer benefit.',
                          icon: 'ShieldCheck',
                        });
                        return s;
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-stone-900 text-stone-50 text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Badge
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {draftStore.trustItems.map((t, i) => (
                    <div key={t.id} className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-2">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={t.title}
                          onChange={(e) =>
                            mutateStore((s) => {
                              s.trustItems[i].title = e.target.value;
                              return s;
                            })
                          }
                          className="flex-1 px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-xs font-semibold"
                        />
                        <select
                          value={t.icon || 'ShieldCheck'}
                          onChange={(e) =>
                            mutateStore((s) => {
                              s.trustItems[i].icon = e.target.value;
                              return s;
                            })
                          }
                          className="px-2 py-1.5 rounded-lg border border-stone-200 bg-white text-xs"
                        >
                          <option value="Truck">Truck</option>
                          <option value="RefreshCw">Exchange</option>
                          <option value="ShieldCheck">Shield</option>
                          <option value="Wallet">Wallet</option>
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            mutateStore((s) => {
                              s.trustItems = s.trustItems.filter((_, idx) => idx !== i);
                              return s;
                            })
                          }
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={t.description}
                        onChange={(e) =>
                          mutateStore((s) => {
                            s.trustItems[i].description = e.target.value;
                            return s;
                          })
                        }
                        className="w-full px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 8. SITE SECTIONS (Custom Editorial Sections) */}
          {activeNav === 'sections' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl font-semibold text-stone-900">Site Sections</h2>
                <button
                  type="button"
                  onClick={() =>
                    mutateStore((s) => {
                      s.customSections.push({
                        id: generateId('sec'),
                        eyebrow: 'Atelier Spotlight',
                        headline: 'Seasonal Craftsmanship',
                        body: 'Describe this editorial highlight.',
                        image: '/assets/media/banners/web_banner.jpg',
                        ctaText: 'Explore',
                        targetCategory: 'all',
                      });
                      return s;
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-stone-900 text-stone-50 text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Section
                </button>
              </div>
              <div className="space-y-3">
                {draftStore.customSections.map((sec, idx) => (
                  <div
                    key={sec.id}
                    className="p-4 rounded-xl border border-stone-200 bg-stone-50 space-y-2"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={sec.eyebrow || ''}
                        onChange={(e) =>
                          mutateStore((s) => {
                            s.customSections[idx].eyebrow = e.target.value;
                            return s;
                          })
                        }
                        placeholder="Eyebrow"
                        className="px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs"
                      />
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={sec.headline}
                          onChange={(e) =>
                            mutateStore((s) => {
                              s.customSections[idx].headline = e.target.value;
                              return s;
                            })
                          }
                          placeholder="Headline"
                          className="flex-1 px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            mutateStore((s) => {
                              s.customSections = s.customSections.filter((_, i) => i !== idx);
                              return s;
                            })
                          }
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <textarea
                      rows={2}
                      value={sec.body}
                      onChange={(e) =>
                        mutateStore((s) => {
                          s.customSections[idx].body = e.target.value;
                          return s;
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={sec.ctaText || ''}
                        onChange={(e) =>
                          mutateStore((s) => {
                            s.customSections[idx].ctaText = e.target.value;
                            return s;
                          })
                        }
                        placeholder="CTA Button Text"
                        className="px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs"
                      />
                      <input
                        type="text"
                        value={sec.targetCategory || 'all'}
                        onChange={(e) =>
                          mutateStore((s) => {
                            s.customSections[idx].targetCategory = e.target.value;
                            return s;
                          })
                        }
                        placeholder="Target Category (or all)"
                        className="px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs"
                      />
                    </div>
                    <ImageUploadField
                      value={sec.image}
                      onChange={(url) =>
                        mutateStore((s) => {
                          s.customSections[idx].image = url;
                          return s;
                        })
                      }
                      label="Upload Section Image"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 9 & 10. STORE COUPONS & PRODUCT COUPONS */}
          {(activeNav === 'store-coupons' || activeNav === 'product-coupons') && (
            <div className="space-y-6">
              <h2 className="font-serif text-2xl font-semibold text-stone-900">
                {activeNav === 'store-coupons' ? 'Store-Wide Coupons' : 'Product-Specific Coupons'}
              </h2>

              <div className="p-4 rounded-xl border border-stone-200 bg-stone-50 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={newCouponCode}
                    onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                    placeholder="Coupon Code (e.g. EID20)"
                    className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-sm uppercase"
                  />
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={newCouponPct}
                    onChange={(e) => setNewCouponPct(Number(e.target.value))}
                    placeholder="Discount %"
                    className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newCouponCode.trim()) return;
                      const scope = activeNav === 'product-coupons' ? 'specific' : 'global';
                      mutateStore((s) => {
                        s.coupons.push({
                          id: generateId('cpn'),
                          code: newCouponCode.trim().toUpperCase(),
                          discountPercent: Number(newCouponPct) || 10,
                          active: true,
                          scope,
                          productIds: scope === 'specific' ? newCouponProductIds : [],
                        });
                        return s;
                      });
                      setNewCouponCode('');
                      setNewCouponProductIds([]);
                    }}
                    className="px-4 py-2 rounded-xl bg-stone-900 text-stone-50 text-xs font-semibold uppercase tracking-wider"
                  >
                    Create Coupon
                  </button>
                </div>

                {activeNav === 'product-coupons' && (
                  <div className="max-h-36 overflow-y-auto bg-white border border-stone-200 rounded-xl p-2 grid grid-cols-1 sm:grid-cols-2 gap-1">
                    {draftStore.products.map((p) => (
                      <label key={p.id} className="flex items-center gap-2 text-xs text-stone-700 p-1">
                        <input
                          type="checkbox"
                          checked={newCouponProductIds.includes(p.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setNewCouponProductIds((prev) => [...prev, p.id]);
                            } else {
                              setNewCouponProductIds((prev) => prev.filter((id) => id !== p.id));
                            }
                          }}
                        />
                        <span className="truncate">{p.name}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                {(activeNav === 'store-coupons' ? storeCoupons : productCoupons).map((cpn) => (
                  <div
                    key={cpn.id}
                    className="p-4 rounded-xl border border-stone-200 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-mono font-bold text-base text-stone-900">{cpn.code}</p>
                      <p className="text-xs text-stone-500">
                        {cpn.discountPercent}% off •{' '}
                        {cpn.scope === 'specific'
                          ? `${cpn.productIds?.length || 0} products`
                          : 'Store-wide'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          mutateStore((s) => {
                            s.coupons = s.coupons.map((c) =>
                              c.id === cpn.id ? { ...c, active: !c.active } : c
                            );
                            return s;
                          })
                        }
                        className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                          cpn.active
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-stone-100 text-stone-500 border-stone-200'
                        }`}
                      >
                        {cpn.active ? 'Active' : 'Disabled'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          mutateStore((s) => {
                            s.coupons = s.coupons.filter((c) => c.id !== cpn.id);
                            return s;
                          })
                        }
                        className="p-1.5 text-stone-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 11. STORE & FOOTER */}
          {activeNav === 'store-footer' && (
            <div className="space-y-6">
              <h2 className="font-serif text-2xl font-semibold text-stone-900">
                Store Identity, Navbar &amp; Footer
              </h2>

              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Brand Logo
                </label>
                <div className="max-w-xs">
                  <ImageUploadField
                    value={draftStore.settings.logoUrl || '/assets/media/stylqo-logo.png'}
                    onChange={(url) =>
                      mutateStore((s) => {
                        s.settings.logoUrl = url;
                        return s;
                      })
                    }
                    label="Upload Logo"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { key: 'brandName', label: 'Brand Name' },
                  { key: 'brandTagline', label: 'Tagline' },
                  { key: 'announcementText', label: 'Top Announcement Bar Text', span: true },
                  { key: 'location', label: 'Location' },
                  { key: 'phone', label: 'Phone' },
                  { key: 'whatsapp', label: 'WhatsApp' },
                  { key: 'email', label: 'Email' },
                  { key: 'facebookUrl', label: 'Facebook URL' },
                  { key: 'instagramUrl', label: 'Instagram URL' },
                  { key: 'youtubeUrl', label: 'YouTube URL' },
                  { key: 'copyrightText', label: 'Copyright Text' },
                  { key: 'footerNote', label: 'Footer Payment Note', span: true },
                ].map((f) => (
                  <div key={f.key} className={f.span ? 'sm:col-span-2' : ''}>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                      {f.label}
                    </label>
                    <input
                      type="text"
                      value={draftStore.settings[f.key] ?? ''}
                      onChange={(e) =>
                        mutateStore((s) => {
                          s.settings[f.key] = e.target.value;
                          return s;
                        })
                      }
                      className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm"
                    />
                  </div>
                ))}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Brand Description
                  </label>
                  <textarea
                    rows={3}
                    value={draftStore.settings.brandDescription ?? ''}
                    onChange={(e) =>
                      mutateStore((s) => {
                        s.settings.brandDescription = e.target.value;
                        return s;
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm"
                  />
                </div>
              </div>

              {/* Navbar Links Manager */}
              <div className="pt-4 border-t border-stone-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-xl font-semibold text-stone-900">
                    Navigation Links
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      mutateStore((s) => {
                        s.navLinks = [
                          ...(s.navLinks || []),
                          {
                            id: generateId('nav'),
                            label: 'New Link',
                            type: 'filter',
                            season: 'all',
                            audience: 'all',
                            route: '/',
                          },
                        ];
                        return s;
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-stone-900 text-stone-50 text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Nav Link
                  </button>
                </div>

                <div className="space-y-2">
                  {(draftStore.navLinks || []).map((nav, idx) => (
                    <div
                      key={nav.id}
                      className="p-3 rounded-xl border border-stone-200 bg-stone-50 grid grid-cols-2 sm:grid-cols-5 gap-2 items-center"
                    >
                      <input
                        type="text"
                        value={nav.label}
                        onChange={(e) =>
                          mutateStore((s) => {
                            s.navLinks[idx].label = e.target.value;
                            return s;
                          })
                        }
                        placeholder="Label"
                        className="px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-xs font-semibold"
                      />
                      <select
                        value={nav.type}
                        onChange={(e) =>
                          mutateStore((s) => {
                            s.navLinks[idx].type = e.target.value;
                            return s;
                          })
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-xs"
                      >
                        <option value="filter">Catalog Filter</option>
                        <option value="route">Page Route</option>
                      </select>
                      {nav.type === 'route' ? (
                        <input
                          type="text"
                          value={nav.route || '/'}
                          onChange={(e) =>
                            mutateStore((s) => {
                              s.navLinks[idx].route = e.target.value;
                              return s;
                            })
                          }
                          placeholder="/orders"
                          className="col-span-2 px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-xs"
                        />
                      ) : (
                        <>
                          <select
                            value={nav.season || 'all'}
                            onChange={(e) =>
                              mutateStore((s) => {
                                s.navLinks[idx].season = e.target.value;
                                return s;
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-xs"
                          >
                            <option value="all">Season: All</option>
                            <option value="winter">Winter</option>
                            <option value="summer">Summer</option>
                          </select>
                          <select
                            value={nav.audience || 'all'}
                            onChange={(e) =>
                              mutateStore((s) => {
                                s.navLinks[idx].audience = e.target.value;
                                return s;
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-xs"
                          >
                            <option value="all">Audience: All</option>
                            <option value="men">Men</option>
                            <option value="women">Women</option>
                            <option value="kids">Kids</option>
                          </select>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          mutateStore((s) => {
                            s.navLinks = s.navLinks.filter((_, i) => i !== idx);
                            return s;
                          })
                        }
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg justify-self-end"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 12. DELIVERY & PROMO */}
          {activeNav === 'delivery' && (
            <div className="space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-stone-900">
                Delivery Charges
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Inside Dhaka Charge (৳)
                  </label>
                  <input
                    type="number"
                    value={draftStore.settings.insideDhakaCharge ?? 70}
                    onChange={(e) =>
                      mutateStore((s) => {
                        s.settings.insideDhakaCharge = Number(e.target.value);
                        return s;
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Outside Dhaka Charge (৳)
                  </label>
                  <input
                    type="number"
                    value={draftStore.settings.outsideDhakaCharge ?? 130}
                    onChange={(e) =>
                      mutateStore((s) => {
                        s.settings.outsideDhakaCharge = Number(e.target.value);
                        return s;
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 13. PAYMENTS (COD & Manual Mobile Banking ONLY) */}
          {activeNav === 'payments' && (
            <div className="space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-stone-900">
                Manual Payment Numbers
              </h2>
              <p className="text-xs text-stone-500">
                Cash on Delivery (COD) is enabled by default. Customers can also send money manually
                via bKash or Nagad and submit their TrxID for verification.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    bKash Personal / Send Money Number
                  </label>
                  <input
                    type="text"
                    value={draftStore.settings.bkashNumber ?? ''}
                    onChange={(e) =>
                      mutateStore((s) => {
                        s.settings.bkashNumber = e.target.value;
                        return s;
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Nagad Personal / Send Money Number
                  </label>
                  <input
                    type="text"
                    value={draftStore.settings.nagadNumber ?? ''}
                    onChange={(e) =>
                      mutateStore((s) => {
                        s.settings.nagadNumber = e.target.value;
                        return s;
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 14. ADMIN ACCESS */}
          {activeNav === 'access' && (
            <div className="space-y-6 max-w-xl">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl font-semibold text-stone-900">Admin Access</h2>
                <button
                  type="button"
                  onClick={async () => {
                    await signOutCustomer();
                    navigate('/');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-stone-200 text-xs font-medium text-red-700 hover:border-red-300"
                >
                  <LogOut className="w-3.5 h-3.5" /> Sign Out
                </button>
              </div>

              <div className="p-5 rounded-xl border border-stone-200 bg-stone-50 space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-stone-500">Primary Owner (Permanent)</span>
                  <span className="font-mono font-semibold text-stone-900">{ADMIN_EMAIL}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">Signed-in Account</span>
                  <span className="font-medium text-emerald-700">{customer?.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">Firebase Database</span>
                  <span
                    className={`font-semibold ${
                      isFirebaseConfigured ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {isFirebaseConfigured ? 'Connected (Firestore Live)' : 'Not configured (.env needed)'}
                  </span>
                </div>
              </div>

              {/* Grant / Revoke Additional Admins */}
              <div className="space-y-4 pt-2 border-t border-stone-200">
                <div>
                  <h3 className="font-serif text-xl font-semibold text-stone-900">
                    Additional Admins
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {isOwner
                      ? 'Add Google email addresses to grant them Admin Dashboard access (remember to click Save Changes).'
                      : 'Only the Primary Owner can add or remove additional admins.'}
                  </p>
                </div>

                {isOwner && (
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={newAdminEmail}
                      onChange={(e) => setNewAdminEmail(e.target.value)}
                      placeholder="Enter Google email (e.g. partner@gmail.com)"
                      className="flex-1 px-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm focus:outline-none focus:border-stone-900"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const email = newAdminEmail.trim().toLowerCase();
                        if (!email || !email.includes('@')) {
                          showToast('Enter a valid email address', 'error');
                          return;
                        }
                        if (email === ADMIN_EMAIL.toLowerCase()) {
                          showToast('Owner already has permanent access');
                          return;
                        }
                        const current = draftStore.adminEmails || [];
                        if (current.some((e) => e.toLowerCase() === email)) {
                          showToast('This email already has admin access');
                          return;
                        }
                        mutateStore((s) => {
                          s.adminEmails = [...(s.adminEmails || []), email];
                          s.revokedDefaultAdmins = (s.revokedDefaultAdmins || []).filter(
                            (e) => e.toLowerCase() !== email
                          );
                          return s;
                        });
                        setNewAdminEmail('');
                      }}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-stone-900 text-stone-50 text-xs font-semibold uppercase tracking-wider hover:bg-stone-800"
                    >
                      <Plus className="w-4 h-4" /> Add Admin
                    </button>
                  </div>
                )}

                {(draftStore.adminEmails || []).length === 0 ? (
                  <p className="text-xs text-stone-400 italic">
                    No additional admins added yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {(draftStore.adminEmails || []).map((email) => (
                      <div
                        key={email}
                        className="flex items-center justify-between px-4 py-3 rounded-xl border border-stone-200 bg-white"
                      >
                        <span className="font-mono text-xs font-medium text-stone-800">
                          {email}
                        </span>
                        {isOwner && (
                          <button
                            type="button"
                            onClick={() =>
                              mutateStore((s) => {
                                const low = email.toLowerCase();
                                s.adminEmails = (s.adminEmails || []).filter(
                                  (e) => e.toLowerCase() !== low
                                );
                                s.revokedDefaultAdmins = Array.from(
                                  new Set([...(s.revokedDefaultAdmins || []), low])
                                );
                                return s;
                              })
                            }
                            className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-800"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Remove
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* INVOICE MODAL */}
      {invoiceOrder && (
        <div className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-stone-200 rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-stone-400">Invoice</p>
                <h3 className="font-serif text-2xl font-semibold text-stone-900">
                  {invoiceOrder.id}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInvoiceOrder(null)}
                className="p-2 rounded-full hover:bg-stone-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs space-y-1 text-stone-600">
              <p>
                <strong className="text-stone-900">Customer:</strong> {invoiceOrder.customerName} (
                {invoiceOrder.customerPhone})
              </p>
              <p>
                <strong className="text-stone-900">Address:</strong> {invoiceOrder.shippingAddress}
              </p>
              <p>
                <strong className="text-stone-900">Payment:</strong> {invoiceOrder.paymentMethod}
                {invoiceOrder.trxId ? ` • TrxID: ${invoiceOrder.trxId}` : ''}
              </p>
            </div>

            <div className="border-t border-b border-stone-200 py-3 space-y-2 text-xs">
              {(invoiceOrder.items || []).map((item, i) => (
                <div key={i} className="flex justify-between">
                  <span>
                    {item.name} ({item.size}, {item.color}) × {item.quantity}
                  </span>
                  <span className="font-semibold">{formatBDT(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-baseline text-sm font-semibold">
              <span>Total Payable</span>
              <span className="font-sans tabular-nums text-xl font-bold">{formatBDT(invoiceOrder.total)}</span>
            </div>
          </div>
        </div>
      )}

      {/* PRODUCT EDITOR MODAL */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-stone-200 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-stone-200 pb-4">
              <h3 className="font-serif text-2xl font-semibold text-stone-900">
                {editingProduct.name ? 'Edit Product' : 'New Product'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-2 rounded-full hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={saveProductFromModal} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase text-stone-500 mb-1">
                    Product Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.name}
                    onChange={(e) =>
                      setEditingProduct((p) => ({ ...p, name: e.target.value }))
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-stone-500 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.category}
                    onChange={(e) =>
                      setEditingProduct((p) => ({ ...p, category: e.target.value }))
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-stone-500 mb-1">
                    Audience
                  </label>
                  <select
                    value={editingProduct.audience}
                    onChange={(e) =>
                      setEditingProduct((p) => ({ ...p, audience: e.target.value }))
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm"
                  >
                    <option value="men">Men</option>
                    <option value="women">Women</option>
                    <option value="kids">Kids</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-stone-500 mb-1">
                    Season
                  </label>
                  <select
                    value={editingProduct.season}
                    onChange={(e) =>
                      setEditingProduct((p) => ({ ...p, season: e.target.value }))
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm"
                  >
                    <option value="all">All Seasons</option>
                    <option value="winter">Winter</option>
                    <option value="summer">Summer</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-stone-500 mb-1">
                    Badge
                  </label>
                  <input
                    type="text"
                    value={editingProduct.badge || ''}
                    onChange={(e) =>
                      setEditingProduct((p) => ({ ...p, badge: e.target.value }))
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-stone-500 mb-1">
                    Price (৳)
                  </label>
                  <input
                    type="number"
                    required
                    value={editingProduct.price}
                    onChange={(e) =>
                      setEditingProduct((p) => ({ ...p, price: Number(e.target.value) }))
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-stone-500 mb-1">
                    Original Price (৳)
                  </label>
                  <input
                    type="number"
                    value={editingProduct.originalPrice || 0}
                    onChange={(e) =>
                      setEditingProduct((p) => ({
                        ...p,
                        originalPrice: Number(e.target.value),
                      }))
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-stone-500 mb-1">
                    Fabric
                  </label>
                  <input
                    type="text"
                    value={editingProduct.fabric || ''}
                    onChange={(e) =>
                      setEditingProduct((p) => ({ ...p, fabric: e.target.value }))
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-stone-500 mb-1">
                    Fit
                  </label>
                  <input
                    type="text"
                    value={editingProduct.fit || ''}
                    onChange={(e) =>
                      setEditingProduct((p) => ({ ...p, fit: e.target.value }))
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-stone-500 mb-1">
                    SKU
                  </label>
                  <input
                    type="text"
                    value={editingProduct.sku || ''}
                    onChange={(e) =>
                      setEditingProduct((p) => ({ ...p, sku: e.target.value }))
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm font-mono"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-stone-500 mb-1">
                      Rating
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      max="5"
                      value={editingProduct.rating ?? 4.8}
                      onChange={(e) =>
                        setEditingProduct((p) => ({ ...p, rating: Number(e.target.value) }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-stone-500 mb-1">
                      Reviews
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={editingProduct.reviewCount ?? 1}
                      onChange={(e) =>
                        setEditingProduct((p) => ({
                          ...p,
                          reviewCount: Number(e.target.value),
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Colors Manager */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold uppercase text-stone-500">
                    Color Swatches
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingProduct((p) => ({
                        ...p,
                        colors: [...(p.colors || []), { name: 'New Color', hex: '#292524' }],
                      }))
                    }
                    className="text-xs font-semibold text-stone-800 hover:underline"
                  >
                    + Add Color
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(editingProduct.colors || []).map((c, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-stone-200 bg-stone-50"
                    >
                      <input
                        type="color"
                        value={c.hex || '#292524'}
                        onChange={(e) =>
                          setEditingProduct((p) => ({
                            ...p,
                            colors: p.colors.map((item, i) =>
                              i === idx ? { ...item, hex: e.target.value } : item
                            ),
                          }))
                        }
                        className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                      />
                      <input
                        type="text"
                        value={c.name}
                        onChange={(e) =>
                          setEditingProduct((p) => ({
                            ...p,
                            colors: p.colors.map((item, i) =>
                              i === idx ? { ...item, name: e.target.value } : item
                            ),
                          }))
                        }
                        className="w-24 text-xs bg-transparent focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEditingProduct((p) => ({
                            ...p,
                            colors: p.colors.filter((_, i) => i !== idx),
                          }))
                        }
                        className="text-stone-400 hover:text-red-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-semibold uppercase text-stone-500">
                    Stock by Size (Toggle Available / Set Qty)
                  </label>
                  <span className="text-[11px] text-stone-400">
                    Click badge to toggle In Stock / Out
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {ALL_SIZES.map((sz) => {
                    const qty = Number(editingProduct.sizes?.[sz] ?? 0);
                    const inStock = qty > 0;
                    return (
                      <div
                        key={sz}
                        className={`p-2 rounded-xl border text-center space-y-1.5 ${
                          inStock
                            ? 'border-emerald-200 bg-emerald-50/40'
                            : 'border-stone-200 bg-stone-50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setEditingProduct((p) => ({
                              ...p,
                              sizes: { ...p.sizes, [sz]: inStock ? 0 : 10 },
                            }))
                          }
                          className={`w-full py-1 rounded-md text-[11px] font-bold transition-colors ${
                            inStock
                              ? 'bg-emerald-700 text-white'
                              : 'bg-stone-200 text-stone-500'
                          }`}
                        >
                          {sz} {inStock ? '✓' : '×'}
                        </button>
                        <input
                          type="number"
                          min={0}
                          value={qty}
                          onChange={(e) =>
                            setEditingProduct((p) => ({
                              ...p,
                              sizes: { ...p.sizes, [sz]: Math.max(0, Number(e.target.value)) },
                            }))
                          }
                          className="w-full px-2 py-1 rounded-lg border border-stone-200 bg-white text-xs text-center"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase text-stone-500">
                  Product Images
                </label>
                <div className="flex flex-wrap gap-2">
                  {(editingProduct.images || []).map((img, i) => (
                    <div
                      key={i}
                      className="relative w-16 h-20 rounded-lg overflow-hidden border border-stone-200"
                    >
                      <img src={img} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          setEditingProduct((p) => ({
                            ...p,
                            images: p.images.filter((_, idx) => idx !== i),
                          }))
                        }
                        className="absolute top-0.5 right-0.5 bg-stone-900/80 text-white rounded-full p-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}

                  <label className="w-24 h-20 rounded-lg border-2 border-dashed border-stone-300 bg-stone-50 flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-stone-600 cursor-pointer hover:border-stone-900 hover:text-stone-900 transition-colors">
                    <Upload className="w-4 h-4" />
                    <span>{uploadingImg ? 'Uploading...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleProductImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-stone-500 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editingProduct.description || ''}
                  onChange={(e) =>
                    setEditingProduct((p) => ({ ...p, description: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-800">
                <input
                  type="checkbox"
                  checked={Boolean(editingProduct.bestSeller)}
                  onChange={(e) =>
                    setEditingProduct((p) => ({ ...p, bestSeller: e.target.checked }))
                  }
                />
                Feature in Best Sellers Showcase
              </label>

              <div className="pt-3 border-t border-stone-200 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-5 py-2.5 rounded-full border border-stone-300 text-xs font-semibold text-stone-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-stone-900 text-stone-50 text-xs font-semibold uppercase tracking-wider"
                >
                  <Check className="w-4 h-4" /> Apply to Draft
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
