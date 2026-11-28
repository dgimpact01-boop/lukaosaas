"use client";

import React, { useState } from "react";
import {
  X,
  Sparkles,
} from "lucide-react";
import { Order, PaymentMethod } from "@/types";
import { MOCK_PRODUCTS } from "@/lib/mock/data";
import { formatFCFA } from "@/lib/format/money";

interface NewOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddOrder: (newOrder: Order) => void;
  initialProductId?: string;
}

// Zones de livraison à Dakar avec frais conformes au plan Lukao
const DAKAR_ZONES = [
  { name: "Plateau / Médina", fee: 1000 },
  { name: "Point E / Fann", fee: 1000 },
  { name: "Mermoz / Sacré-Cœur", fee: 1000 },
  { name: "Ouakam / Ngor / Almadies", fee: 1500 },
  { name: "Grand Yoff / Scat Urbam", fee: 1500 },
  { name: "Parcelles Assainies", fee: 1500 },
  { name: "Pikine / Guédiawaye", fee: 2000 },
  { name: "Keur Massar / Rufisque", fee: 2500 },
  { name: "Diamniadio", fee: 3000 },
];

export function NewOrderModal({ isOpen, onClose, onAddOrder, initialProductId }: NewOrderModalProps) {
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("+221 77 ");
  const [selectedZone, setSelectedZone] = useState(DAKAR_ZONES[0]);
  const [landmark, setLandmark] = useState("");
  const [selectedProductId, setSelectedProductId] = useState(initialProductId || MOCK_PRODUCTS[0].id);
  const [quantity, setQuantity] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("wave");

  React.useEffect(() => {
    if (initialProductId) {
      setSelectedProductId(initialProductId);
    }
  }, [initialProductId, isOpen]);

  if (!isOpen) return null;

  const currentProduct = MOCK_PRODUCTS.find((p) => p.id === selectedProductId) || MOCK_PRODUCTS[0];
  const subtotal = currentProduct.recommendedPrice * quantity;
  const commission = currentProduct.commission * quantity;
  const deliveryFee = selectedZone.fee;
  const totalAmount = subtotal + deliveryFee;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!customerName.trim() || !customerPhone.trim()) {
      alert("Veuillez renseigner le nom et le numéro de téléphone du client sénégalais.");
      return;
    }

    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const orderId = `LUK-${randomSuffix}`;

    const newOrder: Order = {
      id: orderId,
      date: new Date().toISOString(),
      customerName,
      customerPhone,
      zone: selectedZone.name,
      landmark: landmark.trim() || undefined,
      articles: [
        {
          name: currentProduct.name,
          quantity,
          unitPrice: currentProduct.recommendedPrice,
          commission: currentProduct.commission,
        },
      ],
      itemsSummary: `${quantity}x ${currentProduct.name}`,
      totalAmount,
      commissionTotal: commission,
      deliveryFee,
      paymentMethod,
      paymentStatus: paymentMethod === "cash" ? "cash_livraison" : paymentMethod === "wave" ? "paye_wave" : "paye_orange",
      deliveryStatus: "Non expédié",
      statusKey: "nouvelle",
      notes: "Nouvelle commande enregistrée sans stock",
    };

    onAddOrder(newOrder);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-nuit/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-[#E2E8F0] overflow-hidden flex flex-col max-h-[92vh]">
        {/* En-tête — Bleu nuit #0B1640 */}
        <div className="p-5 bg-nuit text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-menthe/20 border border-menthe/30 flex items-center justify-center text-menthe">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold font-display">Nouvelle Vente Sans Stock</h3>
              <p className="text-xs text-nuit-300">
                Saisissez les coordonnées de votre client et encaissez votre commission
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-nuit-300 hover:text-white rounded-lg hover:bg-nuit-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulaire — Blanc pur #FFFFFF et bordures légères */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-4 text-xs text-nuit bg-white">
          {/* 1. Sélection Produit & Quantité */}
          <div className="p-4 rounded-xl bg-white border border-[#E2E8F0] shadow-sm space-y-3">
            <span className="font-bold text-nuit uppercase tracking-wider block text-[11px]">
              1. Choix du Produit Catalogue
            </span>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="text-nuit-500 block mb-1">Produit</label>
                <select
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="w-full p-2 bg-white border border-[#E2E8F0] rounded-lg text-xs font-semibold focus:ring-2 focus:ring-menthe focus:outline-none"
                >
                  {MOCK_PRODUCTS.map((prod) => (
                    <option key={prod.id} value={prod.id}>
                      {prod.name} ({formatFCFA(prod.recommendedPrice)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-nuit-500 block mb-1">Quantité</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full p-2 bg-white border border-[#E2E8F0] rounded-lg text-xs font-bold text-center focus:ring-2 focus:ring-menthe focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#EEF2F6] text-[11px]">
              <span className="text-nuit-500">Commission revendeur par unité :</span>
              <span className="font-extrabold text-menthe-700 bg-menthe-50 border border-menthe/30 px-2 py-0.5 rounded">
                +{formatFCFA(currentProduct.commission)}
              </span>
            </div>
          </div>

          {/* 2. Coordonnées Client Sénégal */}
          <div className="space-y-3">
            <span className="font-bold text-nuit uppercase tracking-wider block text-[11px]">
              2. Informations Client (Dakar & Régions)
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-nuit-500 block mb-1">Nom complet du client *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Mariama Diallo"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full p-2 bg-white border border-[#E2E8F0] rounded-lg text-xs font-medium focus:ring-2 focus:ring-menthe focus:outline-none"
                />
              </div>

              <div>
                <label className="text-nuit-500 block mb-1">Téléphone (+221) *</label>
                <input
                  type="text"
                  required
                  placeholder="+221 77 123 45 67"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full p-2 bg-white border border-[#E2E8F0] rounded-lg text-xs font-medium focus:ring-2 focus:ring-menthe focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-nuit-500 block mb-1">Zone de livraison *</label>
                <select
                  value={selectedZone.name}
                  onChange={(e) => {
                    const z = DAKAR_ZONES.find((zone) => zone.name === e.target.value);
                    if (z) setSelectedZone(z);
                  }}
                  className="w-full p-2 bg-white border border-[#E2E8F0] rounded-lg text-xs font-semibold focus:ring-2 focus:ring-menthe focus:outline-none"
                >
                  {DAKAR_ZONES.map((zone) => (
                    <option key={zone.name} value={zone.name}>
                      {zone.name} (+{formatFCFA(zone.fee)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-nuit-500 block mb-1">Repère d'adresse (facultatif)</label>
                <input
                  type="text"
                  placeholder="Ex: Face Mosquée, 2ème étage..."
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  className="w-full p-2 bg-white border border-[#E2E8F0] rounded-lg text-xs font-medium focus:ring-2 focus:ring-menthe focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* 3. Mode de paiement */}
          <div className="space-y-2">
            <span className="font-bold text-nuit uppercase tracking-wider block text-[11px]">
              3. Mode de Paiement Client
            </span>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod("wave")}
                className={`p-2.5 rounded-xl border text-center transition-all ${
                  paymentMethod === "wave"
                    ? "border-sky-500 bg-white text-[#0284C7] font-bold shadow-sm ring-2 ring-sky-200"
                    : "border-[#E2E8F0] bg-white text-nuit-600 hover:bg-[#F8FAFC]"
                }`}
              >
                Wave Mobile
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("orange_money")}
                className={`p-2.5 rounded-xl border text-center transition-all ${
                  paymentMethod === "orange_money"
                    ? "border-orange-500 bg-white text-[#C2410C] font-bold shadow-sm ring-2 ring-orange-200"
                    : "border-[#E2E8F0] bg-white text-nuit-600 hover:bg-[#F8FAFC]"
                }`}
              >
                Orange Money
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("cash")}
                className={`p-2.5 rounded-xl border text-center transition-all ${
                  paymentMethod === "cash"
                    ? "border-menthe bg-white text-nuit font-bold shadow-sm ring-2 ring-menthe/30"
                    : "border-[#E2E8F0] bg-white text-nuit-600 hover:bg-[#F8FAFC]"
                }`}
              >
                Cash livraison
              </button>
            </div>
          </div>

          {/* Récapitulatif dynamique des gains — Bloc sombre structuré */}
          <div className="p-4 rounded-xl bg-nuit text-white space-y-2">
            <div className="flex justify-between text-nuit-300">
              <span>Articles ({quantity}x)</span>
              <span className="text-white font-semibold">{formatFCFA(subtotal)}</span>
            </div>
            <div className="flex justify-between text-nuit-300">
              <span>Frais livraison ({selectedZone.name})</span>
              <span className="text-white font-semibold">{formatFCFA(deliveryFee)}</span>
            </div>
            <div className="pt-2 border-t border-nuit-700 flex justify-between items-baseline text-sm font-bold">
              <span>Total Client</span>
              <span className="text-lg text-white font-display">{formatFCFA(totalAmount)}</span>
            </div>
            <div className="pt-1 flex justify-between items-center text-menthe font-bold text-xs">
              <span>Votre Gain Revendeur :</span>
              <span className="text-sm bg-menthe/20 px-2 py-0.5 rounded border border-menthe/30">
                +{formatFCFA(commission)}
              </span>
            </div>
          </div>

          {/* Boutons validation */}
          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl font-semibold text-xs text-nuit-600 hover:bg-[#F8FAFC] transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl font-bold text-xs bg-menthe hover:bg-menthe-600 text-nuit shadow-md hover:shadow-lg transition-all active:scale-95"
            >
              Confirmer la commande
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
