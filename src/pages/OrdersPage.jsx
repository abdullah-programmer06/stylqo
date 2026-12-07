import React, { useEffect, useMemo } from 'react';
import { Package, RefreshCw, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatBDT } from '../lib/format';

const STATUS_STYLE = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Confirmed: 'bg-sky-50 text-sky-800 border-sky-200',
  Shipped: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Cancelled: 'bg-red-50 text-red-700 border-red-200',
};

export default function OrdersPage() {
  const { orders, customer, refreshOrders, navigate } = useStore();

  useEffect(() => {
    refreshOrders();
  }, [refreshOrders]);

  const myOrders = useMemo(() => {
    if (!customer) return orders;
    const filtered = orders.filter(
      (o) =>
        o.customerId === customer.id ||
        (o.customerEmail && o.customerEmail.toLowerCase() === customer.email.toLowerCase())
    );
    return filtered;
  }, [orders, customer]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-stone-500">Order Tracking</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-stone-900 mt-1">
            Order History
          </h1>
        </div>
        <button
          type="button"
          onClick={refreshOrders}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-stone-200 bg-white text-xs font-medium text-stone-800 hover:border-stone-900"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Status
        </button>
      </div>

      {!customer && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-amber-900">
            Sign in to filter orders linked to your customer account.
          </p>
          <button
            type="button"
            onClick={() => navigate('/auth?redirect=/orders')}
            className="text-xs font-semibold underline text-amber-900"
          >
            Sign In
          </button>
        </div>
      )}

      {myOrders.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-12 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-stone-100 flex items-center justify-center mx-auto text-stone-500">
            <Package className="w-6 h-6" />
          </div>
          <h2 className="font-serif text-2xl text-stone-900">No Orders Yet</h2>
          <p className="text-sm text-stone-500">
            Once you place an order, you can track its live status here.
          </p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 px-6 py-3 bg-stone-900 text-stone-50 rounded-full text-xs font-semibold uppercase tracking-[0.15em]"
          >
            Explore Catalog <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {myOrders.map((order) => (
            <div
              key={order.id}
              className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-100">
                <div>
                  <p className="font-mono text-sm font-semibold text-stone-900">{order.id}</p>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {new Date(order.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-stone-600">
                    {order.paymentMethod}
                    {order.trxId ? ` • TrxID: ${order.trxId}` : ''}
                  </span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                      STATUS_STYLE[order.status] || 'bg-stone-100 text-stone-800 border-stone-200'
                    }`}
                  >
                    {order.status}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                {(order.items || []).map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-3">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-11 h-12 object-cover rounded-lg bg-stone-100"
                      />
                      <div>
                        <p className="font-medium text-stone-900">{item.name}</p>
                        <p className="text-xs text-stone-500">
                          {item.color} • Size {item.size} × {item.quantity}
                        </p>
                      </div>
                    </div>
                    <span className="font-medium text-stone-900">
                      {formatBDT(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="text-xs text-stone-500">
                  Ship to: {order.shippingAddress}
                </span>
                <span className="font-sans tabular-nums text-lg font-bold text-stone-900">
                  Total: {formatBDT(order.total)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
