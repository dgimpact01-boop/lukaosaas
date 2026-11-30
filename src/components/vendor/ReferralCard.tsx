"use client";

import React, { useState } from "react";
import { Gift, Copy, Check, Users, Crown, Wallet } from "lucide-react";
import { ReferralBonus } from "@/types";
import { formatFCFA } from "@/lib/format/money";

interface ReferralCardProps {
  referralCode?: string;
  referralsCount: number;
  proReferralsCount: number;
  bonuses: ReferralBonus[];
}

export function ReferralCard({
  referralCode,
  referralsCount,
  proReferralsCount,
  bonuses,
}: ReferralCardProps) {
  const [copied, setCopied] = useState(false);

  const code = referralCode || "LK-VENDEUR";
  const referralUrl = `https://lukaosaas.vercel.app/?ref=${code}`;
  const totalBonusFCFA = bonuses.reduce((sum, b) => sum + b.amount, 0);

  const handleCopy = () => {
    if (navigator?.clipboard?.writeText) {
      void navigator.clipboard.writeText(referralUrl);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] shadow-xs space-y-3.5 min-w-0 max-w-full overflow-hidden">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#0B1640] text-[#3DDC97] flex items-center justify-center shrink-0">
            <Gift className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold font-display text-[#0B1640] leading-tight">
              Parrainage Vendeur
            </h3>
            <p className="text-[11px] text-[#5B6488] mt-0.5">
              Gagnez <strong className="text-[#0F7A4F]">+1 000 FCFA</strong> dès qu&apos;un filleul passe au plan Pro ou Pro+.
            </p>
          </div>
        </div>
        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E9FBF3] text-[#0F7A4F] border border-[#3DDC97]/40 shrink-0">
          +1 000 FCFA
        </span>
      </div>

      {/* Lien personnel + bouton Copier */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-0">
        <input
          type="text"
          readOnly
          value={referralUrl}
          aria-label="Votre lien de parrainage Lukao.SN"
          className="flex-1 min-w-0 w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] text-base font-mono font-semibold text-[#0B1640] truncate focus:outline-none"
        />
        <button
          type="button"
          onClick={handleCopy}
          className="px-4 py-2.5 rounded-xl bg-[#3DDC97] hover:bg-[#2BC583] text-[#0B1640] font-extrabold text-xs flex items-center justify-center gap-1.5 shrink-0 transition-colors active:scale-95"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Lien copié !</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copier le lien</span>
            </>
          )}
        </button>
      </div>

      {/* 3 compteurs : Filleuls inscrits, Passés Pro, Primes gagnées */}
      <div className="grid grid-cols-3 gap-2 pt-1">
        <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#F1F5F9] text-center">
          <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-[#5B6488]">
            <Users className="w-3 h-3 text-[#0B1640]" />
            <span>Inscrits</span>
          </div>
          <div className="text-base font-extrabold font-display text-[#0B1640] mt-0.5">
            {referralsCount}
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#F1F5F9] text-center">
          <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-[#5B6488]">
            <Crown className="w-3 h-3 text-[#0F7A4F]" />
            <span>Passés Pro</span>
          </div>
          <div className="text-base font-extrabold font-display text-[#0F7A4F] mt-0.5">
            {proReferralsCount}
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-[#E9FBF3] border border-[#3DDC97]/35 text-center">
          <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-[#0F7A4F]">
            <Wallet className="w-3 h-3" />
            <span>Primes</span>
          </div>
          <div className="text-sm sm:text-base font-extrabold font-display text-[#0B1640] mt-0.5 truncate">
            {formatFCFA(totalBonusFCFA)}
          </div>
        </div>
      </div>
    </div>
  );
}
