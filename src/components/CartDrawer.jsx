import React from 'react';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatBDT } from '../lib/format';

export default function CartDrawer() {
  const {
    cart,
    cartSubtotal,
    isCartOpen,
    setIsCartOpen,
    updateCartQty,
    removeFromCart,
    navigate,
  } = useStore();

  if (!isCartOpen) return null;

  const handleCheckout = () => {
    setIsCartOpen(false);
    navigate('/checkout');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-stone-950/50 backdrop-blur-xs transition-opacity"
        onClick={() => setIsCartOpen(false)}
      />

      {/* Drawer Panel */}
      <aside className="relative w-full max-w-md bg-stone-50 h-full shadow-2xl border-l border-stone-200 flex flex-col z-10">
        <div className="flex items-center justify-between px-6 py-5 border-b border-stone-200 bg-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-stone-900" />
            <h2 className="font-serif text-2xl font-semibold text-stone-900">Your Bag</h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            className="p-2 rounded-full hover:bg-stone-100 text-stone-600 transition-colors"
            aria-label="Close bag"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-14 h-14 rounded-full bg-stone-200/70 flex items-center justify-center mb-4">
                <ShoppingBag className="w-6 h-6 text-stone-500" />
              </div>
              <p className="font-serif text-xl text-stone-900 mb-1">Your bag is empty</p>
              <p className="text-sm text-stone-500 mb-6">
                Explore our seasonal shirts, knitted polos, and tailored trousers.
              </p>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="px-6 py-2.5 bg-stone-900 text-stone-50 text-xs uppercase tracking-[0.15em] font-medium rounded-full hover:bg-stone-800 transition-colors"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            cart.map((item, idx) => (
              <div
                key={`${item.productId}-${item.color}-${item.size}`}
                className="flex gap-4 p-3.5 bg-white border border-stone-200 rounded-xl"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-20 h-24 object-cover rounded-lg bg-stone-100 shrink-0"
                />
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsCartOpen(false);
                          navigate(`/product/${item.slug}`);
                        }}
                        className="text-sm font-medium text-stone-900 hover:underline text-left line-clamp-2"
                      >
                        {item.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(idx)}
                        className="text-stone-400 hover:text-red-600 p-1 shrink-0"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-stone-500 mt-1">
                      {item.color} • Size {item.size}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-stone-200 rounded-full bg-stone-50">
                      <button
                        type="button"
                        onClick={() => updateCartQty(idx, -1)}
                        className="p-1.5 text-stone-600 hover:text-stone-900"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-semibold text-stone-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(idx, 1)}
                        className="p-1.5 text-stone-600 hover:text-stone-900"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-semibold text-stone-900">
                      {formatBDT(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <div className="border-t border-stone-200 bg-white px-6 py-5 space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-stone-600">Subtotal</span>
              <span className="font-sans tabular-nums text-xl font-bold text-stone-900">
                {formatBDT(cartSubtotal)}
              </span>
            </div>
            <p className="text-xs text-stone-500">
              Delivery charges &amp; promo codes are calculated at checkout.
            </p>
            <button
              type="button"
              onClick={handleCheckout}
              className="w-full py-3.5 px-6 bg-stone-900 text-stone-50 rounded-full text-xs font-semibold uppercase tracking-[0.16em] flex items-center justify-center gap-2 hover:bg-stone-800 transition-colors"
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
