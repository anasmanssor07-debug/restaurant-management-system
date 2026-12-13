import React, { useState, useEffect, useMemo } from 'react';
import QRCode from 'qrcode';
import { useRestaurant } from '../../context/RestaurantContext';
import { PublicMenuPage } from '../PublicMenu/PublicMenuPage';
import {
  QrCode,
  X,
  Copy,
  Check,
  Download,
  Printer,
  ExternalLink,
  Smartphone,
  Grid,
  Sparkles,
  AlertTriangle,
  Globe,
  RotateCcw
} from 'lucide-react';

export const MenuQRCodeModal: React.FC = () => {
  const {
    currentRestaurant,
    tables,
    isQrMenuModalOpen,
    setIsQrMenuModalOpen,
    qrModalTableNumber,
    updateRestaurantInfo
  } = useRestaurant();

  const isPreviewOrLocalHost = (hostname: string): boolean => {
    const h = (hostname || '').toLowerCase().trim();
    return (
      !h ||
      h.startsWith('ais-dev-') ||
      h === 'localhost' ||
      h === '127.0.0.1' ||
      h === '0.0.0.0' ||
      h.endsWith('.local')
    );
  };

  const extractCleanBaseUrl = (candidate: string): string => {
    const trimmed = (candidate || '').trim();
    if (!trimmed) return '';
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
      const parsed = new URL(withProto);
      const cleanPath = parsed.pathname.replace(/\/menu(\/.*)?$/i, '').replace(/\/+$/, '');
      return `${parsed.origin}${cleanPath}`;
    } catch {
      return '';
    }
  };

  const isValidPublishedOrigin = (candidate: string): boolean => {
    try {
      const clean = extractCleanBaseUrl(candidate);
      if (!clean) return false;
      const parsed = new URL(clean);
      return parsed.protocol === 'https:' && !isPreviewOrLocalHost(parsed.hostname);
    } catch {
      return false;
    }
  };

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';
  const isPrivatePreviewHost = isPreviewOrLocalHost(currentHost) || !currentOrigin.startsWith('https://');

  const storageKey = `qr_public_base_url_${(currentRestaurant.username || 'default').toLowerCase()}`;
  const globalStorageKey = 'qr_public_base_url_global';
  const savedLinksKey = 'qr_saved_https_urls';

  const loadSavedHttpsUrls = (): string[] => {
    try {
      const raw = localStorage.getItem(savedLinksKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed
            .map(item => extractCleanBaseUrl(String(item)))
            .filter((u, idx, arr) => Boolean(u) && isValidPublishedOrigin(u) && arr.indexOf(u) === idx);
        }
      }
    } catch {}
    return [];
  };

  const getInitialPublishedBaseUrl = () => {
    if (!isPrivatePreviewHost && isValidPublishedOrigin(currentOrigin)) {
      return extractCleanBaseUrl(currentOrigin);
    }
    if (currentRestaurant.publicMenuBaseUrl && isValidPublishedOrigin(currentRestaurant.publicMenuBaseUrl)) {
      return extractCleanBaseUrl(currentRestaurant.publicMenuBaseUrl);
    }
    try {
      const savedPerRest = localStorage.getItem(storageKey);
      if (savedPerRest && isValidPublishedOrigin(savedPerRest)) {
        return extractCleanBaseUrl(savedPerRest);
      }
      const savedGlobal = localStorage.getItem(globalStorageKey);
      if (savedGlobal && isValidPublishedOrigin(savedGlobal)) {
        return extractCleanBaseUrl(savedGlobal);
      }
    } catch {}
    const savedHistory = loadSavedHttpsUrls();
    if (savedHistory.length > 0) {
      return savedHistory[0];
    }
    return '';
  };

  const [viewMode, setViewMode] = useState<'single' | 'all-tables' | 'preview'>('single');
  const [selectedTable, setSelectedTable] = useState<number | 'general'>('general');
  const [publicBaseUrl, setPublicBaseUrl] = useState<string>(getInitialPublishedBaseUrl);
  const [savedHttpsUrls, setSavedHttpsUrls] = useState<string[]>(loadSavedHttpsUrls);
  const [singleQrDataUrl, setSingleQrDataUrl] = useState<string>('');
  const [tableQrMap, setTableQrMap] = useState<Record<number, string>>({});
  const [copied, setCopied] = useState(false);

  const persistValidPublishedUrl = (cleanUrl: string) => {
    if (!cleanUrl || !isValidPublishedOrigin(cleanUrl)) return;
    try {
      localStorage.setItem(storageKey, cleanUrl);
      localStorage.setItem(globalStorageKey, cleanUrl);
      const nextHistory = [cleanUrl, ...loadSavedHttpsUrls().filter(u => u !== cleanUrl)].slice(0, 5);
      localStorage.setItem(savedLinksKey, JSON.stringify(nextHistory));
      setSavedHttpsUrls(nextHistory);
    } catch {}

    if (currentRestaurant.username && currentRestaurant.publicMenuBaseUrl !== cleanUrl) {
      updateRestaurantInfo({ publicMenuBaseUrl: cleanUrl });
      fetch('/api/accounts/update-info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: currentRestaurant.username,
          publicMenuBaseUrl: cleanUrl
        })
      }).catch(() => {});
    }
  };

  // Sync saved public base URL when restaurant changes or when opened on live HTTPS deployment
  useEffect(() => {
    const resolved = getInitialPublishedBaseUrl();
    setPublicBaseUrl(resolved);
    setSavedHttpsUrls(loadSavedHttpsUrls());
    if (resolved && !isPrivatePreviewHost && isValidPublishedOrigin(currentOrigin)) {
      persistValidPublishedUrl(resolved);
    }
  }, [storageKey, currentOrigin, isPrivatePreviewHost, currentRestaurant.publicMenuBaseUrl]);

  // Sync initial table selection when opened from TablesView
  useEffect(() => {
    if (isQrMenuModalOpen) {
      if (qrModalTableNumber && qrModalTableNumber > 0) {
        setSelectedTable(qrModalTableNumber);
        setViewMode('single');
      } else {
        setSelectedTable('general');
        setViewMode('single');
      }
      setCopied(false);
    }
  }, [isQrMenuModalOpen, qrModalTableNumber]);

  const normalizedBaseUrl = useMemo(() => {
    const raw = (publicBaseUrl || '').trim();
    if (!raw) return '';
    return extractCleanBaseUrl(raw);
  }, [publicBaseUrl]);

  const hasValidPublishedUrl = useMemo(
    () => Boolean(normalizedBaseUrl) && isValidPublishedOrigin(normalizedBaseUrl),
    [normalizedBaseUrl]
  );

  const effectiveHostIsPreview = useMemo(() => {
    if (!normalizedBaseUrl) return isPrivatePreviewHost;
    try {
      const u = new URL(normalizedBaseUrl);
      return isPreviewOrLocalHost(u.hostname) || u.protocol !== 'https:';
    } catch {
      return true;
    }
  }, [normalizedBaseUrl, isPrivatePreviewHost]);

  const buildPublicMenuUrl = (tableNum?: number | 'general') => {
    if (!hasValidPublishedUrl) return '';
    const params = new URLSearchParams();
    if (currentRestaurant.username) {
      params.set('r', currentRestaurant.username);
    }
    if (typeof tableNum === 'number' && tableNum > 0) {
      params.set('table', String(tableNum));
    }
    return `${normalizedBaseUrl}/menu?${params.toString()}`;
  };

  const activeUrl = useMemo(
    () => buildPublicMenuUrl(selectedTable),
    [normalizedBaseUrl, hasValidPublishedUrl, currentRestaurant.username, selectedTable]
  );

  const handleBaseUrlChange = (val: string) => {
    setPublicBaseUrl(val);
    const trimmed = val.trim();
    if (!trimmed) {
      try {
        localStorage.removeItem(storageKey);
      } catch {}
      return;
    }
    const clean = extractCleanBaseUrl(trimmed);
    if (clean && isValidPublishedOrigin(clean)) {
      persistValidPublishedUrl(clean);
    }
  };

  // Generate QR code ONLY when a valid permanent HTTPS URL is available (never for preview URLs)
  useEffect(() => {
    if (!isQrMenuModalOpen || !hasValidPublishedUrl || !activeUrl) {
      setSingleQrDataUrl('');
      return;
    }
    let cancelled = false;

    QRCode.toDataURL(activeUrl, {
      width: 360,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#09090b',
        light: '#ffffff'
      }
    })
      .then(dataUrl => {
        if (!cancelled) setSingleQrDataUrl(dataUrl);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [isQrMenuModalOpen, hasValidPublishedUrl, activeUrl]);

  // Generate QR codes for all tables ONLY when a valid permanent HTTPS URL is available
  useEffect(() => {
    if (!isQrMenuModalOpen || viewMode !== 'all-tables' || !hasValidPublishedUrl) {
      setTableQrMap({});
      return;
    }
    let cancelled = false;

    Promise.all(
      tables.map(async t => {
        const url = buildPublicMenuUrl(t.number);
        const dataUrl = await QRCode.toDataURL(url, {
          width: 240,
          margin: 2,
          errorCorrectionLevel: 'M',
          color: { dark: '#09090b', light: '#ffffff' }
        });
        return [t.number, dataUrl] as const;
      })
    )
      .then(entries => {
        if (!cancelled) {
          setTableQrMap(Object.fromEntries(entries));
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [isQrMenuModalOpen, viewMode, tables, currentRestaurant.username, normalizedBaseUrl, hasValidPublishedUrl]);

  if (!isQrMenuModalOpen) return null;

  const handleCopyUrl = async () => {
    if (!hasValidPublishedUrl || !activeUrl) return;
    try {
      await navigator.clipboard.writeText(activeUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleDownloadPng = () => {
    if (!hasValidPublishedUrl || !singleQrDataUrl) return;
    const link = document.createElement('a');
    link.href = singleQrDataUrl;
    const suffix = selectedTable === 'general' ? 'general' : `table_${selectedTable}`;
    link.download = `qr_menu_${currentRestaurant.username}_${suffix}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handlePrint = () => {
    if (!hasValidPublishedUrl) return;
    document.body.classList.add('printing-qr-codes');
    setTimeout(() => {
      window.print();
      document.body.classList.remove('printing-qr-codes');
    }, 100);
  };

  return (
    <div className="qr-print-modal-container fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl sm:rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="print-hide-area p-4 sm:p-5 border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/90 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 bg-amber-500 text-slate-950 dark:bg-yellow-400 rounded-xl shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                QR Code Menu Public & Commande à Table
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 truncate">
                {currentRestaurant.restaurantName} · Les commandes clients arrivent en statut « Nouvelle »
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsQrMenuModalOpen(false)}
            className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-xl hover:bg-slate-200/60 dark:hover:bg-zinc-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="print-hide-area flex border-b border-slate-200 dark:border-zinc-800 bg-slate-100/60 dark:bg-zinc-950 px-4 pt-2 gap-2 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('single')}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-xl border-t-2 whitespace-nowrap flex items-center gap-1.5 transition-all ${
              viewMode === 'single'
                ? 'bg-white dark:bg-zinc-900 text-amber-700 dark:text-yellow-400 border-amber-500 dark:border-yellow-400'
                : 'text-slate-600 dark:text-zinc-400 border-transparent hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>QR Code Unique</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('all-tables')}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-xl border-t-2 whitespace-nowrap flex items-center gap-1.5 transition-all ${
              viewMode === 'all-tables'
                ? 'bg-white dark:bg-zinc-900 text-amber-700 dark:text-yellow-400 border-amber-500 dark:border-yellow-400'
                : 'text-slate-600 dark:text-zinc-400 border-transparent hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span>Planche Toutes les Tables ({tables.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('preview')}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-xl border-t-2 whitespace-nowrap flex items-center gap-1.5 transition-all ${
              viewMode === 'preview'
                ? 'bg-white dark:bg-zinc-900 text-amber-700 dark:text-yellow-400 border-amber-500 dark:border-yellow-400'
                : 'text-slate-600 dark:text-zinc-400 border-transparent hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Tester le Menu Client</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
          {/* Warning when running on preview or missing permanent HTTPS URL */}
          {(!hasValidPublishedUrl || effectiveHostIsPreview) && viewMode !== 'preview' && (
            <div className="print-hide-area bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 rounded-2xl p-3.5 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">
                  URL HTTPS publiée requise (les URL d'aperçu ne sont pas utilisées comme destination QR)
                </p>
                <p className="text-[11px] opacity-90 leading-relaxed">
                  L'éditeur actuel utilise un aperçu privé (<code className="font-mono">ais-dev-...</code>) qui bloque les téléphones externes.
                  Publiez d'abord l'application via <strong>Publish</strong> (déploiement Cloud Run), puis ouvrez l'application depuis son URL HTTPS permanente (ou collez cette URL <code className="font-mono">https://...</code> ci-dessous) pour générer les QR codes clients.
                  En attendant, utilisez <strong>Tester le Menu Client</strong> pour tester votre menu sans erreur.
                </p>
              </div>
            </div>
          )}

          {viewMode === 'single' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              {/* Printable QR Card */}
              <div id="qr-printable-area" className="bg-stone-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 text-center space-y-4">
                <div className="space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-amber-700 dark:text-yellow-400">
                    Scannez pour commander
                  </p>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    {currentRestaurant.restaurantName}
                  </h3>
                  <p className="text-sm font-bold text-slate-700 dark:text-zinc-300">
                    {selectedTable === 'general' ? 'Menu Public Général' : `Table ${selectedTable}`}
                  </p>
                </div>

                <div className="inline-block bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  {hasValidPublishedUrl && singleQrDataUrl ? (
                    <img
                      src={singleQrDataUrl}
                      alt={`QR Code ${selectedTable === 'general' ? 'Menu' : `Table ${selectedTable}`}`}
                      className="w-52 h-52 sm:w-60 sm:h-60 object-contain mx-auto"
                    />
                  ) : (
                    <div className="w-52 h-52 sm:w-60 sm:h-60 flex flex-col items-center justify-center text-center px-4 gap-2 text-slate-500">
                      <QrCode className="w-10 h-10 text-amber-500/70" />
                      <p className="text-xs font-bold text-slate-700">
                        En attente de l'URL HTTPS publiée
                      </p>
                      <p className="text-[11px] text-slate-400 leading-snug">
                        Publiez l'app ou saisissez votre URL HTTPS permanente pour générer le QR code.
                      </p>
                    </div>
                  )}
                </div>

                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Consultez la carte et envoyez votre commande directement en cuisine.
                </p>
              </div>

              {/* Configuration & Actions */}
              <div className="print-hide-area space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-300 mb-1.5">
                    Lier le QR Code à :
                  </label>
                  <select
                    value={selectedTable}
                    onChange={e => {
                      const val = e.target.value;
                      setSelectedTable(val === 'general' ? 'general' : Number(val));
                    }}
                    className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 rounded-xl p-3 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="general">Menu Général (le client choisit sa table)</option>
                    {tables.map(t => (
                      <option key={t.id} value={t.number}>
                        Table {t.number} — {t.section} ({t.seats} places)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-300 flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-amber-600 dark:text-yellow-400" />
                      <span>URL HTTPS publique publiée</span>
                    </label>
                    {publicBaseUrl && (
                      <button
                        type="button"
                        onClick={() => handleBaseUrlChange(isPrivatePreviewHost ? '' : currentOrigin)}
                        className="text-[11px] font-bold text-amber-700 dark:text-yellow-400 hover:underline flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Réinitialiser</span>
                      </button>
                    )}
                  </div>
                  <input
                    type="url"
                    value={publicBaseUrl}
                    onChange={e => handleBaseUrlChange(e.target.value)}
                    placeholder="https://votre-service.run.app"
                    className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 rounded-xl px-3 py-2.5 text-xs font-mono text-slate-800 dark:text-zinc-200 focus:outline-none focus:border-amber-500"
                  />
                  {publicBaseUrl.trim() && !hasValidPublishedUrl && (
                    <p className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold mt-1">
                      Saisissez une URL HTTPS publique valide (les liens <code className="font-mono">ais-dev-...</code> ou locaux sont refusés).
                    </p>
                  )}
                  {savedHttpsUrls.length > 0 && (
                    <div className="mt-2 space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                        Liens HTTPS enregistrés (cliquer pour réutiliser) :
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {savedHttpsUrls.map(savedUrl => {
                          const isSelected = normalizedBaseUrl === savedUrl;
                          return (
                            <button
                              key={savedUrl}
                              type="button"
                              onClick={() => handleBaseUrlChange(savedUrl)}
                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono transition-colors truncate max-w-full ${
                                isSelected
                                  ? 'bg-amber-500/15 border-amber-500 text-amber-900 dark:text-yellow-300 font-bold'
                                  : 'bg-slate-100 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:border-amber-400'
                              }`}
                            >
                              {savedUrl.replace(/^https:\/\//, '')}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-300 mb-1.5">
                    Lien public du menu (/menu)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={hasValidPublishedUrl ? activeUrl : ''}
                      placeholder="Disponible après publication HTTPS"
                      className="flex-1 bg-slate-100 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl px-3 py-2.5 text-xs font-mono text-slate-700 dark:text-zinc-300 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={!hasValidPublishedUrl}
                      onClick={handleCopyUrl}
                      className="px-3.5 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed dark:bg-zinc-800 dark:hover:bg-zinc-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shrink-0"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Copié' : 'Copier'}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={!hasValidPublishedUrl || !singleQrDataUrl}
                    onClick={handleDownloadPng}
                    className="px-4 py-3 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Télécharger PNG</span>
                  </button>

                  <button
                    type="button"
                    disabled={!hasValidPublishedUrl}
                    onClick={handlePrint}
                    className="px-4 py-3 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-800 dark:text-white font-bold text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 transition-colors"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Imprimer ce QR</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setViewMode('preview')}
                  className="w-full px-4 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 transition-colors"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>Tester le menu client ici (sans erreur de cookie)</span>
                </button>

                {hasValidPublishedUrl && (
                  <a
                    href={activeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Ouvrir le lien public dans un nouvel onglet</span>
                  </a>
                )}

                <div className="p-3.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs text-slate-700 dark:text-zinc-300 space-y-1">
                  <p className="font-bold flex items-center gap-1.5 text-amber-700 dark:text-yellow-400">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>Sécurité & Synchronisation</span>
                  </p>
                  <p className="text-[11px] opacity-90">
                    La page publique affiche uniquement vos plats disponibles et vos tables. Les prix sont recalculés côté serveur et les commandes apparaissent en direct avec le statut « Nouvelle ».
                  </p>
                </div>
              </div>
            </div>
          )}

          {viewMode === 'all-tables' && (
            <div className="space-y-4">
              <div className="print-hide-area flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 p-4 rounded-2xl">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Planche d'impression par table
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Chaque QR code lie automatiquement la commande client à son numéro de table.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!hasValidPublishedUrl}
                  onClick={handlePrint}
                  className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl flex items-center gap-2 shrink-0"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimer toutes les tables</span>
                </button>
              </div>

              <div id="qr-printable-area" className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                {tables.map(t => (
                  <div
                    key={t.id}
                    className="bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-2xl p-3.5 text-center space-y-2 break-inside-avoid"
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-yellow-400 truncate">
                      {currentRestaurant.restaurantName}
                    </p>
                    <p className="text-sm font-black text-slate-900 dark:text-white">
                      Table {t.number}
                    </p>
                    <div className="bg-white p-2 rounded-xl border border-slate-100 inline-block">
                      {hasValidPublishedUrl && tableQrMap[t.number] ? (
                        <img
                          src={tableQrMap[t.number]}
                          alt={`QR Table ${t.number}`}
                          className="w-28 h-28 object-contain mx-auto"
                        />
                      ) : (
                        <div className="w-28 h-28 flex items-center justify-center text-[10px] text-slate-400 px-2">
                          {hasValidPublishedUrl ? '…' : 'URL requise'}
                        </div>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-zinc-400 font-semibold">
                      {t.section} · Scannez pour commander
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {viewMode === 'preview' && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 p-3 rounded-xl">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-zinc-300">
                  <span>Tester pour :</span>
                  <select
                    value={selectedTable}
                    onChange={e => {
                      const val = e.target.value;
                      setSelectedTable(val === 'general' ? 'general' : Number(val));
                    }}
                    className="bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-bold"
                  >
                    <option value="general">Menu Général</option>
                    {tables.map(t => (
                      <option key={t.id} value={t.number}>
                        Table {t.number}
                      </option>
                    ))}
                  </select>
                </div>
                <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  Mode aperçu direct actif (commandes réelles)
                </span>
              </div>

              <div className="mx-auto max-w-[390px] h-[540px] border-4 border-slate-900 dark:border-zinc-700 rounded-3xl overflow-y-auto bg-stone-50 shadow-xl">
                <PublicMenuPage
                  previewRestaurantSlug={currentRestaurant.username}
                  previewTableNumber={selectedTable === 'general' ? null : selectedTable}
                  embeddedPreview
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
