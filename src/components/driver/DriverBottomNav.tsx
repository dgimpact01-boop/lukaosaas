"use client";

import React from "react";
import { Truck, Wallet, User } from "lucide-react";
import { cn } from "@/lib/utils";

export type DriverTab = "tournee" | "cash" | "profil";

interface DriverBottomNavProps {
  currentTab: DriverTab;
  onSelectTab: (tab: DriverTab) => void;
  pendingCount: number;
}

export function DriverBottomNav({
  currentTab,
  onSelectTab,
  pendingCount,
}: DriverBottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#E5E7EB] lg:hidden shadow-[0_-4px_16px_rgba(11,22,64,0.06)] px-3 pb-safe">
      <div className="grid grid-cols-3 items-center h-16 max-w-md mx-auto">
        {/* 1. Tournée */}
        <button
          type="button"
          onClick={() => onSelectTab("tournee")}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 py-1 transition-colors relative",
            currentTab === "tournee"
              ? "text-nuit font-extrabold"
              : "text-nuit-400 hover:text-nuit-600 font-semibold"
          )}
        >
          <div className="relative">
            <Truck
              className={cn(
                "w-5 h-5",
                currentTab === "tournee" ? "stroke-[2.5] text-nuit" : "stroke-2"
              )}
            />
            {pendingCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-menthe text-white text-[10px] font-black flex items-center justify-center">
                {pendingCount}
              </span>
            )}
          </div>
          <span className="text-[11px] leading-tight">Tournée</span>
          {currentTab === "tournee" && (
            <span className="w-1.5 h-1.5 rounded-full bg-menthe mt-0.5" />
          )}
        </button>

        {/* 2. Historique & Cash */}
        <button
          type="button"
          onClick={() => onSelectTab("cash")}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 py-1 transition-colors relative",
            currentTab === "cash"
              ? "text-nuit font-extrabold"
              : "text-nuit-400 hover:text-nuit-600 font-semibold"
          )}
        >
          <Wallet
            className={cn(
              "w-5 h-5",
              currentTab === "cash" ? "stroke-[2.5] text-nuit" : "stroke-2"
            )}
          />
          <span className="text-[11px] leading-tight">Historique &amp; Cash</span>
          {currentTab === "cash" && (
            <span className="w-1.5 h-1.5 rounded-full bg-menthe mt-0.5" />
          )}
        </button>

        {/* 3. Profil */}
        <button
          type="button"
          onClick={() => onSelectTab("profil")}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 py-1 transition-colors relative",
            currentTab === "profil"
              ? "text-nuit font-extrabold"
              : "text-nuit-400 hover:text-nuit-600 font-semibold"
          )}
        >
          <User
            className={cn(
              "w-5 h-5",
              currentTab === "profil" ? "stroke-[2.5] text-nuit" : "stroke-2"
            )}
          />
          <span className="text-[11px] leading-tight">Profil</span>
          {currentTab === "profil" && (
            <span className="w-1.5 h-1.5 rounded-full bg-menthe mt-0.5" />
          )}
        </button>
      </div>
    </nav>
  );
}
