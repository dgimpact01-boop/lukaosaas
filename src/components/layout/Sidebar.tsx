"use client";

import React from "react";
import {
  LayoutDashboard,
  LayoutGrid,
  Package,
  Coins,
  Settings,
  Truck,
  ShieldCheck,
  Store,
  MessageCircle,
  Mail,
  LogOut,
  Headphones,
  Banknote,
  User,
  ClipboardList,
  Wallet,
  Users,
} from "lucide-react";
import { Logo } from "./Logo";
import { UserRole, VendorTier } from "@/types";
import { cn } from "@/lib/utils";

interface SidebarProps {
  activeRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  currentTab: string;
  onSelectTab: (tab: string) => void;
  canSwitchRole?: boolean;
  canManagePayouts?: boolean;
  userName?: string;
  userRoleLabel?: string;
  vendorTier?: VendorTier;
  onSignOut?: () => void;
}

export function Sidebar({
  activeRole,
  onRoleChange,
  onCloseMobile,
  currentTab,
  onSelectTab,
  canSwitchRole = false,
  canManagePayouts = true,
  userName = "Vendeur Lukao",
  vendorTier = "simple",
  onSignOut,
}: SidebarProps) {
  const isDashboard = currentTab === "dashboard";
  const isCatalog =
    currentTab === "catalog" ||
    currentTab === "products" ||
    currentTab === "create";
  const isOrders =
    currentTab === "orders" || currentTab.startsWith("orders-");
  const isGains = currentTab === "gains" || currentTab === "versements";
  const isSettings = currentTab === "settings" || currentTab === "profile";

  const initials =
    userName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || "LK";

  const planShortLabel =
    activeRole === "revendeur"
      ? vendorTier === "pro"
        ? "Plan Pro"
        : "Plan (S)"
      : activeRole === "livreur"
      ? "Livreur"
      : activeRole === "admin_ops"
      ? "Admin Ops"
      : "Super-Admin";

  const isAdminSpace = activeRole === "admin" || activeRole === "admin_ops";

  const navItems =
    activeRole === "livreur"
      ? [
          {
            id: "driver-tournee",
            label: "Tournée du jour",
            icon: Truck,
            active: currentTab === "driver-tournee" || currentTab === "tournee",
          },
          {
            id: "driver-cash",
            label: "Historique & Cash",
            icon: Banknote,
            active: currentTab === "driver-cash" || currentTab === "cash",
          },
          {
            id: "driver-profil",
            label: "Profil Livreur",
            icon: User,
            active: currentTab === "driver-profil" || currentTab === "profil",
          },
        ]
      : isAdminSpace
      ? [
          {
            id: "admin-commandes",
            label: "Commandes",
            icon: ClipboardList,
            active:
              currentTab === "admin-commandes" || currentTab === "commandes",
          },
          {
            id: "admin-catalogue",
            label: "Catalogue & Stocks",
            icon: LayoutGrid,
            active:
              currentTab === "admin-catalogue" || currentTab === "catalogue",
          },
          ...(canManagePayouts
            ? [
                {
                  id: "admin-versements",
                  label: "Versements Vendeurs",
                  icon: Wallet,
                  active:
                    currentTab === "admin-versements" ||
                    currentTab === "versements",
                },
              ]
            : []),
          {
            id: "admin-equipe",
            label: "Équipe & Paramètres",
            icon: Users,
            active: currentTab === "admin-equipe" || currentTab === "equipe",
          },
        ]
      : [
          {
            id: "dashboard",
            label: "Tableau de bord",
            icon: LayoutDashboard,
            active: isDashboard,
          },
          {
            id: "catalog",
            label: "Catalogue",
            icon: LayoutGrid,
            active: isCatalog,
          },
          {
            id: "orders",
            label: "Commandes",
            icon: Package,
            active: isOrders,
          },
          {
            id: "gains",
            label: "Ventes & Gains",
            icon: Coins,
            active: isGains,
          },
          {
            id: "settings",
            label: "Paramètres",
            icon: Settings,
            active: isSettings,
          },
        ];

  const subtitle =
    activeRole === "revendeur"
      ? "ESPACE VENDEUR"
      : activeRole === "livreur"
      ? "ESPACE LIVREUR"
      : activeRole === "admin_ops"
      ? "ADMIN OPÉRATIONS"
      : "SUPER-ADMIN";

  return (
    <aside
      aria-label="Navigation principale"
      className="hidden lg:flex flex-col w-[268px] h-screen sticky top-0 bg-nuit border-r border-nuit-800 text-white shrink-0 overflow-hidden"
    >
      {/* En-tête Logo fixe */}
      <div className="flex items-center justify-between h-16 px-5 border-b border-nuit-800 shrink-0">
        <Logo subtitle={subtitle} />
      </div>

      {/* Zone centrale scrollable indépendamment (souris + clavier) */}
      <div
        tabIndex={0}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-scrollbar px-3.5 py-4 space-y-5 focus:outline-none"
      >
        {/* Sélecteur de rôle : STRICTEMENT réservé à l'Admin / Super-Admin */}
        {canSwitchRole && (
          <div className="p-3 rounded-2xl bg-nuit-800/80 border border-nuit-700/60">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold tracking-wider text-nuit-400 uppercase">
                Rôle actuel
              </span>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-white/10 text-white/90">
                Super-Admin
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1 bg-nuit p-1 rounded-xl border border-nuit-700/50">
              <button
                type="button"
                onClick={() => onRoleChange("revendeur")}
                className={cn(
                  "py-1.5 px-2 rounded-lg text-[11px] font-bold flex flex-col items-center gap-1 transition-all",
                  activeRole === "revendeur"
                    ? "bg-menthe text-white shadow-sm"
                    : "text-nuit-400 hover:text-white hover:bg-nuit-800"
                )}
              >
                <Store className="w-3.5 h-3.5" />
                <span>Vendeur</span>
              </button>

              <button
                type="button"
                onClick={() => onRoleChange("livreur")}
                className={cn(
                  "py-1.5 px-2 rounded-lg text-[11px] font-bold flex flex-col items-center gap-1 transition-all",
                  activeRole === "livreur"
                    ? "bg-menthe text-white shadow-sm"
                    : "text-nuit-400 hover:text-white hover:bg-nuit-800"
                )}
              >
                <Truck className="w-3.5 h-3.5" />
                <span>Livreur</span>
              </button>

              <button
                type="button"
                onClick={() => onRoleChange("admin")}
                className={cn(
                  "py-1.5 px-2 rounded-lg text-[11px] font-bold flex flex-col items-center gap-1 transition-all",
                  activeRole === "admin" || activeRole === "admin_ops"
                    ? "bg-menthe text-white shadow-sm"
                    : "text-nuit-400 hover:text-white hover:bg-nuit-800"
                )}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin</span>
              </button>
            </div>
          </div>
        )}

        {/* Navigation principale simple et espacée (5 entrées exactes) */}
        <nav className="space-y-1.5">
          <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-nuit-400 block mb-2">
            Navigation
          </span>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={cn(
                  "w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm transition-all duration-150",
                  item.active
                    ? "bg-menthe text-white font-extrabold shadow-sm"
                    : "text-white/75 hover:bg-nuit-800 hover:text-white font-semibold"
                )}
              >
                <Icon
                  className={cn(
                    "w-4 h-4 shrink-0",
                    item.active ? "text-white stroke-[2.5]" : "text-nuit-400"
                  )}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Pied de sidebar ancré en bas : Besoin d'aide ? + Carte profil */}
      <div className="shrink-0 p-3.5 border-t border-nuit-800 space-y-2.5 bg-nuit-900/50">
        {/* Encart compact Besoin d'aide ? */}
        <div className="p-3 rounded-2xl bg-nuit-800/80 border border-nuit-700/70 space-y-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-white/10 text-white flex items-center justify-center shrink-0">
              <Headphones className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-extrabold text-white block leading-tight">
                Besoin d&apos;aide ?
              </span>
              <span className="text-[10px] text-nuit-400 block truncate">
                Support Lukao Dakar
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <a
              href="https://wa.me/221784243160"
              target="_blank"
              rel="noopener noreferrer"
              className="py-1.5 px-2 rounded-lg bg-white/10 hover:bg-white/15 text-white text-[11px] font-bold flex items-center justify-center gap-1 transition-colors"
              title="Contacter le support WhatsApp (+221 78 424 31 60)"
            >
              <MessageCircle className="w-3 h-3 shrink-0" />
              <span>WhatsApp</span>
            </a>
            <a
              href="mailto:lukaoacademy@gmail.com"
              className="py-1.5 px-2 rounded-lg bg-white/10 hover:bg-white/15 text-white text-[11px] font-bold flex items-center justify-center gap-1 transition-colors"
              title="Envoyer un e-mail à lukaoacademy@gmail.com"
            >
              <Mail className="w-3 h-3 shrink-0" />
              <span>E-mail</span>
            </a>
          </div>
        </div>

        {/* Carte profil connecté + Déconnexion */}
        <div className="p-2.5 rounded-2xl bg-nuit-800/60 border border-nuit-700/60 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() =>
              onSelectTab(
                activeRole === "livreur"
                  ? "driver-profil"
                  : isAdminSpace
                  ? "admin-equipe"
                  : "settings"
              )
            }
            className="flex items-center gap-2.5 min-w-0 text-left group"
          >
            <div className="w-9 h-9 rounded-xl bg-white text-nuit font-extrabold text-xs font-display flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <span className="text-xs font-extrabold text-white block truncate group-hover:underline">
                {userName}
              </span>
              <span className="inline-block text-[10px] font-bold text-nuit-300 mt-0.5">
                {planShortLabel}
              </span>
            </div>
          </button>

          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              title="Se déconnecter"
              aria-label="Se déconnecter"
              className="p-2 rounded-xl bg-white/5 hover:bg-menthe text-nuit-300 hover:text-white transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
