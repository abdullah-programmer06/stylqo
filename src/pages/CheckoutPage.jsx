import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  MapPin,
  Tag,
  Truck,
  Wallet,
  Lock,
  Smartphone,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatBDT } from '../lib/format';

function BkashIcon({ className = 'w-5 h-5' }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-md bg-[#E2136E] text-white font-bold text-[10px] tracking-tight shrink-0 ${className}`}
      aria-label="bKash"
    >
      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12.5 2L4 9.5l5.2 2.3L12.5 2zm-3.8 10.6L3 14.8l7.2 7.2-1.5-9.4zm1.5-.3l2 9.7 8.8-9.7-10.8 0zM13.6 3.5l-2.4 7.7 8.5-3.4-6.1-4.3z" />
      </svg>
    </span>
  );
}

function NagadIcon({ className = 'w-5 h-5' }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-md bg-[#F26522] text-white font-bold text-[10px] tracking-tight shrink-0 ${className}`}
      aria-label="Nagad"
    >
      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm3.8 14.5h-2.1l-3.4-5.3v5.3H8.2V7.5h2.1l3.4 5.3V7.5h2.1v9z" />
      </svg>
    </span>
  );
}

export default function CheckoutPage() {
  const {
    store,
    cart,
    cartSubtotal,
    customer,
    navigate,
    placeOrder,
    showToast,
  } = useStore();

  const [name, setName] = useState(customer?.name || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [address, setAddress] = useState(customer?.address || '');
  const [zone, setZone] = useState('inside'); // 'inside' | 'outside'
  const [paymentMethod, setPaymentMethod] = useState('COD'); // 'COD' | 'bKash' | 'Nagad'
  const [codAdvanceChannel, setCodAdvanceChannel] = useState('bKash'); // 'bKash' | 'Nagad'
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [copiedNumber, setCopiedNumber] = useState(false);

  const handleCopyPaymentNumber = async (num) => {
    try {
      await navigator.clipboard.writeText(num);
      setCopiedNumber(true);
      showToast('Payment number copied');
      setTimeout(() => setCopiedNumber(false), 2000);
    } catch {
      showToast('Could not copy number', 'error');
    }
  };

  const deliveryCharge =
    zone === 'inside'
      ? Number(store.settings.insideDhakaCharge ?? 70)
      : Number(store.settings.outsideDhakaCharge ?? 130);

  const discountAmount = useMemo(() => {
    if (!appliedCoupon) return 0;
    const pct = Number(appliedCoupon.discountPercent || 0);
    if (appliedCoupon.scope === 'specific' && appliedCoupon.productIds?.length > 0) {
      const eligibleSubtotal = cart
        .filter((item) => appliedCoupon.productIds.includes(item.productId))
        .reduce((sum, item) => sum + item.price * item.quantity, 0);
      return Math.round((eligibleSubtotal * pct) / 100);
    }
    return Math.round((cartSubtotal * pct) / 100);
  }, [appliedCoupon, cart, cartSubtotal]);

  const grandTotal = Math.max(0, cartSubtotal - discountAmount) + deliveryCharge;

  const handleApplyCoupon = () => {
    setCouponError('');
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    const found = (store.coupons || []).find(
      (c) => c.code.toUpperCase() === code && c.active
    );
    if (!found) {
      setAppliedCoupon(null);
      setCouponError('Invalid or inactive promo code.');
      return;
    }
    if (found.scope === 'specific' && found.productIds?.length > 0) {
      const hasEligible = cart.some((item) => found.productIds.includes(item.productId));
      if (!hasEligible) {
        setAppliedCoupon(null);
        setCouponError('This coupon does not apply to items in your bag.');
        return;
      }
    }
    setAppliedCoupon(found);
    showToast(`Coupon ${found.code} applied (${found.discountPercent}% off)`);
  };

  // Order Confirmation View
  if (confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-14">
        <div className="bg-white border border-stone-200 rounded-2xl p-8 sm:p-10 text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <p className="text-xs uppercase tracking-[0.2em] text-stone-500">Order Confirmed</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-stone-900">
            Thank you, {confirmedOrder.customerName}
          </h1>
          <p className="text-sm text-stone-600 max-w-md mx-auto leading-relaxed">
            Your order <span className="font-semibold text-stone-900">{confirmedOrder.id}</span> has
            been received and is currently{' '}
            <span className="font-semibold text-stone-900">{confirmedOrder.status}</span>.
          </p>

          <div className="bg-stone-50 border border-stone-200 rounded-xl p-5 text-left text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-stone-500">Payment Method</span>
              <span className="font-medium text-stone-900">
                {confirmedOrder.paymentMethod === 'COD'
                  ? `Cash on Delivery (${confirmedOrder.paymentChannel || 'bKash'} Delivery Advance)`
                  : confirmedOrder.paymentMethod}
              </span>
            </div>
            {confirmedOrder.trxId && (
              <div className="flex justify-between">
                <span className="text-stone-500">Transaction ID</span>
                <span className="font-mono text-xs font-semibold text-stone-900">
                  {confirmedOrder.trxId}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-stone-500">Delivery Zone</span>
              <span className="font-medium text-stone-900">
                {confirmedOrder.zone === 'inside' ? 'Inside Dhaka' : 'Outside Dhaka'} (
                {formatBDT(confirmedOrder.deliveryCharge)})
              </span>
            </div>
            {confirmedOrder.advancePaid > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>Advance Paid</span>
                <span>{formatBDT(confirmedOrder.advancePaid)}</span>
              </div>
            )}
            {confirmedOrder.dueOnDelivery > 0 && (
              <div className="flex justify-between text-stone-900 font-medium">
                <span>Due on Delivery (COD)</span>
                <span>{formatBDT(confirmedOrder.dueOnDelivery)}</span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-stone-200">
              <span className="font-semibold text-stone-900">Order Total</span>
              <span className="font-sans tabular-nums text-xl font-bold text-stone-900">
                {formatBDT(confirmedOrder.total)}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2 justify-center">
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="px-6 py-3 bg-stone-900 text-stone-50 rounded-full text-xs font-semibold uppercase tracking-[0.15em] hover:bg-stone-800"
            >
              View My Orders
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-6 py-3 border border-stone-300 bg-white text-stone-800 rounded-full text-xs font-semibold uppercase tracking-[0.15em] hover:border-stone-900"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Require Customer Sign In Before Checkout
  if (!customer) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-stone-100 flex items-center justify-center mx-auto text-stone-800">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="font-serif text-3xl font-semibold text-stone-900">
            Sign in to Complete Checkout
          </h1>
          <p className="text-sm text-stone-600 leading-relaxed">
            Please sign in or create a quick customer account so we can link your order history and
            live delivery updates.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={() => navigate('/auth?redirect=/checkout')}
              className="px-7 py-3 bg-stone-900 text-stone-50 rounded-full text-xs font-semibold uppercase tracking-[0.15em] hover:bg-stone-800"
            >
              Sign In / Create Account
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-6 py-3 border border-stone-300 rounded-full text-xs font-semibold uppercase tracking-[0.15em] text-stone-700"
            >
              Back to Store
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-serif text-3xl font-semibold text-stone-900">Your Bag is Empty</h1>
        <p className="text-sm text-stone-500">Add items to your bag before checking out.</p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="px-6 py-3 bg-stone-900 text-stone-50 rounded-full text-xs font-semibold uppercase tracking-[0.15em]"
        >
          Browse Collection
        </button>
      </div>
    );
  }

  const activeChannel = paymentMethod === 'COD' ? codAdvanceChannel : paymentMethod;
  const advanceNow = paymentMethod === 'COD' ? deliveryCharge : grandTotal;
  const dueOnDelivery = paymentMethod === 'COD' ? Math.max(0, grandTotal - deliveryCharge) : 0;

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !address.trim()) {
      showToast('Please fill in your name, phone, and address', 'error');
      return;
    }
    if (!senderNumber.trim() || !trxId.trim()) {
      showToast(
        paymentMethod === 'COD'
          ? `Please pay the ${formatBDT(deliveryCharge)} delivery charge via ${activeChannel} and enter Sender Number & TrxID`
          : `Please enter your ${paymentMethod} sender number and TrxID`,
        'error'
      );
      return;
    }

    setSubmitting(true);
    const order = {
      id: `STQ-${Date.now().toString().slice(-6)}`,
      customerId: customer.id,
      customerEmail: customer.email,
      customerName: name.trim(),
      customerPhone: phone.trim(),
      shippingAddress: address.trim(),
      zone,
      deliveryCharge,
      items: cart,
      subtotal: cartSubtotal,
      couponCode: appliedCoupon?.code || '',
      discountAmount,
      total: grandTotal,
      paymentMethod,
      paymentChannel: activeChannel,
      advancePaid: advanceNow,
      dueOnDelivery,
      senderNumber: senderNumber.trim(),
      trxId: trxId.trim(),
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };

    await placeOrder(order);
    setSubmitting(false);
    setConfirmedOrder(order);
  };

  const mobileBankNumber =
    activeChannel === 'bKash'
      ? store.settings.bkashNumber || store.settings.phone
      : store.settings.nagadNumber || store.settings.phone;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <button
        type="button"
        onClick={() => navigate('/')}
        className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.15em] text-stone-500 hover:text-stone-900 mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Continue Shopping
      </button>

      <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-stone-900 mb-8">
        Checkout
      </h1>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Shipping & Payment */}
        <div className="lg:col-span-7 space-y-6">
          {/* Shipping Details */}
          <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-stone-900">
              <MapPin className="w-5 h-5" />
              <h2 className="font-serif text-2xl font-semibold">Shipping Details</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm focus:outline-none focus:border-stone-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1.5">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm focus:outline-none focus:border-stone-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1.5">
                Full Delivery Address
              </label>
              <textarea
                rows={3}
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House, Road, Area, Thana, District..."
                className="w-full px-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm focus:outline-none focus:border-stone-900"
              />
            </div>

            {/* Delivery Zone */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2">
                Delivery Zone
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setZone('inside')}
                  className={`p-3.5 rounded-xl border text-left transition-all flex items-center justify-between ${
                    zone === 'inside'
                      ? 'border-stone-900 bg-stone-900 text-stone-50'
                      : 'border-stone-200 bg-stone-50 text-stone-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Truck className="w-4 h-4" />
                    <span className="text-sm font-medium">Inside Dhaka</span>
                  </div>
                  <span className="text-sm font-semibold">
                    {formatBDT(store.settings.insideDhakaCharge ?? 70)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setZone('outside')}
                  className={`p-3.5 rounded-xl border text-left transition-all flex items-center justify-between ${
                    zone === 'outside'
                      ? 'border-stone-900 bg-stone-900 text-stone-50'
                      : 'border-stone-200 bg-stone-50 text-stone-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Truck className="w-4 h-4" />
                    <span className="text-sm font-medium">Outside Dhaka</span>
                  </div>
                  <span className="text-sm font-semibold">
                    {formatBDT(store.settings.outsideDhakaCharge ?? 130)}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Payment Method (COD or Manual Mobile Banking ONLY) */}
          <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-stone-900">
              <Wallet className="w-5 h-5" />
              <h2 className="font-serif text-2xl font-semibold">Payment Method</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'COD', title: 'Cash on Delivery', sub: 'Delivery charge advance', icon: <Truck className="w-4 h-4" /> },
                { id: 'bKash', title: 'bKash Send Money', sub: 'Full advance payment', icon: <BkashIcon className="w-5 h-5" /> },
                { id: 'Nagad', title: 'Nagad Send Money', sub: 'Full advance payment', icon: <NagadIcon className="w-5 h-5" /> },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  className={`p-4 rounded-xl border text-left transition-all ${
                    paymentMethod === m.id
                      ? 'border-stone-900 bg-stone-900 text-stone-50'
                      : 'border-stone-200 bg-stone-50 text-stone-800 hover:border-stone-400'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {m.icon}
                    <p className="text-sm font-semibold">{m.title}</p>
                  </div>
                  <p
                    className={`text-xs mt-1 ${
                      paymentMethod === m.id ? 'text-stone-300' : 'text-stone-500'
                    }`}
                  >
                    {m.sub}
                  </p>
                </button>
              ))}
            </div>

            <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 space-y-4">
              {paymentMethod === 'COD' && (
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-200">
                  <p className="text-xs font-semibold text-stone-800">
                    Pay Delivery Charge ({formatBDT(deliveryCharge)}) in Advance via:
                  </p>
                  <div className="flex gap-2">
                    {['bKash', 'Nagad'].map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => setCodAdvanceChannel(ch)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                          codAdvanceChannel === ch
                            ? 'bg-stone-900 text-stone-50 border-stone-900'
                            : 'bg-white text-stone-700 border-stone-200'
                        }`}
                      >
                        {ch === 'bKash' ? <BkashIcon className="w-4 h-4" /> : <NagadIcon className="w-4 h-4" />}
                        {ch}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3">
                {activeChannel === 'bKash' ? (
                  <BkashIcon className="w-7 h-7 mt-0.5" />
                ) : (
                  <NagadIcon className="w-7 h-7 mt-0.5" />
                )}
                <div className="text-sm text-stone-700 space-y-1.5 flex-1">
                  <p>
                    Send{' '}
                    <span className="font-semibold text-stone-900">{formatBDT(advanceNow)}</span>{' '}
                    {paymentMethod === 'COD' ? '(Advance Delivery Charge) ' : ''}
                    via <span className="font-semibold">{activeChannel} Send Money</span> to:
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-base font-bold text-stone-900 bg-white px-3 py-1 rounded-lg border border-stone-200">
                      {mobileBankNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyPaymentNumber(mobileBankNumber)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-900 text-stone-50 text-xs font-semibold hover:bg-stone-800 transition-colors"
                    >
                      {copiedNumber ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy Number
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-stone-500">
                    {paymentMethod === 'COD'
                      ? `Remaining ${formatBDT(dueOnDelivery)} will be collected in cash upon delivery. Enter your sender number and TrxID below.`
                      : 'Enter your sender number and Transaction ID (TrxID) below for manual order verification.'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Sender Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={senderNumber}
                    onChange={(e) => setSenderNumber(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm focus:outline-none focus:border-stone-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    Transaction ID (TrxID)
                  </label>
                  <input
                    type="text"
                    required
                    value={trxId}
                    onChange={(e) => setTrxId(e.target.value)}
                    placeholder="e.g. 9K8A7B6C5D"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm font-mono focus:outline-none focus:border-stone-900"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5">
          <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-5 sticky top-24">
            <h2 className="font-serif text-2xl font-semibold text-stone-900">Order Summary</h2>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div
                  key={`${item.productId}-${item.color}-${item.size}`}
                  className="flex items-center gap-3 text-sm"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-14 h-16 object-cover rounded-lg bg-stone-100 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-stone-900 truncate">{item.name}</p>
                    <p className="text-xs text-stone-500">
                      {item.color} • {item.size} × {item.quantity}
                    </p>
                  </div>
                  <span className="font-semibold text-stone-900">
                    {formatBDT(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Promo Code */}
            <div className="pt-4 border-t border-stone-200 space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500">
                Promo / Coupon Code
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="e.g. STYLQO10"
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm uppercase focus:outline-none focus:border-stone-900"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="px-4 py-2 bg-stone-900 text-stone-50 rounded-xl text-xs font-semibold uppercase tracking-wider hover:bg-stone-800"
                >
                  Apply
                </button>
              </div>
              {couponError && <p className="text-xs text-red-600">{couponError}</p>}
              {appliedCoupon && (
                <p className="text-xs text-emerald-700 font-medium">
                  Code {appliedCoupon.code} applied ({appliedCoupon.discountPercent}% off)
                </p>
              )}
            </div>

            {/* Totals */}
            <div className="pt-4 border-t border-stone-200 space-y-2.5 text-sm">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal</span>
                <span>{formatBDT(cartSubtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Discount ({appliedCoupon?.code})</span>
                  <span>-{formatBDT(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-stone-600">
                <span>Delivery ({zone === 'inside' ? 'Inside Dhaka' : 'Outside Dhaka'})</span>
                <span>{formatBDT(deliveryCharge)}</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-stone-200 items-baseline">
                <span className="font-semibold text-stone-900">Total</span>
                <span className="font-sans tabular-nums text-2xl font-bold text-stone-900">
                  {formatBDT(grandTotal)}
                </span>
              </div>
              {paymentMethod === 'COD' && (
                <div className="pt-2 space-y-1 text-xs">
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Pay Now ({activeChannel} Delivery Advance)</span>
                    <span className="tabular-nums">{formatBDT(advanceNow)}</span>
                  </div>
                  <div className="flex justify-between text-stone-600">
                    <span>Due on Delivery (COD)</span>
                    <span className="tabular-nums">{formatBDT(dueOnDelivery)}</span>
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 bg-stone-900 text-stone-50 rounded-full text-xs font-semibold uppercase tracking-[0.16em] hover:bg-stone-800 disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Placing Order...' : `Confirm Order (${formatBDT(grandTotal)})`}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
