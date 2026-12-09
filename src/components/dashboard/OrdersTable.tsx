"use client";

import React, { useState } from "react";
import {
  ArrowUpDown,
  Search,
  Plus,
  Eye,
  ChevronLeft,
  ChevronRight,
  MapPin,
} from "lucide-react";
import { Order } from "@/types";
import { formatFCFA } from "@/lib/format/money";
import { formatDateSN } from "@/lib/format/date";
import { PaymentBadge, DeliveryBadge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";

interface OrdersTableProps {
  orders: Order[];
  onSelectOrder: (order: Order) => void;
  onOpenNewOrder: () => void;
}

export function OrdersTable({ orders, onSelectOrder, onOpenNewOrder }: OrdersTableProps) {
  const [filterTab, setFilterTab] = useState<"all" | "pending" | "in_transit" | "delivered">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  // Filtrage des commandes
  const filteredOrders = orders.filter((order) => {
    if (filterTab === "pending" && order.deliveryStatus !== "Non expédié" && order.deliveryStatus !== "En préparation" && order.paymentStatus !== "en_attente") {
      return false;
    }
    if (filterTab === "in_transit" && order.deliveryStatus !== "En cours" && order.deliveryStatus !== "En route") {
      return false;
    }
    if (filterTab === "delivered" && order.deliveryStatus !== "Livré" && order.deliveryStatus !== "Livrée") {
      return false;
    }

    if (searchQuery.trim() !== "") {
      const q = searchQuery.toLowerCase();
      return (
        order.id.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.itemsSummary.toLowerCase().includes(q) ||
        order.zone.toLowerCase().includes(q)
      );
    }

    return true;
  });

  const totalPages = Math.ceil(filteredOrders.length / pageSize) || 1;
  const paginatedOrders = filteredOrders.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-sm overflow-hidden">
      {/* En-tête : Titre épuré "Dernières Commandes" + Bouton Vert Menthe comme sur la maquette */}
      <div className="p-5 sm:p-6 border-b border-[#F1F5F9] bg-white flex items-center justify-between gap-4">
        <div>
          <h3 className="text-lg sm:text-xl font-bold font-display text-nuit tracking-tight">
            Dernières Commandes
          </h3>
          <p className="text-xs text-nuit-400 mt-0.5">
            Suivi des ventes sans stock et livraisons à Dakar
          </p>
        </div>

        <button
          onClick={onOpenNewOrder}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm bg-menthe hover:bg-menthe-600 text-white shadow-sm hover:shadow transition-all duration-200 active:scale-95 shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Créer un nouveau produit</span>
        </button>
      </div>

      {/* Barre de recherche et filtres discrets */}
      <div className="px-5 py-3 bg-[#F5F6F8]/60 border-b border-[#F1F5F9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Onglets rapides */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-semibold">
          <button
            onClick={() => {
              setFilterTab("all");
              setCurrentPage(1);
            }}
            className={cn(
              "px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap",
              filterTab === "all"
                ? "bg-white text-nuit font-bold shadow-sm border border-[#E5E7EB]"
                : "text-nuit-500 hover:text-nuit hover:bg-white"
            )}
          >
            Toutes ({orders.length})
          </button>

          <button
            onClick={() => {
              setFilterTab("pending");
              setCurrentPage(1);
            }}
            className={cn(
              "px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap",
              filterTab === "pending"
                ? "bg-white text-nuit font-bold shadow-sm border border-[#E5E7EB]"
                : "text-nuit-500 hover:text-nuit hover:bg-white"
            )}
          >
            En attente ({orders.filter((o) => o.deliveryStatus === "Non expédié" || o.paymentStatus === "en_attente").length})
          </button>

          <button
            onClick={() => {
              setFilterTab("in_transit");
              setCurrentPage(1);
            }}
            className={cn(
              "px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap",
              filterTab === "in_transit"
                ? "bg-white text-nuit font-bold shadow-sm border border-[#E5E7EB]"
                : "text-nuit-500 hover:text-nuit hover:bg-white"
            )}
          >
            En cours ({orders.filter((o) => o.deliveryStatus === "En cours").length})
          </button>

          <button
            onClick={() => {
              setFilterTab("delivered");
              setCurrentPage(1);
            }}
            className={cn(
              "px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap",
              filterTab === "delivered"
                ? "bg-white text-nuit font-bold shadow-sm border border-[#E5E7EB]"
                : "text-nuit-500 hover:text-nuit hover:bg-white"
            )}
          >
            Livrées ({orders.filter((o) => o.deliveryStatus === "Livré").length})
          </button>
        </div>

        {/* Champ de recherche */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-nuit-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Rechercher..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-[#E5E7EB] rounded-lg text-nuit placeholder:text-nuit-400 focus:outline-none focus:ring-2 focus:ring-menthe focus:border-transparent"
          />
        </div>
      </div>

      {/* ========================================================= */}
      {/* 📱 1. VUE MOBILE (iPhone 390px) : CARTES BLANCHES AÉRÉES */}
      {/* ========================================================= */}
      <div className="block md:hidden p-4 space-y-3 bg-[#F5F6F8]/50">
        {paginatedOrders.length === 0 ? (
          <div className="py-8 text-center text-xs text-nuit-400 bg-white rounded-xl border border-[#E5E7EB]">
            Aucune commande trouvée.
          </div>
        ) : (
          paginatedOrders.map((order) => (
            <div
              key={order.id}
              onClick={() => onSelectOrder(order)}
              className="bg-white rounded-xl p-4 border border-[#E5E7EB] shadow-sm hover:border-menthe transition-all active:scale-[0.99] cursor-pointer space-y-2.5"
            >
              {/* Ligne 1 : Référence + Date jour/mois/année + Statut livraison */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-bold font-mono text-xs text-nuit bg-[#F5F6F8] px-2 py-0.5 rounded border border-[#E5E7EB]">
                    {order.id}
                  </span>
                  <span className="text-xs text-nuit-400 font-medium">
                    {formatDateSN(order.date)}
                  </span>
                </div>
                <DeliveryBadge status={order.deliveryStatus} />
              </div>

              {/* Ligne 2 : Client & Quartier */}
              <div>
                <div className="text-sm font-bold text-nuit">{order.customerName}</div>
                <div className="flex items-center gap-1 text-xs text-nuit-500 mt-0.5">
                  <MapPin className="w-3 h-3 text-nuit-400 shrink-0" />
                  <span className="truncate">{order.zone}</span>
                </div>
              </div>

              {/* Ligne 3 : Articles */}
              <div className="text-xs text-nuit-600 bg-[#F5F6F8] p-2 rounded-lg border border-[#F1F5F9] truncate">
                {order.itemsSummary}
              </div>

              {/* Ligne 4 : Montant Total FCFA + Statut Paiement */}
              <div className="pt-2 border-t border-[#F1F5F9] flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold text-nuit font-display">
                    {formatFCFA(order.totalAmount)}
                  </div>
                  <div className="text-[10px] text-menthe-700 font-semibold">
                    Gain : +{formatFCFA(order.commissionTotal)}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <PaymentBadge status={order.paymentStatus} />
                  <span className="p-1 text-nuit-400 hover:text-nuit rounded">
                    <Eye className="w-4 h-4" />
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* ========================================================= */}
      {/* 💻 2. VUE DESKTOP : TABLEAU FIDÈLE À LA MAQUETTE          */}
      {/* ========================================================= */}
      <div className="hidden md:block overflow-x-auto bg-white">
        <table className="w-full text-left border-collapse bg-white">
          <thead>
            <tr className="border-b border-[#F1F5F9] bg-white text-[12px] font-semibold text-nuit-500">
              <th className="py-4 px-6">
                <div className="flex items-center gap-1 cursor-pointer hover:text-nuit">
                  <span>ID Commande</span>
                  <ArrowUpDown className="w-3 h-3 text-nuit-400" />
                </div>
              </th>
              <th className="py-4 px-4">Date</th>
              <th className="py-4 px-4">Client</th>
              <th className="py-4 px-4">Articles</th>
              <th className="py-4 px-4">Montant Total (FCFA)</th>
              <th className="py-4 px-4">Statut Paiement</th>
              <th className="py-4 px-4">Statut Livraison</th>
              <th className="py-4 px-6 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9] text-xs text-nuit bg-white">
            {paginatedOrders.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-nuit-400">
                  Aucune commande ne correspond aux critères.
                </td>
              </tr>
            ) : (
              paginatedOrders.map((order) => (
                <tr
                  key={order.id}
                  onClick={() => onSelectOrder(order)}
                  className="hover:bg-[#F5F6F8] transition-colors cursor-pointer group"
                >
                  {/* ID Commande */}
                  <td className="py-4 px-6 font-semibold text-nuit font-mono group-hover:text-menthe-700">
                    {order.id}
                  </td>

                  {/* Date format strict jour/mois/année */}
                  <td className="py-4 px-4 text-nuit-500 whitespace-nowrap">
                    {formatDateSN(order.date)}
                  </td>

                  {/* Client */}
                  <td className="py-4 px-4">
                    <div className="font-semibold text-nuit">{order.customerName}</div>
                    <div className="text-[11px] text-nuit-400">{order.zone}</div>
                  </td>

                  {/* Articles */}
                  <td className="py-4 px-4 text-nuit-600 max-w-[200px] truncate">
                    {order.itemsSummary}
                  </td>

                  {/* Montant Total (FCFA) */}
                  <td className="py-4 px-4">
                    <div className="font-bold text-nuit text-sm">
                      {formatFCFA(order.totalAmount)}
                    </div>
                    <div className="text-[10px] text-menthe-700 font-semibold">
                      Gain : +{formatFCFA(order.commissionTotal)}
                    </div>
                  </td>

                  {/* Statut Paiement (Wave / OM / Cash) */}
                  <td className="py-4 px-4 whitespace-nowrap">
                    <PaymentBadge status={order.paymentStatus} />
                  </td>

                  {/* Statut Livraison */}
                  <td className="py-4 px-4 whitespace-nowrap">
                    <DeliveryBadge status={order.deliveryStatus} />
                  </td>

                  {/* Bouton Action */}
                  <td className="py-4 px-6 text-center">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectOrder(order);
                      }}
                      className="p-1.5 text-nuit-400 hover:text-nuit hover:bg-[#F1F5F9] rounded-lg transition-colors"
                      title="Voir les détails"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination fidèle à la maquette : « 1 » */}
      <div className="p-4 bg-white border-t border-[#F1F5F9] flex items-center justify-end gap-1.5 text-xs">
        <button
          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
          disabled={currentPage === 1}
          className="w-8 h-8 rounded-lg border border-[#E5E7EB] text-nuit-400 hover:bg-[#F5F6F8] hover:text-nuit disabled:opacity-30 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
          aria-label="Précédent"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
          <button
            key={page}
            onClick={() => setCurrentPage(page)}
            className={cn(
              "w-8 h-8 rounded-lg text-xs font-semibold transition-all flex items-center justify-center",
              currentPage === page
                ? "border border-[#1A1D21] text-nuit font-bold shadow-sm"
                : "border border-[#E5E7EB] text-nuit-500 hover:bg-[#F5F6F8] hover:text-nuit"
            )}
          >
            {page}
          </button>
        ))}

        <button
          onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
          disabled={currentPage === totalPages}
          className="w-8 h-8 rounded-lg border border-[#E5E7EB] text-nuit-400 hover:bg-[#F5F6F8] hover:text-nuit disabled:opacity-30 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
          aria-label="Suivant"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
