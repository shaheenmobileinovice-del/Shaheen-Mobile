/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HomeView } from './components/HomeView';
import { CatalogView } from './components/CatalogView';
import { ProductDetailView } from './components/ProductDetailView';
import { CartView } from './components/CartView';
import { CheckoutView } from './components/CheckoutView';
import { QuotationsView } from './components/QuotationsView';
import { AccountView } from './components/AccountView';
import { OrdersView } from './components/OrdersView';
import { WishlistView } from './components/WishlistView';
import { ContactView } from './components/ContactView';
import { SellerView } from './components/SellerView';
import { SellerStoreView } from './components/SellerStoreView';
import { AdminView } from './components/AdminView';
import { WhatsAppButton } from './components/WhatsAppButton';
import { ToastStack } from './components/ToastStack';
import { ErrorBoundary } from './components/ErrorBoundary';

function AppShell() {
  const { route } = useStore();

  const renderPage = () => {
    switch (route.path) {
      case '/shop':
        return <CatalogView />;
      case '/product':
        return <ProductDetailView />;
      case '/cart':
        return <CartView />;
      case '/checkout':
        return <CheckoutView />;
      case '/quotations':
        return <QuotationsView />;
      case '/account':
        return <AccountView />;
      case '/orders':
        return <OrdersView />;
      case '/wishlist':
        return <WishlistView />;
      case '/contact':
        return <ContactView />;
      case '/seller':
        return <SellerView />;
      case '/store':
        return <SellerStoreView />;
      case '/admin':
        return <AdminView />;
      default:
        return <HomeView />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
      <Header />
      <main className="flex-1">{renderPage()}</main>
      <Footer />
      <WhatsAppButton />
      <ToastStack />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </ErrorBoundary>
  );
}
