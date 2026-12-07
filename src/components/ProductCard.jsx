import React from 'react';
import { Heart, Star, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ALL_SIZES, formatBDT, calcDiscountPercent } from '../lib/format';

export default function ProductCard({ product }) {
  const { wishlist, toggleWishlist, addToCart, navigate } = useStore();
  const isWishlisted = wishlist.includes(product.id);
  const discountPct = calcDiscountPercent(product.price, product.originalPrice);
  const availableSizes = ALL_SIZES.filter((sz) => Number(product.sizes?.[sz] || 0) > 0);
  const defaultSize = availableSizes[0] || '';
  const defaultColor = product.colors?.[0]?.name || 'Standard';

  return (
    <article className="group bg-white border border-stone-200 rounded-xl overflow-hidden flex flex-col transition-all duration-300 hover:shadow-lg hover:border-stone-300">
      {/* Image */}
      <div className="relative aspect-[4/5] bg-stone-100 overflow-hidden">
        <button
          type="button"
          onClick={() => navigate(`/product/${product.slug}`)}
          className="w-full h-full block"
        >
          <img
            src={product.images?.[0] || '/assets/media/stylqo-logo.png'}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        </button>

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {product.badge && (
            <span className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider bg-stone-900 text-stone-50 rounded-full">
              {product.badge}
            </span>
          )}
          {discountPct > 0 && (
            <span className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider bg-amber-50 text-amber-900 border border-amber-200 rounded-full">
              -{discountPct}%
            </span>
          )}
        </div>

        {/* Wishlist Toggle */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          aria-label="Toggle wishlist"
          className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-sm border transition-colors ${
            isWishlisted
              ? 'bg-stone-900 text-stone-50 border-stone-900'
              : 'bg-white/85 text-stone-700 border-stone-200 hover:bg-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Info */}
      <div className="p-2.5 sm:p-4 flex-1 flex flex-col justify-between gap-2 sm:gap-3">
        <div>
          <div className="flex items-center justify-between text-[10px] sm:text-[11px] uppercase tracking-wider text-stone-500 mb-1">
            <span className="truncate">{product.category}</span>
            <span className="flex items-center gap-0.5 sm:gap-1 text-stone-700 font-medium shrink-0">
              <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
              {product.rating || 4.8}
              <span className="hidden sm:inline text-stone-400">({product.reviewCount || 12})</span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => navigate(`/product/${product.slug}`)}
            className="text-left font-medium text-stone-900 text-xs sm:text-base leading-snug hover:underline line-clamp-2"
          >
            {product.name}
          </button>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-stone-100">
          <div className="flex items-baseline gap-1.5 sm:gap-2">
            <span className="text-sm sm:text-base font-semibold text-stone-900 tabular-nums">
              {formatBDT(product.price)}
            </span>
            {product.originalPrice > product.price && (
              <span className="text-[11px] sm:text-xs text-stone-400 line-through tabular-nums">
                {formatBDT(product.originalPrice)}
              </span>
            )}
          </div>

          {/* Color Swatches */}
          {product.colors?.length > 0 && (
            <div className="flex items-center gap-1">
              {product.colors.slice(0, 3).map((c) => (
                <span
                  key={c.name}
                  title={c.name}
                  className="w-3.5 h-3.5 rounded-full border border-stone-300"
                  style={{ backgroundColor: c.hex || '#292524' }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Available Sizes & Quick Buy */}
        <div className="space-y-2.5 pt-1">
          <div className="flex flex-wrap items-center gap-1">
            {ALL_SIZES.map((sz) => {
              const inStock = Number(product.sizes?.[sz] || 0) > 0;
              return (
                <span
                  key={sz}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${
                    inStock
                      ? 'border-stone-200 bg-stone-50 text-stone-700'
                      : 'border-stone-100 bg-stone-50/50 text-stone-300 line-through'
                  }`}
                >
                  {sz}
                </span>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!defaultSize}
            onClick={() => {
              if (!defaultSize) return;
              addToCart(product, {
                color: defaultColor,
                size: defaultSize,
                quantity: 1,
                openDrawer: false,
              });
              navigate('/checkout');
            }}
            className="w-full py-2.5 px-4 rounded-full bg-stone-900 text-stone-50 text-[11px] font-semibold uppercase tracking-[0.14em] flex items-center justify-center gap-1.5 hover:bg-stone-800 disabled:bg-stone-200 disabled:text-stone-400 disabled:cursor-not-allowed transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {defaultSize ? 'Buy Now' : 'Out of Stock'}
          </button>
        </div>
      </div>
    </article>
  );
}
