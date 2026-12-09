"use client";

import React from "react";
import { ClipboardList, LayoutGrid, Wallet, Users } from "lucide-react";
import { cn } from "@/lib/utils";

export type AdminTab = "commandes" | "catalogue" | "versements" | "equipe";

interface AdminBottomNavProps {
  currentTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  activeOrdersCount: number;
  pendingUsersCount: number;
  showPayoutsTab: boolean;
}

export function AdminBottomNav({
  currentTab,
  onSelectTab,
  activeOrdersCount,
  pendingUsersCount,
  showPayoutsTab,
}: AdminBottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#E5E7EB] lg:hidden shadow-[0_-4px_16px_rgba(11,22,64,0.06)] px-2 pb-safe">
      <div
        className={cn(
          "grid items-center h-16 max-w-md mx-auto",
          showPayoutsTab ? "grid-cols-4" : "grid-cols-3"
        )}
      >
        {/* 1. Commandes */}
        <button
          type="button"
          onClick={() => onSelectTab("commandes")}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 py-1 transition-colors relative",
            currentTab === "commandes"
              ? "text-nuit font-extrabold"
              : "text-nuit-400 hover:text-nuit-600 font-semibold"
          )}
        >
          <div className="relative">
            <ClipboardList
              className={cn(
                "w-5 h-5",
                currentTab === "commandes" ? "stroke-[2.5] text-nuit" : "stroke-2"
              )}
            />
            {activeOrdersCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-menthe text-white text-[10px] font-black flex items-center justify-center">
                {activeOrdersCount}
              </span>
            )}
          </div>
          <span className="text-[11px] leading-tight">Commandes</span>
          {currentTab === "commandes" && (
            <span className="w-1.5 h-1.5 rounded-full bg-menthe mt-0.5" />
          )}
        </button>

        {/* 2. Catalogue */}
        <button
          type="button"
          onClick={() => onSelectTab("catalogue")}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 py-1 transition-colors relative",
            currentTab === "catalogue"
              ? "text-nuit font-extrabold"
              : "text-nuit-400 hover:text-nuit-600 font-semibold"
          )}
        >
          <LayoutGrid
            className={cn(
              "w-5 h-5",
              currentTab === "catalogue" ? "stroke-[2.5] text-nuit" : "stroke-2"
            )}
          />
          <span className="text-[11px] leading-tight">Catalogue</span>
          {currentTab === "catalogue" && (
            <span className="w-1.5 h-1.5 rounded-full bg-menthe mt-0.5" />
          )}
        </button>

        {/* 3. Versements (masqué pour Admin sans accès financier) */}
        {showPayoutsTab && (
          <button
            type="button"
            onClick={() => onSelectTab("versements")}
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 py-1 transition-colors relative",
              currentTab === "versements"
                ? "text-nuit font-extrabold"
                : "text-nuit-400 hover:text-nuit-600 font-semibold"
            )}
          >
            <Wallet
              className={cn(
                "w-5 h-5",
                currentTab === "versements" ? "stroke-[2.5] text-nuit" : "stroke-2"
              )}
            />
            <span className="text-[11px] leading-tight">Versements</span>
            {currentTab === "versements" && (
              <span className="w-1.5 h-1.5 rounded-full bg-menthe mt-0.5" />
            )}
          </button>
        )}

        {/* 4. Équipe */}
        <button
          type="button"
          onClick={() => onSelectTab("equipe")}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 py-1 transition-colors relative",
            currentTab === "equipe"
              ? "text-nuit font-extrabold"
              : "text-nuit-400 hover:text-nuit-600 font-semibold"
          )}
        >
          <div className="relative">
            <Users
              className={cn(
                "w-5 h-5",
                currentTab === "equipe" ? "stroke-[2.5] text-nuit" : "stroke-2"
              )}
            />
            {pendingUsersCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-nuit text-menthe text-[10px] font-black flex items-center justify-center">
                {pendingUsersCount}
              </span>
            )}
          </div>
          <span className="text-[11px] leading-tight">Équipe</span>
          {currentTab === "equipe" && (
            <span className="w-1.5 h-1.5 rounded-full bg-menthe mt-0.5" />
          )}
        </button>
      </div>
    </nav>
  );
}
