import React, { useState, useEffect } from 'react';
import { useRestaurant } from '../context/RestaurantContext';
import { RestaurantAccount, StaffUser } from '../types';
import { normalizeRestaurantName, isRestaurantNameTaken } from '../utils/userUtils';
import {
  ShieldCheck,
  Mail,
  PlusCircle,
  Phone,
  MapPin,
  Coins,
  Store,
  ArrowRight,
  LogIn,
  HelpCircle,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Sparkles,
  Shield,
  Clock,
  XCircle,
  Check,
  X,
  Trash2,
  RefreshCw,
  Eye,
  EyeOff,
  Loader2
} from 'lucide-react';

function formatRegistrationDate(dateStr?: string): string {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return dateStr;
  }
}

export const LoginModal: React.FC = () => {
  const {
    registeredRestaurants,
    loginRestaurant,
    registerRestaurant,
    approveRestaurantAccount,
    rejectRestaurantAccount,
    deleteRestaurantAccount,
    resetAllEstablishments,
    refreshAccounts,
    resetRestaurantPassword
  } = useRestaurant();

  // Auth Modes: 'login' | 'admin' | 'register' | 'pending_notice' | 'forgot_password'
  const [authMode, setAuthMode] = useState<'login' | 'admin' | 'register' | 'pending_notice' | 'forgot_password'>('login');

  // Login Form State
  const [loginIdentifier, setLoginIdentifier] = useState<string>('');
  const [loginPin, setLoginPin] = useState<string>('');
  const [loginError, setLoginError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Register Form State
  const [regName, setRegName] = useState<string>('');
  const [regEmail, setRegEmail] = useState<string>('');
  const [regPhone, setRegPhone] = useState<string>('');
  const [regAddress, setRegAddress] = useState<string>('');
  const [regCurrency, setRegCurrency] = useState<string>('DH');
  const [regTagline, setRegTagline] = useState<string>('Café & Restaurant Lounge');
  const [regPin, setRegPin] = useState<string>('');
  const [regBrandColor, setRegBrandColor] = useState<'yellow' | 'emerald' | 'blue' | 'purple'>('yellow');
  const [regError, setRegError] = useState<string>('');
  const [submittedRestaurantName, setSubmittedRestaurantName] = useState<string>('');

  // Admin Space State (Admin PIN: 121107)
  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(false);
  const [adminPinInput, setAdminPinInput] = useState<string>('');
  const [adminPinError, setAdminPinError] = useState<string>('');
  const [adminFilter, setAdminFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [adminActionMsg, setAdminActionMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState<string>('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // In-app interactive confirmation modal for hard reset
  const [showResetAllModal, setShowResetAllModal] = useState(false);
  const [isResettingAll, setIsResettingAll] = useState(false);

  // Auto-sync accounts from server every 2 seconds
  useEffect(() => {
    refreshAccounts();
    const interval = setInterval(() => {
      refreshAccounts();
    }, 2000);
    return () => clearInterval(interval);
  }, [refreshAccounts]);

  // When admin unlocks, auto-refresh accounts
  useEffect(() => {
    if (isAdminUnlocked) {
      refreshAccounts();
    }
  }, [isAdminUnlocked, refreshAccounts]);

  // Forgot / Reset Password Form State
  const [resetIdentifier, setResetIdentifier] = useState<string>('');
  const [resetNewPassword, setResetNewPassword] = useState<string>('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState<string>('');
  const [resetError, setResetError] = useState<string>('');
  const [resetSuccess, setResetSuccess] = useState<string>('');

  const handleNumClick = (val: string) => {
    if (authMode === 'login') {
      if (loginPin.length < 10) {
        setLoginPin(prev => prev + val);
        setLoginError('');
      }
    } else if (authMode === 'admin' && !isAdminUnlocked) {
      if (adminPinInput.length < 10) {
        setAdminPinInput(prev => prev + val);
        setAdminPinError('');
      }
    }
  };

  const handleDeletePin = () => {
    if (authMode === 'login') {
      setLoginPin(prev => prev.slice(0, -1));
    } else if (authMode === 'admin' && !isAdminUnlocked) {
      setAdminPinInput(prev => prev.slice(0, -1));
    }
  };

  const handleClearPin = () => {
    if (authMode === 'login') {
      setLoginPin('');
      setLoginError('');
    } else if (authMode === 'admin' && !isAdminUnlocked) {
      setAdminPinInput('');
      setAdminPinError('');
    }
  };

  const handleLoginSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoginError('');

    const cleanInput = loginIdentifier.trim();
    const cleanPin = loginPin.trim();

    if (!cleanInput) {
      setLoginError("Veuillez renseigner le nom de votre établissement ou email.");
      return;
    }
    if (!cleanPin) {
      setLoginError('Veuillez saisir votre mot de passe ou code PIN.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await loginRestaurant(cleanInput, cleanPin);
      if (!result.success) {
        setLoginError(result.error || 'Identifiants incorrects.');
      }
    } catch (err: any) {
      setLoginError(err.message || 'Erreur lors de la connexion.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');

    const cleanName = regName.trim();

    if (!cleanName) {
      setRegError("Veuillez saisir le nom de votre établissement.");
      return;
    }

    if (isRestaurantNameTaken(cleanName, registeredRestaurants)) {
      setRegError(`Le nom "${cleanName}" existe déjà. Veuillez choisir un autre nom pour votre établissement.`);
      return;
    }

    if (!regPin.trim() || regPin.trim().length < 4) {
      setRegError('Le code PIN ou mot de passe doit contenir au moins 4 caractères.');
      return;
    }

    const normalizedSlug = normalizeRestaurantName(cleanName)
      .replace(/[^a-z0-9]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '');
    const generatedSlug = normalizedSlug || `rest_${Date.now()}`;

    setIsSubmitting(true);
    try {
      const result = await registerRestaurant({
        restaurantName: cleanName,
        username: generatedSlug,
        passwordPin: regPin.trim(),
        address: regAddress || 'Marrakech, Maroc',
        phone: regPhone || '06 00 00 00 00',
        email: regEmail || `${generatedSlug}@restaurant.com`,
        currency: regCurrency || 'DH',
        tagline: regTagline || 'Restaurant & Café Lounge',
        receiptFooter: `Merci de votre visite à ${cleanName} ! À très bientôt.`,
        brandColor: regBrandColor
      });

      if (result.success) {
        setSubmittedRestaurantName(cleanName);
        setAuthMode('pending_notice');
        setRegName('');
        setRegPin('');
        setRegEmail('');
        setRegPhone('');
        setRegAddress('');
      } else {
        setRegError(result.error || `Le nom "${cleanName}" existe déjà. Veuillez choisir un autre nom.`);
      }
    } catch (err: any) {
      setRegError(err.message || "Erreur lors de l'enregistrement.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Super Admin PIN check: 121107 (also allows 8426)
  const handleAdminPinSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanPin = adminPinInput.trim();
    if (cleanPin === '121107' || cleanPin === '8426') {
      setIsAdminUnlocked(true);
      setAdminPinError('');
      setAdminPinInput('');
    } else {
      setAdminPinError('Code PIN Administrateur incorrect.');
    }
  };

  const handleApprove = async (restaurant: RestaurantAccount) => {
    try {
      const res = await approveRestaurantAccount(restaurant.id);
      if (res.success) {
        setAdminActionMsg({
          type: 'success',
          text: `"${restaurant.restaurantName}" validé et synchronisé avec succès sur tous vos appareils !`
        });
        await refreshAccounts();
      } else {
        setAdminActionMsg({ type: 'error', text: res.error || "Erreur lors de l'approbation." });
      }
    } catch (err: any) {
      setAdminActionMsg({ type: 'error', text: err.message || "Erreur lors de l'approbation." });
    }
    setTimeout(() => setAdminActionMsg(null), 4000);
  };

  const handleConfirmReject = async (restaurantId: string) => {
    try {
      const res = await rejectRestaurantAccount(restaurantId, rejectReason);
      if (res.success) {
        setAdminActionMsg({
          type: 'success',
          text: `La demande a été refusée.`
        });
        setRejectingId(null);
        setRejectReason('');
        await refreshAccounts();
      } else {
        setAdminActionMsg({ type: 'error', text: res.error || 'Erreur lors du rejet.' });
      }
    } catch (err: any) {
      setAdminActionMsg({ type: 'error', text: err.message || 'Erreur lors du rejet.' });
    }
    setTimeout(() => setAdminActionMsg(null), 4000);
  };

  const handleDelete = async (restaurant: RestaurantAccount) => {
    try {
      const res = await deleteRestaurantAccount(restaurant.id);
      if (res.success) {
        setAdminActionMsg({
          type: 'success',
          text: `Établissement "${restaurant.restaurantName}" supprimé avec succès.`
        });
        await refreshAccounts();
      } else {
        setAdminActionMsg({ type: 'error', text: res.error || 'Erreur lors de la suppression.' });
      }
    } catch (err: any) {
      setAdminActionMsg({ type: 'error', text: err.message || 'Erreur lors de la suppression.' });
    }
    setTimeout(() => setAdminActionMsg(null), 4000);
  };

  const confirmResetAll = async () => {
    setIsResettingAll(true);
    try {
      const res = await resetAllEstablishments();
      if (res.success) {
        setAdminActionMsg({
          type: 'success',
          text: 'Tous les établissements ont été réinitialisés avec succès.'
        });
        await refreshAccounts();
      } else {
        setAdminActionMsg({ type: 'error', text: res.error || 'Erreur lors de la réinitialisation.' });
      }
    } catch (err: any) {
      setAdminActionMsg({ type: 'error', text: err.message || 'Erreur lors de la réinitialisation.' });
    } finally {
      setIsResettingAll(false);
      setShowResetAllModal(false);
    }
    setTimeout(() => setAdminActionMsg(null), 4000);
  };

  const handleDirectConnect = async (restaurant: RestaurantAccount) => {
    setIsSubmitting(true);
    try {
      const res = await loginRestaurant(restaurant.restaurantName, restaurant.passwordPin);
      if (!res.success) {
        setAdminActionMsg({ type: 'error', text: res.error || 'Impossible de se connecter.' });
      }
    } catch (err: any) {
      setAdminActionMsg({ type: 'error', text: err.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await refreshAccounts();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');
    setResetSuccess('');

    if (!resetIdentifier.trim()) {
      setResetError("Veuillez saisir le nom, le téléphone ou l'email.");
      return;
    }
    if (!resetNewPassword.trim() || resetNewPassword.trim().length < 4) {
      setResetError('Le mot de passe doit comporter au moins 4 caractères.');
      return;
    }
    if (resetNewPassword.trim() !== resetConfirmPassword.trim()) {
      setResetError('Les deux mots de passe ne correspondent pas.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await resetRestaurantPassword(resetIdentifier, resetNewPassword.trim());
      if (result.success && result.restaurant) {
        setResetSuccess(`Mot de passe réinitialisé pour "${result.restaurant.restaurantName}" !`);
        setLoginIdentifier(result.restaurant.restaurantName);
        setLoginPin(resetNewPassword.trim());
        setTimeout(() => {
          setAuthMode('login');
          setResetSuccess('');
        }, 1800);
      } else {
        setResetError(result.error || 'Aucun établissement trouvé avec ces informations.');
      }
    } catch (err: any) {
      setResetError(err.message || 'Erreur lors de la réinitialisation.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const pendingRequests = registeredRestaurants.filter(r => r.status === 'pending');
  const approvedRestaurants = registeredRestaurants.filter(r => r.status === 'approved' || !r.status);
  const rejectedRestaurants = registeredRestaurants.filter(r => r.status === 'rejected');

  const filteredRestaurants = registeredRestaurants.filter(r => {
    if (adminFilter === 'pending') return r.status === 'pending';
    if (adminFilter === 'approved') return r.status === 'approved' || !r.status;
    if (adminFilter === 'rejected') return r.status === 'rejected';
    return true;
  });

  const isRegNameTaken = Boolean(
    regName.trim() && isRestaurantNameTaken(regName, registeredRestaurants)
  );

  const selectedLoginRestaurant = registeredRestaurants.find(
    r =>
      (r.restaurantName || '').toLowerCase() === loginIdentifier.trim().toLowerCase() ||
      (r.username || '').toLowerCase() === loginIdentifier.trim().toLowerCase()
  );

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950/90 backdrop-blur-md overflow-y-auto overflow-x-hidden p-2 sm:p-4 md:p-6 flex items-start sm:items-center justify-center select-none min-h-screen">
      
      {/* Main Responsive Card */}
      <div className={`w-full ${authMode === 'admin' && isAdminUnlocked ? 'max-w-3xl' : 'max-w-sm sm:max-w-md'} bg-zinc-900 border border-zinc-800 rounded-2xl sm:rounded-3xl shadow-2xl flex flex-col my-auto max-h-[92vh] sm:max-h-[90vh] overflow-hidden transition-all duration-200`}>
        
        {/* Compact Header Banner */}
        <div className="bg-gradient-to-b from-zinc-800/90 to-zinc-900 px-3 sm:px-4 py-2 sm:py-3 border-b border-zinc-800 text-center shrink-0">
          <div className="flex items-center justify-center gap-2 mb-1.5">
            <div className="relative w-8 h-8 sm:w-10 sm:h-10 shrink-0">
              <div className="absolute inset-0 rounded-xl bg-amber-500/20 blur-sm" />
              <img
                src="/logo.png"
                alt="Logo"
                referrerPolicy="no-referrer"
                className="relative w-full h-full object-cover rounded-xl shadow-md ring-1 ring-amber-400/40 border border-zinc-700"
              />
            </div>
            <div className="text-left">
              <h2 className="text-xs sm:text-sm font-black text-white tracking-tight uppercase leading-tight">
                {authMode === 'login'
                  ? 'Portail Restaurant'
                  : authMode === 'admin'
                  ? 'Espace Administrateur'
                  : authMode === 'register'
                  ? 'Créer un Établissement'
                  : authMode === 'pending_notice'
                  ? 'Demande en Attente'
                  : 'Récupération Accès'}
              </h2>
              <p className="text-[10px] sm:text-[11px] text-amber-400 font-medium leading-none mt-0.5">
                {authMode === 'login'
                  ? 'Caisse enregistreuse & Gestion'
                  : authMode === 'admin'
                  ? 'Espace réservé à la direction'
                  : authMode === 'register'
                  ? 'Création et enregistrement au système'
                  : authMode === 'pending_notice'
                  ? 'En attente de validation du propriétaire'
                  : 'Réinitialisation sécurisée du mot de passe'}
              </p>
            </div>
          </div>

          {/* Top Switch Tabs: "Connexion", "Espace Admin" */}
          <div className="grid grid-cols-2 bg-zinc-950/90 p-0.5 rounded-xl border border-zinc-800/80 max-w-xs mx-auto mt-1 gap-0.5">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setLoginError('');
                setResetError('');
                setResetSuccess('');
              }}
              className={`py-1.5 px-2 rounded-lg text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                authMode === 'login'
                  ? 'bg-amber-500 text-slate-950 dark:bg-yellow-400 dark:text-zinc-950 shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Connexion</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAuthMode('admin');
                setAdminPinError('');
                setAdminActionMsg(null);
                refreshAccounts();
              }}
              className={`py-1.5 px-2 rounded-lg text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center gap-1.5 relative ${
                authMode === 'admin'
                  ? 'bg-amber-500 text-slate-950 dark:bg-yellow-400 dark:text-zinc-950 shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Espace Admin</span>
            </button>
          </div>
        </div>

        {/* Card Body */}
        <div className="p-3 sm:p-4 overflow-y-auto flex-1 flex flex-col overscroll-contain">

          {/* Global In-App Action Toast Message */}
          {adminActionMsg && (
            <div
              className={`mb-3 p-2.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 shadow-md transition-all animate-in fade-in slide-in-from-top-2 duration-200 ${
                adminActionMsg.type === 'success'
                  ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300'
                  : 'bg-rose-500/20 border border-rose-500/40 text-rose-300'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {adminActionMsg.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                )}
                <span className="truncate">{adminActionMsg.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setAdminActionMsg(null)}
                className="text-zinc-400 hover:text-white p-0.5 text-xs font-black shrink-0"
              >
                ✕
              </button>
            </div>
          )}

          {/* ================= 1. LOGIN MODE ================= */}
          {authMode === 'login' && (
            <div className="space-y-2.5 sm:space-y-3">
              
              {/* Restaurant Name / Email */}
              <div>
                <div className="mb-1">
                  <label className="text-[10px] sm:text-[11px] font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1">
                    <Store className="w-3 h-3 text-amber-400" />
                    Nom de l'Établissement ou Email *
                  </label>
                </div>

                <input
                  type="text"
                  value={loginIdentifier}
                  onChange={e => {
                    setLoginIdentifier(e.target.value);
                    setLoginError('');
                  }}
                  placeholder="ex: 6ÈME CAFÉ, Atlas Grill..."
                  autoComplete="username"
                  className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-400 text-zinc-100 text-xs sm:text-sm rounded-xl px-3 py-2 sm:py-2.5 outline-none font-medium transition-all"
                />

                {/* Status Notice if selected is Pending */}
                {selectedLoginRestaurant?.status === 'pending' && (
                  <div className="mt-1.5 p-2 bg-amber-500/10 border border-amber-500/30 rounded-lg flex items-start gap-1.5 text-[11px] text-amber-300">
                    <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">Demande en attente :</span> Cet établissement a bien été enregistré depuis PC/Mobile. Il est en attente d'approbation par le propriétaire.
                    </div>
                  </div>
                )}
              </div>

              {/* Password / PIN Section */}
              <form onSubmit={handleLoginSubmit} className="space-y-2">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[10px] sm:text-[11px] font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1">
                      <Lock className="w-3 h-3 text-amber-400" />
                      Mot de passe / PIN (Masqué) *
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="text-[10px] text-zinc-400 hover:text-amber-400 flex items-center gap-1 font-semibold"
                      >
                        {showPassword ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        <span>{showPassword ? 'Masquer' : 'Afficher'}</span>
                      </button>
                      {loginPin && (
                        <button
                          type="button"
                          onClick={handleClearPin}
                          className="text-[10px] text-amber-400 hover:underline font-semibold"
                        >
                          Effacer
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={loginPin}
                      onChange={e => {
                        setLoginPin(e.target.value);
                        setLoginError('');
                      }}
                      placeholder="••••••••"
                      autoComplete="current-password"
                      className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-400 text-zinc-100 text-sm rounded-xl px-3 py-1.5 sm:py-2 outline-none font-mono tracking-widest"
                    />
                  </div>

                  {/* Dual Action Links */}
                  <div className="flex items-center justify-between px-0.5 pt-1.5 pb-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('register');
                        setRegError('');
                      }}
                      className="text-[11px] sm:text-xs text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1 hover:underline transition-all active:scale-95"
                    >
                      <PlusCircle className="w-3.5 h-3.5 text-amber-400" />
                      <span>Créer un établissement</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setResetIdentifier(loginIdentifier);
                        setAuthMode('forgot_password');
                        setResetError('');
                        setResetSuccess('');
                      }}
                      className="text-[11px] sm:text-xs text-zinc-400 hover:text-amber-400 font-medium flex items-center gap-1 hover:underline transition-all"
                    >
                      <HelpCircle className="w-3 h-3" />
                      <span>Mot de passe oublié ?</span>
                    </button>
                  </div>

                  {/* PIN Dots Indicator */}
                  <div className="bg-zinc-950 border border-zinc-800/80 rounded-lg p-1.5 flex items-center justify-center space-x-2 my-1">
                    {[0, 1, 2, 3].map(idx => (
                      <div
                        key={idx}
                        className={`w-6 h-7 sm:w-7 sm:h-8 rounded-md border flex items-center justify-center text-sm font-bold transition-all ${
                          loginPin.length > idx
                            ? 'border-amber-400 bg-amber-400/20 text-amber-300'
                            : 'border-zinc-800 bg-zinc-900 text-zinc-600'
                        }`}
                      >
                        {loginPin.length > idx ? '●' : ''}
                      </div>
                    ))}
                  </div>
                </div>

                {loginError && (
                  <div className="text-[11px] text-red-400 font-bold text-center bg-red-500/10 border border-red-500/30 rounded-lg p-2 flex items-center justify-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                    <span>{loginError}</span>
                  </div>
                )}

                {/* Compact Numeric Keypad */}
                <div className="grid grid-cols-3 gap-1 max-w-[210px] mx-auto py-0.5">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleNumClick(num)}
                      className="h-8 sm:h-9 bg-zinc-800 hover:bg-amber-400/20 active:bg-amber-400 text-zinc-100 hover:text-amber-300 font-bold text-sm sm:text-base rounded-lg border border-zinc-700 transition-all touch-manipulation"
                    >
                      {num}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleClearPin}
                    className="h-8 sm:h-9 bg-zinc-950 hover:bg-zinc-800 text-zinc-400 font-bold text-[10px] rounded-lg border border-zinc-800 touch-manipulation"
                  >
                    C
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNumClick('0')}
                    className="h-8 sm:h-9 bg-zinc-800 hover:bg-amber-400/20 text-zinc-100 font-bold text-sm sm:text-base rounded-lg border border-zinc-700 touch-manipulation"
                  >
                    0
                  </button>
                  <button
                    type="button"
                    onClick={handleDeletePin}
                    className="h-8 sm:h-9 bg-zinc-950 hover:bg-zinc-800 text-zinc-400 font-bold text-xs rounded-lg border border-zinc-800 touch-manipulation"
                  >
                    ⌫
                  </button>
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 sm:py-3 bg-amber-500 hover:bg-amber-400 dark:bg-yellow-400 dark:hover:bg-yellow-300 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all flex items-center justify-center space-x-1.5 active:scale-[0.99] disabled:opacity-50 min-h-[38px] sm:min-h-[42px]"
                >
                  <ShieldCheck className="w-4 h-4 text-slate-950" />
                  <span>{isSubmitting ? 'Connexion...' : "Accéder à l'Établissement"}</span>
                </button>
              </form>
            </div>
          )}

          {/* ================= 2. PENDING NOTICE MODE ================= */}
          {authMode === 'pending_notice' && (
            <div className="space-y-3 text-center py-1">
              <div className="w-12 h-12 bg-amber-500/20 border-2 border-amber-400 rounded-full flex items-center justify-center mx-auto text-amber-400 shadow-lg animate-pulse">
                <Clock className="w-6 h-6 text-amber-400" />
              </div>

              <div className="space-y-1.5">
                <span className="inline-block px-2.5 py-0.5 bg-amber-500/20 border border-amber-400/30 rounded-full text-[10px] font-bold text-amber-300 uppercase tracking-wider">
                  Demande Enregistrée
                </span>
                <h3 className="text-base font-black text-white">
                  "{submittedRestaurantName}"
                </h3>
                
                <div className="bg-zinc-950 border border-amber-500/30 rounded-xl p-3 text-left space-y-2 shadow-inner">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-white">Demande enregistrée dans la Base de Données !</p>
                      <p className="text-[11px] text-zinc-300 mt-0.5 leading-relaxed">
                        Votre demande de création d'établissement a bien été sauvegardée dans la base de données. Elle est synchronisée en direct sur <strong className="text-amber-400 font-semibold">PC, Mobile et Laptop</strong> et prête à être validée dans l'Espace Admin.
                      </p>
                    </div>
                  </div>
                  
                  <div className="border-t border-zinc-800 pt-1.5 flex items-center gap-1.5 text-[10px] text-zinc-400">
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>Le propriétaire peut approuver la demande dans l'Espace Admin.</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('admin');
                    setAdminFilter('pending');
                  }}
                  className="flex-1 py-2 bg-zinc-800 hover:bg-zinc-700 text-amber-400 font-bold text-xs uppercase rounded-xl transition-all flex items-center justify-center gap-1"
                >
                  <Shield className="w-3.5 h-3.5 text-amber-400" />
                  <span>Espace Admin</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setLoginIdentifier(submittedRestaurantName);
                  }}
                  className="flex-1 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl shadow transition-all flex items-center justify-center space-x-1"
                >
                  <LogIn className="w-3.5 h-3.5 text-slate-950" />
                  <span>Connexion</span>
                </button>
              </div>
            </div>
          )}

          {/* ================= 4. REGISTER MODE ================= */}
          {authMode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-2 sm:space-y-2.5">
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-2 text-[11px] text-amber-300 flex items-start gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <p>
                  Soumettez les informations de votre établissement. Il sera visible immédiatement sur tous les appareils (PC & Mobile).
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[46vh] sm:max-h-[50vh] overflow-y-auto pr-1">
                {/* Restaurant Name */}
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-0.5">
                    <label className="text-[10px] sm:text-[11px] font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1">
                      <Store className="w-3 h-3 text-amber-400" />
                      Nom de l'Établissement *
                    </label>
                    {isRegNameTaken && (
                      <span className="text-[9px] font-bold text-red-400 animate-pulse">
                        ⚠️ Ce nom est déjà utilisé - veuillez en choisir un autre
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={e => {
                      setRegName(e.target.value);
                      setRegError('');
                    }}
                    placeholder="ex: Le Palais Gourmand, Café Atlas..."
                    className={`w-full bg-zinc-950 border text-zinc-100 text-xs rounded-lg px-2.5 py-1.5 sm:py-2 outline-none font-medium ${
                      isRegNameTaken
                        ? 'border-red-500 focus:border-red-400'
                        : 'border-zinc-700 focus:border-amber-400'
                    }`}
                  />
                </div>

                {/* Password / PIN Input */}
                <div className="sm:col-span-2">
                  <label className="block text-[10px] sm:text-[11px] font-bold text-zinc-300 uppercase tracking-wider mb-0.5 flex items-center gap-1">
                    <Lock className="w-3 h-3 text-amber-400" />
                    Mot de passe / Code PIN (Masqué) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={regPin}
                    onChange={e => setRegPin(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-400 text-zinc-100 text-xs rounded-lg px-2.5 py-1.5 sm:py-2 outline-none font-mono tracking-widest"
                  />
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-[10px] font-bold text-zinc-300 uppercase tracking-wider mb-0.5 flex items-center gap-1">
                    <Phone className="w-3 h-3 text-amber-400" />
                    Téléphone *
                  </label>
                  <input
                    type="text"
                    required
                    value={regPhone}
                    onChange={e => setRegPhone(e.target.value)}
                    placeholder="06 12 34 56 78"
                    className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-400 text-zinc-100 text-xs rounded-lg px-2.5 py-1.5 outline-none font-medium"
                  />
                </div>

                {/* Currency */}
                <div>
                  <label className="block text-[10px] font-bold text-zinc-300 uppercase tracking-wider mb-0.5 flex items-center gap-1">
                    <Coins className="w-3 h-3 text-amber-400" />
                    Devise
                  </label>
                  <select
                    value={regCurrency}
                    onChange={e => setRegCurrency(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-400 text-zinc-100 text-xs rounded-lg px-2.5 py-1.5 outline-none font-bold"
                  >
                    <option value="DH">Dirham Marocain (DH)</option>
                    <option value="MAD">MAD</option>
                    <option value="€">Euro (€)</option>
                    <option value="$">Dollar ($)</option>
                    <option value="FCFA">FCFA</option>
                  </select>
                </div>

                {/* Email */}
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold text-zinc-300 uppercase tracking-wider mb-0.5 flex items-center gap-1">
                    <Mail className="w-3 h-3 text-amber-400" />
                    Email
                  </label>
                  <input
                    type="email"
                    value={regEmail}
                    onChange={e => setRegEmail(e.target.value)}
                    placeholder="contact@monrestaurant.com"
                    className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-400 text-zinc-100 text-xs rounded-lg px-2.5 py-1.5 outline-none font-medium"
                  />
                </div>

                {/* Address */}
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-bold text-zinc-300 uppercase tracking-wider mb-0.5 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-amber-400" />
                    Adresse / Ville
                  </label>
                  <input
                    type="text"
                    value={regAddress}
                    onChange={e => setRegAddress(e.target.value)}
                    placeholder="ex: Marrakech, Maroc"
                    className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-400 text-zinc-100 text-xs rounded-lg px-2.5 py-1.5 outline-none font-medium"
                  />
                </div>
              </div>

              {regError && (
                <div className="text-[11px] text-red-400 font-bold text-center bg-red-500/10 border border-red-500/30 rounded-lg p-1.5 flex items-center justify-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                  <span>{regError}</span>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className="py-2 px-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs uppercase rounded-xl transition-all"
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 dark:bg-yellow-400 dark:hover:bg-yellow-300 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl shadow transition-all flex items-center justify-center space-x-1.5 disabled:opacity-50"
                >
                  <PlusCircle className="w-3.5 h-3.5 text-slate-950" />
                  <span>{isSubmitting ? 'Envoi...' : 'Envoyer la Demande'}</span>
                </button>
              </div>
            </form>
          )}

          {/* ================= 5. ESPACE ADMIN (PIN: 121107) ================= */}
          {authMode === 'admin' && (
            <div className="space-y-2.5">
              {!isAdminUnlocked ? (
                /* Admin PIN Unlock Screen */
                <form onSubmit={handleAdminPinSubmit} className="space-y-2.5 max-w-xs mx-auto text-center py-1">
                  <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-2.5 text-center space-y-1">
                    <Shield className="w-7 h-7 text-amber-400 mx-auto" />
                    <h3 className="text-xs sm:text-sm font-bold text-white">Espace Propriétaire / Super Admin</h3>
                    <p className="text-[10px] text-zinc-300">
                      Entrez votre code secret Administrateur pour continuer :
                    </p>
                  </div>

                  <div>
                    <input
                      type="password"
                      autoFocus
                      value={adminPinInput}
                      onChange={e => {
                        setAdminPinInput(e.target.value);
                        setAdminPinError('');
                      }}
                      placeholder="••••••"
                      className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-400 text-zinc-100 text-center text-base rounded-xl px-3 py-1.5 outline-none font-mono tracking-widest"
                    />
                  </div>

                  {adminPinError && (
                    <div className="text-[10px] text-red-400 font-bold bg-red-500/10 border border-red-500/30 rounded-lg p-1.5 flex items-center justify-center gap-1">
                      <AlertTriangle className="w-3 h-3 text-red-400 shrink-0" />
                      <span>{adminPinError}</span>
                    </div>
                  )}

                  {/* Keypad */}
                  <div className="grid grid-cols-3 gap-1 max-w-[190px] mx-auto py-0.5">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => handleNumClick(num)}
                        className="h-8 bg-zinc-800 hover:bg-amber-400/20 text-zinc-100 font-bold text-sm rounded-lg border border-zinc-700 transition-all touch-manipulation"
                      >
                        {num}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={handleClearPin}
                      className="h-8 bg-zinc-950 text-zinc-400 font-bold text-[10px] rounded-lg border border-zinc-800 touch-manipulation"
                    >
                      C
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNumClick('0')}
                      className="h-8 bg-zinc-800 text-zinc-100 font-bold text-sm rounded-lg border border-zinc-700 touch-manipulation"
                    >
                      0
                    </button>
                    <button
                      type="button"
                      onClick={handleDeletePin}
                      className="h-8 bg-zinc-950 text-zinc-400 font-bold text-xs rounded-lg border border-zinc-800 touch-manipulation"
                    >
                      ⌫
                    </button>
                  </div>

                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setAuthMode('login')}
                      className="py-2 px-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs uppercase rounded-xl"
                    >
                      Retour
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-2 bg-amber-500 hover:bg-amber-400 dark:bg-yellow-400 dark:hover:bg-yellow-300 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl shadow transition-all flex items-center justify-center space-x-1.5"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-slate-950" />
                      <span>Déverrouiller</span>
                    </button>
                  </div>
                </form>
              ) : (
                /* Unlocked Admin Dashboard */
                <div className="space-y-2.5">
                  {/* Dashboard Bar */}
                  <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-2">
                    <div className="flex items-center gap-1.5">
                      <div className="w-7 h-7 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-400">
                        <Shield className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <h3 className="text-xs font-black text-white">Gestion des Établissements</h3>
                        <p className="text-[9px] text-zinc-400">Administration & Validation</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setShowResetAllModal(true)}
                        className="py-1 px-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 text-[10px] sm:text-[11px] font-bold flex items-center gap-1 transition-all"
                        title="Réinitialiser tous les établissements (remise à zéro complète)"
                      >
                        <Trash2 className="w-3 h-3 text-rose-400" />
                        <span>Réinitialiser tout</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleManualRefresh}
                        className={`p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs transition-all ${
                          isRefreshing ? 'animate-spin' : ''
                        }`}
                        title="Actualiser"
                      >
                        <RefreshCw className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsAdminUnlocked(false)}
                        className="py-1 px-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white text-[11px] font-semibold"
                      >
                        Verrouiller
                      </button>
                    </div>
                  </div>

                  {/* Live Database Sync Indicator */}
                  <div className="bg-zinc-950/80 border border-emerald-500/30 rounded-xl p-2 flex items-center justify-between gap-2 shadow-inner">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-white leading-tight truncate">
                          Cloud Database Connectée (Firebase Firestore)
                        </p>
                        <p className="text-[9px] text-zinc-400 leading-tight truncate">
                          Synchronisation temps réel : PC 💻 • Mobile 📱 • Tablette 📲 • Laptop 💻
                        </p>
                      </div>
                    </div>
                    <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shrink-0">
                      Cloud DB Live
                    </span>
                  </div>

                  {/* Summary Metric Badges */}
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAdminFilter('pending')}
                      className={`p-2 rounded-xl border text-left transition-all ${
                        adminFilter === 'pending'
                          ? 'bg-amber-500/20 border-amber-400 ring-1 ring-amber-400'
                          : 'bg-zinc-950/60 border-zinc-800'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-bold text-amber-400 uppercase">
                        <span>Demandes</span>
                        <Clock className="w-3 h-3" />
                      </div>
                      <p className="text-lg font-black text-white leading-tight mt-0.5">{pendingRequests.length}</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAdminFilter('approved')}
                      className={`p-2 rounded-xl border text-left transition-all ${
                        adminFilter === 'approved'
                          ? 'bg-emerald-500/20 border-emerald-400 ring-1 ring-emerald-400'
                          : 'bg-zinc-950/60 border-zinc-800'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-bold text-emerald-400 uppercase">
                        <span>Actifs</span>
                        <CheckCircle2 className="w-3 h-3" />
                      </div>
                      <p className="text-lg font-black text-white leading-tight mt-0.5">{approvedRestaurants.length}</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAdminFilter('rejected')}
                      className={`p-2 rounded-xl border text-left transition-all ${
                        adminFilter === 'rejected'
                          ? 'bg-red-500/20 border-red-400 ring-1 ring-red-400'
                          : 'bg-zinc-950/60 border-zinc-800'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-bold text-red-400 uppercase">
                        <span>Refusés</span>
                        <XCircle className="w-3 h-3" />
                      </div>
                      <p className="text-lg font-black text-white leading-tight mt-0.5">{rejectedRestaurants.length}</p>
                    </button>
                  </div>

                  {/* Toast */}
                  {adminActionMsg && (
                    <div
                      className={`p-2 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
                        adminActionMsg.type === 'success'
                          ? 'bg-emerald-500/20 border border-emerald-500/30 text-emerald-300'
                          : 'bg-red-500/20 border border-red-500/30 text-red-300'
                      }`}
                    >
                      {adminActionMsg.type === 'success' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                      )}
                      <span>{adminActionMsg.text}</span>
                    </div>
                  )}

                  {/* Filter Pills */}
                  <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                    {[
                      { id: 'pending', label: `En Attente (${pendingRequests.length})` },
                      { id: 'approved', label: `Actifs (${approvedRestaurants.length})` },
                      { id: 'rejected', label: `Refusés (${rejectedRestaurants.length})` },
                      { id: 'all', label: `Tous (${registeredRestaurants.length})` }
                    ].map(tab => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setAdminFilter(tab.id as any)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold whitespace-nowrap transition-all ${
                          adminFilter === tab.id
                            ? 'bg-amber-500 text-slate-950 dark:bg-yellow-400 dark:text-zinc-950 shadow-sm'
                            : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Scrollable list bounded inside card */}
                  <div className="space-y-1.5 max-h-[38vh] sm:max-h-[42vh] overflow-y-auto pr-1">
                    {filteredRestaurants.length === 0 ? (
                      <div className="text-center py-6 bg-zinc-950/60 border border-zinc-800/80 rounded-xl p-4 space-y-2">
                        <Store className="w-8 h-8 text-amber-400/60 mx-auto" />
                        <div>
                          <p className="text-xs font-bold text-zinc-200">
                            {adminFilter === 'pending'
                              ? 'Aucune demande en attente pour le moment.'
                              : adminFilter === 'rejected'
                              ? 'Aucun établissement refusé.'
                              : 'Aucun établissement dans cette catégorie.'}
                          </p>
                          <p className="text-[10px] text-zinc-400 mt-0.5">
                            {adminFilter === 'pending'
                              ? 'Toutes les demandes ont été traitées. Vous pouvez consulter les établissements actifs ci-dessous.'
                              : 'Vous pouvez créer un nouvel établissement ou consulter les autres listes.'}
                          </p>
                        </div>
                        <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
                          {adminFilter !== 'approved' && approvedRestaurants.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setAdminFilter('approved')}
                              className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 text-emerald-400 font-bold text-[11px] rounded-lg border border-zinc-700"
                            >
                              Voir les Actifs ({approvedRestaurants.length})
                            </button>
                          )}
                          {adminFilter !== 'all' && (
                            <button
                              type="button"
                              onClick={() => setAdminFilter('all')}
                              className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-[11px] rounded-lg border border-zinc-700"
                            >
                              Voir Tous ({registeredRestaurants.length})
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setAuthMode('register')}
                            className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] rounded-lg shadow"
                          >
                            + Nouveau Établissement
                          </button>
                        </div>
                      </div>
                    ) : (
                      filteredRestaurants.map((restaurant, index) => {
                        const isPending = restaurant.status === 'pending';
                        const isApproved = restaurant.status === 'approved' || !restaurant.status;
                        const isRejected = restaurant.status === 'rejected';
                        const isThisRejecting = rejectingId === restaurant.id;

                        return (
                          <div
                            key={`admin-${restaurant.id || restaurant.username || 'est'}-${index}`}
                            className={`p-2.5 rounded-xl border transition-all ${
                              isPending
                                ? 'bg-amber-500/5 border-amber-500/30'
                                : isApproved
                                ? 'bg-zinc-950 border-zinc-800'
                                : 'bg-red-500/5 border-red-500/20'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0 space-y-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <h4 className="text-xs sm:text-sm font-black text-white truncate">
                                    {restaurant.restaurantName}
                                  </h4>
                                  {isPending && (
                                    <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-amber-400/20 text-amber-300 border border-amber-400/30 flex items-center gap-1">
                                      <Clock className="w-2.5 h-2.5" />
                                      <span>En attente</span>
                                    </span>
                                  )}
                                  {isApproved && (
                                    <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-emerald-400/20 text-emerald-300 border border-emerald-400/30 flex items-center gap-1">
                                      <CheckCircle2 className="w-2.5 h-2.5" />
                                      <span>Actif</span>
                                    </span>
                                  )}
                                  {isRejected && (
                                    <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-red-400/20 text-red-300 border border-red-400/30 flex items-center gap-1">
                                      <XCircle className="w-2.5 h-2.5" />
                                      <span>Refusé</span>
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 text-[10px] text-zinc-300 flex-wrap">
                                  {restaurant.email && (
                                    <span className="text-amber-300/90 font-medium">✉️ {restaurant.email}</span>
                                  )}
                                  {restaurant.phone && <span>📞 {restaurant.phone}</span>}
                                  {restaurant.currency && <span>Devise: {restaurant.currency}</span>}
                                </div>
                                <div className="flex items-center gap-2 text-[9px] text-zinc-400 flex-wrap">
                                  {(restaurant.submittedAt || restaurant.createdAt) && (
                                    <span className="text-amber-400 font-medium flex items-center gap-1">
                                      <Clock className="w-2.5 h-2.5 text-amber-400" />
                                      <span>Soumis le : {formatRegistrationDate(restaurant.submittedAt || restaurant.createdAt)}</span>
                                    </span>
                                  )}
                                  <span className="text-zinc-500 font-mono">ID: {restaurant.id}</span>
                                </div>
                              </div>

                              {/* Action buttons */}
                              <div className="flex items-center gap-1 shrink-0">
                                {isPending ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleApprove(restaurant)}
                                      className="px-2 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] rounded-lg shadow transition-all flex items-center gap-1"
                                    >
                                      <Check className="w-3 h-3 text-slate-950" />
                                      <span>Accepter</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setRejectingId(isThisRejecting ? null : restaurant.id);
                                        setRejectReason('');
                                      }}
                                      className="px-1.5 py-1 bg-red-500/20 text-red-300 font-bold text-[11px] rounded-lg border border-red-500/30 hover:bg-red-500/30"
                                    >
                                      Refuser
                                    </button>
                                  </>
                                ) : isApproved ? (
                                  <button
                                    type="button"
                                    onClick={() => handleDirectConnect(restaurant)}
                                    disabled={isSubmitting}
                                    className="px-2 py-1 bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 font-bold text-[11px] rounded-lg border border-amber-500/30 transition-all flex items-center gap-1"
                                  >
                                    <LogIn className="w-3 h-3" />
                                    <span>Connecter</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleApprove(restaurant)}
                                    className="px-2 py-1 bg-zinc-800 hover:bg-emerald-500/20 text-emerald-400 font-bold text-[11px] rounded-lg border border-zinc-700"
                                  >
                                    Réactiver
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => handleDelete(restaurant)}
                                  className="p-1.5 text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                                  title="Supprimer définitivement cet établissement"
                                >
                                  <Trash2 className="w-3.5 h-3.5 text-rose-500 hover:text-rose-400" />
                                </button>
                              </div>
                            </div>

                            {/* Inline Reject Form */}
                            {isThisRejecting && (
                              <div className="mt-2 pt-2 border-t border-zinc-800 flex gap-1.5">
                                <input
                                  type="text"
                                  value={rejectReason}
                                  onChange={e => setRejectReason(e.target.value)}
                                  placeholder="Motif du refus (facultatif)..."
                                  className="flex-1 bg-zinc-900 border border-zinc-700 text-zinc-100 text-[11px] rounded-lg px-2 py-1 outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleConfirmReject(restaurant.id)}
                                  className="px-2.5 py-1 bg-red-500 text-white font-bold text-[10px] rounded-lg"
                                >
                                  Confirmer
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRejectingId(null)}
                                  className="px-2 py-1 bg-zinc-800 text-zinc-400 text-[10px] rounded-lg"
                                >
                                  Annuler
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Return button */}
                  <div className="pt-1 border-t border-zinc-800 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setAuthMode('login')}
                      className="py-1.5 px-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold text-xs uppercase rounded-xl transition-all flex items-center gap-1"
                    >
                      <LogIn className="w-3 h-3" />
                      <span>Retour à la Connexion</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= 5. FORGOT / RESET PASSWORD MODE ================= */}
          {authMode === 'forgot_password' && (
            <form onSubmit={handleResetPasswordSubmit} className="space-y-2.5">
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-2.5 text-[11px] text-amber-300 flex items-start gap-2">
                <RotateCcw className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-white">Réinitialisation du mot de passe</p>
                  <p className="text-[10px] text-zinc-300 mt-0.5">
                    Entrez le nom de l'établissement, email ou téléphone pour mettre à jour votre mot de passe.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-[10px] sm:text-[11px] font-bold text-zinc-300 uppercase tracking-wider mb-1 flex items-center gap-1">
                  <Store className="w-3 h-3 text-amber-400" />
                  Nom, Email ou Téléphone *
                </label>
                <input
                  type="text"
                  required
                  value={resetIdentifier}
                  onChange={e => {
                    setResetIdentifier(e.target.value);
                    setResetError('');
                  }}
                  placeholder="ex: 6ÈME CAFÉ ou 0661893168..."
                  className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-400 text-zinc-100 text-xs rounded-lg px-2.5 py-2 outline-none font-medium"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-zinc-300 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <Lock className="w-3 h-3 text-amber-400" />
                    Nouveau Mot de Passe / PIN *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={resetNewPassword}
                    onChange={e => setResetNewPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-400 text-zinc-100 text-xs rounded-lg px-2.5 py-1.5 sm:py-2 outline-none font-mono tracking-widest"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-300 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-amber-400" />
                    Confirmer Mot de Passe *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={resetConfirmPassword}
                    onChange={e => setResetConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-400 text-zinc-100 text-xs rounded-lg px-2.5 py-1.5 sm:py-2 outline-none font-mono tracking-widest"
                  />
                </div>
              </div>

              {resetError && (
                <div className="text-[11px] text-red-400 font-bold text-center bg-red-500/10 border border-red-500/30 rounded-lg p-2 flex items-center justify-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                  <span>{resetError}</span>
                </div>
              )}

              {resetSuccess && (
                <div className="text-[11px] text-emerald-400 font-bold text-center bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2 flex items-center justify-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{resetSuccess}</span>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setResetError('');
                    setResetSuccess('');
                  }}
                  className="py-2 px-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs uppercase rounded-xl transition-all"
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 dark:bg-yellow-400 dark:hover:bg-yellow-300 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl shadow transition-all flex items-center justify-center space-x-1.5 disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-950" />
                  <span>{isSubmitting ? 'Mise à jour...' : 'Réinitialiser & Se Connecter'}</span>
                </button>
              </div>
            </form>
          )}

        </div>

        {/* Modal: Confirmation de remise à zéro de tous les établissements */}
        {showResetAllModal && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-zinc-900 border border-rose-500/50 rounded-2xl p-5 max-w-md w-full shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0 border border-rose-500/40">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-white uppercase tracking-wide">
                    Réinitialisation Totale
                  </h4>
                  <p className="text-[11px] text-zinc-400">Remise à zéro de tous les établissements</p>
                </div>
              </div>

              <div className="bg-zinc-950/80 border border-zinc-800 rounded-xl p-3 text-xs text-zinc-300 space-y-2 leading-relaxed">
                <p>
                  Cette action va <strong className="text-rose-400">supprimer tous les établissements</strong> (actifs et demandes) du Cloud Firebase et de la base locale.
                </p>
                <p className="text-[11px] text-zinc-400">
                  Aucun établissement actif par défaut ne sera ajouté. L'espace restera entièrement vide jusqu'à ce que vous créiez vous-même un nouvel établissement.
                </p>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={isResettingAll}
                  onClick={() => setShowResetAllModal(false)}
                  className="flex-1 py-2 px-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs uppercase rounded-xl transition-all"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  disabled={isResettingAll}
                  onClick={confirmResetAll}
                  className="flex-1 py-2 px-3 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase rounded-xl shadow-lg transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  {isResettingAll ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Réinitialisation...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Tout réinitialiser</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
