import React, { useState } from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
import { PaymentMethod } from '../../types';
import { CreditCard, Banknote, Smartphone, Check, X, Calculator, Receipt } from 'lucide-react';

export const PaymentModal: React.FC = () => {
  const { paymentOrder, setPaymentOrder, processPayment } = useRestaurant();
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [amountTendered, setAmountTendered] = useState<number>(paymentOrder ? paymentOrder.total : 0);

  if (!paymentOrder) return null;

  const changeDue = Math.max(0, amountTendered - paymentOrder.total);

  const handleConfirmPayment = () => {
    processPayment(paymentOrder.id, method, amountTendered);
    setPaymentOrder(null);
  };

  const quickAmounts = [
    paymentOrder.total,
    Math.ceil(paymentOrder.total / 10) * 10,
    Math.ceil(paymentOrder.total / 50) * 50,
    Math.ceil(paymentOrder.total / 100) * 100,
    200,
    500
  ].filter((val, idx, self) => val >= paymentOrder.total && self.indexOf(val) === idx);

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div>
            <span className="text-[10px] font-bold uppercase text-yellow-400">Règlement de Commande</span>
            <h3 className="text-lg font-bold text-white">Commande #{paymentOrder.orderNumber} - Table {paymentOrder.tableNumber}</h3>
          </div>
          <button
            onClick={() => setPaymentOrder(null)}
            className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Total Display Box */}
        <div className="bg-zinc-950 border border-zinc-800 p-4 rounded-xl text-center">
          <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Montant Total à Encaisser</span>
          <div className="text-3xl font-bold text-yellow-400 mt-1">{paymentOrder.total} DH</div>
          <p className="text-[11px] text-zinc-400 mt-0.5">{paymentOrder.customerName} ({paymentOrder.items.length} articles)</p>
        </div>

        {/* Payment Method Selector */}
        <div>
          <label className="block text-xs font-bold text-zinc-300 uppercase tracking-wider mb-2">
            Mode de Paiement
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'cash', label: 'Espèces', icon: Banknote },
              { id: 'card', label: 'Carte (CB)', icon: CreditCard },
              { id: 'mobile', label: 'Mobile / Virement', icon: Smartphone },
            ].map(pm => {
              const Icon = pm.icon;
              const isSelected = method === pm.id;
              return (
                <button
                  key={pm.id}
                  onClick={() => setMethod(pm.id as PaymentMethod)}
                  className={`p-3 rounded-xl border flex flex-col items-center justify-center space-y-1 transition-all ${
                    isSelected
                      ? 'bg-yellow-400 text-zinc-950 border-yellow-300 font-bold shadow-md'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-xs">{pm.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Cash Tendered & Change Calculator */}
        {method === 'cash' && (
          <div className="bg-zinc-950 border border-zinc-800 p-4 rounded-xl space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-zinc-300">
              <span className="flex items-center gap-1">
                <Calculator className="w-4 h-4 text-yellow-400" />
                Montant Reçu du Client:
              </span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  value={amountTendered}
                  onChange={e => setAmountTendered(Number(e.target.value))}
                  className="w-24 bg-zinc-900 border border-zinc-700 text-right text-yellow-400 font-bold rounded-lg p-1.5 focus:outline-none focus:border-yellow-400 text-sm"
                />
                <span>DH</span>
              </div>
            </div>

            {/* Quick Bill Selectors */}
            <div className="flex flex-wrap gap-1.5">
              {quickAmounts.map(amt => (
                <button
                  key={amt}
                  onClick={() => setAmountTendered(amt)}
                  className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 text-xs font-bold rounded-lg"
                >
                  {amt} DH
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-zinc-800 text-xs">
              <span className="font-bold text-zinc-400">Monnaie à Rendre:</span>
              <span className="text-base font-bold text-emerald-400">{changeDue.toFixed(0)} DH</span>
            </div>
          </div>
        )}

        {/* Action Button */}
        <div className="pt-2">
          <button
            onClick={handleConfirmPayment}
            className="w-full py-3.5 bg-yellow-400 hover:bg-yellow-300 text-zinc-950 font-bold text-sm uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
          >
            <Check className="w-5 h-5" />
            <span>Valider le Paiement ({paymentOrder.total} DH)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
