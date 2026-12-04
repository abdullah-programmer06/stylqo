import {
  isFirebaseConfigured,
  fetchStoreFromFirestore,
  saveStoreToFirestore,
  fetchOrdersFromFirestore,
  saveOrderToFirestore,
  saveAllOrdersToFirestore,
} from './firebase';

const STORE_CACHE_KEY = 'stylqo_store_v2';
const ORDERS_CACHE_KEY = 'stylqo_orders_v2';

export function getCachedStore(fallback) {
  try {
    const raw = localStorage.getItem(STORE_CACHE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return fallback;
}

export function setCachedStore(storeData) {
  try {
    localStorage.setItem(STORE_CACHE_KEY, JSON.stringify(storeData));
  } catch {}
}

export function getCachedOrders() {
  try {
    const raw = localStorage.getItem(ORDERS_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {}
  return [];
}

export function setCachedOrders(orders) {
  try {
    localStorage.setItem(ORDERS_CACHE_KEY, JSON.stringify(orders));
  } catch {}
}

export async function fetchStore(defaultStore) {
  if (isFirebaseConfigured) {
    try {
      const fbStore = await fetchStoreFromFirestore();
      if (fbStore && fbStore.products) {
        setCachedStore(fbStore);
        return { data: fbStore, synced: true, source: 'firebase' };
      }
    } catch {}
  }

  try {
    const res = await fetch('/api/get-store', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data && !data.empty && data.products) {
        setCachedStore(data);
        return { data, synced: true, source: 'netlify' };
      }
    }
  } catch {}
  return { data: getCachedStore(defaultStore), synced: false, source: 'local' };
}

export async function saveStoreToBackend(storeData) {
  setCachedStore(storeData);
  let remote = false;

  if (isFirebaseConfigured) {
    try {
      await saveStoreToFirestore(storeData);
      remote = true;
    } catch {}
  }

  try {
    const res = await fetch('/api/save-store', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(storeData),
    });
    if (res.ok) remote = true;
  } catch {}

  return { ok: true, remote };
}

export async function fetchOrders() {
  if (isFirebaseConfigured) {
    try {
      const fbOrders = await fetchOrdersFromFirestore();
      if (Array.isArray(fbOrders)) {
        setCachedOrders(fbOrders);
        return { data: fbOrders, synced: true, source: 'firebase' };
      }
    } catch {}
  }

  try {
    const res = await fetch('/api/get-orders', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      const arr = Array.isArray(data) ? data : [];
      setCachedOrders(arr);
      return { data: arr, synced: true, source: 'netlify' };
    }
  } catch {}
  return { data: getCachedOrders(), synced: false, source: 'local' };
}

export async function saveOrderToBackend(orderOrOrders) {
  const current = getCachedOrders();
  if (Array.isArray(orderOrOrders)) {
    setCachedOrders(orderOrOrders);
  } else if (orderOrOrders && orderOrOrders.id) {
    const idx = current.findIndex((o) => o.id === orderOrOrders.id);
    const next = idx >= 0
      ? current.map((o, i) => (i === idx ? orderOrOrders : o))
      : [orderOrOrders, ...current];
    setCachedOrders(next);
  }

  let remote = false;
  if (isFirebaseConfigured) {
    try {
      if (Array.isArray(orderOrOrders)) {
        await saveAllOrdersToFirestore(orderOrOrders);
      } else {
        await saveOrderToFirestore(orderOrOrders);
      }
      remote = true;
    } catch {}
  }

  try {
    const res = await fetch('/api/save-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderOrOrders),
    });
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json.orders)) {
        setCachedOrders(json.orders);
      }
      remote = true;
    }
  } catch {}

  return { ok: true, remote };
}

export async function uploadImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUri = String(reader.result || '');
      try {
        const res = await fetch('/api/upload-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: file.name, data: dataUri }),
        });
        if (res.ok) {
          const json = await res.json();
          if (json?.url) {
            resolve(json.url);
            return;
          }
        }
      } catch {}
      resolve(dataUri);
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}
