import { Suspense, lazy, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';

import BottomNav from './components/BottomNav';
import ChatWidget from './components/ChatWidget';
import Footer from './components/Footer';
import Header from './components/Header';
import { Skeleton } from './components/ui';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './context/ToastContext';

import Home from './pages/Home';
import Catalog from './pages/Catalog';
import ProductDetail from './pages/ProductDetail';

// Routes behind a click are split out of the first paint.
const Cart = lazy(() => import('./pages/Cart'));
const Checkout = lazy(() => import('./pages/Checkout'));
const OrderConfirmation = lazy(() => import('./pages/OrderConfirmation'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const Activate = lazy(() => import('./pages/Activate'));
const Account = lazy(() => import('./pages/Account'));
const UploadPrescription = lazy(() => import('./pages/UploadPrescription'));
const LabTests = lazy(() => import('./pages/LabTests'));
const StaticPage = lazy(() => import('./pages/StaticPage'));
const NotFound = lazy(() => import('./pages/NotFound'));

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <CartProvider>
          <ScrollToTop />
          <div className="app-shell">
            <Header />
            <main className="app-main">
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/medicines" element={<Catalog />} />
                  <Route path="/offers" element={<Catalog mode="offers" />} />
                  <Route path="/product/:slug" element={<ProductDetail />} />
                  <Route path="/cart" element={<Cart />} />
                  <Route path="/lab-tests" element={<LabTests />} />
                  <Route path="/upload-prescription" element={<UploadPrescription />} />

                  <Route
                    path="/checkout"
                    element={
                      <RequireAuth>
                        <Checkout />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/order/:id"
                    element={
                      <RequireAuth>
                        <OrderConfirmation />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/account/*"
                    element={
                      <RequireAuth>
                        <Account />
                      </RequireAuth>
                    }
                  />

                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/reset-password/:uid/:token" element={<ResetPassword />} />
                  <Route path="/activate/:uid/:token" element={<Activate />} />

                  <Route path="/about" element={<StaticPage page="about" />} />
                  <Route path="/help" element={<StaticPage page="help" />} />
                  <Route path="/legal/:slug" element={<StaticPage page="legal" />} />

                  {/* Tidy up links from the old server-rendered UI. */}
                  <Route path="/products" element={<Navigate to="/medicines" replace />} />
                  <Route path="/upload-rx" element={<Navigate to="/upload-prescription" replace />} />
                  <Route path="/accounts/profile" element={<Navigate to="/account" replace />} />
                  <Route path="/accounts/login" element={<Navigate to="/login" replace />} />

                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </main>
            <Footer />
            <BottomNav />
            <ChatWidget />
          </div>
        </CartProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

/** Every navigation starts at the top, the way a server-rendered page would. */
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }, [pathname]);
  return null;
}

function RequireAuth({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) return <RouteFallback />;
  if (!isAuthenticated) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  return children;
}

function RouteFallback() {
  return (
    <div className="container page">
      <Skeleton variant="title" />
      <div style={{ marginTop: 'var(--sp-6)' }}>
        <Skeleton variant="block" height={240} />
      </div>
    </div>
  );
}
