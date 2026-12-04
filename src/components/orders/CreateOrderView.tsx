"use client";

import React, { useState, useEffect } from "react";
import {
  Zap,
  Bike,
  Truck,
  Send,
  AlertTriangle,
  CheckCircle2,
  Info,
  Clock,
  Minus,
  Plus,
} from "lucide-react";
import { Order, PaymentMethod, Product, VendorTier } from "@/types";
import { formatFCFA } from "@/lib/format/money";
import { PhoneInput, validatePhoneNumber } from "@/components/ui/PhoneInput";

interface CreateOrderViewProps {
  products: Product[];
  initialProductId?: string;
  vendorTier?: VendorTier;
  isPendingValidation?: boolean;
  onAddOrder: (newOrder: Order) => void;
}

const SENEGAL_REGIONS = [
  "Thiès",
  "Mbour / Saly",
  "Saint-Louis",
  "Touba / Mbacké",
  "Kaolack",
  "Ziguinchor",
  "Diourbel",
  "Louga",
  "Tambacounda",
  "Kolda",
  "Fatick",
  "Matam",
  "Kaffrine",
  "Kédougou",
  "Sédhiou",
];

export function CreateOrderView({
  products,
  initialProductId,
  vendorTier = "simple",
  isPendingValidation = false,
  onAddOrder,
}: CreateOrderViewProps) {
  const availableProducts = products.filter((p) => p.status === "disponible");
  const defaultProduct =
    availableProducts.find((p) => p.id === initialProductId) ||
    availableProducts[0];

  // 1. Informations du client
  const [customerName, setCustomerName] = useState("");
  const [customerPhoneCountry, setCustomerPhoneCountry] = useState("SN");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryArea, setDeliveryArea] = useState<"dakar" | "regions">("dakar");
  const [cityOrDistrict, setCityOrDistrict] = useState("");
  const [selectedRegion, setSelectedRegion] = useState(SENEGAL_REGIONS[0]);
  const [landmark, setLandmark] = useState("");

  // 2. Produit & Fixation du prix
  const [selectedProductId, setSelectedProductId] = useState(
    defaultProduct?.id || ""
  );
  const [quantityInput, setQuantityInput] = useState<string>("1");
  const [unitPriceInput, setUnitPriceInput] = useState<string>(
    defaultProduct?.recommendedPrice ? String(defaultProduct.recommendedPrice) : ""
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [observations, setObservations] = useState("");

  // Feedback erreur / succès
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedOrderId, setSubmittedOrderId] = useState<string | null>(null);

  // Synchroniser si l'utilisateur vient du catalogue avec un produit précis
  useEffect(() => {
    if (initialProductId) {
      const found = availableProducts.find((p) => p.id === initialProductId);
      if (found) {
        setSelectedProductId(found.id);
        setUnitPriceInput(String(found.recommendedPrice));
        setQuantityInput("1");
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialProductId]);

  const currentProduct =
    availableProducts.find((p) => p.id === selectedProductId) ||
    availableProducts[0];

  const maxStock = Math.max(1, currentProduct?.stockCount || 50);

  const handleProductChange = (newId: string) => {
    setSelectedProductId(newId);
    const prod = availableProducts.find((p) => p.id === newId);
    if (prod) {
      setUnitPriceInput(String(prod.recommendedPrice));
      const nextMax = Math.max(1, prod.stockCount || 50);
      setQuantityInput((prev) => {
        const parsed = parseInt(prev, 10);
        if (!Number.isFinite(parsed) || parsed < 1) return "1";
        return String(Math.min(nextMax, parsed));
      });
      setErrorMsg(null);
    }
  };

  // Calculs dynamiques en FCFA (entiers exacts, ex: 11 900 FCFA, sans pas de 500)
  const parsedQty = parseInt(quantityInput, 10);
  const safeQuantity =
    quantityInput.trim() !== "" && Number.isFinite(parsedQty) && parsedQty >= 1
      ? Math.min(maxStock, parsedQty)
      : 1;
  const parsedUnitPrice = Number(unitPriceInput);
  const safeUnitPrice =
    unitPriceInput.trim() !== "" &&
    Number.isFinite(parsedUnitPrice) &&
    parsedUnitPrice > 0
      ? Math.round(parsedUnitPrice)
      : 0;
  const floorPrice = currentProduct?.floorPrice || 0;
  const recommendedPrice = currentProduct?.recommendedPrice || 0;

  const isBelowFloor = safeUnitPrice <= 0 || safeUnitPrice < floorPrice;
  const subtotal = safeUnitPrice * safeQuantity;
  const deliveryFee = deliveryArea === "dakar" ? 0 : 2000;
  const totalClient = subtotal + deliveryFee;

  // Gain de base selon le statut vendeur (Pro vs Simple) + 100 % du supplément au-dessus du prix conseillé
  const baseTierGain =
    vendorTier === "pro"
      ? currentProduct?.proGain ?? currentProduct?.commission ?? 0
      : currentProduct?.simpleGain ??
        Math.max(500, (currentProduct?.commission ?? 0) - 1000);
  const surplusAboveRecommended = Math.max(0, safeUnitPrice - recommendedPrice);
  const discountBelowRecommended = Math.max(0, recommendedPrice - safeUnitPrice);
  const unitGain = Math.max(
    0,
    baseTierGain + surplusAboveRecommended - discountBelowRecommended
  );
  const totalGain = unitGain * safeQuantity;

  if (isPendingValidation) {
    return (
      <div className="bg-white rounded-3xl p-6 border-2 border-menthe/50 shadow-card text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-nuit text-menthe flex items-center justify-center mx-auto">
          <Clock className="w-6 h-6" />
        </div>
        <h2 className="text-base font-extrabold font-display text-nuit">
          Saisie de commande verrouillée (compte en attente)
        </h2>
        <p className="text-xs text-nuit-500 max-w-md mx-auto leading-relaxed">
          Dès que l&apos;administration <strong>Lukao.SN</strong> aura validé votre compte,
          vous pourrez saisir vos commandes clients ici.
        </p>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!customerName.trim()) {
      setErrorMsg("Veuillez renseigner le nom complet du client.");
      return;
    }
    const phoneCheck = validatePhoneNumber(customerPhoneCountry, customerPhone);
    if (!phoneCheck.valid) {
      setErrorMsg(phoneCheck.error || "Veuillez saisir un numéro de téléphone valide.");
      return;
    }
    if (deliveryArea === "dakar" && !cityOrDistrict.trim()) {
      setErrorMsg("Veuillez préciser le quartier à Dakar (ex: Médina, Parcelles...).");
      return;
    }
    if (isBelowFloor) {
      setErrorMsg(
        safeUnitPrice <= 0
          ? `Veuillez saisir un prix unitaire positif (minimum ${formatFCFA(floorPrice)}).`
          : `Le prix unitaire (${formatFCFA(safeUnitPrice)}) ne peut pas être inférieur au prix minimum (${formatFCFA(floorPrice)}).`
      );
      return;
    }

    const randomNum = Math.floor(100000 + Math.random() * 899999);
    const orderId = `LK-2026-${randomNum}`;
    const zoneLabel =
      deliveryArea === "dakar"
        ? `Dakar - ${cityOrDistrict.trim()}`
        : `Région - ${selectedRegion}`;

    const newOrder: Order = {
      id: orderId,
      date: new Date().toISOString(),
      customerName: customerName.trim(),
      customerPhone: phoneCheck.formattedFull,
      zone: zoneLabel,
      landmark: landmark.trim() || undefined,
      articles: [
        {
          name: currentProduct.name,
          quantity: safeQuantity,
          unitPrice: safeUnitPrice,
          commission: unitGain,
        },
      ],
      itemsSummary: `${safeQuantity}x ${currentProduct.name}`,
      totalAmount: totalClient,
      commissionTotal: totalGain,
      deliveryFee,
      paymentMethod,
      paymentStatus:
        paymentMethod === "cash"
          ? "cash_livraison"
          : paymentMethod === "wave"
          ? "paye_wave"
          : "paye_orange",
      deliveryStatus: "Nouvelle",
      statusKey: "nouvelle",
      notes: observations.trim() || "Nouvelle commande express transmise à Lukao",
    };

    setSubmittedOrderId(orderId);
    setTimeout(() => {
      onAddOrder(newOrder);
    }, 900);
  };

  if (submittedOrderId) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-[#E5E7EB] shadow-xs text-center space-y-4 animate-in fade-in duration-200">
        <div className="w-14 h-14 rounded-2xl bg-menthe-50 text-menthe-700 border border-menthe/30 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-extrabold font-display text-nuit">
          Commande envoyée à Lukao !
        </h3>
        <p className="text-xs text-nuit-500 max-w-sm mx-auto">
          Référence <strong className="font-mono text-nuit">{submittedOrderId}</strong> enregistrée. L'équipe Lukao appelle votre client pour confirmer la livraison.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 animate-in fade-in duration-150">
      {/* Bandeau d'introduction Nouvelle commande express */}
      <div className="bg-white rounded-2xl p-4 border border-menthe/40 shadow-xs flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-2xl bg-nuit text-menthe flex items-center justify-center shrink-0 shadow-xs">
          <Zap className="w-5 h-5 fill-menthe" />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm sm:text-base font-extrabold font-display text-nuit leading-tight">
            Nouvelle commande express
          </h2>
          <p className="text-xs text-nuit-500 mt-0.5 leading-snug">
            Lukao appelle le client, prépare et livre. Votre gain s'affiche en direct.
          </p>
        </div>
      </div>

      {/* Message d'erreur éventuel */}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ========================================================= */}
      {/* ÉTAPE 1 : INFORMATIONS DU CLIENT                          */}
      {/* ========================================================= */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-[#F1F5F9]">
          <span className="w-6 h-6 rounded-full bg-nuit text-white text-xs font-extrabold flex items-center justify-center shrink-0">
            1
          </span>
          <h3 className="text-sm sm:text-base font-extrabold font-display text-nuit">
            Informations du client
          </h3>
        </div>

        {/* Nom complet du client */}
        <div>
          <label className="text-xs font-bold text-nuit block mb-1.5">
            Nom complet du client <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            placeholder="Ex: Fatou Ndiaye"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl text-xs sm:text-sm font-medium text-nuit placeholder:text-nuit-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe transition-colors"
          />
        </div>

        {/* Téléphone international avec indicatif pays (+221 Sénégal par défaut) */}
        <PhoneInput
          label="Téléphone du client"
          countryCode={customerPhoneCountry}
          onCountryChange={setCustomerPhoneCountry}
          localNumber={customerPhone}
          onLocalNumberChange={(val) => {
            setCustomerPhone(val);
            if (errorMsg) setErrorMsg(null);
          }}
          required
        />

        {/* Zone de livraison : Dakar (Gratuit) vs Régions (+2 000 FCFA) */}
        <div>
          <label className="text-xs font-bold text-nuit block mb-1.5">
            Zone de livraison <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setDeliveryArea("dakar")}
              className={`p-3.5 rounded-2xl border-2 text-left transition-all ${
                deliveryArea === "dakar"
                  ? "border-menthe bg-menthe-50/40 shadow-2xs"
                  : "border-[#E5E7EB] bg-white hover:bg-[#F8FAFC]"
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-extrabold text-nuit">Dakar</span>
                <Bike
                  className={`w-4 h-4 ${
                    deliveryArea === "dakar" ? "text-menthe-700" : "text-nuit-400"
                  }`}
                />
              </div>
              <span className="text-xs font-bold text-menthe-700 block">
                Livraison gratuite
              </span>
            </button>

            <button
              type="button"
              onClick={() => setDeliveryArea("regions")}
              className={`p-3.5 rounded-2xl border-2 text-left transition-all ${
                deliveryArea === "regions"
                  ? "border-nuit bg-[#F8FAFC] shadow-2xs"
                  : "border-[#E5E7EB] bg-white hover:bg-[#F8FAFC]"
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-extrabold text-nuit">Régions</span>
                <Truck
                  className={`w-4 h-4 ${
                    deliveryArea === "regions" ? "text-nuit" : "text-nuit-400"
                  }`}
                />
              </div>
              <span className="text-xs font-bold text-nuit-500 block">
                +2 000 FCFA (client)
              </span>
            </button>
          </div>
        </div>

        {/* Ville / Quartier (ou Région) + Repère / Adresse */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-nuit block mb-1.5">
              {deliveryArea === "dakar" ? (
                <>
                  Ville / Quartier <span className="text-red-500">*</span>
                </>
              ) : (
                <>
                  Région <span className="text-red-500">*</span>
                </>
              )}
            </label>
            {deliveryArea === "dakar" ? (
              <input
                type="text"
                required
                placeholder="Ex: Médina, Parcelles..."
                value={cityOrDistrict}
                onChange={(e) => setCityOrDistrict(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl text-xs font-medium text-nuit placeholder:text-nuit-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe"
              />
            ) : (
              <select
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl text-xs font-bold text-nuit focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe"
              >
                {SENEGAL_REGIONS.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="text-xs font-bold text-nuit block mb-1.5">
              Repère / Adresse
            </label>
            <input
              type="text"
              placeholder="Près de la mosquée..."
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              className="w-full px-3 py-2.5 bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl text-xs font-medium text-nuit placeholder:text-nuit-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe"
            />
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* ÉTAPE 2 : PRODUIT & FIXATION DE VOTRE PRIX                */}
      {/* ========================================================= */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-[#F1F5F9]">
          <span className="w-6 h-6 rounded-full bg-nuit text-white text-xs font-extrabold flex items-center justify-center shrink-0">
            2
          </span>
          <h3 className="text-sm sm:text-base font-extrabold font-display text-nuit">
            Produit &amp; Fixation de votre prix
          </h3>
        </div>

        {/* Sélection d'un produit en stock */}
        <div>
          <label className="text-xs font-bold text-nuit block mb-1.5">
            Choisir un produit en stock <span className="text-red-500">*</span>
          </label>
          <select
            value={selectedProductId}
            onChange={(e) => handleProductChange(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl text-xs sm:text-sm font-bold text-nuit focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe"
          >
            {availableProducts.map((prod) => (
              <option key={prod.id} value={prod.id}>
                {prod.name} (Conseillé: {formatFCFA(prod.recommendedPrice)})
              </option>
            ))}
          </select>
        </div>

        {/* Encadré Prix conseillé & Prix minimum alignés sur la même ligne sur mobile */}
        <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] grid grid-cols-2 items-end gap-3 text-xs">
          <div className="min-w-0">
            <span className="text-nuit-500 block whitespace-nowrap">Prix conseillé :</span>
            <strong className="text-sm font-extrabold text-nuit font-display block mt-0.5 whitespace-nowrap tabular-nums">
              {formatFCFA(recommendedPrice)}
            </strong>
          </div>
          <div className="border-l border-[#E2E8F0] pl-3 min-w-0">
            <span className="text-nuit-500 block whitespace-nowrap">Prix minimum :</span>
            <strong className="text-sm font-extrabold text-red-600 font-display block mt-0.5 whitespace-nowrap tabular-nums">
              {formatFCFA(floorPrice)}
            </strong>
          </div>
        </div>

        {/* Quantité (- / +) & Prix unitaire client alignés horizontalement (h-12) */}
        <div className="grid grid-cols-12 items-end gap-2.5 sm:gap-3">
          <div className="col-span-5 min-w-0">
            <label className="text-[11px] sm:text-xs font-bold text-nuit block mb-1.5 whitespace-nowrap">
              Quantité <span className="text-red-500">*</span>
            </label>
            <div className="h-12 flex items-center bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl overflow-hidden focus-within:bg-white focus-within:ring-2 focus-within:ring-menthe">
              <button
                type="button"
                disabled={safeQuantity <= 1}
                onClick={() =>
                  setQuantityInput(String(Math.max(1, safeQuantity - 1)))
                }
                aria-label="Diminuer la quantité"
                className="w-9 sm:w-10 h-full flex items-center justify-center text-nuit hover:bg-menthe-50 active:bg-menthe/20 border-r border-[#E5E7EB] shrink-0 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
              >
                <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                aria-label="Quantité"
                value={quantityInput}
                onChange={(e) => {
                  const digits = e.target.value.replace(/[^0-9]/g, "");
                  if (digits === "") {
                    setQuantityInput("");
                    return;
                  }
                  const num = parseInt(digits, 10);
                  setQuantityInput(String(Math.min(maxStock, num)));
                }}
                onBlur={() => {
                  const parsed = parseInt(quantityInput, 10);
                  if (!Number.isFinite(parsed) || parsed < 1) {
                    setQuantityInput("1");
                  } else {
                    setQuantityInput(String(Math.min(maxStock, parsed)));
                  }
                }}
                className="flex-1 min-w-0 h-full bg-transparent text-base sm:text-sm font-extrabold text-nuit text-center focus:outline-none tabular-nums"
              />
              <button
                type="button"
                disabled={safeQuantity >= maxStock}
                onClick={() =>
                  setQuantityInput(String(Math.min(maxStock, safeQuantity + 1)))
                }
                aria-label="Augmenter la quantité"
                className="w-9 sm:w-10 h-full flex items-center justify-center text-nuit hover:bg-menthe-50 active:bg-menthe/20 border-l border-[#E5E7EB] shrink-0 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
            </div>
          </div>

          <div className="col-span-7 min-w-0">
            <label className="text-[11px] sm:text-xs font-bold text-nuit block mb-1.5 whitespace-nowrap truncate">
              Prix unitaire client (FCFA) <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              inputMode="numeric"
              step="1"
              value={unitPriceInput}
              onChange={(e) => {
                setUnitPriceInput(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder={String(recommendedPrice || floorPrice)}
              className={`w-full h-12 px-3.5 bg-[#F8FAFC] border rounded-xl text-base sm:text-sm font-extrabold text-nuit focus:bg-white focus:outline-none focus:ring-2 tabular-nums ${
                isBelowFloor
                  ? "border-red-400 focus:ring-red-400 text-red-700"
                  : "border-[#E5E7EB] focus:ring-menthe"
              }`}
            />
          </div>
        </div>

        {isBelowFloor && (
          <p className="text-[11px] font-semibold text-red-600 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>
              Le prix saisi est inférieur au prix minimum ({formatFCFA(floorPrice)}). Ajustez-le pour valider.
            </span>
          </p>
        )}

        {/* Mode de paiement client (avec rappel manuel Wave / OM hors plateforme) */}
        <div className="space-y-2 pt-1">
          <label className="text-xs font-bold text-nuit block">
            Mode de paiement client
          </label>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <button
              type="button"
              onClick={() => setPaymentMethod("cash")}
              className={`py-2 px-2 rounded-xl border font-bold transition-all text-center ${
                paymentMethod === "cash"
                  ? "border-menthe bg-menthe-50 text-nuit ring-1 ring-menthe"
                  : "border-[#E5E7EB] bg-white text-nuit-500 hover:bg-[#F8FAFC]"
              }`}
            >
              Cash livraison
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod("wave")}
              className={`py-2 px-2 rounded-xl border font-bold transition-all text-center ${
                paymentMethod === "wave"
                  ? "border-sky-500 bg-sky-50 text-[#0284C7] ring-1 ring-sky-300"
                  : "border-[#E5E7EB] bg-white text-nuit-500 hover:bg-[#F8FAFC]"
              }`}
            >
              Wave
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod("orange_money")}
              className={`py-2 px-2 rounded-xl border font-bold transition-all text-center ${
                paymentMethod === "orange_money"
                  ? "border-orange-500 bg-orange-50 text-[#C2410C] ring-1 ring-orange-300"
                  : "border-[#E5E7EB] bg-white text-nuit-500 hover:bg-[#F8FAFC]"
              }`}
            >
              Orange Money
            </button>
          </div>
          {paymentMethod !== "cash" && (
            <p className="text-[11px] text-nuit-500 flex items-start gap-1.5 bg-[#F8FAFC] p-2.5 rounded-lg border border-[#E5E7EB]">
              <Info className="w-3.5 h-3.5 text-sky-600 shrink-0 mt-0.5" />
              <span>
                Les paiements Wave et Orange Money sont vérifiés manuellement hors plateforme par l'équipe Lukao. Le livreur n'encaisse pas de cash sur ces commandes.
              </span>
            </p>
          )}
        </div>

        {/* Observations (optionnel) */}
        <div>
          <label className="text-xs font-bold text-nuit block mb-1.5">
            Observations (optionnel)
          </label>
          <input
            type="text"
            placeholder="Ex: Appeler après 16h, couleur noire..."
            value={observations}
            onChange={(e) => setObservations(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl text-xs sm:text-sm font-medium text-nuit placeholder:text-nuit-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe"
          />
        </div>
      </div>

      {/* ========================================================= */}
      {/* RÉCAPITULATIF FINANCIER EN BLEU NUIT (#0B1640)            */}
      {/* ========================================================= */}
      <div className="bg-nuit text-white rounded-2xl p-5 shadow-md space-y-3">
        <div className="flex items-center justify-between text-xs sm:text-sm">
          <span className="text-nuit-300">Sous-total produit(s) :</span>
          <span className="font-bold text-white">{formatFCFA(subtotal)}</span>
        </div>

        <div className="flex items-center justify-between text-xs sm:text-sm">
          <span className="text-nuit-300">Frais de livraison (payés par client) :</span>
          <span
            className={`font-bold ${
              deliveryArea === "dakar" ? "text-menthe" : "text-white"
            }`}
          >
            {deliveryArea === "dakar" ? "Gratuit (Dakar)" : "+2 000 FCFA (Régions)"}
          </span>
        </div>

        <div className="pt-3 border-t border-white/15 flex items-center justify-between">
          <span className="text-sm sm:text-base font-bold text-white">
            Total à encaisser chez le client :
          </span>
          <span className="text-base sm:text-lg font-extrabold font-display text-white">
            {formatFCFA(totalClient)}
          </span>
        </div>

        {/* Encadré gain net estimé en Vert menthe (#3DDC97) */}
        <div className="mt-2 p-4 rounded-xl bg-menthe/15 border border-menthe/35 flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-menthe block">
              VOTRE GAIN NET ESTIMÉ
            </span>
            <span className="text-xs text-white/80 block mt-0.5">
              {safeUnitPrice > recommendedPrice
                ? `Commission + surplus (${formatFCFA(unitGain)}/u)`
                : `Commission standard (${formatFCFA(unitGain)}/u)`}
            </span>
          </div>

          <div className="text-right shrink-0">
            <span className="text-xl sm:text-2xl font-extrabold font-display text-menthe block leading-none">
              {formatFCFA(totalGain)}
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* BOUTON DE VALIDATION TOUT EN BAS                          */}
      {/* ========================================================= */}
      <button
        type="submit"
        disabled={isBelowFloor}
        className="w-full py-3.5 px-5 rounded-2xl font-extrabold text-sm bg-menthe hover:bg-menthe-600 text-nuit shadow-md hover:shadow-lg transition-all active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        <Send className="w-4 h-4 stroke-[2.5]" />
        <span>Valider et envoyer à Lukao</span>
      </button>
    </form>
  );
}
