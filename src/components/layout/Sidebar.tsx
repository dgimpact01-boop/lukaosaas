"use client";

import React, { useState } from "react";
import {
  LayoutDashboard,
  ShoppingBag,
  TrendingUp,
  Package,
  Settings,
  ChevronDown,
  ChevronRight,
  Truck,
  ShieldCheck,
  Store,
  Wallet,
  Clock,
  CheckCircle,
  X,
  CreditCard,
  Info,
} from "lucide-react";
import { Logo } from "./Logo";
import { UserRole } from "@/types";
import { cn } from "@/lib/utils";

interface SidebarProps {
  activeRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  currentTab: string;
  onSelectTab: (tab: string) => void;
}

export function Sidebar({
  activeRole,
  onRoleChange,
  isOpenMobile,
  onCloseMobile,
  currentTab,
  onSelectTab,
}: SidebarProps) {
  const [ordersOpen, setOrdersOpen] = useState(true);
  const [salesOpen, setSalesOpen] = useState(false);

  return (
    <>
      {/* Barre latérale principale : affichée uniquement sur Desktop (Bleu nuit #0B1640) — sur mobile, navigation 100% par la barre du bas */}
      <aside className="hidden lg:flex flex-col w-[268px] bg-nuit border-r border-nuit-800 text-white shrink-0">
        {/* Header avec Logo Lukao */}
        <div className="flex items-center justify-between h-16 px-5 border-b border-nuit-800">
          <Logo subtitle="ESPACE VENDEUR" />
          <button
            onClick={onCloseMobile}
            className="p-1.5 text-nuit-400 hover:text-white rounded-lg lg:hidden"
            aria-label="Fermer le menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sélecteur rapide de rôle (Revendeur / Livreur / Admin) */}
        <div className="p-3 mx-3 my-2.5 rounded-xl bg-nuit-800/80 border border-nuit-700/60">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold tracking-wider text-nuit-400 uppercase">
              Rôle Actuel
            </span>
            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-menthe/20 text-menthe">
              Vendeur Actif
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1 bg-nuit p-1 rounded-lg border border-nuit-700/50">
            <button
              onClick={() => onRoleChange("revendeur")}
              className={cn(
                "py-1.5 px-2 rounded-md text-[11px] font-bold flex flex-col items-center gap-1 transition-all",
                activeRole === "revendeur"
                  ? "bg-menthe text-nuit shadow-sm"
                  : "text-nuit-400 hover:text-white hover:bg-nuit-800"
              )}
            >
              <Store className="w-3.5 h-3.5" />
              <span>Vendeur</span>
            </button>

            <button
              onClick={() => onRoleChange("livreur")}
              className={cn(
                "py-1.5 px-2 rounded-md text-[11px] font-bold flex flex-col items-center gap-1 transition-all",
                activeRole === "livreur"
                  ? "bg-menthe text-nuit shadow-sm"
                  : "text-nuit-400 hover:text-white hover:bg-nuit-800"
              )}
            >
              <Truck className="w-3.5 h-3.5" />
              <span>Livreur</span>
            </button>

            <button
              onClick={() => onRoleChange("admin")}
              className={cn(
                "py-1.5 px-2 rounded-md text-[11px] font-bold flex flex-col items-center gap-1 transition-all",
                activeRole === "admin"
                  ? "bg-menthe text-nuit shadow-sm"
                  : "text-nuit-400 hover:text-white hover:bg-nuit-800"
              )}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin</span>
            </button>
          </div>
        </div>

        {/* Menu de navigation principal */}
        <div className="flex-1 px-3 py-2 space-y-1 overflow-y-auto custom-scrollbar">
          {/* 1. Tableau de bord (Actif - Pill Vert Menthe comme sur la capture) */}
          <button
            onClick={() => {
              onSelectTab("dashboard");
              onCloseMobile();
            }}
            className={cn(
              "w-full flex items-center gap-3 px-3.5 py-3 rounded-xl font-bold text-sm transition-all duration-200",
              currentTab === "dashboard"
                ? "bg-menthe text-nuit shadow-md font-extrabold"
                : "text-white/80 hover:bg-nuit-800 hover:text-white"
            )}
          >
            <LayoutDashboard
              className={cn("w-5 h-5", currentTab === "dashboard" ? "text-nuit" : "text-menthe")}
            />
            <span>Tableau de bord</span>
          </button>

          {/* 1b. Saisir une nouvelle commande express */}
          <button
            onClick={() => {
              onSelectTab("create");
              onCloseMobile();
            }}
            className={cn(
              "w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-bold text-sm transition-all duration-200",
              currentTab === "create"
                ? "bg-menthe text-nuit shadow-md font-extrabold"
                : "text-menthe hover:bg-nuit-800 border border-menthe/30"
            )}
          >
            <ShoppingBag
              className={cn("w-4 h-4", currentTab === "create" ? "text-nuit" : "text-menthe")}
            />
            <span>+ Saisir une commande</span>
          </button>

          {/* 2. Mes Commandes (Groupe avec Accordéon) */}
          <div className="pt-2">
            <button
              onClick={() => setOrdersOpen(!ordersOpen)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-white/80 hover:bg-nuit-800 hover:text-white transition-colors text-sm font-semibold"
            >
              <div className="flex items-center gap-3">
                <ShoppingBag className="w-5 h-5 text-nuit-400" />
                <span>Mes Commandes</span>
              </div>
              {ordersOpen ? (
                <ChevronDown className="w-4 h-4 text-nuit-400" />
              ) : (
                <ChevronRight className="w-4 h-4 text-nuit-400" />
              )}
            </button>

            {ordersOpen && (
              <div className="mt-1 ml-4 pl-3 border-l-2 border-nuit-700/60 space-y-1">
                <button
                  onClick={() => {
                    onSelectTab("orders-pending");
                    onCloseMobile();
                  }}
                  className={cn(
                    "w-full flex items-center justify-between py-2 px-2.5 rounded-lg text-xs font-medium transition-colors",
                    currentTab === "orders-pending"
                      ? "text-menthe font-bold bg-nuit-800"
                      : "text-nuit-200 hover:text-white hover:bg-nuit-800/50"
                  )}
                >
                  <span className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-attente" />
                    <span>En attente</span>
                  </span>
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-attente/20 text-attente font-bold">
                    42
                  </span>
                </button>

                <button
                  onClick={() => {
                    onSelectTab("orders-paid");
                    onCloseMobile();
                  }}
                  className={cn(
                    "w-full flex items-center justify-between py-2 px-2.5 rounded-lg text-xs font-medium transition-colors",
                    currentTab === "orders-paid"
                      ? "text-menthe font-bold bg-nuit-800"
                      : "text-nuit-200 hover:text-white hover:bg-nuit-800/50"
                  )}
                >
                  <span className="flex items-center gap-2">
                    <CreditCard className="w-3.5 h-3.5 text-sky-400" />
                    <span>Payées (Wave / OM)</span>
                  </span>
                </button>

                <button
                  onClick={() => {
                    onSelectTab("orders-shipping");
                    onCloseMobile();
                  }}
                  className={cn(
                    "w-full flex items-center justify-between py-2 px-2.5 rounded-lg text-xs font-medium transition-colors",
                    currentTab === "orders-shipping"
                      ? "text-menthe font-bold bg-nuit-800"
                      : "text-nuit-200 hover:text-white hover:bg-nuit-800/50"
                  )}
                >
                  <span className="flex items-center gap-2">
                    <Truck className="w-3.5 h-3.5 text-blue-400" />
                    <span>Livraison en cours</span>
                  </span>
                </button>

                <button
                  onClick={() => {
                    onSelectTab("orders-delivered");
                    onCloseMobile();
                  }}
                  className={cn(
                    "w-full flex items-center justify-between py-2 px-2.5 rounded-lg text-xs font-medium transition-colors",
                    currentTab === "orders-delivered"
                      ? "text-menthe font-bold bg-nuit-800"
                      : "text-nuit-200 hover:text-white hover:bg-nuit-800/50"
                  )}
                >
                  <span className="flex items-center gap-2">
                    <CheckCircle className="w-3.5 h-3.5 text-menthe" />
                    <span>Livré / Payé</span>
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* 3. Ventes & Gains */}
          <div>
            <button
              onClick={() => setSalesOpen(!salesOpen)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-white/80 hover:bg-nuit-800 hover:text-white transition-colors text-sm font-semibold"
            >
              <div className="flex items-center gap-3">
                <TrendingUp className="w-5 h-5 text-nuit-400" />
                <span>Ventes & Gains</span>
              </div>
              {salesOpen ? (
                <ChevronDown className="w-4 h-4 text-nuit-400" />
              ) : (
                <ChevronRight className="w-4 h-4 text-nuit-400" />
              )}
            </button>

            {salesOpen && (
              <div className="mt-1 ml-4 pl-3 border-l-2 border-nuit-700/60 space-y-1">
                <button
                  onClick={() => {
                    onSelectTab("gains");
                    onCloseMobile();
                  }}
                  className="w-full text-left py-1.5 px-2.5 rounded-lg text-xs text-nuit-200 hover:text-white hover:bg-nuit-800/50"
                >
                  Gains de la semaine
                </button>
                <button
                  onClick={() => {
                    onSelectTab("versements");
                    onCloseMobile();
                  }}
                  className="w-full text-left py-1.5 px-2.5 rounded-lg text-xs text-nuit-200 hover:text-white hover:bg-nuit-800/50"
                >
                  Historique des versements
                </button>
              </div>
            )}
          </div>

          {/* 4. Produits (avec sous-titre explicatif comme sur l'image) */}
          <button
            onClick={() => {
              onSelectTab("products");
              onCloseMobile();
            }}
            className={cn(
              "w-full flex items-start gap-3 px-3.5 py-3 rounded-xl transition-all text-left group",
              currentTab === "products"
                ? "bg-nuit-800 text-menthe font-bold border-l-4 border-menthe"
                : "text-white/80 hover:bg-nuit-800 hover:text-white"
            )}
          >
            <Package className="w-5 h-5 mt-0.5 text-nuit-400 group-hover:text-menthe shrink-0" />
            <div className="flex flex-col">
              <span className="text-sm font-semibold">Produits</span>
              <span className="text-[11px] text-nuit-400 leading-tight mt-0.5 font-normal">
                Catalogue sans stock prêt à vendre
              </span>
            </div>
          </button>

          {/* 5. Paramètres */}
          <button
            onClick={() => {
              onSelectTab("settings");
              onCloseMobile();
            }}
            className={cn(
              "w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-colors text-sm font-semibold",
              currentTab === "settings"
                ? "bg-nuit-800 text-menthe font-bold border-l-4 border-menthe"
                : "text-white/80 hover:bg-nuit-800 hover:text-white"
            )}
          >
            <Settings className="w-5 h-5 text-nuit-400" />
            <span>Paramètres</span>
          </button>
        </div>

        {/* Encadré d'information : Modèle Lukao Sénégal */}
        <div className="p-3 mx-3 my-2 rounded-xl bg-gradient-to-br from-nuit-800 to-nuit-900 border border-nuit-700/80">
          <div className="flex items-start gap-2.5">
            <Info className="w-4 h-4 text-menthe shrink-0 mt-0.5" />
            <div className="text-[11px] text-nuit-200">
              <span className="font-bold text-white block mb-0.5">Paiements Wave & OM</span>
              Vérifiés manuellement hors plateforme. Clôture des gains chaque lundi.
            </div>
          </div>
        </div>

        {/* Pied de sidebar : Statut & Version */}
        <div className="p-4 border-t border-nuit-800 flex items-center justify-between text-xs text-nuit-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-menthe animate-ping" />
            <span className="text-[11px] font-medium text-white/90">Lukao v1.0 (Dakar)</span>
          </div>
          <span className="text-[10px] text-nuit-400">FCFA (XOF)</span>
        </div>
      </aside>
    </>
  );
}
