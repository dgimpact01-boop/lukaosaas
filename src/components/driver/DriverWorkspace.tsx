"use client";

import React, { useState } from "react";
import {
  Package,
  Banknote,
  Phone,
  MapPin,
  Navigation,
  CheckCircle2,
  AlertTriangle,
  Info,
  Send,
  Headphones,
  MessageCircle,
  Mail,
  Copy,
  Check,
  ExternalLink,
  Store,
  Truck,
  ShieldCheck,
  XCircle,
  ArrowRight,
  PackageCheck,
  ClipboardCheck,
} from "lucide-react";
import { Order, TeamMember, UserRole } from "@/types";
import { CashRemittance } from "@/types/driver";
import { DriverBottomNav, DriverTab } from "./DriverBottomNav";
import { PeriodAnalyticsCard } from "@/components/dashboard/PeriodAnalyticsCard";
import { PeriodSelection } from "@/lib/format/period";
import { formatFCFA } from "@/lib/format/money";
import { formatDateSN } from "@/lib/format/date";

interface DriverWorkspaceProps {
  orders: Order[];
  periodOrders: Order[];
  periodSelection: PeriodSelection;
  onChangePeriod: (next: PeriodSelection) => void;
  onUpdateOrder: (orderId: string, patch: Partial<Order>) => void;
  onRoleChange: (role: UserRole) => void;
  currentUser?: TeamMember | null;
  canSwitchRole?: boolean;
}

const CANCELLATION_REASONS = [
  "Client injoignable",
  "Client a annulé / changé d'avis",
  "Adresse introuvable",
  "Faux numéro",
  "Autre motif",
];

const LIFECYCLE_STEPS = [
  { key: "Nouvelle", short: "Nouvelle" },
  { key: "Confirmée", short: "Confirmée" },
  { key: "En préparation", short: "Prépa." },
  { key: "En route", short: "En route" },
  { key: "Livrée", short: "Livrée" },
] as const;

const SUPPORT_WHATSAPP_URL =
  "https://wa.me/221784243160?text=" +
  encodeURIComponent(
    "Bonjour l'équipe Support Lukao.SN, je suis livreur et j'ai besoin d'aide sur ma tournée."
  );

const SUPPORT_EMAIL = "lukaoacademy@gmail.com";

function normalizeStatus(status: Order["deliveryStatus"]): string {
  if (status === "Non expédié") return "Nouvelle";
  if (status === "Livré") return "Livrée";
  if (status === "En cours") return "En route";
  if (status === "Annulé") return "Annulée";
  return status;
}

function getCashToCollect(order: Order): number {
  if (order.paymentMethod === "wave" || order.paymentMethod === "orange_money") {
    return 0;
  }
  return order.totalAmount;
}

export function DriverWorkspace({
  orders,
  periodOrders,
  periodSelection,
  onChangePeriod,
  onUpdateOrder,
  onRoleChange,
  currentUser,
  canSwitchRole = false,
}: DriverWorkspaceProps) {
  const [driverTab, setDriverTab] = useState<DriverTab>("tournee");
  const [remittances, setRemittances] = useState<CashRemittance[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>("Toutes");

  const driverName = currentUser?.name || "Livreur Lukao.SN";
  const driverPhone = currentUser?.phone || "+221";
  const driverCity = currentUser?.city || "Dakar";
  const driverInitials = driverName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "LK";

  // État du formulaire d'annulation
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState<string>("");
  const [cancelNotes, setCancelNotes] = useState<string>("");
  const [cancelError, setCancelError] = useState<string | null>(null);

  // État Cash & Versements
  const [cashSubTab, setCashSubTab] = useState<"completed" | "remittances">("completed");
  const [remittedIds, setRemittedIds] = useState<string[]>([]);
  const [remitBanner, setRemitBanner] = useState<string | null>(null);
  const [emailCopied, setEmailCopied] = useState(false);

  // Compteurs filtrés sur la période sélectionnée
  const activeDeliveries = periodOrders.filter((o) => {
    const s = normalizeStatus(o.deliveryStatus);
    return s !== "Livrée" && s !== "Annulée";
  });
  const periodDeliveredCount = periodOrders.filter(
    (o) => normalizeStatus(o.deliveryStatus) === "Livrée"
  ).length;

  // Cash global à reverser à Lukao (toutes commandes livrées non encore reversées)
  const deliveredList = orders.filter(
    (o) => normalizeStatus(o.deliveryStatus) === "Livrée"
  );
  const unremittedDelivered = deliveredList.filter(
    (o) => !remittedIds.includes(o.id) && !o.adminCashVerified
  );
  const cashToRemit = unremittedDelivered.reduce(
    (sum, o) => sum + getCashToCollect(o),
    0
  );
  const totalAlreadyRemitted = remittances.reduce((sum, r) => sum + r.amount, 0);

  // Avancer une commande à l'étape suivante du cycle de vie
  const handleAdvanceStatus = (order: Order) => {
    const current = normalizeStatus(order.deliveryStatus);
    if (current === "Nouvelle") {
      onUpdateOrder(order.id, {
        deliveryStatus: "Confirmée",
        statusKey: "confirmee",
      });
    } else if (current === "Confirmée") {
      onUpdateOrder(order.id, {
        deliveryStatus: "En préparation",
        statusKey: "preparation",
      });
    } else if (current === "En préparation") {
      onUpdateOrder(order.id, {
        deliveryStatus: "En route",
        statusKey: "en_route",
      });
    } else if (current === "En route") {
      onUpdateOrder(order.id, {
        deliveryStatus: "Livrée",
        statusKey: "livree",
        cashCollectedByLukao: true,
      });
    }
    if (cancellingOrderId === order.id) {
      setCancellingOrderId(null);
    }
  };

  // Ouvrir le formulaire d'annulation
  const openCancelForm = (orderId: string) => {
    if (cancellingOrderId === orderId) {
      setCancellingOrderId(null);
      setCancelError(null);
      return;
    }
    setCancellingOrderId(orderId);
    setCancelReason("");
    setCancelNotes("");
    setCancelError(null);
  };

  // Valider l'annulation avec motif + notes de précision
  const handleConfirmCancel = (orderId: string) => {
    if (!cancelReason) {
      setCancelError("Veuillez choisir un motif d'annulation.");
      return;
    }
    if (!cancelNotes.trim()) {
      setCancelError("Veuillez ajouter une note de précision pour le vendeur et Lukao.");
      return;
    }
    onUpdateOrder(orderId, {
      deliveryStatus: "Annulée",
      statusKey: "annulee",
      cancellationReason: cancelReason,
      cancellationDetails: cancelNotes.trim(),
      commissionTotal: 0,
      cashCollectedByLukao: false,
    });
    setCancellingOrderId(null);
    setCancelReason("");
    setCancelNotes("");
    setCancelError(null);
  };

  // Déclaration d'un versement cash à Lukao
  const handleDeclareRemittance = () => {
    if (cashToRemit <= 0) return;
    const newRemit: CashRemittance = {
      id: `REM-2026-${Math.floor(100 + Math.random() * 899)}`,
      date: new Date().toISOString(),
      amount: cashToRemit,
      deliveriesCount: unremittedDelivered.filter((o) => getCashToCollect(o) > 0).length,
      status: "en_attente",
      note: "Versement cash déclaré par le livreur (en attente validation admin Lukao)",
    };
    setRemittances([newRemit, ...remittances]);
    setRemittedIds([...remittedIds, ...unremittedDelivered.map((o) => o.id)]);
    setRemitBanner(
      `Versement de ${formatFCFA(newRemit.amount)} déclaré (${newRemit.id}). En attente de confirmation caisse Lukao.`
    );
    setTimeout(() => setRemitBanner(null), 4000);
  };

  // Filtrage des courses
  const filterOptions = [
    "Toutes",
    "Nouvelle",
    "Confirmée",
    "En préparation",
    "En route",
    "Livrée",
    "Annulée",
  ];

  const filteredOrders = periodOrders.filter((o) => {
    if (filterStatus === "Toutes") return true;
    return normalizeStatus(o.deliveryStatus) === filterStatus;
  });

  const handleCopyEmail = () => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(SUPPORT_EMAIL);
    }
    setEmailCopied(true);
    setTimeout(() => setEmailCopied(false), 2500);
  };

  return (
    <>
      {/* Navigation horizontale sur Desktop */}
      <div className="hidden lg:flex items-center gap-2 bg-white p-1.5 rounded-2xl border border-[#E5E7EB] shadow-2xs w-fit">
        <button
          type="button"
          onClick={() => setDriverTab("tournee")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            driverTab === "tournee"
              ? "bg-nuit text-white shadow-xs"
              : "text-nuit-500 hover:text-nuit hover:bg-[#F8FAFC]"
          }`}
        >
          <Truck className="w-4 h-4" />
          <span>Tournée du jour ({activeDeliveries.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setDriverTab("cash")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            driverTab === "cash"
              ? "bg-nuit text-white shadow-xs"
              : "text-nuit-500 hover:text-nuit hover:bg-[#F8FAFC]"
          }`}
        >
          <Banknote className="w-4 h-4" />
          <span>Historique &amp; Cash</span>
        </button>
        <button
          type="button"
          onClick={() => setDriverTab("profil")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            driverTab === "profil"
              ? "bg-nuit text-white shadow-xs"
              : "text-nuit-500 hover:text-nuit hover:bg-[#F8FAFC]"
          }`}
        >
          <Headphones className="w-4 h-4" />
          <span>Profil Livreur</span>
        </button>
      </div>

      {/* ========================================================= */}
      {/* 1. ONGLET TOURNÉE DU JOUR                                 */}
      {/* ========================================================= */}
      {driverTab === "tournee" && (
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* Tableau de bord Livreur avec Calendrier & Périodes */}
          <PeriodAnalyticsCard
            role="livreur"
            periodOrders={periodOrders}
            selection={periodSelection}
            onChangeSelection={onChangePeriod}
          />

          {/* Deux cartes compteurs en haut */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] shadow-2xs flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs sm:text-sm font-medium text-nuit-500 leading-tight">
                  Colis à livrer<br className="sm:hidden" /> (période)
                </span>
                <div className="w-8 h-8 rounded-xl bg-nuit text-menthe flex items-center justify-center shrink-0">
                  <Package className="w-4 h-4 stroke-[2.2]" />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-2xl sm:text-3xl font-extrabold text-nuit font-display tracking-tight">
                  {activeDeliveries.length}
                </div>
                <span className="text-[11px] text-nuit-400 mt-1 block">
                  {periodDeliveredCount} livré(s) sur {periodOrders.length}
                </span>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] shadow-2xs flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs sm:text-sm font-medium text-nuit-500 leading-tight">
                  Cash encaissé<br className="sm:hidden" /> à reverser
                </span>
                <div className="w-8 h-8 rounded-xl bg-menthe-50 text-menthe-700 border border-menthe/30 flex items-center justify-center shrink-0">
                  <Banknote className="w-4 h-4 stroke-[2.2]" />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-lg sm:text-2xl font-extrabold text-menthe-700 font-display tracking-tight">
                  {formatFCFA(cashToRemit)}
                </div>
                <span className="text-[11px] text-nuit-400 mt-1 block">
                  Synchro direct Vendeur
                </span>
              </div>
            </div>
          </div>

          {/* Filtres pilules horizontaux */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            {filterOptions.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setFilterStatus(opt)}
                className={`px-3.5 py-1.5 rounded-full whitespace-nowrap transition-colors font-bold ${
                  filterStatus === opt
                    ? "bg-nuit text-white shadow-2xs"
                    : "bg-white text-nuit-500 hover:text-nuit hover:bg-[#F8FAFC] border border-[#E5E7EB]"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>

          {/* Titre section */}
          <div className="flex items-center justify-between pt-0.5">
            <h2 className="text-sm sm:text-base font-extrabold font-display text-nuit">
              Commandes &amp; Tournée
            </h2>
            <span className="text-xs text-nuit-400 font-medium">
              {filteredOrders.length} commande(s)
            </span>
          </div>

          {/* Liste des commandes partagées */}
          <div className="space-y-3.5">
            {filteredOrders.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center border border-[#E5E7EB] text-xs text-nuit-400">
                Aucune commande dans ce statut.
              </div>
            ) : (
              filteredOrders.map((order) => {
                const status = normalizeStatus(order.deliveryStatus);
                const dateObj = new Date(order.date);
                const hh = String(dateObj.getHours()).padStart(2, "0");
                const mm = String(dateObj.getMinutes()).padStart(2, "0");
                const formattedDate = `${formatDateSN(order.date)}, ${hh}:${mm}`;
                const cleanPhone = order.customerPhone.replace(/\s+/g, "");
                const cashToCollect = getCashToCollect(order);
                const isPrepaid = cashToCollect === 0;
                const isRegions =
                  order.deliveryFee >= 2000 ||
                  order.zone.toLowerCase().startsWith("région");
                const currentStepIndex = LIFECYCLE_STEPS.findIndex(
                  (s) => s.key === status
                );
                const isCancelling = cancellingOrderId === order.id;

                // Libellé du bouton d'avancement d'étape
                let nextActionLabel = "";
                let NextActionIcon = ArrowRight;
                let nextActionIsFinal = false;
                if (status === "Nouvelle") {
                  nextActionLabel = "Confirmer la commande";
                  NextActionIcon = ClipboardCheck;
                } else if (status === "Confirmée") {
                  nextActionLabel = "Passer en préparation";
                  NextActionIcon = PackageCheck;
                } else if (status === "En préparation") {
                  nextActionLabel = "Démarrer — En route";
                  NextActionIcon = Navigation;
                } else if (status === "En route") {
                  nextActionLabel = isPrepaid
                    ? "Marquer Livrée (Déjà payé)"
                    : "Marquer Livrée (Cash encaissé)";
                  NextActionIcon = CheckCircle2;
                  nextActionIsFinal = true;
                }

                return (
                  <div
                    key={order.id}
                    className="bg-white rounded-2xl p-4 border border-[#E5E7EB] shadow-2xs space-y-3"
                  >
                    {/* Ligne 1 : Référence + Date jour/mois/année + Badge statut */}
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-extrabold font-mono text-nuit">
                          {order.id}
                        </span>
                        <span className="text-nuit-300">•</span>
                        <span className="text-[11px] text-nuit-400 font-medium truncate">
                          {formattedDate}
                        </span>
                      </div>

                      {status === "Nouvelle" && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-nuit text-menthe shrink-0">
                          Nouvelle
                        </span>
                      )}
                      {status === "Confirmée" && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-[#0284C7] border border-sky-200 shrink-0">
                          Confirmée
                        </span>
                      )}
                      {status === "En préparation" && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200 shrink-0">
                          En préparation
                        </span>
                      )}
                      {status === "En route" && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                          En route
                        </span>
                      )}
                      {status === "Livrée" && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-menthe-50 text-menthe-700 border border-menthe/30 shrink-0">
                          Livrée
                        </span>
                      )}
                      {status === "Annulée" && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-50 text-red-600 border border-red-200 shrink-0">
                          Annulée
                        </span>
                      )}
                    </div>

                    {/* Barre de progression du cycle de vie (si non annulée) */}
                    {status !== "Annulée" && (
                      <div className="grid grid-cols-5 gap-1 pt-0.5">
                        {LIFECYCLE_STEPS.map((step, idx) => {
                          const isDone = idx <= currentStepIndex;
                          const isCurrent = idx === currentStepIndex;
                          return (
                            <div key={step.key} className="space-y-1">
                              <div
                                className={`h-1.5 rounded-full transition-colors ${
                                  isDone ? "bg-menthe" : "bg-[#E5E7EB]"
                                }`}
                              />
                              <span
                                className={`block text-[9px] text-center truncate ${
                                  isCurrent
                                    ? "font-extrabold text-nuit"
                                    : isDone
                                    ? "font-semibold text-menthe-700"
                                    : "text-nuit-400"
                                }`}
                              >
                                {step.short}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Ligne 2 : Client + Téléphone avec bouton Appeler */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm sm:text-base font-extrabold text-nuit truncate">
                          {order.customerName}
                        </div>
                        <div className="text-xs font-semibold text-nuit-500 mt-0.5">
                          {order.customerPhone}
                        </div>
                      </div>

                      <a
                        href={`tel:${cleanPhone}`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-nuit hover:bg-nuit-800 text-white text-xs font-bold shadow-2xs shrink-0 active:scale-95 transition-transform"
                        aria-label={`Appeler ${order.customerName}`}
                      >
                        <Phone className="w-3.5 h-3.5 text-menthe" />
                        <span>Appeler</span>
                      </a>
                    </div>

                    {/* Ligne 3 : Zone (Dakar Gratuit / Régions 2 000 FCFA) + Quartier & Repère */}
                    <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#F1F5F9] space-y-1.5 text-xs">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                          isRegions
                            ? "bg-nuit text-white"
                            : "bg-menthe-50 text-menthe-700 border border-menthe/30"
                        }`}
                      >
                        {isRegions
                          ? "Régions — Livraison 2 000 FCFA"
                          : "Dakar — Livraison gratuite (0 FCFA)"}
                      </span>

                      <div className="flex items-start gap-1.5 text-nuit font-bold">
                        <MapPin className="w-3.5 h-3.5 text-menthe-700 shrink-0 mt-0.5" />
                        <div>
                          <span>{order.zone}</span>
                          {order.landmark && (
                            <span className="block text-[11px] font-normal text-nuit-500 mt-0.5">
                              Repère : {order.landmark}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Ligne 4 : Produit + Montant exact à encaisser en FCFA */}
                    <div className="p-3 rounded-xl bg-white border border-[#E5E7EB] flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-nuit-400 block">
                          Articles
                        </span>
                        <span className="font-bold text-nuit block truncate mt-0.5">
                          {order.itemsSummary}
                        </span>
                      </div>

                      <div className="text-right shrink-0">
                        {isPrepaid ? (
                          <>
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-700 block">
                              {order.paymentMethod === "wave"
                                ? "Payé Wave (hors app)"
                                : "Payé OM (hors app)"}
                            </span>
                            <span className="text-sm font-extrabold font-display text-nuit">
                              0 FCFA à encaisser
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-nuit-400 block">
                              À encaisser (Cash)
                            </span>
                            <span className="text-base font-extrabold font-display text-nuit">
                              {formatFCFA(cashToCollect)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Observations client si présentes */}
                    {order.notes && status !== "Annulée" && (
                      <p className="text-[11px] text-nuit-500 flex items-start gap-1.5 px-1">
                        <Info className="w-3.5 h-3.5 text-nuit-400 shrink-0 mt-0.5" />
                        <span>{order.notes}</span>
                      </p>
                    )}

                    {/* Affichage du motif et des notes sur une commande Annulée */}
                    {status === "Annulée" && (
                      <div className="p-3 rounded-xl bg-red-50/80 border border-red-200 text-xs text-red-800 space-y-1">
                        <div className="flex items-center gap-1.5 font-extrabold">
                          <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                          <span>
                            Motif : {order.cancellationReason || "Annulée par le livreur"}
                          </span>
                        </div>
                        {order.cancellationDetails && (
                          <p className="text-[11px] text-red-700 leading-relaxed">
                            Note de précision : {order.cancellationDetails}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Formulaire d'annulation (Motif obligatoire + Notes de précision) */}
                    {isCancelling && (
                      <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-red-200 space-y-3 text-xs animate-in fade-in duration-150">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-nuit">
                            Annuler la commande {order.id}
                          </span>
                          <button
                            type="button"
                            onClick={() => setCancellingOrderId(null)}
                            className="text-[11px] font-bold text-nuit-400 hover:text-nuit"
                          >
                            Fermer
                          </button>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[11px] font-bold text-nuit block">
                            1. Motif d&apos;annulation <span className="text-red-500">*</span>
                          </label>
                          <div className="space-y-1.5">
                            {CANCELLATION_REASONS.map((reason) => (
                              <button
                                key={reason}
                                type="button"
                                onClick={() => {
                                  setCancelReason(reason);
                                  setCancelError(null);
                                }}
                                className={`w-full text-left px-3 py-2 rounded-xl border text-xs font-semibold transition-all ${
                                  cancelReason === reason
                                    ? "border-red-500 bg-red-50 text-red-700 font-bold"
                                    : "border-[#E5E7EB] bg-white text-nuit hover:bg-white"
                                }`}
                              >
                                {reason}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-nuit block mb-1">
                            2. Notes de précision <span className="text-red-500">*</span>
                          </label>
                          <textarea
                            rows={2}
                            value={cancelNotes}
                            onChange={(e) => {
                              setCancelNotes(e.target.value);
                              setCancelError(null);
                            }}
                            placeholder="Ex: 3 appels sans réponse entre 9h et 11h, ou client a demandé d'annuler..."
                            className="w-full p-2.5 bg-white border border-[#E5E7EB] rounded-xl text-xs font-medium text-nuit placeholder:text-nuit-400 focus:outline-none focus:ring-2 focus:ring-red-400"
                          />
                        </div>

                        {cancelError && (
                          <p className="text-[11px] font-bold text-red-600 flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>{cancelError}</span>
                          </p>
                        )}

                        <button
                          type="button"
                          onClick={() => handleConfirmCancel(order.id)}
                          className="w-full py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-xs transition-all active:scale-[0.99]"
                        >
                          Confirmer l&apos;annulation
                        </button>
                      </div>
                    )}

                    {/* Actions du cycle de vie sur les commandes actives */}
                    {status !== "Livrée" && status !== "Annulée" && (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleAdvanceStatus(order)}
                          className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-2xs transition-all active:scale-[0.99] ${
                            nextActionIsFinal
                              ? "bg-menthe hover:bg-menthe-600 text-nuit"
                              : "bg-nuit hover:bg-nuit-800 text-white"
                          }`}
                        >
                          <NextActionIcon
                            className={`w-4 h-4 shrink-0 ${
                              nextActionIsFinal ? "text-nuit stroke-[2.5]" : "text-menthe"
                            }`}
                          />
                          <span className="truncate">{nextActionLabel}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openCancelForm(order.id)}
                          className={`py-2.5 px-3 rounded-xl text-xs font-bold border flex items-center justify-center gap-1 transition-all active:scale-95 shrink-0 ${
                            isCancelling
                              ? "bg-red-600 text-white border-red-600"
                              : "bg-white hover:bg-red-50 text-red-600 border-red-200"
                          }`}
                        >
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>Annuler</span>
                        </button>
                      </div>
                    )}

                    {/* Pied de carte pour commande Livrée */}
                    {status === "Livrée" && (
                      <div className="pt-2 border-t border-[#F1F5F9] flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 text-menthe-700 font-bold">
                          <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                          {isPrepaid
                            ? "Colis remis (Payé hors plateforme)"
                            : `Cash encaissé : ${formatFCFA(cashToCollect)}`}
                        </span>
                        <span className="text-[11px] font-semibold text-nuit-400">
                          Visible côté Vendeur ✓
                        </span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. ONGLET HISTORIQUE & CASH                               */}
      {/* ========================================================= */}
      {driverTab === "cash" && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div>
            <h2 className="text-xl font-extrabold font-display text-nuit tracking-tight">
              Historique &amp; Cash à reverser
            </h2>
            <p className="text-xs text-nuit-400 mt-1">
              Suivi du cash client encaissé sur vos livraisons à Dakar et en régions.
            </p>
          </div>

          {remitBanner && (
            <div className="p-3.5 rounded-2xl bg-menthe-50 border border-menthe/40 text-nuit text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-menthe-700 shrink-0" />
              <span>{remitBanner}</span>
            </div>
          )}

          {/* Carte sombre Bleu nuit (#0B1640) */}
          <div className="bg-nuit text-white rounded-3xl p-5 shadow-md space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs text-nuit-300 font-medium block">
                  Cash encaissé à reverser à Lukao
                </span>
                <div className="text-3xl font-extrabold font-display text-menthe tracking-tight mt-1">
                  {formatFCFA(cashToRemit)}
                </div>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-menthe/15 border border-menthe/25 flex items-center justify-center text-menthe shrink-0">
                <Banknote className="w-6 h-6" />
              </div>
            </div>

            <div className="pt-4 border-t border-white/15 grid grid-cols-2 gap-4">
              <div>
                <span className="text-[11px] text-nuit-300 block">
                  Livrées aujourd&apos;hui
                </span>
                <span className="text-base sm:text-lg font-extrabold font-display text-white mt-0.5 block">
                  {deliveredList.length} colis
                </span>
              </div>
              <div>
                <span className="text-[11px] text-nuit-300 block">
                  Déjà reversé à Lukao
                </span>
                <span className="text-base sm:text-lg font-extrabold font-display text-white mt-0.5 block">
                  {formatFCFA(totalAlreadyRemitted)}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={cashToRemit <= 0}
              onClick={handleDeclareRemittance}
              className="w-full py-3 px-4 rounded-xl bg-menthe hover:bg-menthe-600 text-nuit font-extrabold text-xs sm:text-sm shadow-xs transition-all active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4 stroke-[2.5]" />
              <span>
                {cashToRemit > 0
                  ? `Déclarer le versement de ${formatFCFA(cashToRemit)}`
                  : "Aucun cash en attente de reversement"}
              </span>
            </button>
          </div>

          <div className="p-3.5 rounded-2xl bg-sky-50/80 border border-sky-200 flex items-start gap-2.5 text-xs text-nuit">
            <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Votre rémunération livreur est réglée hors application. Les commandes payées par <strong>Wave / Orange Money</strong> sont vérifiées manuellement hors plateforme par Lukao (0 FCFA à encaisser).
            </p>
          </div>

          <div className="p-1 bg-[#EEF2F6] rounded-2xl grid grid-cols-2 gap-1 text-xs">
            <button
              type="button"
              onClick={() => setCashSubTab("completed")}
              className={`py-2.5 px-3 rounded-xl font-bold transition-all text-center ${
                cashSubTab === "completed"
                  ? "bg-white text-nuit shadow-2xs"
                  : "text-nuit-500 hover:text-nuit"
              }`}
            >
              Livraisons terminées
            </button>
            <button
              type="button"
              onClick={() => setCashSubTab("remittances")}
              className={`py-2.5 px-3 rounded-xl font-bold transition-all text-center ${
                cashSubTab === "remittances"
                  ? "bg-white text-nuit shadow-2xs"
                  : "text-nuit-500 hover:text-nuit"
              }`}
            >
              Versements à Lukao
            </button>
          </div>

          {cashSubTab === "completed" ? (
            <div className="space-y-2.5">
              {deliveredList.length === 0 ? (
                <div className="bg-white rounded-2xl p-6 text-center border border-[#E5E7EB] text-xs text-nuit-400">
                  Aucune livraison terminée pour le moment.
                </div>
              ) : (
                deliveredList.map((o) => {
                  const cash = getCashToCollect(o);
                  return (
                    <div
                      key={o.id}
                      className="bg-white rounded-2xl p-4 border border-[#E5E7EB] shadow-2xs flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-extrabold font-mono text-xs text-nuit">
                            {o.id}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-menthe-50 text-menthe-700 border border-menthe/30">
                            {remittedIds.includes(o.id) ? "Reversé" : "Livrée"}
                          </span>
                        </div>
                        <p className="text-xs text-nuit-500 mt-1 truncate">
                          {o.customerName} • {o.zone}
                        </p>
                        <span className="text-[10px] text-nuit-400 block mt-0.5">
                          {formatDateSN(o.date)}
                        </span>
                      </div>
                      <div className="text-right shrink-0">
                        <span
                          className={`text-sm font-extrabold font-display ${
                            cash > 0 ? "text-menthe-700" : "text-nuit-400"
                          }`}
                        >
                          {cash > 0 ? formatFCFA(cash) : "0 FCFA (Wave/OM)"}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {remittances.map((r) => (
                <div
                  key={r.id}
                  className="bg-white rounded-2xl p-4 border border-[#E5E7EB] shadow-2xs flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold font-mono text-xs text-nuit">
                        {r.id}
                      </span>
                      <span className="text-[11px] text-nuit-400">
                        {formatDateSN(r.date)}
                      </span>
                    </div>
                    <p className="text-[11px] text-nuit-500 mt-1">{r.note}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-extrabold text-sm font-display text-nuit">
                      {formatFCFA(r.amount)}
                    </div>
                    <span
                      className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 ${
                        r.status === "valide"
                          ? "bg-menthe-50 text-menthe-700 border border-menthe/30"
                          : "bg-amber-50 text-amber-700 border border-amber-200"
                      }`}
                    >
                      {r.status === "valide" ? "Validé" : "En attente"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. ONGLET PROFIL LIVREUR                                  */}
      {/* ========================================================= */}
      {driverTab === "profil" && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] shadow-2xs flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-nuit text-menthe font-extrabold text-xl font-display flex items-center justify-center shrink-0">
              {driverInitials}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-extrabold font-display text-nuit">
                  {driverName}
                </h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-menthe-50 text-menthe-700 border border-menthe/30">
                  <CheckCircle2 className="w-3 h-3 stroke-[2.5]" />
                  {currentUser?.status === "en_attente" ? "En attente" : "Actif"}
                </span>
              </div>
              <p className="text-xs text-nuit-500 font-medium mt-1">
                {driverPhone}
              </p>
              <p className="text-xs text-nuit-400 mt-0.5">
                {driverCity} • Rôle : Livreur
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] shadow-2xs space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold font-display text-nuit">
                  Contact &amp; Support Dispatch Lukao
                </h3>
                <p className="text-xs text-nuit-400 mt-0.5">
                  Problème sur une adresse ou versement cash ? Contactez le bureau Dakar.
                </p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-menthe-50 text-menthe-700 border border-menthe/30 flex items-center justify-center shrink-0">
                <Headphones className="w-4 h-4" />
              </div>
            </div>

            <a
              href={SUPPORT_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 px-4 rounded-xl bg-menthe hover:bg-menthe-600 text-nuit font-extrabold text-xs sm:text-sm shadow-2xs transition-all flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5">
                <MessageCircle className="w-5 h-5 stroke-[2.4] shrink-0" />
                <div className="text-left">
                  <span className="block leading-tight">WhatsApp Dispatch Lukao</span>
                  <span className="block text-[11px] font-semibold text-nuit/80 mt-0.5">
                    +221 78 424 31 60
                  </span>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 shrink-0 opacity-80" />
            </a>

            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-between gap-2">
              <a
                href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Support Livreur Lukao")}`}
                className="flex items-center gap-2.5 min-w-0 flex-1 group"
              >
                <div className="w-8 h-8 rounded-lg bg-white border border-[#E5E7EB] flex items-center justify-center text-nuit shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] font-semibold text-nuit-400 block leading-tight">
                    E-mail support
                  </span>
                  <span className="text-xs font-bold text-nuit group-hover:underline truncate block mt-0.5">
                    {SUPPORT_EMAIL}
                  </span>
                </div>
              </a>

              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-white hover:bg-menthe-50 text-nuit border border-[#E5E7EB] transition-colors shrink-0"
              >
                {emailCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-menthe-700 stroke-[2.5]" />
                    <span className="text-menthe-700">Copié</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-nuit-500" />
                    <span>Copier</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {canSwitchRole && (
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] shadow-2xs space-y-3">
            <h3 className="text-sm font-extrabold font-display text-nuit">
              Changer d&apos;espace (Aperçu)
            </h3>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <button
                type="button"
                onClick={() => onRoleChange("revendeur")}
                className="py-2.5 px-2 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-nuit font-bold flex flex-col items-center gap-1"
              >
                <Store className="w-4 h-4 text-nuit-500" />
                <span>Vendeur</span>
              </button>
              <button
                type="button"
                onClick={() => onRoleChange("livreur")}
                className="py-2.5 px-2 rounded-xl border-2 border-menthe bg-menthe-50/40 text-nuit font-extrabold flex flex-col items-center gap-1"
              >
                <Truck className="w-4 h-4 text-menthe-700" />
                <span>Livreur</span>
              </button>
              <button
                type="button"
                onClick={() => onRoleChange("admin")}
                className="py-2.5 px-2 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-nuit font-bold flex flex-col items-center gap-1"
              >
                <ShieldCheck className="w-4 h-4 text-nuit-500" />
                <span>Super-Admin</span>
              </button>
            </div>
          </div>
          )}
        </div>
      )}

      {/* Barre de navigation inférieure mobile dédiée Livreur */}
      <DriverBottomNav
        currentTab={driverTab}
        onSelectTab={setDriverTab}
        pendingCount={activeDeliveries.length}
      />
    </>
  );
}
