import React, { useState } from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
import { Table, Order, TableSection } from '../../types';
import {
  Grid,
  Users,
  PlusCircle,
  Clock,
  CheckCircle2,
  Calendar,
  XCircle,
  Plus,
  ShoppingBag,
  CreditCard,
  UserCheck,
  Edit2,
  Trash2,
  Check,
  X,
  Sparkles,
  Layers,
  QrCode
} from 'lucide-react';

export const TablesView: React.FC = () => {
  const {
    tables,
    orders,
    addTable,
    updateTable,
    deleteTable,
    updateTableStatus,
    clearTable,
    openPosForTable,
    setPaymentOrder,
    currentRestaurant,
    openQrModal
  } = useRestaurant();

  const currencySymbol = currentRestaurant.currency || 'DH';

  const [selectedSection, setSelectedSection] = useState<'All' | 'Salle Principale' | 'Terrasse' | 'Salon VIP'>('All');
  
  // Reservation Modal State
  const [reservingTable, setReservingTable] = useState<Table | null>(null);
  const [reserveName, setReserveName] = useState('');
  const [reserveTime, setReserveTime] = useState('20:00');

  // Add / Edit Table Modal State
  const [isTableModalOpen, setIsTableModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<Table | null>(null);
  const [tableNumberInput, setTableNumberInput] = useState<number>(1);
  const [tableSeatsInput, setTableSeatsInput] = useState<number>(4);
  const [tableSectionInput, setTableSectionInput] = useState<TableSection>('Salle Principale');
  const [tableModalError, setTableModalError] = useState('');

  // Normalize sections for filtering
  const normalizeSectionName = (sec: string): 'Salle Principale' | 'Terrasse' | 'Salon VIP' => {
    if (sec === 'Main Hall' || sec === 'Salle Principale') return 'Salle Principale';
    if (sec === 'Terrace' || sec === 'Terrasse') return 'Terrasse';
    if (sec === 'VIP Lounge' || sec === 'Salon VIP') return 'Salon VIP';
    return 'Salle Principale';
  };

  const filteredTables = tables.filter(t => {
    if (selectedSection === 'All') return true;
    return normalizeSectionName(t.section) === selectedSection;
  });

  const getActiveOrderForTable = (tableNumber: number): Order | undefined => {
    return orders.find(
      o =>
        o.tableNumber === tableNumber &&
        (o.status === 'new' || o.status === 'preparing' || o.status === 'ready' || o.status === 'served') &&
        o.paymentStatus === 'unpaid'
    );
  };

  const handleConfirmReservation = () => {
    if (reservingTable && reserveName.trim()) {
      updateTableStatus(reservingTable.number, 'reserved', reserveName, reserveTime);
      setReservingTable(null);
      setReserveName('');
    }
  };

  const openAddTableModal = () => {
    const nextNumber = tables.length > 0 ? Math.max(...tables.map(t => t.number)) + 1 : 1;
    setEditingTable(null);
    setTableNumberInput(nextNumber);
    setTableSeatsInput(4);
    setTableSectionInput(selectedSection !== 'All' ? selectedSection : 'Salle Principale');
    setTableModalError('');
    setIsTableModalOpen(true);
  };

  const openEditTableModal = (table: Table) => {
    setEditingTable(table);
    setTableNumberInput(table.number);
    setTableSeatsInput(table.seats);
    setTableSectionInput(normalizeSectionName(table.section));
    setTableModalError('');
    setIsTableModalOpen(true);
  };

  const handleSaveTable = (e: React.FormEvent) => {
    e.preventDefault();
    setTableModalError('');

    if (tableNumberInput <= 0) {
      setTableModalError('Le numéro de table doit être supérieur à 0.');
      return;
    }
    if (tableSeatsInput <= 0) {
      setTableModalError('Le nombre de places doit être au moins 1.');
      return;
    }

    // Check duplicate table number (unless editing the same table)
    const exists = tables.some(
      t => t.number === tableNumberInput && (!editingTable || t.id !== editingTable.id)
    );
    if (exists) {
      setTableModalError(`La table numéro ${tableNumberInput} existe déjà dans le plan.`);
      return;
    }

    if (editingTable) {
      updateTable(editingTable.id, {
        number: tableNumberInput,
        seats: tableSeatsInput,
        section: tableSectionInput
      });
    } else {
      addTable({
        number: tableNumberInput,
        seats: tableSeatsInput,
        section: tableSectionInput
      });
    }

    setIsTableModalOpen(false);
  };

  const handleDeleteTable = (table: Table) => {
    if (window.confirm(`Êtes-vous sûr de vouloir supprimer définitivement la Table ${table.number} (${table.seats} places) ?`)) {
      deleteTable(table.id);
    }
  };

  return (
    <div className="w-full max-w-full min-w-0 space-y-5 sm:space-y-6 overflow-x-hidden">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200 dark:bg-zinc-900 dark:border-zinc-800 p-4 sm:p-5 rounded-2xl shadow-sm dark:shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <Grid className="w-5 h-5 text-amber-600 dark:text-yellow-400" />
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              PLAN DE SALLE & GESTION DES TABLES
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Gérez vos tables, modifiez les places, assignez les zones (Salle Principale, Terrasse, Salon VIP)
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Section Filter Tabs */}
          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
            {[
              { id: 'All', label: 'Toutes les Tables' },
              { id: 'Salle Principale', label: 'Salle Principale' },
              { id: 'Terrasse', label: 'Terrasse' },
              { id: 'Salon VIP', label: 'Salon VIP' }
            ].map(sec => (
              <button
                key={sec.id}
                onClick={() => setSelectedSection(sec.id as any)}
                className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  selectedSection === sec.id
                    ? 'bg-amber-500 text-slate-950 dark:bg-yellow-400 dark:text-zinc-950 shadow-md shadow-amber-500/10'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                }`}
              >
                {sec.label}
              </button>
            ))}
          </div>

          {/* QR Codes Tables Button */}
          <button
            onClick={() => openQrModal(null)}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center gap-1.5 shrink-0"
          >
            <QrCode className="w-4 h-4" />
            <span>QR Codes Tables</span>
          </button>

          {/* Add Table Button */}
          <button
            onClick={openAddTableModal}
            className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 dark:bg-yellow-400 dark:hover:bg-yellow-300 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter une Table</span>
          </button>
        </div>
      </div>

      {/* Table Cards Grid */}
      {filteredTables.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-yellow-400 flex items-center justify-center mx-auto">
            <Layers className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Aucune table dans cette section</h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Ajoutez de nouvelles tables pour la section {selectedSection === 'All' ? 'votre établissement' : selectedSection}.
          </p>
          <button
            onClick={openAddTableModal}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter la première table</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 sm:gap-4">
          {filteredTables.map(table => {
            const isOccupied = table.status === 'occupied';
            const isReserved = table.status === 'reserved';
            const activeOrder = getActiveOrderForTable(table.number);
            const displaySection = normalizeSectionName(table.section);

            return (
              <div
                key={table.id}
                className={`bg-white border dark:bg-zinc-900 rounded-2xl p-4 shadow-sm dark:shadow-xl flex flex-col justify-between transition-all hover:scale-[1.01] min-w-0 relative group ${
                  isOccupied
                    ? 'border-amber-400/80 bg-gradient-to-b from-amber-50/80 via-white to-white dark:border-yellow-400/50 dark:from-yellow-400/10 dark:via-zinc-900 dark:to-zinc-900'
                    : isReserved
                    ? 'border-purple-400 bg-gradient-to-b from-purple-50/80 via-white to-white dark:border-purple-500/40 dark:from-purple-500/10 dark:via-zinc-900 dark:to-zinc-900'
                    : 'border-slate-200 dark:border-zinc-800 hover:border-emerald-500/50'
                }`}
              >
                <div>
                  {/* Table Header with Edit / Delete Actions */}
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 block truncate">
                        {displaySection}
                      </span>
                      <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                        Table {table.number}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1">
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border ${
                          isOccupied
                            ? 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-yellow-400/20 dark:text-yellow-300 dark:border-yellow-400/40'
                            : isReserved
                            ? 'bg-purple-100 text-purple-900 border-purple-300 dark:bg-purple-500/20 dark:text-purple-300 dark:border-purple-500/40'
                            : 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30'
                        }`}
                      >
                        {isOccupied ? 'Occupée' : isReserved ? 'Réservée' : 'Disponible'}
                      </span>

                      {/* QR Code for this Table */}
                      <button
                        onClick={() => openQrModal(table.number)}
                        title={`QR Code Menu pour Table ${table.number}`}
                        className="p-1 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                      </button>

                      {/* Quick Edit button */}
                      <button
                        onClick={() => openEditTableModal(table)}
                        title="Modifier cette table"
                        className="p-1 text-slate-400 hover:text-amber-600 dark:hover:text-yellow-400 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      {/* Delete button */}
                      <button
                        onClick={() => handleDeleteTable(table)}
                        title="Supprimer cette table"
                        className="p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Seat capacity */}
                  <div className="flex items-center gap-1 text-xs text-slate-600 dark:text-zinc-300 mt-2 font-semibold">
                    <Users className="w-3.5 h-3.5 text-amber-600 dark:text-yellow-400" />
                    <span>{table.seats} Places / Couverts</span>
                  </div>

                  {/* Active Order / Reservation details snippet */}
                  {isOccupied && activeOrder && (
                    <div className="mt-3 p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl space-y-1 text-xs">
                      <div className="flex justify-between font-bold text-amber-700 dark:text-yellow-400">
                        <span>Commande #{activeOrder.orderNumber}</span>
                        <span>
                          {activeOrder.total} {currencySymbol}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-700 dark:text-zinc-300 truncate">{activeOrder.customerName}</p>
                      <p className="text-[10px] text-slate-500 dark:text-zinc-400">{activeOrder.items.length} articles en cours</p>
                    </div>
                  )}

                  {isReserved && table.reservedFor && (
                    <div className="mt-3 p-2.5 bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-500/30 rounded-xl space-y-1 text-xs text-purple-900 dark:text-purple-200">
                      <div className="flex items-center justify-between font-bold">
                        <span className="truncate">{table.reservedFor}</span>
                        <span className="text-[10px] bg-purple-200 dark:bg-purple-500/20 px-1.5 py-0.2 rounded">
                          {table.reservedTime}
                        </span>
                      </div>
                      <p className="text-[10px] opacity-80">Réservation confirmée</p>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="pt-4 border-t border-slate-200 dark:border-zinc-800 mt-4 space-y-2">
                  {!isOccupied && !isReserved && (
                    <button
                      onClick={() => openPosForTable(table.number)}
                      className="w-full py-2 bg-amber-500 hover:bg-amber-400 dark:bg-yellow-400 dark:hover:bg-yellow-300 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>Nouvelle Commande</span>
                    </button>
                  )}

                  {isOccupied && activeOrder && (
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        onClick={() => setPaymentOrder(activeOrder)}
                        className="py-1.5 bg-amber-500 hover:bg-amber-400 dark:bg-yellow-400 dark:hover:bg-yellow-300 text-slate-950 font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        Payer
                      </button>
                      <button
                        onClick={() => clearTable(table.number)}
                        className="py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-300 font-bold text-xs rounded-xl transition-colors"
                      >
                        Libérer
                      </button>
                    </div>
                  )}

                  {!isOccupied && !isReserved && (
                    <button
                      onClick={() => setReservingTable(table)}
                      className="w-full py-1.5 bg-purple-50 hover:bg-purple-100 dark:bg-zinc-800/80 dark:hover:bg-zinc-800 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-500/30 font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      Réserver Table
                    </button>
                  )}

                  {isReserved && (
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        onClick={() => {
                          updateTableStatus(table.number, 'occupied');
                          openPosForTable(table.number);
                        }}
                        className="py-1.5 bg-amber-500 hover:bg-amber-400 dark:bg-yellow-400 dark:hover:bg-yellow-300 text-slate-950 font-bold text-xs rounded-xl transition-colors"
                      >
                        Installer
                      </button>
                      <button
                        onClick={() => clearTable(table.number)}
                        className="py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-300 font-bold text-xs rounded-xl transition-colors"
                      >
                        Annuler
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Table Modal */}
      {isTableModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-zinc-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-zinc-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-yellow-400 flex items-center justify-center">
                  <Grid className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingTable ? `Modifier Table ${editingTable.number}` : 'Ajouter une Nouvelle Table'}
                </h3>
              </div>
              <button
                onClick={() => setIsTableModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTable} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1">
                  Numéro de Table
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={tableNumberInput}
                  onChange={e => setTableNumberInput(parseInt(e.target.value) || 1)}
                  className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 text-sm text-slate-900 dark:text-white font-bold rounded-xl p-2.5 outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-amber-500" />
                  <span>Nombre de Places / Couverts</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  required
                  value={tableSeatsInput}
                  onChange={e => setTableSeatsInput(parseInt(e.target.value) || 2)}
                  className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 text-sm text-slate-900 dark:text-white font-bold rounded-xl p-2.5 outline-none focus:border-amber-500"
                />
                <div className="flex gap-1.5 mt-2">
                  {[2, 4, 6, 8, 10].map(s => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setTableSeatsInput(s)}
                      className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-all ${
                        tableSeatsInput === s
                          ? 'bg-amber-500 text-slate-950 border-amber-500 dark:bg-yellow-400'
                          : 'bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300 border-slate-200 dark:border-zinc-700'
                      }`}
                    >
                      {s} places
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1">
                  Section / Emplacement
                </label>
                <select
                  value={tableSectionInput}
                  onChange={e => setTableSectionInput(e.target.value as TableSection)}
                  className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 text-sm text-slate-900 dark:text-white font-bold rounded-xl p-2.5 outline-none focus:border-amber-500"
                >
                  <option value="Salle Principale">Salle Principale</option>
                  <option value="Terrasse">Terrasse</option>
                  <option value="Salon VIP">Salon VIP</option>
                </select>
              </div>

              {tableModalError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-400 rounded-xl text-xs font-bold">
                  {tableModalError}
                </div>
              )}

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsTableModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-bold text-xs rounded-xl"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 dark:bg-yellow-400 dark:hover:bg-yellow-300 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingTable ? 'Enregistrer les Modifications' : 'Créer la Table'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reserve Table Modal */}
      {reservingTable && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 dark:bg-zinc-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-purple-300 dark:border-purple-500/30 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Réserver la Table {reservingTable.number} ({reservingTable.seats} places)
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 mb-1">
                Nom du Client / Réservation:
              </label>
              <input
                type="text"
                placeholder="ex: M. Berrada"
                value={reserveName}
                onChange={e => setReserveName(e.target.value)}
                className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-800 text-xs text-slate-900 dark:text-white rounded-xl p-2.5 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 mb-1">
                Heure d'arrivée prévue:
              </label>
              <input
                type="text"
                placeholder="ex: 20:30"
                value={reserveTime}
                onChange={e => setReserveTime(e.target.value)}
                className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-800 text-xs text-slate-900 dark:text-white rounded-xl p-2.5 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                onClick={() => setReservingTable(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-bold text-xs rounded-xl"
              >
                Annuler
              </button>
              <button
                onClick={handleConfirmReservation}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-purple-600/20"
              >
                Valider la Réservation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
