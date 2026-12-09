"use client";

import React from "react";
import { createPortal } from "react-dom";
import {
  X,
  Phone,
  MapPin,
  MessageCircle,
  Receipt,
  User,
  ShieldCheck,
} from "lucide-react";
import { Order } from "@/types";
import { formatFCFA } from "@/lib/format/money";
import { formatDateSN } from "@/lib/format/date";
import { PaymentBadge, DeliveryBadge } from "@/components/ui/Badge";

interface OrderDetailModalProps {
  order: Order | null;
  onClose: () => void;
}

export function OrderDetailModal({ order, onClose }: OrderDetailModalProps) {
  if (!order) return null;

  const cleanPhone = order.customerPhone.replace(/[^0-9]/g, "");
  const whatsappUrl = `https://wa.me/${cleanPhone}?text=Bonjour%20${encodeURIComponent(
    order.customerName
  )},%20je%20suis%20votre%20vendeur%20Lukao%20concernant%20la%20commande%20${order.id}.`;

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-nuit/75 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-[#E2E8F0] overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* En-tête de la modale — Bleu nuit #1A1D21 */}
        <div className="p-5 bg-nuit text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-menthe/20 border border-menthe/30 flex items-center justify-center text-menthe">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold font-mono tracking-wider">{order.id}</h3>
                <span className="text-xs text-nuit-200 font-normal">
                  {formatDateSN(order.date)}
                </span>
              </div>
              <p className="text-xs text-nuit-300">Détails de la commande et commission revendeur</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer les détails de la commande"
            className="p-1.5 text-nuit-300 hover:text-white rounded-lg hover:bg-nuit-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Corps avec détails — Blanc pur #FFFFFF et bordures légères #E2E8F0 */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-sm text-nuit bg-white">
          {/* Statuts */}
          <div className="flex flex-wrap items-center justify-between p-3.5 rounded-xl bg-white border border-[#E2E8F0] shadow-sm gap-3">
            <div>
              <span className="text-[11px] font-bold text-nuit-500 uppercase block mb-1">
                Statut Paiement
              </span>
              <PaymentBadge status={order.paymentStatus} />
            </div>

            <div>
              <span className="text-[11px] font-bold text-nuit-500 uppercase block mb-1">
                Statut Livraison
              </span>
              <DeliveryBadge status={order.deliveryStatus} />
            </div>

            <div className="text-right">
              <span className="text-[11px] font-bold text-nuit-500 uppercase block mb-1">
                Votre Gain
              </span>
              <span className="text-sm font-extrabold text-menthe-700 bg-menthe-50 px-2.5 py-1 rounded-md border border-menthe/30">
                +{formatFCFA(order.commissionTotal)}
              </span>
            </div>
          </div>

          {/* Informations Client */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-nuit-500 uppercase tracking-wider flex items-center gap-1.5">
              <User className="w-4 h-4 text-nuit-400" />
              <span>Destinataire (Client)</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl border border-[#E2E8F0] bg-white shadow-sm">
              <div>
                <span className="text-xs text-nuit-400 block">Nom complet</span>
                <span className="font-bold text-nuit text-sm">{order.customerName}</span>
              </div>

              <div>
                <span className="text-xs text-nuit-400 block">Téléphone Sénégal</span>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-bold text-nuit">{order.customerPhone}</span>
                  <a
                    href={`tel:${order.customerPhone}`}
                    className="p-1 text-menthe-700 hover:bg-menthe-50 rounded"
                    title="Appeler le client"
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <div className="sm:col-span-2 pt-2 border-t border-[#EEF2F6]">
                <span className="text-xs text-nuit-400 block">Zone & Adresse de livraison</span>
                <div className="flex items-start gap-1.5 mt-0.5 text-xs text-nuit-700">
                  <MapPin className="w-4 h-4 text-nuit-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-nuit">{order.zone}</span>
                    {order.landmark && (
                      <span className="block text-nuit-500 italic">
                        Repère : {order.landmark}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Articles commandés */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-nuit-500 uppercase tracking-wider">
              Articles dans le colis
            </h4>

            <div className="border border-[#E2E8F0] rounded-xl overflow-hidden divide-y divide-[#EEF2F6] bg-white shadow-sm">
              {order.articles.map((art, idx) => (
                <div key={idx} className="p-3 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-nuit">{art.name}</span>
                    <div className="text-[11px] text-nuit-400">
                      {art.quantity} x {formatFCFA(art.unitPrice)}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-nuit">
                      {formatFCFA(art.unitPrice * art.quantity)}
                    </span>
                    <div className="text-[10px] text-menthe-700 font-semibold">
                      Com : +{formatFCFA(art.commission * art.quantity)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Récapitulatif financier */}
          <div className="p-4 rounded-xl bg-white border border-[#E2E8F0] shadow-sm space-y-2 text-xs">
            <div className="flex justify-between text-nuit-600">
              <span>Sous-total articles</span>
              <span className="font-semibold">
                {formatFCFA(order.totalAmount - order.deliveryFee)}
              </span>
            </div>
            <div className="flex justify-between text-nuit-600">
              <span>Frais de livraison ({order.zone})</span>
              <span className="font-semibold">{formatFCFA(order.deliveryFee)}</span>
            </div>
            <div className="pt-2 border-t border-[#EEF2F6] flex justify-between text-sm font-bold text-nuit">
              <span>Total à encaisser client</span>
              <span className="text-base text-nuit font-display">
                {formatFCFA(order.totalAmount)}
              </span>
            </div>
          </div>

          {/* Note sur la gestion manuelle des paiements */}
          <div className="p-3 rounded-xl bg-white border border-[#E5E7EB] text-xs text-[#1A1D21] shadow-sm flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#1A1D21] shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block text-nuit">Paiements Wave & Orange Money hors plateforme</span>
              Les virements sont confirmés manuellement par l'équipe logistique Lukao. Les gains revendeurs sont versés chaque lundi.
            </div>
          </div>
        </div>

        {/* Pied de la modale avec actions */}
        <div className="p-4 bg-white border-t border-[#EEF2F6] flex items-center justify-between gap-3">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#25D366] hover:bg-[#1EBE5D] text-white shadow-sm transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Contacter sur WhatsApp</span>
          </a>

          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-white hover:bg-[#F5F6F8] text-nuit border border-[#E2E8F0] transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
