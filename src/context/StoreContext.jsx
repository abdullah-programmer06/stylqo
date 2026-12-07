import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { DEFAULT_STORE } from '../data/defaultStore';
import {
  fetchStore,
  saveStoreToBackend,
  fetchOrders,
  saveOrderToBackend,
  getCachedStore,
  getCachedOrders,
  setCachedStore,
  setCachedOrders,
} from '../lib/api';
import {
  isFirebaseConfigured,
  isAdminEmail,
  isOwnerEmail,
  loginWithGoogle,
  loginWithEmail,
  registerWithEmail,
  logoutFirebase,
  subscribeAuth,
  subscribeStoreFirestore,
  subscribeOrdersFirestore,
} from '../lib/firebase';

const StoreContext = createContext(null);

const CART_KEY = 'stylqo_cart_v2';
const WISHLIST_KEY = 'stylqo_wishlist_v2';
const CUSTOMER_KEY = 'stylqo_customer_v2';
const USERS_KEY = 'stylqo_users_v2';

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function mergeWithDefaultStore(data) {
  if (!data || typeof data !== 'object') return DEFAULT_STORE;
  const revoked = (data.revokedDefaultAdmins || []).map((e) => String(e).toLowerCase());
  const savedAdmins = Array.isArray(data.adminEmails) ? data.adminEmails : [];
  const mergedAdmins = [...savedAdmins];
  for (const defEmail of DEFAULT_STORE.adminEmails || []) {
    const low = defEmail.toLowerCase();
    if (!revoked.includes(low) && !mergedAdmins.some((e) => String(e).toLowerCase() === low)) {
      mergedAdmins.push(defEmail);
    }
  }
  return {
    ...DEFAULT_STORE,
    ...data,
    adminEmails: mergedAdmins,
    revokedDefaultAdmins: data.revokedDefaultAdmins || [],
    settings: { ...DEFAULT_STORE.settings, ...(data.settings || {}) },
    sectionVisibility: { ...DEFAULT_STORE.sectionVisibility, ...(data.sectionVisibility || {}) },
    sectionCopy: { ...DEFAULT_STORE.sectionCopy, ...(data.sectionCopy || {}) },
    catalogFilterVisibility: {
      ...DEFAULT_STORE.catalogFilterVisibility,
      ...(data.catalogFilterVisibility || {}),
    },
  };
}

export function StoreProvider({ children }) {
  const [store, setStore] = useState(() => mergeWithDefaultStore(getCachedStore(DEFAULT_STORE)));
  const [orders, setOrders] = useState(() => getCachedOrders());
  const [cart, setCart] = useState(() => readJson(CART_KEY, []));
  const [wishlist, setWishlist] = useState(() => readJson(WISHLIST_KEY, []));
  const [customer, setCustomer] = useState(() => readJson(CUSTOMER_KEY, null));
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [path, setPath] = useState(() => window.location.pathname || '/');
  const [isSyncing, setIsSyncing] = useState(true);

  // Catalog filter state
  const [filters, setFilters] = useState({
    search: '',
    season: 'all',
    category: 'all',
    audience: 'all',
    size: 'all',
    wishlistOnly: false,
    sort: 'featured',
  });

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 2800 ? null : prev));
    }, 3000);
  }, []);

  // Sync store & orders on mount + real-time Firestore listeners
  useEffect(() => {
    let active = true;
    (async () => {
      const [storeRes, ordersRes] = await Promise.all([
        fetchStore(DEFAULT_STORE),
        fetchOrders(),
      ]);
      if (!active) return;
      if (storeRes.data) setStore(mergeWithDefaultStore(storeRes.data));
      if (Array.isArray(ordersRes.data)) setOrders(ordersRes.data);
      setIsSyncing(false);
    })();

    const unsubStore = subscribeStoreFirestore((data) => {
      if (data && data.products) {
        const merged = mergeWithDefaultStore(data);
        setStore(merged);
        setCachedStore(merged);
      }
    });
    const unsubOrders = subscribeOrdersFirestore((list) => {
      if (Array.isArray(list)) {
        setOrders(list);
        setCachedOrders(list);
      }
    });

    return () => {
      active = false;
      unsubStore();
      unsubOrders();
    };
  }, []);

  // Sync Firebase Auth user into customer state
  useEffect(() => {
    if (!isFirebaseConfigured) return undefined;
    return subscribeAuth((fbUser) => {
      if (fbUser) {
        setCustomer((prev) => ({
          id: fbUser.uid,
          name: fbUser.displayName || prev?.name || fbUser.email?.split('@')[0] || 'Customer',
          email: fbUser.email || '',
          phone: prev?.phone || fbUser.phoneNumber || '',
          address: prev?.address || '',
          photoURL: fbUser.photoURL || '',
          provider: fbUser.providerData?.[0]?.providerId || 'firebase',
        }));
      }
    });
  }, []);

  // Persist cart, wishlist, customer locally
  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    if (customer) localStorage.setItem(CUSTOMER_KEY, JSON.stringify(customer));
    else localStorage.removeItem(CUSTOMER_KEY);
  }, [customer]);

  // Browser navigation
  useEffect(() => {
    const onPop = () => setPath(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((to) => {
    if (to !== window.location.pathname) {
      window.history.pushState({}, '', to);
      setPath(to);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const applyCatalogFilterAndScroll = useCallback((partial) => {
    setFilters((prev) => ({ ...prev, ...partial }));
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
      setPath('/');
    }
    setTimeout(() => {
      const el = document.getElementById('catalog-section');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  }, []);

  // Cart operations
  const addToCart = useCallback((product, { color, size, quantity = 1, openDrawer = true }) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (item) => item.productId === product.id && item.color === color && item.size === size
      );
      if (idx >= 0) {
        return prev.map((item, i) =>
          i === idx ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          slug: product.slug,
          name: product.name,
          price: product.price,
          image: product.images?.[0] || '/assets/media/stylqo-logo.png',
          color,
          size,
          quantity,
        },
      ];
    });
    if (openDrawer) {
      setIsCartOpen(true);
      showToast(`${product.name} added to bag`);
    }
  }, [showToast]);

  const updateCartQty = useCallback((index, delta) => {
    setCart((prev) =>
      prev
        .map((item, i) => (i === index ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((index) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  // Wishlist
  const toggleWishlist = useCallback((productId) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist');
      return next;
    });
  }, [showToast]);

  // Customer & Google Auth
  const signInWithGoogle = useCallback(async () => {
    try {
      const fbUser = await loginWithGoogle();
      const userObj = {
        id: fbUser.uid,
        name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Customer',
        email: fbUser.email || '',
        phone: fbUser.phoneNumber || '',
        address: '',
        photoURL: fbUser.photoURL || '',
        provider: 'google.com',
      };
      setCustomer(userObj);
      showToast(`Signed in as ${userObj.name}`);
      return { ok: true, user: userObj };
    } catch (err) {
      return { ok: false, error: err?.message || 'Google sign-in failed.' };
    }
  }, [showToast]);

  const signUpCustomer = useCallback(async ({ name, email, phone, password, address = '' }) => {
    if (isFirebaseConfigured) {
      try {
        const fbUser = await registerWithEmail({ name, email, password });
        const safeUser = {
          id: fbUser.uid,
          name: name.trim(),
          email: fbUser.email || email.trim().toLowerCase(),
          phone: phone.trim(),
          address: address.trim(),
          provider: 'password',
        };
        setCustomer(safeUser);
        showToast(`Welcome, ${safeUser.name}`);
        return { ok: true, user: safeUser };
      } catch (err) {
        return { ok: false, error: err?.message || 'Registration failed.' };
      }
    }

    const users = readJson(USERS_KEY, []);
    const exists = users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (exists) {
      return { ok: false, error: 'An account with this email already exists.' };
    }
    const newUser = {
      id: `cust_${Date.now()}`,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      address: address.trim(),
      password,
      createdAt: new Date().toISOString(),
    };
    localStorage.setItem(USERS_KEY, JSON.stringify([...users, newUser]));
    const { password: _, ...safeUser } = newUser;
    setCustomer(safeUser);
    showToast(`Welcome, ${safeUser.name}`);
    return { ok: true, user: safeUser };
  }, [showToast]);

  const signInCustomer = useCallback(async ({ email, password }) => {
    if (isFirebaseConfigured) {
      try {
        const fbUser = await loginWithEmail(email, password);
        const safeUser = {
          id: fbUser.uid,
          name: fbUser.displayName || email.split('@')[0],
          email: fbUser.email || email,
          phone: '',
          address: '',
          provider: 'password',
        };
        setCustomer(safeUser);
        showToast(`Signed in as ${safeUser.name}`);
        return { ok: true, user: safeUser };
      } catch (err) {
        return { ok: false, error: err?.message || 'Invalid email or password.' };
      }
    }

    const users = readJson(USERS_KEY, []);
    const found = users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
    );
    if (!found) {
      return { ok: false, error: 'Invalid email or password.' };
    }
    const { password: _, ...safeUser } = found;
    setCustomer(safeUser);
    showToast(`Signed in as ${safeUser.name}`);
    return { ok: true, user: safeUser };
  }, [showToast]);

  const updateCustomerProfile = useCallback((updates) => {
    setCustomer((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...updates };
      const users = readJson(USERS_KEY, []);
      const nextUsers = users.map((u) => (u.id === updated.id ? { ...u, ...updates } : u));
      localStorage.setItem(USERS_KEY, JSON.stringify(nextUsers));
      return updated;
    });
    showToast('Profile updated');
  }, [showToast]);

  const signOutCustomer = useCallback(async () => {
    await logoutFirebase();
    setCustomer(null);
    showToast('Signed out');
  }, [showToast]);

  // Admin Store & Order sync
  const saveStore = useCallback(async (nextStore) => {
    setStore(nextStore);
    const res = await saveStoreToBackend(nextStore);
    if (res.error) {
      showToast(`Sync warning: ${res.error}`, 'error');
    } else {
      showToast(res.remote ? 'Changes published to live store' : 'Saved locally (offline mode)');
    }
    return res;
  }, [showToast]);

  const resetStoreToDefault = useCallback(async () => {
    setStore(DEFAULT_STORE);
    setCachedStore(DEFAULT_STORE);
    const res = await saveStoreToBackend(DEFAULT_STORE);
    showToast('Store reset to defaults');
    return res;
  }, [showToast]);

  const placeOrder = useCallback(async (order) => {
    setOrders((prev) => [order, ...prev]);
    const res = await saveOrderToBackend(order);
    clearCart();
    return res;
  }, [clearCart]);

  const updateOrderStatus = useCallback(async (orderId, nextStatus) => {
    let targetOrder = null;
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          targetOrder = { ...o, status: nextStatus, updatedAt: new Date().toISOString() };
          return targetOrder;
        }
        return o;
      })
    );
    if (targetOrder) {
      await saveOrderToBackend(targetOrder);
      showToast(`Order ${orderId} marked ${nextStatus}`);
    }
  }, [showToast]);

  const saveAllOrders = useCallback(async (nextOrders) => {
    setOrders(nextOrders);
    await saveOrderToBackend(nextOrders);
    showToast('Orders synced');
  }, [showToast]);

  const refreshOrders = useCallback(async () => {
    const res = await fetchOrders();
    if (Array.isArray(res.data)) setOrders(res.data);
  }, []);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const isAdmin = isAdminEmail(customer?.email, store?.adminEmails);
  const isOwner = isOwnerEmail(customer?.email);

  return (
    <StoreContext.Provider
      value={{
        store,
        orders,
        cart,
        cartCount,
        cartSubtotal,
        wishlist,
        customer,
        isAdmin,
        isOwner,
        isCartOpen,
        setIsCartOpen,
        toast,
        showToast,
        path,
        navigate,
        filters,
        setFilters,
        applyCatalogFilterAndScroll,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        toggleWishlist,
        signInWithGoogle,
        signUpCustomer,
        signInCustomer,
        updateCustomerProfile,
        signOutCustomer,
        saveStore,
        resetStoreToDefault,
        placeOrder,
        updateOrderStatus,
        saveAllOrders,
        refreshOrders,
        isSyncing,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
