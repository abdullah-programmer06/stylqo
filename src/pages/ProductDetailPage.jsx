import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Heart, ShoppingBag, Star, Check, Ruler, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ALL_SIZES, calcDiscountPercent, formatBDT } from '../lib/format';
import ProductCard from '../components/ProductCard';

export default function ProductDetailPage({ slug }) {
  const { store, wishlist, toggleWishlist, addToCart, navigate } = useStore();

  const product = store.products.find((p) => p.slug === slug || p.id === slug);

  const [selectedImg, setSelectedImg] = useState(0);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');

  useEffect(() => {
    if (!product) return;
    setSelectedImg(0);
    setSelectedColor(product.colors?.[0]?.name || 'Standard');
    const firstAvailableSize = ALL_SIZES.find((sz) => Number(product.sizes?.[sz] || 0) > 0) || 'M';
    setSelectedSize(firstAvailableSize);
  }, [product?.id]);

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-4xl font-semibold text-stone-900">Product Not Found</h1>
        <p className="text-sm text-stone-500">
          This piece may have been moved or removed from the catalog.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 px-6 py-3 bg-stone-900 text-stone-50 rounded-full text-xs uppercase tracking-[0.15em]"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Store
        </button>
      </div>
    );
  }

  const isWishlisted = wishlist.includes(product.id);
  const discountPct = calcDiscountPercent(product.price, product.originalPrice);
  const stockForSize = Number(product.sizes?.[selectedSize] || 0);

  const suggestedProducts = [...(store.products || [])]
    .filter((p) => p.id !== product.id)
    .sort((a, b) => {
      const aScore = (a.category === product.category ? 2 : 0) + (a.audience === product.audience ? 1 : 0);
      const bScore = (b.category === product.category ? 2 : 0) + (b.audience === product.audience ? 1 : 0);
      return bScore - aScore;
    })
    .slice(0, 4);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Breadcrumb */}
      <button
        type="button"
        onClick={() => navigate('/')}
        className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.15em] text-stone-500 hover:text-stone-900 mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Collection
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Image Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="aspect-[4/5] bg-white border border-stone-200 rounded-2xl overflow-hidden">
            <img
              src={product.images?.[selectedImg] || product.images?.[0] || '/assets/media/stylqo-logo.png'}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>
          {product.images?.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
              {product.images.map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  onClick={() => setSelectedImg(i)}
                  className={`aspect-square rounded-xl overflow-hidden border-2 transition-all ${
                    i === selectedImg ? 'border-stone-900' : 'border-stone-200 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Product Info */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-2 border-b border-stone-200 pb-6">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-[0.18em] text-stone-500">
                {product.category} • {product.season === 'all' ? 'All Season' : product.season}
              </span>
              {product.badge && (
                <span className="px-3 py-1 bg-stone-900 text-stone-50 text-[10px] font-semibold uppercase tracking-wider rounded-full">
                  {product.badge}
                </span>
              )}
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-stone-900 leading-tight">
              {product.name}
            </h1>

            <div className="flex items-center gap-4 pt-1">
              <div className="flex items-center gap-1 text-sm font-medium text-stone-800">
                <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                <span>{product.rating || 4.8}</span>
                <span className="text-stone-400">({product.reviewCount || 12} reviews)</span>
              </div>
              {product.sku && <span className="text-xs text-stone-400">SKU: {product.sku}</span>}
            </div>

            <div className="flex items-baseline gap-3 pt-3">
              <span className="text-3xl font-semibold text-stone-900">
                {formatBDT(product.price)}
              </span>
              {product.originalPrice > product.price && (
                <>
                  <span className="text-lg text-stone-400 line-through">
                    {formatBDT(product.originalPrice)}
                  </span>
                  <span className="px-2.5 py-0.5 bg-amber-50 text-amber-900 border border-amber-200 rounded-full text-xs font-semibold">
                    Save {discountPct}%
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Color Swatches */}
          {product.colors?.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="uppercase tracking-[0.14em] text-stone-500 font-semibold">
                  Color
                </span>
                <span className="text-stone-900 font-medium">{selectedColor}</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedColor(c.name)}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-full border text-xs font-medium transition-all ${
                      selectedColor === c.name
                        ? 'border-stone-900 bg-stone-900 text-stone-50'
                        : 'border-stone-200 bg-white text-stone-800 hover:border-stone-400'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-stone-300"
                      style={{ backgroundColor: c.hex || '#292524' }}
                    />
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Size Selector with Stock Status */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="uppercase tracking-[0.14em] text-stone-500 font-semibold">
                Select Size
              </span>
              <span
                className={`font-medium ${
                  stockForSize > 5
                    ? 'text-emerald-700'
                    : stockForSize > 0
                    ? 'text-amber-700'
                    : 'text-red-600'
                }`}
              >
                {stockForSize > 5
                  ? `In Stock (${stockForSize} available)`
                  : stockForSize > 0
                  ? `Low Stock (${stockForSize} left)`
                  : 'Out of Stock'}
              </span>
            </div>

            <div className="grid grid-cols-6 gap-2">
              {ALL_SIZES.map((sz) => {
                const qty = Number(product.sizes?.[sz] || 0);
                const disabled = qty <= 0;
                return (
                  <button
                    key={sz}
                    type="button"
                    disabled={disabled}
                    onClick={() => setSelectedSize(sz)}
                    className={`py-2.5 rounded-lg text-xs font-semibold border transition-all ${
                      disabled
                        ? 'bg-stone-100 text-stone-300 border-stone-200 cursor-not-allowed line-through'
                        : selectedSize === sz
                        ? 'bg-stone-900 text-stone-50 border-stone-900'
                        : 'bg-white text-stone-800 border-stone-200 hover:border-stone-900'
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Add to Bag, Buy Now & Wishlist */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={stockForSize <= 0}
                onClick={() =>
                  addToCart(product, {
                    color: selectedColor || 'Standard',
                    size: selectedSize,
                    quantity: 1,
                  })
                }
                className="flex-1 py-4 px-5 border border-stone-900 bg-white text-stone-900 rounded-full text-xs font-semibold uppercase tracking-[0.16em] flex items-center justify-center gap-2 hover:bg-stone-100 disabled:border-stone-200 disabled:text-stone-300 disabled:cursor-not-allowed transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                {stockForSize > 0 ? 'Add to Bag' : 'Out of Stock'}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Save to wishlist"
                className={`p-4 rounded-full border transition-colors ${
                  isWishlisted
                    ? 'bg-stone-900 text-stone-50 border-stone-900'
                    : 'bg-white text-stone-800 border-stone-200 hover:border-stone-900'
                }`}
              >
                <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            <button
              type="button"
              disabled={stockForSize <= 0}
              onClick={() => {
                addToCart(product, {
                  color: selectedColor || 'Standard',
                  size: selectedSize,
                  quantity: 1,
                  openDrawer: false,
                });
                navigate('/checkout');
              }}
              className="w-full py-4 px-6 bg-stone-900 text-stone-50 rounded-full text-xs font-semibold uppercase tracking-[0.18em] flex items-center justify-center gap-2 hover:bg-stone-800 disabled:bg-stone-300 disabled:cursor-not-allowed transition-colors"
            >
              {stockForSize > 0 ? 'Buy Now' : 'Out of Stock'}
              {stockForSize > 0 && <ArrowRight className="w-4 h-4" />}
            </button>
          </div>

          {/* Fabric & Fit Details */}
          <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-3">
            <div className="flex items-start gap-3">
              <Sparkles className="w-4 h-4 text-stone-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Fabric
                </p>
                <p className="text-sm text-stone-900 mt-0.5">
                  {product.fabric || '100% Combed Cotton'}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 pt-2 border-t border-stone-100">
              <Ruler className="w-4 h-4 text-stone-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Fit &amp; Silhouette
                </p>
                <p className="text-sm text-stone-900 mt-0.5">
                  {product.fit || 'Tailored Modern Fit'}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 pt-2 border-t border-stone-100">
              <Check className="w-4 h-4 text-stone-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Payment &amp; Delivery
                </p>
                <p className="text-sm text-stone-600 mt-0.5">
                  Cash on Delivery or manual bKash / Nagad Send Money. 7-day easy exchange.
                </p>
              </div>
            </div>
          </div>

          {/* Description */}
          {product.description && (
            <div className="space-y-2 pt-2">
              <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">
                Editorial Notes
              </h3>
              <p className="text-sm text-stone-700 leading-relaxed">{product.description}</p>
            </div>
          )}
        </div>
      </div>

      {/* Suggested / Related Products */}
      {suggestedProducts.length > 0 && (
        <section className="mt-16 pt-12 border-t border-stone-200 space-y-6">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-stone-500">
                Curated For You
              </p>
              <h2 className="font-serif text-3xl font-semibold text-stone-900 mt-1">
                You May Also Like
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="text-xs font-semibold uppercase tracking-[0.14em] text-stone-700 hover:text-stone-900 flex items-center gap-1"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {suggestedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
