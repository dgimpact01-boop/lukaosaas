"use client";

import React from "react";
import {
  LayoutGrid,
  Package,
  Coins,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface BottomNavProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  onOpenCreateOrder?: () => void;
}

export function BottomNav({
  currentTab,
  onSelectTab,
}: BottomNavProps) {
  const isOrders =
    currentTab === "dashboard" ||
    currentTab === "orders" ||
    currentTab.startsWith("orders-");
  const isCatalog =
    currentTab === "catalog" ||
    currentTab === "products" ||
    currentTab === "create";
  const isGains = currentTab === "gains" || currentTab === "versements";
  const isProfile = currentTab === "settings" || currentTab === "profile";

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#E5E7EB] lg:hidden shadow-[0_-4px_16px_rgba(26,29,33,0.06)] px-2 pb-safe">
      <div className="grid grid-cols-4 items-center min-h-[64px] max-w-md mx-auto">
        {/* 1. Commandes */}
        <button
          type="button"
          onClick={() => onSelectTab("dashboard")}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 py-1 transition-colors relative",
            isOrders
              ? "text-nuit font-extrabold"
              : "text-nuit-400 hover:text-nuit-600 font-semibold"
          )}
        >
          <Package
            className={cn(
              "w-5 h-5",
              isOrders ? "stroke-[2.5] text-nuit" : "stroke-2"
            )}
          />
          <span className="text-[11px] leading-tight">Commandes</span>
          {isOrders && (
            <span className="w-1.5 h-1.5 rounded-full bg-menthe mt-0.5" />
          )}
        </button>

        {/* 2. Catalogue */}
        <button
          type="button"
          onClick={() => onSelectTab("catalog")}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 py-1 transition-colors relative",
            isCatalog
              ? "text-nuit font-extrabold"
              : "text-nuit-400 hover:text-nuit-600 font-semibold"
          )}
        >
          <LayoutGrid
            className={cn(
              "w-5 h-5",
              isCatalog ? "stroke-[2.5] text-nuit" : "stroke-2"
            )}
          />
          <span className="text-[11px] leading-tight">Catalogue</span>
          {isCatalog && (
            <span className="w-1.5 h-1.5 rounded-full bg-menthe mt-0.5" />
          )}
        </button>

        {/* 3. Gains */}
        <button
          type="button"
          onClick={() => onSelectTab("gains")}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 py-1 transition-colors relative",
            isGains
              ? "text-nuit font-extrabold"
              : "text-nuit-400 hover:text-nuit-600 font-semibold"
          )}
        >
          <Coins
            className={cn(
              "w-5 h-5",
              isGains ? "stroke-[2.5] text-nuit" : "stroke-2"
            )}
          />
          <span className="text-[11px] leading-tight">Gains</span>
          {isGains && (
            <span className="w-1.5 h-1.5 rounded-full bg-menthe mt-0.5" />
          )}
        </button>

        {/* 4. Profil */}
        <button
          type="button"
          onClick={() => onSelectTab("settings")}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 py-1 transition-colors relative",
            isProfile
              ? "text-nuit font-extrabold"
              : "text-nuit-400 hover:text-nuit-600 font-semibold"
          )}
        >
          <User
            className={cn(
              "w-5 h-5",
              isProfile ? "stroke-[2.5] text-nuit" : "stroke-2"
            )}
          />
          <span className="text-[11px] leading-tight">Profil</span>
          {isProfile && (
            <span className="w-1.5 h-1.5 rounded-full bg-menthe mt-0.5" />
          )}
        </button>
      </div>
    </nav>
  );
}
