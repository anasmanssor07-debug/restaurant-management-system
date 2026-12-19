import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  ShoppingBag,
  Plus,
  Minus,
  X,
  CheckCircle2,
  MapPin,
  UtensilsCrossed,
  ChevronRight,
  Trash2,
  Loader2,
  AlertCircle,
  MessageSquare,
  ReceiptText
} from 'lucide-react';

interface PublicRestaurant {
  id: string;
  username: string;
  restaurantName: string;
  tagline?: string;
  currency: string;
  address?: string;
  initials?: string;
  brandColor?: string;
}

interface PublicMenuItem {
  id: string;
  name: string;
  category: string;
  price: number;
  description?: string;
  image?: string;
  options?: string[];
  isChefSpecial?: boolean;
}

interface PublicTable {
  id: number;
  number: number;
  seats: number;
  section: string;
}

interface CartEntry {
  key: string;
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  selectedOption?: string;
  customNotes?: string;
}

interface ConfirmedOrder {
  id: string;
  orderNumber: number;
  customerName: string;
  tableNumber: number;
  items: {
    id: string;
    menuItemId: string;
    name: string;
    price: number;
    quantity: number;
    selectedOption?: string;
    customNotes?: string;
  }[];
  subtotal: number;
  total: number;
  status: string;
  notes?: string;
  createdAt: string;
  currency: string;
}

function getPublicParamsFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const queryRest = (params.get('r') || params.get('restaurant') || '').trim();
  const pathParts = window.location.pathname.split('/').filter(Boolean);
  // Support /menu/:username as well as /menu?r=:username
  const pathRest =
    pathParts.length >= 2 && pathParts[0].toLowerCase() === 'menu'
      ? decodeURIComponent(pathParts[1]).trim()
      : '';
  const restaurantSlug = queryRest || pathRest;

  const rawTable = params.get('table') || params.get('t') || '';
  const parsedTable = parseInt(rawTable, 10);
  const initialTable = !isNaN(parsedTable) && parsedTable > 0 ? parsedTable : null;
  const initialCategory = (params.get('cat') || params.get('category') || '').trim();

  return {
    restaurantSlug,
    initialTable,
    initialCategory,
    hasExplicitRestaurant: Boolean(restaurantSlug),
    hasLockedTable: initialTable !== null
  };
}

interface PublicMenuPageProps {
  previewRestaurantSlug?: string;
  previewTableNumber?: number | null;
  previewCategory?: string;
  embeddedPreview?: boolean;
}

export const PublicMenuPage: React.FC<PublicMenuPageProps> = ({
  previewRestaurantSlug,
  previewTableNumber,
  previewCategory,
  embeddedPreview = false
}) => {
  const urlInfo = useMemo(() => {
    if (previewRestaurantSlug !== undefined) {
      return {
        restaurantSlug: previewRestaurantSlug,
        initialTable: previewTableNumber ?? null,
        initialCategory: (previewCategory || '').trim(),
        hasExplicitRestaurant: Boolean(previewRestaurantSlug),
        hasLockedTable: previewTableNumber !== undefined && previewTableNumber !== null
      };
    }
    return getPublicParamsFromUrl();
  }, [previewRestaurantSlug, previewTableNumber, previewCategory]);

  const [selectedSlug, setSelectedSlug] = useState<string>(urlInfo.restaurantSlug);
  const [restaurant, setRestaurant] = useState<PublicRestaurant | null>(null);
  const [availableRestaurants, setAvailableRestaurants] = useState<PublicRestaurant[]>([]);
  const [categories, setCategories] = useState<string[]>(['Tous']);
  const [menuItems, setMenuItems] = useState<PublicMenuItem[]>([]);
  const [tables, setTables] = useState<PublicTable[]>([]);

  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Browsing filters
  const [activeCategory, setActiveCategory] = useState<string>('Tous');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Table selection
  const [selectedTableNumber, setSelectedTableNumber] = useState<number | null>(urlInfo.initialTable);
  const [isTablePickerOpen, setIsTablePickerOpen] = useState<boolean>(false);

  useEffect(() => {
    if (previewRestaurantSlug !== undefined) {
      setSelectedSlug(previewRestaurantSlug);
    }
  }, [previewRestaurantSlug]);

  useEffect(() => {
    if (previewTableNumber !== undefined) {
      setSelectedTableNumber(previewTableNumber ?? null);
    }
  }, [previewTableNumber]);

  // Cart & Modals
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [optionPickerItem, setOptionPickerItem] = useState<PublicMenuItem | null>(null);
  const [pickedOption, setPickedOption] = useState<string>('');
  const [pickedCustomNote, setPickedCustomNote] = useState<string>('');

  // Checkout fields
  const [customerName, setCustomerName] = useState<string>('');
  const [orderNotes, setOrderNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrder | null>(null);
  const [recentOrders, setRecentOrders] = useState<ConfirmedOrder[]>([]);

  // Fetch public menu data
  useEffect(() => {
    let isCancelled = false;

    const loadMenu = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const endpoint = selectedSlug
          ? `/api/public/menu/${encodeURIComponent(selectedSlug)}?t=${Date.now()}`
          : `/api/public/menu?t=${Date.now()}`;
        const res = await fetch(endpoint, {
          headers: { 'Cache-Control': 'no-cache, no-store' }
        });
        const data = await res.json();

        if (isCancelled) return;

        if (!res.ok || !data.success) {
          setLoadError(data?.error || 'Impossible de charger le menu.');
          setLoading(false);
          return;
        }

        setRestaurant(data.restaurant);
        if (Array.isArray(data.availableRestaurants)) {
          setAvailableRestaurants(data.availableRestaurants);
        }
        const loadedCategories: string[] = Array.isArray(data.categories) ? data.categories : ['Tous'];
        setCategories(loadedCategories);
        if (urlInfo.initialCategory) {
          const normTarget = urlInfo.initialCategory.toLowerCase();
          const matchedCat = loadedCategories.find(c => c.toLowerCase() === normTarget);
          setActiveCategory(matchedCat || 'Tous');
        } else if (previewCategory !== undefined) {
          setActiveCategory('Tous');
        }
        setMenuItems(Array.isArray(data.menuItems) ? data.menuItems : []);
        const loadedTables: PublicTable[] = Array.isArray(data.tables) ? data.tables : [];
        setTables(loadedTables);

        // If QR table number is not present in URL or invalid for this restaurant, keep null or validate
        if (urlInfo.initialTable) {
          const valid = loadedTables.some(t => t.number === urlInfo.initialTable);
          setSelectedTableNumber(valid ? urlInfo.initialTable : loadedTables[0]?.number ?? null);
        } else {
          setSelectedTableNumber(prev =>
            prev && loadedTables.some(t => t.number === prev) ? prev : null
          );
        }
      } catch {
        if (!isCancelled) {
          setLoadError('Connexion au restaurant impossible pour le moment. Veuillez réessayer.');
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    loadMenu();
    return () => {
      isCancelled = true;
    };
  }, [selectedSlug, urlInfo.initialTable]);

  // Restore session order confirmations
  useEffect(() => {
    if (!restaurant?.username) return;
    try {
      const saved = sessionStorage.getItem(`qr_recent_orders_${restaurant.username}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setRecentOrders(parsed);
      }
    } catch {}
  }, [restaurant?.username]);

  const currency = restaurant?.currency || 'DH';

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter(item => {
      const matchCat = activeCategory === 'Tous' || item.category === activeCategory;
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [menuItems, activeCategory, searchQuery]);

  // Group items by category when viewing 'Tous'
  const groupedSections = useMemo(() => {
    if (activeCategory !== 'Tous') {
      return [{ category: activeCategory, items: filteredItems }];
    }
    const orderedCats = categories.filter(c => c !== 'Tous');
    const sections: { category: string; items: PublicMenuItem[] }[] = [];
    for (const cat of orderedCats) {
      const catItems = filteredItems.filter(i => i.category === cat);
      if (catItems.length > 0) {
        sections.push({ category: cat, items: catItems });
      }
    }
    // Catch any category not in orderedCats
    const remaining = filteredItems.filter(i => !orderedCats.includes(i.category));
    if (remaining.length > 0) {
      sections.push({ category: 'Autres', items: remaining });
    }
    return sections;
  }, [filteredItems, activeCategory, categories]);

  const totalItemsCount = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.quantity, 0),
    [cart]
  );

  const estimatedTotal = useMemo(
    () => Math.round(cart.reduce((sum, entry) => sum + entry.price * entry.quantity, 0) * 100) / 100,
    [cart]
  );

  const getItemQuantityInCart = (menuItemId: string) =>
    cart
      .filter(entry => entry.menuItemId === menuItemId)
      .reduce((sum, entry) => sum + entry.quantity, 0);

  const addItemToCart = (item: PublicMenuItem, selectedOption?: string, customNotes?: string) => {
    const cleanOpt = selectedOption?.trim() || undefined;
    const cleanNote = customNotes?.trim() || undefined;
    const key = `${item.id}::${cleanOpt || ''}::${cleanNote || ''}`;

    setCart(prev => {
      const existingIdx = prev.findIndex(e => e.key === key);
      if (existingIdx >= 0) {
        return prev.map((e, idx) =>
          idx === existingIdx ? { ...e, quantity: Math.min(50, e.quantity + 1) } : e
        );
      }
      return [
        ...prev,
        {
          key,
          menuItemId: item.id,
          name: item.name,
          price: item.price,
          quantity: 1,
          selectedOption: cleanOpt,
          customNotes: cleanNote
        }
      ];
    });
  };

  const handleTapAddItem = (item: PublicMenuItem) => {
    if (item.options && item.options.length > 0) {
      setOptionPickerItem(item);
      setPickedOption(item.options[0]);
      setPickedCustomNote('');
      return;
    }
    addItemToCart(item);
  };

  const handleSimpleIncrement = (menuItemId: string) => {
    const item = menuItems.find(i => i.id === menuItemId);
    if (!item) return;
    if (item.options && item.options.length > 0) {
      setOptionPickerItem(item);
      setPickedOption(item.options[0]);
      setPickedCustomNote('');
      return;
    }
    addItemToCart(item);
  };

  const handleSimpleDecrement = (menuItemId: string) => {
    setCart(prev => {
      // Find last entry for this menuItemId
      const idx = [...prev].reverse().findIndex(e => e.menuItemId === menuItemId);
      if (idx < 0) return prev;
      const actualIdx = prev.length - 1 - idx;
      const target = prev[actualIdx];
      if (target.quantity <= 1) {
        return prev.filter((_, i) => i !== actualIdx);
      }
      return prev.map((e, i) => (i === actualIdx ? { ...e, quantity: e.quantity - 1 } : e));
    });
  };

  const updateCartEntryQuantity = (key: string, delta: number) => {
    setCart(prev =>
      prev
        .map(e => (e.key === key ? { ...e, quantity: Math.min(50, e.quantity + delta) } : e))
        .filter(e => e.quantity > 0)
    );
  };

  const handleConfirmOptionItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!optionPickerItem) return;
    addItemToCart(optionPickerItem, pickedOption, pickedCustomNote);
    setOptionPickerItem(null);
    setPickedOption('');
    setPickedCustomNote('');
  };

  const pendingOrderKeyRef = React.useRef<string | null>(null);
  const cartSignature = useMemo(
    () =>
      JSON.stringify({
        t: selectedTableNumber,
        n: customerName.trim(),
        m: orderNotes.trim(),
        i: cart.map(e => [e.menuItemId, e.quantity, e.selectedOption || '', e.customNotes || ''])
      }),
    [selectedTableNumber, customerName, orderNotes, cart]
  );

  useEffect(() => {
    pendingOrderKeyRef.current = null;
  }, [cartSignature]);

  const handleSubmitOrder = async () => {
    if (!restaurant || cart.length === 0 || isSubmitting) return;

    if (!selectedTableNumber) {
      setSubmitError('Veuillez sélectionner votre numéro de table avant d’envoyer la commande.');
      setIsTablePickerOpen(true);
      return;
    }

    if (!pendingOrderKeyRef.current) {
      pendingOrderKeyRef.current =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `qr-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const response = await fetch(
        `/api/public/menu/${encodeURIComponent(restaurant.username)}/orders`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientOrderKey: pendingOrderKeyRef.current,
            tableNumber: selectedTableNumber,
            customerName: customerName.trim(),
            notes: orderNotes.trim(),
            items: cart.map(entry => ({
              menuItemId: entry.menuItemId,
              quantity: entry.quantity,
              selectedOption: entry.selectedOption,
              customNotes: entry.customNotes
            }))
          })
        }
      );

      const data = await response.json();
      if (!response.ok || !data.success || !data.order) {
        setSubmitError(data?.error || "Impossible d'envoyer votre commande. Veuillez réessayer.");
        setIsSubmitting(false);
        return;
      }

      const verifiedOrder: ConfirmedOrder = data.order;
      pendingOrderKeyRef.current = null;
      setCart([]);
      setOrderNotes('');
      setIsCartOpen(false);
      setConfirmedOrder(verifiedOrder);

      setRecentOrders(prev => {
        if (prev.some(o => o.id === verifiedOrder.id)) return prev;
        const next = [verifiedOrder, ...prev].slice(0, 5);
        try {
          sessionStorage.setItem(`qr_recent_orders_${restaurant.username}`, JSON.stringify(next));
        } catch {}
        return next;
      });
    } catch {
      setSubmitError('Erreur réseau lors de l’envoi. Vérifiez votre connexion et réessayez.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentTableInfo = useMemo(
    () => tables.find(t => t.number === selectedTableNumber) || null,
    [tables, selectedTableNumber]
  );

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 text-stone-900 flex flex-col items-center justify-center p-6">
        <Loader2 className="w-8 h-8 text-amber-600 animate-spin mb-3" />
        <p className="text-sm font-semibold text-stone-600">Chargement de la carte…</p>
      </div>
    );
  }

  // Error / Unavailable state
  if (loadError || !restaurant) {
    return (
      <div className="min-h-screen bg-stone-50 text-stone-900 flex items-center justify-center p-6">
        <div className="bg-white border border-stone-200 rounded-2xl max-w-md w-full p-6 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
            <UtensilsCrossed className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-stone-900">Carte indisponible</h1>
          <p className="text-sm text-stone-600">{loadError || 'Aucun menu disponible.'}</p>
          <button
            onClick={() => window.location.reload()}
            className="min-h-[44px] px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm rounded-xl transition-colors"
          >
            Actualiser la page
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 pb-28 sm:pb-24 font-sans selection:bg-amber-200 selection:text-stone-950">
      {/* Compact Sticky Public Restaurant Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-stone-200">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-stone-900 text-amber-400 font-black text-sm flex items-center justify-center shrink-0 tracking-tight">
              {restaurant.initials || restaurant.restaurantName.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold text-stone-900 tracking-tight truncate">
                {restaurant.restaurantName}
              </h1>
              <p className="text-xs text-stone-500 truncate">
                {restaurant.tagline || 'Carte & Commande à table'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {recentOrders.length > 0 && !confirmedOrder && (
              <button
                type="button"
                onClick={() => setConfirmedOrder(recentOrders[0])}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-100 transition-colors"
                title="Voir ma dernière commande"
              >
                <ReceiptText className="w-3.5 h-3.5" />
                <span>#{recentOrders[0].orderNumber}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsTablePickerOpen(true)}
              className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                selectedTableNumber
                  ? 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                  : 'bg-stone-900 border-stone-900 text-white hover:bg-stone-800'
              }`}
            >
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>{selectedTableNumber ? `Table ${selectedTableNumber}` : 'Choisir table'}</span>
            </button>
          </div>
        </div>

        {/* Optional establishment selector only if opened directly on /menu without ?r= */}
        {!urlInfo.hasExplicitRestaurant && availableRestaurants.length > 1 && (
          <div className="max-w-3xl mx-auto px-4 pb-2.5 flex items-center gap-2 text-xs">
            <span className="text-stone-500 font-medium shrink-0">Établissement :</span>
            <select
              value={restaurant.username}
              onChange={e => {
                setCart([]);
                setConfirmedOrder(null);
                setSelectedSlug(e.target.value);
              }}
              className="flex-1 bg-stone-100 border border-stone-200 rounded-lg px-2.5 py-1.5 font-semibold text-stone-800 focus:outline-none focus:border-amber-500"
            >
              {availableRestaurants.map(r => (
                <option key={r.id} value={r.username}>
                  {r.restaurantName}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Search & Scrollable Category Filter Tabs */}
        <div className="max-w-3xl mx-auto px-4 pb-3 space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Rechercher un plat, boisson, ingrédient…"
              className="w-full h-11 bg-stone-100 border border-stone-200 rounded-xl pl-10 pr-9 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:bg-white focus:border-amber-500 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Effacer la recherche"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-stone-400 hover:text-stone-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {categories.map(cat => {
              const isSelected = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors shrink-0 ${
                    isSelected
                      ? 'bg-stone-900 text-white'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200 border border-stone-200/70'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content: Either Order Confirmation Receipt or Public Menu Catalog */}
      <main className="max-w-3xl mx-auto px-4 pt-5">
        {confirmedOrder ? (
          <section className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-7 shadow-sm space-y-5">
            <div className="flex flex-col items-center text-center space-y-2 pt-2">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-extrabold text-stone-900">Commande envoyée en cuisine</h2>
              <p className="text-sm text-stone-600 max-w-sm">
                Votre commande a bien été enregistrée pour la{' '}
                <strong className="text-stone-900">Table {confirmedOrder.tableNumber}</strong>.
              </p>
            </div>

            <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 grid grid-cols-3 gap-3 text-center">
              <div>
                <span className="text-[11px] font-semibold text-stone-500 block">Commande</span>
                <span className="text-base font-extrabold text-stone-900 tabular-nums">
                  #{confirmedOrder.orderNumber}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-semibold text-stone-500 block">Table</span>
                <span className="text-base font-extrabold text-stone-900 tabular-nums">
                  Table {confirmedOrder.tableNumber}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-semibold text-stone-500 block">Statut</span>
                <span className="text-sm font-extrabold text-sky-700 inline-block mt-0.5">
                  Nouvelle
                </span>
              </div>
            </div>

            <div className="border-t border-b border-stone-200 py-4 space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Détail vérifié ({confirmedOrder.items.length} ligne{confirmedOrder.items.length > 1 ? 's' : ''})
              </h3>
              {confirmedOrder.items.map(item => (
                <div key={item.id} className="flex items-start justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold text-stone-900">
                      <span className="text-amber-700 font-bold mr-1.5">{item.quantity}×</span>
                      {item.name}
                    </p>
                    {item.selectedOption && (
                      <p className="text-xs text-stone-500 ml-5">Choix : {item.selectedOption}</p>
                    )}
                    {item.customNotes && (
                      <p className="text-xs text-amber-800 ml-5">Note : {item.customNotes}</p>
                    )}
                  </div>
                  <span className="font-bold text-stone-900 tabular-nums shrink-0">
                    {item.price * item.quantity} {confirmedOrder.currency || currency}
                  </span>
                </div>
              ))}
              {confirmedOrder.notes && (
                <p className="text-xs text-stone-600 bg-stone-50 border border-stone-200 rounded-lg p-2.5 mt-2">
                  Remarque : {confirmedOrder.notes}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between text-base font-extrabold text-stone-900">
              <span>Total à régler sur place</span>
              <span className="text-xl tabular-nums text-amber-700">
                {confirmedOrder.total} {confirmedOrder.currency || currency}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setConfirmedOrder(null)}
              className="w-full min-h-[48px] bg-stone-900 hover:bg-stone-800 text-white font-bold text-sm rounded-xl transition-colors"
            >
              Retourner au menu
            </button>
          </section>
        ) : (
          <div className="space-y-7">
            {/* Table banner prompt when no table selected yet */}
            {!selectedTableNumber && (
              <button
                type="button"
                onClick={() => setIsTablePickerOpen(true)}
                className="w-full bg-amber-50 hover:bg-amber-100/80 border border-amber-200 rounded-2xl p-4 flex items-center justify-between gap-3 text-left transition-colors"
              >
                <div>
                  <p className="text-sm font-bold text-amber-950">
                    Indiquez votre numéro de table
                  </p>
                  <p className="text-xs text-amber-800 mt-0.5">
                    Nécessaire pour envoyer votre commande en cuisine.
                  </p>
                </div>
                <span className="px-3 py-2 bg-amber-500 text-stone-950 font-bold text-xs rounded-xl shrink-0">
                  Choisir
                </span>
              </button>
            )}

            {groupedSections.length === 0 ? (
              <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center space-y-2">
                <p className="text-base font-bold text-stone-800">Aucun plat trouvé</p>
                <p className="text-sm text-stone-500">
                  Essayez une autre recherche ou affichez toutes les catégories.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory('Tous');
                  }}
                  className="mt-2 min-h-[44px] px-4 py-2 bg-stone-900 text-white text-xs font-bold rounded-xl"
                >
                  Afficher toute la carte
                </button>
              </div>
            ) : (
              groupedSections.map(section => (
                <section key={section.category} className="space-y-3">
                  <div className="flex items-baseline justify-between border-b border-stone-200 pb-2">
                    <h2 className="text-base sm:text-lg font-extrabold text-stone-900 tracking-tight">
                      {section.category}
                    </h2>
                    <span className="text-xs font-semibold text-stone-500 tabular-nums">
                      {section.items.length} choix
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {section.items.map(item => {
                      const qtyInCart = getItemQuantityInCart(item.id);
                      const hasOptions = Boolean(item.options && item.options.length > 0);

                      return (
                        <article
                          key={item.id}
                          className="bg-white border border-stone-200 rounded-2xl p-4 flex flex-col justify-between gap-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="text-[15px] font-bold text-stone-900 leading-snug">
                                {item.name}
                              </h3>
                            </div>

                            {item.isChefSpecial && (
                              <p className="text-[11px] font-bold text-amber-700">
                                ★ Sélection du Chef
                              </p>
                            )}

                            {item.description && (
                              <p className="text-xs text-stone-600 leading-relaxed line-clamp-2">
                                {item.description}
                              </p>
                            )}

                            {hasOptions && (
                              <p className="text-[11px] text-stone-500 pt-0.5">
                                Options : {item.options!.join(' · ')}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-3 pt-1">
                            <span className="text-base font-extrabold text-stone-900 tabular-nums">
                              {item.price} <span className="text-xs font-bold text-stone-500">{currency}</span>
                            </span>

                            {qtyInCart === 0 ? (
                              <button
                                type="button"
                                onClick={() => handleTapAddItem(item)}
                                className="min-h-[44px] px-4 py-2 bg-amber-500 hover:bg-amber-400 active:scale-[0.98] text-stone-950 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 shrink-0"
                              >
                                <Plus className="w-4 h-4" />
                                <span>{hasOptions ? 'Choisir' : 'Ajouter'}</span>
                              </button>
                            ) : (
                              <div className="flex items-center gap-1 bg-stone-100 border border-stone-200 rounded-xl p-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleSimpleDecrement(item.id)}
                                  aria-label={`Retirer ${item.name}`}
                                  className="w-9 h-9 rounded-lg bg-white border border-stone-200 text-stone-800 flex items-center justify-center hover:bg-stone-50 active:scale-95"
                                >
                                  <Minus className="w-4 h-4" />
                                </button>
                                <span className="min-w-[28px] text-center text-sm font-extrabold text-stone-900 tabular-nums">
                                  {qtyInCart}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleSimpleIncrement(item.id)}
                                  aria-label={`Ajouter ${item.name}`}
                                  className="w-9 h-9 rounded-lg bg-amber-500 text-stone-950 flex items-center justify-center hover:bg-amber-400 active:scale-95"
                                >
                                  <Plus className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              ))
            )}
          </div>
        )}
      </main>

      {/* Sticky Bottom Cart Bar (Compact Thumb-Zone CTA) */}
      {totalItemsCount > 0 && !isCartOpen && !confirmedOrder && (
        <div
          className={`${
            embeddedPreview ? 'sticky' : 'fixed'
          } bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]`}
        >
          <div className="max-w-3xl mx-auto">
            <button
              type="button"
              onClick={() => {
                setSubmitError(null);
                setIsCartOpen(true);
              }}
              className="w-full min-h-[50px] bg-stone-900 hover:bg-stone-800 active:scale-[0.99] text-white rounded-2xl px-4 py-3 flex items-center justify-between gap-3 shadow-lg transition-all"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500 text-stone-950 font-extrabold text-xs flex items-center justify-center tabular-nums">
                  {totalItemsCount}
                </div>
                <div className="text-left">
                  <span className="text-sm font-bold block leading-tight">Voir le panier</span>
                  <span className="text-[11px] text-stone-300 block">
                    {selectedTableNumber ? `Table ${selectedTableNumber}` : 'Table à préciser'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-base font-extrabold text-amber-400 tabular-nums">
                  {estimatedTotal} {currency}
                </span>
                <ChevronRight className="w-4 h-4 text-stone-300" />
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Option & Custom Note Picker Bottom Sheet / Modal */}
      {optionPickerItem && (
        <div className="fixed inset-0 z-[60] bg-stone-950/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl p-5 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 border-b border-stone-200 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-stone-900">{optionPickerItem.name}</h3>
                <p className="text-sm font-bold text-amber-700 tabular-nums mt-0.5">
                  {optionPickerItem.price} {currency}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOptionPickerItem(null)}
                className="p-2 text-stone-400 hover:text-stone-700 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {optionPickerItem.description && (
              <p className="text-xs text-stone-600">{optionPickerItem.description}</p>
            )}

            <form onSubmit={handleConfirmOptionItem} className="space-y-4">
              {optionPickerItem.options && optionPickerItem.options.length > 0 && (
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-stone-500 block">
                    Choisissez votre accompagnement / sauce
                  </label>
                  <div className="grid grid-cols-1 gap-2">
                    {optionPickerItem.options.map(opt => {
                      const active = pickedOption === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setPickedOption(opt)}
                          className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-sm font-semibold text-left flex items-center justify-between transition-colors ${
                            active
                              ? 'bg-amber-50 border-amber-500 text-amber-950'
                              : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                          }`}
                        >
                          <span>{opt}</span>
                          {active && <CheckCircle2 className="w-4 h-4 text-amber-600" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-stone-500 block mb-1.5">
                  Précision pour la cuisine (optionnel)
                </label>
                <input
                  type="text"
                  maxLength={140}
                  value={pickedCustomNote}
                  onChange={e => setPickedCustomNote(e.target.value)}
                  placeholder="ex: Bien cuit, sauce à part, sans oignon…"
                  className="w-full h-11 bg-stone-50 border border-stone-200 rounded-xl px-3.5 text-sm text-stone-900 focus:outline-none focus:border-amber-500"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm rounded-xl transition-colors"
              >
                Ajouter au panier · {optionPickerItem.price} {currency}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Table Picker Modal / Bottom Sheet */}
      {isTablePickerOpen && (
        <div className="fixed inset-0 z-[60] bg-stone-950/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl p-5 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-stone-900">Votre numéro de table</h3>
                <p className="text-xs text-stone-500">
                  Sélectionnez la table où vous êtes installé
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsTablePickerOpen(false)}
                className="p-2 text-stone-400 hover:text-stone-700 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
              {tables.map(table => {
                const isSelected = selectedTableNumber === table.number;
                return (
                  <button
                    key={table.id}
                    type="button"
                    onClick={() => {
                      setSelectedTableNumber(table.number);
                      setSubmitError(null);
                      setIsTablePickerOpen(false);
                    }}
                    className={`min-h-[60px] p-2.5 rounded-xl border text-left transition-all ${
                      isSelected
                        ? 'bg-amber-500 border-amber-600 text-stone-950 shadow-sm'
                        : 'bg-stone-50 border-stone-200 text-stone-800 hover:border-amber-400'
                    }`}
                  >
                    <span className="text-sm font-extrabold block">Table {table.number}</span>
                    <span className={`text-[11px] block truncate ${isSelected ? 'text-stone-900' : 'text-stone-500'}`}>
                      {table.section}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Shopping Cart Drawer / Bottom Sheet */}
      {isCartOpen && (
        <div className="fixed inset-0 z-[60] bg-stone-950/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[92vh] flex flex-col overflow-hidden">
            {/* Cart Header */}
            <div className="p-4 sm:p-5 border-b border-stone-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-stone-900">Votre Panier</h2>
                  <p className="text-xs text-stone-500">
                    {totalItemsCount} article{totalItemsCount > 1 ? 's' : ''} · {restaurant.restaurantName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="p-2 text-stone-400 hover:text-stone-700 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Cart Body */}
            <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
              {/* Linked Table Row */}
              <div className="bg-stone-50 border border-stone-200 rounded-xl p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-stone-900">
                      {selectedTableNumber ? `Table ${selectedTableNumber}` : 'Aucune table sélectionnée'}
                    </p>
                    {currentTableInfo && (
                      <p className="text-[11px] text-stone-500">
                        {currentTableInfo.section} · {currentTableInfo.seats} places
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsTablePickerOpen(true)}
                  className="min-h-[36px] px-3 py-1 bg-white border border-stone-300 rounded-lg text-xs font-bold text-stone-700 hover:bg-stone-100"
                >
                  {selectedTableNumber ? 'Changer' : 'Choisir'}
                </button>
              </div>

              {/* Cart Items */}
              {cart.length === 0 ? (
                <div className="py-10 text-center text-stone-500 text-sm">
                  Votre panier est vide.
                </div>
              ) : (
                <div className="divide-y divide-stone-100 border border-stone-200 rounded-xl bg-white">
                  {cart.map(entry => (
                    <div key={entry.key} className="p-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-stone-900">{entry.name}</p>
                        {entry.selectedOption && (
                          <p className="text-xs text-stone-500">Option : {entry.selectedOption}</p>
                        )}
                        {entry.customNotes && (
                          <p className="text-xs text-amber-800 mt-0.5">Note : {entry.customNotes}</p>
                        )}
                        <p className="text-xs font-bold text-amber-700 tabular-nums mt-1">
                          {entry.price * entry.quantity} {currency}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateCartEntryQuantity(entry.key, -1)}
                          aria-label="Diminuer la quantité"
                          className="w-9 h-9 rounded-lg border border-stone-200 bg-stone-50 text-stone-700 flex items-center justify-center hover:bg-stone-100"
                        >
                          {entry.quantity === 1 ? <Trash2 className="w-3.5 h-3.5 text-rose-600" /> : <Minus className="w-3.5 h-3.5" />}
                        </button>
                        <span className="min-w-[24px] text-center text-sm font-extrabold tabular-nums">
                          {entry.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartEntryQuantity(entry.key, 1)}
                          aria-label="Augmenter la quantité"
                          className="w-9 h-9 rounded-lg bg-amber-500 text-stone-950 flex items-center justify-center hover:bg-amber-400"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Customer Name & Kitchen Note */}
              {cart.length > 0 && (
                <div className="space-y-3 pt-1">
                  <div>
                    <label className="text-xs font-bold text-stone-600 block mb-1">
                      Votre prénom (facultatif)
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      value={customerName}
                      onChange={e => setCustomerName(e.target.value)}
                      placeholder="ex: Salma"
                      className="w-full h-11 bg-stone-50 border border-stone-200 rounded-xl px-3.5 text-sm text-stone-900 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-stone-600 flex items-center gap-1.5 mb-1">
                      <MessageSquare className="w-3.5 h-3.5 text-stone-400" />
                      <span>Note pour la cuisine (facultatif)</span>
                    </label>
                    <input
                      type="text"
                      maxLength={240}
                      value={orderNotes}
                      onChange={e => setOrderNotes(e.target.value)}
                      placeholder="Allergies, ordre de service, précisions…"
                      className="w-full h-11 bg-stone-50 border border-stone-200 rounded-xl px-3.5 text-sm text-stone-900 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
              )}

              {submitError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{submitError}</span>
                </div>
              )}
            </div>

            {/* Cart Footer CTA */}
            {cart.length > 0 && (
              <div className="p-4 sm:p-5 border-t border-stone-200 bg-stone-50 space-y-3 shrink-0 pb-[max(1rem,env(safe-area-inset-bottom))]">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-stone-600">Total de la commande</span>
                  <span className="text-xl font-extrabold text-stone-900 tabular-nums">
                    {estimatedTotal} {currency}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleSubmitOrder}
                  className="w-full min-h-[50px] bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-stone-950 font-extrabold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Envoi en cours…</span>
                    </>
                  ) : (
                    <span>Envoyer la commande</span>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
