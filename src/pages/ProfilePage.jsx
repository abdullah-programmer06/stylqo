import React, { useState } from 'react';
import { LogOut, Package, Save, User } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function ProfilePage() {
  const { customer, updateCustomerProfile, signOutCustomer, navigate } = useStore();

  const [name, setName] = useState(customer?.name || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [address, setAddress] = useState(customer?.address || '');

  if (!customer) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-serif text-3xl font-semibold text-stone-900">Sign In Required</h1>
        <p className="text-sm text-stone-500">Sign in to view and manage your profile.</p>
        <button
          type="button"
          onClick={() => navigate('/auth?redirect=/profile')}
          className="px-6 py-3 bg-stone-900 text-stone-50 rounded-full text-xs font-semibold uppercase tracking-[0.15em]"
        >
          Sign In
        </button>
      </div>
    );
  }

  const handleSave = (e) => {
    e.preventDefault();
    updateCustomerProfile({ name: name.trim(), phone: phone.trim(), address: address.trim() });
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-stone-900 text-stone-50 flex items-center justify-center">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-serif text-3xl font-semibold text-stone-900">{customer.name}</h1>
            <p className="text-xs text-stone-500">{customer.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/orders')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-stone-200 bg-white text-xs font-medium text-stone-800 hover:border-stone-900"
          >
            <Package className="w-4 h-4" /> My Orders
          </button>
          <button
            type="button"
            onClick={() => {
              signOutCustomer();
              navigate('/');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-stone-200 bg-white text-xs font-medium text-red-700 hover:border-red-300"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 space-y-4"
      >
        <h2 className="font-serif text-2xl font-semibold text-stone-900">Account Details</h2>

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
              className="w-full px-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm focus:outline-none focus:border-stone-900"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1.5">
            Default Shipping Address
          </label>
          <textarea
            rows={3}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm focus:outline-none focus:border-stone-900"
          />
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 px-6 py-3 bg-stone-900 text-stone-50 rounded-full text-xs font-semibold uppercase tracking-[0.15em] hover:bg-stone-800"
        >
          <Save className="w-4 h-4" /> Save Profile
        </button>
      </form>
    </div>
  );
}
