import React, { useState } from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
import { FinancialReportPrintModal } from './FinancialReportPrintModal';
import {
  TrendingUp,
  Banknote,
  ShoppingBag,
  Calendar,
  Download,
  Printer,
  PieChart as PieIcon,
  BarChart3,
  Award,
  CreditCard,
  DollarSign,
  RotateCcw,
  AlertTriangle,
  Lock,
  CheckCircle2,
  X
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell
} from 'recharts';

export const FinancialReportsView: React.FC = () => {
  const {
    financialSummary,
    currentRestaurant,
    resetFinancialAndOrdersStatistics,
    reportsPin
  } = useRestaurant();

  const currencySymbol = currentRestaurant.currency || 'DH';
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  // Reset Modal State
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetPinInput, setResetPinInput] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);

  const handleOpenResetModal = () => {
    setResetPinInput('');
    setResetError('');
    setResetSuccess(false);
    setIsResetModalOpen(true);
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');

    const cleanInput = resetPinInput.trim();
    const activeReportsPin = currentRestaurant.reportsPin || reportsPin || '4321';

    // Verify against reports PIN locally or establishment password / admin PIN server-side
    let isValid = cleanInput === activeReportsPin;

    if (!isValid && cleanInput) {
      try {
        const verifyRes = await fetch('/api/accounts/verify-password', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ passwordPin: cleanInput })
        });
        const verifyJson = await verifyRes.json().catch(() => null);
        isValid = Boolean(verifyRes.ok && verifyJson?.valid);
      } catch {
        setResetError('Impossible de vérifier le mot de passe auprès du serveur.');
        return;
      }
    }

    if (!isValid) {
      setResetError("Mot de passe ou code PIN incorrect. Veuillez saisir le mot de passe de l'établissement ou le code des rapports.");
      return;
    }

    try {
      await resetFinancialAndOrdersStatistics();
      setResetSuccess(true);
      setTimeout(() => {
        setIsResetModalOpen(false);
        setResetSuccess(false);
      }, 1500);
    } catch (err: any) {
      setResetError(err.message || 'Erreur lors de la réinitialisation.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 p-5 rounded-2xl shadow-sm dark:shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-amber-600 dark:text-yellow-400" />
            <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight uppercase">
              Rapports Financiers & Statistiques (Admin)
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Indicateurs financiers quotidiens et mensuels, récapitulatif des ventes et clôture de caisse
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Print Button */}
          <button
            onClick={() => setIsPrintModalOpen(true)}
            className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 dark:bg-yellow-400 dark:hover:bg-yellow-300 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center gap-2"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimer le Bilan Financier</span>
          </button>

          {/* Reset all stats to 0 Button */}
          <button
            onClick={handleOpenResetModal}
            title="Remettre le chiffre d'affaires et l'historique des commandes à zéro"
            className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-red-500/10 dark:hover:bg-red-500/20 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30 font-bold text-xs uppercase tracking-wider rounded-xl transition-all flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            <span>Remise à 0 des Statistiques</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 rounded-2xl p-5 shadow-sm dark:shadow-lg">
          <p className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">
            Chiffre d'Affaires du Jour
          </p>
          <div className="mt-2 text-2xl font-black text-amber-600 dark:text-yellow-400">
            {financialSummary.dailyRevenue.toLocaleString()} {currencySymbol}
          </div>
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-2">
            En direct • {financialSummary.totalOrdersToday} commandes réglées
          </p>
        </div>

        <div className="bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 rounded-2xl p-5 shadow-sm dark:shadow-lg">
          <p className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">
            Chiffre d'Affaires Mensuel
          </p>
          <div className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
            {financialSummary.monthlyRevenue.toLocaleString()} {currencySymbol}
          </div>
          <p className="text-[11px] text-amber-600 dark:text-yellow-400 font-semibold mt-2">
            Période en cours
          </p>
        </div>

        <div className="bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 rounded-2xl p-5 shadow-sm dark:shadow-lg">
          <p className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">
            Panier Moyen / Ticket
          </p>
          <div className="mt-2 text-2xl font-black text-amber-600 dark:text-yellow-400">
            {financialSummary.averageTicketDH} {currencySymbol}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-2">
            Basé sur les ventes enregistrées
          </p>
        </div>

        <div className="bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 rounded-2xl p-5 shadow-sm dark:shadow-lg">
          <p className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">
            Commandes Totales
          </p>
          <div className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
            {financialSummary.totalOrdersToday}
          </div>
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-2">
            Service actif
          </p>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Monthly Financial Insights */}
        <div className="bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 rounded-2xl p-5 shadow-sm dark:shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 pb-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-amber-600 dark:text-yellow-400" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Evolution Mensuelle du Chiffre d'Affaires ({currencySymbol})
              </h2>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={financialSummary.monthlyData}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FACC15" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#FACC15" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:stroke-zinc-800" />
                <XAxis dataKey="month" stroke="#64748b" className="dark:stroke-zinc-400" fontSize={11} />
                <YAxis stroke="#64748b" className="dark:stroke-zinc-400" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#d97706', borderRadius: '12px', color: '#0f172a' }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name={`Revenu (${currencySymbol})`}
                  stroke="#d97706"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorRevenue)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Category Breakdown */}
        <div className="bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 rounded-2xl p-5 shadow-sm dark:shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 pb-3">
            <div className="flex items-center gap-2">
              <PieIcon className="w-5 h-5 text-amber-600 dark:text-yellow-400" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Répartition des Ventes par Catégorie
              </h2>
            </div>
          </div>

          <div className="h-64 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={financialSummary.categorySales} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:stroke-zinc-800" />
                <XAxis type="number" stroke="#64748b" className="dark:stroke-zinc-400" fontSize={11} />
                <YAxis dataKey="category" type="category" stroke="#64748b" className="dark:stroke-zinc-400" fontSize={10} width={110} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#d97706', borderRadius: '12px', color: '#0f172a' }} />
                <Bar dataKey="amount" name={`Ventes (${currencySymbol})`} fill="#d97706" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Leaderboard & Payment Methods Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Top Selling Menu Items Leaderboard */}
        <div className="lg:col-span-2 bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 rounded-2xl p-5 shadow-sm dark:shadow-xl space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-zinc-800 pb-3">
            <Award className="w-5 h-5 text-amber-600 dark:text-yellow-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Palmarès des Plats & Boissons les Plus Vendus
            </h2>
          </div>

          <div className="space-y-2">
            {financialSummary.topSellingItems.length === 0 ? (
              <p className="text-xs italic text-slate-400 py-4 text-center">
                Aucune vente enregistrée pour le moment.
              </p>
            ) : (
              financialSummary.topSellingItems.map((item, idx) => (
                <div key={idx} className="bg-slate-50 border border-slate-200 dark:bg-zinc-950 dark:border-zinc-800 p-3 rounded-xl flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-3">
                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold ${
                      idx === 0 ? 'bg-amber-500 text-slate-950 dark:bg-yellow-400 dark:text-zinc-950' : 'bg-slate-200 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300'
                    }`}>
                      #{idx + 1}
                    </span>
                    <div>
                      <h5 className="font-bold text-slate-900 dark:text-white">{item.name}</h5>
                      <span className="text-[11px] text-slate-500 dark:text-zinc-400">{item.count} portions servies</span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-sm font-bold text-amber-700 dark:text-yellow-400">{item.revenue} {currencySymbol}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Col: Payment Breakdown */}
        <div className="bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 rounded-2xl p-5 shadow-sm dark:shadow-xl space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-zinc-800 pb-3">
            <CreditCard className="w-5 h-5 text-amber-600 dark:text-yellow-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Répartition des Modes de Règlement
            </h2>
          </div>

          <div className="space-y-3">
            {financialSummary.paymentBreakdown.map((pb, idx) => (
              <div key={idx} className="bg-slate-50 dark:bg-zinc-950 p-3 rounded-xl border border-slate-200 dark:border-zinc-800 space-y-1">
                <div className="flex justify-between text-xs font-bold text-slate-700 dark:text-zinc-300">
                  <span>{pb.method}</span>
                  <span className="text-amber-700 dark:text-yellow-400 font-bold">{pb.amount} {currencySymbol}</span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-zinc-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-amber-500 dark:bg-yellow-400 h-full rounded-full"
                    style={{
                      width: `${Math.min(100, (pb.amount / Math.max(1, financialSummary.dailyRevenue)) * 100)}%`
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Printable Sheet Modal */}
      <FinancialReportPrintModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
      />

      {/* Security Confirmation Modal for Full Statistics Reset */}
      {isResetModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-zinc-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-rose-100 text-rose-700 dark:bg-red-500/20 dark:text-red-400 rounded-xl">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Remise à 0 des Statistiques
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Réinitialisation complète de l'établissement
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsResetModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-rose-50 dark:bg-red-500/10 border border-rose-200 dark:border-red-500/20 rounded-xl text-xs text-rose-800 dark:text-rose-300 space-y-1">
              <p className="font-bold">Attention, cette opération est irréversible :</p>
              <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                <li>Remet le chiffre d'affaires du jour et mensuel à 0 {currencySymbol}</li>
                <li>Efface l'historique complet des commandes</li>
                <li>Libère l'ensemble des tables de la salle</li>
                <li>Réinitialise la ventilation des encaissements</li>
              </ul>
            </div>

            <form onSubmit={handleConfirmReset} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-yellow-400" />
                  <span>Mot de passe Établissement ou Code PIN Rapports :</span>
                </label>
                <input
                  type="password"
                  required
                  autoFocus
                  placeholder="Saisissez votre code..."
                  value={resetPinInput}
                  onChange={e => setResetPinInput(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 text-slate-900 dark:text-white rounded-xl p-3 text-sm font-mono tracking-widest text-center focus:outline-none focus:border-rose-500"
                />
              </div>

              {resetError && (
                <div className="p-2.5 bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-300 text-xs font-bold rounded-lg flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{resetError}</span>
                </div>
              )}

              {resetSuccess && (
                <div className="p-2.5 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-xs font-bold rounded-lg flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Statistiques remises à 0 avec succès !</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsResetModalOpen(false)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 font-bold text-xs rounded-xl transition-all"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Confirmer la remise à 0</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
