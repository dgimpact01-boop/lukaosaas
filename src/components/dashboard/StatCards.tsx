import React from "react";
import { DashboardStats } from "@/types";
import { formatFCFA } from "@/lib/format/money";

interface StatCardsProps {
  stats: DashboardStats;
}

export function StatCards({ stats }: StatCardsProps) {
  return (
    // Grille 2×2 sur mobile (iPhone 390px) et 4 colonnes sur desktop, aérée et épurée comme sur la maquette
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
      {/* 1. Commandes en attente */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 lg:p-6 border border-[#E5E7EB] shadow-sm hover:shadow transition-all duration-200 flex flex-col justify-between">
        <div>
          <span className="text-xs sm:text-sm font-medium text-nuit-500 block mb-2 sm:mb-3">
            Commandes en attente
          </span>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <span className="text-2xl sm:text-3xl lg:text-4xl font-bold font-display text-nuit tracking-tight">
              {stats.pendingOrdersCount}
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] sm:text-xs font-semibold bg-menthe-50 text-menthe-700 border border-menthe/30">
              {stats.pendingOrdersTrend}
            </span>
          </div>
        </div>

        <p className="text-[11px] sm:text-xs text-nuit-400 mt-3 sm:mt-4 pt-3 border-t border-[#F1F5F9] truncate">
          Paiement Wave/Orange Money en cours
        </p>
      </div>

      {/* 2. Gains de la semaine */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 lg:p-6 border border-[#E5E7EB] shadow-sm hover:shadow transition-all duration-200 flex flex-col justify-between">
        <div>
          <span className="text-xs sm:text-sm font-medium text-nuit-500 block mb-2 sm:mb-3">
            Gains de la semaine
          </span>

          <div className="flex flex-col gap-1 sm:gap-1.5">
            <span className="text-lg sm:text-2xl lg:text-3xl font-bold font-display text-nuit tracking-tight whitespace-nowrap truncate">
              {formatFCFA(stats.weeklyEarnings)}
            </span>
            <div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] sm:text-xs font-semibold bg-menthe-50 text-menthe-700 border border-menthe/30">
                <span>{stats.weeklyEarningsTrend}</span>
              </span>
            </div>
          </div>
        </div>

        <p className="text-[11px] sm:text-xs text-nuit-400 mt-3 sm:mt-4 pt-3 border-t border-[#F1F5F9] truncate">
          Total encaissé, clôture lundi
        </p>
      </div>

      {/* 3. Produits actifs */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 lg:p-6 border border-[#E5E7EB] shadow-sm hover:shadow transition-all duration-200 flex flex-col justify-between">
        <div>
          <span className="text-xs sm:text-sm font-medium text-nuit-500 block mb-2 sm:mb-3">
            Produits actifs
          </span>

          <div className="flex items-center gap-2">
            <span className="text-2xl sm:text-3xl lg:text-4xl font-bold font-display text-nuit tracking-tight">
              {stats.activeProductsCount}
            </span>
          </div>
        </div>

        <p className="text-[11px] sm:text-xs text-nuit-400 mt-3 sm:mt-4 pt-3 border-t border-[#F1F5F9] truncate">
          Produits actuellement en vente sur la marketplace
        </p>
      </div>

      {/* 4. Taux de conversion */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 lg:p-6 border border-[#E5E7EB] shadow-sm hover:shadow transition-all duration-200 flex flex-col justify-between">
        <div>
          <span className="text-xs sm:text-sm font-medium text-nuit-500 block mb-2 sm:mb-3">
            Taux de conversion
          </span>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <span className="text-2xl sm:text-3xl lg:text-4xl font-bold font-display text-nuit tracking-tight">
              {stats.conversionRate}%
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] sm:text-xs font-semibold bg-menthe-50 text-menthe-700 border border-menthe/30">
              {stats.conversionRateTrend}
            </span>
          </div>
        </div>

        <p className="text-[11px] sm:text-xs text-nuit-400 mt-3 sm:mt-4 pt-3 border-t border-[#F1F5F9] truncate">
          Commandes livrées avec succès
        </p>
      </div>
    </div>
  );
}
