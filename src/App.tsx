import React from 'react';
import { RestaurantProvider, useRestaurant } from './context/RestaurantContext';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/Navigation/MobileBottomNav';
import { LoginModal } from './components/LoginModal';
import { DashboardOverview } from './components/Overview/DashboardOverview';
import { NewOrderPOS } from './components/Orders/NewOrderPOS';
import { OrdersList } from './components/Orders/OrdersList';
import { TablesView } from './components/Tables/TablesView';
import { KitchenStockView } from './components/Stock/KitchenStockView';
import { FinancialReportsView } from './components/Reports/FinancialReportsView';
import { KitchenDisplayView } from './components/KDS/KitchenDisplayView';
import { OrderReceiptModal } from './components/Orders/OrderReceiptModal';
import { PaymentModal } from './components/Orders/PaymentModal';
import { FormSettingsModal } from './components/FormSettingsModal';
import { PinProtectionModal } from './components/PinProtectionModal';
import { MenuManagementModal } from './components/Menu/MenuManagementModal';
import { MenuQRCodeModal } from './components/Menu/MenuQRCodeModal';
import { PublicMenuPage } from './components/PublicMenu/PublicMenuPage';

import { Bell, X } from 'lucide-react';

const AppContent: React.FC = () => {
  const {
    isAuthenticated,
    isAuthLoading,
    activeTab,
    effectiveDeviceMode,
    uiDensity,
    pinProtectionModal,
    closePinModal,
    newOrderNotification,
    dismissOrderNotification,
    requestTabAccess,
    currentRestaurant
  } = useRestaurant();

  if (isAuthLoading) {
    return (
      <div className="min-h-screen w-full bg-slate-100 dark:bg-zinc-950 flex flex-col items-center justify-center gap-3 text-slate-700 dark:text-zinc-300">
        <div className="w-10 h-10 rounded-full border-4 border-amber-500/30 border-t-amber-500 animate-spin" />
        <p className="text-xs font-bold uppercase tracking-wider">Restauration de votre session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <>
        <LoginModal />
        <FormSettingsModal />
      </>
    );
  }

  const getMainContainerClass = () => {
    let paddingClass = 'p-3 sm:p-5 lg:p-8 space-y-5 sm:space-y-6 pb-24 lg:pb-8';
    if (uiDensity === 'compact') paddingClass = 'p-2 sm:p-3 space-y-3 pb-20 lg:pb-6';
    if (uiDensity === 'spacious') paddingClass = 'p-4 sm:p-6 lg:p-10 space-y-7 pb-28 lg:pb-10';

    let maxWClass = 'max-w-7xl';
    switch (effectiveDeviceMode) {
      case 'mobile':
        maxWClass = 'max-w-xl';
        break;
      case 'tablet':
        maxWClass = 'max-w-5xl';
        break;
      case 'desktop':
        maxWClass = 'max-w-7xl';
        break;
      case 'kiosk':
        maxWClass = 'max-w-full';
        break;
      default:
        maxWClass = 'max-w-7xl';
    }

    return `flex-1 ${maxWClass} w-full max-w-full min-w-0 mx-auto transition-all duration-300 overflow-x-hidden ${paddingClass}`;
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-slate-100 text-slate-800 dark:bg-zinc-950 dark:text-zinc-200 flex flex-col font-sans selection:bg-amber-400 selection:text-zinc-950">
      <Header />

      {newOrderNotification && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 right-3 sm:right-6 z-50 w-[calc(100vw-1.5rem)] max-w-sm bg-emerald-600 text-white border border-emerald-400/50 rounded-2xl shadow-2xl p-3.5 flex items-start gap-3 animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <div className="p-2 rounded-xl bg-white/20 shrink-0">
            <Bell className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-black uppercase tracking-wider">
              Nouvelle commande #{newOrderNotification.orderNumber}
            </p>
            <p className="text-xs font-semibold text-emerald-50 truncate mt-0.5">
              Table {newOrderNotification.tableNumber} · {newOrderNotification.customerName}
            </p>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-xs font-black bg-white/20 px-2 py-0.5 rounded-lg">
                {newOrderNotification.total.toFixed(2)} {currentRestaurant.currency || 'DH'}
              </span>
              <button
                type="button"
                onClick={() => {
                  requestTabAccess('kds');
                  dismissOrderNotification();
                }}
                className="text-[11px] font-black uppercase tracking-wider bg-white text-emerald-800 hover:bg-emerald-50 px-2.5 py-0.5 rounded-lg transition-colors"
              >
                Voir Cuisine
              </button>
              <button
                type="button"
                onClick={() => {
                  requestTabAccess('orders');
                  dismissOrderNotification();
                }}
                className="text-[11px] font-bold text-white/90 hover:text-white underline"
              >
                Orders
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={dismissOrderNotification}
            aria-label="Fermer la notification"
            className="p-1 rounded-lg hover:bg-white/20 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <main className={getMainContainerClass()}>
        {activeTab === 'overview' && <DashboardOverview />}
        {activeTab === 'pos' && <NewOrderPOS />}
        {activeTab === 'orders' && <OrdersList />}
        {activeTab === 'tables' && <TablesView />}
        {activeTab === 'stock' && <KitchenStockView />}
        {activeTab === 'reports' && <FinancialReportsView />}
        {activeTab === 'kds' && <KitchenDisplayView />}
      </main>

      {/* Mobile Ergonomic Bottom Navigation */}
      <MobileBottomNav />

      {/* Persistent Global Modals */}
      <OrderReceiptModal />
      <PaymentModal />
      <FormSettingsModal />
      <MenuManagementModal />
      <MenuQRCodeModal />
      {pinProtectionModal && (
        <PinProtectionModal
          isOpen={pinProtectionModal.isOpen}
          onClose={closePinModal}
          targetTitle={pinProtectionModal.targetTitle}
          requiredPin={pinProtectionModal.requiredPin}
          onSuccess={pinProtectionModal.onSuccess}
        />
      )}
    </div>
  );
};

export default function App() {
  const isPublicMenuRoute =
    typeof window !== 'undefined' &&
    /^\/menu(\/|$)/i.test(window.location.pathname);

  if (isPublicMenuRoute) {
    return <PublicMenuPage />;
  }

  return (
    <RestaurantProvider>
      <AppContent />
    </RestaurantProvider>
  );
}
