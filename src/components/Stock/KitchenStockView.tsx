import React, { useState } from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
import { InventoryItem, StockMovement } from '../../types';
import {
  PackageCheck,
  AlertTriangle,
  PlusCircle,
  ArrowDownRight,
  ArrowUpRight,
  Search,
  Filter,
  Layers,
  Calendar,
  DollarSign,
  TrendingUp,
  History,
  Edit2,
  Trash2,
  Plus,
  Check,
  X,
  PackagePlus,
  Sparkles
} from 'lucide-react';

export const KitchenStockView: React.FC = () => {
  const {
    inventory,
    stockMovements,
    addStockMovement,
    addInventoryItem,
    updateInventoryItem,
    deleteInventoryItem,
    lowStockItems,
    currentRestaurant
  } = useRestaurant();

  const currencySymbol = currentRestaurant.currency || 'DH';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // Restock / Movement Modal State
  const [selectedItemForMovement, setSelectedItemForMovement] = useState<InventoryItem | null>(null);
  const [movementType, setMovementType] = useState<'in' | 'out' | 'spoilage'>('in');
  const [movementQty, setMovementQty] = useState<number>(5);
  const [movementReason, setMovementReason] = useState('');

  // Add / Edit Inventory Item Modal State
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemCategory, setItemCategory] = useState('Produce');
  const [itemQuantity, setItemQuantity] = useState<number>(10);
  const [itemUnit, setItemUnit] = useState('kg');
  const [itemMinThreshold, setItemMinThreshold] = useState<number>(5);
  const [itemUnitCost, setItemUnitCost] = useState<number>(25);
  const [itemModalError, setItemModalError] = useState('');

  const categories = [
    'All',
    'Meat & Seafood',
    'Dairy & Cheese',
    'Produce',
    'Beverages & Coffee',
    'Dry Goods & Pastry'
  ];

  const categoryOptions = [
    'Meat & Seafood',
    'Dairy & Cheese',
    'Produce',
    'Beverages & Coffee',
    'Dry Goods & Pastry',
    'Épices & Condiments',
    'Autres'
  ];

  const unitOptions = ['kg', 'g', 'L', 'bouteilles', 'pièces', 'boîtes', 'paquets', 'portions'];

  const filteredInventory = inventory.filter(item => {
    const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
    const matchesQuery = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesQuery;
  });

  const totalInventoryValue = inventory.reduce(
    (sum, item) => sum + item.quantity * item.unitCost,
    0
  );

  const handleConfirmMovement = () => {
    if (selectedItemForMovement && movementQty > 0) {
      addStockMovement({
        itemId: selectedItemForMovement.id,
        itemName: selectedItemForMovement.name,
        type: movementType,
        quantity: movementQty,
        unit: selectedItemForMovement.unit,
        reason:
          movementReason ||
          (movementType === 'in' ? 'Réapprovisionnement fournisseur' : 'Utilisation cuisine'),
        totalValueDH: movementQty * selectedItemForMovement.unitCost
      });

      setSelectedItemForMovement(null);
      setMovementQty(5);
      setMovementReason('');
    }
  };

  const openAddItemModal = () => {
    setEditingItem(null);
    setItemName('');
    setItemCategory(selectedCategory !== 'All' ? selectedCategory : 'Produce');
    setItemQuantity(10);
    setItemUnit('kg');
    setItemMinThreshold(5);
    setItemUnitCost(20);
    setItemModalError('');
    setIsItemModalOpen(true);
  };

  const openEditItemModal = (item: InventoryItem) => {
    setEditingItem(item);
    setItemName(item.name);
    setItemCategory(item.category);
    setItemQuantity(item.quantity);
    setItemUnit(item.unit);
    setItemMinThreshold(item.minThreshold);
    setItemUnitCost(item.unitCost);
    setItemModalError('');
    setIsItemModalOpen(true);
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    setItemModalError('');

    if (!itemName.trim()) {
      setItemModalError("Le nom de l'article est requis.");
      return;
    }
    if (itemQuantity < 0) {
      setItemModalError('La quantité ne peut pas être négative.');
      return;
    }
    if (itemUnitCost < 0) {
      setItemModalError('Le coût unitaire ne peut pas être négatif.');
      return;
    }

    if (editingItem) {
      updateInventoryItem(editingItem.id, {
        name: itemName.trim(),
        category: itemCategory,
        quantity: itemQuantity,
        unit: itemUnit,
        minThreshold: itemMinThreshold,
        unitCost: itemUnitCost
      });
    } else {
      addInventoryItem({
        name: itemName.trim(),
        category: itemCategory,
        quantity: itemQuantity,
        unit: itemUnit,
        minThreshold: itemMinThreshold,
        unitCost: itemUnitCost,
        lastRestocked: 'Aujourd’hui'
      });
    }

    setIsItemModalOpen(false);
  };

  const handleDeleteItem = (item: InventoryItem) => {
    if (
      window.confirm(
        `Êtes-vous sûr de vouloir supprimer définitivement "${item.name}" du stock cuisine ?`
      )
    ) {
      deleteInventoryItem(item.id);
    }
  };

  return (
    <div className="w-full max-w-full min-w-0 space-y-5 sm:space-y-6 overflow-x-hidden">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 p-4 sm:p-5 rounded-2xl shadow-sm dark:shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <PackageCheck className="w-5 h-5 text-amber-600 dark:text-yellow-400" />
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              STOCK CUISINE & GESTION DES INGRÉDIENTS
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Ajoutez, modifiez vos articles, surveillez les seuils critiques et enregistrez les mouvements
          </p>
        </div>

        {/* Stock Metrics Overview & Action */}
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <div className="bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl">
            <span className="text-[10px] font-bold text-slate-500 dark:text-zinc-400 uppercase block">
              Valeur Stock
            </span>
            <span className="text-xs sm:text-sm font-bold text-amber-700 dark:text-yellow-400">
              {totalInventoryValue.toLocaleString()} {currencySymbol}
            </span>
          </div>

          <div
            className={`border px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl ${
              lowStockItems.length > 0
                ? 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-red-500/10 dark:border-red-500/30 dark:text-red-400'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-400'
            }`}
          >
            <span className="text-[10px] font-bold uppercase block opacity-80">Stock Critique</span>
            <span className="text-xs sm:text-sm font-bold">{lowStockItems.length} articles</span>
          </div>

          <button
            onClick={openAddItemModal}
            className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 dark:bg-yellow-400 dark:hover:bg-yellow-300 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>+ Nouvel Article</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 p-3 sm:p-4 rounded-2xl shadow-sm dark:shadow-lg space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          {/* Category Pills */}
          <div className="flex items-center space-x-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 no-scrollbar">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  selectedCategory === cat
                    ? 'bg-amber-500 text-slate-950 dark:bg-yellow-400 dark:text-zinc-950 shadow-md shadow-amber-500/10'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                }`}
              >
                {cat === 'All' ? 'Toutes les Catégories' : cat}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-slate-400 dark:text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Rechercher un ingrédient..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-800 focus:border-amber-500 dark:focus:border-yellow-400 text-slate-900 dark:text-white rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Responsive Mobile Cards View (< md) */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {filteredInventory.map(item => {
          const isLow = item.quantity <= item.minThreshold;
          return (
            <div
              key={item.id}
              className={`bg-white border dark:bg-zinc-900 rounded-2xl p-4 shadow-sm space-y-3 ${
                isLow
                  ? 'border-red-300 dark:border-red-500/40 bg-red-50/20'
                  : 'border-slate-200 dark:border-zinc-800'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">{item.name}</h3>
                  <span className="text-[10px] text-slate-500 dark:text-zinc-400 block">
                    {item.category}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  {isLow ? (
                    <span className="bg-rose-100 text-rose-800 border border-rose-300 dark:bg-red-500/20 dark:text-red-400 dark:border-red-500/30 px-2 py-0.5 rounded-lg font-bold text-[10px] uppercase flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> Stock Bas
                    </span>
                  ) : (
                    <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30 px-2 py-0.5 rounded-lg font-bold text-[10px] uppercase">
                      Normal
                    </span>
                  )}
                  <button
                    onClick={() => openEditItemModal(item)}
                    title="Modifier cet article"
                    className="p-1 text-slate-400 hover:text-amber-600 dark:hover:text-yellow-400 rounded-lg"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteItem(item)}
                    title="Supprimer cet article"
                    className="p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 bg-slate-50 dark:bg-zinc-950 p-2.5 rounded-xl border border-slate-100 dark:border-zinc-800/80 text-center">
                <div>
                  <span className="text-[9px] font-bold text-slate-500 dark:text-zinc-400 uppercase block">
                    En Stock
                  </span>
                  <span
                    className={`text-xs font-bold ${
                      isLow ? 'text-rose-600 dark:text-red-400' : 'text-amber-700 dark:text-yellow-400'
                    }`}
                  >
                    {item.quantity} {item.unit}
                  </span>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-slate-500 dark:text-zinc-400 uppercase block">
                    Seuil Min
                  </span>
                  <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    {item.minThreshold} {item.unit}
                  </span>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-slate-500 dark:text-zinc-400 uppercase block">
                    Prix Unit.
                  </span>
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {item.unitCost} {currencySymbol}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={() => {
                    setSelectedItemForMovement(item);
                    setMovementType('in');
                  }}
                  className="py-2 px-2 bg-amber-500 hover:bg-amber-400 text-slate-950 dark:bg-yellow-400 dark:hover:bg-yellow-300 dark:text-zinc-950 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1 shadow-sm"
                >
                  <ArrowDownRight className="w-3.5 h-3.5" />
                  <span>+ Entrée</span>
                </button>
                <button
                  onClick={() => {
                    setSelectedItemForMovement(item);
                    setMovementType('out');
                  }}
                  className="py-2 px-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-200 dark:border-zinc-700 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1"
                >
                  <ArrowUpRight className="w-3.5 h-3.5 text-rose-600 dark:text-red-400" />
                  <span>- Sortie</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Stock Table (Desktop/Tablet >= md) */}
      <div className="hidden md:block bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 rounded-2xl shadow-sm dark:shadow-xl overflow-hidden w-full max-w-full">
        <div className="w-full max-w-full overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-600 dark:bg-zinc-950 dark:text-zinc-400 uppercase tracking-wider font-bold border-b border-slate-200 dark:border-zinc-800">
              <tr>
                <th className="p-4">Ingrédient / Produit</th>
                <th className="p-4">Catégorie</th>
                <th className="p-4 text-center">Quantité En Stock</th>
                <th className="p-4 text-center">Seuil Alerte (Min)</th>
                <th className="p-4 text-right">Coût Unitaire</th>
                <th className="p-4 text-center">Statut</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80 font-medium text-slate-800 dark:text-zinc-200">
              {filteredInventory.map(item => {
                const isLow = item.quantity <= item.minThreshold;
                return (
                  <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-zinc-800/50 transition-colors">
                    <td className="p-4">
                      <div className="font-bold text-slate-900 dark:text-white text-sm">{item.name}</div>
                      <div className="text-[10px] text-slate-500 dark:text-zinc-400">
                        Dernier réappro: {item.lastRestocked}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="bg-slate-100 text-slate-700 border border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 font-semibold px-2.5 py-1 rounded-lg">
                        {item.category}
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <span
                        className={`text-sm font-bold ${
                          isLow ? 'text-rose-600 dark:text-red-400' : 'text-amber-700 dark:text-yellow-400'
                        }`}
                      >
                        {item.quantity} {item.unit}
                      </span>
                    </td>
                    <td className="p-4 text-center text-slate-500 dark:text-zinc-400 font-semibold">
                      {item.minThreshold} {item.unit}
                    </td>
                    <td className="p-4 text-right font-bold text-slate-900 dark:text-white">
                      {item.unitCost} {currencySymbol} / {item.unit}
                    </td>
                    <td className="p-4 text-center">
                      {isLow ? (
                        <span className="bg-rose-100 text-rose-800 border border-rose-300 dark:bg-red-500/20 dark:text-red-400 dark:border-red-500/30 px-2.5 py-1 rounded-lg font-bold text-[10px] uppercase tracking-wider inline-flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 animate-pulse" /> Stock Bas
                        </span>
                      ) : (
                        <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30 px-2.5 py-1 rounded-lg font-bold text-[10px] uppercase tracking-wider">
                          Normal
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-right space-x-1">
                      <button
                        onClick={() => {
                          setSelectedItemForMovement(item);
                          setMovementType('in');
                        }}
                        title="Ajouter du stock"
                        className="px-2 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 dark:bg-yellow-400 dark:hover:bg-yellow-300 dark:text-zinc-950 font-bold text-xs rounded-lg transition-all inline-flex items-center gap-1"
                      >
                        <ArrowDownRight className="w-3.5 h-3.5" />
                        <span>+ Entrée</span>
                      </button>
                      <button
                        onClick={() => {
                          setSelectedItemForMovement(item);
                          setMovementType('out');
                        }}
                        title="Retirer du stock"
                        className="px-2 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-200 dark:border-zinc-700 font-bold text-xs rounded-lg transition-all inline-flex items-center gap-1"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5 text-rose-600 dark:text-red-400" />
                        <span>- Sortie</span>
                      </button>
                      <button
                        onClick={() => openEditItemModal(item)}
                        title="Modifier l'article"
                        className="p-1.5 text-slate-500 hover:text-amber-600 dark:hover:text-yellow-400 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteItem(item)}
                        title="Supprimer l'article"
                        className="p-1.5 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Movements Audit Trail */}
      <div className="bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 rounded-2xl p-5 shadow-sm dark:shadow-xl space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-zinc-800 pb-3">
          <History className="w-5 h-5 text-amber-600 dark:text-yellow-400" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Registre des Derniers Mouvements de Stock
          </h2>
        </div>

        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {stockMovements.map(mov => (
            <div
              key={mov.id}
              className="bg-slate-50 border border-slate-200 dark:bg-zinc-950 dark:border-zinc-800 p-3 rounded-xl flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`p-2 rounded-lg ${
                    mov.type === 'in'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-400'
                      : 'bg-rose-100 text-rose-800 dark:bg-red-500/20 dark:text-red-400'
                  }`}
                >
                  {mov.type === 'in' ? (
                    <ArrowDownRight className="w-4 h-4" />
                  ) : (
                    <ArrowUpRight className="w-4 h-4" />
                  )}
                </span>
                <div>
                  <h5 className="font-bold text-slate-900 dark:text-white">{mov.itemName}</h5>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                    {mov.reason} • Par {mov.performedBy}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span
                  className={`font-bold text-sm block ${
                    mov.type === 'in'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-rose-700 dark:text-red-400'
                  }`}
                >
                  {mov.type === 'in' ? '+' : '-'}
                  {mov.quantity} {mov.unit}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-bold">
                  {mov.totalValueDH} DH
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add / Edit Inventory Item Modal */}
      {isItemModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-zinc-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-zinc-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-yellow-400 flex items-center justify-center">
                  <PackagePlus className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingItem ? `Modifier: ${editingItem.name}` : 'Ajouter un Nouvel Article Stock'}
                </h3>
              </div>
              <button
                onClick={() => setIsItemModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1">
                  Nom de l'Ingrédient / Produit
                </label>
                <input
                  type="text"
                  required
                  placeholder="ex: Filet de Bœuf Premium"
                  value={itemName}
                  onChange={e => setItemName(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 text-sm text-slate-900 dark:text-white font-medium rounded-xl p-2.5 outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1">
                    Catégorie
                  </label>
                  <select
                    value={itemCategory}
                    onChange={e => setItemCategory(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 text-xs text-slate-900 dark:text-white font-bold rounded-xl p-2.5 outline-none focus:border-amber-500"
                  >
                    {categoryOptions.map(cat => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1">
                    Unité de Mesure
                  </label>
                  <select
                    value={itemUnit}
                    onChange={e => setItemUnit(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 text-xs text-slate-900 dark:text-white font-bold rounded-xl p-2.5 outline-none focus:border-amber-500"
                  >
                    {unitOptions.map(u => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1">
                    Quantité
                  </label>
                  <input
                    type="number"
                    step="any"
                    min={0}
                    required
                    value={itemQuantity}
                    onChange={e => setItemQuantity(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 text-xs text-slate-900 dark:text-white font-bold rounded-xl p-2.5 outline-none focus:border-amber-500 text-center"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1">
                    Seuil Min
                  </label>
                  <input
                    type="number"
                    step="any"
                    min={0}
                    required
                    value={itemMinThreshold}
                    onChange={e => setItemMinThreshold(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 text-xs text-slate-900 dark:text-white font-bold rounded-xl p-2.5 outline-none focus:border-amber-500 text-center"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1">
                    Coût ({currencySymbol})
                  </label>
                  <input
                    type="number"
                    step="any"
                    min={0}
                    required
                    value={itemUnitCost}
                    onChange={e => setItemUnitCost(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 text-xs text-amber-700 dark:text-yellow-400 font-bold rounded-xl p-2.5 outline-none focus:border-amber-500 text-center"
                  />
                </div>
              </div>

              {itemModalError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-400 rounded-xl text-xs font-bold">
                  {itemModalError}
                </div>
              )}

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsItemModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-bold text-xs rounded-xl"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 dark:bg-yellow-400 dark:hover:bg-yellow-300 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingItem ? 'Enregistrer Modifications' : 'Ajouter au Stock'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Movement Modal */}
      {selectedItemForMovement && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 dark:bg-zinc-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Mouvement de Stock: {selectedItemForMovement.name}
            </h3>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setMovementType('in')}
                className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                  movementType === 'in'
                    ? 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500'
                    : 'bg-slate-50 dark:bg-zinc-950 border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400'
                }`}
              >
                + Entrée / Achat
              </button>
              <button
                onClick={() => setMovementType('out')}
                className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                  movementType === 'out'
                    ? 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-red-500/20 dark:text-red-300 dark:border-red-500'
                    : 'bg-slate-50 dark:bg-zinc-950 border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400'
                }`}
              >
                - Sortie / Perte
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 mb-1">
                Quantité ({selectedItemForMovement.unit}):
              </label>
              <input
                type="number"
                value={movementQty}
                onChange={e => setMovementQty(Number(e.target.value))}
                className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-800 text-xs text-amber-700 dark:text-yellow-400 font-bold rounded-xl p-2.5 focus:outline-none focus:border-amber-500 dark:focus:border-yellow-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 mb-1">
                Raison / Facture:
              </label>
              <input
                type="text"
                placeholder="ex: Facture Fournisseur #402"
                value={movementReason}
                onChange={e => setMovementReason(e.target.value)}
                className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-800 text-xs text-slate-900 dark:text-white rounded-xl p-2.5 focus:outline-none focus:border-amber-500 dark:focus:border-yellow-400"
              />
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                onClick={() => setSelectedItemForMovement(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-bold text-xs rounded-xl"
              >
                Annuler
              </button>
              <button
                onClick={handleConfirmMovement}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 dark:bg-yellow-400 dark:hover:bg-yellow-300 text-slate-950 font-bold text-xs rounded-xl shadow-lg"
              >
                Enregistrer le mouvement
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
