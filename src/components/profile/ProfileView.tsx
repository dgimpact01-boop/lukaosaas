"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Smartphone,
  MessageCircle,
  Mail,
  Copy,
  Check,
  Headphones,
  ExternalLink,
  Send,
} from "lucide-react";

import { ReferralBonus, TeamMember } from "@/types";
import { ReferralCard } from "@/components/vendor/ReferralCard";
import { TelegramSyncCard } from "@/components/profile/TelegramSyncCard";

interface ProfileViewProps {
  profile?: TeamMember | null;
  referralsCount?: number;
  proReferralsCount?: number;
  referralBonuses?: ReferralBonus[];
  onSaveTelegramChatId?: (chatId: string) => Promise<boolean>;
  onSyncedTelegramChatId?: (chatId: string) => void;
}

const SUPPORT_EMAIL = "lukaoacademy@gmail.com";

export function ProfileView({
  profile,
  referralsCount = 0,
  proReferralsCount = 0,
  referralBonuses = [],
  onSaveTelegramChatId,
  onSyncedTelegramChatId,
}: ProfileViewProps) {
  const displayName = profile?.name || "Vendeur Lukao.SN";
  const displayPhone = profile?.phone || "+221 ";
  const displayCity = profile?.city || "Dakar, Sénégal";
  const isPending = profile?.status === "en_attente";
  const isPro = profile?.vendorTier === "pro";
  const initials =
    displayName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || "LK";

  const WHATSAPP_URL =
    "https://wa.me/221784243160?text=" +
    encodeURIComponent(
      `Bonjour l'équipe Support Lukao.SN, je suis ${displayName} et j'ai besoin d'aide concernant mon compte.`
    );

  const [operator, setOperator] = useState<"wave" | "orange_money">("wave");
  const [payoutPhone, setPayoutPhone] = useState(displayPhone);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);
  const [telegramChatIdInput, setTelegramChatIdInput] = useState(
    profile?.telegramChatId || ""
  );
  const [savingTelegram, setSavingTelegram] = useState(false);
  const [telegramSavedMsg, setTelegramSavedMsg] = useState<string | null>(null);

  const handleSaveTelegram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveTelegramChatId || savingTelegram) return;
    setSavingTelegram(true);
    setTelegramSavedMsg(null);
    const ok = await onSaveTelegramChatId(telegramChatIdInput.trim());
    setSavingTelegram(false);
    setTelegramSavedMsg(
      ok
        ? "ID Telegram enregistré avec succès ✓"
        : "Impossible d'enregistrer votre ID Telegram pour le moment."
    );
    setTimeout(() => setTelegramSavedMsg(null), 3500);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const handleCopyEmail = () => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(SUPPORT_EMAIL);
    }
    setEmailCopied(true);
    setTimeout(() => setEmailCopied(false), 2500);
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-150">
      {/* 1. Carte d'identité du vendeur */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] shadow-2xs flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-nuit text-white font-extrabold text-xl font-display flex items-center justify-center shrink-0 shadow-xs">
          {initials}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base sm:text-lg font-extrabold font-display text-nuit leading-tight">
              {displayName}
            </h2>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                isPending
                  ? "bg-menthe-50 text-menthe-700 border-menthe/30"
                  : "bg-menthe-50 text-menthe-700 border-menthe/30"
              }`}
            >
              <CheckCircle2 className="w-3 h-3 stroke-[2.5]" />
              {isPending ? "En attente" : "Validé"}
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                isPro
                  ? "bg-nuit text-white"
                  : "bg-[#F4F1EE] text-nuit border border-[#E6E1DB]"
              }`}
            >
              {isPro ? "Vendeur Pro" : "Plan Simple (S)"}
            </span>
          </div>
          <p className="text-xs text-nuit-500 font-medium mt-1">
            {displayPhone}
          </p>
          <p className="text-xs text-nuit-400 mt-0.5">
            {displayCity} • Rôle : {profile?.role || "Vendeur"}
          </p>
          {!isPro && (
            <p className="text-[11px] text-nuit-500 mt-1.5 bg-[#F8F7F6] border border-[#EAE7E3] rounded-lg px-2.5 py-1 inline-block">
              Le badge <strong className="text-nuit">(S)</strong> dans l&apos;en-tête indique votre <strong className="text-nuit">Plan Simple</strong> (gratuit).
            </p>
          )}
        </div>
      </div>

      {/* 1b. Carte Parrainage Vendeur (+1 000 FCFA à l'activation Pro) */}
      <ReferralCard
        referralCode={profile?.referralCode}
        referralsCount={referralsCount}
        proReferralsCount={proReferralsCount}
        bonuses={referralBonuses}
      />

      {/* 1c. Synchronisation Telegram 1 clic (@lukao_sn_bot) + saisie manuelle de secours */}
      <TelegramSyncCard
        profileId={profile?.id}
        telegramChatId={profile?.telegramChatId}
        role="revendeur"
        onSaveTelegramChatId={onSaveTelegramChatId}
        onSyncedChatId={onSyncedTelegramChatId}
      />

      {/* 2. Bloc Compte Mobile Money (Versements) */}
      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] shadow-2xs space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm sm:text-base font-extrabold font-display text-nuit">
            Compte Mobile Money (Versements)
          </h3>
          <Smartphone className="w-4 h-4 text-menthe-700 shrink-0" />
        </div>

        <p className="text-xs text-nuit-400 -mt-2">
          Ce numéro recevra vos gains chaque fin de semaine (paiement manuel hors plateforme).
        </p>

        {/* Choix Wave ou Orange Money */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setOperator("wave")}
            className={`py-3 px-3 rounded-2xl border-2 flex items-center justify-center gap-2 text-xs sm:text-sm font-bold transition-all ${
              operator === "wave"
                ? "border-[#0EA5E9] bg-nuit-50/30 text-nuit shadow-2xs"
                : "border-[#E5E7EB] bg-white text-nuit-500 hover:bg-[#F5F6F8]"
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-[#0EA5E9] shrink-0" />
            <span>Wave</span>
          </button>

          <button
            type="button"
            onClick={() => setOperator("orange_money")}
            className={`py-3 px-3 rounded-2xl border-2 flex items-center justify-center gap-2 text-xs sm:text-sm font-bold transition-all ${
              operator === "orange_money"
                ? "border-[#F97316] bg-menthe-50/30 text-nuit shadow-2xs"
                : "border-[#E5E7EB] bg-white text-nuit-500 hover:bg-[#F5F6F8]"
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-[#F97316] shrink-0" />
            <span>Orange Money</span>
          </button>
        </div>

        {/* Champ Numéro de réception */}
        <div>
          <label className="text-xs font-bold text-nuit block mb-1.5">
            Numéro de réception
          </label>
          <input
            type="tel"
            value={payoutPhone}
            onChange={(e) => setPayoutPhone(e.target.value)}
            placeholder="+221 77 458 90 12"
            className="w-full px-3.5 py-3 bg-[#F5F6F8] border border-[#E5E7EB] rounded-xl text-sm font-bold text-nuit focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe"
          />
        </div>

        {/* Bouton Enregistrer le numéro de paiement */}
        <button
          type="submit"
          className="w-full py-3.5 px-4 rounded-xl bg-nuit hover:bg-nuit-800 text-white font-bold text-xs sm:text-sm shadow-xs transition-all active:scale-[0.99]"
        >
          {savedSuccess
            ? "✓ Numéro de paiement enregistré"
            : "Enregistrer le numéro de paiement"}
        </button>
      </form>

      {/* 3. Bloc Contact & Support Lukao */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] shadow-2xs space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold font-display text-nuit">
              Contact &amp; Support Lukao
            </h3>
            <p className="text-xs text-nuit-400 mt-0.5">
              Une question sur une commande ou un versement ? Notre équipe à Dakar vous répond.
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-menthe-50 text-menthe-700 border border-menthe/30 flex items-center justify-center shrink-0">
            <Headphones className="w-4 h-4" />
          </div>
        </div>

        {/* Bouton WhatsApp direct */}
        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full py-3 px-4 rounded-xl bg-menthe hover:bg-menthe-600 text-white font-extrabold text-xs sm:text-sm shadow-2xs transition-all active:scale-[0.99] flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <MessageCircle className="w-5 h-5 stroke-[2.4] shrink-0" />
            <div className="text-left min-w-0">
              <span className="block leading-tight">Support WhatsApp Lukao</span>
              <span className="block text-[11px] font-semibold text-nuit/80 mt-0.5">
                +221 78 424 31 60
              </span>
            </div>
          </div>
          <ExternalLink className="w-4 h-4 shrink-0 opacity-80" />
        </a>

        {/* Ligne E-mail direct + bouton Copier */}
        <div className="p-3 rounded-xl bg-[#F5F6F8] border border-[#E5E7EB] flex items-center justify-between gap-2">
          <a
            href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Support Vendeur Lukao")}`}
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
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-white hover:bg-menthe-50 text-nuit border border-[#E5E7EB] transition-colors shrink-0 active:scale-95"
            title="Copier l'adresse e-mail"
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
    </div>
  );
}
