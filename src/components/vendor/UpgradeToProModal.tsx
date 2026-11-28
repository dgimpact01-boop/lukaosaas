"use client";

import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { X, Crown, CheckCircle2, MessageCircle, ExternalLink, Zap } from "lucide-react";
import { formatFCFA } from "@/lib/format/money";

interface UpgradeToProModalProps {
  isOpen: boolean;
  onClose: () => void;
  vendorName?: string;
  vendorEmail?: string;
}

export function UpgradeToProModal({
  isOpen,
  onClose,
  vendorName = "Vendeur",
  vendorEmail = "",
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

  const identityText = vendorEmail
    ? `${vendorName} / ${vendorEmail}`
    : vendorName;
  const waMessage = `Bonjour l'équipe Lukao.SN, je suis ${identityText} et je souhaite passer au plan Vendeur Pro à 25 000 FCFA (paiement unique). Merci de m'indiquer la marche à suivre.`;
  const waUrl = `https://wa.me/221784243160?text=${encodeURIComponent(waMessage)}`;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Passer au plan Vendeur Pro"
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-[#0B1640]/75 backdrop-blur-md touch-none overscroll-none sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#E5E7EB] overflow-hidden animate-in slide-in-from-bottom duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* En-tête Bleu nuit */}
        <div className="bg-nuit text-white p-5 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-menthe text-nuit flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-menthe/20 text-menthe border border-menthe/30 uppercase">
                Offre Vendeur Pro • Lukao.SN
              </span>
              <h3 className="text-base font-extrabold font-display mt-1">
                Passer au plan Pro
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

        {/* Contenu */}
        <div className="p-5 space-y-4">
          {/* Tarif unique */}
          <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-menthe/40 text-center space-y-1">
            <span className="text-[11px] font-bold text-nuit-500 uppercase">
              Tarif d&apos;accès unique (à vie)
            </span>
            <div className="text-3xl font-extrabold font-display text-nuit">
              {formatFCFA(25000)}
            </div>
            <p className="text-[11px] font-bold text-menthe-700">
              Paiement unique une seule fois • Aucun abonnement récurrent
            </p>
          </div>

          {/* Avantages Pro */}
          <div className="space-y-2.5 text-xs text-nuit">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-menthe-700 shrink-0 mt-0.5" />
              <span>
                <strong>Gains Pro plus élevés</strong> sur chaque produit du catalogue Lukao.SN.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <Zap className="w-4 h-4 text-menthe-700 shrink-0 mt-0.5" />
              <span>
                <strong>Versement urgent (1 fois / semaine)</strong> directement depuis votre espace Gains (Wave / Orange Money).
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-menthe-700 shrink-0 mt-0.5" />
              <span>
                <strong>100 % du supplément</strong> conservé sur chaque vente au-dessus du prix conseillé.
              </span>
            </div>
          </div>

          {/* Bouton WhatsApp pré-rempli */}
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 px-4 rounded-2xl bg-menthe hover:bg-menthe-600 text-nuit font-extrabold text-xs sm:text-sm flex items-center justify-between gap-2 shadow-sm transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>Activer le plan Pro via WhatsApp</span>
            </span>
            <ExternalLink className="w-4 h-4 shrink-0 opacity-80" />
          </a>

          <p className="text-[10px] text-center text-nuit-400">
            Support Lukao.SN : +221 78 424 31 60 • lukaoacademy@gmail.com
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
}
