"use client";

import React from "react";
import { Wallet, Clock } from "lucide-react";
import { formatFCFA } from "@/lib/format/money";
import { VendorTier } from "@/types";

interface VendorFinancialCardsProps {
  payableAmount?: number;
  pendingAmount?: number;
  vendorTier?: VendorTier;
}

export function VendorFinancialCards({
  payableAmount = 0,
  pendingAmount = 0,
  vendorTier = "simple",
}: VendorFinancialCardsProps) {
  const tierTag = vendorTier === "pro" ? "(Pro)" : "(Simple)";

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4">
      {/* 1. Carte Paiement encaissé en attente */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] shadow-xs flex flex-col justify-between">
        <div className="flex items-start justify-between">
          <span className="text-xs sm:text-sm font-medium text-nuit-500 leading-tight">
            Paiement encaissé en attente {tierTag}
          </span>
          <div className="w-8 h-8 rounded-xl bg-menthe-50 text-menthe-700 border border-menthe/30 flex items-center justify-center shrink-0">
            <Wallet className="w-4 h-4 stroke-[2.2]" />
          </div>
        </div>

        <div className="mt-3">
          <div className="text-lg sm:text-2xl font-extrabold text-menthe-700 font-display tracking-tight">
            {formatFCFA(payableAmount)}
          </div>
          <span className="text-[11px] text-nuit-400 mt-1 block">
            Versement dimanche (Wave/OM hors plateforme)
          </span>
        </div>
      </div>

      {/* 2. Carte Gain en cours */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] shadow-xs flex flex-col justify-between">
        <div className="flex items-start justify-between">
          <span className="text-xs sm:text-sm font-medium text-nuit-500 leading-tight">
            Gain en cours {tierTag}
          </span>
          <div className="w-8 h-8 rounded-xl bg-menthe-50 text-menthe-700 border border-menthe/30 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4 stroke-[2.2]" />
          </div>
        </div>

        <div className="mt-3">
          <div className="text-lg sm:text-2xl font-extrabold text-nuit font-display tracking-tight">
            {formatFCFA(pendingAmount)}
          </div>
          <span className="text-[11px] text-nuit-400 mt-1 block">
            Commandes en cours
          </span>
        </div>
      </div>
    </div>
  );
}
