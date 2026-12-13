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

const AppContent: React.FC = () => {
  const { isAuthenticated, activeTab, effectiveDeviceMode, uiDensity, pinProtectionModal, closePinModal } = useRestaurant();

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
