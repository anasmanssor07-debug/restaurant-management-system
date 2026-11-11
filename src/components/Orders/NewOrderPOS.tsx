import React, { useState, useEffect } from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
import { MENU_CATEGORIES } from '../../data/menuData';
import { MenuItem, OrderItem } from '../../types';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Send,
  PlusCircle,
  MessageSquare,
  Sparkles,
  ShoppingBag,
  Grid,
  Percent,
  Check,
  ChevronRight,
  Receipt,
  RotateCcw,
  Bookmark,
  Utensils
} from 'lucide-react';

export const NewOrderPOS: React.FC = () => {
  const {
    currentRestaurant,
    menuItems,
    addCustomMenuItem,
    createNewOrder,
    tables,
    selectedTableForPos,
    setSelectedTableForPos,
    setActiveTab,
    draftOrder,
    setDraftOrder,
    clearDraftOrder,
    setIsMenuManagementOpen
  } = useRestaurant();

  const currencySymbol = currentRestaurant.currency || 'DH';

  // POS State initialized from saved persistent Draft Order
  const [customerName, setCustomerName] = useState(draftOrder?.customerName || '');
  const [tableNumber, setTableNumber] = useState<number>(
    selectedTableForPos || draftOrder?.tableNumber || 1
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('Tous');
  const [searchQuery, setSearchQuery] = useState('');
  const [cartItems, setCartItems] = useState<OrderItem[]>(draftOrder?.items || []);
  const [discountPercent, setDiscountPercent] = useState<number>(draftOrder?.discountPercent || 0);
  const [orderNotes, setOrderNotes] = useState(draftOrder?.orderNotes || '');

  // Item customization modal
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [itemCustomNotes, setItemCustomNotes] = useState<string>('');

  // Add custom off-menu item modal
  const [isAddCustomModalOpen, setIsAddCustomModalOpen] = useState(false);
  const [customItemName, setCustomItemName] = useState('');
  const [customItemPrice, setCustomItemPrice] = useState<number>(30);
  const [customItemCategory, setCustomItemCategory] = useState('Plats');

  // Confirmation modal to clear cart / reset draft
  const [showResetConfirmModal, setShowResetConfirmModal] = useState(false);

  // Mobile POS view tab state
  const [mobileTab, setMobileTab] = useState<'catalog' | 'cart'>('catalog');

  // If a table was explicitly selected from Table Map, prioritize it
  useEffect(() => {
    if (selectedTableForPos) {
      setTableNumber(selectedTableForPos);
    }
  }, [selectedTableForPos]);

  // Persist draft order whenever fields change so user can leave and return seamlessly
  useEffect(() => {
    setDraftOrder({
      customerName,
      tableNumber,
      items: cartItems,
      discountPercent,
      orderNotes
    });
  }, [customerName, tableNumber, cartItems, discountPercent, orderNotes, setDraftOrder]);

  // Filter menu items
  const filteredMenuItems = menuItems.filter(item => {
    const matchesCategory = selectedCategory === 'Tous' || item.category === selectedCategory;
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const handleSelectItem = (item: MenuItem) => {
    if (item.options && item.options.length > 0) {
      setCustomizingItem(item);
      setSelectedOption(item.options[0]);
      setItemCustomNotes('');
    } else {
      addToCart(item, undefined, '');
    }
  };

  const addToCart = (item: MenuItem, option?: string, customNote?: string) => {
    const existingIndex = cartItems.findIndex(
      i => i.menuItemId === item.id && i.selectedOption === option && i.customNotes === customNote
    );

    if (existingIndex > -1) {
      const updated = [...cartItems];
      updated[existingIndex].quantity += 1;
      setCartItems(updated);
    } else {
      const newCartItem: OrderItem = {
        id: `cart-${Date.now()}-${Math.random()}`,
        menuItemId: item.id,
        name: item.name,
        price: item.price,
        quantity: 1,
        selectedOption: option,
        customNotes: customNote
      };
      setCartItems(prev => [...prev, newCartItem]);
    }

    setCustomizingItem(null);
  };

  const updateQuantity = (cartItemId: string, delta: number) => {
    setCartItems(prev =>
      prev
        .map(item => {
          if (item.id === cartItemId) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as OrderItem[]
    );
  };

  const updateCartItemNotes = (cartItemId: string, notes: string) => {
    setCartItems(prev =>
      prev.map(item => (item.id === cartItemId ? { ...item, customNotes: notes } : item))
    );
  };

  const removeFromCart = (cartItemId: string) => {
    setCartItems(prev => prev.filter(item => item.id !== cartItemId));
  };

  const handleResetDraft = () => {
    if (cartItems.length === 0) return;
    setShowResetConfirmModal(true);
  };

  const confirmResetDraft = () => {
    setCartItems([]);
    setCustomerName('');
    setOrderNotes('');
    setDiscountPercent(0);
    clearDraftOrder();
    setShowResetConfirmModal(false);
  };

  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discountAmount = (subtotal * discountPercent) / 100;
  const total = Math.max(0, subtotal - discountAmount);

  const handleAddCustomOffMenuItem = () => {
    if (!customItemName || customItemPrice <= 0) return;

    addCustomMenuItem({
      name: customItemName,
      price: customItemPrice,
      category: customItemCategory,
      isAvailable: true,
      description: 'Article personnalisé hors-carte'
    });

    const newCartItem: OrderItem = {
      id: `cart-custom-${Date.now()}`,
      menuItemId: `custom-${Date.now()}`,
      name: customItemName,
      price: customItemPrice,
      quantity: 1,
      customNotes: 'Hors-carte'
    };

    setCartItems(prev => [...prev, newCartItem]);
    setIsAddCustomModalOpen(false);
    setCustomItemName('');
    setCustomItemPrice(30);
  };

  const handleValidateOrder = () => {
    if (cartItems.length === 0) return;

    createNewOrder({
      customerName: customerName.trim() || `Client Table ${tableNumber}`,
      tableNumber: Number(tableNumber),
      items: cartItems,
      discount: discountPercent,
      notes: orderNotes.trim() || undefined
    });

    // Reset and clear persistent draft
    setCartItems([]);
    setCustomerName('');
    setOrderNotes('');
    setDiscountPercent(0);
    setSelectedTableForPos(null);
    clearDraftOrder();

    // Redirect to Orders list
    setActiveTab('orders');
  };

  const totalCartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <div className="w-full max-w-full min-w-0 space-y-3 lg:space-y-0 lg:grid lg:grid-cols-12 lg:gap-5 min-h-[600px] lg:h-[calc(100vh-110px)] relative pb-16 lg:pb-0 overflow-x-hidden">
      {/* Mobile Switcher Bar */}
      <div className="flex lg:hidden bg-white dark:bg-zinc-900 p-1.5 rounded-2xl border border-slate-200 dark:border-zinc-800 space-x-1 shrink-0 shadow-sm">
        <button
          onClick={() => setMobileTab('catalog')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
            mobileTab === 'catalog'
              ? 'bg-amber-500 text-slate-950 dark:bg-yellow-400 dark:text-zinc-950 shadow-md'
              : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Grid className="w-4 h-4" />
          <span>Menu des Plats</span>
        </button>
        <button
          onClick={() => setMobileTab('cart')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 relative ${
            mobileTab === 'cart'
              ? 'bg-amber-500 text-slate-950 dark:bg-yellow-400 dark:text-zinc-950 shadow-md'
              : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Ticket Panier ({totalCartCount})</span>
          {totalCartCount > 0 && (
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 dark:bg-yellow-400 absolute top-2 right-3 animate-ping" />
          )}
        </button>
      </div>

      {/* Left Column: Menu Browser (Scrolls independently without scrolling the entire page) */}
      <div
        className={`lg:col-span-7 xl:col-span-8 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-sm dark:shadow-xl flex flex-col h-full overflow-hidden ${
          mobileTab === 'catalog' ? 'block' : 'hidden lg:flex'
        }`}
      >
        {/* Search & Header */}
        <div className="space-y-3 pb-3 border-b border-slate-200 dark:border-zinc-800 shrink-0">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 dark:text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Rechercher un plat, café, boisson, dessert..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-800 focus:border-amber-500 dark:focus:border-yellow-400 text-slate-900 dark:text-white rounded-xl pl-10 pr-3 py-2 text-xs font-medium focus:outline-none transition-colors"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              {cartItems.length > 0 && (
                <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 bg-amber-50 dark:bg-yellow-400/10 border border-amber-300 dark:border-yellow-400/30 rounded-xl text-[11px] font-bold text-amber-800 dark:text-yellow-400">
                  <Bookmark className="w-3.5 h-3.5 text-amber-600 dark:text-yellow-400" />
                  <span>Brouillon sauvegardé automatiquement</span>
                </div>
              )}

              <button
                onClick={() => setIsMenuManagementOpen(true)}
                className="w-full sm:w-auto px-3 py-2 bg-amber-500 hover:bg-amber-400 dark:bg-yellow-400 dark:hover:bg-yellow-300 text-slate-950 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shrink-0 shadow-xs"
                title="Gérer ou Importer les Articles du Menu"
              >
                <Utensils className="w-4 h-4" />
                <span>Gérer la Carte</span>
              </button>

              <button
                onClick={() => setIsAddCustomModalOpen(true)}
                className="w-full sm:w-auto px-3 py-2 bg-slate-100 hover:bg-amber-100 dark:bg-zinc-800 dark:hover:bg-yellow-400/20 text-amber-800 dark:text-yellow-400 border border-slate-300 dark:border-zinc-700 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shrink-0"
              >
                <PlusCircle className="w-4 h-4" />
                <span>+ Hors-Carte</span>
              </button>
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 no-scrollbar">
            {MENU_CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  selectedCategory === cat
                    ? 'bg-amber-500 text-slate-950 dark:bg-yellow-400 dark:text-zinc-950 shadow-md shadow-amber-500/10'
                    : 'bg-slate-100 dark:bg-zinc-800/80 text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-800 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-zinc-700/60'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Menu Items Cards Grid (Scrolls independently within its container) */}
        <div className="flex-1 overflow-y-auto pt-4 pr-1 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {filteredMenuItems.map(item => (
            <div
              key={item.id}
              onClick={() => handleSelectItem(item)}
              className="bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 hover:border-amber-400 dark:hover:border-yellow-400/50 p-3.5 rounded-2xl flex flex-col justify-between cursor-pointer transition-all hover:bg-white dark:hover:bg-zinc-900 group shadow-sm hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-1">
                  <h4 className="font-bold text-xs text-slate-900 dark:text-white group-hover:text-amber-700 dark:group-hover:text-yellow-400 transition-colors leading-tight">
                    {item.name}
                  </h4>
                  {item.isChefSpecial && (
                    <span className="shrink-0 text-[9px] bg-amber-100 text-amber-800 dark:bg-yellow-400/20 dark:text-yellow-400 font-bold px-1.5 py-0.2 rounded border border-amber-300 dark:border-yellow-400/30">
                      Spécial 6ème
                    </span>
                  )}
                </div>
                {item.description && (
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1 line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-zinc-800 mt-3">
                <span className="text-sm font-black text-amber-700 dark:text-yellow-400">
                  {item.price} {currencySymbol}
                </span>
                <span className="p-1.5 bg-amber-100 group-hover:bg-amber-500 text-amber-800 group-hover:text-slate-950 dark:bg-yellow-400/10 dark:group-hover:bg-yellow-400 dark:text-yellow-400 dark:group-hover:text-zinc-950 rounded-xl transition-colors text-xs font-bold flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Ajouter</span>
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Mobile Quick Cart Notification Bar */}
        {cartItems.length > 0 && mobileTab === 'catalog' && (
          <div className="lg:hidden pt-3 border-t border-slate-200 dark:border-zinc-800 mt-2 shrink-0">
            <button
              onClick={() => setMobileTab('cart')}
              className="w-full py-3 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl flex items-center justify-between text-xs shadow-lg transition-all active:scale-[0.98]"
            >
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4" />
                <span>{totalCartCount} article(s) dans le ticket</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span>
                  {total.toFixed(0)} {currencySymbol}
                </span>
                <span className="text-[10px] bg-slate-950 text-amber-400 px-2 py-0.5 rounded-lg">
                  Voir Ticket →
                </span>
              </div>
            </button>
          </div>
        )}
      </div>

      {/* Right Column: Live Order Ticket Cart (Adaptive to screen and scrolls items when >= 4) */}
      <div
        className={`lg:col-span-5 xl:col-span-4 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-sm dark:shadow-2xl flex flex-col h-full overflow-hidden ${
          mobileTab === 'cart' ? 'block' : 'hidden lg:flex'
        }`}
      >
        <div className="border-b border-slate-200 dark:border-zinc-800 pb-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-amber-600 dark:text-yellow-400" />
            <h2 className="text-xs uppercase font-bold tracking-wider text-slate-500 dark:text-zinc-400">
              Ticket de Commande
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {cartItems.length > 0 && (
              <button
                type="button"
                onClick={handleResetDraft}
                title="Vider et réinitialiser le panier"
                className="px-2 py-1 text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 hover:bg-rose-100 dark:hover:bg-rose-500/20 rounded-lg transition-colors text-xs font-bold flex items-center gap-1.5 shadow-xs"
              >
                <Trash2 className="w-3 h-3" />
                <span className="text-[10px]">Vider</span>
              </button>
            )}
            <span className="text-xs bg-amber-100 text-amber-800 dark:bg-yellow-400/20 dark:text-yellow-400 font-bold px-2 py-0.5 rounded-full border border-amber-200 dark:border-yellow-400/30">
              {cartItems.reduce((acc, item) => acc + item.quantity, 0)} articles
            </span>
          </div>
        </div>

        {/* Customer & Table Selector Inputs */}
        <div className="grid grid-cols-2 gap-2 my-3 shrink-0">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 dark:text-zinc-400 uppercase mb-1">
              Nom Client
            </label>
            <input
              type="text"
              placeholder="ex: M. Karim"
              value={customerName}
              onChange={e => setCustomerName(e.target.value)}
              className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-800 text-slate-900 dark:text-white rounded-xl p-2.5 text-xs focus:outline-none focus:border-amber-500 dark:focus:border-yellow-400 font-medium"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 dark:text-zinc-400 uppercase mb-1">
              N° de Table
            </label>
            <select
              value={tableNumber}
              onChange={e => setTableNumber(Number(e.target.value))}
              className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-800 text-amber-700 dark:text-yellow-400 font-bold rounded-xl p-2.5 text-xs focus:outline-none focus:border-amber-500 dark:focus:border-yellow-400"
            >
              <option value={0}>A Emporter / Drive</option>
              {tables.map(t => (
                <option key={t.id} value={t.number}>
                  Table {t.number} ({t.section} - {t.seats} pl)
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Cart Itemized List (Scrolls independently when items >= 4) */}
        <div
          className={`flex-1 overflow-y-auto space-y-2.5 pr-1 my-2 transition-all ${
            cartItems.length >= 4 ? 'max-h-[300px] lg:max-h-full' : ''
          }`}
        >
          {cartItems.length === 0 ? (
            <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center p-6 text-slate-400 dark:text-zinc-500">
              <ShoppingBag className="w-10 h-10 text-slate-300 dark:text-zinc-700 mb-2" />
              <p className="text-xs font-bold text-slate-600 dark:text-zinc-400">Votre panier est vide</p>
              <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1">
                Sélectionnez des plats dans le menu à gauche pour composer votre commande.
              </p>
            </div>
          ) : (
            cartItems.map(item => (
              <div
                key={item.id}
                className="bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 p-3 rounded-2xl space-y-2 transition-all hover:border-slate-300 dark:hover:border-zinc-700 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <h5 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {item.name}
                    </h5>
                    {item.selectedOption && (
                      <span className="text-[10px] text-amber-700 dark:text-yellow-400 block font-semibold">
                        Garniture: {item.selectedOption}
                      </span>
                    )}
                    <span className="text-xs font-bold text-slate-700 dark:text-zinc-300">
                      {item.price * item.quantity} {currencySymbol}
                    </span>
                  </div>

                  <div className="flex items-center space-x-1 shrink-0">
                    <button
                      onClick={() => updateQuantity(item.id, -1)}
                      className="p-1.5 bg-slate-200 dark:bg-zinc-800 hover:bg-slate-300 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-200 rounded-lg border border-slate-300 dark:border-zinc-700"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-bold text-amber-700 dark:text-yellow-400 w-6 text-center">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.id, 1)}
                      className="p-1.5 bg-slate-200 dark:bg-zinc-800 hover:bg-slate-300 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-200 rounded-lg border border-slate-300 dark:border-zinc-700"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="p-1.5 bg-rose-100 dark:bg-red-500/10 hover:bg-rose-200 dark:hover:bg-red-500/20 text-rose-700 dark:text-red-400 rounded-lg ml-1"
                      title="Supprimer l'article"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Per-Item Comment Input */}
                <div className="flex items-center gap-1.5 bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-800 rounded-xl px-2.5 py-1.5 focus-within:border-amber-500 dark:focus-within:border-yellow-400 focus-within:ring-1 focus-within:ring-amber-500/20 dark:focus-within:ring-yellow-400/20">
                  <MessageSquare className="w-3.5 h-3.5 text-amber-600 dark:text-yellow-400 shrink-0" />
                  <input
                    type="text"
                    placeholder="Note article (ex: sans sel, bien cuit, chaud...)"
                    value={item.customNotes || ''}
                    onChange={e => updateCartItemNotes(item.id, e.target.value)}
                    className="w-full text-[11px] bg-transparent text-slate-800 dark:text-zinc-200 placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-none font-medium"
                  />
                </div>
              </div>
            ))
          )}
        </div>

        {/* Discount & Pricing Controls */}
        <div className="pt-3 border-t border-slate-200 dark:border-zinc-800 space-y-2.5 shrink-0">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-500 dark:text-zinc-400">Remise Commerciale:</span>
            <div className="flex space-x-1">
              {[0, 5, 10, 15, 20].map(pct => (
                <button
                  key={pct}
                  onClick={() => setDiscountPercent(pct)}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                    discountPercent === pct
                      ? 'bg-amber-500 text-slate-950 dark:bg-yellow-400 dark:text-zinc-950 font-black'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>

          {/* Pricing Totals */}
          <div className="bg-slate-50 dark:bg-zinc-950 p-3.5 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-1">
            <div className="flex justify-between text-xs text-slate-500 dark:text-zinc-400">
              <span>Sous-total:</span>
              <span className="font-bold text-slate-800 dark:text-zinc-200">
                {subtotal} {currencySymbol}
              </span>
            </div>
            {discountPercent > 0 && (
              <div className="flex justify-between text-xs text-emerald-700 dark:text-emerald-400">
                <span>Remise ({discountPercent}%):</span>
                <span className="font-bold">
                  -{discountAmount.toFixed(1)} {currencySymbol}
                </span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold text-slate-900 dark:text-white pt-1 border-t border-slate-200 dark:border-zinc-800">
              <span>TOTAL COMMANDE:</span>
              <span className="text-amber-700 dark:text-yellow-400 text-lg font-black">
                {total.toFixed(0)} {currencySymbol}
              </span>
            </div>
          </div>

          <button
            disabled={cartItems.length === 0}
            onClick={handleValidateOrder}
            className={`w-full py-3.5 rounded-xl font-bold text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-lg ${
              cartItems.length > 0
                ? 'bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-slate-950 dark:bg-yellow-400 dark:hover:bg-yellow-300 dark:text-zinc-950 cursor-pointer'
                : 'bg-slate-200 text-slate-400 dark:bg-zinc-800 dark:text-zinc-500 cursor-not-allowed border border-slate-300 dark:border-zinc-700'
            }`}
          >
            <Send className="w-4 h-4" />
            <span>Valider & Envoyer en Cuisine</span>
          </button>
        </div>
      </div>

      {/* Item Customization Modal */}
      {customizingItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 dark:bg-zinc-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Options pour {customizingItem.name}
            </h3>

            {customizingItem.options && customizingItem.options.length > 0 && (
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 mb-2">
                  Choix de la Garniture / Accompagnement:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {customizingItem.options.map(opt => (
                    <button
                      key={opt}
                      onClick={() => setSelectedOption(opt)}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition-all ${
                        selectedOption === opt
                          ? 'bg-amber-500 text-slate-950 border-amber-600 dark:bg-yellow-400 dark:text-zinc-950 dark:border-yellow-300'
                          : 'bg-slate-50 dark:bg-zinc-950 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:border-slate-400 dark:hover:border-zinc-700'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 mb-1">
                Remarque particulière:
              </label>
              <input
                type="text"
                placeholder="ex: Sans poivre, bien cuit..."
                value={itemCustomNotes}
                onChange={e => setItemCustomNotes(e.target.value)}
                className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-800 text-xs text-slate-900 dark:text-white rounded-xl p-2.5 focus:outline-none focus:border-amber-500 dark:focus:border-yellow-400"
              />
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                onClick={() => setCustomizingItem(null)}
                className="px-4 py-2 bg-slate-200 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-bold text-xs rounded-xl"
              >
                Annuler
              </button>
              <button
                onClick={() => addToCart(customizingItem, selectedOption, itemCustomNotes)}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 dark:bg-yellow-400 dark:hover:bg-yellow-300 text-slate-950 font-bold text-xs rounded-xl"
              >
                Ajouter au Ticket
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Off-Menu Item Modal */}
      {isAddCustomModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 dark:bg-zinc-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Ajouter un Article Hors-Carte
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 mb-1">
                Nom de l'article:
              </label>
              <input
                type="text"
                placeholder="ex: Supplément Avocat Spécial"
                value={customItemName}
                onChange={e => setCustomItemName(e.target.value)}
                className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-800 text-xs text-slate-900 dark:text-white rounded-xl p-2.5 focus:outline-none focus:border-amber-500 dark:focus:border-yellow-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 mb-1">
                Prix (DH):
              </label>
              <input
                type="number"
                value={customItemPrice}
                onChange={e => setCustomItemPrice(Number(e.target.value))}
                className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-800 text-xs text-amber-700 dark:text-yellow-400 font-bold rounded-xl p-2.5 focus:outline-none focus:border-amber-500 dark:focus:border-yellow-400"
              />
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                onClick={() => setIsAddCustomModalOpen(false)}
                className="px-4 py-2 bg-slate-200 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-bold text-xs rounded-xl"
              >
                Annuler
              </button>
              <button
                onClick={handleAddCustomOffMenuItem}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 dark:bg-yellow-400 dark:hover:bg-yellow-300 text-slate-950 font-bold text-xs rounded-xl"
              >
                Ajouter
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-App Confirmation Modal for Vider (Clear Cart) */}
      {showResetConfirmModal && (
        <div className="fixed inset-0 z-50 bg-zinc-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-sm w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 border border-rose-200 dark:border-rose-500/30">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Vider la commande en cours ?
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  {cartItems.reduce((acc, item) => acc + item.quantity, 0)} article(s) seront supprimés du ticket.
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-zinc-400 bg-slate-50 dark:bg-zinc-950/60 p-3 rounded-xl border border-slate-200 dark:border-zinc-800">
              Cette action va effacer tous les articles du ticket, le nom client et les notes de commande.
            </p>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowResetConfirmModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl text-xs font-bold transition-all"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={confirmResetDraft}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-rose-600/30 flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Oui, tout vider</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
