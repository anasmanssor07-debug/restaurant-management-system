import React, { useRef } from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
import { FinancialSummary } from '../../types';
import {
  Printer,
  X,
  FileText,
  Download,
  CheckCircle2,
  Calendar,
  Building2,
  Phone,
  MapPin,
  TrendingUp,
  Receipt,
  CreditCard,
  Banknote,
  Smartphone
} from 'lucide-react';

interface FinancialReportPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const FinancialReportPrintModal: React.FC<FinancialReportPrintModalProps> = ({
  isOpen,
  onClose
}) => {
  const { currentRestaurant, financialSummary, orders } = useRestaurant();
  const printAreaRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const currencySymbol = currentRestaurant.currency || 'DH';
  const now = new Date();
  const formattedDate = now.toLocaleDateString('fr-FR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  const formattedTime = now.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit'
  });

  // Safe Print Trigger
  const handlePrint = () => {
    // If inside an iframe where window.print() might be restricted or print whole viewport,
    // open a dedicated clean print window with just this financial sheet!
    try {
      const printContent = printAreaRef.current?.innerHTML;
      if (!printContent) {
        window.print();
        return;
      }

      const printWindow = window.open('', '_blank', 'width=800,height=900');
      if (printWindow) {
        printWindow.document.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>Bilan Financier - ${currentRestaurant.restaurantName}</title>
              <meta charset="utf-8" />
              <style>
                body {
                  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
                  color: #111827;
                  background: #ffffff;
                  margin: 0;
                  padding: 24px;
                }
                .print-card {
                  max-width: 680px;
                  margin: 0 auto;
                  border: 1px solid #e5e7eb;
                  border-radius: 12px;
                  padding: 24px;
                }
                .header-title {
                  font-size: 20px;
                  font-weight: 800;
                  text-transform: uppercase;
                  letter-spacing: 1px;
                  margin: 0;
                  color: #111827;
                }
                .meta-text {
                  font-size: 12px;
                  color: #6b7280;
                  margin: 4px 0 0 0;
                }
                .divider {
                  border-top: 1px dashed #d1d5db;
                  margin: 16px 0;
                }
                .kpi-grid {
                  display: grid;
                  grid-template-columns: repeat(3, 1fr);
                  gap: 12px;
                  margin: 16px 0;
                }
                .kpi-box {
                  background: #f9fafb;
                  border: 1px solid #e5e7eb;
                  border-radius: 8px;
                  padding: 12px;
                  text-align: center;
                }
                .kpi-val {
                  font-size: 18px;
                  font-weight: 800;
                  color: #d97706;
                  margin-top: 4px;
                }
                .kpi-label {
                  font-size: 10px;
                  font-weight: 700;
                  text-transform: uppercase;
                  color: #6b7280;
                }
                table {
                  width: 100%;
                  border-collapse: collapse;
                  font-size: 12px;
                  margin-top: 8px;
                }
                th, td {
                  padding: 8px 10px;
                  text-align: left;
                  border-bottom: 1px solid #f3f4f6;
                }
                th {
                  background: #f3f4f6;
                  font-weight: 700;
                  text-transform: uppercase;
                  font-size: 10px;
                  color: #4b5563;
                }
                .text-right {
                  text-align: right;
                }
                .signature-area {
                  margin-top: 36px;
                  display: flex;
                  justify-content: space-between;
                  font-size: 11px;
                  color: #6b7280;
                }
                .signature-box {
                  width: 200px;
                  border-top: 1px solid #9ca3af;
                  padding-top: 6px;
                  text-align: center;
                }
                @media print {
                  body { padding: 0; }
                  .print-card { border: none; padding: 0; }
                }
              </style>
            </head>
            <body>
              <div class="print-card">
                ${printContent}
              </div>
              <script>
                window.onload = function() {
                  window.focus();
                  window.print();
                  setTimeout(function() { window.close(); }, 500);
                };
              </script>
            </body>
          </html>
        `);
        printWindow.document.close();
      } else {
        // Fallback standard print
        window.print();
      }
    } catch (e) {
      window.print();
    }
  };

  // Export as text summary
  const handleExportTextSummary = () => {
    const textReport = `=====================================================
BILAN FINANCIER & STATISTIQUES OFFICIELLES
Établissement: ${currentRestaurant.restaurantName}
Date: ${formattedDate} à ${formattedTime}
Devise: ${currencySymbol}
=====================================================

--- SYNTHÈSE DU CHIFFRE D'AFFAIRES ---
• Chiffre d'Affaires du Jour: ${financialSummary.dailyRevenue} ${currencySymbol}
• Chiffre d'Affaires Mensuel: ${financialSummary.monthlyRevenue} ${currencySymbol}
• Nombre Total de Commandes: ${financialSummary.totalOrdersToday}
• Panier Moyen par Commande: ${financialSummary.averageTicketDH} ${currencySymbol}

--- VENTILATION PAR MODE DE PAIEMENT ---
${financialSummary.paymentBreakdown
  .map(p => `• ${p.method}: ${p.amount} ${currencySymbol}`)
  .join('\n')}

--- PALMARÈS DES VENTES (TOP ARTICLES) ---
${
  financialSummary.topSellingItems.length > 0
    ? financialSummary.topSellingItems
        .map((item, idx) => `${idx + 1}. ${item.name} - Qté: ${item.count} - Total: ${item.revenue} ${currencySymbol}`)
        .join('\n')
    : 'Aucune vente enregistrée pour le moment.'
}

=====================================================
Généré automatiquement par le Système 6EME CAFE RESTAURANT
`;

    const blob = new Blob([textReport], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bilan_financier_${currentRestaurant.username}_${now.toISOString().split('T')[0]}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-zinc-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl sm:rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/90 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-500 text-slate-950 dark:bg-yellow-400 dark:text-zinc-950 rounded-xl font-bold">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Impression du Bilan Financier
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Aperçu officiel avant impression ou exportation PDF
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-xl hover:bg-slate-200/50 dark:hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Printable Sheet Container */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 bg-slate-100 dark:bg-zinc-950">
          <div
            ref={printAreaRef}
            className="bg-white text-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm max-w-xl mx-auto font-sans"
          >
            {/* Business Brand Header */}
            <div className="text-center space-y-1 pb-4 border-b-2 border-slate-900">
              <span className="text-[10px] font-bold tracking-widest text-slate-500 uppercase">
                Rapport de Caisse & Clôture Financière
              </span>
              <h1 className="text-xl font-extrabold uppercase tracking-tight text-slate-900">
                {currentRestaurant.restaurantName}
              </h1>
              {currentRestaurant.tagline && (
                <p className="text-xs italic text-slate-600">{currentRestaurant.tagline}</p>
              )}
              <div className="text-[11px] text-slate-500 flex items-center justify-center gap-3 pt-1">
                {currentRestaurant.address && <span>{currentRestaurant.address}</span>}
                {currentRestaurant.phone && <span>• Tél: {currentRestaurant.phone}</span>}
              </div>
            </div>

            {/* Date & Service Meta */}
            <div className="flex justify-between items-center py-3 border-b border-dashed border-slate-300 text-xs text-slate-600">
              <div>
                <strong>Date :</strong> {formattedDate}
              </div>
              <div>
                <strong>Heure :</strong> {formattedTime}
              </div>
            </div>

            {/* KPI Highlights Box */}
            <div className="grid grid-cols-3 gap-2 my-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
                <span className="block text-[10px] font-bold uppercase text-slate-500">Chiffre d'Affaires</span>
                <span className="text-lg font-black text-amber-700">
                  {financialSummary.dailyRevenue} {currencySymbol}
                </span>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
                <span className="block text-[10px] font-bold uppercase text-slate-500">Commandes</span>
                <span className="text-lg font-black text-slate-800">
                  {financialSummary.totalOrdersToday}
                </span>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
                <span className="block text-[10px] font-bold uppercase text-slate-500">Panier Moyen</span>
                <span className="text-lg font-black text-amber-700">
                  {financialSummary.averageTicketDH} {currencySymbol}
                </span>
              </div>
            </div>

            {/* Payment Methods Breakdown */}
            <div className="my-4 pt-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 mb-2 border-b border-slate-200 pb-1">
                Ventilation des Encaissements
              </h3>
              <table className="w-full text-xs">
                <tbody>
                  {financialSummary.paymentBreakdown.map((pm, idx) => (
                    <tr key={idx} className="border-b border-slate-100 last:border-0">
                      <td className="py-1.5 font-medium text-slate-700">{pm.method}</td>
                      <td className="py-1.5 font-mono font-bold text-right text-slate-900">
                        {pm.amount} {currencySymbol}
                      </td>
                    </tr>
                  ))}
                  <tr className="border-t-2 border-slate-800 font-bold">
                    <td className="py-2 text-slate-900 uppercase">Total Encaissé</td>
                    <td className="py-2 font-mono text-amber-700 text-right text-sm">
                      {financialSummary.dailyRevenue} {currencySymbol}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Top Selling Items */}
            <div className="my-4 pt-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 mb-2 border-b border-slate-200 pb-1">
                Top Ventes des Articles
              </h3>
              {financialSummary.topSellingItems.length === 0 ? (
                <p className="text-xs italic text-slate-400 py-2 text-center">
                  Aucune vente enregistrée pour cette session.
                </p>
              ) : (
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                      <th className="py-1 text-left">Article</th>
                      <th className="py-1 text-center">Qté</th>
                      <th className="py-1 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {financialSummary.topSellingItems.map((item, idx) => (
                      <tr key={idx} className="border-b border-slate-100 last:border-0">
                        <td className="py-1.5 font-semibold text-slate-800">{item.name}</td>
                        <td className="py-1.5 text-center font-mono font-bold">{item.count}</td>
                        <td className="py-1.5 text-right font-mono font-bold text-amber-700">
                          {item.revenue} {currencySymbol}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Signatures & Verification */}
            <div className="mt-8 pt-4 border-t border-dashed border-slate-300 flex justify-between text-[10px] text-slate-500">
              <div className="text-center w-36">
                <div className="border-t border-slate-400 pt-1">Signature Caissier / Responsable</div>
              </div>
              <div className="text-center w-36">
                <div className="border-t border-slate-400 pt-1">Cachet de la Direction</div>
              </div>
            </div>

            <div className="mt-4 text-center text-[9px] text-slate-400 uppercase tracking-widest">
              Généré par 6EME CAFE RESTAURANT POS • Tous droits réservés
            </div>
          </div>
        </div>

        {/* Modal Actions Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/90 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={handleExportTextSummary}
            className="px-3.5 py-2 bg-slate-200 hover:bg-slate-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-200 font-bold text-xs rounded-xl transition-colors flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>Exporter (Fichier Texte)</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-200 hover:bg-slate-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 font-bold text-xs rounded-xl transition-colors"
            >
              Fermer
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 dark:bg-yellow-400 dark:hover:bg-yellow-300 dark:text-zinc-950 font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center gap-2"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimer / Sauvegarder PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
