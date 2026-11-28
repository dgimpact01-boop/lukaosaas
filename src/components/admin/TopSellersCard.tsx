"use client";

import React, { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Trophy,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronRight,
  Search,
  X,
} from "lucide-react";
import { Order, TeamMember } from "@/types";
import { PeriodSelection, getPeriodLabel } from "@/lib/format/period";
import { formatFCFA } from "@/lib/format/money";

interface TopSellersCardProps {
  periodOrders: Order[];
  periodSelection: PeriodSelection;
  team: TeamMember[];
}

interface SellerRankItem {
  rank: number;
  name: string;
  totalGenerated: number;
  deliveredCount: number;
  status: "actif" | "suspendu" | "en_attente" | "refuse";
}

export function TopSellersCard({
  periodOrders,
  periodSelection,
  team,
}: TopSellersCardProps) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Bloquer totalement le défilement de l'arrière-plan + fermeture via la touche Échap
  useEffect(() => {
    if (!isDrawerOpen) return;

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsDrawerOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDrawerOpen]);

  const periodLabel = getPeriodLabel(periodSelection);

  // Classement complet de TOUS les vendeurs enregistrés (y compris ceux à 0 FCFA et 0 livraison sur la période)
  const fullRanking: SellerRankItem[] = useMemo(() => {
    const deliveredOrders = periodOrders.filter(
      (o) => o.deliveryStatus === "Livrée" || o.deliveryStatus === "Livré"
    );

    const byVendor = new Map<
      string,
      {
        name: string;
        totalGenerated: number;
        deliveredCount: number;
        status: "actif" | "suspendu" | "en_attente" | "refuse";
      }
    >();

    // 1. Initialiser tous les vendeurs enregistrés dans l'équipe à 0 FCFA / 0 livraison
    team
      .filter((m) => m.role === "Vendeur")
      .forEach((m) => {
        byVendor.set(m.name.toLowerCase(), {
          name: m.name,
          totalGenerated: 0,
          deliveredCount: 0,
          status: m.status,
        });
      });

    // 2. Additionner les commandes livrées de la période (sans effacer les vendeurs suspendus)
    deliveredOrders.forEach((o) => {
      const vName = o.vendorName || "Moussa Diop";
      const key = vName.toLowerCase();
      const existing = byVendor.get(key);
      if (existing) {
        existing.totalGenerated += o.totalAmount;
        existing.deliveredCount += 1;
      } else {
        byVendor.set(key, {
          name: vName,
          totalGenerated: o.totalAmount,
          deliveredCount: 1,
          status: "actif",
        });
      }
    });

    // 3. Trier par montant généré en FCFA décroissant, puis nombre de livraisons, puis nom
    const sorted = Array.from(byVendor.values()).sort((a, b) => {
      if (b.totalGenerated !== a.totalGenerated) {
        return b.totalGenerated - a.totalGenerated;
      }
      if (b.deliveredCount !== a.deliveredCount) {
        return b.deliveredCount - a.deliveredCount;
      }
      return a.name.localeCompare(b.name, "fr");
    });

    return sorted.map((item, idx) => ({
      ...item,
      rank: idx + 1,
    }));
  }, [periodOrders, team]);

  const topThree = fullRanking.slice(0, 3);

  const filteredRanking = useMemo(() => {
    if (!searchQuery.trim()) return fullRanking;
    const q = searchQuery.toLowerCase().trim();
    return fullRanking.filter((s) => s.name.toLowerCase().includes(q));
  }, [fullRanking, searchQuery]);

  const renderStatusBadge = (status: SellerRankItem["status"]) => {
    if (status === "actif") {
      return (
        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-menthe-50 text-menthe-700 border border-menthe/30 shrink-0">
          <CheckCircle2 className="w-2.5 h-2.5" />
          Actif
        </span>
      );
    }
    if (status === "suspendu") {
      return (
        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-full text-[9px] font-extrabold bg-red-600 text-white shrink-0">
          <XCircle className="w-2.5 h-2.5" />
          Suspendu
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
        <Clock className="w-2.5 h-2.5" />
        En attente
      </span>
    );
  };

  return (
    <>
      {/* ========================================================= */}
      {/* CARTE PRINCIPALE COMPACTE : TOP 3 MEILLEURS VENDEURS      */}
      {/* ========================================================= */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] shadow-2xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-nuit text-menthe flex items-center justify-center shrink-0">
              <Trophy className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold font-display text-nuit truncate">
                Top 3 Meilleurs Vendeurs
              </h3>
              <span className="text-[11px] text-nuit-400 block truncate">
                Commandes livrées • {periodLabel}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setIsDrawerOpen(true);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#F8FAFC] hover:bg-menthe-50 border border-[#E5E7EB] hover:border-menthe text-[11px] font-extrabold text-nuit shrink-0 transition-colors active:scale-95"
          >
            <span>Voir tout le classement</span>
            <ChevronRight className="w-3.5 h-3.5 text-menthe-700" />
          </button>
        </div>

        {/* Top 3 compact */}
        {topThree.length === 0 ? (
          <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#F1F5F9] text-center text-xs text-nuit-400">
            Aucun vendeur enregistré.
          </div>
        ) : (
          <div className="space-y-2">
            {topThree.map((seller) => (
              <div
                key={seller.name}
                className="p-3 rounded-xl bg-[#F8FAFC] border border-[#F1F5F9] flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-full text-xs font-black flex items-center justify-center shrink-0 ${
                      seller.rank === 1
                        ? "bg-nuit text-menthe ring-2 ring-menthe/40"
                        : seller.rank === 2
                        ? "bg-menthe-50 text-menthe-700 border border-menthe/40"
                        : "bg-white text-nuit border border-[#E5E7EB]"
                    }`}
                  >
                    {seller.rank}
                  </span>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs sm:text-sm font-extrabold text-nuit truncate">
                        {seller.name}
                      </span>
                      {renderStatusBadge(seller.status)}
                    </div>
                    <span className="text-[11px] text-nuit-500 block mt-0.5">
                      {seller.deliveredCount} commande
                      {seller.deliveredCount > 1 ? "s" : ""} livrée
                      {seller.deliveredCount > 1 ? "s" : ""}
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span
                    className={`text-sm font-extrabold font-display block ${
                      seller.totalGenerated > 0 ? "text-nuit" : "text-nuit-400"
                    }`}
                  >
                    {formatFCFA(seller.totalGenerated)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* FENÊTRE / TIROIR DU CLASSEMENT COMPLET + RECHERCHE        */}
      {/* Rendue via Portal sur document.body pour couvrir tout     */}
      {/* l'écran (y compris la barre supérieure et inférieure)     */}
      {/* ========================================================= */}
      {isDrawerOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Classement complet des vendeurs"
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-[#0B1640]/75 backdrop-blur-md touch-none overscroll-none animate-in fade-in duration-150 sm:p-4"
            onClick={() => setIsDrawerOpen(false)}
          >
            <div
              className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#E5E7EB] overflow-hidden flex flex-col max-h-[85vh] animate-in slide-in-from-bottom duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* En-tête fixe du tiroir */}
              <div className="shrink-0 p-5 pb-3 border-b border-[#F1F5F9] flex items-start justify-between gap-2 bg-white">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-nuit text-menthe flex items-center justify-center shrink-0">
                    <Trophy className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-extrabold font-display text-nuit truncate">
                      Classement complet des vendeurs
                    </h3>
                    <p className="text-[11px] text-nuit-400 truncate">
                      {fullRanking.length} vendeurs enregistrés • {periodLabel}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  className="p-2 rounded-full text-nuit-400 hover:text-nuit hover:bg-[#F8FAFC] transition-colors shrink-0"
                  aria-label="Fermer le classement"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Barre de recherche fixe par nom */}
              <div className="shrink-0 px-5 py-3 bg-white border-b border-[#F1F5F9]">
                <div className="relative">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-nuit-400 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Rechercher un vendeur par nom..."
                    className="w-full pl-10 pr-9 py-2.5 bg-[#F8FAFC] border border-[#E5E7EB] rounded-2xl text-xs font-medium text-nuit placeholder:text-nuit-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-nuit-400 hover:text-nuit hover:bg-[#E5E7EB]/50"
                      aria-label="Effacer la recherche"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Liste scrollable UNIQUEMENT ici : du 1er jusqu'au dernier vendeur (y compris 0 FCFA / 0 livraison) */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-5 pt-3 space-y-2 bg-white">
                {filteredRanking.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-[#F8FAFC] border border-[#E5E7EB] text-center text-xs text-nuit-400">
                    Aucun vendeur ne correspond à « {searchQuery} ».
                  </div>
                ) : (
                  filteredRanking.map((seller) => (
                    <div
                      key={seller.name}
                      className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                        seller.status === "suspendu"
                          ? "bg-red-50/25 border-red-200"
                          : "bg-white border-[#E5E7EB]"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-full text-xs font-black flex items-center justify-center shrink-0 ${
                            seller.rank === 1
                              ? "bg-nuit text-menthe ring-2 ring-menthe/40"
                              : seller.rank === 2
                              ? "bg-menthe-50 text-menthe-700 border border-menthe/40"
                              : seller.rank === 3
                              ? "bg-[#F8FAFC] text-nuit border border-nuit/20"
                              : "bg-[#F8FAFC] text-nuit-500 border border-[#E5E7EB]"
                          }`}
                        >
                          {seller.rank}
                        </span>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs sm:text-sm font-extrabold text-nuit truncate">
                              {seller.name}
                            </span>
                            {renderStatusBadge(seller.status)}
                          </div>
                          <span className="text-[11px] text-nuit-500 block mt-0.5">
                            {seller.deliveredCount}{" "}
                            {seller.deliveredCount > 1
                              ? "commandes livrées"
                              : "commande livrée"}
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`text-sm font-extrabold font-display block ${
                            seller.totalGenerated > 0
                              ? "text-nuit"
                              : "text-nuit-400"
                          }`}
                        >
                          {formatFCFA(seller.totalGenerated)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
