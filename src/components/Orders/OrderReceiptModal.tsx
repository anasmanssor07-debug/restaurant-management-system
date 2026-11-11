import React, { useState } from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
import {
  Printer,
  X,
  CheckCircle2,
  ReceiptText,
  Phone,
  MapPin,
  Download,
  Copy,
  Check,
  ExternalLink,
  Loader2
} from 'lucide-react';

export const OrderReceiptModal: React.FC = () => {
  const { receiptOrder, setReceiptOrder, currentRestaurant } = useRestaurant();
  const [isPrinting, setIsPrinting] = useState(false);
  const [printNotice, setPrintNotice] = useState<string>('');
  const [isCopied, setIsCopied] = useState(false);

  if (!receiptOrder) return null;

  const formattedDate = new Date(receiptOrder.createdAt).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const currencySymbol = currentRestaurant.currency || 'DH';

  // Build clean standalone HTML for thermal ticket printing
  const generateReceiptHtml = (): string => {
    const itemsHtml = receiptOrder.items
      .map(
        item => `
        <tr>
          <td style="padding: 4px 0; vertical-align: top; width: 55%;">
            <strong>${item.quantity}x</strong> ${item.name}
            ${item.selectedOption ? `<div style="font-size: 10px; color: #555; padding-left: 8px;">• ${item.selectedOption}</div>` : ''}
            ${item.customNotes ? `<div style="font-size: 10px; font-style: italic; color: #555; padding-left: 8px;">Note: ${item.customNotes}</div>` : ''}
          </td>
          <td style="padding: 4px 0; text-align: right; vertical-align: top; width: 20%; color: #555;">
            ${item.price}
          </td>
          <td style="padding: 4px 0; text-align: right; vertical-align: top; width: 25%; font-weight: bold;">
            ${item.price * item.quantity} ${currencySymbol}
          </td>
        </tr>
      `
      )
      .join('');

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Reçu #${receiptOrder.orderNumber} - ${currentRestaurant.restaurantName}</title>
          <style>
            @page {
              margin: 0;
              size: 80mm auto;
            }
            body {
              font-family: 'Courier New', Courier, monospace, -apple-system, BlinkMacSystemFont, sans-serif;
              color: #000000;
              background-color: #ffffff;
              width: 76mm;
              margin: 0 auto;
              padding: 8px 6px;
              box-sizing: border-box;
              font-size: 11px;
              line-height: 1.35;
            }
            .center { text-align: center; }
            .right { text-align: right; }
            .bold { font-weight: bold; }
            .title {
              font-size: 15px;
              font-weight: 900;
              text-transform: uppercase;
              letter-spacing: 1px;
              margin: 0 0 4px 0;
            }
            .divider {
              border-top: 1px dashed #000000;
              margin: 8px 0;
            }
            .double-divider {
              border-top: 2px solid #000000;
              margin: 8px 0;
            }
            .meta-row {
              display: flex;
              justify-content: space-between;
              font-size: 11px;
              margin: 2px 0;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin: 6px 0;
              font-size: 11px;
            }
            th {
              border-bottom: 1px solid #000000;
              padding: 4px 0;
              font-size: 10px;
              text-align: left;
            }
            .total-row {
              display: flex;
              justify-content: space-between;
              font-size: 14px;
              font-weight: 900;
              margin: 4px 0;
            }
            .stamp {
              border: 1px solid #000000;
              padding: 4px;
              text-align: center;
              font-weight: bold;
              font-size: 11px;
              margin: 8px 0;
            }
            .footer {
              font-size: 10px;
              text-align: center;
              margin-top: 10px;
              color: #444444;
            }
            @media print {
              body {
                width: 76mm;
                padding: 0;
              }
            }
          </style>
        </head>
        <body>
          <div class="center">
            <div class="title">${currentRestaurant.restaurantName}</div>
            ${currentRestaurant.tagline ? `<div style="font-size: 10px; font-style: italic;">${currentRestaurant.tagline}</div>` : ''}
            ${currentRestaurant.address ? `<div style="font-size: 10px;">${currentRestaurant.address}</div>` : ''}
            ${currentRestaurant.phone ? `<div style="font-size: 10px;">Tél: ${currentRestaurant.phone}</div>` : ''}
          </div>

          <div class="divider"></div>

          <div class="meta-row">
            <span>COMMANDE N°:</span>
            <span class="bold">#${receiptOrder.orderNumber}</span>
          </div>
          <div class="meta-row">
            <span>TABLE / EMPORTER:</span>
            <span class="bold">Table ${receiptOrder.tableNumber > 0 ? receiptOrder.tableNumber : 'Emporter'}</span>
          </div>
          <div class="meta-row">
            <span>CLIENT:</span>
            <span>${receiptOrder.customerName || 'Client de passage'}</span>
          </div>
          <div class="meta-row">
            <span>DATE & HEURE:</span>
            <span>${formattedDate}</span>
          </div>
          <div class="meta-row">
            <span>SERVEUR / CAISSE:</span>
            <span>${receiptOrder.createdBy || 'Caisse'}</span>
          </div>

          <div class="divider"></div>

          <table>
            <thead>
              <tr>
                <th style="width: 55%;">ARTICLE</th>
                <th style="width: 20%; text-align: right;">P.U</th>
                <th style="width: 25%; text-align: right;">TOTAL</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>

          <div class="divider"></div>

          <div class="meta-row">
            <span>Sous-total:</span>
            <span>${receiptOrder.subtotal} ${currencySymbol}</span>
          </div>
          ${
            receiptOrder.discount > 0
              ? `
          <div class="meta-row" style="color: #000;">
            <span>Remise (${receiptOrder.discount}%):</span>
            <span>-${((receiptOrder.subtotal * receiptOrder.discount) / 100).toFixed(0)} ${currencySymbol}</span>
          </div>
          `
              : ''
          }
          <div class="double-divider"></div>
          <div class="total-row">
            <span>NET À PAYER:</span>
            <span>${receiptOrder.total} ${currencySymbol}</span>
          </div>
          <div class="double-divider"></div>

          <div class="stamp">
            ${
              receiptOrder.paymentStatus === 'paid'
                ? `PAYÉ (${receiptOrder.paymentMethod === 'card' ? 'CARTE BANCAIRE' : 'ESPÈCES'})`
                : 'PAIEMENT EN ATTENTE'
            }
          </div>

          <div class="footer">
            ${currentRestaurant.receiptFooter || `Merci de votre visite au ${currentRestaurant.restaurantName} ! À très bientôt.`}
          </div>

          <script>
            window.onload = function() {
              window.focus();
              window.print();
            };
          </script>
        </body>
      </html>
    `;
  };

  // Generate clean text for copying to WhatsApp / SMS
  const generateReceiptText = (): string => {
    const line = '------------------------------------------';
    const doubleLine = '==========================================';
    const itemsText = receiptOrder.items
      .map(
        it =>
          `${it.quantity}x ${it.name} - ${it.price * it.quantity} ${currencySymbol}${it.selectedOption ? ` (${it.selectedOption})` : ''}${it.customNotes ? ` [Note: ${it.customNotes}]` : ''}`
      )
      .join('\n');

    return `${doubleLine}
${currentRestaurant.restaurantName.toUpperCase()}
${currentRestaurant.address ? `${currentRestaurant.address}\n` : ''}${currentRestaurant.phone ? `Tél: ${currentRestaurant.phone}\n` : ''}${doubleLine}
COMMANDE N°: #${receiptOrder.orderNumber}
TABLE: ${receiptOrder.tableNumber > 0 ? `Table ${receiptOrder.tableNumber}` : 'À Emporter'}
CLIENT: ${receiptOrder.customerName || 'Client de passage'}
DATE: ${formattedDate}
SERVEUR: ${receiptOrder.createdBy || 'Caisse'}
${line}
${itemsText}
${line}
Sous-total: ${receiptOrder.subtotal} ${currencySymbol}
${receiptOrder.discount > 0 ? `Remise (${receiptOrder.discount}%): -${((receiptOrder.subtotal * receiptOrder.discount) / 100).toFixed(0)} ${currencySymbol}\n` : ''}NET À PAYER: ${receiptOrder.total} ${currencySymbol}
STATUT: ${receiptOrder.paymentStatus === 'paid' ? `PAYÉ (${receiptOrder.paymentMethod === 'card' ? 'CARTE' : 'ESPÈCES'})` : 'EN ATTENTE'}
${doubleLine}
${currentRestaurant.receiptFooter || 'Merci de votre visite et à très bientôt !'}
`;
  };

  // Multi-tier print handler that works in sandboxed iframes, popups, and standard windows
  const handlePrint = async () => {
    setIsPrinting(true);
    setPrintNotice("Préparation de l'impression...");

    const html = generateReceiptHtml();
    let printSuccess = false;

    // Strategy 1: Hidden iframe inside current document (best for desktop browsers)
    try {
      let printFrame = document.getElementById('receipt-print-iframe') as HTMLIFrameElement | null;
      if (!printFrame) {
        printFrame = document.createElement('iframe');
        printFrame.id = 'receipt-print-iframe';
        printFrame.style.position = 'fixed';
        printFrame.style.right = '0';
        printFrame.style.bottom = '0';
        printFrame.style.width = '0';
        printFrame.style.height = '0';
        printFrame.style.border = '0';
        printFrame.style.opacity = '0';
        document.body.appendChild(printFrame);
      }

      const frameDoc = printFrame.contentWindow?.document || printFrame.contentDocument;
      if (frameDoc && printFrame.contentWindow) {
        frameDoc.open();
        frameDoc.write(html);
        frameDoc.close();

        // Give content time to load before triggering print
        await new Promise(res => setTimeout(res, 300));
        printFrame.contentWindow.focus();
        printFrame.contentWindow.print();
        printSuccess = true;
      }
    } catch (e) {
      console.warn('Iframe print error, attempting popup window:', e);
    }

    // Strategy 2: Popup window if iframe printing was blocked by sandbox
    if (!printSuccess) {
      try {
        const popup = window.open('', '_blank', 'width=450,height=750');
        if (popup) {
          popup.document.open();
          popup.document.write(html);
          popup.document.close();
          setTimeout(() => {
            popup.focus();
            popup.print();
          }, 350);
          printSuccess = true;
        }
      } catch (popupErr) {
        console.warn('Popup print blocked:', popupErr);
      }
    }

    // Strategy 3: Standard window.print fallback with print-isolated styles
    if (!printSuccess) {
      try {
        document.body.classList.add('printing-receipt');
        window.print();
        setTimeout(() => {
          document.body.classList.remove('printing-receipt');
        }, 1000);
        printSuccess = true;
      } catch (windowPrintErr) {
        console.warn('Direct window.print error:', windowPrintErr);
      }
    }

    setPrintNotice(
      printSuccess
        ? 'Boîte d’impression lancée !'
        : 'Impression lancée. Si votre navigateur bloque la popup, utilisez le bouton Télécharger ou Copier.'
    );

    setTimeout(() => {
      setIsPrinting(false);
      setPrintNotice('');
    }, 4000);
  };

  // Download ticket as HTML file
  const handleDownloadTicket = () => {
    const html = generateReceiptHtml();
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Recu-Commande-#${receiptOrder.orderNumber}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Copy text version for WhatsApp
  const handleCopyText = async () => {
    try {
      const text = generateReceiptText();
      await navigator.clipboard.writeText(text);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2500);
    } catch (err) {
      console.warn('Clipboard error:', err);
    }
  };

  return (
    <div className="receipt-print-modal-container fixed inset-0 z-50 bg-zinc-950/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 rounded-2xl max-w-md w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header Bar */}
        <div className="print-hide-area flex items-center justify-between p-4 border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 print:hidden">
          <div className="flex items-center space-x-2 text-amber-600 dark:text-yellow-400 font-bold text-sm">
            <ReceiptText className="w-5 h-5" />
            <span>Ticket de Caisse & Reçu Officiel</span>
          </div>
          <button
            onClick={() => setReceiptOrder(null)}
            className="p-1.5 text-slate-400 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-white rounded-lg hover:bg-slate-200 dark:hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Thermal Ticket Content Area */}
        <div
          id="thermal-receipt"
          className="p-6 bg-slate-900 text-zinc-100 dark:bg-zinc-950 dark:text-zinc-100 overflow-y-auto space-y-4 font-mono text-xs border-y border-slate-200 dark:border-zinc-800 print:bg-white print:text-black print:p-2"
        >
          {/* Brand Header */}
          <div className="text-center space-y-1 pb-3 border-b border-dashed border-zinc-700">
            <div className="inline-block border-2 border-yellow-400 px-3 py-1 font-black text-sm text-yellow-400 tracking-wider uppercase">
              {currentRestaurant.restaurantName}
            </div>
            {currentRestaurant.tagline && (
              <p className="text-[10px] text-zinc-300 font-sans italic">{currentRestaurant.tagline}</p>
            )}
            {currentRestaurant.address && (
              <p className="text-[10px] text-zinc-400 flex items-center justify-center gap-1">
                <MapPin className="w-3 h-3 text-yellow-400" />
                {currentRestaurant.address}
              </p>
            )}
            {currentRestaurant.phone && (
              <p className="text-[10px] text-zinc-400 flex items-center justify-center gap-1">
                <Phone className="w-3 h-3 text-yellow-400" />
                Tél: {currentRestaurant.phone}
              </p>
            )}
          </div>

          {/* Ticket Metadata */}
          <div className="space-y-1 text-[11px] pb-3 border-b border-dashed border-zinc-700">
            <div className="flex justify-between">
              <span>COMMANDE N°:</span>
              <span className="font-bold text-yellow-400">#{receiptOrder.orderNumber}</span>
            </div>
            <div className="flex justify-between">
              <span>TABLE / EMPORTER:</span>
              <span className="font-bold">
                Table {receiptOrder.tableNumber > 0 ? receiptOrder.tableNumber : 'Emporter'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>CLIENT:</span>
              <span className="font-semibold">{receiptOrder.customerName || 'Client de passage'}</span>
            </div>
            <div className="flex justify-between">
              <span>SERVEUR / CAISSE:</span>
              <span>{receiptOrder.createdBy || 'Caisse'}</span>
            </div>
            <div className="flex justify-between text-zinc-400">
              <span>DATE & HEURE:</span>
              <span>{formattedDate}</span>
            </div>
          </div>

          {/* Itemized Table */}
          <div className="space-y-2 py-1">
            <div className="flex justify-between font-bold border-b border-zinc-800 pb-1 text-[11px]">
              <span className="w-1/2">QTE x ARTICLE</span>
              <span className="w-1/4 text-right">P.U</span>
              <span className="w-1/4 text-right">TOTAL</span>
            </div>

            {receiptOrder.items.map((item, idx) => (
              <div key={idx} className="space-y-0.5 text-[11px]">
                <div className="flex justify-between">
                  <span className="w-1/2 font-medium">
                    {item.quantity}x {item.name}
                  </span>
                  <span className="w-1/4 text-right text-zinc-400">{item.price}</span>
                  <span className="w-1/4 text-right font-bold">
                    {item.price * item.quantity} {currencySymbol}
                  </span>
                </div>
                {item.selectedOption && (
                  <p className="text-[10px] text-zinc-400 pl-4">• {item.selectedOption}</p>
                )}
                {item.customNotes && (
                  <p className="text-[10px] italic text-yellow-300 pl-4"> Note: {item.customNotes}</p>
                )}
              </div>
            ))}
          </div>

          {/* Subtotal & Total Breakdown */}
          <div className="pt-3 border-t border-dashed border-zinc-700 space-y-1 text-right">
            <div className="flex justify-between text-[11px]">
              <span>Sous-total:</span>
              <span>
                {receiptOrder.subtotal} {currencySymbol}
              </span>
            </div>
            {receiptOrder.discount > 0 && (
              <div className="flex justify-between text-[11px] text-emerald-400">
                <span>Remise ({receiptOrder.discount}%):</span>
                <span>
                  -{((receiptOrder.subtotal * receiptOrder.discount) / 100).toFixed(0)} {currencySymbol}
                </span>
              </div>
            )}
            <div className="flex justify-between text-sm font-bold text-yellow-400 pt-2 border-t border-zinc-800">
              <span>NET À PAYER:</span>
              <span>
                {receiptOrder.total} {currencySymbol}
              </span>
            </div>
          </div>

          {/* Payment Status Stamp */}
          <div className="text-center py-2 bg-zinc-900 border border-zinc-800 rounded-xl">
            {receiptOrder.paymentStatus === 'paid' ? (
              <div className="text-emerald-400 font-bold uppercase tracking-widest text-xs flex items-center justify-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> PAYÉ (
                {receiptOrder.paymentMethod === 'card' ? 'CARTE BANCAIRE' : 'ESPÈCES'})
              </div>
            ) : (
              <div className="text-yellow-400 font-bold uppercase tracking-widest text-xs">
                PAIEMENT EN ATTENTE
              </div>
            )}
          </div>

          <p className="text-center text-[10px] text-zinc-400 pt-2">
            {currentRestaurant.receiptFooter ||
              `Merci de votre visite au ${currentRestaurant.restaurantName} ! À très bientôt.`}
          </p>
        </div>

        {/* Print Feedback Notice */}
        {printNotice && (
          <div className="print-hide-area px-4 py-2 bg-amber-500/10 border-t border-amber-500/20 text-[11px] text-amber-300 text-center font-medium">
            {printNotice}
          </div>
        )}

        {/* Modal Action Footer */}
        <div className="print-hide-area p-3.5 sm:p-4 bg-zinc-900 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-2.5 print:hidden">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setReceiptOrder(null)}
              className="px-3.5 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs rounded-xl transition-colors"
            >
              Fermer
            </button>

            {/* Copy ASCII text for WhatsApp */}
            <button
              type="button"
              onClick={handleCopyText}
              title="Copier le texte du ticket (pour WhatsApp/SMS)"
              className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
            >
              {isCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Copié !</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Copier</span>
                </>
              )}
            </button>

            {/* Download Ticket file */}
            <button
              type="button"
              onClick={handleDownloadTicket}
              title="Télécharger le ticket sous forme de fichier"
              className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-zinc-400" />
              <span>Télécharger</span>
            </button>
          </div>

          {/* Primary Imprimer Button */}
          <button
            type="button"
            onClick={handlePrint}
            disabled={isPrinting}
            className="px-5 py-2.5 bg-yellow-400 hover:bg-yellow-300 active:scale-95 text-zinc-950 font-bold text-xs uppercase tracking-wider rounded-xl shadow-md flex items-center gap-2 transition-all disabled:opacity-50"
          >
            {isPrinting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-zinc-950" />
                <span>Impression...</span>
              </>
            ) : (
              <>
                <Printer className="w-4 h-4 text-zinc-950" />
                <span>Imprimer le Reçu</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
