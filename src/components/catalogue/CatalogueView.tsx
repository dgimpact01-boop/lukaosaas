"use client";

import React, { useState, useEffect } from "react";
import {
  Search,
  Plus,
  Image as ImageIcon,
  Watch,
  Headphones,
  Coffee,
  Sparkles,
  Wind,
  ShoppingBag,
  Clock,
  MessageCircle,
  Mail,
  Crown,
  X,
} from "lucide-react";
import { Product, VendorTier } from "@/types";
import { formatFCFA } from "@/lib/format/money";

interface CatalogueViewProps {
  products: Product[];
  vendorTier?: VendorTier;
  isPendingValidation?: boolean;
  userEmail?: string;
  onOpenMarketingKit: (product: Product) => void;
  onOrderProduct: (product: Product) => void;
  onOpenUpgradePro?: () => void;
}

export function CatalogueView({
  products,
  vendorTier = "simple",
  isPendingValidation = false,
  userEmail,
  onOpenMarketingKit,
  onOrderProduct,
  onOpenUpgradePro,
}: CatalogueViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("Tous");
  const [detailProductId, setDetailProductId] = useState<string | null>(null);

  const detailProduct = detailProductId
    ? products.find((p) => p.id === detailProductId) ?? null
    : null;

  useEffect(() => {
    if (!detailProductId) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDetailProductId(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [detailProductId]);

  const categories = ["Tous", "Électronique", "Maison", "Beauté & Bien-être", "Mode"];

  const filteredProducts = products.filter((prod) => {
    if (activeCategory !== "Tous" && prod.category !== activeCategory) {
      return false;
    }
    if (searchQuery.trim() !== "") {
      const q = searchQuery.toLowerCase();
      return (
        prod.name.toLowerCase().includes(q) ||
        prod.description.toLowerCase().includes(q) ||
        prod.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Rendu de l'icône produit
  const renderProductIcon = (iconType: Product["iconType"], size = "w-6 h-6") => {
    switch (iconType) {
      case "watch":
        return <Watch className={size} />;
      case "headphones":
        return <Headphones className={size} />;
      case "blender":
        return <Coffee className={size} />;
      case "serum":
        return <Sparkles className={size} />;
      case "fan":
        return <Wind className={size} />;
      case "bag":
        return <ShoppingBag className={size} />;
      default:
        return <ImageIcon className={size} />;
    }
  };

  return (
    <div className="space-y-4 min-w-0 max-w-full">
      {/* 1. En-tête du catalogue */}
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-bold font-display text-nuit">
            Catalogue produits Lukao.SN
          </h2>
          <p className="text-xs text-nuit-400">
            Touchez un produit pour voir sa fiche complète et ses médias marketing.
          </p>
        </div>
        {!isPendingValidation && vendorTier !== "pro" && onOpenUpgradePro && (
          <button
            type="button"
            onClick={onOpenUpgradePro}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-nuit hover:bg-nuit-800 text-menthe text-xs font-extrabold shadow-xs transition-colors"
          >
            <Crown className="w-3.5 h-3.5" />
            <span>Passer au plan Pro</span>
          </button>
        )}
      </div>

      {/* 2. Barre de recherche */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-nuit-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Rechercher un produit..."
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#E5E7EB] rounded-2xl text-base sm:text-xs font-medium text-nuit placeholder:text-nuit-400 focus:outline-none focus:ring-2 focus:ring-menthe shadow-xs"
        />
      </div>

      {/* 3. Filtres par catégorie */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full whitespace-nowrap transition-colors font-bold ${
              activeCategory === cat
                ? "bg-nuit text-white shadow-xs"
                : "bg-white text-nuit-500 hover:text-nuit hover:bg-[#F5F6F8] border border-[#E5E7EB]"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* 4. Liste compacte des produits (floutée si compte en_attente de validation) */}
      {isPendingValidation ? (
        <div className="relative">
          <div className="relative z-10 mb-4 p-5 rounded-3xl bg-white border-2 border-menthe/50 shadow-card text-center space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-nuit text-menthe flex items-center justify-center mx-auto">
              <Clock className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-menthe-50 text-menthe-700 border border-menthe/30 uppercase">
                Validation en cours • Lukao.SN
              </span>
              <h3 className="text-sm sm:text-base font-extrabold font-display text-nuit">
                Catalogue &amp; tarifs verrouillés en attente de validation
              </h3>
              <p className="text-xs text-nuit-500 max-w-md mx-auto leading-relaxed">
                Votre e-mail est vérifié. Veuillez attendre que l&apos;administration{" "}
                <strong>Lukao.SN</strong> accepte votre demande pour débloquer les produits,
                tarifs, commissions et kits marketing.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-xs">
              <a
                href={`https://wa.me/221784243160?text=${encodeURIComponent(
                  `Bonjour l'équipe Lukao.SN, mon compte (${userEmail || "nouveau compte"}) est en attente de validation. Merci de m'aider à activer mon accès.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-menthe hover:bg-menthe-600 text-white font-extrabold inline-flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp (+221 78 424 31 60)</span>
              </a>
              <a
                href={`mailto:lukaoacademy@gmail.com?subject=${encodeURIComponent(
                  `[Lukao.SN] Validation de compte (${userEmail || "nouveau compte"})`
                )}&body=${encodeURIComponent(
                  `Bonjour l'équipe Lukao.SN, mon compte (${userEmail || "nouveau compte"}) est en attente de validation. Merci de m'aider à activer mon accès.`
                )}`}
                className="px-3.5 py-2 rounded-xl bg-[#F5F6F8] border border-[#E5E7EB] text-nuit font-bold inline-flex items-center gap-1.5"
              >
                <Mail className="w-3.5 h-3.5 text-nuit-500" />
                <span>lukaoacademy@gmail.com</span>
              </a>
            </div>
          </div>

          <div className="space-y-2.5 blur-sm pointer-events-none select-none opacity-65">
            {[1, 2, 3].map((placeholder) => (
              <div
                key={placeholder}
                className="bg-white rounded-2xl p-3 border border-[#E5E7EB] flex items-center gap-3"
              >
                <div className="w-14 h-14 rounded-xl bg-[#E2E8F0] shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-40 bg-[#CBD5E1] rounded-lg" />
                  <div className="h-3 w-32 bg-[#E2E8F0] rounded-lg" />
                </div>
                <div className="h-8 w-24 bg-menthe-50 rounded-xl shrink-0" />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-2.5 min-w-0 max-w-full">
          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-[#E5E7EB] text-xs text-nuit-400">
              Aucun produit ne correspond à votre recherche.
            </div>
          ) : (
            filteredProducts.map((prod) => {
              const isOutOfStock = prod.status === "rupture";
              const proGain = prod.proGain ?? prod.commission;
              const simpleGain =
                prod.simpleGain ?? Math.max(500, prod.commission - 1000);
              const activeGain = vendorTier === "pro" ? proGain : simpleGain;
              const profileSrc =
                prod.profilePhoto ||
                prod.photos?.[0] ||
                prod.photos?.[1] ||
                prod.photos?.[2];

              return (
                <div
                  key={prod.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setDetailProductId(prod.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setDetailProductId(prod.id);
                    }
                  }}
                  className="bg-white rounded-2xl p-3 sm:p-3.5 border border-[#E5E7EB] shadow-2xs hover:border-menthe/70 hover:shadow-xs transition-all cursor-pointer flex items-center gap-3 min-w-0 max-w-full"
                >
                  {/* Vignette / photo produit */}
                  {profileSrc ? (
                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl border border-[#E5E7EB] overflow-hidden shrink-0 bg-[#F5F6F8]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={profileSrc}
                        alt={prod.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div
                      className={`w-14 h-14 sm:w-16 sm:h-16 rounded-xl border flex items-center justify-center shrink-0 ${prod.iconBg}`}
                    >
                      {renderProductIcon(prod.iconType)}
                    </div>
                  )}

                  {/* Nom + Gain vendeur + Prix conseillé uniquement */}
                  <div className="flex-1 min-w-0 space-y-1">
                    <h3 className="font-extrabold text-sm text-nuit leading-snug line-clamp-2 break-words">
                      {prod.name}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs">
                      <span className="font-extrabold text-menthe-700 font-display whitespace-nowrap">
                        Gain : +{formatFCFA(activeGain)}
                      </span>
                      <span className="text-nuit-500 font-semibold whitespace-nowrap">
                        Conseillé : {formatFCFA(prod.recommendedPrice)}
                      </span>
                    </div>
                  </div>

                  {/* Petit bouton + Commander */}
                  <div className="shrink-0">
                    {isOutOfStock ? (
                      <span className="inline-flex items-center px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-[#F1F5F9] text-nuit-400 border border-[#E5E7EB]">
                        Rupture
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOrderProduct(prod);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-extrabold bg-menthe hover:bg-menthe-600 text-white shadow-2xs transition-all active:scale-95 whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[3]" />
                        <span>Commander</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ======================================================= */}
      {/* FICHE PRODUIT COMPLÈTE AU CLIC                          */}
      {/* ======================================================= */}
      {detailProduct && (() => {
        const isOutOfStock = detailProduct.status === "rupture";
        const proGain = detailProduct.proGain ?? detailProduct.commission;
        const simpleGain =
          detailProduct.simpleGain ?? Math.max(500, detailProduct.commission - 1000);
        const activeGain = vendorTier === "pro" ? proGain : simpleGain;
        const otherGain = vendorTier === "pro" ? simpleGain : proGain;
        const otherLabel = vendorTier === "pro" ? "(Simple)" : "(Pro)";
        const gainDiff = Math.abs(proGain - simpleGain);
        const profileSrc =
          detailProduct.profilePhoto ||
          detailProduct.photos?.[0] ||
          detailProduct.photos?.[1] ||
          detailProduct.photos?.[2];

        return (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-nuit/75 backdrop-blur-sm animate-in fade-in duration-150"
            onClick={() => setDetailProductId(null)}
          >
            <div
              className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#E5E7EB] overflow-hidden flex flex-col max-h-[90vh] animate-in slide-in-from-bottom duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* En-tête fiche détaillée */}
              <div className="p-4 sm:p-5 pb-3 bg-white flex items-start justify-between gap-3 border-b border-[#F1F5F9]">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-nuit-500 bg-[#F5F6F8] px-2 py-0.5 rounded border border-[#E5E7EB]">
                      {detailProduct.category}
                    </span>
                    {isOutOfStock ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-600 border border-red-200">
                        Rupture
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-menthe-50 text-menthe-700 border border-menthe/30">
                        En stock ({detailProduct.stockCount})
                      </span>
                    )}
                  </div>
                  <h3 className="text-base sm:text-lg font-extrabold font-display text-nuit leading-snug break-words">
                    {detailProduct.name}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => setDetailProductId(null)}
                  className="w-9 h-9 rounded-full bg-[#F5F6F8] hover:bg-[#E5E7EB] text-nuit flex items-center justify-center shrink-0 transition-colors"
                  aria-label="Fermer la fiche produit"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Contenu détaillé scrollable */}
              <div className="p-4 sm:p-5 space-y-4 overflow-y-auto text-xs text-nuit">
                <div className="flex items-start gap-3.5">
                  {profileSrc ? (
                    <button
                      type="button"
                      onClick={() => {
                        setDetailProductId(null);
                        onOpenMarketingKit(detailProduct);
                      }}
                      className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border border-[#E5E7EB] overflow-hidden shrink-0 bg-[#F5F6F8] shadow-2xs"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={profileSrc}
                        alt={detailProduct.name}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ) : (
                    <div
                      className={`w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border flex items-center justify-center shrink-0 ${detailProduct.iconBg}`}
                    >
                      {renderProductIcon(detailProduct.iconType, "w-8 h-8")}
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <span className="text-[11px] font-bold text-nuit-400 uppercase tracking-wider block mb-1">
                      Description
                    </span>
                    <p className="text-xs sm:text-sm text-nuit-600 leading-relaxed whitespace-pre-line">
                      {detailProduct.description || "Aucune description renseignée."}
                    </p>
                  </div>
                </div>

                {/* Grille financière complète */}
                <div className="bg-[#F5F6F8] rounded-2xl p-3.5 border border-[#E5E7EB] grid grid-cols-3 gap-2 text-center items-center">
                  <div>
                    <span className="text-[10px] font-semibold text-nuit-400 block mb-0.5">
                      Prix conseillé
                    </span>
                    <span className="text-xs sm:text-sm font-extrabold text-nuit font-display">
                      {formatFCFA(detailProduct.recommendedPrice)}
                    </span>
                  </div>

                  <div className="border-x border-[#E2E8F0] px-1">
                    <span className="text-[10px] font-semibold text-nuit-400 block mb-0.5">
                      Votre gain ({vendorTier === "pro" ? "Pro" : "Simple"})
                    </span>
                    <span className="text-xs sm:text-sm font-extrabold text-menthe-700 font-display block leading-tight">
                      +{formatFCFA(activeGain)}
                    </span>
                    <span className="text-[10px] text-nuit-400 line-through block leading-tight mt-0.5">
                      +{formatFCFA(otherGain)} {otherLabel}
                    </span>
                    {gainDiff > 0 && (
                      <span className="text-[9px] font-bold text-nuit-500 block leading-tight mt-0.5">
                        Écart : {formatFCFA(gainDiff)}
                      </span>
                    )}
                  </div>

                  <div>
                    <span className="text-[10px] font-semibold text-nuit-400 block mb-0.5">
                      Prix plancher
                    </span>
                    <span className="text-xs sm:text-sm font-extrabold text-nuit font-display">
                      {formatFCFA(detailProduct.floorPrice)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Actions en pied de modale */}
              <div className="p-4 sm:p-5 pt-3 bg-white border-t border-[#F1F5F9] grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setDetailProductId(null);
                    onOpenMarketingKit(detailProduct);
                  }}
                  className="flex items-center justify-center gap-1.5 py-3 px-3 rounded-xl text-xs font-bold bg-white hover:bg-[#F5F6F8] text-nuit border border-[#E5E7EB] shadow-2xs transition-all active:scale-95"
                >
                  <ImageIcon className="w-4 h-4 text-nuit-500" />
                  <span>Médias Marketing</span>
                </button>

                {isOutOfStock ? (
                  <button
                    type="button"
                    disabled
                    className="py-3 px-3 rounded-xl text-xs font-semibold bg-[#F1F5F9] text-nuit-400 cursor-not-allowed text-center"
                  >
                    Indisponible
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setDetailProductId(null);
                      onOrderProduct(detailProduct);
                    }}
                    className="flex items-center justify-center gap-1.5 py-3 px-3 rounded-xl text-xs font-extrabold bg-menthe hover:bg-menthe-600 text-white shadow-2xs transition-all active:scale-95"
                  >
                    <Plus className="w-4 h-4 stroke-[3]" />
                    <span>+ Commander</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
