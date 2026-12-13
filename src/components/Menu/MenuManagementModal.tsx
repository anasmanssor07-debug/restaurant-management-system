import React, { useState, useRef } from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
import { MenuItem } from '../../types';
import { MENU_CATEGORIES } from '../../data/menuData';
import {
  Utensils,
  Plus,
  Upload,
  Download,
  Trash2,
  Edit2,
  Check,
  X,
  AlertCircle,
  FileText,
  FileSpreadsheet,
  RotateCcw,
  Sparkles,
  Search,
  CheckCircle2,
  HelpCircle,
  Eye,
  EyeOff,
  QrCode
} from 'lucide-react';

export const MenuManagementModal: React.FC = () => {
  const {
    currentRestaurant,
    menuItems,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    replaceEntireMenu,
    resetMenuToDefaults,
    isMenuManagementOpen,
    setIsMenuManagementOpen,
    openQrModal
  } = useRestaurant();

  const currencySymbol = currentRestaurant.currency || 'DH';
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<'manual' | 'import'>('manual');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Tous');

  // Manual Add/Edit Form State
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<string>(MENU_CATEGORIES[0] || 'Plats & Brochettes');
  const [formCustomCategory, setFormCustomCategory] = useState('');
  const [formPrice, setFormPrice] = useState<string>('');
  const [formDescription, setFormDescription] = useState('');
  const [formIsSpecial, setFormIsSpecial] = useState(false);
  const [formIsAvailable, setFormIsAvailable] = useState(true);
  const [formOptions, setFormOptions] = useState('');
  const [formFeedback, setFormFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // File Import State
  const [importedItems, setImportedItems] = useState<MenuItem[]>([]);
  const [importFileName, setImportFileName] = useState('');
  const [importMode, setImportMode] = useState<'replace' | 'append'>('replace');
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);

  if (!isMenuManagementOpen) return null;

  // Filter existing items for manual view
  const categoriesList = Array.from(
    new Set([...MENU_CATEGORIES, ...menuItems.map(i => i.category)])
  );

  const filteredMenuItems = menuItems.filter(item => {
    const matchesCategory = selectedCategory === 'Tous' || item.category === selectedCategory;
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleResetForm = () => {
    setEditingItemId(null);
    setFormName('');
    setFormCategory(MENU_CATEGORIES[0] || 'Plats & Brochettes');
    setFormCustomCategory('');
    setFormPrice('');
    setFormDescription('');
    setFormIsSpecial(false);
    setFormIsAvailable(true);
    setFormOptions('');
    setFormFeedback(null);
  };

  const handleEditClick = (item: MenuItem) => {
    setEditingItemId(item.id);
    setFormName(item.name);
    if (categoriesList.includes(item.category)) {
      setFormCategory(item.category);
      setFormCustomCategory('');
    } else {
      setFormCategory('Autre (Personnalisé)');
      setFormCustomCategory(item.category);
    }
    setFormPrice(item.price.toString());
    setFormDescription(item.description || '');
    setFormIsSpecial(!!item.isSpecial);
    setFormIsAvailable(item.isAvailable !== false);
    setFormOptions(item.options ? item.options.join(', ') : '');
    setFormFeedback(null);
    setActiveTab('manual');
  };

  const handleSaveManualItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      setFormFeedback({ type: 'error', message: "Veuillez saisir le nom de l'article." });
      return;
    }

    const priceNum = parseFloat(formPrice);
    if (isNaN(priceNum) || priceNum < 0) {
      setFormFeedback({ type: 'error', message: 'Veuillez saisir un prix valide en DH.' });
      return;
    }

    const finalCategory =
      formCategory === 'Autre (Personnalisé)' && formCustomCategory.trim()
        ? formCustomCategory.trim()
        : formCategory;

    const parsedOptions = formOptions
      .split(',')
      .map(o => o.trim())
      .filter(Boolean);

    if (editingItemId) {
      // Update
      updateMenuItem(editingItemId, {
        name: formName.trim(),
        category: finalCategory,
        price: priceNum,
        description: formDescription.trim(),
        isSpecial: formIsSpecial,
        isAvailable: formIsAvailable,
        options: parsedOptions.length > 0 ? parsedOptions : undefined
      });
      setFormFeedback({ type: 'success', message: "Article modifié avec succès !" });
    } else {
      // Create new
      addMenuItem({
        name: formName.trim(),
        category: finalCategory,
        price: priceNum,
        description: formDescription.trim(),
        isSpecial: formIsSpecial,
        isAvailable: formIsAvailable,
        options: parsedOptions.length > 0 ? parsedOptions : undefined
      });
      setFormFeedback({ type: 'success', message: "Nouvel article ajouté à la carte avec succès !" });
    }

    setTimeout(() => {
      handleResetForm();
    }, 1500);
  };

  const handleDeleteClick = (id: string, name: string) => {
    if (window.confirm(`Êtes-vous sûr de vouloir supprimer "${name}" de la carte ?`)) {
      deleteMenuItem(id);
      if (editingItemId === id) handleResetForm();
    }
  };

  // ---------------- FILE UPLOAD & PARSING ----------------
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportFileName(file.name);
    setImportError(null);
    setImportSuccess(null);
    setIsParsing(true);

    const reader = new FileReader();

    reader.onload = event => {
      try {
        const content = event.target?.result as string;
        if (!content) throw new Error('Le fichier sélectionné est vide.');

        const fileName = file.name.toLowerCase();

        if (fileName.endsWith('.json')) {
          // JSON Parser
          const parsed = JSON.parse(content);
          const rawItems = Array.isArray(parsed) ? parsed : parsed.items || parsed.menu || parsed.menuItems;

          if (!Array.isArray(rawItems) || rawItems.length === 0) {
            throw new Error('Le format JSON doit contenir un tableau d\'articles (name, price, category...).');
          }

          const validItems: MenuItem[] = rawItems.map((item: any, idx: number) => ({
            id: item.id ? String(item.id) : `imported-${Date.now()}-${idx}`,
            name: String(item.name || item.nom || `Article ${idx + 1}`).trim(),
            category: String(item.category || item.categorie || 'Plats & Brochettes').trim(),
            price: Number(item.price || item.prix || 0),
            description: String(item.description || '').trim(),
            isSpecial: Boolean(item.isSpecial || item.special),
            isAvailable: item.isAvailable !== false,
            options: Array.isArray(item.options) ? item.options : undefined
          }));

          setImportedItems(validItems);
          setImportSuccess(`${validItems.length} article(s) détecté(s) dans le fichier JSON avec succès.`);
        } else {
          // CSV / TXT Parser
          // Supports comma, semicolon, tab
          const lines = content
            .split(/\r\n|\n/)
            .map(l => l.trim())
            .filter(Boolean);

          if (lines.length === 0) throw new Error('Le fichier CSV/texte est vide.');

          // Detect delimiter from first line
          const firstLine = lines[0];
          let delimiter = ',';
          if (firstLine.includes(';') && !firstLine.includes(',')) delimiter = ';';
          else if (firstLine.includes('\t')) delimiter = '\t';

          // Check if first line is header
          const hasHeader =
            firstLine.toLowerCase().includes('nom') ||
            firstLine.toLowerCase().includes('name') ||
            firstLine.toLowerCase().includes('prix') ||
            firstLine.toLowerCase().includes('price');

          const dataLines = hasHeader ? lines.slice(1) : lines;

          const parsedList: MenuItem[] = [];

          dataLines.forEach((line, idx) => {
            const parts = line.split(delimiter).map(p => p.trim().replace(/^["']|["']$/g, ''));
            if (parts.length >= 2) {
              const name = parts[0];
              // Support formats: [Nom, Prix, Categorie, Description] OR [Nom, Categorie, Prix, Description]
              let category = 'Plats & Brochettes';
              let price = 0;
              let description = '';

              const secondPartAsNum = parseFloat(parts[1]);
              if (!isNaN(secondPartAsNum)) {
                // [Nom, Prix, Categorie?, Description?]
                price = secondPartAsNum;
                if (parts[2]) category = parts[2];
                if (parts[3]) description = parts[3];
              } else {
                // [Nom, Categorie, Prix, Description?]
                category = parts[1];
                price = parseFloat(parts[2]) || 0;
                if (parts[3]) description = parts[3];
              }

              if (name) {
                parsedList.push({
                  id: `csv-${Date.now()}-${idx}`,
                  name,
                  category,
                  price,
                  description,
                  isSpecial: false,
                  isAvailable: true
                });
              }
            }
          });

          if (parsedList.length === 0) {
            throw new Error('Aucun article valide trouvé. Vérifiez les colonnes : Nom, Catégorie, Prix, Description.');
          }

          setImportedItems(parsedList);
          setImportSuccess(`${parsedList.length} article(s) extraits du fichier avec succès.`);
        }
      } catch (err: any) {
        setImportError(err.message || 'Erreur lors de la lecture du fichier de menu.');
        setImportedItems([]);
      } finally {
        setIsParsing(false);
      }
    };

    reader.onerror = () => {
      setImportError('Erreur de lecture du fichier.');
      setIsParsing(false);
    };

    reader.readAsText(file);
  };

  const handleApplyImportedMenu = () => {
    if (importedItems.length === 0) return;

    if (importMode === 'replace') {
      if (
        window.confirm(
          `Confirmez-vous le remplacement complet du menu actuel (${menuItems.length} articles) par les ${importedItems.length} nouveaux articles importés ?`
        )
      ) {
        replaceEntireMenu(importedItems);
        setIsMenuManagementOpen(false);
      }
    } else {
      // Append mode: merge with existing
      const merged = [...menuItems, ...importedItems];
      replaceEntireMenu(merged);
      setIsMenuManagementOpen(false);
    }
  };

  // Export helpers
  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(menuItems, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `menu_${currentRestaurant.username}_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleExportCSV = () => {
    const headers = ['Nom', 'Categorie', 'Prix', 'Description', 'Special', 'Disponible'];
    const rows = menuItems.map(item => [
      `"${item.name.replace(/"/g, '""')}"`,
      `"${item.category.replace(/"/g, '""')}"`,
      item.price,
      `"${(item.description || '').replace(/"/g, '""')}"`,
      item.isSpecial ? 'OUI' : 'NON',
      item.isAvailable !== false ? 'OUI' : 'NON'
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `menu_${currentRestaurant.username}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleDownloadSampleCSV = () => {
    const sample = `Nom;Categorie;Prix;Description;Special;Disponible
Tajine Poulet Citron Confit;Le Coin Marocain;65;Poulet fermier mijoté aux olives et citrons confits;OUI;OUI
Couscous Royal 7 Légumes;Le Coin Marocain;75;Semoule fine, agneau, merguez, légumes frais et bouillon;NON;OUI
Café Crème Signature;Cafés & Boissons;22;Double espresso et mousse de lait onctueuse;NON;OUI
Thé à la Menthe Fraîche;Cafés & Boissons;15;Thé vert de Chine et menthe marocaine fraîche;NON;OUI
Burger Gourmet Maison;Plats & Brochettes;70;Steak haché pur bœuf, cheddar fondant et frites dorées;OUI;OUI`;

    const encodedUri = encodeURI('data:text/csv;charset=utf-8,\uFEFF' + sample);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'modele_menu_exemple.csv');
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-zinc-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl sm:rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/90 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500 text-slate-950 dark:bg-yellow-400 dark:text-zinc-950 rounded-xl font-bold">
              <Utensils className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Gestion de la Carte & Menu
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                {menuItems.length} article(s) au total • Établissement : {currentRestaurant.restaurantName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIsMenuManagementOpen(false);
                openQrModal(null);
              }}
              className="px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition-colors flex items-center gap-1.5"
            >
              <QrCode className="w-4 h-4" />
              <span className="hidden sm:inline">QR Code Menu Public</span>
            </button>
            <button
              onClick={() => setIsMenuManagementOpen(false)}
              className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-xl hover:bg-slate-200/50 dark:hover:bg-zinc-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 dark:border-zinc-800 bg-slate-100/60 dark:bg-zinc-950 px-4 pt-2 gap-2 shrink-0">
          <button
            onClick={() => setActiveTab('manual')}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 border-t-2 ${
              activeTab === 'manual'
                ? 'bg-white dark:bg-zinc-900 text-amber-700 dark:text-yellow-400 border-amber-500 dark:border-yellow-400 shadow-sm'
                : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border-transparent'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>Saisie & Modification Manuelle ({menuItems.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('import')}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 border-t-2 ${
              activeTab === 'import'
                ? 'bg-white dark:bg-zinc-900 text-amber-700 dark:text-yellow-400 border-amber-500 dark:border-yellow-400 shadow-sm'
                : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white border-transparent'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>Importer un Fichier Menu (CSV / JSON)</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">
          {/* TAB 1: MANUAL ARTICLE CRUD */}
          {activeTab === 'manual' && (
            <div className="space-y-6">
              {/* Form Box */}
              <div className="bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 p-4 sm:p-5 rounded-2xl shadow-sm">
                <div className="flex items-center justify-between mb-4 border-b border-slate-200 dark:border-zinc-800/80 pb-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-600 dark:text-yellow-400" />
                    <h3 className="text-xs uppercase font-bold tracking-wider text-slate-900 dark:text-white">
                      {editingItemId ? "Modifier l'article sélectionné" : "Ajouter un nouvel article à la carte"}
                    </h3>
                  </div>
                  {editingItemId && (
                    <button
                      type="button"
                      onClick={handleResetForm}
                      className="text-xs text-slate-500 hover:text-rose-600 dark:text-zinc-400 dark:hover:text-rose-400 font-bold"
                    >
                      Annuler la modification
                    </button>
                  )}
                </div>

                <form onSubmit={handleSaveManualItem} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-4">
                    {/* Nom */}
                    <div className="sm:col-span-5">
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-zinc-300 uppercase mb-1">
                        Nom de l'article *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="ex: Tajine d'Agneau aux Pruneaux"
                        value={formName}
                        onChange={e => setFormName(e.target.value)}
                        className="w-full bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 text-slate-900 dark:text-white rounded-xl p-2.5 text-xs font-semibold focus:outline-none focus:border-amber-500 dark:focus:border-yellow-400"
                      />
                    </div>

                    {/* Catégorie */}
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-zinc-300 uppercase mb-1">
                        Catégorie *
                      </label>
                      <select
                        value={formCategory}
                        onChange={e => setFormCategory(e.target.value)}
                        className="w-full bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 text-slate-900 dark:text-white rounded-xl p-2.5 text-xs font-semibold focus:outline-none focus:border-amber-500 dark:focus:border-yellow-400"
                      >
                        {categoriesList.map(cat => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                        <option value="Autre (Personnalisé)">+ Créer une nouvelle catégorie...</option>
                      </select>
                    </div>

                    {/* Prix */}
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-zinc-300 uppercase mb-1">
                        Prix ({currencySymbol}) *
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        required
                        placeholder="ex: 65"
                        value={formPrice}
                        onChange={e => setFormPrice(e.target.value)}
                        className="w-full bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 text-amber-700 dark:text-yellow-400 rounded-xl p-2.5 text-xs font-black focus:outline-none focus:border-amber-500 dark:focus:border-yellow-400"
                      />
                    </div>
                  </div>

                  {/* Custom category input if needed */}
                  {formCategory === 'Autre (Personnalisé)' && (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-zinc-300 uppercase mb-1">
                        Nom de la nouvelle catégorie:
                      </label>
                      <input
                        type="text"
                        placeholder="ex: Spécialités Italiennes, Glaces Artisanales..."
                        value={formCustomCategory}
                        onChange={e => setFormCustomCategory(e.target.value)}
                        className="w-full bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 text-slate-900 dark:text-white rounded-xl p-2.5 text-xs font-semibold focus:outline-none focus:border-amber-500 dark:focus:border-yellow-400"
                      />
                    </div>
                  )}

                  {/* Description & Options */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-zinc-300 uppercase mb-1">
                        Description / Ingrédients
                      </label>
                      <input
                        type="text"
                        placeholder="ex: Cuisse de canard confite, purée maison au beurre..."
                        value={formDescription}
                        onChange={e => setFormDescription(e.target.value)}
                        className="w-full bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 text-slate-900 dark:text-white rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:border-amber-500 dark:focus:border-yellow-400"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-zinc-300 uppercase mb-1">
                        Options / Accompagnements (séparés par virgules)
                      </label>
                      <input
                        type="text"
                        placeholder="ex: Frites, Salade, Riz, Sauce Poivre"
                        value={formOptions}
                        onChange={e => setFormOptions(e.target.value)}
                        className="w-full bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 text-slate-900 dark:text-white rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:border-amber-500 dark:focus:border-yellow-400"
                      />
                    </div>
                  </div>

                  {/* Switches */}
                  <div className="flex flex-wrap items-center gap-4 pt-1">
                    <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-slate-700 dark:text-zinc-300">
                      <input
                        type="checkbox"
                        checked={formIsSpecial}
                        onChange={e => setFormIsSpecial(e.target.checked)}
                        className="w-4 h-4 text-amber-500 rounded focus:ring-amber-400"
                      />
                      <span>⭐ Spécialité du Chef</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-slate-700 dark:text-zinc-300">
                      <input
                        type="checkbox"
                        checked={formIsAvailable}
                        onChange={e => setFormIsAvailable(e.target.checked)}
                        className="w-4 h-4 text-emerald-500 rounded focus:ring-emerald-400"
                      />
                      <span>✓ Disponible en salle & au bar</span>
                    </label>
                  </div>

                  {/* Feedback message */}
                  {formFeedback && (
                    <div
                      className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                        formFeedback.type === 'success'
                          ? 'bg-emerald-100 text-emerald-900 border border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30'
                          : 'bg-rose-100 text-rose-900 border border-rose-300 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/30'
                      }`}
                    >
                      {formFeedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                      <span>{formFeedback.message}</span>
                    </div>
                  )}

                  {/* Submit Button */}
                  <div className="flex justify-end gap-2 pt-2">
                    {editingItemId && (
                      <button
                        type="button"
                        onClick={handleResetForm}
                        className="px-4 py-2.5 bg-slate-200 hover:bg-slate-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 font-bold text-xs rounded-xl transition-all"
                      >
                        Annuler
                      </button>
                    )}
                    <button
                      type="submit"
                      className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 dark:bg-yellow-400 dark:hover:bg-yellow-300 dark:text-zinc-950 font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center gap-2"
                    >
                      <Check className="w-4 h-4" />
                      <span>{editingItemId ? "Enregistrer les modifications" : "+ Ajouter à la carte"}</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Items List & Search */}
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Rechercher un article..."
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      className="w-full bg-slate-100 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700 text-slate-900 dark:text-white rounded-xl pl-9 pr-3 py-2 text-xs font-medium focus:outline-none focus:border-amber-500 dark:focus:border-yellow-400"
                    />
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
                    <select
                      value={selectedCategory}
                      onChange={e => setSelectedCategory(e.target.value)}
                      className="bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-800 dark:text-zinc-200 text-xs font-bold rounded-xl p-2 focus:outline-none"
                    >
                      <option value="Tous">Toutes les Catégories</option>
                      {categoriesList.map(cat => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={handleExportCSV}
                      title="Exporter en fichier CSV"
                      className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 font-bold text-xs rounded-xl flex items-center gap-1.5 shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export CSV</span>
                    </button>
                  </div>
                </div>

                {/* Table of Articles */}
                <div className="border border-slate-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
                  <div className="max-h-[350px] overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 dark:bg-zinc-950 text-slate-600 dark:text-zinc-400 sticky top-0 uppercase font-bold tracking-wider text-[10px] border-b border-slate-200 dark:border-zinc-800">
                        <tr>
                          <th className="p-3">Article</th>
                          <th className="p-3">Catégorie</th>
                          <th className="p-3">Prix</th>
                          <th className="p-3">Statut</th>
                          <th className="p-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 bg-white dark:bg-zinc-900">
                        {filteredMenuItems.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="p-8 text-center text-slate-400 dark:text-zinc-500 font-medium">
                              Aucun article trouvé dans cette catégorie.
                            </td>
                          </tr>
                        ) : (
                          filteredMenuItems.map(item => (
                            <tr
                              key={item.id}
                              className={`hover:bg-slate-50 dark:hover:bg-zinc-800/40 transition-colors ${
                                editingItemId === item.id ? 'bg-amber-500/10 dark:bg-yellow-400/10' : ''
                              }`}
                            >
                              <td className="p-3 font-semibold text-slate-900 dark:text-white">
                                <div className="flex items-center gap-1.5">
                                  <span>{item.name}</span>
                                  {item.isSpecial && (
                                    <span className="bg-amber-100 text-amber-800 dark:bg-yellow-400/20 dark:text-yellow-400 text-[9px] px-1.5 py-0.5 rounded font-bold">
                                      ⭐ Chef
                                    </span>
                                  )}
                                </div>
                                {item.description && (
                                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 font-normal truncate max-w-xs">
                                    {item.description}
                                  </p>
                                )}
                              </td>
                              <td className="p-3">
                                <span className="bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300 px-2 py-0.5 rounded-md font-semibold text-[11px]">
                                  {item.category}
                                </span>
                              </td>
                              <td className="p-3 font-mono font-bold text-amber-700 dark:text-yellow-400 text-sm">
                                {item.price} {currencySymbol}
                              </td>
                              <td className="p-3">
                                <button
                                  type="button"
                                  onClick={() => updateMenuItem(item.id, { isAvailable: item.isAvailable === false ? true : false })}
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                                    item.isAvailable !== false
                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                                      : 'bg-slate-200 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400'
                                  }`}
                                >
                                  {item.isAvailable !== false ? (
                                    <>
                                      <Check className="w-3 h-3" />
                                      <span>Disponible</span>
                                    </>
                                  ) : (
                                    <>
                                      <X className="w-3 h-3" />
                                      <span>Épuisé</span>
                                    </>
                                  )}
                                </button>
                              </td>
                              <td className="p-3 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleEditClick(item)}
                                    className="p-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-lg transition-colors"
                                    title="Modifier l'article"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteClick(item.id, item.name)}
                                    className="p-1.5 bg-rose-50 hover:bg-rose-100 dark:bg-red-500/10 dark:hover:bg-red-500/20 text-rose-600 dark:text-red-400 rounded-lg transition-colors"
                                    title="Supprimer l'article"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: IMPORT MENU FILE */}
          {activeTab === 'import' && (
            <div className="space-y-6">
              {/* File Upload Zone */}
              <div className="bg-slate-50 dark:bg-zinc-950 border-2 border-dashed border-slate-300 dark:border-zinc-700 rounded-2xl p-6 sm:p-8 text-center hover:border-amber-500 dark:hover:border-yellow-400 transition-colors">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".json,.csv,.txt"
                  className="hidden"
                />

                <div className="max-w-md mx-auto space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 dark:bg-yellow-400/20 dark:text-yellow-400 flex items-center justify-center mx-auto">
                    <Upload className="w-6 h-6" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Téléversez votre fichier de carte ou menu
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Glissez-déposez ou cliquez pour importer votre fichier <strong>.JSON</strong> ou <strong>.CSV</strong>
                  </p>

                  <div className="pt-2 flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 dark:bg-yellow-400 dark:hover:bg-yellow-300 dark:text-zinc-950 font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md"
                    >
                      Sélectionner un fichier sur mon appareil
                    </button>
                  </div>
                </div>
              </div>

              {/* Sample Download Hints */}
              <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5">
                  <span className="font-bold text-blue-900 dark:text-blue-300 flex items-center gap-1.5">
                    <FileSpreadsheet className="w-4 h-4" /> Modèles de Fichiers Prêts à Remplir
                  </span>
                  <p className="text-blue-700 dark:text-blue-400 text-[11px]">
                    Colonnes supportées en CSV : Nom, Catégorie, Prix (DH), Description.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleDownloadSampleCSV}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg text-xs transition-colors flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Modèle CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportJSON}
                    className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-200 font-bold rounded-lg text-xs transition-colors flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Exporter JSON Actuel</span>
                  </button>
                </div>
              </div>

              {/* Parsing status / errors */}
              {importError && (
                <div className="p-3 bg-rose-100 border border-rose-300 text-rose-900 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/30 rounded-xl text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{importError}</span>
                </div>
              )}

              {importSuccess && (
                <div className="p-3 bg-emerald-100 border border-emerald-300 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30 rounded-xl text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{importSuccess}</span>
                </div>
              )}

              {/* Preview of Imported Items */}
              {importedItems.length > 0 && (
                <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-zinc-800">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 dark:bg-zinc-950 p-4 rounded-2xl border border-slate-200 dark:border-zinc-800">
                    <div>
                      <h4 className="text-xs uppercase font-bold tracking-wider text-slate-900 dark:text-white">
                        Mode d'application des {importedItems.length} articles
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-zinc-400">
                        Choisissez comment intégrer ces articles à votre carte actuelle.
                      </p>
                    </div>

                    <div className="flex items-center gap-3 text-xs font-bold">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="importMode"
                          value="replace"
                          checked={importMode === 'replace'}
                          onChange={() => setImportMode('replace')}
                          className="text-amber-500 focus:ring-amber-400"
                        />
                        <span>Remplacer tout le menu</span>
                      </label>

                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="importMode"
                          value="append"
                          checked={importMode === 'append'}
                          onChange={() => setImportMode('append')}
                          className="text-amber-500 focus:ring-amber-400"
                        />
                        <span>Ajouter au menu existant</span>
                      </label>
                    </div>
                  </div>

                  {/* Preview Table */}
                  <div className="border border-slate-200 dark:border-zinc-800 rounded-2xl overflow-hidden">
                    <div className="max-h-[220px] overflow-y-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-100 dark:bg-zinc-950 text-slate-600 dark:text-zinc-400 sticky top-0 uppercase font-bold text-[10px]">
                          <tr>
                            <th className="p-2.5">#</th>
                            <th className="p-2.5">Article</th>
                            <th className="p-2.5">Catégorie</th>
                            <th className="p-2.5">Prix</th>
                            <th className="p-2.5">Description</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 bg-white dark:bg-zinc-900">
                          {importedItems.slice(0, 30).map((item, idx) => (
                            <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-zinc-800/40">
                              <td className="p-2.5 text-slate-400 font-mono">{idx + 1}</td>
                              <td className="p-2.5 font-bold text-slate-900 dark:text-white">{item.name}</td>
                              <td className="p-2.5 text-slate-600 dark:text-zinc-400">{item.category}</td>
                              <td className="p-2.5 font-bold font-mono text-amber-700 dark:text-yellow-400">
                                {item.price} {currencySymbol}
                              </td>
                              <td className="p-2.5 text-slate-500 dark:text-zinc-500 truncate max-w-xs">
                                {item.description || '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {importedItems.length > 30 && (
                    <p className="text-[11px] text-slate-400 text-center">
                      ... et {importedItems.length - 30} autres articles inclus dans l'importation.
                    </p>
                  )}

                  {/* Apply button */}
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setImportedItems([])}
                      className="px-4 py-2.5 bg-slate-200 hover:bg-slate-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 font-bold text-xs rounded-xl transition-all"
                    >
                      Effacer la sélection
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyImportedMenu}
                      className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg flex items-center gap-2"
                    >
                      <Check className="w-4 h-4" />
                      <span>Appliquer et Enregistrer la Carte ({importedItems.length} articles)</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/90 flex items-center justify-between shrink-0 text-xs">
          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  "Voulez-vous rétablir la carte complète par défaut du 6EME CAFE RESTAURANT (Plats, Desserts, Boissons, etc.) ?"
                )
              ) {
                resetMenuToDefaults();
              }
            }}
            className="text-slate-500 hover:text-rose-600 dark:text-zinc-400 dark:hover:text-rose-400 font-bold flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Rétablir le Menu Initial</span>
          </button>

          <button
            type="button"
            onClick={() => setIsMenuManagementOpen(false)}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white dark:bg-zinc-800 dark:hover:bg-zinc-700 font-bold rounded-xl transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
