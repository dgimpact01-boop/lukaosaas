"use client";

import React from "react";
import {
  LayoutGrid,
  Package,
  Plus,
  Coins,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface BottomNavProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  onOpenCreateOrder: () => void;
}

export function BottomNav({
  currentTab,
  onSelectTab,
  onOpenCreateOrder,
}: BottomNavProps) {
  const isCatalog = currentTab === "catalog" || currentTab === "products";
  const isOrders = currentTab === "dashboard" || currentTab === "orders" || currentTab.startsWith("orders-");
  const isCreate = currentTab === "create";
  const isGains = currentTab === "gains" || currentTab === "versements";
  const isProfile = currentTab === "settings" || currentTab === "profile";

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#E5E7EB] lg:hidden shadow-[0_-4px_16px_rgba(11,22,64,0.06)] px-2 pb-safe">
      <div className="grid grid-cols-5 items-center h-16 max-w-md mx-auto">
        {/* 1. Onglet Catalogue (1er onglet selon la capture) */}
        <button
          onClick={() => onSelectTab("catalog")}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 py-1 transition-colors relative",
            isCatalog ? "text-nuit font-extrabold" : "text-nuit-400 hover:text-nuit-600 font-semibold"
          )}
        >
          <LayoutGrid className={cn("w-5 h-5", isCatalog ? "stroke-[2.5] text-nuit" : "stroke-2")} />
          <span className="text-[11px] leading-tight">Catalogue</span>
          {isCatalog && <span className="w-1.5 h-1.5 rounded-full bg-menthe mt-0.5" />}
        </button>

        {/* 2. Onglet Commandes (2e onglet selon la capture) */}
        <button
          onClick={() => onSelectTab("dashboard")}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 py-1 transition-colors relative",
            isOrders ? "text-nuit font-extrabold" : "text-nuit-400 hover:text-nuit-600 font-semibold"
          )}
        >
          <Package className={cn("w-5 h-5", isOrders ? "stroke-[2.5] text-nuit" : "stroke-2")} />
          <span className="text-[11px] leading-tight">Commandes</span>
          {isOrders && <span className="w-1.5 h-1.5 rounded-full bg-menthe mt-0.5" />}
        </button>

        {/* 3. Bouton central proéminent Vert Menthe (#3DDC97) : Saisir */}
        <div className="flex flex-col items-center justify-center">
          <button
            onClick={() => {
              onOpenCreateOrder();
            }}
            className="relative -top-3.5 flex flex-col items-center group focus:outline-none"
            aria-label="Saisir une nouvelle commande sans stock"
          >
            <div
              className={cn(
                "w-12 h-12 rounded-full flex items-center justify-center border-4 border-white group-active:scale-95 group-hover:scale-105 transition-transform",
                isCreate
                  ? "bg-nuit text-menthe shadow-[0_4px_14px_rgba(11,22,64,0.35)] ring-2 ring-menthe"
                  : "bg-menthe text-nuit shadow-[0_4px_14px_rgba(61,220,151,0.45)]"
              )}
            >
              <Plus className="w-6 h-6 stroke-[3]" />
            </div>
            <span
              className={cn(
                "text-[10px] -mt-0.5 tracking-tight",
                isCreate ? "font-black text-nuit" : "font-extrabold text-nuit"
              )}
            >
              Saisir
            </span>
          </button>
        </div>

        {/* 4. Onglet Gains */}
        <button
          onClick={() => onSelectTab("gains")}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 py-1 transition-colors relative",
            isGains ? "text-nuit font-extrabold" : "text-nuit-400 hover:text-nuit-600 font-semibold"
          )}
        >
          <Coins className={cn("w-5 h-5", isGains ? "stroke-[2.5] text-nuit" : "stroke-2")} />
          <span className="text-[11px] leading-tight">Gains</span>
          {isGains && <span className="w-1.5 h-1.5 rounded-full bg-menthe mt-0.5" />}
        </button>

        {/* 5. Onglet Profil */}
        <button
          onClick={() => onSelectTab("settings")}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 py-1 transition-colors relative",
            isProfile ? "text-nuit font-extrabold" : "text-nuit-400 hover:text-nuit-600 font-semibold"
          )}
        >
          <User className={cn("w-5 h-5", isProfile ? "stroke-[2.5] text-nuit" : "stroke-2")} />
          <span className="text-[11px] leading-tight">Profil</span>
          {isProfile && <span className="w-1.5 h-1.5 rounded-full bg-menthe mt-0.5" />}
        </button>
      </div>
    </nav>
  );
}
