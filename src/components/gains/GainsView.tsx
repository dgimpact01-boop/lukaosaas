"use client";

import React, { useState } from "react";
import { Banknote, Info, CheckCircle2, Zap, Lock, Crown } from "lucide-react";
import { Order, ReferralBonus, UrgentPayoutRequest, VendorTier } from "@/types";
import { ReferralCard } from "@/components/vendor/ReferralCard";
import { formatFCFA } from "@/lib/format/money";
import { formatDateSN } from "@/lib/format/date";

interface GainsViewProps {
  orders: Order[];
  vendorTier?: VendorTier;
  urgentRequests?: UrgentPayoutRequest[];
  referralCode?: string;
  referralsCount?: number;
  proReferralsCount?: number;
  referralBonuses?: ReferralBonus[];
  onRequestUrgentPayout?: (amount: number) => Promise<void> | void;
  onOpenUpgradePro?: () => void;
}

function getStartOfIsoWeek(d: Date): Date {
  const copy = new Date(d);
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day; // Lundi = début de semaine
  copy.setDate(copy.getDate() + diff);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function getNextMondayDate(d: Date): Date {
  const start = getStartOfIsoWeek(d);
  start.setDate(start.getDate() + 7);
  return start;
}

export function GainsView({
  orders,
  vendorTier = "simple",
  urgentRequests = [],
  referralCode,
  referralsCount = 0,
  proReferralsCount = 0,
  referralBonuses = [],
  onRequestUrgentPayout,
  onOpenUpgradePro,
}: GainsViewProps) {
  const tierTag = vendorTier === "pro" ? "(Pro)" : "(Simple)";
  const [subTab, setSubTab] = useState<"orders" | "history">("orders");
  const [urgentSubmitting, setUrgentSubmitting] = useState(false);
  const [urgentFeedback, setUrgentFeedback] = useState<string | null>(null);

  const startOfWeek = getStartOfIsoWeek(new Date());
  const nextMonday = getNextMondayDate(new Date());
  const usedUrgentThisWeek = urgentRequests.some(
    (req) => new Date(req.requestedAt) >= startOfWeek
  );

  // Exclure les commandes annulées de la liste des gains
  const activeOrders = orders.filter(
    (o) => o.deliveryStatus !== "Annulée" && o.deliveryStatus !== "Annulé"
  );

  const unpaidReferralAmount = referralBonuses
    .filter((b) => b.status === "a_payer")
    .reduce((sum, b) => sum + b.amount, 0);
  const paidReferralAmount = referralBonuses
    .filter((b) => b.status === "verse")
    .reduce((sum, b) => sum + b.amount, 0);

  // Soldes calculés en direct sur les commandes partagées + primes parrainage
  const payableAmount =
    activeOrders
      .filter(
        (o) =>
          (o.deliveryStatus === "Livrée" ||
            o.deliveryStatus === "Livré" ||
            o.cashCollectedByLukao) &&
          !o.vendorPaid
      )
      .reduce((sum, o) => sum + o.commissionTotal, 0) + unpaidReferralAmount;

  const pendingAmount = activeOrders
    .filter(
      (o) =>
        o.deliveryStatus !== "Livrée" &&
        o.deliveryStatus !== "Livré" &&
        !o.cashCollectedByLukao
    )
    .reduce((sum, o) => sum + o.commissionTotal, 0);

  const paidOrders = activeOrders.filter((o) => o.vendorPaid);
  const paidAmount =
    paidOrders.reduce((sum, o) => sum + o.commissionTotal, 0) + paidReferralAmount;

  return (
    <div className="space-y-4 animate-in fade-in duration-150">
      {/* 1. En-tête de section */}
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div>
          <h2 className="text-xl font-extrabold font-display text-nuit tracking-tight">
            Mes gains &amp; versements {tierTag}
          </h2>
          <p className="text-xs text-nuit-400 mt-1">
            Paiement manuel chaque fin de semaine via Wave ou Orange Money.
          </p>
        </div>
        {onOpenUpgradePro && (
          <button
            type="button"
            onClick={onOpenUpgradePro}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-nuit hover:bg-nuit-800 text-menthe text-xs font-extrabold shadow-xs transition-colors"
          >
            <Crown className="w-3.5 h-3.5" />
            <span>
              {vendorTier === "pro" ? "Passer à Pro+" : "Passer au plan Pro"}
            </span>
          </button>
        )}
      </div>

      {/* 2. Une seule carte sombre Bleu nuit (#0B1640) regroupant tous les soldes */}
      <div className="bg-nuit text-white rounded-3xl p-5 shadow-md">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-xs text-nuit-300 font-medium block">
              Gains « À payer » (cash encaissé)
            </span>
            <div className="text-3xl font-extrabold font-display text-menthe tracking-tight mt-1">
              {formatFCFA(payableAmount)}
            </div>
          </div>

          <div className="w-12 h-12 rounded-2xl bg-menthe/15 border border-menthe/25 flex items-center justify-center text-menthe shrink-0">
            <Banknote className="w-6 h-6 stroke-[2]" />
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-white/15 grid grid-cols-2 gap-4">
          <div>
            <span className="text-[11px] text-nuit-300 font-medium block">
              Gains « En attente »
            </span>
            <span className="text-base sm:text-lg font-extrabold font-display text-amber-400 mt-0.5 block">
              {formatFCFA(pendingAmount)}
            </span>
          </div>

          <div>
            <span className="text-[11px] text-nuit-300 font-medium block">
              Déjà versés (Total)
            </span>
            <span className="text-base sm:text-lg font-extrabold font-display text-white mt-0.5 block">
              {formatFCFA(paidAmount)}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Encart explicatif + Bouton Versement urgent (Vendeur Pro uniquement, 1x / semaine) */}
      {vendorTier === "pro" && (
        <div className="bg-white rounded-2xl p-4 border border-menthe/40 shadow-2xs space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-menthe-700" />
                <span className="text-xs sm:text-sm font-extrabold text-nuit">
                  Versement urgent (Avantage Vendeur Pro)
                </span>
              </div>
              <p className="text-[11px] text-nuit-500 mt-0.5">
                Disponible <strong>1 fois par semaine</strong> pour demander un virement
                Wave / Orange Money prioritaire à l&apos;administration Lukao.SN.
              </p>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-nuit text-menthe shrink-0">
              PRO
            </span>
          </div>

          {urgentFeedback && (
            <div className="p-2.5 rounded-xl bg-menthe-50 border border-menthe/40 text-[11px] font-bold text-menthe-800">
              {urgentFeedback}
            </div>
          )}

          <button
            type="button"
            disabled={usedUrgentThisWeek || urgentSubmitting || payableAmount <= 0}
            onClick={async () => {
              if (!onRequestUrgentPayout || usedUrgentThisWeek || payableAmount <= 0) return;
              setUrgentSubmitting(true);
              await onRequestUrgentPayout(payableAmount);
              setUrgentSubmitting(false);
              setUrgentFeedback(
                `Demande de versement urgent (${formatFCFA(payableAmount)}) envoyée à Lukao.SN. Prochaine disponibilité : ${formatDateSN(nextMonday)}.`
              );
            }}
            className={`w-full py-2.5 px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-colors ${
              usedUrgentThisWeek
                ? "bg-[#F1F5F9] text-nuit-400 border border-[#E5E7EB] cursor-not-allowed"
                : "bg-menthe hover:bg-menthe-600 text-nuit disabled:opacity-50"
            }`}
          >
            {usedUrgentThisWeek ? (
              <>
                <Lock className="w-3.5 h-3.5" />
                <span>
                  Versement urgent déjà utilisé cette semaine (dispo le{" "}
                  {formatDateSN(nextMonday)})
                </span>
              </>
            ) : (
              <>
                <Zap className="w-3.5 h-3.5" />
                <span>
                  {payableAmount > 0
                    ? `Demander un versement urgent (${formatFCFA(payableAmount)})`
                    : "Versement urgent (solde « À payer » requis)"}
                </span>
              </>
            )}
          </button>
        </div>
      )}

      <div className="p-3.5 rounded-2xl bg-sky-50/80 border border-sky-200 flex items-start gap-2.5 text-xs text-nuit">
        <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Un gain passe en <strong className="font-extrabold">« À payer »</strong> dès que la commande est livrée et le cash remis par le livreur à Lukao.
        </p>
      </div>

      {/* Carte Parrainage Vendeur (+1 000 FCFA à l'activation Pro) */}
      <ReferralCard
        referralCode={referralCode}
        referralsCount={referralsCount}
        proReferralsCount={proReferralsCount}
        bonuses={referralBonuses}
      />

      {/* 4. Deux onglets : Détail par commande / Versements reçus */}
      <div className="p-1 bg-[#EEF2F6] rounded-2xl grid grid-cols-2 gap-1 text-xs">
        <button
          onClick={() => setSubTab("orders")}
          className={`py-2.5 px-3 rounded-xl font-bold transition-all text-center ${
            subTab === "orders"
              ? "bg-white text-nuit shadow-2xs"
              : "text-nuit-500 hover:text-nuit"
          }`}
        >
          Détail par commande {tierTag}
        </button>
        <button
          onClick={() => setSubTab("history")}
          className={`py-2.5 px-3 rounded-xl font-bold transition-all text-center ${
            subTab === "history"
              ? "bg-white text-nuit shadow-2xs"
              : "text-nuit-500 hover:text-nuit"
          }`}
        >
          Versements reçus {tierTag}
        </button>
      </div>

      {/* 5. Liste selon l'onglet sélectionné */}
      {subTab === "orders" ? (
        <div className="space-y-2.5">
          {activeOrders.map((order) => {
            const isPayable =
              order.deliveryStatus === "Livrée" ||
              order.deliveryStatus === "Livré" ||
              order.cashCollectedByLukao;

            const paidOrders = activeOrders.filter((o) => o.vendorPaid);
  const paidAmount = paidOrders.reduce((sum, o) => sum + o.commissionTotal, 0);

  return (
              <div
                key={order.id}
                className="bg-white rounded-2xl p-4 border border-[#E5E7EB] shadow-2xs flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-extrabold font-mono text-xs sm:text-sm text-nuit">
                      {order.id}
                    </span>
                    {isPayable ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-menthe-50 text-menthe-700 border border-menthe/30">
                        À payer
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                        En attente
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-nuit-500 mt-1 truncate">
                    {order.customerName} • {order.articles[0]?.name || order.itemsSummary}
                  </p>
                  <span className="text-[10px] text-nuit-400 block mt-0.5">
                    {formatDateSN(order.date)}
                  </span>
                </div>

                <div className="text-right shrink-0">
                  <span
                    className={`text-sm sm:text-base font-extrabold font-display whitespace-nowrap ${
                      isPayable ? "text-menthe-700" : "text-nuit"
                    }`}
                  >
                    {formatFCFA(order.commissionTotal)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2.5">
          {paidOrders.length === 0 ? (
            <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB] text-center text-xs text-nuit-400">
              Aucun versement reçu pour le moment (0 FCFA).
            </div>
          ) : (
            paidOrders.map((order) => (
              <div
                key={order.id}
                className="bg-white rounded-2xl p-4 border border-[#E5E7EB] shadow-2xs flex items-center justify-between gap-3"
              >
                <div>
                  <div className="font-extrabold text-xs sm:text-sm text-nuit">
                    Commande {order.id}
                  </div>
                  <div className="text-[11px] text-nuit-400 mt-0.5">
                    Wave / Orange Money • Versé le {formatDateSN(order.date)}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-extrabold text-sm font-display text-nuit">
                    {formatFCFA(order.commissionTotal)}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-menthe-700 bg-menthe-50 px-2 py-0.5 rounded-full border border-menthe/30 mt-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Versé
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
