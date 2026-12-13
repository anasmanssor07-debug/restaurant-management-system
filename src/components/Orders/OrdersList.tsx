import React, { useState } from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
import { OrderStatus, Order } from '../../types';
import {
  Search,
  Filter,
  Clock,
  CheckCircle2,
  ChefHat,
  Sparkles,
  XCircle,
  Receipt,
  CreditCard,
  PlusCircle,
  AlertCircle,
  FileText
} from 'lucide-react';

export const OrdersList: React.FC = () => {
  const {
    orders,
    updateOrderStatus,
    cancelOrder,
    setReceiptOrder,
    setPaymentOrder,
    requestTabAccess,
    currentRestaurant
  } = useRestaurant();

  const currencySymbol = currentRestaurant.currency || 'DH';

  const [selectedStatusFilter, setSelectedStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cancelModalOrder, setCancelModalOrder] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  // Filter orders
  const filteredOrders = orders.filter(order => {
    const matchesStatus = selectedStatusFilter === 'all' || order.status === selectedStatusFilter;
    const matchesQuery =
      order.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.tableNumber.toString().includes(searchQuery) ||
      order.orderNumber.toString().includes(searchQuery) ||
      (order.notes && order.notes.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesStatus && matchesQuery;
  });

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'new':
        return <span className="bg-blue-500/15 text-blue-400 border border-blue-500/30 px-2.5 py-1 rounded-lg text-xs font-black uppercase tracking-wider flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5 animate-spin" /> NOUVEAU</span>;
      case 'preparing':
        return <span className="bg-yellow-500/20 text-yellow-300 border border-yellow-500/40 px-2.5 py-1 rounded-lg text-xs font-black uppercase tracking-wider flex items-center gap-1.5"><ChefHat className="w-3.5 h-3.5 animate-bounce" /> EN PREPARATION</span>;
      case 'ready':
        return <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 px-2.5 py-1 rounded-lg text-xs font-black uppercase tracking-wider flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" /> PRÊT</span>;
      case 'served':
        return <span className="bg-slate-800 text-slate-300 border border-slate-700 px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"><Receipt className="w-3.5 h-3.5 text-emerald-400" /> SERVI</span>;
      case 'cancelled':
        return <span className="bg-red-500/15 text-red-400 border border-red-500/30 px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"><XCircle className="w-3.5 h-3.5" /> ANNULÉ</span>;
    }
  };

  const handleConfirmCancel = () => {
    if (cancelModalOrder) {
      cancelOrder(cancelModalOrder.id, cancelReason);
      setCancelModalOrder(null);
      setCancelReason('');
    }
  };

  const formatTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  return (
    <div className="w-full max-w-full min-w-0 space-y-5 sm:space-y-6 overflow-x-hidden">
      {/* Header Bar & Quick New Order Action */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 p-4 sm:p-5 rounded-2xl shadow-sm dark:shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-500 dark:text-yellow-400" />
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">ORDERS HISTORIC & MONITORING</h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Suivi des états: Nouveau, En préparation, Prêt, Servi et Annulé
          </p>
        </div>

        <button
          onClick={() => requestTabAccess('pos')}
          className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 dark:bg-yellow-400 dark:hover:bg-yellow-300 dark:text-zinc-950 font-bold text-xs uppercase tracking-wider rounded-lg shadow-md transition-all flex items-center justify-center gap-2"
        >
          <PlusCircle className="w-4 h-4" />
          <span>+ Nouvelle Commande</span>
        </button>
      </div>

      {/* Filters & Search Bar */}
      <div className="bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 p-3 sm:p-4 rounded-2xl shadow-sm dark:shadow-lg space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          {/* Status Tabs */}
          <div className="flex items-center space-x-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 no-scrollbar">
            {[
              { id: 'all', label: 'Toutes', count: orders.length },
              { id: 'new', label: 'Nouveau', count: orders.filter(o => o.status === 'new').length },
              { id: 'preparing', label: 'En Prép.', count: orders.filter(o => o.status === 'preparing').length },
              { id: 'ready', label: 'Prêt', count: orders.filter(o => o.status === 'ready').length },
              { id: 'served', label: 'Servi', count: orders.filter(o => o.status === 'served').length },
              { id: 'cancelled', label: 'Annulé', count: orders.filter(o => o.status === 'cancelled').length },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setSelectedStatusFilter(tab.id as any)}
                className={`px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  selectedStatusFilter === tab.id
                    ? 'bg-amber-500 text-slate-950 dark:bg-yellow-400 dark:text-zinc-950 shadow-md'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-zinc-800/80 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white border border-slate-200 dark:border-zinc-700/60'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                  selectedStatusFilter === tab.id ? 'bg-slate-950 text-amber-400 dark:bg-zinc-950 dark:text-yellow-400' : 'bg-slate-200 text-slate-700 dark:bg-zinc-900 dark:text-zinc-400'
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-slate-400 dark:text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Recherche client, table, #..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 focus:border-amber-500 text-slate-900 dark:bg-zinc-950 dark:border-zinc-800 dark:focus:border-yellow-400 dark:text-white rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Orders Grid / Cards */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 rounded-2xl p-8 sm:p-12 text-center text-slate-500 dark:text-zinc-400 shadow-sm">
          <FileText className="w-12 h-12 mx-auto text-slate-300 dark:text-zinc-600 mb-3" />
          <h3 className="text-base font-bold text-slate-800 dark:text-zinc-200">Aucune commande trouvée</h3>
          <p className="text-xs text-slate-500 dark:text-zinc-500 mt-1">Essayez de modifier vos filtres ou effectuez une autre recherche.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredOrders.map(order => (
            <div
              key={order.id}
              className={`bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-sm dark:shadow-xl flex flex-col justify-between transition-all hover:border-slate-300 dark:hover:border-zinc-700 min-w-0 ${
                order.status === 'cancelled'
                  ? 'border-rose-200 dark:border-red-500/20 opacity-75'
                  : ''
              }`}
            >
              <div className="space-y-3 min-w-0">
                {/* Order Top Bar */}
                <div className="flex items-start justify-between border-b border-slate-100 dark:border-zinc-800 pb-3 gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-mono font-bold text-amber-600 dark:text-yellow-400">#{order.orderNumber}</span>
                      <span className="bg-slate-100 text-slate-800 border border-slate-200 dark:bg-zinc-800 dark:text-zinc-100 font-extrabold text-xs px-2.5 py-1 rounded-lg dark:border-zinc-700">
                        Table {order.tableNumber > 0 ? order.tableNumber : 'Emporter'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 uppercase truncate max-w-[140px] sm:max-w-[200px]">{order.customerName}</span>
                      <span className="text-[10px] text-slate-400 dark:text-zinc-400 font-medium shrink-0">• {formatTime(order.createdAt)}</span>
                      {order.createdBy?.startsWith('Menu QR') && (
                        <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                          · QR Client
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="shrink-0">
                    {getStatusBadge(order.status)}
                  </div>
                </div>

                {/* Items List */}
                <div className="space-y-1.5 bg-slate-50 dark:bg-zinc-950 p-3 rounded-xl border border-slate-200 dark:border-zinc-800 text-xs max-h-40 overflow-y-auto min-w-0">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-start text-slate-700 dark:text-zinc-300 gap-2">
                      <div className="min-w-0 flex-1">
                        <span className="font-bold text-amber-600 dark:text-yellow-400 mr-1.5">{item.quantity}x</span>
                        <span className="font-semibold">{item.name}</span>
                        {item.selectedOption && (
                          <span className="text-[10px] text-slate-500 dark:text-zinc-400 block ml-5">Garniture: {item.selectedOption}</span>
                        )}
                        {item.customNotes && (
                          <span className="text-[10px] font-bold text-amber-900 dark:text-yellow-300 bg-amber-100 dark:bg-yellow-400/20 border border-amber-300 dark:border-yellow-400/30 px-1.5 py-0.5 rounded inline-block mt-0.5 ml-5">
                            📝 Note: {item.customNotes}
                          </span>
                        )}
                      </div>
                      <span className="font-bold text-slate-900 dark:text-zinc-200 shrink-0 ml-2">{item.price * item.quantity} {currencySymbol}</span>
                    </div>
                  ))}

                  {order.notes && (
                    <div className="pt-2 border-t border-slate-200 dark:border-zinc-800 text-[11px] text-amber-700 dark:text-amber-400/90 italic flex items-start gap-1">
                      <span className="font-bold uppercase tracking-wider not-italic text-amber-800 dark:text-amber-500 text-[9px]">Commentaire:</span>
                      <span>{order.notes}</span>
                    </div>
                  )}
                </div>

                {/* Total & Payment Badge */}
                <div className="flex items-center justify-between pt-1">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-zinc-400 block">Montant Total</span>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-lg font-bold text-slate-900 dark:text-white">{order.total} {currencySymbol}</span>
                      {order.discount > 0 && (
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 font-bold px-1.5 py-0.2 rounded">
                          -{order.discount}% Remise
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-zinc-400 block">Paiement</span>
                    {order.paymentStatus === 'paid' ? (
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-100 border border-emerald-300 dark:text-emerald-400 dark:bg-emerald-500/10 dark:border-emerald-500/30 px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Payé ({order.paymentMethod === 'card' ? 'CB' : 'Espèces'})
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-amber-800 bg-amber-100 border border-amber-300 dark:text-amber-400 dark:bg-amber-500/10 dark:border-amber-500/30 px-2 py-0.5 rounded-md">
                        En Attente
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Status Action Buttons Footer */}
              <div className="pt-4 border-t border-slate-100 dark:border-zinc-800 mt-4 space-y-2">
                <div className="grid grid-cols-2 gap-1.5">
                  {order.status === 'new' && (
                    <button
                      onClick={() => updateOrderStatus(order.id, 'preparing')}
                      className="py-1.5 px-2 bg-amber-500 hover:bg-amber-400 text-slate-950 dark:bg-yellow-400 dark:hover:bg-yellow-300 dark:text-zinc-950 font-bold text-xs rounded-lg transition-all shadow-sm"
                    >
                      En Préparation
                    </button>
                  )}
                  {order.status === 'preparing' && (
                    <button
                      onClick={() => updateOrderStatus(order.id, 'ready')}
                      className="py-1.5 px-2 bg-emerald-600 hover:bg-emerald-500 text-white dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-zinc-950 font-bold text-xs rounded-lg transition-all shadow-sm"
                    >
                      Marquer Prêt
                    </button>
                  )}
                  {order.status === 'ready' && (
                    <button
                      onClick={() => updateOrderStatus(order.id, 'served')}
                      className="py-1.5 px-2 bg-blue-600 hover:bg-blue-500 text-white dark:bg-blue-500 dark:hover:bg-blue-400 dark:text-zinc-950 font-bold text-xs rounded-lg transition-all shadow-sm"
                    >
                      Marquer Servi
                    </button>
                  )}

                  {order.paymentStatus === 'unpaid' && order.status !== 'cancelled' && (
                    <button
                      onClick={() => setPaymentOrder(order)}
                      className="py-1.5 px-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 border border-amber-300 dark:bg-yellow-400/10 dark:hover:bg-yellow-400/20 dark:text-yellow-400 dark:border-yellow-400/30 font-bold text-xs rounded-lg transition-all flex items-center justify-center gap-1"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      Encaisse / Payer
                    </button>
                  )}

                  <button
                    onClick={() => setReceiptOrder(order)}
                    className="py-1.5 px-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-200 dark:border-zinc-700 font-bold text-xs rounded-lg transition-all flex items-center justify-center gap-1"
                  >
                    <Receipt className="w-3.5 h-3.5 text-amber-600 dark:text-yellow-400" />
                    Obtenir Reçu
                  </button>

                  {order.status !== 'cancelled' && order.status !== 'served' && (
                    <button
                      onClick={() => setCancelModalOrder(order)}
                      className="py-1.5 px-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 dark:bg-red-500/10 dark:hover:bg-red-500/20 dark:text-red-400 dark:border-red-500/20 font-bold text-xs rounded-lg transition-all col-span-2 text-center"
                    >
                      Annuler Commande
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cancel Order Modal */}
      {cancelModalOrder && (
        <div className="fixed inset-0 z-50 bg-zinc-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-red-400">
              <AlertCircle className="w-6 h-6" />
              <h3 className="text-lg font-bold text-white">Annuler la commande #{cancelModalOrder.orderNumber}</h3>
            </div>
            <p className="text-xs text-zinc-300">
              Êtes-vous sûr de vouloir annuler cette commande pour la Table {cancelModalOrder.tableNumber} ({cancelModalOrder.customerName}) ?
            </p>
            <div>
              <label className="block text-xs font-bold text-zinc-400 mb-1">Motif de l'annulation:</label>
              <input
                type="text"
                placeholder="ex: Erreur de saisie, client a changé d'avis..."
                value={cancelReason}
                onChange={e => setCancelReason(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-red-400"
              />
            </div>
            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                onClick={() => setCancelModalOrder(null)}
                className="px-4 py-2 bg-zinc-800 text-zinc-300 font-bold text-xs rounded-xl hover:bg-zinc-700"
              >
                Retour
              </button>
              <button
                onClick={handleConfirmCancel}
                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white font-bold text-xs rounded-xl shadow-lg shadow-red-500/20"
              >
                Confirmer l'annulation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
