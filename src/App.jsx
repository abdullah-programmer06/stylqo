import React, { useEffect } from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import HomePage from './pages/HomePage';
import ProductDetailPage from './pages/ProductDetailPage';
import CheckoutPage from './pages/CheckoutPage';
import AuthPage from './pages/AuthPage';
import ProfilePage from './pages/ProfilePage';
import OrdersPage from './pages/OrdersPage';
import AdminPage from './pages/AdminPage';

function AppRouter() {
  const { path, toast, setIsCartOpen, navigate } = useStore();

  // Support legacy /cart route by opening CartDrawer and returning to home
  useEffect(() => {
    if (path === '/cart') {
      setIsCartOpen(true);
      navigate('/');
    }
  }, [path, setIsCartOpen, navigate]);

  const renderPage = () => {
    if (path === '/' || path === '') return <HomePage />;
    if (path.startsWith('/product/')) {
      const slug = decodeURIComponent(path.replace('/product/', '').split('?')[0]);
      return <ProductDetailPage slug={slug} />;
    }
    if (path === '/checkout') return <CheckoutPage />;
    if (path === '/auth') return <AuthPage />;
    if (path === '/profile') return <ProfilePage />;
    if (path === '/orders') return <OrdersPage />;
    if (path === '/admin') return <AdminPage />;
    return <HomePage />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 text-stone-900">
      <Navbar />
      <main className="flex-1">{renderPage()}</main>
      <Footer />
      <CartDrawer />

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-5 py-3 rounded-full shadow-lg text-xs font-medium tracking-wide border transition-all ${
            toast.type === 'error'
              ? 'bg-red-900 text-red-50 border-red-700'
              : 'bg-stone-900 text-stone-50 border-stone-700'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppRouter />
    </StoreProvider>
  );
}
