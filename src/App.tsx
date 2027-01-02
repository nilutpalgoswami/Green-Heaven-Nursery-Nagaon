import React, { lazy, Suspense, useEffect } from 'react';
import { NurseryProvider, useNursery } from './context/NurseryContext';
import { useRoute } from './lib/router';
import { Header } from './components/shop/Header';
import { Footer } from './components/shop/Footer';
import { CustomerAuthModal, SlideOverCartDrawer, Toasts } from './components/shop/Bits';
import { MobileBottomNav } from './components/shop/MobileBottomNav';
import { ContactSection } from './components/ContactSection';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { Home } from './pages/Home';
import { Listing } from './pages/Listing';
import { ProductPage } from './pages/ProductPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { MyOrdersPage, OrderPage } from './pages/OrderPages';
import { CareGuidesPage, PoliciesPage, WishlistPage } from './pages/InfoPages';
import { SellerGate } from './pages/SellerGate';
const SellerDashboard = lazy(() =>
  import('./components/seller/SellerDashboard').then((module) => ({ default: module.SellerDashboard }))
);

const Shell: React.FC = () => {
  const route = useRoute();
  const { isSellerAuthed, isAuthReady, getProduct } = useNursery();
  const [page, arg] = route.path;

  useEffect(() => {
    const p = page === 'product' && arg ? getProduct(arg) : undefined;
    document.title = p
      ? `${p.name} | Green Heaven Nursery`
      : 'Green Heaven Nursery | Live Plants & Nursery Care in Nagaon, Assam';
  }, [page, arg, getProduct]);

  if (page === 'seller' || page === 'admin') {
    if (!isAuthReady) {
      return <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6] text-sm text-[#0F4229]">Checking secure admin session…</div>;
    }
    return isSellerAuthed ? (
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6] text-sm text-[#0F4229]">
            Loading secure admin portal…
          </div>
        }
      >
        <SellerDashboard />
      </Suspense>
    ) : (
      <div className="min-h-screen bg-[#FAF9F6]">
        <SellerGate />
      </div>
    );
  }

  let content: React.ReactNode;
  switch (page) {
    case 'search':
    case 'shop':
      content = <Listing route={route} />;
      break;
    case 'product':
      content = <ProductPage key={arg} id={arg ?? ''} />;
      break;
    case 'cart':
      content = <CartPage />;
      break;
    case 'checkout':
      content = <CheckoutPage />;
      break;
    case 'orders':
      content = <MyOrdersPage />;
      break;
    case 'order':
      content = <OrderPage id={arg ?? ''} placed={route.query.get('placed') === '1'} />;
      break;
    case 'wishlist':
      content = <WishlistPage />;
      break;
    case 'care-guides':
      content = <CareGuidesPage />;
      break;
    case 'policies':
      content = <PoliciesPage route={route} />;
      break;
    case 'contact':
      content = <ContactSection />;
      break;
    default:
      content = (
        <>
          <Home />
          <ContactSection />
        </>
      );
  }

  const hideChrome = page === 'checkout';

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#181C18] pb-14 lg:pb-0 overflow-x-hidden">
      <Header />
      <main id="main" className="flex-1">
        {content}
      </main>
      {!hideChrome && <Footer />}
      {!hideChrome && <FloatingWhatsApp />}
      <MobileBottomNav />
      <SlideOverCartDrawer />
      <CustomerAuthModal />
      <Toasts />
    </div>
  );
};

export default function App() {
  return (
    <NurseryProvider>
      <Shell />
    </NurseryProvider>
  );
}

