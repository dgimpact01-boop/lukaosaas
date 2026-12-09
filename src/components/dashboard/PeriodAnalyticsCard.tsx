"use client";

import React, { useState } from "react";
import { Calendar, ChevronDown, Check, X, AlertTriangle, Crown } from "lucide-react";
import { Order, UserRole, VendorTier } from "@/types";
import { formatFCFA } from "@/lib/format/money";
import { formatDateSN } from "@/lib/format/date";
import {
  PeriodSelection,
  PRESET_OPTIONS,
  getPeriodLabel,
  isoToDDMMYYYY,
  ddmmyyyyToIso,
  parseDDMMYYYY,
} from "@/lib/format/period";

interface PeriodAnalyticsCardProps {
  role: UserRole;
  periodOrders: Order[]; // Commandes déjà strictement filtrées par la période active
  selection: PeriodSelection;
  onChangeSelection: (next: PeriodSelection) => void;
  vendorTier?: VendorTier;
  onOpenUpgradePro?: () => void;
}

function normalizeStatus(status: Order["deliveryStatus"]): string {
  if (status === "Non expédié") return "Nouvelle";
  if (status === "Livré") return "Livrée";
  if (status === "En cours") return "En route";
  if (status === "Annulé") return "Annulée";
  return status;
}

export function PeriodAnalyticsCard({
  role,
  periodOrders,
  selection,
  onChangeSelection,
  vendorTier = "simple",
  onOpenUpgradePro,
}: PeriodAnalyticsCardProps) {
  const tierTag = vendorTier === "pro" ? "(Pro)" : "(Simple)";
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // États du choix personnalisé dans le tiroir (initialisés autour d'aujourd'hui en DD/MM/YYYY)
  const todayFormatted = formatDateSN(new Date().toISOString());
  const firstOfMonth = (() => {
    const n = new Date();
    return formatDateSN(new Date(n.getFullYear(), n.getMonth(), 1).toISOString());
  })();

  const [customMode, setCustomMode] = useState<"range" | "single">("range");
  const [rangeStartStr, setRangeStartStr] = useState(firstOfMonth);
  const [rangeEndStr, setRangeEndStr] = useState(todayFormatted);
  const [singleDateStr, setSingleDateStr] = useState(todayFormatted);
  const [customError, setCustomError] = useState<string | null>(null);

  const activeSelectionLabel = getPeriodLabel(selection);

  // Calculs strictement basés sur periodOrders (zéro pourcentage, zéro filtre zone)
  const nonCancelled = periodOrders.filter(
    (o) => normalizeStatus(o.deliveryStatus) !== "Annulée"
  );
  const delivered = periodOrders.filter(
    (o) => normalizeStatus(o.deliveryStatus) === "Livrée"
  );
  const cancelled = periodOrders.filter(
    (o) => normalizeStatus(o.deliveryStatus) === "Annulée"
  );

  // Vendeur
  const vendorTotalGains = nonCancelled.reduce((s, o) => s + o.commissionTotal, 0);
  const vendorPayableGains = delivered
    .filter((o) => !o.vendorPaid)
    .reduce((s, o) => s + o.commissionTotal, 0);
  const vendorPendingGains = nonCancelled
    .filter((o) => normalizeStatus(o.deliveryStatus) !== "Livrée")
    .reduce((s, o) => s + o.commissionTotal, 0);

  // Livreur
  const driverCashCollected = delivered
    .filter((o) => o.paymentMethod === "cash")
    .reduce((s, o) => s + o.totalAmount, 0);

  // Super-Admin
  const adminVolume = nonCancelled.reduce((s, o) => s + o.totalAmount, 0);
  const adminCashToVerify = delivered
    .filter((o) => o.paymentMethod === "cash" && !o.adminCashVerified)
    .reduce((s, o) => s + o.totalAmount, 0);
  const adminVendorsPayable = delivered
    .filter((o) => !o.vendorPaid)
    .reduce((s, o) => s + o.commissionTotal, 0);

  const mainLabel =
    role === "revendeur"
      ? `Gain de la période ${tierTag}`
      : role === "livreur"
      ? "Cash encaissé"
      : role === "admin_ops"
      ? "Commandes sur la période"
      : "Volume global";

  const mainAmount =
    role === "revendeur"
      ? vendorTotalGains
      : role === "livreur"
      ? driverCashCollected
      : adminVolume;

  const mainCounterText =
    role === "revendeur"
      ? `${periodOrders.length} commande${periodOrders.length > 1 ? "s" : ""}`
      : role === "livreur"
      ? `${delivered.length} colis livré${delivered.length > 1 ? "s" : ""}`
      : role === "admin_ops"
      ? `${delivered.length} livrée(s) • ${cancelled.length} annulée(s)`
      : `${periodOrders.length} commande${periodOrders.length > 1 ? "s" : ""}`;

  // Validation choix personnalisé (Plage Du ... au ... ou Date précise)
  const handleApplyCustom = () => {
    setCustomError(null);
    if (customMode === "single") {
      const parsed = parseDDMMYYYY(singleDateStr);
      if (!parsed) {
        setCustomError("Format attendu : jour/mois/année (ex. 22/11/2026).");
        return;
      }
      onChangeSelection({ type: "single", dateStr: singleDateStr.trim() });
      setIsDrawerOpen(false);
    } else {
      const startD = parseDDMMYYYY(rangeStartStr);
      const endD = parseDDMMYYYY(rangeEndStr);
      if (!startD || !endD) {
        setCustomError(
          "Saisissez les deux dates au format jour/mois/année (ex. 01/11/2026)."
        );
        return;
      }
      if (startD > endD) {
        setCustomError(
          "La date de début doit être antérieure ou égale à la date de fin."
        );
        return;
      }
      onChangeSelection({
        type: "range",
        startStr: rangeStartStr.trim(),
        endStr: rangeEndStr.trim(),
      });
      setIsDrawerOpen(false);
    }
  };

  return (
    <>
      {/* ========================================================= */}
      {/* CARTE KPI COMPACTE BLEU NUIT (#1A1D21) — SANS GRAPHIQUE   */}
      {/* ========================================================= */}
      <div className="bg-nuit text-white rounded-3xl p-4 sm:p-5 shadow-md space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="text-xs text-nuit-300 font-medium block">
              {mainLabel}
            </span>
            <div className="text-2xl sm:text-3xl font-extrabold font-display text-white tracking-tight mt-0.5 tabular-nums">
              {role === "admin_ops"
                ? `${periodOrders.length} commande${periodOrders.length > 1 ? "s" : ""}`
                : formatFCFA(mainAmount)}
            </div>
            <span className="text-[11px] font-semibold text-white/80 mt-0.5 block">
              {mainCounterText}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setCustomError(null);
              setIsDrawerOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-[11px] sm:text-xs font-bold transition-colors shrink-0 active:scale-95"
            aria-label="Ouvrir le sélecteur de période et calendrier"
          >
            <Calendar className="w-3.5 h-3.5 text-menthe shrink-0" />
            <span className="max-w-[155px] truncate">{activeSelectionLabel}</span>
            <ChevronDown className="w-3.5 h-3.5 text-white/70 shrink-0" />
          </button>
        </div>

        {/* Sous-métriques propres à chaque espace sur la période sélectionnée */}
        {role === "revendeur" && (
          <div className="space-y-3 pt-3 border-t border-white/10">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[11px] text-nuit-300 block">
                  Gain livré / payé {tierTag}
                </span>
                <span className="font-extrabold font-display text-white text-sm sm:text-base tabular-nums">
                  {formatFCFA(vendorPayableGains)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-nuit-300 block">
                  Gain en cours {tierTag}
                </span>
                <span className="font-extrabold font-display text-white text-sm sm:text-base">
                  {formatFCFA(vendorPendingGains)}
                </span>
              </div>
            </div>

            {onOpenUpgradePro && (
              <button
                type="button"
                onClick={onOpenUpgradePro}
                className="w-full py-2.5 px-3 rounded-xl bg-menthe hover:bg-menthe-600 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
              >
                <Crown className="w-3.5 h-3.5" />
                <span>
                  {vendorTier === "pro"
                    ? "Passer à Vendeur Pro+ (complément 25 000 FCFA)"
                    : "Passer au plan Pro / Pro+ (dès 25 000 FCFA)"}
                </span>
              </button>
            )}
          </div>
        )}

        {role === "livreur" && (
          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10 text-xs">
            <div>
              <span className="text-[11px] text-nuit-300 block">
                Colis livrés (période)
              </span>
              <span className="font-extrabold font-display text-white text-sm sm:text-base">
                {delivered.length} colis
              </span>
            </div>
            <div>
              <span className="text-[11px] text-nuit-300 block">
                Annulées (période)
              </span>
              <span className="font-extrabold font-display text-white text-sm sm:text-base">
                {cancelled.length} annulée{cancelled.length > 1 ? "s" : ""}
              </span>
            </div>
          </div>
        )}

        {role === "admin" && (
          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10 text-xs">
            <div>
              <span className="text-[11px] text-nuit-300 block">
                Cash à vérifier (période)
              </span>
              <span className="font-extrabold font-display text-white text-sm sm:text-base">
                {formatFCFA(adminCashToVerify)}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-nuit-300 block">
                À verser Wave/OM (période)
              </span>
              <span className="font-extrabold font-display text-white text-sm sm:text-base tabular-nums">
                {formatFCFA(adminVendorsPayable)}
              </span>
            </div>
          </div>
        )}

        {/* Pour le Livreur : résumé compact des annulations sur la période */}
        {role === "livreur" && cancelled.length > 0 && (
          <div className="pt-2.5 border-t border-white/10 space-y-1.5">
            {cancelled.slice(0, 2).map((o) => (
              <div
                key={o.id}
                className="p-2 rounded-xl bg-white/5 border border-white/10 text-[11px] flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <AlertTriangle className="w-3 h-3 text-menthe shrink-0" />
                    <span className="truncate">
                      {o.id} — {o.cancellationReason || "Annulée"}
                    </span>
                  </span>
                  {o.cancellationDetails && (
                    <p className="text-[10px] text-nuit-300 truncate mt-0.5">
                      {o.cancellationDetails}
                    </p>
                  )}
                </div>
                <span className="text-[10px] text-nuit-300 shrink-0">
                  {formatDateSN(o.date)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* TIROIR / MENU CALENDRIER & PÉRIODES                       */}
      {/* ========================================================= */}
      {isDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-nuit/65 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setIsDrawerOpen(false)}
        >
          <div
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl border border-[#E5E7EB] space-y-4 max-h-[90vh] overflow-y-auto animate-in slide-in-from-bottom duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-[#F1F5F9]">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-menthe-700" />
                <h3 className="text-sm sm:text-base font-extrabold font-display text-nuit">
                  Calendrier &amp; Périodes
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                className="p-1.5 rounded-full text-nuit-400 hover:text-nuit hover:bg-[#F5F6F8]"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 1. Raccourcis de périodes */}
            <div className="space-y-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-nuit-400 block">
                Raccourcis rapides
              </span>
              <div className="grid grid-cols-2 gap-2">
                {PRESET_OPTIONS.map((opt) => {
                  const isSelected =
                    selection.type === "preset" && selection.key === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        onChangeSelection({ type: "preset", key: opt.key });
                        setIsDrawerOpen(false);
                      }}
                      className={`px-3 py-2.5 rounded-xl text-left text-xs font-bold flex items-center justify-between gap-1 transition-all ${
                        opt.key === "all" ? "col-span-2" : ""
                      } ${
                        isSelected
                          ? "bg-nuit text-white shadow-xs"
                          : "bg-[#F5F6F8] hover:bg-menthe-50/50 text-nuit border border-[#E5E7EB]"
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-menthe stroke-[3] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Choix personnalisé au format strict jour/mois/année */}
            <div className="pt-3 border-t border-[#F1F5F9] space-y-3">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-nuit-400 block">
                Date personnalisée (JJ/MM/AAAA)
              </span>

              <div className="p-1 bg-[#EEF2F6] rounded-xl grid grid-cols-2 gap-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setCustomMode("range");
                    setCustomError(null);
                  }}
                  className={`py-2 px-2 rounded-lg font-bold transition-all ${
                    customMode === "range"
                      ? "bg-white text-nuit shadow-2xs"
                      : "text-nuit-500 hover:text-nuit"
                  }`}
                >
                  Du ... au ...
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCustomMode("single");
                    setCustomError(null);
                  }}
                  className={`py-2 px-2 rounded-lg font-bold transition-all ${
                    customMode === "single"
                      ? "bg-white text-nuit shadow-2xs"
                      : "text-nuit-500 hover:text-nuit"
                  }`}
                >
                  Date précise
                </button>
              </div>

              {customMode === "range" ? (
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <label className="font-bold text-nuit block mb-1">
                      Du (jour/mois/année)
                    </label>
                    <input
                      type="text"
                      value={rangeStartStr}
                      onChange={(e) => {
                        setRangeStartStr(e.target.value);
                        setCustomError(null);
                      }}
                      placeholder="01/11/2026"
                      className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#E5E7EB] rounded-xl font-bold text-nuit focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe"
                    />
                    <input
                      type="date"
                      value={ddmmyyyyToIso(rangeStartStr)}
                      onChange={(e) => {
                        const formatted = isoToDDMMYYYY(e.target.value);
                        if (formatted) {
                          setRangeStartStr(formatted);
                          setCustomError(null);
                        }
                      }}
                      className="w-full mt-1.5 px-2 py-1 text-[11px] bg-white border border-[#E5E7EB] rounded-lg text-nuit-500"
                      aria-label="Choisir la date de début sur le calendrier"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-nuit block mb-1">
                      Au (jour/mois/année)
                    </label>
                    <input
                      type="text"
                      value={rangeEndStr}
                      onChange={(e) => {
                        setRangeEndStr(e.target.value);
                        setCustomError(null);
                      }}
                      placeholder="22/11/2026"
                      className="w-full px-3 py-2 bg-[#F5F6F8] border border-[#E5E7EB] rounded-xl font-bold text-nuit focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe"
                    />
                    <input
                      type="date"
                      value={ddmmyyyyToIso(rangeEndStr)}
                      onChange={(e) => {
                        const formatted = isoToDDMMYYYY(e.target.value);
                        if (formatted) {
                          setRangeEndStr(formatted);
                          setCustomError(null);
                        }
                      }}
                      className="w-full mt-1.5 px-2 py-1 text-[11px] bg-white border border-[#E5E7EB] rounded-lg text-nuit-500"
                      aria-label="Choisir la date de fin sur le calendrier"
                    />
                  </div>
                </div>
              ) : (
                <div className="text-xs">
                  <label className="font-bold text-nuit block mb-1">
                    Date précise (jour/mois/année)
                  </label>
                  <input
                    type="text"
                    value={singleDateStr}
                    onChange={(e) => {
                      setSingleDateStr(e.target.value);
                      setCustomError(null);
                    }}
                    placeholder="22/11/2026"
                    className="w-full px-3 py-2.5 bg-[#F5F6F8] border border-[#E5E7EB] rounded-xl font-bold text-nuit focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe"
                  />
                  <input
                    type="date"
                    value={ddmmyyyyToIso(singleDateStr)}
                    onChange={(e) => {
                      const formatted = isoToDDMMYYYY(e.target.value);
                      if (formatted) {
                        setSingleDateStr(formatted);
                        setCustomError(null);
                      }
                    }}
                    className="w-full mt-1.5 px-2.5 py-1.5 text-[11px] bg-white border border-[#E5E7EB] rounded-lg text-nuit-500"
                    aria-label="Choisir une date précise sur le calendrier"
                  />
                </div>
              )}

              {customError && (
                <p className="text-[11px] font-bold text-red-600 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{customError}</span>
                </p>
              )}

              <button
                type="button"
                onClick={handleApplyCustom}
                className="w-full py-3 px-4 rounded-xl bg-menthe hover:bg-menthe-600 text-white font-extrabold text-xs sm:text-sm shadow-2xs transition-all active:scale-[0.99]"
              >
                Appliquer la sélection
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
