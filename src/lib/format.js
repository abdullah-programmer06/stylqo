export function formatBDT(amount) {
  const num = Number(amount) || 0;
  return `৳${num.toLocaleString('en-BD')}`;
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function calcDiscountPercent(price, originalPrice) {
  const p = Number(price) || 0;
  const orig = Number(originalPrice) || 0;
  if (!orig || orig <= p) return 0;
  return Math.round(((orig - p) / orig) * 100);
}

export function generateId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
