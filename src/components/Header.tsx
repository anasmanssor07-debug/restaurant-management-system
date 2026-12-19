import React, { useState } from 'react';
import { useRestaurant, DeviceMode } from '../context/RestaurantContext';
import { AppTab } from '../types';
import {
  LayoutDashboard,
  PlusCircle,
  Clock,
  Grid,
  PackageCheck,
  TrendingUp,
  ChefHat,
  Lock,
  AlertTriangle,
  ReceiptText,
  UserCheck,
  Sliders,
  Smartphone,
  Tablet,
  Laptop,
  Monitor,
  Maximize2,
  Sun,
  Moon,
  ChevronDown,
  Menu,
  X,
  Sparkles,
  LogOut,
  Utensils,
  QrCode,
  Volume2,
  VolumeX
} from 'lucide-react';

export const Header: React.FC = () => {
  const {
    currentRestaurant,
    registeredRestaurants,
    switchRestaurant,
    currentUser,
    logout,
    activeTab,
    setActiveTab,
    requestTabAccess,
    requestSettingsAccess,
    lowStockItems,
    orders,
    tables,
    deviceMode,
    setDeviceMode,
    effectiveDeviceMode,
    autoDetectedDevice,
    uiDensity,
    colorTheme,
    themeMode,
    setThemeMode,
    setIsFormSettingsOpen,
    setIsMenuManagementOpen,
    openQrModal,
    soundEnabled,
    toggleSound
  } = useRestaurant();

  const [isQuickFormatDropdownOpen, setIsQuickFormatDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const activeOrdersCount = orders.filter(o => o.status === 'new' || o.status === 'preparing').length;
  const occupiedTablesCount = tables.filter(t => t.status === 'occupied').length;

  interface NavTabItem {
    id: AppTab;
    label: string;
    shortLabel?: string;
    icon: any;
    highlight?: boolean;
    badge?: number | string;
    alert?: boolean;
  }

  const navItems: NavTabItem[] = [
    { id: 'overview', label: 'Aperçu', shortLabel: 'Aperçu', icon: LayoutDashboard },
    { id: 'pos', label: 'Nouvelle Commande', shortLabel: 'Commande', icon: PlusCircle, highlight: true },
    { id: 'orders', label: 'Historique Orders', shortLabel: 'Orders', icon: Clock, badge: activeOrdersCount > 0 ? activeOrdersCount : undefined },
    { id: 'tables', label: 'Plan Tables', shortLabel: 'Tables', icon: Grid, badge: `${occupiedTablesCount}/${tables.length}` },
    { id: 'stock', label: 'Stock Cuisine', shortLabel: 'Stock', icon: PackageCheck, alert: lowStockItems.length > 0 },
    { id: 'reports', label: 'Rapports Financiers', shortLabel: 'Rapports', icon: TrendingUp },
    { id: 'kds', label: 'Cuisine (KDS)', shortLabel: 'KDS', icon: ChefHat },
  ];

  const getDeviceIcon = (mode: string = effectiveDeviceMode) => {
    switch (mode) {
      case 'mobile': return Smartphone;
      case 'tablet': return Tablet;
      case 'desktop': return Laptop;
      case 'kiosk': return Monitor;
      default: return Sliders;
    }
  };

  const getDeviceLabel = () => {
    if (deviceMode === 'auto') {
      switch (autoDetectedDevice) {
        case 'mobile': return 'Auto (Mobile)';
        case 'tablet': return 'Auto (Tablette)';
        case 'desktop': return 'Auto (PC)';
        case 'kiosk': return 'Auto (Kiosk)';
        default: return 'Auto';
      }
    }
    switch (deviceMode) {
      case 'mobile': return 'Mobile';
      case 'tablet': return 'Tablette';
      case 'desktop': return 'PC / Laptop';
      case 'kiosk': return 'Grand Écran';
      default: return 'Format';
    }
  };

  const DeviceIcon = getDeviceIcon(effectiveDeviceMode);

  const formatOptions: { id: DeviceMode; label: string; icon: any }[] = [
    { id: 'auto', label: 'Auto (Adaptatif)', icon: Maximize2 },
    { id: 'mobile', label: 'Mobile (< 768px)', icon: Smartphone },
    { id: 'tablet', label: 'Tablette (POS)', icon: Tablet },
    { id: 'desktop', label: 'PC / Laptop', icon: Laptop },
    { id: 'kiosk', label: 'Grand Écran (Kiosk)', icon: Monitor },
  ];

  return (
    <header className="w-full max-w-full bg-white border-b border-slate-200 text-slate-800 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-100 sticky top-0 z-40 shadow-sm dark:shadow-xl backdrop-blur-md">
      {/* Top Header Row */}
      <div className="w-full max-w-7xl mx-auto px-2 sm:px-4 lg:px-6">
        <div className="flex items-center justify-between min-h-16 py-2 gap-2 flex-wrap sm:flex-nowrap">
          {/* Logo Branding & Restaurant Info */}
          <div
            className="flex items-center space-x-2.5 sm:space-x-3 cursor-pointer min-w-0 flex-1"
            onClick={() => requestTabAccess('overview')}
          >
            <div className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden shadow-md border border-amber-400/50 dark:border-amber-400/30 bg-zinc-950 shrink-0 flex items-center justify-center">
              <img
                src="/logo.png"
                alt="System de Management des Restaurant"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                onError={(e) => {
                  // Fallback to initials if image fails
                  (e.currentTarget as HTMLElement).style.display = 'none';
                }}
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
                <span className="font-black text-xs sm:text-sm md:text-base tracking-tight text-slate-900 dark:text-white uppercase truncate max-w-[160px] sm:max-w-[220px] md:max-w-none">
                  {currentRestaurant.restaurantName}
                </span>
                <span className="bg-amber-100 text-amber-900 dark:bg-yellow-400/15 dark:text-yellow-400 text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded-md border border-amber-300 dark:border-yellow-400/30 font-mono tracking-tight shrink-0 shadow-xs">
                  @{currentRestaurant.username}
                </span>
              </div>
              <p className="text-[9px] sm:text-[10px] text-slate-500 dark:text-zinc-400 font-medium truncate hidden sm:block">
                {currentRestaurant.tagline || 'Système POS & Gestion Restaurant'}
              </p>
            </div>
          </div>

          {/* Right Controls: Sombre/Clair, Format Switcher, Anas Administrateur, Lock */}
          <div className="flex items-center space-x-1.5 sm:space-x-2 shrink-0">
            {lowStockItems.length > 0 && (
              <button
                onClick={() => requestTabAccess('stock')}
                className="hidden xl:flex items-center gap-1 text-[11px] bg-red-100 border border-red-300 text-red-700 dark:bg-red-500/10 dark:border-red-500/30 dark:text-red-400 px-2 py-1 rounded-lg hover:bg-red-200 transition-all font-semibold"
                title="Alerte Stock Bas"
              >
                <AlertTriangle className="w-3.5 h-3.5 animate-bounce text-red-600 dark:text-red-400" />
                <span>{lowStockItems.length} Stock Bas</span>
              </button>
            )}

            {/* Menu Management Button */}
            <button
              onClick={() => setIsMenuManagementOpen(true)}
              className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500/15 border border-amber-500/30 text-amber-800 hover:bg-amber-500/25 dark:bg-yellow-400/10 dark:border-yellow-400/30 dark:text-yellow-400 dark:hover:bg-yellow-400/20 transition-all shadow-xs"
              title="Modifier la Carte du Menu ou Importer un Fichier"
            >
              <Utensils className="w-3.5 h-3.5 text-amber-600 dark:text-yellow-400" />
              <span className="hidden sm:inline font-bold text-[10px] sm:text-[11px] uppercase tracking-wider">
                Menu
              </span>
            </button>

            {/* Public QR Code Menu Button */}
            <button
              onClick={() => openQrModal(null)}
              className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-400 dark:hover:bg-emerald-500/20 transition-all shadow-xs"
              title="Générer le QR Code du Menu Public (/menu)"
            >
              <QrCode className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span className="hidden md:inline font-bold text-[10px] sm:text-[11px] uppercase tracking-wider">
                QR Menu
              </span>
            </button>

            {/* Déconnexion / Log Out Button (Placed to the Left of Sombre) */}
            <button
              onClick={logout}
              className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-bold bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 dark:bg-red-500/10 dark:border-red-500/30 dark:text-red-400 dark:hover:bg-red-500/20 transition-all shadow-xs"
              title="Déconnexion du Système"
            >
              <LogOut className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
              <span className="font-bold text-[10px] sm:text-[11px] uppercase tracking-wider">
                Déconnexion
              </span>
            </button>

            {/* Sound Notifications Toggle */}
            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={soundEnabled}
              className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-all shadow-xs ${
                soundEnabled
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-400 dark:hover:bg-emerald-500/20'
                  : 'bg-slate-100 border-slate-300 text-slate-600 hover:bg-slate-200 dark:bg-zinc-800 dark:border-zinc-700/80 dark:text-zinc-400 dark:hover:bg-zinc-700/80'
              }`}
              title={soundEnabled ? 'Désactiver la notification sonore des nouvelles commandes' : 'Activer la notification sonore des nouvelles commandes'}
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-500 dark:text-zinc-400" />
              )}
              <span className="hidden lg:inline font-bold text-[10px] sm:text-[11px] uppercase tracking-wider">
                {soundEnabled ? 'Son' : 'Muet'}
              </span>
            </button>

            {/* Sombre / Clair Toggle */}
            <button
              onClick={() => setThemeMode(themeMode === 'light' ? 'dark' : 'light')}
              className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 border border-slate-300 text-slate-800 hover:bg-slate-200 dark:bg-zinc-800 dark:border-zinc-700/80 dark:text-yellow-400 dark:hover:bg-zinc-700/80 transition-all shadow-xs"
              title={themeMode === 'light' ? 'Activer Mode Sombre' : 'Activer Mode Clair'}
            >
              {themeMode === 'light' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-500" />
                  <span className="font-bold text-[10px] sm:text-[11px] uppercase tracking-wider text-amber-700">Clair</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-yellow-400" />
                  <span className="font-bold text-[10px] sm:text-[11px] uppercase tracking-wider text-yellow-400">Sombre</span>
                </>
              )}
            </button>

            {/* Device & Form Switcher Dropdown Button */}
            <div className="relative">
              <button
                onClick={() => setIsQuickFormatDropdownOpen(!isQuickFormatDropdownOpen)}
                className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 border border-slate-300 text-slate-800 hover:bg-slate-200 dark:bg-zinc-800 dark:border-zinc-700/80 dark:text-yellow-400 dark:hover:bg-zinc-700/80 transition-all shadow-xs"
                title="Changer le Format de l'Appareil (Auto, Mobile, Tablette, PC, Kiosk)"
              >
                <DeviceIcon className="w-3.5 h-3.5 text-amber-600 dark:text-yellow-400" />
                <span className="font-bold uppercase tracking-wider text-[10px] sm:text-[11px]">
                  {getDeviceLabel()}
                </span>
                <ChevronDown className="w-3 h-3 text-slate-500 dark:text-zinc-400" />
              </button>

              {/* Quick Format Dropdown Menu */}
              {isQuickFormatDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-2 z-50 space-y-1">
                  <div className="px-2 py-1 text-[10px] font-bold text-slate-400 dark:text-zinc-400 uppercase tracking-wider border-b border-slate-100 dark:border-zinc-800 pb-1.5 flex items-center justify-between">
                    <span>Format d'Écran</span>
                    <button
                      onClick={() => {
                        setIsQuickFormatDropdownOpen(false);
                        requestSettingsAccess();
                      }}
                      className="text-amber-600 dark:text-yellow-400 hover:underline"
                    >
                      Détails
                    </button>
                  </div>
                  {formatOptions.map(option => {
                    const Icon = option.icon;
                    const isSelected = deviceMode === option.id;
                    return (
                      <button
                        key={option.id}
                        onClick={() => {
                          setDeviceMode(option.id);
                          setIsQuickFormatDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                          isSelected
                            ? 'bg-amber-500 text-slate-950 dark:bg-yellow-400 dark:text-zinc-950 font-bold'
                            : 'text-slate-700 hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-zinc-800'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Icon className="w-3.5 h-3.5" />
                          <span>{option.label}</span>
                        </div>
                        {isSelected && <span className="text-[10px] font-black">✓</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Anas Administrateur Profile */}
            {currentUser && (
              <div
                className="flex items-center space-x-1.5 sm:space-x-2 pl-1.5 sm:pl-2 border-l border-slate-200 dark:border-zinc-800 cursor-pointer"
                onClick={() => requestSettingsAccess()}
                title="Profil Utilisateur"
              >
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-amber-500/50 dark:border-yellow-400/50 object-cover shrink-0"
                />
                <div className="text-left">
                  <div className="text-[11px] sm:text-xs font-bold text-slate-900 dark:text-zinc-200 leading-none truncate max-w-[90px] sm:max-w-[140px]">
                    {currentUser.name}
                  </div>
                  <div className="text-[9px] sm:text-[10px] font-bold text-amber-700 dark:text-yellow-400 uppercase tracking-wider mt-0.5 flex items-center gap-1">
                    <span className="truncate max-w-[80px] sm:max-w-[120px]">
                      {currentUser.role === 'admin' ? 'Administrateur' : currentUser.role === 'kitchen' ? 'Chef Cuisine' : currentUser.role === 'cashier' ? 'Caissier' : 'Serveur'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Logout / Lock Button */}
            <button
              onClick={logout}
              className="p-1.5 sm:p-2 text-slate-500 hover:text-amber-600 hover:bg-slate-100 dark:text-zinc-400 dark:hover:text-yellow-400 dark:hover:bg-zinc-800 rounded-lg transition-colors shrink-0"
              title="Verrouiller / Se déconnecter du compte"
            >
              <Lock className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Responsive Navigation Ribbon (All Screens & Devices, Zero Horizontal Scroll) */}
      <div className="w-full max-w-7xl mx-auto px-2 sm:px-4 lg:px-6 pb-2 pt-1 border-t border-slate-100 dark:border-zinc-800/80">
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-1 sm:gap-1.5 w-full">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => requestTabAccess(item.id as any)}
                className={`flex items-center justify-center space-x-1.5 px-2 py-2 rounded-xl text-xs font-bold transition-all duration-150 relative w-full text-center ${
                  isActive
                    ? 'bg-amber-500 text-slate-950 shadow-md dark:bg-yellow-400 dark:text-zinc-950 scale-[1.01]'
                    : item.highlight
                    ? 'bg-amber-100/90 text-amber-900 border border-amber-300 dark:bg-yellow-400/10 dark:text-yellow-400 dark:border-yellow-400/20 hover:bg-amber-200/90'
                    : 'bg-slate-100/80 text-slate-700 hover:bg-slate-200 dark:bg-zinc-800/80 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white border border-slate-200/60 dark:border-zinc-700/50'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-slate-950' : item.highlight ? 'text-amber-700 dark:text-yellow-400' : 'text-slate-500 dark:text-zinc-400'}`} />
                <span className="truncate leading-tight text-[11px] sm:text-xs">
                  {item.label}
                </span>

                {item.badge !== undefined && (
                  <span className={`px-1.5 py-0.2 text-[9px] rounded font-extrabold shrink-0 ${
                    isActive ? 'bg-slate-950 text-amber-400 dark:bg-zinc-950 dark:text-yellow-400' : 'bg-amber-500 text-slate-950 dark:bg-yellow-400 dark:text-zinc-950'
                  }`}>
                    {item.badge}
                  </span>
                )}

                {item.alert && (
                  <span className="relative flex h-2 w-2 ml-0.5 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};

