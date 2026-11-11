import React from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
import {
  Banknote,
  ShoppingBag,
  Grid,
  AlertTriangle,
  PlusCircle,
  Clock,
  ChevronRight,
  Sparkles,
  ChefHat,
  TrendingUp,
  Receipt,
  CheckCircle2,
  XCircle,
  Timer
} from 'lucide-react';
import { OrderStatus } from '../../types';

export const DashboardOverview: React.FC = () => {
  const {
    currentRestaurant,
    orders,
    tables,
    lowStockItems,
    financialSummary,
    requestTabAccess,
    updateOrderStatus,
    setPaymentOrder,
    setReceiptOrder,
    openPosForTable
  } = useRestaurant();

  const currencySymbol = currentRestaurant.currency || 'DH';

  // Metrics
  const activeOrders = orders.filter(o => o.status === 'new' || o.status === 'preparing' || o.status === 'ready');
  const newOrdersCount = orders.filter(o => o.status === 'new').length;
  const preparingOrdersCount = orders.filter(o => o.status === 'preparing').length;
  const readyOrdersCount = orders.filter(o => o.status === 'ready').length;
  const servedOrdersCount = orders.filter(o => o.status === 'served').length;
  const cancelledOrdersCount = orders.filter(o => o.status === 'cancelled').length;

  const occupiedTables = tables.filter(t => t.status === 'occupied');
  const reservedTables = tables.filter(t => t.status === 'reserved');

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'new':
        return <span className="bg-sky-100 text-sky-800 border border-sky-300 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30 px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider flex items-center gap-1"><Sparkles className="w-3 h-3 animate-spin" /> NOUVEAU</span>;
      case 'preparing':
        return <span className="bg-amber-100 text-amber-900 border border-amber-300 dark:bg-yellow-500/20 dark:text-yellow-300 dark:border-yellow-500/40 px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider flex items-center gap-1"><ChefHat className="w-3 h-3 animate-bounce" /> EN PREPARATION</span>;
      case 'ready':
        return <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-400 dark:border-emerald-500/40 px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> PRÊT A SERVIR</span>;
      case 'served':
        return <span className="bg-slate-100 text-slate-700 border border-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700 px-2 py-0.5 rounded text-[11px] font-medium uppercase tracking-wider flex items-center gap-1"><Receipt className="w-3 h-3" /> SERVI</span>;
      case 'cancelled':
        return <span className="bg-rose-100 text-rose-800 border border-rose-300 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30 px-2 py-0.5 rounded text-[11px] font-medium uppercase tracking-wider flex items-center gap-1"><XCircle className="w-3 h-3" /> ANNULÉ</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Welcome & Quick Actions Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 p-5 rounded-2xl shadow-sm dark:shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 dark:bg-yellow-400 animate-pulse"></span>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">OPERATIONS DASHBOARD</h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Tableau de bord opérationnel & suivi des commandes en temps réel
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => requestTabAccess('pos')}
            className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 dark:bg-yellow-400 dark:hover:bg-yellow-300 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-lg shadow-md transition-all flex items-center gap-2"
          >
            <PlusCircle className="w-4 h-4" />
            <span>+ Nouvelle Commande</span>
          </button>
          <button
            onClick={() => requestTabAccess('kds')}
            className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-yellow-400 border border-slate-300 dark:border-zinc-700 font-bold text-xs rounded-lg transition-colors flex items-center gap-2"
          >
            <ChefHat className="w-4 h-4 text-amber-600 dark:text-yellow-400" />
            <span>Ecran Cuisine ({newOrdersCount + preparingOrdersCount})</span>
          </button>
        </div>
      </div>

      {/* Metric Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Daily Revenue */}
        <div className="bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 rounded-2xl p-5 shadow-sm dark:shadow-lg relative overflow-hidden group hover:border-slate-300 dark:hover:border-zinc-700 transition-all">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <Banknote className="w-16 h-16 text-amber-500 dark:text-yellow-400" />
          </div>
          <p className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Chiffre d'Affaires Jour</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-amber-600 dark:text-yellow-400">{financialSummary.dailyRevenue.toLocaleString()}</span>
            <span className="text-xs font-bold text-amber-700 dark:text-yellow-500/80">{currencySymbol}</span>
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400 border-t border-slate-100 dark:border-zinc-800 pt-2">
            <span>Ticket moyen: <strong className="text-slate-800 dark:text-zinc-200">{financialSummary.averageTicketDH} {currencySymbol}</strong></span>
            <span className="text-emerald-600 dark:text-emerald-400 font-bold">+12.4% vs hier</span>
          </div>
        </div>

        {/* Metric 2: Active Orders Breakdown */}
        <div className="bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 rounded-2xl p-5 shadow-sm dark:shadow-lg relative overflow-hidden group hover:border-slate-300 dark:hover:border-zinc-700 transition-all">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Commandes En Cours</p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-slate-900 dark:text-white">{activeOrders.length}</span>
                <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">actives</span>
              </div>
            </div>
            <div className="p-2.5 bg-amber-100 dark:bg-yellow-400/10 rounded-xl border border-amber-200 dark:border-yellow-400/20">
              <ShoppingBag className="w-5 h-5 text-amber-600 dark:text-yellow-400" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-[10px] font-bold border-t border-slate-100 dark:border-zinc-800 pt-2">
            <span className="text-sky-700 dark:text-blue-400">{newOrdersCount} Nouvelles</span>
            <span className="text-amber-700 dark:text-yellow-400">{preparingOrdersCount} En Prép.</span>
            <span className="text-emerald-700 dark:text-emerald-400">{readyOrdersCount} Prêtes</span>
          </div>
        </div>

        {/* Metric 3: Tables Status */}
        <div className="bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 rounded-2xl p-5 shadow-sm dark:shadow-lg relative overflow-hidden group hover:border-slate-300 dark:hover:border-zinc-700 transition-all">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Occupation Tables</p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-amber-600 dark:text-yellow-400">{occupiedTables.length}</span>
                <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">/ {tables.length} occupées</span>
              </div>
            </div>
            <div className="p-2.5 bg-amber-100 dark:bg-yellow-400/10 rounded-xl border border-amber-200 dark:border-yellow-400/20">
              <Grid className="w-5 h-5 text-amber-600 dark:text-yellow-400" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-[10px] font-bold border-t border-slate-100 dark:border-zinc-800 pt-2">
            <span className="text-emerald-700 dark:text-emerald-400">{tables.length - occupiedTables.length - reservedTables.length} Libres</span>
            <span className="text-amber-700 dark:text-yellow-400">{occupiedTables.length} Occupées</span>
            <span className="text-violet-700 dark:text-purple-400">{reservedTables.length} Réservées</span>
          </div>
        </div>

        {/* Metric 4: Stock Warning */}
        <div className={`bg-white border dark:bg-zinc-900 rounded-2xl p-5 shadow-sm dark:shadow-lg relative overflow-hidden transition-all ${
          lowStockItems.length > 0 ? 'border-red-300 bg-red-50/50 dark:border-red-500/40 dark:bg-red-950/10' : 'border-slate-200 dark:border-zinc-800'
        }`}>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Stock Cuisine</p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className={`text-2xl font-bold ${lowStockItems.length > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                  {lowStockItems.length}
                </span>
                <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">alertes stock bas</span>
              </div>
            </div>
            <div className={`p-2.5 rounded-xl border ${lowStockItems.length > 0 ? 'bg-red-100 border-red-200 dark:bg-red-500/10 dark:border-red-500/30' : 'bg-emerald-100 border-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-500/30'}`}>
              <AlertTriangle className={`w-5 h-5 ${lowStockItems.length > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`} />
            </div>
          </div>
          <button
            onClick={() => requestTabAccess('stock')}
            className="mt-3 w-full text-left flex items-center justify-between text-[11px] font-bold text-amber-700 dark:text-yellow-400 border-t border-slate-100 dark:border-zinc-800 pt-2 hover:underline"
          >
            <span>{lowStockItems.length > 0 ? 'Gérer les réapprovisionnements' : 'Inventaire sous contrôle'}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Overview Grid: Active Orders Ticker + Quick Table Floor Map */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Active Live Orders Feed */}
        <div className="lg:col-span-2 bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 rounded-2xl p-5 shadow-sm dark:shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 pb-3">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-600 dark:text-yellow-400" />
              <h2 className="text-xs uppercase font-bold tracking-wider text-slate-500 dark:text-zinc-400">Live Order Stream</h2>
              <span className="bg-amber-100 text-amber-800 dark:bg-yellow-400/20 dark:text-yellow-400 text-xs px-2 py-0.5 rounded-full font-bold">
                {activeOrders.length}
              </span>
            </div>
            <button
              onClick={() => requestTabAccess('orders')}
              className="text-xs text-amber-700 dark:text-yellow-400 hover:underline font-bold flex items-center gap-1"
            >
              Voir tout
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {activeOrders.length === 0 ? (
            <div className="py-12 text-center text-slate-400 dark:text-zinc-500">
              <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-500/50 mb-2" />
              <p className="text-sm font-bold text-slate-600 dark:text-zinc-400">Aucune commande en attente</p>
              <p className="text-xs text-slate-400 dark:text-zinc-500 mt-1">Toutes les commandes en salle sont servies ou réglées.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[500px] overflow-y-auto pr-1">
              {activeOrders.map(order => (
                <div
                  key={order.id}
                  className="bg-slate-50 dark:bg-zinc-950 p-3 rounded-xl border-l-4 border-amber-500 dark:border-yellow-400 border border-slate-200 dark:border-zinc-800 hover:border-amber-400 flex flex-col justify-between space-y-3 transition-all"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-mono font-bold text-amber-700 dark:text-yellow-400">#{order.orderNumber}</span>
                        <span className="bg-slate-200 text-slate-800 dark:bg-zinc-800 dark:text-zinc-200 font-extrabold text-xs px-2 py-0.5 rounded border border-slate-300 dark:border-zinc-700">
                          Table {order.tableNumber}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-800 dark:text-zinc-300 mt-1 uppercase">{order.customerName}</p>
                    </div>
                    {getStatusBadge(order.status)}
                  </div>

                  {/* Item preview */}
                  <div className="space-y-1 bg-white dark:bg-zinc-900 p-2.5 rounded-lg border border-slate-200 dark:border-zinc-800 text-xs">
                    {order.items.slice(0, 3).map((item, i) => (
                      <div key={i} className="flex justify-between text-slate-700 dark:text-zinc-300">
                        <span className="truncate">
                          <strong className="text-amber-700 dark:text-yellow-400 mr-1">{item.quantity}x</strong> {item.name}
                        </span>
                        <span className="text-slate-500 dark:text-zinc-400 font-semibold">{item.price * item.quantity} DH</span>
                      </div>
                    ))}
                    {order.items.length > 3 && (
                      <p className="text-[10px] text-amber-700 dark:text-yellow-400 font-semibold pt-0.5">
                        + {order.items.length - 3} autres articles
                      </p>
                    )}
                    {order.notes && (
                      <p className="text-[10px] italic text-amber-800 dark:text-amber-400/90 pt-1 border-t border-slate-200 dark:border-zinc-800">
                        Note: "{order.notes}"
                      </p>
                    )}
                  </div>

                  {/* Card Footer Actions */}
                  <div className="flex items-center justify-between border-t border-slate-200 dark:border-zinc-800 pt-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">{order.total} {currencySymbol}</span>

                    <div className="flex items-center space-x-1.5">
                      {order.status === 'new' && (
                        <button
                          onClick={() => updateOrderStatus(order.id, 'preparing')}
                          className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 dark:bg-yellow-400 dark:hover:bg-yellow-300 text-slate-950 font-bold text-xs rounded transition-colors"
                        >
                          Lancer Prép.
                        </button>
                      )}
                      {order.status === 'preparing' && (
                        <button
                          onClick={() => updateOrderStatus(order.id, 'ready')}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded transition-colors"
                        >
                          Marquer Prêt
                        </button>
                      )}
                      {order.status === 'ready' && (
                        <button
                          onClick={() => updateOrderStatus(order.id, 'served')}
                          className="px-2.5 py-1 bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs rounded transition-colors"
                        >
                          Marquer Servi
                        </button>
                      )}
                      <button
                        onClick={() => setPaymentOrder(order)}
                        className="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-900 dark:text-yellow-400 font-bold text-xs rounded border border-slate-300 dark:border-yellow-400/30 transition-colors"
                      >
                        Payer / Reçu
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Col: Quick Table Status Grid */}
        <div className="bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 rounded-2xl p-5 shadow-sm dark:shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 pb-3">
            <div className="flex items-center gap-2">
              <Grid className="w-5 h-5 text-amber-600 dark:text-yellow-400" />
              <h2 className="text-xs uppercase font-bold tracking-wider text-slate-500 dark:text-zinc-400">Table Map</h2>
            </div>
            <button
              onClick={() => requestTabAccess('tables')}
              className="text-xs text-amber-700 dark:text-yellow-400 hover:underline font-bold"
            >
              Gérer Salle
            </button>
          </div>

          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Cliquez sur une table libre pour ouvrir la prise de commande rapide.
          </p>

          {/* Mini Table Grid */}
          <div className="grid grid-cols-3 gap-3">
            {tables.map(table => {
              const isOccupied = table.status === 'occupied';
              const isReserved = table.status === 'reserved';
              return (
                <button
                  key={table.id}
                  onClick={() => openPosForTable(table.number)}
                  className={`p-3 rounded-lg border flex flex-col items-center justify-center transition-all ${
                    isOccupied
                      ? 'bg-amber-500 text-slate-950 border-amber-600 font-bold shadow-md dark:bg-yellow-400 dark:text-zinc-950'
                      : isReserved
                      ? 'bg-slate-200 border-slate-300 text-slate-600 dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-300'
                      : 'bg-slate-50 border-slate-200 text-slate-900 dark:bg-zinc-950 dark:border-zinc-800 dark:text-white hover:border-amber-500'
                  }`}
                >
                  <span className="text-xs font-bold">T-{table.number}</span>
                  <span className={`text-[10px] uppercase font-bold mt-0.5 ${
                    isOccupied ? 'opacity-90' : isReserved ? 'text-slate-500 italic' : 'text-slate-500'
                  }`}>
                    {isOccupied ? 'Occupied' : isReserved ? 'Reserved' : 'Free'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Table Legend */}
          <div className="pt-3 border-t border-slate-200 dark:border-zinc-800 flex items-center justify-around text-[10px] uppercase font-bold text-slate-500 dark:text-zinc-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-slate-200 border border-slate-300 dark:bg-zinc-800 dark:border-zinc-700"></span>
              Libre
            </span>
            <span className="flex items-center gap-1.5 text-amber-700 dark:text-yellow-400">
              <span className="w-2 h-2 rounded-full bg-amber-500 dark:bg-yellow-400"></span>
              Occupée
            </span>
            <span className="flex items-center gap-1.5 text-slate-500 dark:text-zinc-400">
              <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-zinc-700"></span>
              Réservée
            </span>
          </div>
        </div>
      </div>
    </div>
  );

};
