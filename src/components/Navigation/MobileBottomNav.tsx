import React from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
import { AppTab } from '../../types';
import {
  LayoutDashboard,
  PlusCircle,
  Clock,
  Grid,
  ChefHat,
  PackageCheck,
  TrendingUp,
  Sliders
} from 'lucide-react';

export const MobileBottomNav: React.FC = () => {
  const {
    activeTab,
    requestTabAccess,
    requestSettingsAccess,
    orders,
    tables,
    lowStockItems,
    isMobile
  } = useRestaurant();

  const activeOrdersCount = orders.filter(o => o.status === 'new' || o.status === 'preparing').length;
  const occupiedTablesCount = tables.filter(t => t.status === 'occupied').length;

  const mobileNavItems: { id: AppTab; label: string; icon: any; badge?: number | string; highlight?: boolean; alert?: boolean }[] = [
    { id: 'overview', label: 'Aperçu', icon: LayoutDashboard },
    { id: 'pos', label: 'Commande', icon: PlusCircle, highlight: true },
    { id: 'orders', label: 'Orders', icon: Clock, badge: activeOrdersCount > 0 ? activeOrdersCount : undefined },
    { id: 'tables', label: 'Tables', icon: Grid, badge: `${occupiedTablesCount}/${tables.length}` },
    { id: 'stock', label: 'Stock', icon: PackageCheck, alert: lowStockItems.length > 0 },
    { id: 'reports', label: 'Rapports', icon: TrendingUp },
    { id: 'kds', label: 'KDS', icon: ChefHat },
  ];

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border-t border-slate-200 dark:border-zinc-800 px-1.5 py-1 shadow-lg safe-area-bottom">
      <div className="flex items-center justify-between max-w-lg mx-auto gap-0.5">
        {mobileNavItems.map(item => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => requestTabAccess(item.id)}
              className={`flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all relative flex-1 min-w-0 ${
                isActive
                  ? 'text-amber-700 dark:text-yellow-400 font-bold scale-105'
                  : item.highlight
                  ? 'text-amber-600 dark:text-yellow-400/90 font-semibold'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
              }`}
            >
              <div className={`p-1 rounded-lg relative ${
                isActive
                  ? 'bg-amber-500/15 dark:bg-yellow-400/20 text-amber-700 dark:text-yellow-400'
                  : item.highlight
                  ? 'bg-amber-500/10 text-amber-600'
                  : ''
              }`}>
                <Icon className="w-4 h-4" />

                {item.badge !== undefined && (
                  <span className="absolute -top-1 -right-1 px-1 py-0.2 bg-amber-500 text-slate-950 dark:bg-yellow-400 dark:text-zinc-950 text-[8px] font-black rounded-full min-w-3.5 text-center shadow">
                    {item.badge}
                  </span>
                )}

                {item.alert && (
                  <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-red-500 rounded-full ring-2 ring-white dark:ring-zinc-900 animate-pulse" />
                )}
              </div>
              <span className="text-[9px] tracking-tight leading-tight mt-0.5 truncate max-w-full">{item.label}</span>
            </button>
          );
        })}

        <button
          onClick={() => requestSettingsAccess()}
          className="flex flex-col items-center justify-center py-1 px-1 rounded-xl text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200 transition-all flex-1 min-w-0"
          title="Paramètres de Forme & Écran"
        >
          <div className="p-1 rounded-lg">
            <Sliders className="w-4 h-4" />
          </div>
          <span className="text-[9px] tracking-tight leading-tight mt-0.5 truncate max-w-full">Format</span>
        </button>
      </div>
    </div>
  );
};

