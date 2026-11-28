"use client";

import React, { useState } from "react";
import {
  Search,
  MapPin,
  Check,
  AlertCircle,
} from "lucide-react";
import { Order } from "@/types";
import { formatFCFA } from "@/lib/format/money";
import { formatDateSN } from "@/lib/format/date";

interface OrdersRealtimeFeedProps {
  orders: Order[];
  onSelectOrder: (order: Order) => void;
}

export function OrdersRealtimeFeed({
  orders,
  onSelectOrder,
}: OrdersRealtimeFeedProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<string>("Toutes");

  const filterTabs = [
    "Toutes",
    "Nouvelle",
    "Confirmée",
    "En préparation",
    "En route",
    "Livrée",
    "Annulée",
  ];

  // Filtrage
  const filteredOrders = orders.filter((order) => {
    if (
      activeFilter === "Nouvelle" &&
      order.deliveryStatus !== "Nouvelle" &&
      order.deliveryStatus !== "Non expédié"
    ) {
      return false;
    }
    if (activeFilter === "Confirmée" && order.deliveryStatus !== "Confirmée") return false;
    if (activeFilter === "En préparation" && order.deliveryStatus !== "En préparation") return false;
    if (activeFilter === "En route" && order.deliveryStatus !== "En route") return false;
    if (
      activeFilter === "Livrée" &&
      order.deliveryStatus !== "Livrée" &&
      order.deliveryStatus !== "Livré"
    ) {
      return false;
    }
    if (
      activeFilter === "Annulée" &&
      order.deliveryStatus !== "Annulée" &&
      order.deliveryStatus !== "Annulé"
    ) {
      return false;
    }

    if (searchQuery.trim() !== "") {
      const q = searchQuery.toLowerCase();
      return (
        order.id.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.customerPhone.toLowerCase().includes(q) ||
        order.itemsSummary.toLowerCase().includes(q) ||
        order.zone.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-4">
      {/* 1. Champ de recherche */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-nuit-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="N° LK-2026..., nom ou tél client..."
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#E5E7EB] rounded-2xl text-xs font-medium text-nuit placeholder:text-nuit-400 focus:outline-none focus:ring-2 focus:ring-menthe shadow-xs"
        />
      </div>

      {/* 2. Filtres pilules horizontaux */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        {filterTabs.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveFilter(tab)}
            className={`px-3.5 py-1.5 rounded-full whitespace-nowrap transition-colors font-bold ${
              activeFilter === tab
                ? "bg-nuit text-white shadow-xs"
                : "bg-white text-nuit-500 hover:text-nuit hover:bg-[#F8FAFC] border border-[#E5E7EB]"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* 3. En-tête de section */}
      <div className="flex items-center justify-between pt-1">
        <h3 className="text-sm sm:text-base font-bold font-display text-nuit">
          Suivi en temps réel
        </h3>
        <span className="text-xs text-nuit-400 font-medium">
          {filteredOrders.length} {filteredOrders.length > 1 ? "commandes" : "commande"}
        </span>
      </div>

      {/* 4. Liste des cartes de commande */}
      <div className="space-y-3">
        {filteredOrders.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-[#E5E7EB] text-xs text-nuit-400">
            Aucune commande ne correspond aux critères sélectionnés.
          </div>
        ) : (
          filteredOrders.map((order) => {
            const isDelivered =
              order.deliveryStatus === "Livrée" || order.deliveryStatus === "Livré";
            const isCancelled =
              order.deliveryStatus === "Annulée" || order.deliveryStatus === "Annulé";

            // Formatage de date strict jour/mois/année avec heure
            const dateObj = new Date(order.date);
            const hours = String(dateObj.getHours()).padStart(2, "0");
            const minutes = String(dateObj.getMinutes()).padStart(2, "0");
            const formattedDateWithTime = `${formatDateSN(order.date)}, ${hours}:${minutes}`;

            return (
              <div
                key={order.id}
                onClick={() => onSelectOrder(order)}
                className="bg-white rounded-2xl p-4 border border-[#E5E7EB] shadow-xs hover:border-menthe transition-all active:scale-[0.99] cursor-pointer space-y-3"
              >
                {/* Ligne 1 : Référence + Date jour/mois/année + Badge statut */}
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold font-mono text-nuit">
                      {order.id}
                    </span>
                    <span className="text-nuit-400">•</span>
                    <span className="text-nuit-400 font-medium text-[11px]">
                      {formattedDateWithTime}
                    </span>
                  </div>

                  {(order.deliveryStatus === "Nouvelle" ||
                    order.deliveryStatus === "Non expédié") && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-nuit text-menthe">
                      Nouvelle
                    </span>
                  )}
                  {order.deliveryStatus === "Confirmée" && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-[#0284C7] border border-sky-200">
                      Confirmée
                    </span>
                  )}
                  {order.deliveryStatus === "En préparation" && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                      En préparation
                    </span>
                  )}
                  {(order.deliveryStatus === "En route" ||
                    order.deliveryStatus === "En cours") && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                      En route
                    </span>
                  )}
                  {isDelivered && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-menthe-50 text-menthe-700 border border-menthe/30">
                      Livrée
                    </span>
                  )}
                  {isCancelled && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F1F5F9] text-nuit-500 border border-[#E2E8F0]">
                      Annulée
                    </span>
                  )}
                </div>

                {/* Ligne 2 : Client & Téléphone */}
                <div className="flex items-baseline justify-between text-xs">
                  <div className="font-extrabold text-sm text-nuit">
                    {order.customerName}
                  </div>
                  <div className="text-nuit-500 font-semibold text-xs">
                    {order.customerPhone}
                  </div>
                </div>

                {/* Ligne 3 : Quartier / Zone */}
                <div className="flex items-center gap-1 text-xs text-nuit-500">
                  <MapPin className="w-3.5 h-3.5 text-alerte shrink-0" />
                  <span>{order.zone}</span>
                </div>

                {/* Ligne 4 : Boîte Produit & Gain */}
                <div className="bg-[#F8FAFC] p-3 rounded-xl border border-[#F1F5F9] flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-nuit">{order.itemsSummary}</div>
                    <div className="text-[11px] text-nuit-400 mt-0.5">
                      Client paie :{" "}
                      <strong className="text-nuit">
                        {formatFCFA(order.totalAmount)}
                      </strong>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] font-bold text-nuit-400 block tracking-wider uppercase">
                      VOTRE GAIN
                    </span>
                    <span
                      className={`text-sm font-extrabold font-display ${
                        isCancelled
                          ? "line-through text-nuit-400"
                          : "text-menthe-700"
                      }`}
                    >
                      {formatFCFA(order.commissionTotal)}
                    </span>
                  </div>
                </div>

                {/* Cas 1 : Commande Livrée -> Cash encaissé par Lukao */}
                {isDelivered && (
                  <div className="pt-2 border-t border-[#F1F5F9] flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 text-menthe-700 font-bold">
                      <Check className="w-4 h-4 stroke-[3]" />
                      <span>Cash encaissé par Lukao</span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        alert(`Demande de retour initiée pour ${order.id}.`);
                      }}
                      className="text-nuit-400 hover:text-nuit underline font-medium"
                    >
                      Demander un retour
                    </button>
                  </div>
                )}

                {/* Cas 2 : Commande Annulée -> Alerte motif + notes de précision */}
                {isCancelled && order.cancellationReason && (
                  <div className="p-3 bg-red-50/70 rounded-xl border border-red-200 text-xs text-red-800 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold">
                      <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                      <span>Motif : {order.cancellationReason}</span>
                    </div>
                    {order.cancellationDetails && (
                      <p className="text-[11px] text-red-700 leading-relaxed">
                        {order.cancellationDetails}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
