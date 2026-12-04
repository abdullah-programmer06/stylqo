import React, { useState } from 'react';
import { User, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function AuthPage() {
  const { signInWithGoogle, signInCustomer, signUpCustomer, navigate } = useStore();
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const params = new URLSearchParams(window.location.search);
  const redirectTo = params.get('redirect') || '/profile';

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    const res = await signInWithGoogle();
    setLoading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    navigate(redirectTo);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (mode === 'signup') {
      const res = await signUpCustomer({ name, email, phone, password, address });
      setLoading(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      navigate(redirectTo);
    } else {
      const res = await signInCustomer({ email, password });
      setLoading(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      navigate(redirectTo);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
      <div className="bg-white border border-stone-200 rounded-2xl p-7 sm:p-9 space-y-6 shadow-xs">
        <div className="text-center space-y-2">
          <div className="w-11 h-11 rounded-full bg-stone-100 flex items-center justify-center mx-auto text-stone-900">
            <User className="w-5 h-5" />
          </div>
          <h1 className="font-serif text-3xl font-semibold text-stone-900">
            {mode === 'signin' ? 'Welcome Back' : 'Create Account'}
          </h1>
          <p className="text-xs text-stone-500">
            {mode === 'signin'
              ? 'Sign in to access your profile, saved details, and order history.'
              : 'Create your STYLQO customer account for faster checkout.'}
          </p>
        </div>

        {/* Continue with Google */}
        <button
          type="button"
          disabled={loading}
          onClick={handleGoogle}
          className="w-full py-3 px-4 rounded-full border border-stone-300 bg-white hover:border-stone-900 text-xs font-semibold text-stone-800 flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
            />
          </svg>
          Continue with Google
        </button>

        <div className="relative flex items-center justify-center">
          <span className="border-t border-stone-200 w-full" />
          <span className="bg-white px-3 text-[10px] uppercase tracking-[0.2em] text-stone-400">
            or
          </span>
          <span className="border-t border-stone-200 w-full" />
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 p-1 bg-stone-100 rounded-full">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError('');
            }}
            className={`py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-all ${
              mode === 'signin' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            className={`py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-all ${
              mode === 'signup' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500'
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Abdullah Al Baki"
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm focus:outline-none focus:border-stone-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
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
            </>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm focus:outline-none focus:border-stone-900"
            />
          </div>

          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
                Default Address (Optional)
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Dhaka, Bangladesh"
                className="w-full px-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm focus:outline-none focus:border-stone-900"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm focus:outline-none focus:border-stone-900"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-stone-900 text-stone-50 rounded-full text-xs font-semibold uppercase tracking-[0.16em] flex items-center justify-center gap-2 hover:bg-stone-800 transition-colors disabled:opacity-60"
          >
            {mode === 'signin' ? 'Sign In' : 'Create Account'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
