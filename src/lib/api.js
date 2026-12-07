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
    } catch (err) {
      console.warn('Firestore fetchStore failed:', err);
    }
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
  let firebaseError = null;

  if (isFirebaseConfigured) {
    try {
      await saveStoreToFirestore(storeData);
      remote = true;
    } catch (err) {
      firebaseError = err?.message || 'Firestore write failed';
      console.error('Firestore saveStore failed:', err);
    }
  }

  try {
    const res = await fetch('/api/save-store', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(storeData),
    });
    if (res.ok) remote = true;
  } catch {}

  return { ok: true, remote, error: firebaseError };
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
    } catch (err) {
      console.error('Firestore saveOrder failed:', err);
    }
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

function compressImageFile(file, maxWidth = 1000, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const rawDataUri = String(reader.result || '');
      const img = new Image();
      img.onerror = () => resolve(rawDataUri);
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/webp', quality);
          // Fallback to jpeg if webp isn't supported
          const finalUri = compressed.startsWith('data:image/webp')
            ? compressed
            : canvas.toDataURL('image/jpeg', quality);
          resolve(finalUri.length < rawDataUri.length ? finalUri : rawDataUri);
        } catch {
          resolve(rawDataUri);
        }
      };
      img.src = rawDataUri;
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadImageFile(file) {
  const compressedDataUri = await compressImageFile(file, 1000, 0.78);
  const baseName = file.name.replace(/\.[^.]+$/, '') + '.webp';

  try {
    const res = await fetch('/api/upload-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: baseName, data: compressedDataUri }),
    });
    if (res.ok) {
      const json = await res.json();
      if (json?.url) {
        return json.url;
      }
    }
  } catch {}

  // Compressed data URI fallback (~35-70KB) fits cleanly in Firestore & localStorage
  return compressedDataUri;
}
