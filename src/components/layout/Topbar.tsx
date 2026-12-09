"use client";

import React, { useState, useEffect, useRef } from "react";
import { Bell, ChevronDown, Mail, LogOut } from "lucide-react";
import { AppNotification, UserRole, VendorTier } from "@/types";
import { formatDateSN } from "@/lib/format/date";

interface TopbarProps {
  onToggleMobileMenu: () => void;
  activeRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  onOpenNewOrder?: () => void;
  onSelectTab?: (tab: string) => void;
  sellerName?: string;
  currentUserName?: string;
  vendorTier?: VendorTier;
  canSwitchRole?: boolean;
  onSignOut?: () => void;
  notifications: AppNotification[];
  bellPulse?: boolean;
  onClickNotification: (notif: AppNotification) => void;
  onMarkAllRead: () => void;
}

export function Topbar({
  activeRole,
  onRoleChange,
  sellerName = "Vendeur",
  currentUserName,
  vendorTier = "simple",
  canSwitchRole = true,
  onSignOut,
  notifications,
  bellPulse = false,
  onClickNotification,
  onMarkAllRead,
}: TopbarProps) {
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const roleRef = useRef<HTMLDivElement>(null);

  // Notifications destinées au rôle actif
  const roleNotifications = notifications.filter((n) =>
    n.targetRoles.includes(activeRole)
  );
  const unreadCount = roleNotifications.filter((n) => !n.read).length;

  // Fermeture automatique au clic/tap extérieur, focus, défilement ou Échap
  useEffect(() => {
    if (!showNotifications && !showRoleMenu) return;

    const handleOutsideInteraction = (event: Event) => {
      const target = event.target as Node | null;
      if (!target) return;

      if (showNotifications && notifRef.current && !notifRef.current.contains(target)) {
        setShowNotifications(false);
      }
      if (showRoleMenu && roleRef.current && !roleRef.current.contains(target)) {
        setShowRoleMenu(false);
      }
    };

    const handleScroll = (event: Event) => {
      const target = event.target as Node | null;
      if (
        showNotifications &&
        notifRef.current &&
        target &&
        !notifRef.current.contains(target)
      ) {
        setShowNotifications(false);
      }
      if (showRoleMenu) {
        setShowRoleMenu(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowNotifications(false);
        setShowRoleMenu(false);
      }
    };

    document.addEventListener("pointerdown", handleOutsideInteraction, true);
    document.addEventListener("touchstart", handleOutsideInteraction, true);
    document.addEventListener("focusin", handleOutsideInteraction, true);
    window.addEventListener("scroll", handleScroll, { capture: true, passive: true });
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideInteraction, true);
      document.removeEventListener("touchstart", handleOutsideInteraction, true);
      document.removeEventListener("focusin", handleOutsideInteraction, true);
      window.removeEventListener("scroll", handleScroll, true);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showNotifications, showRoleMenu]);

  const roleBadgeLabel =
    activeRole === "revendeur"
      ? `VENDEUR (${vendorTier === "pro" ? "Pro" : "S"})`
      : activeRole === "livreur"
      ? "LIVREUR"
      : activeRole === "admin_ops"
      ? "ADMIN OPS"
      : "ADMIN";

  const greetingName =
    currentUserName ||
    (activeRole === "revendeur"
      ? sellerName || "Vendeur"
      : activeRole === "livreur"
      ? "Livreur"
      : activeRole === "admin_ops"
      ? "Admin Ops"
      : "Super-Admin");

  const rolePillShort =
    activeRole === "revendeur"
      ? "Vendeur"
      : activeRole === "livreur"
      ? "Livreur"
      : activeRole === "admin_ops"
      ? "Admin Ops"
      : "Super-Admin";

  return (
    <header className="sticky top-0 z-30 shrink-0 flex items-center justify-between min-h-[68px] lg:h-16 safe-top-bar px-4 sm:px-6 lg:px-8 bg-white border-b border-[#E5E7EB] shadow-2xs">
      {/* ===================== GAUCHE : Mobile = Logo + Badge + Bonjour | Desktop = Indicateurs temps réel & versement ===================== */}
      <div className="flex items-center gap-3 min-w-0">
        {/* En-tête mobile (logo LUKAO + badge (S)/Pro + Bonjour) */}
        <div className="flex lg:hidden items-center gap-2.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-white border border-[#E5E7EB] flex items-center justify-center shadow-xs select-none shrink-0 overflow-hidden p-0.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icon-192.png"
              alt="Logo LUKAO"
              className="w-full h-full object-contain"
            />
          </div>

          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-extrabold font-display text-base sm:text-lg text-nuit leading-tight">
                Lukao
              </span>
              <span
                className="px-1.5 py-0.5 rounded text-[10px] font-extrabold tracking-wider bg-[#F4F1EE] text-nuit border border-[#E6E1DB] uppercase whitespace-nowrap"
                title={
                  activeRole === "revendeur" && vendorTier !== "pro"
                    ? "Plan Simple (S)"
                    : roleBadgeLabel
                }
              >
                {roleBadgeLabel}
              </span>
            </div>
            <span className="text-xs text-nuit-400 font-medium leading-tight mt-0.5 truncate">
              Bonjour, {greetingName}
            </span>
          </div>
        </div>

        {/* Bandeau supérieur desktop net : temps réel + rappel versement hebdomadaire */}
        <div className="hidden lg:flex items-center gap-3 min-w-0">
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F8F7F6] border border-[#E5E7EB] text-xs font-bold text-nuit shrink-0">
            <span className="w-2 h-2 rounded-full bg-menthe shrink-0" />
            <span>Temps réel actif</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F4F1EE] border border-[#E6E1DB] text-xs font-semibold text-nuit-600 truncate">
            <span>
              {activeRole === "livreur"
                ? "Tournée Dakar (0 FCFA) & Régions (2 000 FCFA) • Remise cash Lukao"
                : "Versements hebdomadaires chaque dimanche (Wave / Orange Money)"}
            </span>
          </span>
        </div>
      </div>

      {/* ===================== DROITE : Sélecteur rôle + FR + Cloche Notifications ===================== */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Sélecteur de rôle (réservé au Super-Admin pour tester/piloter les espaces) */}
        {canSwitchRole && (
        <div className="relative" ref={roleRef}>
          <button
            type="button"
            onClick={() => {
              setShowRoleMenu((prev) => !prev);
              setShowNotifications(false);
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-[#F5F6F8] hover:bg-white text-nuit rounded-xl border border-[#E5E7EB] transition-colors"
            title="Changer d'espace (Vendeur / Livreur / Admin Ops / Super-Admin)"
          >
            <span className="w-2 h-2 rounded-full bg-menthe shrink-0" />
            <span className="font-bold text-[11px]">{rolePillShort}</span>
            <ChevronDown className="w-3 h-3 text-nuit-400" />
          </button>

          {showRoleMenu && (
            <div className="absolute right-0 mt-2 w-64 bg-white border border-[#E5E7EB] rounded-2xl shadow-xl py-1.5 z-50 text-xs">
              <div className="px-3 py-1 text-[10px] font-bold text-nuit-400 uppercase">
                Changer d&apos;espace
              </div>

              <button
                type="button"
                onClick={() => {
                  onRoleChange("revendeur");
                  setShowRoleMenu(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-left hover:bg-[#F5F6F8] ${
                  activeRole === "revendeur"
                    ? "text-menthe-700 font-bold bg-menthe-50"
                    : "text-nuit"
                }`}
              >
                <span>Espace Vendeur</span>
                {activeRole === "revendeur" && (
                  <span className="text-menthe-700 font-bold">✓</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  onRoleChange("livreur");
                  setShowRoleMenu(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-left hover:bg-[#F5F6F8] ${
                  activeRole === "livreur"
                    ? "text-menthe-700 font-bold bg-menthe-50"
                    : "text-nuit"
                }`}
              >
                <span>Espace Livreur</span>
                {activeRole === "livreur" && (
                  <span className="text-menthe-700 font-bold">✓</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  onRoleChange("admin_ops");
                  setShowRoleMenu(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-left hover:bg-[#F5F6F8] ${
                  activeRole === "admin_ops"
                    ? "text-menthe-700 font-bold bg-menthe-50"
                    : "text-nuit"
                }`}
              >
                <div>
                  <span className="block">Admin (Opérations)</span>
                  <span className="block text-[10px] text-nuit-400 font-normal">
                    Sans accès finances / versements
                  </span>
                </div>
                {activeRole === "admin_ops" && (
                  <span className="text-menthe-700 font-bold">✓</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  onRoleChange("admin");
                  setShowRoleMenu(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-left hover:bg-[#F5F6F8] ${
                  activeRole === "admin"
                    ? "text-menthe-700 font-bold bg-menthe-50"
                    : "text-nuit"
                }`}
              >
                <div>
                  <span className="block">Espace Super-Admin</span>
                  <span className="block text-[10px] text-nuit-400 font-normal">
                    Accès complet + Finances
                  </span>
                </div>
                {activeRole === "admin" && (
                  <span className="text-menthe-700 font-bold">✓</span>
                )}
              </button>
            </div>
          )}
        </div>
        )}

        {/* Pilule langue FR */}
        <div className="px-2 py-1 rounded-xl bg-[#F5F6F8] border border-[#E5E7EB] text-xs font-bold text-nuit select-none hidden sm:block">
          FR
        </div>

        {/* Cloche de notifications en direct */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setShowNotifications((prev) => !prev);
              setShowRoleMenu(false);
            }}
            className={`relative p-2 text-nuit hover:bg-[#F5F6F8] rounded-xl border transition-all ${
              bellPulse
                ? "border-menthe bg-menthe-50 ring-2 ring-menthe/50 scale-105"
                : "border-[#E5E7EB]"
            }`}
            aria-label={
              unreadCount > 0
                ? `${unreadCount} notifications non lues`
                : "Notifications Lukao"
            }
            aria-expanded={showNotifications}
          >
            <Bell
              className={`w-4 h-4 ${bellPulse ? "text-menthe-700" : "text-nuit"}`}
            />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex items-center justify-center min-w-[16px] h-4 px-1 text-[9px] font-black text-white bg-red-600 rounded-full border border-white">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-[#E5E7EB] rounded-2xl shadow-xl py-2 z-50 text-xs animate-in fade-in duration-150">
              <div className="flex items-center justify-between px-4 py-2 border-b border-[#F1F5F9]">
                <span className="font-extrabold text-nuit">
                  Notifications Lukao ({unreadCount})
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onMarkAllRead();
                    }}
                    className="text-[10px] text-menthe-700 font-bold hover:underline cursor-pointer"
                  >
                    Tout marquer comme lu
                  </button>
                )}
              </div>

              <div className="divide-y divide-[#F5F6F8] max-h-80 overflow-y-auto">
                {roleNotifications.length === 0 ? (
                  <div className="p-6 text-center text-nuit-400">
                    Aucune notification pour le moment.
                  </div>
                ) : (
                  roleNotifications.map((notif) => {
                    const dObj = new Date(notif.date);
                    const hh = String(dObj.getHours()).padStart(2, "0");
                    const mm = String(dObj.getMinutes()).padStart(2, "0");
                    const dateStr = `${formatDateSN(notif.date)} à ${hh}:${mm}`;

                    return (
                      <button
                        key={notif.id}
                        type="button"
                        onClick={() => {
                          setShowNotifications(false);
                          onClickNotification(notif);
                        }}
                        className={`w-full text-left p-3.5 hover:bg-[#F5F6F8] transition-colors flex items-start gap-2.5 ${
                          notif.read ? "opacity-75" : "bg-menthe-50/30"
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                            notif.read
                              ? "bg-[#CBD5E1]"
                              : notif.variant === "cancel"
                              ? "bg-red-500"
                              : "bg-menthe"
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <div
                            className={`font-bold text-xs leading-snug ${
                              notif.variant === "cancel"
                                ? "text-red-600"
                                : "text-nuit"
                            }`}
                          >
                            {notif.title}
                          </div>
                          <div className="text-nuit-500 text-[11px] mt-0.5 leading-snug">
                            {notif.description}
                          </div>
                          <div className="flex items-center justify-between mt-1.5">
                            <span className="text-[10px] text-nuit-400 font-medium">
                              {dateStr}
                            </span>
                            {notif.orderId && (
                              <span className="text-[10px] font-bold text-menthe-700">
                                Ouvrir la commande →
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              <div className="px-4 pt-2 pb-1 border-t border-[#F1F5F9] flex items-center gap-1.5 text-[10px] text-nuit-400">
                <Mail className="w-3 h-3 text-menthe-700 shrink-0" />
                <span className="truncate">
                  Relais e-mail actif → lukaoacademy@gmail.com (Supabase)
                </span>
              </div>
            </div>
          )}
        </div>

        {onSignOut && (
          <button
            type="button"
            onClick={onSignOut}
            title="Se déconnecter"
            aria-label="Se déconnecter"
            className="p-2 text-nuit-400 hover:text-red-600 hover:bg-red-50 rounded-xl border border-[#E5E7EB] transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
    </header>
  );
}
