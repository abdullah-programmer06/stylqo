import React, { useEffect, useRef, useState } from 'react';
import {
  Search,
  Heart,
  ShoppingCart,
  User,
  Shield,
  Menu,
  X,
  Package,
  LogOut,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatBDT } from '../lib/format';

export default function Navbar() {
  const {
    store,
    orders,
    cartCount,
    wishlist,
    customer,
    isAdmin,
    signOutCustomer,
    setIsCartOpen,
    navigate,
    path,
    filters,
    setFilters,
    applyCatalogFilterAndScroll,
  } = useStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const profileRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const searchQuery = filters.search.trim().toLowerCase();
  const searchSuggestions = searchQuery
    ? (store.products || [])
        .filter(
          (p) =>
            p.name.toLowerCase().includes(searchQuery) ||
            p.category.toLowerCase().includes(searchQuery) ||
            (p.sku || '').toLowerCase().includes(searchQuery)
        )
        .slice(0, 6)
    : [];

  const handleSelectSuggestion = (slug) => {
    setSearchFocused(false);
    navigate(`/product/${slug}`);
  };

  const myOrdersCount = customer
    ? orders.filter(
        (o) =>
          o.customerId === customer.id ||
          (o.customerEmail && o.customerEmail.toLowerCase() === customer.email?.toLowerCase())
      ).length
    : 0;

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setFilters((prev) => ({ ...prev, search: val }));
    setSearchFocused(true);
  };

  const handleWishlistToggle = () => {
    applyCatalogFilterAndScroll({ wishlistOnly: !filters.wishlistOnly });
  };

  const navLinks = (store.navLinks || [
    { id: 'nav-1', label: 'Collection', type: 'filter', season: 'all', audience: 'all', route: '/' },
    { id: 'nav-2', label: 'Winter', type: 'filter', season: 'winter', audience: 'all', route: '/' },
    { id: 'nav-3', label: 'Summer', type: 'filter', season: 'summer', audience: 'all', route: '/' },
    { id: 'nav-4', label: 'Men', type: 'filter', season: 'all', audience: 'men', route: '/' },
    { id: 'nav-5', label: 'Women', type: 'filter', season: 'all', audience: 'women', route: '/' },
  ]).filter((l) => l.route !== '/orders');

  const handleNavClick = (link) => {
    if (link.type === 'route') {
      navigate(link.route || '/');
    } else {
      applyCatalogFilterAndScroll({
        season: link.season || 'all',
        audience: link.audience || 'all',
        category: 'all',
        wishlistOnly: false,
      });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-stone-50/95 backdrop-blur-md">
      {/* Top Announcement Bar */}
      <div className="bg-stone-900 text-stone-100 text-[11px] tracking-[0.18em] uppercase py-1.5 px-4 text-center">
        <span>
          {store.settings.announcementText ||
            `${store.settings.brandTagline || 'Editorial Apparel Since 2017'} • Use Code STYLQO10 for 10% Off`}
        </span>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Left: Mobile Menu + Brand */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="lg:hidden p-2 -ml-2 text-stone-700 hover:text-stone-900"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setFilters({
                  search: '',
                  season: 'all',
                  category: 'all',
                  audience: 'all',
                  size: 'all',
                  wishlistOnly: false,
                  sort: 'featured',
                });
                navigate('/');
              }}
              className="flex items-center gap-2.5 text-left group"
            >
              <img
                src={store.settings.logoUrl || '/assets/media/stylqo-logo.png'}
                alt={store.settings.brandName}
                className="h-8 w-auto object-contain"
              />
            </button>
          </div>

          {/* Center: Desktop Nav Links */}
          <nav className="hidden lg:flex items-center gap-7 text-xs font-medium uppercase tracking-[0.14em] text-stone-600">
            {navLinks.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNavClick(link)}
                className={`hover:text-stone-900 transition-colors ${
                  link.type === 'route' && path === link.route
                    ? 'text-stone-900 underline underline-offset-4'
                    : ''
                }`}
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* Right: Search + Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Desktop Live Search with Suggestions */}
            <div className="hidden md:flex items-center relative" ref={searchRef}>
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 pointer-events-none" />
              <input
                type="text"
                value={filters.search}
                onFocus={() => setSearchFocused(true)}
                onChange={handleSearchChange}
                placeholder="Search clothes..."
                className="w-44 lg:w-60 pl-9 pr-3 py-2 text-xs bg-white border border-stone-200 rounded-full focus:outline-none focus:border-stone-900 transition-colors placeholder:text-stone-400"
              />

              {searchFocused && searchQuery && (
                <div className="absolute top-full right-0 mt-2 w-80 bg-white border border-stone-200 rounded-2xl shadow-xl overflow-hidden z-50">
                  {searchSuggestions.length === 0 ? (
                    <div className="p-4 text-xs text-stone-500 text-center">
                      No matching products for &ldquo;{filters.search}&rdquo;
                    </div>
                  ) : (
                    <>
                      <div className="max-h-80 overflow-y-auto divide-y divide-stone-100">
                        {searchSuggestions.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleSelectSuggestion(item.slug)}
                            className="w-full p-3 flex items-center gap-3 text-left hover:bg-stone-50 transition-colors"
                          >
                            <img
                              src={item.images?.[0] || '/assets/media/stylqo-logo.png'}
                              alt={item.name}
                              className="w-11 h-12 object-cover rounded-lg bg-stone-100 shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-stone-900 truncate">
                                {item.name}
                              </p>
                              <p className="text-[11px] text-stone-500">{item.category}</p>
                            </div>
                            <span className="text-xs font-bold text-stone-900 tabular-nums shrink-0">
                              {formatBDT(item.price)}
                            </span>
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchFocused(false);
                          applyCatalogFilterAndScroll({ search: filters.search });
                        }}
                        className="w-full py-2.5 bg-stone-50 border-t border-stone-200 text-[11px] font-semibold uppercase tracking-wider text-stone-800 hover:bg-stone-100"
                      >
                        View all results in catalog
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Wishlist Filter */}
            <button
              type="button"
              onClick={handleWishlistToggle}
              title="Wishlist Filter"
              className={`relative p-2 rounded-full border transition-colors ${
                filters.wishlistOnly
                  ? 'bg-stone-900 text-stone-50 border-stone-900'
                  : 'border-transparent text-stone-700 hover:bg-stone-200/60'
              }`}
            >
              <Heart className={`w-4 h-4 ${filters.wishlistOnly ? 'fill-current' : ''}`} />
              {wishlist.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-stone-900 text-stone-50 text-[9px] font-semibold flex items-center justify-center border border-stone-50">
                  {wishlist.length}
                </span>
              )}
            </button>

            {/* User Profile Circle + Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  if (!customer) {
                    navigate('/auth');
                  } else {
                    setProfileMenuOpen((o) => !o);
                  }
                }}
                title={customer ? customer.name : 'Sign In'}
                className="w-9 h-9 rounded-full bg-stone-100 hover:bg-stone-200 border border-stone-200 flex items-center justify-center text-stone-800 transition-colors overflow-hidden"
              >
                {customer?.photoURL ? (
                  <img
                    src={customer.photoURL}
                    alt={customer.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <User className="w-4 h-4" />
                )}
              </button>

              {customer && profileMenuOpen && (
                <div className="absolute right-0 mt-2.5 w-64 bg-white border border-stone-200 rounded-2xl shadow-xl overflow-hidden z-50">
                  <div className="p-4 bg-stone-50/70 border-b border-stone-100 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-stone-200/80 flex items-center justify-center text-stone-700 shrink-0 overflow-hidden">
                      {customer.photoURL ? (
                        <img
                          src={customer.photoURL}
                          alt={customer.name}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <User className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-stone-900 uppercase tracking-wide truncate">
                        {customer.name}
                      </p>
                      <p className="text-[11px] text-stone-500 truncate">{customer.email}</p>
                    </div>
                  </div>

                  <div className="py-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        navigate('/profile');
                      }}
                      className="w-full px-4 py-2.5 text-left text-xs font-medium text-stone-700 hover:bg-stone-50 flex items-center gap-2.5"
                    >
                      <User className="w-4 h-4 text-stone-500" />
                      My Profile
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        navigate('/orders');
                      }}
                      className="w-full px-4 py-2.5 text-left text-xs font-medium text-stone-700 hover:bg-stone-50 flex items-center justify-between"
                    >
                      <span className="flex items-center gap-2.5">
                        <Package className="w-4 h-4 text-stone-500" />
                        My Orders
                      </span>
                      <span className="min-w-[20px] h-[20px] px-1.5 rounded-full bg-stone-900 text-stone-50 text-[10px] font-semibold flex items-center justify-center">
                        {myOrdersCount}
                      </span>
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          navigate('/admin');
                        }}
                        className="w-full px-4 py-2.5 text-left text-xs font-medium text-stone-700 hover:bg-stone-50 flex items-center gap-2.5"
                      >
                        <Shield className="w-4 h-4 text-stone-500" />
                        Admin Dashboard
                      </button>
                    )}
                  </div>

                  <div className="border-t border-stone-100 py-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        setProfileMenuOpen(false);
                        await signOutCustomer();
                        navigate('/');
                      }}
                      className="w-full px-4 py-2.5 text-left text-xs font-medium text-red-600 hover:bg-red-50 flex items-center gap-2.5"
                    >
                      <LogOut className="w-4 h-4" />
                      Log Out
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Cart Pill Button */}
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              title="Shopping Bag"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-stone-900 text-stone-50 text-xs font-semibold hover:bg-stone-800 transition-colors"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Cart</span>
              <span className="min-w-[20px] h-[20px] px-1.5 rounded-full bg-stone-700 text-stone-100 text-[10px] font-semibold flex items-center justify-center">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Search Bar with Suggestions */}
        <div className="md:hidden pb-3 relative">
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filters.search}
              onFocus={() => setSearchFocused(true)}
              onChange={handleSearchChange}
              placeholder="Search shirts, polos, trousers..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-stone-200 rounded-full focus:outline-none focus:border-stone-900"
            />
          </div>
          {searchFocused && searchQuery && searchSuggestions.length > 0 && (
            <div className="mt-2 bg-white border border-stone-200 rounded-2xl shadow-lg overflow-hidden divide-y divide-stone-100">
              {searchSuggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectSuggestion(item.slug)}
                  className="w-full p-2.5 flex items-center gap-3 text-left hover:bg-stone-50"
                >
                  <img
                    src={item.images?.[0] || '/assets/media/stylqo-logo.png'}
                    alt={item.name}
                    className="w-10 h-11 object-cover rounded-lg bg-stone-100 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-stone-900 truncate">{item.name}</p>
                    <p className="text-[11px] text-stone-500">{item.category}</p>
                  </div>
                  <span className="text-xs font-bold text-stone-900 tabular-nums">
                    {formatBDT(item.price)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-stone-200 bg-stone-50 px-4 py-4 space-y-2">
          {[
            { label: 'All Collection', action: () => applyCatalogFilterAndScroll({ season: 'all', category: 'all', audience: 'all' }) },
            { label: 'Winter Edit', action: () => applyCatalogFilterAndScroll({ season: 'winter', category: 'all' }) },
            { label: 'Summer Edit', action: () => applyCatalogFilterAndScroll({ season: 'summer', category: 'all' }) },
            { label: 'Men', action: () => applyCatalogFilterAndScroll({ audience: 'men' }) },
            { label: 'Women', action: () => applyCatalogFilterAndScroll({ audience: 'women' }) },
            { label: 'Kids', action: () => applyCatalogFilterAndScroll({ audience: 'kids' }) },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                item.action();
                setMobileMenuOpen(false);
              }}
              className="block w-full text-left py-2 text-sm font-medium text-stone-800 border-b border-stone-200/60"
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                navigate(customer ? '/profile' : '/auth');
                setMobileMenuOpen(false);
              }}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 border border-stone-300 rounded-lg text-xs font-medium text-stone-800 bg-white"
            >
              <User className="w-4 h-4" />
              {customer ? customer.name : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() => {
                navigate('/orders');
                setMobileMenuOpen(false);
              }}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 border border-stone-300 rounded-lg text-xs font-medium text-stone-800 bg-white"
            >
              <Package className="w-4 h-4" />
              My Orders
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
