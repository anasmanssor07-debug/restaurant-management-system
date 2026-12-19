import React, { useState, useEffect, useMemo } from 'react';
import QRCode from 'qrcode';
import { useRestaurant } from '../../context/RestaurantContext';
import { MENU_CATEGORIES } from '../../data/menuData';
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
  RotateCcw,
  Link2,
  Plus,
  Trash2,
  UtensilsCrossed,
  RefreshCw,
  CheckCircle2
} from 'lucide-react';

interface SavedCustomQrLink {
  id: string;
  label: string;
  subtitle?: string;
  url: string;
  createdAt: string;
}

export const MenuQRCodeModal: React.FC = () => {
  const {
    currentRestaurant,
    tables,
    menuItems,
    isQrMenuModalOpen,
    setIsQrMenuModalOpen,
    qrModalTableNumber,
    updateRestaurantInfo
  } = useRestaurant();

  const isPreviewOrLocalHost = (hostname: string): boolean => {
    const h = (hostname || '').toLowerCase().trim().replace(/^\[|\]$/g, '');
    if (
      !h ||
      h.startsWith('ais-dev-') ||
      h === 'localhost' ||
      h === '127.0.0.1' ||
      h === '0.0.0.0' ||
      h === '::1' ||
      h.endsWith('.local')
    ) {
      return true;
    }
    // Reject private network IPv4 ranges (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, 169.254.0.0/16)
    if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
    if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
    if (/^169\.254\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
    const match172 = h.match(/^172\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/);
    if (match172 && Number(match172[1]) >= 16 && Number(match172[1]) <= 31) return true;
    return false;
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

  const isValidCustomQrTarget = (rawValue: string): { valid: boolean; normalized: string; reason?: string } => {
    const trimmed = (rawValue || '').trim();
    if (!trimmed) return { valid: false, normalized: '' };

    if (/^(mailto:|tel:|wifi:)/i.test(trimmed)) {
      return { valid: true, normalized: trimmed };
    }

    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
      const parsed = new URL(withProto);
      if (isPreviewOrLocalHost(parsed.hostname)) {
        return {
          valid: false,
          normalized: '',
          reason: "Les liens d'aperçu privé (ais-dev-...) ou locaux sont refusés."
        };
      }
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        return { valid: false, normalized: '', reason: 'Utilisez un lien https:// valide.' };
      }
      return { valid: true, normalized: parsed.toString() };
    } catch {
      return { valid: false, normalized: '', reason: 'Lien invalide. Exemple : https://mon-site.com' };
    }
  };

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';
  const isPrivatePreviewHost = isPreviewOrLocalHost(currentHost) || !currentOrigin.startsWith('https://');

  const restSlug = (currentRestaurant.username || 'default').toLowerCase();
  const storageKey = `qr_public_base_url_${restSlug}`;
  const globalStorageKey = 'qr_public_base_url_global';
  const savedLinksKey = 'qr_saved_https_urls';
  const customLinksKey = `qr_custom_links_${restSlug}`;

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

  const loadSavedCustomLinks = (): SavedCustomQrLink[] => {
    try {
      const raw = localStorage.getItem(customLinksKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (item: any) => item && typeof item.url === 'string' && typeof item.label === 'string'
          );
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

  // Available menu categories (dynamic from current restaurant menu items)
  const menuCategories = useMemo(() => {
    const availableItems = menuItems.filter(i => i && i.isAvailable !== false);
    const present = Array.from(new Set(availableItems.map(i => i.category).filter(Boolean)));
    return [
      ...MENU_CATEGORIES.filter(c => c !== 'Tous' && present.includes(c)),
      ...present.filter(c => c !== 'Tous' && !MENU_CATEGORIES.includes(c as any))
    ];
  }, [menuItems]);

  const [viewMode, setViewMode] = useState<'single' | 'all-tables' | 'custom-links' | 'preview'>('single');
  const [boardMode, setBoardMode] = useState<'tables' | 'categories'>('tables');
  // Target selection in single menu QR tab: 'general', 'table:<num>', or 'cat:<name>'
  const [selectedTarget, setSelectedTarget] = useState<string>('general');
  const [publicBaseUrl, setPublicBaseUrl] = useState<string>(getInitialPublishedBaseUrl);
  const [savedHttpsUrls, setSavedHttpsUrls] = useState<string[]>(loadSavedHttpsUrls);

  const [singleQrDataUrl, setSingleQrDataUrl] = useState<string>('');
  const [tableQrMap, setTableQrMap] = useState<Record<number, string>>({});
  const [categoryQrMap, setCategoryQrMap] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);

  // Live reachability state for the configured HTTPS menu URL
  const [serverCheck, setServerCheck] = useState<{
    url: string;
    state: 'idle' | 'checking' | 'ok' | 'error';
    status: number;
    reason: string;
  }>({ url: '', state: 'idle', status: 0, reason: '' });
  const [checkNonce, setCheckNonce] = useState(0);

  // Custom links tab state
  const [customTitle, setCustomTitle] = useState<string>('Avis Google 5★');
  const [customSubtitle, setCustomSubtitle] = useState<string>('Partagez votre expérience chez nous');
  const [customUrlInput, setCustomUrlInput] = useState<string>('');
  const [customQrDataUrl, setCustomQrDataUrl] = useState<string>('');
  const [savedCustomLinks, setSavedCustomLinks] = useState<SavedCustomQrLink[]>(loadSavedCustomLinks);
  const [customCopied, setCustomCopied] = useState(false);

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
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: currentRestaurant.username,
          publicMenuBaseUrl: cleanUrl
        })
      }).catch(() => {});
    }
  };

  // Sync saved public base URL & custom links when restaurant changes
  useEffect(() => {
    const resolved = getInitialPublishedBaseUrl();
    setPublicBaseUrl(resolved);
    setSavedHttpsUrls(loadSavedHttpsUrls());
    setSavedCustomLinks(loadSavedCustomLinks());
    if (resolved && !isPrivatePreviewHost && isValidPublishedOrigin(currentOrigin)) {
      persistValidPublishedUrl(resolved);
    }
  }, [storageKey, customLinksKey, currentOrigin, isPrivatePreviewHost, currentRestaurant.publicMenuBaseUrl]);

  // Query same-server metadata (/api/public/server-info) for PUBLIC_URL or reverse-proxy HTTPS origin
  useEffect(() => {
    if (!isQrMenuModalOpen) return;
    let cancelled = false;
    fetch('/api/public/server-info')
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (cancelled || !data) return;
        const candidate =
          data.configuredPublicUrl && isValidPublishedOrigin(data.configuredPublicUrl)
            ? extractCleanBaseUrl(data.configuredPublicUrl)
            : !data.isPreviewProxy && data.requestOrigin && isValidPublishedOrigin(data.requestOrigin)
            ? extractCleanBaseUrl(data.requestOrigin)
            : '';
        if (candidate) {
          setPublicBaseUrl(prev => {
            if (prev && isValidPublishedOrigin(prev)) return prev;
            persistValidPublishedUrl(candidate);
            return candidate;
          });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isQrMenuModalOpen]);

  // Sync initial table selection when opened from TablesView
  useEffect(() => {
    if (isQrMenuModalOpen) {
      if (qrModalTableNumber && qrModalTableNumber > 0) {
        setSelectedTarget(`table:${qrModalTableNumber}`);
        setViewMode('single');
      } else {
        setSelectedTarget('general');
        setViewMode('single');
      }
      setCopied(false);
      setCustomCopied(false);
    }
  }, [isQrMenuModalOpen, qrModalTableNumber]);

  const parsedTarget = useMemo(() => {
    if (selectedTarget.startsWith('table:')) {
      const n = Number(selectedTarget.slice(6));
      return { kind: 'table' as const, tableNumber: Number.isFinite(n) && n > 0 ? n : null, category: undefined };
    }
    if (selectedTarget.startsWith('cat:')) {
      return { kind: 'category' as const, tableNumber: null, category: selectedTarget.slice(4) };
    }
    return { kind: 'general' as const, tableNumber: null, category: undefined };
  }, [selectedTarget]);

  const normalizedBaseUrl = useMemo(() => {
    const raw = (publicBaseUrl || '').trim();
    if (!raw) return '';
    return extractCleanBaseUrl(raw);
  }, [publicBaseUrl]);

  const hasValidPublishedUrl = useMemo(
    () => Boolean(normalizedBaseUrl) && isValidPublishedOrigin(normalizedBaseUrl),
    [normalizedBaseUrl]
  );

  // Check if the configured public HTTPS server actually responds (prevents printing QR codes for 503/404 URLs)
  useEffect(() => {
    if (!isQrMenuModalOpen || !hasValidPublishedUrl || !normalizedBaseUrl) {
      setServerCheck({ url: '', state: 'idle', status: 0, reason: '' });
      return;
    }
    let cancelled = false;
    setServerCheck({ url: normalizedBaseUrl, state: 'checking', status: 0, reason: 'Vérification du serveur en cours...' });
    const timer = setTimeout(() => {
      fetch(`/api/public/check-url?url=${encodeURIComponent(normalizedBaseUrl)}`)
        .then(res => res.json())
        .then(data => {
          if (cancelled) return;
          setServerCheck({
            url: normalizedBaseUrl,
            state: data?.reachable ? 'ok' : 'error',
            status: Number(data?.status || 0),
            reason: String(data?.reason || (data?.reachable ? 'Serveur en ligne' : 'Serveur inaccessible'))
          });
        })
        .catch(() => {
          if (cancelled) return;
          setServerCheck({
            url: normalizedBaseUrl,
            state: 'error',
            status: 0,
            reason: 'Impossible de vérifier le serveur actuellement.'
          });
        });
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isQrMenuModalOpen, hasValidPublishedUrl, normalizedBaseUrl, checkNonce]);

  const effectiveHostIsPreview = useMemo(() => {
    if (!normalizedBaseUrl) return isPrivatePreviewHost;
    try {
      const u = new URL(normalizedBaseUrl);
      return isPreviewOrLocalHost(u.hostname) || u.protocol !== 'https:';
    } catch {
      return true;
    }
  }, [normalizedBaseUrl, isPrivatePreviewHost]);

  const buildPublicMenuUrl = (opts?: { tableNum?: number | null; category?: string }) => {
    if (!hasValidPublishedUrl) return '';
    const params = new URLSearchParams();
    if (currentRestaurant.username) {
      params.set('r', currentRestaurant.username);
    }
    if (opts?.tableNum && opts.tableNum > 0) {
      params.set('table', String(opts.tableNum));
    }
    if (opts?.category && opts.category !== 'Tous') {
      params.set('cat', opts.category);
    }
    return `${normalizedBaseUrl}/menu?${params.toString()}`;
  };

  const activeUrl = useMemo(
    () =>
      buildPublicMenuUrl({
        tableNum: parsedTarget.tableNumber,
        category: parsedTarget.category
      }),
    [normalizedBaseUrl, hasValidPublishedUrl, currentRestaurant.username, parsedTarget]
  );

  const activeTargetDisplayTitle = useMemo(() => {
    if (parsedTarget.kind === 'table' && parsedTarget.tableNumber) {
      return `Table ${parsedTarget.tableNumber}`;
    }
    if (parsedTarget.kind === 'category' && parsedTarget.category) {
      return `Menu · ${parsedTarget.category}`;
    }
    return 'Menu Public Général';
  }, [parsedTarget]);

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

  // Generate QR code for single view ONLY when a valid permanent HTTPS URL is available
  useEffect(() => {
    if (!isQrMenuModalOpen || !hasValidPublishedUrl || !activeUrl) {
      setSingleQrDataUrl('');
      return;
    }
    let cancelled = false;

    QRCode.toDataURL(activeUrl, {
      width: 600,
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

  // Generate QR codes for all tables & categories when viewing 'all-tables'
  useEffect(() => {
    if (!isQrMenuModalOpen || viewMode !== 'all-tables' || !hasValidPublishedUrl) {
      setTableQrMap({});
      setCategoryQrMap({});
      return;
    }
    let cancelled = false;

    if (boardMode === 'tables') {
      Promise.all(
        tables.map(async t => {
          const url = buildPublicMenuUrl({ tableNum: t.number });
          const dataUrl = await QRCode.toDataURL(url, {
            width: 320,
            margin: 2,
            errorCorrectionLevel: 'M',
            color: { dark: '#09090b', light: '#ffffff' }
          });
          return [t.number, dataUrl] as const;
        })
      )
        .then(entries => {
          if (!cancelled) setTableQrMap(Object.fromEntries(entries));
        })
        .catch(() => {});
    } else {
      const catTargets = ['Tous', ...menuCategories];
      Promise.all(
        catTargets.map(async cat => {
          const url = buildPublicMenuUrl({ category: cat === 'Tous' ? undefined : cat });
          const dataUrl = await QRCode.toDataURL(url, {
            width: 320,
            margin: 2,
            errorCorrectionLevel: 'M',
            color: { dark: '#09090b', light: '#ffffff' }
          });
          return [cat, dataUrl] as const;
        })
      )
        .then(entries => {
          if (!cancelled) setCategoryQrMap(Object.fromEntries(entries));
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
    };
  }, [isQrMenuModalOpen, viewMode, boardMode, tables, menuCategories, currentRestaurant.username, normalizedBaseUrl, hasValidPublishedUrl]);

  // Custom link validation & QR generation
  const customLinkValidation = useMemo(
    () => isValidCustomQrTarget(customUrlInput),
    [customUrlInput]
  );

  useEffect(() => {
    if (!isQrMenuModalOpen || viewMode !== 'custom-links' || !customLinkValidation.valid || !customLinkValidation.normalized) {
      setCustomQrDataUrl('');
      return;
    }
    let cancelled = false;

    QRCode.toDataURL(customLinkValidation.normalized, {
      width: 600,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#09090b', light: '#ffffff' }
    })
      .then(dataUrl => {
        if (!cancelled) setCustomQrDataUrl(dataUrl);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [isQrMenuModalOpen, viewMode, customLinkValidation]);

  if (!isQrMenuModalOpen) return null;

  const triggerDownload = (href: string, filename: string) => {
    const link = document.createElement('a');
    link.href = href;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleCopyText = async (text: string, isCustom = false) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      if (isCustom) {
        setCustomCopied(true);
        setTimeout(() => setCustomCopied(false), 2000);
      } else {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {}
  };

  const handleDownloadSvg = async (urlToEncode: string, filename: string) => {
    if (!urlToEncode) return;
    try {
      const svgString = await QRCode.toString(urlToEncode, {
        type: 'svg',
        margin: 2,
        errorCorrectionLevel: 'M',
        color: { dark: '#09090b', light: '#ffffff' }
      });
      const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);
      triggerDownload(blobUrl, filename);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
    } catch {}
  };

  const handleDownloadPng = () => {
    if (!hasValidPublishedUrl || !singleQrDataUrl) return;
    const suffix =
      parsedTarget.kind === 'table' && parsedTarget.tableNumber
        ? `table_${parsedTarget.tableNumber}`
        : parsedTarget.kind === 'category' && parsedTarget.category
        ? `cat_${parsedTarget.category.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`
        : 'general';
    triggerDownload(singleQrDataUrl, `qr_menu_${currentRestaurant.username}_${suffix}.png`);
  };

  const handlePrint = () => {
    document.body.classList.add('printing-qr-codes');
    const cleanup = () => {
      document.body.classList.remove('printing-qr-codes');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => {
      window.print();
      setTimeout(cleanup, 1200);
    }, 100);
  };

  const handleSaveCustomLink = () => {
    if (!customLinkValidation.valid || !customLinkValidation.normalized) return;
    const cleanTitle = customTitle.trim() || 'Lien QR';
    const cleanSub = customSubtitle.trim();
    const newEntry: SavedCustomQrLink = {
      id: `qr-${Date.now()}`,
      label: cleanTitle,
      subtitle: cleanSub || undefined,
      url: customLinkValidation.normalized,
      createdAt: new Date().toISOString()
    };
    const nextList = [
      newEntry,
      ...savedCustomLinks.filter(item => item.url !== newEntry.url || item.label !== newEntry.label)
    ].slice(0, 20);
    setSavedCustomLinks(nextList);
    try {
      localStorage.setItem(customLinksKey, JSON.stringify(nextList));
    } catch {}
  };

  const handleDeleteCustomLink = (id: string) => {
    const nextList = savedCustomLinks.filter(item => item.id !== id);
    setSavedCustomLinks(nextList);
    try {
      localStorage.setItem(customLinksKey, JSON.stringify(nextList));
    } catch {}
  };

  const applyCustomPreset = (label: string, subtitle: string, placeholderUrl: string) => {
    setCustomTitle(label);
    setCustomSubtitle(subtitle);
    if (!customUrlInput.trim() || customUrlInput.startsWith('https://')) {
      setCustomUrlInput(placeholderUrl);
    }
  };

  return (
    <div className="qr-print-modal-container fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl sm:rounded-3xl w-full max-w-5xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="print-hide-area p-4 sm:p-5 border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/90 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 bg-amber-500 text-slate-950 dark:bg-yellow-400 rounded-xl shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                QR Codes Menus, Tables & Autres Liens
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 truncate">
                {currentRestaurant.restaurantName} · Menus publics, catégories, tables & liens personnalisés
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
        <div className="print-hide-area flex border-b border-slate-200 dark:border-zinc-800 bg-slate-100/60 dark:bg-zinc-950 px-4 pt-2 gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('single')}
            className={`px-3.5 py-2.5 text-xs font-bold rounded-t-xl border-t-2 whitespace-nowrap flex items-center gap-1.5 transition-all ${
              viewMode === 'single'
                ? 'bg-white dark:bg-zinc-900 text-amber-700 dark:text-yellow-400 border-amber-500 dark:border-yellow-400'
                : 'text-slate-600 dark:text-zinc-400 border-transparent hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>QR Menu / Catégorie</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('all-tables')}
            className={`px-3.5 py-2.5 text-xs font-bold rounded-t-xl border-t-2 whitespace-nowrap flex items-center gap-1.5 transition-all ${
              viewMode === 'all-tables'
                ? 'bg-white dark:bg-zinc-900 text-amber-700 dark:text-yellow-400 border-amber-500 dark:border-yellow-400'
                : 'text-slate-600 dark:text-zinc-400 border-transparent hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span>Planches Tables & Menus</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('custom-links')}
            className={`px-3.5 py-2.5 text-xs font-bold rounded-t-xl border-t-2 whitespace-nowrap flex items-center gap-1.5 transition-all ${
              viewMode === 'custom-links'
                ? 'bg-white dark:bg-zinc-900 text-amber-700 dark:text-yellow-400 border-amber-500 dark:border-yellow-400'
                : 'text-slate-600 dark:text-zinc-400 border-transparent hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Autres Liens ({savedCustomLinks.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('preview')}
            className={`px-3.5 py-2.5 text-xs font-bold rounded-t-xl border-t-2 whitespace-nowrap flex items-center gap-1.5 transition-all ${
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
        <div className="qr-print-body p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
          {/* Live server reachability status (only on Menu tabs) */}
          {!effectiveHostIsPreview && hasValidPublishedUrl && (viewMode === 'single' || viewMode === 'all-tables') && (
            serverCheck.state === 'error' ? (
              <div className="print-hide-area bg-rose-50 dark:bg-rose-500/10 border border-rose-300 dark:border-rose-500/40 rounded-2xl p-3.5 text-xs text-rose-950 dark:text-rose-200 flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <div className="space-y-1 min-w-0">
                    <p className="font-bold">
                      Serveur hors ligne ({serverCheck.status ? `HTTP ${serverCheck.status}` : 'inaccessible'}) — Ne pas imprimer ce QR code
                    </p>
                    <p className="text-[11px] opacity-95 leading-relaxed">
                      <code className="font-mono break-all">{normalizedBaseUrl}/menu</code> renvoie actuellement : <strong>{serverCheck.reason}</strong>.
                      Publiez une nouvelle version de votre application (ou saisissez une autre URL HTTPS active) puis cliquez sur <strong>Retester</strong>.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCheckNonce(n => n + 1)}
                  className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px] flex items-center gap-1 shrink-0"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Retester</span>
                </button>
              </div>
            ) : serverCheck.state === 'ok' ? (
              <div className="print-hide-area bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-300 dark:border-emerald-500/30 rounded-2xl p-3.5 text-xs text-emerald-950 dark:text-emerald-200 flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div className="space-y-0.5 min-w-0">
                    <p className="font-bold">
                      Serveur en ligne (HTTP {serverCheck.status}) : <code className="font-mono break-all">{normalizedBaseUrl}/menu</code>
                    </p>
                    <p className="text-[11px] opacity-90">
                      Le QR code est prêt à être scanné sur téléphone. L'interface de gestion (<code className="font-mono">/</code>) reste protégée.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCheckNonce(n => n + 1)}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-900 dark:text-emerald-200 font-bold text-[11px] flex items-center gap-1 shrink-0"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Tester</span>
                </button>
              </div>
            ) : (
              <div className="print-hide-area bg-slate-100 dark:bg-zinc-800/70 border border-slate-200 dark:border-zinc-700 rounded-2xl p-3.5 text-xs text-slate-700 dark:text-zinc-200 flex items-center gap-2.5">
                <RefreshCw className="w-4 h-4 text-amber-600 dark:text-yellow-400 animate-spin shrink-0" />
                <p className="font-semibold">
                  Vérification de la disponibilité de <code className="font-mono break-all">{normalizedBaseUrl}/menu</code>...
                </p>
              </div>
            )
          )}

          {(!hasValidPublishedUrl || effectiveHostIsPreview) && (viewMode === 'single' || viewMode === 'all-tables') && (
            <div className="print-hide-area bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 rounded-2xl p-3.5 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">
                  URL HTTPS publique requise pour les QR Codes du menu (/menu)
                </p>
                <p className="text-[11px] opacity-90 leading-relaxed">
                  Le menu <code className="font-mono">/menu</code> est déjà hébergé sur le même serveur que ce système, mais l'éditeur utilise un lien privé (<code className="font-mono">ais-dev-...</code>) bloqué par les téléphones.
                  Publiez ce serveur ou collez son URL HTTPS publique (<code className="font-mono">https://...</code>) ci-dessous (ou définissez <code className="font-mono">PUBLIC_URL</code> sur le serveur).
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
                    {activeTargetDisplayTitle}
                  </p>
                </div>

                <div className="inline-block bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  {hasValidPublishedUrl && singleQrDataUrl ? (
                    <img
                      src={singleQrDataUrl}
                      alt={`QR Code ${activeTargetDisplayTitle}`}
                      className="w-52 h-52 sm:w-60 sm:h-60 object-contain mx-auto"
                    />
                  ) : (
                    <div className="w-52 h-52 sm:w-60 sm:h-60 flex flex-col items-center justify-center text-center px-4 gap-2 text-slate-500">
                      <QrCode className="w-10 h-10 text-amber-500/70" />
                      <p className="text-xs font-bold text-slate-700">
                        En attente de l'URL HTTPS publiée
                      </p>
                      <p className="text-[11px] text-slate-400 leading-snug">
                        Collez votre URL HTTPS publique à droite pour générer ce QR code.
                      </p>
                    </div>
                  )}
                </div>

                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Consultez la carte et envoyez votre commande directement en cuisine.
                </p>

                {hasValidPublishedUrl && serverCheck.state === 'error' && (
                  <p className="print-hide-area text-[11px] font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-xl px-3 py-2">
                    Attention : ce lien renvoie actuellement {serverCheck.status ? `HTTP ${serverCheck.status}` : 'une erreur'}. Republiez le serveur avant d'imprimer.
                  </p>
                )}
              </div>

              {/* Configuration & Actions */}
              <div className="print-hide-area space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-300 mb-1.5">
                    Cible du QR Code (Menu Général, Table ou Catégorie) :
                  </label>
                  <select
                    value={selectedTarget}
                    onChange={e => setSelectedTarget(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 rounded-xl p-3 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="general">Menu Public Général (toute la carte)</option>
                    <optgroup label="Par Table (commande liée à la table)">
                      {tables.map(t => (
                        <option key={t.id} value={`table:${t.number}`}>
                          Table {t.number} — {t.section} ({t.seats} places)
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Par Catégorie du Menu (accès direct)">
                      {menuCategories.map(cat => (
                        <option key={cat} value={`cat:${cat}`}>
                          Menu · {cat}
                        </option>
                      ))}
                    </optgroup>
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
                    Lien généré (/menu)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={hasValidPublishedUrl ? activeUrl : ''}
                      placeholder="Disponible après saisie d'une URL HTTPS"
                      className="flex-1 bg-slate-100 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl px-3 py-2.5 text-xs font-mono text-slate-700 dark:text-zinc-300 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={!hasValidPublishedUrl}
                      onClick={() => handleCopyText(activeUrl, false)}
                      className="px-3.5 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed dark:bg-zinc-800 dark:hover:bg-zinc-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shrink-0"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Copié' : 'Copier'}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  <button
                    type="button"
                    disabled={!hasValidPublishedUrl || !singleQrDataUrl}
                    onClick={handleDownloadPng}
                    className="px-3 py-3 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>PNG</span>
                  </button>

                  <button
                    type="button"
                    disabled={!hasValidPublishedUrl || !activeUrl}
                    onClick={() =>
                      handleDownloadSvg(activeUrl, `qr_menu_${currentRestaurant.username}.svg`)
                    }
                    className="px-3 py-3 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed dark:bg-zinc-800 dark:hover:bg-zinc-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>SVG</span>
                  </button>

                  <button
                    type="button"
                    disabled={!hasValidPublishedUrl}
                    onClick={handlePrint}
                    className="px-3 py-3 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-800 dark:text-white font-bold text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Imprimer</span>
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
                    La page publique affiche uniquement vos plats disponibles et vos tables. Les prix sont recalculés côté serveur et les commandes arrivent en direct avec le statut « Nouvelle ».
                  </p>
                </div>
              </div>
            </div>
          )}

          {viewMode === 'all-tables' && (
            <div className="space-y-4">
              <div className="print-hide-area flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 p-4 rounded-2xl">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setBoardMode('tables')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        boardMode === 'tables'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300'
                      }`}
                    >
                      Tables ({tables.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setBoardMode('categories')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 ${
                        boardMode === 'categories'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300'
                      }`}
                    >
                      <UtensilsCrossed className="w-3.5 h-3.5" />
                      <span>Menus & Catégories ({menuCategories.length + 1})</span>
                    </button>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    {boardMode === 'tables'
                      ? 'Chaque QR code lie automatiquement la commande client à son numéro de table.'
                      : 'Un QR code pour la carte complète et un QR code direct par catégorie du menu.'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!hasValidPublishedUrl}
                  onClick={handlePrint}
                  className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl flex items-center gap-2 shrink-0"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimer la planche</span>
                </button>
              </div>

              {boardMode === 'tables' ? (
                <div id="qr-printable-area" className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                  {tables.map(t => {
                    const qrSrc = tableQrMap[t.number];
                    const tableUrl = buildPublicMenuUrl({ tableNum: t.number });
                    return (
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
                          {hasValidPublishedUrl && qrSrc ? (
                            <img
                              src={qrSrc}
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
                        {hasValidPublishedUrl && qrSrc && (
                          <div className="print-hide-area flex items-center justify-center gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                triggerDownload(qrSrc, `qr_menu_${currentRestaurant.username}_table_${t.number}.png`)
                              }
                              className="px-2 py-1 text-[10px] font-bold bg-slate-100 dark:bg-zinc-800 hover:bg-amber-500/20 text-slate-700 dark:text-zinc-200 rounded-lg"
                            >
                              PNG
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopyText(tableUrl, false)}
                              className="px-2 py-1 text-[10px] font-bold bg-slate-100 dark:bg-zinc-800 hover:bg-amber-500/20 text-slate-700 dark:text-zinc-200 rounded-lg"
                            >
                              Lien
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div id="qr-printable-area" className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                  {['Tous', ...menuCategories].map(cat => {
                    const qrSrc = categoryQrMap[cat];
                    const catUrl = buildPublicMenuUrl({ category: cat === 'Tous' ? undefined : cat });
                    const displayLabel = cat === 'Tous' ? 'Menu Complet' : cat;
                    return (
                      <div
                        key={cat}
                        className="bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-2xl p-3.5 text-center space-y-2 break-inside-avoid"
                      >
                        <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-yellow-400 truncate">
                          {currentRestaurant.restaurantName}
                        </p>
                        <p className="text-sm font-black text-slate-900 dark:text-white truncate">
                          {displayLabel}
                        </p>
                        <div className="bg-white p-2 rounded-xl border border-slate-100 inline-block">
                          {hasValidPublishedUrl && qrSrc ? (
                            <img
                              src={qrSrc}
                              alt={`QR ${displayLabel}`}
                              className="w-28 h-28 object-contain mx-auto"
                            />
                          ) : (
                            <div className="w-28 h-28 flex items-center justify-center text-[10px] text-slate-400 px-2">
                              {hasValidPublishedUrl ? '…' : 'URL requise'}
                            </div>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-500 dark:text-zinc-400 font-semibold">
                          Scannez pour voir {displayLabel}
                        </p>
                        {hasValidPublishedUrl && qrSrc && (
                          <div className="print-hide-area flex items-center justify-center gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                triggerDownload(
                                  qrSrc,
                                  `qr_menu_${currentRestaurant.username}_${cat
                                    .toLowerCase()
                                    .replace(/[^a-z0-9]+/g, '_')}.png`
                                )
                              }
                              className="px-2 py-1 text-[10px] font-bold bg-slate-100 dark:bg-zinc-800 hover:bg-amber-500/20 text-slate-700 dark:text-zinc-200 rounded-lg"
                            >
                              PNG
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopyText(catUrl, false)}
                              className="px-2 py-1 text-[10px] font-bold bg-slate-100 dark:bg-zinc-800 hover:bg-amber-500/20 text-slate-700 dark:text-zinc-200 rounded-lg"
                            >
                              Lien
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {viewMode === 'custom-links' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                {/* Printable Custom Link QR Card */}
                <div id="qr-printable-area" className="bg-stone-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 text-center space-y-4">
                  <div className="space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-widest text-amber-700 dark:text-yellow-400 truncate">
                      {currentRestaurant.restaurantName}
                    </p>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white break-words">
                      {customTitle.trim() || 'Lien Rapide'}
                    </h3>
                    {customSubtitle.trim() && (
                      <p className="text-xs font-semibold text-slate-600 dark:text-zinc-400">
                        {customSubtitle.trim()}
                      </p>
                    )}
                  </div>

                  <div className="inline-block bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    {customLinkValidation.valid && customQrDataUrl ? (
                      <img
                        src={customQrDataUrl}
                        alt={`QR Code ${customTitle || 'Lien'}`}
                        className="w-52 h-52 sm:w-60 sm:h-60 object-contain mx-auto"
                      />
                    ) : (
                      <div className="w-52 h-52 sm:w-60 sm:h-60 flex flex-col items-center justify-center text-center px-4 gap-2 text-slate-500">
                        <Link2 className="w-10 h-10 text-amber-500/70" />
                        <p className="text-xs font-bold text-slate-700">
                          Saisissez un lien à droite
                        </p>
                        <p className="text-[11px] text-slate-400 leading-snug">
                          Avis Google, Instagram, WhatsApp, site web, menu externe, ou Wi-Fi.
                        </p>
                      </div>
                    )}
                  </div>

                  {customLinkValidation.valid && (
                    <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 break-all">
                      {customLinkValidation.normalized}
                    </p>
                  )}
                </div>

                {/* Custom Link Form & Actions */}
                <div className="print-hide-area space-y-4">
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 block">
                      Modèles rapides :
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          applyCustomPreset(
                            'Avis Google 5★',
                            'Votre avis compte beaucoup pour nous !',
                            'https://g.page/r/'
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-zinc-800 hover:bg-amber-500/20 text-xs font-bold text-slate-700 dark:text-zinc-200"
                      >
                        Avis Google
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          applyCustomPreset(
                            'Suivez-nous sur Instagram',
                            'Découvrez nos plats du jour & stories',
                            'https://instagram.com/'
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-zinc-800 hover:bg-amber-500/20 text-xs font-bold text-slate-700 dark:text-zinc-200"
                      >
                        Instagram
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          applyCustomPreset(
                            'Commander sur WhatsApp',
                            'Réservation & livraison rapide',
                            'https://wa.me/'
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-zinc-800 hover:bg-amber-500/20 text-xs font-bold text-slate-700 dark:text-zinc-200"
                      >
                        WhatsApp
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          applyCustomPreset(
                            'Site Web & Carte',
                            'Visitez notre site officiel',
                            'https://'
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-zinc-800 hover:bg-amber-500/20 text-xs font-bold text-slate-700 dark:text-zinc-200"
                      >
                        Site Web
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCustomTitle('Wi-Fi Clients Gratuit');
                          setCustomSubtitle('Scannez pour vous connecter automatiquement');
                          setCustomUrlInput('WIFI:T:WPA;S:NomDuWifi;P:MotDePasse;;');
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-zinc-800 hover:bg-amber-500/20 text-xs font-bold text-slate-700 dark:text-zinc-200"
                      >
                        Wi-Fi
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-300 mb-1">
                      Titre affiché sur la carte QR
                    </label>
                    <input
                      type="text"
                      value={customTitle}
                      onChange={e => setCustomTitle(e.target.value)}
                      placeholder="ex: Avis Google, Menu PDF, Instagram…"
                      className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-300 mb-1">
                      Sous-titre (facultatif)
                    </label>
                    <input
                      type="text"
                      value={customSubtitle}
                      onChange={e => setCustomSubtitle(e.target.value)}
                      placeholder="ex: Scannez avec votre téléphone"
                      className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-zinc-200 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-300 mb-1">
                      Lien de destination (HTTPS, tel:, mailto:, WIFI:)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={customUrlInput}
                        onChange={e => setCustomUrlInput(e.target.value)}
                        placeholder="https://instagram.com/votre_restaurant"
                        className="flex-1 bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 rounded-xl px-3 py-2.5 text-xs font-mono text-slate-800 dark:text-zinc-200 focus:outline-none focus:border-amber-500"
                      />
                      <button
                        type="button"
                        disabled={!customLinkValidation.valid}
                        onClick={() => handleCopyText(customLinkValidation.normalized, true)}
                        className="px-3 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 dark:bg-zinc-800 text-white font-bold text-xs rounded-xl flex items-center gap-1 shrink-0"
                      >
                        {customCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{customCopied ? 'Copié' : 'Copier'}</span>
                      </button>
                    </div>
                    {customUrlInput.trim() && !customLinkValidation.valid && customLinkValidation.reason && (
                      <p className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold mt-1">
                        {customLinkValidation.reason}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                      type="button"
                      disabled={!customLinkValidation.valid}
                      onClick={handleSaveCustomLink}
                      className="px-3 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Sauver</span>
                    </button>
                    <button
                      type="button"
                      disabled={!customQrDataUrl}
                      onClick={() =>
                        triggerDownload(
                          customQrDataUrl,
                          `qr_${(customTitle || 'lien').toLowerCase().replace(/[^a-z0-9]+/g, '_')}.png`
                        )
                      }
                      className="px-3 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold text-xs rounded-xl flex items-center justify-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>PNG</span>
                    </button>
                    <button
                      type="button"
                      disabled={!customLinkValidation.valid}
                      onClick={() =>
                        handleDownloadSvg(
                          customLinkValidation.normalized,
                          `qr_${(customTitle || 'lien').toLowerCase().replace(/[^a-z0-9]+/g, '_')}.svg`
                        )
                      }
                      className="px-3 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>SVG</span>
                    </button>
                    <button
                      type="button"
                      disabled={!customLinkValidation.valid}
                      onClick={handlePrint}
                      className="px-3 py-2.5 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 dark:bg-zinc-800 text-slate-800 dark:text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Imprimer</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Saved Custom QR Links Library */}
              {savedCustomLinks.length > 0 && (
                <div className="print-hide-area border-t border-slate-200 dark:border-zinc-800 pt-4 space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-300">
                    Liens enregistrés ({savedCustomLinks.length}) — cliquez pour charger ou réutiliser
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {savedCustomLinks.map(item => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setCustomTitle(item.label);
                            setCustomSubtitle(item.subtitle || '');
                            setCustomUrlInput(item.url);
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {item.label}
                          </p>
                          <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 truncate">
                            {item.url}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomLink(item.id)}
                          aria-label={`Supprimer ${item.label}`}
                          className="p-2 text-slate-400 hover:text-rose-600 rounded-lg shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {viewMode === 'preview' && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 p-3 rounded-xl">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-zinc-300">
                  <span>Tester pour :</span>
                  <select
                    value={selectedTarget}
                    onChange={e => setSelectedTarget(e.target.value)}
                    className="bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs font-bold"
                  >
                    <option value="general">Menu Général</option>
                    <optgroup label="Tables">
                      {tables.map(t => (
                        <option key={t.id} value={`table:${t.number}`}>
                          Table {t.number}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Catégories">
                      {menuCategories.map(cat => (
                        <option key={cat} value={`cat:${cat}`}>
                          {cat}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>
                <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  Mode aperçu direct actif (commandes réelles)
                </span>
              </div>

              <div className="mx-auto max-w-[390px] h-[540px] border-4 border-slate-900 dark:border-zinc-700 rounded-3xl overflow-y-auto bg-stone-50 shadow-xl">
                <PublicMenuPage
                  previewRestaurantSlug={currentRestaurant.username}
                  previewTableNumber={parsedTarget.tableNumber}
                  previewCategory={parsedTarget.category}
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
