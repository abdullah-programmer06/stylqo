import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Truck,
  RefreshCw,
  ShieldCheck,
  Wallet,
  Heart,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import { ALL_SIZES } from '../lib/format';

const ICON_MAP = {
  Truck,
  RefreshCw,
  ShieldCheck,
  Wallet,
};

export default function HomePage() {
  const { store, wishlist, filters, setFilters, applyCatalogFilterAndScroll } = useStore();
  const {
    sectionVisibility,
    heroSlides,
    audienceCards,
    topCategories,
    products,
    customSections,
    wardrobeBanner,
    trustItems,
  } = store;

  const [slideIdx, setSlideIdx] = useState(0);

  // Auto-advance hero slider every 2 seconds
  useEffect(() => {
    if (!heroSlides?.length || heroSlides.length < 2) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % heroSlides.length);
    }, 2000);
    return () => clearInterval(timer);
  }, [heroSlides?.length]);

  const currentSlide = slideIdx % Math.max(1, heroSlides?.length || 1);

  const bestSellers = useMemo(
    () => (products || []).filter((p) => p.bestSeller).slice(0, 4),
    [products]
  );

  const categoriesList = useMemo(() => {
    const set = new Set([
      ...(topCategories || []).map((c) => c.name).filter(Boolean),
      ...(products || []).map((p) => p.category).filter(Boolean),
    ]);
    return ['all', ...Array.from(set)];
  }, [products, topCategories]);

  const filterVis = store.catalogFilterVisibility || {
    showSeason: true,
    showCategory: true,
    showAudience: true,
    showWishlist: true,
    showSort: true,
  };
  const seasonOptions = store.catalogSeasons || [
    { id: 'winter', label: 'Winter' },
    { id: 'summer', label: 'Summer' },
  ];
  const audienceOptions = store.catalogAudiences || [
    { id: 'men', label: 'Men' },
    { id: 'women', label: 'Women' },
    { id: 'kids', label: 'Kids' },
  ];

  const filteredProducts = useMemo(() => {
    let list = [...(products || [])];

    if (filters.season !== 'all') {
      list = list.filter((p) => p.season === filters.season || p.season === 'all');
    }
    if (filters.category !== 'all') {
      list = list.filter((p) => p.category === filters.category);
    }
    if (filters.audience !== 'all') {
      list = list.filter((p) => p.audience === filters.audience);
    }
    if (filters.size !== 'all') {
      list = list.filter((p) => Number(p.sizes?.[filters.size] || 0) > 0);
    }
    if (filters.wishlistOnly) {
      list = list.filter((p) => wishlist.includes(p.id));
    }
    if (filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q) ||
          (p.sku || '').toLowerCase().includes(q)
      );
    }

    if (filters.sort === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (filters.sort === 'price-desc') {
      list.sort((a, b) => b.price - a.price);
    } else {
      list.sort((a, b) => Number(b.bestSeller) - Number(a.bestSeller));
    }

    return list;
  }, [products, filters, wishlist]);

  const hasActiveFilters =
    filters.season !== 'all' ||
    filters.category !== 'all' ||
    filters.audience !== 'all' ||
    filters.size !== 'all' ||
    filters.wishlistOnly ||
    filters.search.trim() !== '';

  const resetFilters = () =>
    setFilters({
      search: '',
      season: 'all',
      category: 'all',
      audience: 'all',
      size: 'all',
      wishlistOnly: false,
      sort: 'featured',
    });

  return (
    <div className="space-y-10 sm:space-y-16 lg:space-y-20 pb-14 sm:pb-16">
      {/* 1) Hero Slider */}
      {sectionVisibility.hero && heroSlides?.length > 0 && (
        <section className="relative bg-stone-900 text-stone-50 overflow-hidden">
          <div className="relative h-[380px] sm:h-[520px] lg:h-[620px] w-full overflow-hidden">
            <div
              className="flex h-full w-full transition-transform duration-700 ease-in-out"
              style={{ transform: `translateX(-${currentSlide * 100}%)` }}
            >
              {heroSlides.map((slide) => (
                <div key={slide.id} className="relative w-full h-full shrink-0">
                  <img
                    src={slide.image}
                    alt={slide.headline}
                    className="w-full h-full object-cover opacity-70"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-stone-950/40 to-transparent" />

                  <div className="absolute inset-0 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-end pb-12 sm:pb-16">
                    <div className="max-w-2xl space-y-4">
                      {slide.eyebrow && (
                        <p className="text-xs uppercase tracking-[0.24em] text-stone-300 font-medium">
                          {slide.eyebrow}
                        </p>
                      )}
                      <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.05] text-stone-50">
                        {slide.headline}
                      </h1>
                      {slide.subtitle && (
                        <p className="text-sm sm:text-base text-stone-200/90 max-w-xl leading-relaxed">
                          {slide.subtitle}
                        </p>
                      )}
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() =>
                            applyCatalogFilterAndScroll({
                              season: slide.targetSeason || 'all',
                              category: slide.targetCategory || 'all',
                              audience: 'all',
                            })
                          }
                          className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-stone-50 text-stone-900 rounded-full text-xs font-semibold uppercase tracking-[0.16em] hover:bg-stone-200 transition-colors"
                        >
                          {slide.ctaText || 'Explore Collection'}
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Slider Controls */}
            {heroSlides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setSlideIdx((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)
                  }
                  aria-label="Previous slide"
                  className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-stone-950/50 border border-stone-50/20 text-stone-50 items-center justify-center hover:bg-stone-950/80 transition-colors z-10"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSlideIdx((prev) => (prev + 1) % heroSlides.length)}
                  aria-label="Next slide"
                  className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-stone-950/50 border border-stone-50/20 text-stone-50 items-center justify-center hover:bg-stone-950/80 transition-colors z-10"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <div className="absolute bottom-5 right-6 flex items-center gap-2 z-10">
                  {heroSlides.map((s, i) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSlideIdx(i)}
                      aria-label={`Slide ${i + 1}`}
                      className={`h-1.5 rounded-full transition-all ${
                        i === currentSlide ? 'w-7 bg-stone-50' : 'w-2 bg-stone-400/50'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {/* 2) Trust Badges */}
      {sectionVisibility.trust && trustItems?.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {trustItems.map((item) => {
              const IconComp = ICON_MAP[item.icon] || ShieldCheck;
              return (
                <div
                  key={item.id}
                  className="bg-white border border-stone-200 rounded-xl p-5 flex items-start gap-4"
                >
                  <div className="w-10 h-10 rounded-full bg-stone-100 flex items-center justify-center shrink-0 text-stone-900">
                    <IconComp className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-medium text-sm text-stone-900">{item.title}</h3>
                    <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 3) Audience Cards */}
      {sectionVisibility.audience && audienceCards?.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {audienceCards.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() =>
                  applyCatalogFilterAndScroll({
                    audience: card.audience,
                    season: 'all',
                    category: 'all',
                  })
                }
                className="group relative h-52 sm:h-64 lg:h-72 rounded-2xl overflow-hidden border border-stone-200 text-left bg-stone-900"
              >
                <img
                  src={card.image}
                  alt={card.title}
                  className="w-full h-full object-cover opacity-80 transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-stone-950/85 via-stone-950/20 to-transparent" />
                {card.discountBadge && (
                  <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-stone-50 text-stone-900 text-[10px] font-semibold uppercase tracking-[0.14em]">
                    {card.discountBadge}
                  </span>
                )}
                <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between text-stone-50">
                  <div>
                    <h3 className="font-serif text-3xl font-semibold">{card.title}</h3>
                    <p className="text-xs text-stone-300 mt-0.5">{card.subtitle}</p>
                  </div>
                  <span className="w-9 h-9 rounded-full bg-white/15 backdrop-blur-sm flex items-center justify-center group-hover:bg-stone-50 group-hover:text-stone-900 transition-colors">
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 3) Top Categories Grid */}
      {sectionVisibility.categories && topCategories?.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-7">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-stone-500">
                {store.sectionCopy?.categoriesEyebrow || 'Curated By Category'}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-stone-900 mt-1">
                {store.sectionCopy?.categoriesTitle || 'Top Categories'}
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {topCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  applyCatalogFilterAndScroll({
                    category: cat.name,
                    audience: 'all',
                    season: 'all',
                  })
                }
                className="group bg-white border border-stone-200 rounded-xl overflow-hidden text-left hover:border-stone-400 transition-all"
              >
                <div className="aspect-square bg-stone-100 overflow-hidden">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-3">
                  <h3 className="font-medium text-sm text-stone-900">{cat.name}</h3>
                  <p className="text-[11px] text-stone-500 truncate mt-0.5">{cat.subtitle}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 5) Best Sellers Showcase */}
      {sectionVisibility.bestSellers && bestSellers.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-7">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-stone-500">
                {store.sectionCopy?.bestSellersEyebrow || 'Most Requested'}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-stone-900 mt-1">
                {store.sectionCopy?.bestSellersTitle || 'Best Sellers'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => applyCatalogFilterAndScroll({ sort: 'featured' })}
              className="text-xs font-semibold uppercase tracking-[0.14em] text-stone-700 hover:text-stone-900 flex items-center gap-1"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {bestSellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 5) Main Product Catalog with FilterBar */}
      {sectionVisibility.catalog && (
        <section id="catalog-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-stone-500">
                {store.sectionCopy?.catalogEyebrow || 'Complete Collection'}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-stone-900 mt-1">
                {store.sectionCopy?.catalogTitle || 'Apparel Catalog'}
              </h2>
            </div>

            <p className="text-sm text-stone-500">
              Showing <span className="font-semibold text-stone-900">{filteredProducts.length}</span>{' '}
              {filteredProducts.length === 1 ? 'piece' : 'pieces'}
            </p>
          </div>

          {/* FilterBar */}
          {(filterVis.showSeason ||
            filterVis.showWishlist ||
            filterVis.showSort ||
            filterVis.showCategory ||
            filterVis.showAudience) && (
            <div className="bg-white border border-stone-200 rounded-2xl p-4 mb-8 space-y-4">
              {(filterVis.showSeason || filterVis.showWishlist || filterVis.showSort) && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {/* Season Pills */}
                  {filterVis.showSeason && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 mr-1">
                        <SlidersHorizontal className="w-3.5 h-3.5" /> Season:
                      </span>
                      {[{ id: 'all', label: 'All Seasons' }, ...seasonOptions].map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setFilters((prev) => ({ ...prev, season: s.id }))}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                            filters.season === s.id
                              ? 'bg-stone-900 text-stone-50'
                              : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Sort + Wishlist */}
                  <div className="flex flex-wrap items-center gap-2.5 ml-auto">
                    {filterVis.showWishlist && (
                      <button
                        type="button"
                        onClick={() =>
                          setFilters((prev) => ({ ...prev, wishlistOnly: !prev.wishlistOnly }))
                        }
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                          filters.wishlistOnly
                            ? 'bg-stone-900 text-stone-50 border-stone-900'
                            : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${filters.wishlistOnly ? 'fill-current' : ''}`} />
                        Wishlist Only
                      </button>
                    )}

                    {filterVis.showSort && (
                      <select
                        value={filters.sort}
                        onChange={(e) => setFilters((prev) => ({ ...prev, sort: e.target.value }))}
                        className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-stone-50 border border-stone-200 text-stone-800 focus:outline-none focus:border-stone-900"
                      >
                        <option value="featured">Sort: Featured</option>
                        <option value="price-asc">Price: Low to High</option>
                        <option value="price-desc">Price: High to Low</option>
                      </select>
                    )}
                  </div>
                </div>
              )}

              {/* Category, Audience Row */}
              {(filterVis.showCategory || filterVis.showAudience || hasActiveFilters) && (
                <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center gap-3">
                  {/* Category Select */}
                  {filterVis.showCategory && (
                    <select
                      value={filters.category}
                      onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-stone-50 border border-stone-200 text-stone-800"
                    >
                      {categoriesList.map((c) => (
                        <option key={c} value={c}>
                          {c === 'all' ? 'Category: All' : c}
                        </option>
                      ))}
                    </select>
                  )}

                  {/* Audience Select */}
                  {filterVis.showAudience && (
                    <select
                      value={filters.audience}
                      onChange={(e) => setFilters((prev) => ({ ...prev, audience: e.target.value }))}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-stone-50 border border-stone-200 text-stone-800"
                    >
                      <option value="all">Audience: All</option>
                      {audienceOptions.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.label}
                        </option>
                      ))}
                    </select>
                  )}

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-stone-600 hover:text-stone-900 underline"
                    >
                      <X className="w-3.5 h-3.5" /> Reset Filters
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-2xl p-12 text-center">
              <p className="font-serif text-2xl text-stone-900 mb-2">No matching pieces found</p>
              <p className="text-sm text-stone-500 mb-5">
                Try clearing your active filters or searching another category.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-6 py-2.5 bg-stone-900 text-stone-50 rounded-full text-xs font-semibold uppercase tracking-[0.14em]"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
