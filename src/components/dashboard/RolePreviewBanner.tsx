import React from "react";
import { Store, Truck, ShieldCheck, Sparkles } from "lucide-react";
import { UserRole } from "@/types";
import { cn } from "@/lib/utils";

interface RolePreviewBannerProps {
  activeRole: UserRole;
  onRoleChange: (role: UserRole) => void;
}

export function RolePreviewBanner({ activeRole, onRoleChange }: RolePreviewBannerProps) {
  return (
    <div className="bg-nuit text-white rounded-2xl p-3 sm:p-4 md:p-5 mb-4 sm:mb-6 shadow-md border border-nuit-700/80">
      {/* Version Mobile compacte : aucun débordement horizontal, 100% responsive sur 390px */}
      <div className="md:hidden space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-menthe animate-pulse" />
            <span className="text-xs font-bold text-white">Espace actif :</span>
            <span className="text-xs font-bold text-menthe">
              {activeRole === "revendeur"
                ? "Vendeur sans stock"
                : activeRole === "livreur"
                ? "Livreur"
                : "Super-Admin"}
            </span>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-menthe text-white font-extrabold">
            Dakar
          </span>
        </div>

        {/* Segmented control 3 colonnes parfait pour 390px */}
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-nuit-900 rounded-xl border border-nuit-700/70">
          <button
            onClick={() => onRoleChange("revendeur")}
            className={cn(
              "py-1.5 px-1 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all text-center",
              activeRole === "revendeur"
                ? "bg-menthe text-white shadow-sm font-extrabold"
                : "text-nuit-300 hover:text-white"
            )}
          >
            <Store className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Vendeur</span>
          </button>

          <button
            onClick={() => onRoleChange("livreur")}
            className={cn(
              "py-1.5 px-1 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all text-center",
              activeRole === "livreur"
                ? "bg-menthe text-white shadow-sm font-extrabold"
                : "text-nuit-300 hover:text-white"
            )}
          >
            <Truck className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Livreur</span>
          </button>

          <button
            onClick={() => onRoleChange("admin")}
            className={cn(
              "py-1.5 px-1 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all text-center",
              activeRole === "admin"
                ? "bg-menthe text-white shadow-sm font-extrabold"
                : "text-nuit-300 hover:text-white"
            )}
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Admin</span>
          </button>
        </div>
      </div>

      {/* Version Tablette & Desktop (>= md) */}
      <div className="hidden md:flex flex-row items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-menthe/20 border border-menthe/30 flex items-center justify-center text-menthe shrink-0 mt-0.5">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold font-display text-white">
                Espace actif : <span className="text-menthe">Revendeur (Vente sans stock)</span>
              </h2>
              <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-menthe text-white">
                Vue en cours
              </span>
            </div>
            <p className="text-xs text-nuit-200 mt-1 max-w-xl">
              Vous visualisez le tableau de bord du <strong>Revendeur</strong> (commissions, catalogue et commandes). Vous pouvez basculer en un clic vers la vue <strong>Livreur</strong> ou <strong>Super-Admin</strong>.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => onRoleChange("revendeur")}
            className={cn(
              "flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all shadow-sm",
              activeRole === "revendeur"
                ? "bg-menthe text-white font-extrabold ring-2 ring-menthe/40"
                : "bg-nuit-700/80 hover:bg-nuit-700 text-white"
            )}
          >
            <Store className="w-4 h-4" />
            <span>Espace Vendeur</span>
          </button>

          <button
            onClick={() => onRoleChange("livreur")}
            className={cn(
              "flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all shadow-sm",
              activeRole === "livreur"
                ? "bg-menthe text-white font-extrabold ring-2 ring-menthe/40"
                : "bg-nuit-700/80 hover:bg-nuit-700 text-white"
            )}
          >
            <Truck className="w-4 h-4" />
            <span>Espace Livreur</span>
          </button>

          <button
            onClick={() => onRoleChange("admin")}
            className={cn(
              "flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all shadow-sm",
              activeRole === "admin"
                ? "bg-menthe text-white font-extrabold ring-2 ring-menthe/40"
                : "bg-nuit-700/80 hover:bg-nuit-700 text-white"
            )}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Super-Admin</span>
          </button>
        </div>
      </div>
    </div>
  );
}
