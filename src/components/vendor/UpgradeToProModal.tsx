"use client";

import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Crown,
  CheckCircle2,
  MessageCircle,
  ExternalLink,
  Zap,
  GraduationCap,
  Users,
  Calendar,
  Sparkles,
} from "lucide-react";
import { VendorTier } from "@/types";
import { formatFCFA } from "@/lib/format/money";

interface UpgradeToProModalProps {
  isOpen: boolean;
  onClose: () => void;
  vendorName?: string;
  vendorEmail?: string;
  currentTier?: VendorTier;
}

export function UpgradeToProModal({
  isOpen,
  onClose,
  vendorName = "Vendeur",
  vendorEmail = "",
  currentTier = "simple",
}: UpgradeToProModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === "undefined") return null;

  const isAlreadyPro = currentTier === "pro";
  const identityText = vendorEmail
    ? `${vendorName} / ${vendorEmail}`
    : vendorName;

  const waProMsg = `Bonjour l'équipe Lukao.SN, je suis ${identityText} et je souhaite passer au plan Vendeur Pro à 25 000 FCFA (paiement unique). Merci de m'indiquer la marche à suivre.`;
  const waProPlusMsg = isAlreadyPro
    ? `Bonjour l'équipe Lukao.SN, je suis ${identityText} (déjà Vendeur Pro à 25 000 FCFA) et je souhaite passer au plan Vendeur Pro+ en payant uniquement le complément de 25 000 FCFA. Merci de m'indiquer la marche à suivre.`
    : `Bonjour l'équipe Lukao.SN, je suis ${identityText} et je souhaite passer directement au plan Vendeur Pro+ à 50 000 FCFA (paiement unique avec formation de A à Z et séances du dimanche). Merci de m'indiquer la marche à suivre.`;

  const waProUrl = `https://wa.me/221784243160?text=${encodeURIComponent(waProMsg)}`;
  const waProPlusUrl = `https://wa.me/221784243160?text=${encodeURIComponent(waProPlusMsg)}`;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Plans Vendeurs Lukao.SN"
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-[#0B1640]/75 backdrop-blur-md touch-none overscroll-none sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-4xl rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#E5E7EB] overflow-hidden flex flex-col max-h-[90vh] animate-in slide-in-from-bottom duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* En-tête fixe Bleu nuit */}
        <div className="shrink-0 bg-[#0B1640] text-white p-5 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#3DDC97] text-[#0B1640] flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#3DDC97]/20 text-[#3DDC97] border border-[#3DDC97]/30 uppercase">
                Lukao.SN • Plans Vendeurs (Paiement unique)
              </span>
              <h3 className="text-base sm:text-lg font-extrabold font-display mt-1">
                Choisissez ou faites évoluer votre plan vendeur
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-1.5 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenu défilant interne */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-5 space-y-4">
          {isAlreadyPro && (
            <div className="p-3.5 rounded-2xl bg-[#E9FBF3] border border-[#3DDC97]/50 text-xs text-[#0B1640] flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-[#0F7A4F] shrink-0 mt-0.5" />
              <span>
                Vous possédez déjà le plan <strong>Vendeur Pro (25 000 FCFA)</strong>.
                Vous pouvez passer à <strong>Vendeur Pro+</strong> en payant uniquement la
                différence de <strong>25 000 FCFA de complément</strong> !
              </span>
            </div>
          )}

          {/* 3 cartes côte à côte : Simple, Pro, Pro+ */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
            {/* 1. Vendeur Simple */}
            <div className="rounded-2xl p-4 border border-[#E5E7EB] bg-[#F8FAFC] flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold font-display text-sm text-[#0B1640]">
                    Vendeur Simple
                  </span>
                  {!isAlreadyPro && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-white border border-[#E5E7EB] text-[#0B1640]">
                      Actuel
                    </span>
                  )}
                </div>
                <div>
                  <div className="text-2xl font-extrabold font-display text-[#0B1640]">
                    {formatFCFA(0)}
                  </div>
                  <span className="text-[11px] text-[#5B6488]">Gratuit</span>
                </div>
                <ul className="space-y-2 text-xs text-[#0B1640] pt-2 border-t border-[#E5E7EB]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0F7A4F] shrink-0 mt-0.5" />
                    <span>Catalogue produits &amp; suivi commandes temps réel</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0F7A4F] shrink-0 mt-0.5" />
                    <span>Commissions standards &amp; retraits hebdomadaires</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0F7A4F] shrink-0 mt-0.5" />
                    <span>Support client standard</span>
                  </li>
                </ul>
              </div>
              <button
                type="button"
                disabled
                className="w-full py-2.5 rounded-xl bg-white border border-[#E5E7EB] text-[#5B6488] text-xs font-bold cursor-default"
              >
                {!isAlreadyPro ? "Votre plan actuel" : "Inclus"}
              </button>
            </div>

            {/* 2. Vendeur Pro */}
            <div className="rounded-2xl p-4 border-2 border-[#0B1640] bg-white flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold font-display text-sm text-[#0B1640] inline-flex items-center gap-1">
                    <Crown className="w-4 h-4 text-[#0F7A4F]" />
                    <span>Vendeur Pro</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#0B1640] text-[#3DDC97]">
                    {isAlreadyPro ? "Actuel" : "Populaire"}
                  </span>
                </div>
                <div>
                  <div className="text-2xl font-extrabold font-display text-[#0B1640]">
                    {formatFCFA(25000)}
                  </div>
                  <span className="text-[11px] font-bold text-[#0F7A4F]">
                    Paiement unique (sans abonnement)
                  </span>
                </div>
                <ul className="space-y-2 text-xs text-[#0B1640] pt-2 border-t border-[#F1F5F9]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0F7A4F] shrink-0 mt-0.5" />
                    <span>
                      <strong>Mêmes commissions &amp; gains élevés</strong> que Pro+
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Users className="w-3.5 h-3.5 text-[#0F7A4F] shrink-0 mt-0.5" />
                    <span>Communauté d&apos;entrepreneurs Lukao Academy</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Zap className="w-3.5 h-3.5 text-[#0F7A4F] shrink-0 mt-0.5" />
                    <span>Versement urgent hebdomadaire + badge Vendeur Pro</span>
                  </li>
                </ul>
              </div>
              {isAlreadyPro ? (
                <button
                  type="button"
                  disabled
                  className="w-full py-2.5 rounded-xl bg-[#E9FBF3] border border-[#3DDC97]/40 text-[#0F7A4F] text-xs font-extrabold cursor-default"
                >
                  ✓ Plan actif
                </button>
              ) : (
                <a
                  href={waProUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-3 rounded-xl bg-[#3DDC97] hover:bg-[#2BC583] text-[#0B1640] font-extrabold text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Choisir Vendeur Pro</span>
                  <ExternalLink className="w-3 h-3 opacity-80" />
                </a>
              )}
            </div>

            {/* 3. Vendeur Pro+ */}
            <div className="rounded-2xl p-4 border-2 border-[#3DDC97] bg-[#0B1640] text-white flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold font-display text-sm text-white inline-flex items-center gap-1">
                    <GraduationCap className="w-4 h-4 text-[#3DDC97]" />
                    <span>Vendeur Pro+</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#3DDC97] text-[#0B1640]">
                    Complet A à Z
                  </span>
                </div>
                <div>
                  <div className="text-2xl font-extrabold font-display text-[#3DDC97]">
                    {isAlreadyPro ? `${formatFCFA(25000)} (complément)` : formatFCFA(50000)}
                  </div>
                  <span className="text-[11px] text-white/75">
                    {isAlreadyPro
                      ? "Tarif complet 50 000 FCFA — seulement 25 000 FCFA à compléter"
                      : "Paiement unique • Formation & séances incluses"}
                  </span>
                </div>
                <ul className="space-y-2 text-xs text-white/90 pt-2 border-t border-white/15">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#3DDC97] shrink-0 mt-0.5" />
                    <span>Mêmes commissions &amp; gains élevés que Vendeur Pro</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Users className="w-3.5 h-3.5 text-[#3DDC97] shrink-0 mt-0.5" />
                    <span>Communauté d&apos;entrepreneurs Lukao Academy</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <GraduationCap className="w-3.5 h-3.5 text-[#3DDC97] shrink-0 mt-0.5" />
                    <span>
                      <strong>Formation complète de A à Z</strong> pour vendre facilement
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Calendar className="w-3.5 h-3.5 text-[#3DDC97] shrink-0 mt-0.5" />
                    <span>
                      <strong>Séances chaque dimanche</strong> (présentiel ou en ligne)
                    </span>
                  </li>
                </ul>
              </div>
              <a
                href={waProPlusUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-3 rounded-xl bg-[#3DDC97] hover:bg-[#2BC583] text-[#0B1640] font-extrabold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>
                  {isAlreadyPro
                    ? "Passer Pro+ (25 000 FCFA)"
                    : "Choisir Vendeur Pro+"}
                </span>
                <ExternalLink className="w-3 h-3 opacity-80" />
              </a>
            </div>
          </div>

          <p className="text-[11px] text-center text-[#5B6488] pt-1">
            Support officiel Lukao.SN : +221 78 424 31 60 • lukaoacademy@gmail.com
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
}
