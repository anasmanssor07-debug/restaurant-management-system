import React, { useState, useEffect, useRef } from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
import { OrderStatus } from '../../types';
import { ChefHat, CheckCircle2, Clock, Sparkles, AlertCircle, ArrowRight, RefreshCw, Radio, Bell } from 'lucide-react';

// Web Audio API kitchen chime for new orders
function playKitchenChime() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // First Tone (D5 - 587.33Hz)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now);
    gain1.gain.setValueAtTime(0.2, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.45);

    // Second Tone (A5 - 880Hz)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, now + 0.12);
    gain2.gain.setValueAtTime(0.25, now + 0.12);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.12);
    osc2.stop(now + 0.75);
  } catch {}
}

export const KitchenDisplayView: React.FC = () => {
  const { orders, updateOrderStatus, syncServerState } = useRestaurant();
  const [isSyncing, setIsSyncing] = useState(false);
  const [newOrderAlert, setNewOrderAlert] = useState<string | null>(null);
  const prevCountRef = useRef<number>(orders.length);

  // Play audio chime and show flash notification when a new order arrives live
  useEffect(() => {
    if (orders.length > prevCountRef.current) {
      const latestOrder = orders[0];
      playKitchenChime();
      if (latestOrder) {
        setNewOrderAlert(`Nouvelle commande #${latestOrder.orderNumber} reçue !`);
        const timer = setTimeout(() => setNewOrderAlert(null), 4000);
        return () => clearTimeout(timer);
      }
    }
    prevCountRef.current = orders.length;
  }, [orders]);

  const handleManualRefresh = async () => {
    setIsSyncing(true);
    try {
      await syncServerState();
    } finally {
      setTimeout(() => setIsSyncing(false), 500);
    }
  };

  // Active kitchen orders
  const kitchenOrders = orders.filter(o => o.status === 'new' || o.status === 'preparing' || o.status === 'ready');

  const newOrders = kitchenOrders.filter(o => o.status === 'new');
  const preparingOrders = kitchenOrders.filter(o => o.status === 'preparing');
  const readyOrders = kitchenOrders.filter(o => o.status === 'ready');

  const getElapsedTimeInMinutes = (createdAt: string) => {
    try {
      const diffMs = Date.now() - new Date(createdAt).getTime();
      return Math.floor(diffMs / 60000);
    } catch {
      return 0;
    }
  };

  return (
    <div className="w-full max-w-full min-w-0 space-y-5 sm:space-y-6 overflow-x-hidden">
      {/* Real-Time New Order Toast */}
      {newOrderAlert && (
        <div className="bg-emerald-500 text-slate-950 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black flex items-center justify-between shadow-lg animate-bounce">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 animate-spin" />
            <span>{newOrderAlert}</span>
          </div>
          <button
            onClick={() => setNewOrderAlert(null)}
            className="text-slate-900 hover:text-white font-bold ml-2 text-xs uppercase"
          >
            Fermer
          </button>
        </div>
      )}

      {/* Top Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 p-4 sm:p-5 rounded-2xl shadow-sm dark:shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 sm:p-3 bg-amber-500 text-slate-950 dark:bg-yellow-400 dark:text-zinc-950 rounded-xl font-bold shrink-0">
            <ChefHat className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">KITCHEN & BAR DISPLAY (KDS)</h1>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                LIVE
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Gestion en direct de la préparation des plats et boissons
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap text-xs font-bold">
          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={isSyncing}
            title="Actualiser les commandes manuellement"
            className="p-1.5 sm:px-2.5 sm:py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-200 rounded-xl transition-all flex items-center gap-1.5 font-bold"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-amber-500' : ''}`} />
            <span className="hidden sm:inline">Actualiser</span>
          </button>

          <span className="bg-blue-100 text-blue-900 border border-blue-300 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/30 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl">
            {newOrders.length} À Lancer
          </span>
          <span className="bg-amber-100 text-amber-900 border border-amber-300 dark:bg-yellow-400/20 dark:text-yellow-300 dark:border-yellow-400/30 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl">
            {preparingOrders.length} En Prép.
          </span>
          <span className="bg-emerald-100 text-emerald-900 border border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl">
            {readyOrders.length} Prêts
          </span>
        </div>
      </div>

      {/* 3 Columns Display */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Column 1: New Orders */}
        <div className="space-y-4">
          <div className="bg-white border border-blue-300 dark:bg-zinc-900 dark:border-blue-500/30 p-3 rounded-2xl flex items-center justify-between shadow-sm">
            <h2 className="text-sm font-bold text-blue-700 dark:text-blue-400 flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              1. Nouvelles Commandes ({newOrders.length})
            </h2>
          </div>

          <div className="space-y-3">
            {newOrders.map(order => {
              const elapsedMins = getElapsedTimeInMinutes(order.createdAt);
              return (
                <div key={order.id} className="bg-white border border-blue-300 dark:bg-zinc-900 dark:border-blue-500/40 rounded-2xl p-4 shadow-sm dark:shadow-xl space-y-3">
                  <div className="flex items-start justify-between border-b border-slate-200 dark:border-zinc-800 pb-2">
                    <div>
                      <span className="text-lg font-bold text-amber-700 dark:text-yellow-400">#{order.orderNumber}</span>
                      <span className="text-xs font-bold text-slate-700 dark:text-zinc-300 ml-2">Table {order.tableNumber}</span>
                    </div>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-md ${
                      elapsedMins > 15 ? 'bg-rose-100 text-rose-800 border border-rose-300 dark:bg-red-500/20 dark:text-red-400 dark:border-red-500/30' : 'bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300'
                    }`}>
                      {elapsedMins} min
                    </span>
                  </div>

                  <div className="space-y-1.5 text-sm font-semibold text-slate-800 dark:text-zinc-100">
                    {order.items.map((item, i) => (
                      <div key={i} className="space-y-0.5 border-b border-slate-100 dark:border-zinc-800/50 pb-1 last:border-0 last:pb-0">
                        <div className="flex justify-between items-start">
                          <span><strong className="text-amber-700 dark:text-yellow-400 mr-1.5">{item.quantity}x</strong> {item.name}</span>
                          {item.selectedOption && <span className="text-xs text-slate-500 dark:text-zinc-400">({item.selectedOption})</span>}
                        </div>
                        {item.customNotes && (
                          <div className="text-[11px] text-amber-900 dark:text-yellow-200 bg-amber-100 dark:bg-yellow-400/20 border border-amber-300 dark:border-yellow-400/30 px-2 py-0.5 rounded font-bold inline-flex items-center gap-1">
                            <span>📝 Note:</span>
                            <span>{item.customNotes}</span>
                          </div>
                        )}
                      </div>
                    ))}
                    {order.notes && (
                      <p className="text-xs italic text-amber-900 bg-amber-50 p-2 rounded-lg border border-amber-200 dark:text-yellow-300 dark:bg-yellow-400/10 dark:border-yellow-400/20 mt-2">
                        ⚠ "{order.notes}"
                      </p>
                    )}
                  </div>

                  <button
                    onClick={() => updateOrderStatus(order.id, 'preparing')}
                    className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 dark:bg-yellow-400 dark:hover:bg-yellow-300 dark:text-zinc-950 font-bold text-xs uppercase tracking-wider rounded-lg transition-all shadow-md flex items-center justify-center gap-1.5"
                  >
                    <span>Lancer la Préparation</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Column 2: In Preparation */}
        <div className="space-y-4">
          <div className="bg-white border border-amber-300 dark:bg-zinc-900 dark:border-yellow-400/30 p-3 rounded-2xl flex items-center justify-between shadow-sm">
            <h2 className="text-sm font-bold text-amber-700 dark:text-yellow-400 flex items-center gap-2">
              <ChefHat className="w-4 h-4" />
              2. En Cours de Préparation ({preparingOrders.length})
            </h2>
          </div>

          <div className="space-y-3">
            {preparingOrders.map(order => {
              const elapsedMins = getElapsedTimeInMinutes(order.createdAt);
              return (
                <div key={order.id} className="bg-white border border-amber-300 dark:bg-zinc-900 dark:border-yellow-400/40 rounded-2xl p-4 shadow-sm dark:shadow-xl space-y-3">
                  <div className="flex items-start justify-between border-b border-slate-200 dark:border-zinc-800 pb-2">
                    <div>
                      <span className="text-lg font-bold text-amber-700 dark:text-yellow-400">#{order.orderNumber}</span>
                      <span className="text-xs font-bold text-slate-700 dark:text-zinc-300 ml-2">Table {order.tableNumber}</span>
                    </div>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 dark:bg-yellow-400/20 dark:text-yellow-300">
                      {elapsedMins} min
                    </span>
                  </div>

                  <div className="space-y-1.5 text-sm font-semibold text-slate-800 dark:text-zinc-100">
                    {order.items.map((item, i) => (
                      <div key={i} className="space-y-0.5 border-b border-slate-100 dark:border-zinc-800/50 pb-1 last:border-0 last:pb-0">
                        <div className="flex justify-between items-start">
                          <span><strong className="text-amber-700 dark:text-yellow-400 mr-1.5">{item.quantity}x</strong> {item.name}</span>
                          {item.selectedOption && <span className="text-xs text-slate-500 dark:text-zinc-400">({item.selectedOption})</span>}
                        </div>
                        {item.customNotes && (
                          <div className="text-[11px] text-amber-900 dark:text-yellow-200 bg-amber-100 dark:bg-yellow-400/20 border border-amber-300 dark:border-yellow-400/30 px-2 py-0.5 rounded font-bold inline-flex items-center gap-1">
                            <span>📝 Note:</span>
                            <span>{item.customNotes}</span>
                          </div>
                        )}
                      </div>
                    ))}
                    {order.notes && (
                      <p className="text-xs italic text-amber-900 bg-amber-50 p-2 rounded-lg border border-amber-200 dark:text-yellow-300 dark:bg-yellow-400/10 dark:border-yellow-400/20 mt-2">
                        ⚠ "{order.notes}"
                      </p>
                    )}
                  </div>

                  <button
                    onClick={() => updateOrderStatus(order.id, 'ready')}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-zinc-950 font-bold text-xs uppercase tracking-wider rounded-lg transition-all shadow-md flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Marquer Prêt à Servir</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Column 3: Ready to Serve */}
        <div className="space-y-4">
          <div className="bg-white border border-emerald-300 dark:bg-zinc-900 dark:border-emerald-500/30 p-3 rounded-2xl flex items-center justify-between shadow-sm">
            <h2 className="text-sm font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              3. Prêt à Servir ({readyOrders.length})
            </h2>
          </div>

          <div className="space-y-3">
            {readyOrders.map(order => (
              <div key={order.id} className="bg-white border border-emerald-300 dark:bg-zinc-900 dark:border-emerald-500/40 rounded-2xl p-4 shadow-sm dark:shadow-xl space-y-3">
                <div className="flex items-start justify-between border-b border-slate-200 dark:border-zinc-800 pb-2">
                  <div>
                    <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400">#{order.orderNumber}</span>
                    <span className="text-xs font-bold text-slate-700 dark:text-zinc-300 ml-2">Table {order.tableNumber}</span>
                  </div>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-300">
                    PRÊT
                  </span>
                </div>

                <div className="space-y-1 text-xs font-medium text-slate-700 dark:text-zinc-300">
                  {order.items.map((item, i) => (
                    <div key={i} className="flex justify-between">
                      <span>{item.quantity}x {item.name}</span>
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => updateOrderStatus(order.id, 'served')}
                  className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-200 font-bold text-xs rounded-lg border border-slate-300 dark:border-zinc-700 transition-all"
                >
                  Envoyé en Salle / Servi
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
