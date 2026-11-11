import React, { useState } from 'react';
import { useRestaurant, DeviceMode, UIDensity, ColorTheme, ThemeMode } from '../context/RestaurantContext';
import {
  Smartphone,
  Tablet,
  Laptop,
  Monitor,
  Maximize2,
  Sliders,
  X,
  Check,
  Zap,
  Coffee,
  Touchpad,
  Palette,
  Sparkles,
  Layers,
  LayoutGrid,
  Sun,
  Moon,
  Store,
  MapPin,
  Phone,
  Coins,
  Receipt,
  User,
  LogOut,
  Save,
  Lock,
  ShieldCheck,
  KeyRound,
  Eye,
  EyeOff,
  Send,
  Utensils,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';

export const FormSettingsModal: React.FC = () => {
  const {
    currentRestaurant,
    registeredRestaurants,
    switchRestaurant,
    updateRestaurantInfo,
    ordersStockPin,
    ordersPin,
    stockPin,
    reportsPin,
    updateOrdersStockPin,
    updateReportsPin,
    sendPhoneVerificationCode,
    verifyAndSaveSecurityPins,
    logoutRestaurant,
    deviceMode,
    setDeviceMode,
    effectiveDeviceMode,
    autoDetectedDevice,
    windowWidth,
    uiDensity,
    setUiDensity,
    colorTheme,
    setColorTheme,
    themeMode,
    setThemeMode,
    isFormSettingsOpen,
    setIsFormSettingsOpen,
    setIsMenuManagementOpen,
    resetAllDataToDefaults
  } = useRestaurant();

  const [activeSettingsTab, setActiveSettingsTab] = useState<'display' | 'restaurant' | 'security' | 'tenants'>('display');

  // Restaurant Edit Form State
  const [name, setName] = useState(currentRestaurant.restaurantName);
  const [username, setUsername] = useState(currentRestaurant.username);
  const [address, setAddress] = useState(currentRestaurant.address);
  const [phone, setPhone] = useState(currentRestaurant.phone);
  const [currency, setCurrency] = useState(currentRestaurant.currency || 'DH');
  const [tagline, setTagline] = useState(currentRestaurant.tagline || '');
  const [receiptFooter, setReceiptFooter] = useState(currentRestaurant.receiptFooter || '');
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Granular Security PIN states
  const [ordersPinInput, setOrdersPinInput] = useState(ordersPin || ordersStockPin || '1212');
  const [stockPinInput, setStockPinInput] = useState(stockPin || ordersStockPin || '1212');
  const [reportsPinInput, setReportsPinInput] = useState(reportsPin || '4321');
  const [showOrdersPin, setShowOrdersPin] = useState(false);
  const [showStockPin, setShowStockPin] = useState(false);
  const [showReportsPin, setShowReportsPin] = useState(false);

  // Security confirmation state: Password vs Phone SMS code
  const [confirmationMethod, setConfirmationMethod] = useState<'password' | 'sms'>('password');
  const [establishmentPasswordInput, setEstablishmentPasswordInput] = useState('');
  const [smsCodeInput, setSmsCodeInput] = useState('');
  const [smsNotification, setSmsNotification] = useState<string | null>(null);
  const [isSendingSms, setIsSendingSms] = useState(false);

  const [pinSavedSuccess, setPinSavedSuccess] = useState(false);
  const [pinError, setPinError] = useState('');
  const [isSavingPins, setIsSavingPins] = useState(false);

  if (!isFormSettingsOpen) return null;

  const handleSaveRestaurantInfo = (e: React.FormEvent) => {
    e.preventDefault();
    updateRestaurantInfo({
      restaurantName: name,
      username: username.toLowerCase().replace(/\s+/g, '_'),
      address,
      phone,
      currency,
      tagline,
      receiptFooter
    });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const handleSendSmsCode = async () => {
    setPinError('');
    setIsSendingSms(true);
    try {
      const res = await sendPhoneVerificationCode(currentRestaurant.phone);
      setSmsNotification(res.message);
    } catch (e: any) {
      setPinError('Erreur lors de l\'envoi du SMS.');
    } finally {
      setIsSendingSms(false);
    }
  };

  const handleSavePins = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    setPinSavedSuccess(false);

    if (ordersPinInput.length < 4 || stockPinInput.length < 4 || reportsPinInput.length < 4) {
      setPinError('Chaque code PIN doit comporter au moins 4 chiffres.');
      return;
    }

    setIsSavingPins(true);
    try {
      const result = await verifyAndSaveSecurityPins({
        ordersPin: ordersPinInput,
        stockPin: stockPinInput,
        reportsPin: reportsPinInput,
        confirmationMethod,
        passwordInput: establishmentPasswordInput,
        smsCodeInput
      });

      if (!result.success) {
        setPinError(result.error || 'Erreur de vérification.');
      } else {
        setPinSavedSuccess(true);
        setEstablishmentPasswordInput('');
        setSmsCodeInput('');
        setSmsNotification(null);
        setTimeout(() => setPinSavedSuccess(false), 3000);
      }
    } catch (err: any) {
      setPinError(err.message || 'Erreur lors de la sauvegarde.');
    } finally {
      setIsSavingPins(false);
    }
  };

  const deviceOptions: { id: DeviceMode; title: string; subtitle: string; icon: any }[] = [
    {
      id: 'auto',
      title: 'Automatique (Recommandé)',
      subtitle: `S'adapte dynamiquement en temps réel selon la taille de votre écran (Actuel: ${autoDetectedDevice.toUpperCase()} • ${windowWidth}px)`,
      icon: Maximize2
    },
    {
      id: 'mobile',
      title: 'Format Smartphone / Mobile (< 768px)',
      subtitle: 'Vue 1 colonne, navigation basse par le pouce, tiroir panier & boutons tactiles',
      icon: Smartphone
    },
    {
      id: 'tablet',
      title: 'Format Tablette & POS Tactile (768px - 1024px)',
      subtitle: 'Vue 2 colonnes équilibrée pour iPad, Android Tab et écran caisse tactile',
      icon: Tablet
    },
    {
      id: 'desktop',
      title: 'Format Ordinateur / PC Laptop (1024px - 1600px)',
      subtitle: 'Grille Bento multi-panneaux, menus étendus et tableaux complets',
      icon: Laptop
    },
    {
      id: 'kiosk',
      title: 'Format Grand Écran / Kiosk (> 1600px)',
      subtitle: 'Affichage XXL pleine largeur haute lisibilité pour écrans de cuisine ou comptoir',
      icon: Monitor
    }
  ];

  const densityOptions: { id: UIDensity; title: string; subtitle: string; icon: any }[] = [
    {
      id: 'compact',
      title: 'Format Compact',
      subtitle: 'Densité maximale d\'affichage pour voir le plus d\'articles sans scroller',
      icon: Zap
    },
    {
      id: 'comfort',
      title: 'Format Confort (Standard)',
      subtitle: 'Espacement Bento équilibré pour une lecture claire et agréable',
      icon: Coffee
    },
    {
      id: 'spacious',
      title: 'Format Tactile Spacieux',
      subtitle: 'Gros boutons tactiles (48px+) très faciles à appuyer avec les doigts',
      icon: Touchpad
    }
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-zinc-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 rounded-3xl max-w-2xl w-full p-5 sm:p-6 space-y-5 shadow-2xl relative my-auto text-slate-900 dark:text-zinc-100 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-yellow-400">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-extrabold uppercase text-amber-600 dark:text-yellow-400 tracking-wider">
                Configuration Globale
              </span>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                Paramètres Système & Restaurant
              </h3>
            </div>
          </div>
          <button
            onClick={() => setIsFormSettingsOpen(false)}
            className="p-2 text-slate-400 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex bg-slate-100 dark:bg-zinc-950 p-1 rounded-xl border border-slate-200 dark:border-zinc-800 flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setActiveSettingsTab('display')}
            className={`flex-1 py-2 px-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeSettingsTab === 'display'
                ? 'bg-amber-500 text-slate-950 dark:bg-yellow-400 dark:text-zinc-950 shadow-sm'
                : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Format & Affichage</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSettingsTab('restaurant')}
            className={`flex-1 py-2 px-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeSettingsTab === 'restaurant'
                ? 'bg-amber-500 text-slate-950 dark:bg-yellow-400 dark:text-zinc-950 shadow-sm'
                : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            <span>Infos Restaurant</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSettingsTab('security')}
            className={`flex-1 py-2 px-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeSettingsTab === 'security'
                ? 'bg-amber-500 text-slate-950 dark:bg-yellow-400 dark:text-zinc-950 shadow-sm'
                : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Mots de Passe & PINs</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSettingsTab('tenants')}
            className={`flex-1 py-2 px-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeSettingsTab === 'tenants'
                ? 'bg-amber-500 text-slate-950 dark:bg-yellow-400 dark:text-zinc-950 shadow-sm'
                : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Comptes ({registeredRestaurants.length})</span>
          </button>
        </div>

        {/* TAB 1: DISPLAY & FORM FACTOR */}
        {activeSettingsTab === 'display' && (
          <div className="space-y-5">
            {/* Section 0: Light vs Dark Mode Switcher */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                <Sun className="w-4 h-4 text-amber-500" />
                1. Mode Thème Lumineux
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setThemeMode('light')}
                  className={`p-3.5 rounded-xl border text-left flex items-center space-x-3 transition-all ${
                    themeMode === 'light'
                      ? 'bg-amber-50 border-amber-500 text-slate-900 shadow-md ring-1 ring-amber-500'
                      : 'bg-slate-50 border-slate-200 text-slate-600 dark:bg-zinc-950 dark:border-zinc-800 dark:text-zinc-400 hover:border-slate-300'
                  }`}
                >
                  <div className={`p-2 rounded-lg shrink-0 ${themeMode === 'light' ? 'bg-amber-500 text-slate-950' : 'bg-slate-200 text-slate-700'}`}>
                    <Sun className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span>Mode Clair (Jour)</span>
                      {themeMode === 'light' && <Check className="w-4 h-4 text-amber-600" />}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">Fond blanc haute lisibilité</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setThemeMode('dark')}
                  className={`p-3.5 rounded-xl border text-left flex items-center space-x-3 transition-all ${
                    themeMode === 'dark'
                      ? 'bg-zinc-900 border-yellow-400 text-white shadow-md ring-1 ring-yellow-400'
                      : 'bg-slate-50 border-slate-200 text-slate-600 dark:bg-zinc-950 dark:border-zinc-800 dark:text-zinc-400 hover:border-slate-300'
                  }`}
                >
                  <div className={`p-2 rounded-lg shrink-0 ${themeMode === 'dark' ? 'bg-yellow-400 text-zinc-950' : 'bg-slate-200 text-slate-700'}`}>
                    <Moon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span>Mode Sombre (Nuit)</span>
                      {themeMode === 'dark' && <Check className="w-4 h-4 text-yellow-400" />}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">Fond sombre pour la pénombre</p>
                  </div>
                </button>
              </div>
            </div>

            {/* Section 1: Device Form Factor Selector */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                <LayoutGrid className="w-4 h-4 text-amber-500 dark:text-yellow-400" />
                2. Mode de Format d'Appareil
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {deviceOptions.map(dev => {
                  const Icon = dev.icon;
                  const isSelected = deviceMode === dev.id;
                  return (
                    <button
                      key={dev.id}
                      type="button"
                      onClick={() => setDeviceMode(dev.id)}
                      className={`p-3.5 rounded-xl border text-left flex items-start space-x-3 transition-all ${
                        isSelected
                          ? 'bg-amber-500/10 border-amber-500 text-slate-900 dark:text-white shadow-md'
                          : 'bg-slate-50 border-slate-200 text-slate-700 dark:bg-zinc-950 dark:border-zinc-800 dark:text-zinc-300 hover:border-slate-300'
                      }`}
                    >
                      <div className={`p-2 rounded-lg shrink-0 ${isSelected ? 'bg-amber-500 text-slate-950 dark:bg-yellow-400' : 'bg-slate-200 text-slate-700 dark:bg-zinc-900 dark:text-zinc-400'}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{dev.title}</span>
                          {isSelected && <Check className="w-4 h-4 text-amber-600 dark:text-yellow-400 shrink-0 ml-1" />}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 line-clamp-2 leading-snug">{dev.subtitle}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section 2: UI Density */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                <Layers className="w-4 h-4 text-amber-500 dark:text-yellow-400" />
                3. Densité & Taille des Éléments
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {densityOptions.map(den => {
                  const Icon = den.icon;
                  const isSelected = uiDensity === den.id;
                  return (
                    <button
                      key={den.id}
                      type="button"
                      onClick={() => setUiDensity(den.id)}
                      className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all ${
                        isSelected
                          ? 'bg-amber-500/10 border-amber-500 text-slate-900 dark:text-white shadow-md'
                          : 'bg-slate-50 border-slate-200 text-slate-700 dark:bg-zinc-950 dark:border-zinc-800 dark:text-zinc-300 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className={`p-1.5 rounded-md ${isSelected ? 'bg-amber-500 text-slate-950 dark:bg-yellow-400' : 'bg-slate-200 text-slate-700 dark:bg-zinc-900 dark:text-zinc-400'}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-amber-600 dark:text-yellow-400" />}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">{den.title}</div>
                        <p className="text-[10px] text-slate-500 dark:text-zinc-400 mt-1 leading-tight">{den.subtitle}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: RESTAURANT PROFILE & RECEIPTS */}
        {activeSettingsTab === 'restaurant' && (
          <form onSubmit={handleSaveRestaurantInfo} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <Store className="w-3.5 h-3.5 text-amber-500" />
                  Nom du Restaurant (Affiché sur Header et Reçus)
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 dark:bg-zinc-950 dark:border-zinc-700 focus:border-amber-500 text-slate-900 dark:text-white text-xs rounded-xl px-3 py-2.5 outline-none font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-amber-500" />
                  Nom d'utilisateur Header (@)
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 dark:bg-zinc-950 dark:border-zinc-700 focus:border-amber-500 text-slate-900 dark:text-white text-xs rounded-xl px-3 py-2.5 outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-amber-500" />
                  Devise Monétaire
                </label>
                <select
                  value={currency}
                  onChange={e => setCurrency(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 dark:bg-zinc-950 dark:border-zinc-700 focus:border-amber-500 text-slate-900 dark:text-white text-xs rounded-xl px-3 py-2.5 outline-none font-bold"
                >
                  <option value="DH">Dirham Marocain (DH)</option>
                  <option value="MAD">MAD</option>
                  <option value="€">Euro (€)</option>
                  <option value="$">Dollar ($)</option>
                  <option value="FCFA">FCFA</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-amber-500" />
                  Téléphone sur Reçu
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 dark:bg-zinc-950 dark:border-zinc-700 focus:border-amber-500 text-slate-900 dark:text-white text-xs rounded-xl px-3 py-2.5 outline-none font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-amber-500" />
                  Adresse de l'Établissement
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 dark:bg-zinc-950 dark:border-zinc-700 focus:border-amber-500 text-slate-900 dark:text-white text-xs rounded-xl px-3 py-2.5 outline-none font-medium"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  Slogan & Message Bas de Ticket
                </label>
                <input
                  type="text"
                  value={receiptFooter}
                  onChange={e => setReceiptFooter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 dark:bg-zinc-950 dark:border-zinc-700 focus:border-amber-500 text-slate-900 dark:text-white text-xs rounded-xl px-3 py-2.5 outline-none font-medium"
                />
              </div>
            </div>

            {savedSuccess && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 rounded-xl text-xs font-bold flex items-center gap-2">
                <Check className="w-4 h-4" />
                <span>Informations du restaurant mises à jour avec succès sur l'ensemble du système !</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 bg-amber-500 hover:bg-amber-400 dark:bg-yellow-400 dark:hover:bg-yellow-300 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>Enregistrer les Changements</span>
            </button>
          </form>
        )}

        {/* TAB: SECURITY PINS */}
        {activeSettingsTab === 'security' && (
          <form onSubmit={handleSavePins} className="space-y-4">
            <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-start space-x-3">
              <div className="p-2 bg-amber-500/20 text-amber-700 dark:text-yellow-400 rounded-xl shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-tight">
                  Mots de Passe & PINs de Sécurité
                </h4>
                <p className="text-[11px] text-slate-600 dark:text-zinc-400 mt-0.5 leading-relaxed">
                  Modifiez indépendamment les mots de passe pour <b>Historique des Commandes</b>, <b>Stock de Cuisine</b> et <b>Rapports Financiers</b>. La confirmation par mot de passe de l'établissement ou par code SMS est exigée pour toute modification.
                </p>
              </div>
            </div>

            <div className="space-y-3.5">
              {/* PIN 1: Historique d'Orders */}
              <div className="p-3.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-2xl space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-amber-500" />
                    <span>1. Mot de passe : Historique des Commandes</span>
                  </label>
                  <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 bg-slate-200 dark:bg-zinc-800 px-2 py-0.5 rounded-md">
                    Historique
                  </span>
                </div>
                <div className="relative">
                  <input
                    type={showOrdersPin ? 'text' : 'password'}
                    required
                    maxLength={12}
                    value={ordersPinInput}
                    onChange={e => setOrdersPinInput(e.target.value)}
                    className="w-full bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 focus:border-amber-500 text-slate-900 dark:text-white text-sm rounded-xl pl-3 pr-10 py-2 outline-none font-mono tracking-widest font-bold"
                    placeholder="••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowOrdersPin(!showOrdersPin)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                  >
                    {showOrdersPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* PIN 2: Stock de Cuisine */}
              <div className="p-3.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-2xl space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-amber-500" />
                    <span>2. Mot de passe : Stock de Cuisine & Ingrédients</span>
                  </label>
                  <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 bg-slate-200 dark:bg-zinc-800 px-2 py-0.5 rounded-md">
                    Stock
                  </span>
                </div>
                <div className="relative">
                  <input
                    type={showStockPin ? 'text' : 'password'}
                    required
                    maxLength={12}
                    value={stockPinInput}
                    onChange={e => setStockPinInput(e.target.value)}
                    className="w-full bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 focus:border-amber-500 text-slate-900 dark:text-white text-sm rounded-xl pl-3 pr-10 py-2 outline-none font-mono tracking-widest font-bold"
                    placeholder="••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowStockPin(!showStockPin)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                  >
                    {showStockPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* PIN 3: Rapports Financiers */}
              <div className="p-3.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-2xl space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-amber-500" />
                    <span>3. Mot de passe : Rapports Financiers & Statistiques</span>
                  </label>
                  <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 bg-slate-200 dark:bg-zinc-800 px-2 py-0.5 rounded-md">
                    Finance
                  </span>
                </div>
                <div className="relative">
                  <input
                    type={showReportsPin ? 'text' : 'password'}
                    required
                    maxLength={12}
                    value={reportsPinInput}
                    onChange={e => setReportsPinInput(e.target.value)}
                    className="w-full bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 focus:border-amber-500 text-slate-900 dark:text-white text-sm rounded-xl pl-3 pr-10 py-2 outline-none font-mono tracking-widest font-bold"
                    placeholder="••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowReportsPin(!showReportsPin)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                  >
                    {showReportsPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* MANDATORY CONFIRMATION SECTION */}
            <div className="p-4 bg-amber-500/5 border border-amber-500/20 rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-yellow-400" />
                  Confirmation Obligatoire
                </span>
                <span className="text-[11px] text-amber-700 dark:text-yellow-400 font-semibold">
                  Sécurité Établissement
                </span>
              </div>

              {/* Confirmation Method Selection */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmationMethod('password');
                    setPinError('');
                  }}
                  className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-left flex items-center gap-2 ${
                    confirmationMethod === 'password'
                      ? 'bg-amber-500/20 border-amber-500 text-slate-950 dark:text-white'
                      : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Mot de passe Établissement</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setConfirmationMethod('sms');
                    setPinError('');
                  }}
                  className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-left flex items-center gap-2 ${
                    confirmationMethod === 'sms'
                      ? 'bg-amber-500/20 border-amber-500 text-slate-950 dark:text-white'
                      : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Code par SMS / Téléphone</span>
                </button>
              </div>

              {/* Method 1: Password Confirmation Input */}
              {confirmationMethod === 'password' ? (
                <div className="space-y-1.5 pt-1">
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-zinc-300">
                    Saisissez le mot de passe actuel de l'établissement :
                  </label>
                  <input
                    type="password"
                    required
                    value={establishmentPasswordInput}
                    onChange={e => setEstablishmentPasswordInput(e.target.value)}
                    placeholder="Mot de passe restaurant..."
                    className="w-full bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 focus:border-amber-500 text-slate-900 dark:text-white text-xs rounded-xl px-3 py-2 outline-none font-mono"
                  />
                  <p className="text-[10px] text-slate-500 dark:text-zinc-400">
                    Mot de passe défini lors de la création ou connexion du compte restaurant.
                  </p>
                </div>
              ) : (
                /* Method 2: Phone SMS Verification Code */
                <div className="space-y-2 pt-1">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl">
                    <div className="text-[11px]">
                      <span className="text-slate-500 dark:text-zinc-400">Numéro enregistré : </span>
                      <span className="font-bold text-slate-900 dark:text-white font-mono">
                        {currentRestaurant.phone || 'Non renseigné'}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={isSendingSms}
                      onClick={handleSendSmsCode}
                      className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 dark:bg-yellow-400 dark:hover:bg-yellow-300 text-slate-950 text-[11px] font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
                    >
                      <Send className="w-3 h-3" />
                      <span>{isSendingSms ? 'Envoi en cours...' : 'Envoyer le Code SMS'}</span>
                    </button>
                  </div>

                  {smsNotification && (
                    <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-[11px] font-bold rounded-xl flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                      <span>{smsNotification}</span>
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-zinc-300">
                      Code de vérification reçu par SMS (4 chiffres) :
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      value={smsCodeInput}
                      onChange={e => setSmsCodeInput(e.target.value)}
                      placeholder="Ex: 8426"
                      className="w-full bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 focus:border-amber-500 text-slate-900 dark:text-white text-sm rounded-xl px-3 py-2 outline-none font-mono tracking-widest font-bold text-center"
                    />
                  </div>
                </div>
              )}
            </div>

            {pinError && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-400 rounded-xl text-xs font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{pinError}</span>
              </div>
            )}

            {pinSavedSuccess && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 rounded-xl text-xs font-bold flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                <span>Tous les mots de passe ont été vérifiés et mis à jour avec succès !</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSavingPins}
              className="w-full py-3 bg-amber-500 hover:bg-amber-400 dark:bg-yellow-400 dark:hover:bg-yellow-300 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{isSavingPins ? 'Vérification en cours...' : 'Confirmer et Mettre à Jour les Mots de Passe'}</span>
            </button>
          </form>
        )}

        {/* TAB 3: RESTAURANT TENANTS & SWITCHING */}
        {activeSettingsTab === 'tenants' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider">
                Restaurants Enregistrés
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsFormSettingsOpen(false);
                  logoutRestaurant();
                }}
                className="text-xs text-amber-600 dark:text-yellow-400 hover:underline font-bold flex items-center gap-1"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Créer ou Connecter un autre</span>
              </button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {registeredRestaurants.map((rest, index) => {
                const isActive = rest.id === currentRestaurant.id;
                return (
                  <div
                    key={`setting-${rest.id || rest.username || 'est'}-${index}`}
                    className={`p-3 rounded-2xl border flex items-center justify-between transition-all ${
                      isActive
                        ? 'bg-amber-500/10 border-amber-500 ring-1 ring-amber-500'
                        : 'bg-slate-50 border-slate-200 dark:bg-zinc-950 dark:border-zinc-800'
                    }`}
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-600 dark:text-yellow-400 font-black flex items-center justify-center text-sm shrink-0">
                        {rest.initials || rest.restaurantName.substring(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-black truncate text-slate-900 dark:text-white uppercase">
                            {rest.restaurantName}
                          </p>
                          <span className="font-mono text-[10px] text-amber-700 dark:text-yellow-400 bg-amber-100 dark:bg-yellow-400/20 px-1.5 py-0.2 rounded font-bold">
                            @{rest.username}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 dark:text-zinc-400 truncate">
                          {rest.address} • {rest.currency}
                        </p>
                      </div>
                    </div>

                    {isActive ? (
                      <span className="px-2.5 py-1 bg-amber-500 text-slate-950 dark:bg-yellow-400 text-[10px] font-extrabold rounded-lg shrink-0">
                        Actif
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          switchRestaurant(rest.id);
                          setName(rest.restaurantName);
                          setUsername(rest.username);
                          setAddress(rest.address);
                          setPhone(rest.phone);
                          setCurrency(rest.currency || 'DH');
                        }}
                        className="px-3 py-1 bg-slate-200 hover:bg-amber-500 hover:text-slate-950 dark:bg-zinc-800 dark:hover:bg-yellow-400 dark:hover:text-zinc-950 text-slate-700 dark:text-zinc-200 text-xs font-bold rounded-lg transition-colors shrink-0"
                      >
                        Basculer
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Action Button */}
        <button
          onClick={() => setIsFormSettingsOpen(false)}
          className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
        >
          <Check className="w-4 h-4" />
          <span>Fermer & Continuer</span>
        </button>
      </div>
    </div>
  );
};
