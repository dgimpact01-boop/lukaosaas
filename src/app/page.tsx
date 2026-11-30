"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Loader2, Clock, LogOut, MessageCircle, Mail } from "lucide-react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { BottomNav } from "@/components/layout/BottomNav";
import { PeriodAnalyticsCard } from "@/components/dashboard/PeriodAnalyticsCard";
import { VendorFinancialCards } from "@/components/dashboard/VendorFinancialCards";
import { OrdersRealtimeFeed } from "@/components/dashboard/OrdersRealtimeFeed";
import { CatalogueView } from "@/components/catalogue/CatalogueView";
import { GainsView } from "@/components/gains/GainsView";
import { ProfileView } from "@/components/profile/ProfileView";
import { MarketingKitModal } from "@/components/marketing/MarketingKitModal";
import { OrderDetailModal } from "@/components/orders/OrderDetailModal";
import { CreateOrderView } from "@/components/orders/CreateOrderView";
import { DriverWorkspace } from "@/components/driver/DriverWorkspace";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { AuthGate } from "@/components/auth/AuthGate";
import { LandingPage } from "@/components/landing/LandingPage";
import { UpgradeToProModal } from "@/components/vendor/UpgradeToProModal";
import { ReferralCard } from "@/components/vendor/ReferralCard";
import {
  AdminPermissions,
  AppNotification,
  Order,
  Product,
  ReferralBonus,
  TeamMember,
  UrgentPayoutRequest,
  UserRole,
} from "@/types";
import { PeriodSelection, filterOrdersByPeriod } from "@/lib/format/period";
import { formatFCFA } from "@/lib/format/money";
import {
  playNotificationPing,
  sendOrderEmailNotification,
  sendAccountApprovedEmail,
} from "@/lib/notifications/emailService";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  DEFAULT_ADMIN_PERMISSIONS,
  NotificationRow,
  OrderRow,
  ProductRow,
  ProfileRow,
  createTeamMemberWithPasswordInSupabase,
  deleteProductInSupabase,
  deleteTeamMemberInSupabase,
  fetchAllWorkspaceData,
  fetchCurrentUserProfile,
  fetchReferralSummary,
  fetchUrgentPayoutRequests,
  insertNotificationInSupabase,
  insertOrderInSupabase,
  insertProductInSupabase,
  insertTeamMemberInSupabase,
  insertUrgentPayoutRequest,
  mapNotificationRow,
  mapOrderRow,
  mapProductRow,
  mapProfileRow,
  mapRoleToUserRole,
  markAllNotificationsReadInSupabase,
  markNotificationReadInSupabase,
  updateOrderInSupabase,
  updateProductInSupabase,
  updateTeamMemberInSupabase,
} from "@/lib/supabase/data";

export default function DashboardPage() {
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showAuthScreen, setShowAuthScreen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<
    "login" | "signup" | "reset_password"
  >("login");
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [authInfoMessage, setAuthInfoMessage] = useState<string | null>(null);
  const [currentProfile, setCurrentProfile] = useState<TeamMember | null>(null);
  const [accessToken, setAccessToken] = useState<string | undefined>(undefined);

  const [activeRole, setActiveRole] = useState<UserRole>("revendeur");
  const [currentTab, setCurrentTab] = useState<string>("dashboard");

  // État synchronisé en temps réel avec Supabase (PostgreSQL + Realtime)
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [urgentRequests, setUrgentRequests] = useState<UrgentPayoutRequest[]>([]);
  const [referralsCount, setReferralsCount] = useState(0);
  const [proReferralsCount, setProReferralsCount] = useState(0);
  const [referralBonuses, setReferralBonuses] = useState<ReferralBonus[]>([]);
  const [bellPulse, setBellPulse] = useState(false);

  // Filtre de période / date harmonisé sur les 3 espaces
  const [periodSelection, setPeriodSelection] = useState<PeriodSelection>({
    type: "preset",
    key: "7d",
  });
  const periodOrders = filterOrdersByPeriod(orders, periodSelection);

  // Modales & sélection produit
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [preselectedProductId, setPreselectedProductId] = useState<
    string | undefined
  >(undefined);
  const [marketingProduct, setMarketingProduct] = useState<Product | null>(null);
  const [isUpgradeProOpen, setIsUpgradeProOpen] = useState(false);

  const loadSessionAndData = useCallback(async () => {
    setAuthLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setIsAuthenticated(false);
        setCurrentProfile(null);
        setAccessToken(undefined);
        setAuthLoading(false);
        return;
      }

      setIsAuthenticated(true);
      setAccessToken(session.access_token);

      const { profile } = await fetchCurrentUserProfile();
      setCurrentProfile(profile);

      if (profile && profile.status !== "suspendu") {
        setActiveRole(mapRoleToUserRole(profile.role));
        if (profile.status === "actif") {
          setDataLoading(true);
          const [workspace, urgentList, refSummary] = await Promise.all([
            fetchAllWorkspaceData(),
            fetchUrgentPayoutRequests(),
            fetchReferralSummary(profile.id),
          ]);
          setOrders(workspace.orders);
          setProducts(workspace.products);
          setTeam(workspace.team);
          setNotifications(workspace.notifications);
          setUrgentRequests(urgentList);
          setReferralsCount(refSummary.referralsCount);
          setProReferralsCount(refSummary.proReferralsCount);
          setReferralBonuses(refSummary.bonuses);
          setDataLoading(false);
        }
      }
    } catch (err) {
      console.error("[Lukao] Erreur chargement session Supabase:", err);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    // Capture du code parrainage ?ref=CODE dans localStorage + détection lien de réinitialisation
    if (typeof window !== "undefined") {
      const hash = window.location.hash || "";
      const search = window.location.search || "";
      const searchParams = new URLSearchParams(search);
      const refCode = searchParams.get("ref")?.trim().toUpperCase();
      if (refCode) {
        window.localStorage.setItem("lukao_ref_code", refCode);
      }
      const isRecoveryUrl =
        hash.includes("type=recovery") ||
        searchParams.get("type") === "recovery";

      if (isRecoveryUrl) {
        setIsPasswordRecovery(true);
        setAuthInitialMode("reset_password");
        setShowAuthScreen(true);
      }
    }

    void loadSessionAndData();

    const supabase = getSupabaseBrowserClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        setIsPasswordRecovery(true);
        setAuthInitialMode("reset_password");
        setShowAuthScreen(true);
        return;
      }

      if (!session) {
        setIsAuthenticated(false);
        setCurrentProfile(null);
        setAccessToken(undefined);
        setOrders([]);
        setProducts([]);
        setTeam([]);
        setNotifications([]);
      } else {
        setAccessToken(session.access_token);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [loadSessionAndData]);

  // Abonnements Supabase Realtime sur orders, products, profiles et notifications
  useEffect(() => {
    if (!isAuthenticated || !currentProfile || currentProfile.status === "suspendu") {
      return;
    }

    const supabase = getSupabaseBrowserClient();
    const channel = supabase
      .channel("lukao-realtime-sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const next = mapOrderRow(payload.new as OrderRow);
            setOrders((prev) =>
              prev.some((o) => o.id === next.id) ? prev : [next, ...prev]
            );
          } else if (payload.eventType === "UPDATE") {
            const next = mapOrderRow(payload.new as OrderRow);
            setOrders((prev) => prev.map((o) => (o.id === next.id ? next : o)));
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "products" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const next = mapProductRow(payload.new as ProductRow);
            setProducts((prev) =>
              prev.some((p) => p.id === next.id) ? prev : [next, ...prev]
            );
          } else if (payload.eventType === "UPDATE") {
            const next = mapProductRow(payload.new as ProductRow);
            setProducts((prev) => prev.map((p) => (p.id === next.id ? next : p)));
          } else if (payload.eventType === "DELETE") {
            const oldId = (payload.old as { id?: string })?.id;
            if (oldId) {
              setProducts((prev) => prev.filter((p) => p.id !== oldId));
            }
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "profiles" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const next = mapProfileRow(payload.new as ProfileRow);
            setTeam((prev) =>
              prev.some((m) => m.id === next.id) ? prev : [next, ...prev]
            );
          } else if (payload.eventType === "UPDATE") {
            const next = mapProfileRow(payload.new as ProfileRow);
            setTeam((prev) => prev.map((m) => (m.id === next.id ? next : m)));
            if (currentProfile && next.id === currentProfile.id) {
              const wasPending = currentProfile.status === "en_attente";
              setCurrentProfile(next);
              if (wasPending && next.status === "actif") {
                setActiveRole(mapRoleToUserRole(next.role));
                void fetchAllWorkspaceData().then((workspace) => {
                  setOrders(workspace.orders);
                  setProducts(workspace.products);
                  setTeam(workspace.team);
                  setNotifications(workspace.notifications);
                });
              }
            }
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications" },
        (payload) => {
          const next = mapNotificationRow(payload.new as NotificationRow);
          setNotifications((prev) =>
            prev.some((n) => n.id === next.id) ? prev : [next, ...prev]
          );
          setBellPulse(true);
          playNotificationPing();
          setTimeout(() => setBellPulse(false), 1800);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [isAuthenticated, currentProfile]);

  const handleSignOut = async () => {
    const supabase = getSupabaseBrowserClient();
    await supabase.auth.signOut();
    setIsAuthenticated(false);
    setCurrentProfile(null);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-nuit text-menthe flex items-center justify-center font-black font-display text-xl">
          L
        </div>
        <div className="flex items-center gap-2 text-xs font-bold text-nuit-500">
          <Loader2 className="w-4 h-4 animate-spin text-menthe-700" />
          <span>Connexion sécurisée à Lukao...</span>
        </div>
      </div>
    );
  }

  if (isPasswordRecovery) {
    return (
      <AuthGate
        initialMode="reset_password"
        onBackToLanding={() => {
          setIsPasswordRecovery(false);
          setShowAuthScreen(false);
          if (typeof window !== "undefined") {
            window.history.replaceState(null, "", window.location.pathname);
          }
        }}
        onPasswordResetComplete={() => {
          setIsPasswordRecovery(false);
          setIsAuthenticated(false);
          setAuthInitialMode("login");
          setAuthInfoMessage(
            "Votre nouveau mot de passe a été enregistré avec succès ! Connectez-vous maintenant."
          );
          setShowAuthScreen(true);
          if (typeof window !== "undefined") {
            window.history.replaceState(null, "", window.location.pathname);
          }
        }}
        onAuthenticated={() => void loadSessionAndData()}
      />
    );
  }

  if (!isAuthenticated) {
    if (!showAuthScreen) {
      return (
        <LandingPage
          onOpenAuth={(tab) => {
            setAuthInfoMessage(null);
            setAuthInitialMode(tab);
            setShowAuthScreen(true);
            if (typeof window !== "undefined") {
              window.scrollTo({ top: 0, behavior: "smooth" });
            }
          }}
        />
      );
    }
    return (
      <AuthGate
        initialMode={authInitialMode}
        initialInfoMessage={authInfoMessage}
        onBackToLanding={() => {
          setAuthInfoMessage(null);
          setShowAuthScreen(false);
          if (typeof window !== "undefined") {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        }}
        onAuthenticated={() => {
          setAuthInfoMessage(null);
          void loadSessionAndData();
        }}
      />
    );
  }

  if (
    currentProfile?.status === "suspendu" ||
    currentProfile?.status === "refuse"
  ) {
    return (
      <AuthGate
        suspendedProfileName={currentProfile.name}
        suspendedProfileEmail={currentProfile.email}
        blockedReason={currentProfile.status}
        onAuthenticated={() => void loadSessionAndData()}
        onSignOut={() => void handleSignOut()}
      />
    );
  }

  const isRealSuperAdmin = currentProfile?.role === "Super-Admin";

  // Permissions en direct de l'Admin Ops (issues du profil connecté ou du membre Admin en prévisualisation)
  const previewAdminOps = team.find((m) => m.role === "Admin");
  const effectiveAdminPermissions: AdminPermissions =
    activeRole === "admin"
      ? {
          manageOrders: true,
          manageCatalog: true,
          viewFinancesAndCash: true,
          manageVendorPayouts: true,
          viewTopSellers: true,
        }
      : currentProfile?.role === "Admin" && currentProfile.permissions
      ? currentProfile.permissions
      : previewAdminOps?.permissions || {
          ...DEFAULT_ADMIN_PERMISSIONS,
          manageOrders: true,
          manageCatalog: true,
        };

  const pushNotification = (
    notif: Omit<AppNotification, "id" | "date" | "read">
  ) => {
    const newNotif: AppNotification = {
      ...notif,
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      date: new Date().toISOString(),
      read: false,
    };
    setNotifications((prev) => [newNotif, ...prev]);
    setBellPulse(true);
    playNotificationPing();
    setTimeout(() => setBellPulse(false), 1800);
    void insertNotificationInSupabase(newNotif);
  };

  const openCreateOrderView = (productId?: string) => {
    setPreselectedProductId(productId);
    setCurrentTab("create");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Ajout d'une nouvelle commande côté Vendeur -> Supabase + Realtime + Edge Function e-mail
  const handleAddOrder = (newOrder: Order) => {
    const enrichedOrder: Order = {
      ...newOrder,
      vendorName:
        newOrder.vendorName || currentProfile?.name || "Moussa Diop",
    };

    setOrders((prev) => [enrichedOrder, ...prev]);
    setPreselectedProductId(undefined);
    setCurrentTab("dashboard");

    void insertOrderInSupabase(enrichedOrder, currentProfile?.id);

    const isRegions =
      enrichedOrder.deliveryFee >= 2000 ||
      enrichedOrder.zone.toLowerCase().startsWith("région");
    const zoneTag = isRegions ? "Régions 2 000 FCFA" : "Dakar gratuit";

    pushNotification({
      orderId: enrichedOrder.id,
      title: `Nouvelle commande #${enrichedOrder.id} — ${formatFCFA(
        enrichedOrder.totalAmount
      )} — ${zoneTag}`,
      description: `${enrichedOrder.customerName} (${enrichedOrder.zone}) — ${enrichedOrder.itemsSummary}`,
      targetRoles: ["livreur", "admin", "admin_ops"],
      variant: "new",
    });

    void sendOrderEmailNotification(enrichedOrder, "ORDER_CREATED", accessToken);

    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Mise à jour partagée d'une commande -> Supabase + alerte en direct + Edge Function e-mail
  const handleUpdateOrder = (orderId: string, patch: Partial<Order>) => {
    const existing = orders.find((o) => o.id === orderId);
    const updatedOrder: Order | null = existing
      ? { ...existing, ...patch }
      : null;

    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, ...patch } : o))
    );

    void updateOrderInSupabase(orderId, patch);

    if (updatedOrder && patch.deliveryStatus) {
      if (patch.deliveryStatus === "Annulée") {
        pushNotification({
          orderId: updatedOrder.id,
          title: `Commande annulée #${updatedOrder.id} — ${
            patch.cancellationReason || "Annulée"
          }`,
          description:
            patch.cancellationDetails ||
            `Commande de ${updatedOrder.customerName} annulée.`,
          targetRoles: ["revendeur", "livreur", "admin", "admin_ops"],
          variant: "cancel",
        });
        void sendOrderEmailNotification(
          updatedOrder,
          "ORDER_CANCELLED",
          accessToken
        );
      } else {
        pushNotification({
          orderId: updatedOrder.id,
          title: `Commande #${updatedOrder.id} → ${patch.deliveryStatus}`,
          description: `${updatedOrder.customerName} • ${formatFCFA(
            updatedOrder.totalAmount
          )} (${updatedOrder.zone})`,
          targetRoles: ["revendeur", "livreur", "admin", "admin_ops"],
          variant: "status",
        });
        void sendOrderEmailNotification(
          updatedOrder,
          "ORDER_STATUS_UPDATED",
          accessToken
        );
      }
    }
  };

  const handleClickNotification = (notif: AppNotification) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
    );
    void markNotificationReadInSupabase(notif.id);
    if (notif.orderId) {
      const target = orders.find((o) => o.id === notif.orderId);
      if (target) {
        setSelectedOrder(target);
      }
    }
  };

  const handleMarkAllRead = () => {
    setNotifications((prev) =>
      prev.map((n) =>
        n.targetRoles.includes(activeRole) ? { ...n, read: true } : n
      )
    );
    void markAllNotificationsReadInSupabase(activeRole);
  };

  // Mise à jour / ajout produit -> Supabase
  const handleUpdateProduct = (productId: string, patch: Partial<Product>) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, ...patch } : p))
    );
    void updateProductInSupabase(productId, patch);
  };

  const handleAddProduct = (newProduct: Product) => {
    setProducts((prev) => [newProduct, ...prev]);
    void insertProductInSupabase(newProduct);
  };

  const handleDeleteProduct = (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    void deleteProductInSupabase(productId);
  };

  // Ajout / mise à jour / suppression membre Équipe -> Supabase Auth (confirmé) + profiles
  const handleAddTeamMember = async (
    member: Omit<TeamMember, "id"> & { password?: string }
  ): Promise<{ ok: boolean; error?: string }> => {
    if (member.password && member.email) {
      const res = await createTeamMemberWithPasswordInSupabase(
        { ...member, password: member.password },
        accessToken
      );
      if (res.ok && res.profile) {
        setTeam((prev) =>
          prev.some((m) => m.id === res.profile!.id)
            ? prev
            : [res.profile!, ...prev]
        );
        return { ok: true };
      }
      return { ok: false, error: res.error || "Erreur création membre" };
    }

    const created = await insertTeamMemberInSupabase(member);
    if (created) {
      setTeam((prev) =>
        prev.some((m) => m.id === created.id) ? prev : [created, ...prev]
      );
      return { ok: true };
    }
    return { ok: false, error: "Impossible de créer le profil." };
  };

  const handleDeleteTeamMember = async (memberId: string) => {
    const existing = team.find((m) => m.id === memberId);
    if (
      existing?.email?.toLowerCase() === "lukaoacademy@gmail.com" ||
      memberId === currentProfile?.id
    ) {
      return;
    }
    const res = await deleteTeamMemberInSupabase(memberId, accessToken);
    if (res.ok) {
      setTeam((prev) => prev.filter((m) => m.id !== memberId));
    }
  };

  const handleUpdateTeamMember = (
    memberId: string,
    patch: Partial<Pick<TeamMember, "status" | "permissions" | "vendorTier">>
  ) => {
    const existing = team.find((m) => m.id === memberId);

    // Protection stricte : interdire de suspendre ou refuser le Super-Admin principal ou son propre compte
    if (patch.status === "suspendu" || patch.status === "refuse") {
      if (
        existing?.email?.toLowerCase() === "lukaoacademy@gmail.com" ||
        memberId === currentProfile?.id
      ) {
        return;
      }
    }

    setTeam((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, ...patch } : m))
    );
    void updateTeamMemberInSupabase(memberId, patch);

    // Si le Super-Admin valide un compte en_attente -> e-mail de confirmation d'accès
    if (
      existing &&
      existing.status === "en_attente" &&
      patch.status === "actif"
    ) {
      void sendAccountApprovedEmail(
        { name: existing.name, email: existing.email, role: existing.role },
        accessToken
      );
    }
  };

  const handleRequestUrgentPayout = async (amount: number) => {
    if (!currentProfile || amount <= 0) return;
    const created = await insertUrgentPayoutRequest({
      vendorId: currentProfile.id,
      vendorName: currentProfile.name,
      amount,
    });
    if (created) {
      setUrgentRequests((prev) => [created, ...prev]);
      pushNotification({
        title: `Demande de versement urgent (Pro) — ${formatFCFA(amount)}`,
        description: `${currentProfile.name} (${currentProfile.phone || "Wave/OM"}) demande un versement prioritaire.`,
        targetRoles: ["admin", "admin_ops"],
        variant: "payout",
      });
    }
  };

  // Compteurs financiers Vendeur (commandes + primes parrainage à payer)
  const unpaidReferralBonusTotal = referralBonuses
    .filter((b) => b.status === "a_payer")
    .reduce((sum, b) => sum + b.amount, 0);

  const vendorPayableAmount =
    orders
      .filter(
        (o) =>
          (o.deliveryStatus === "Livrée" ||
            o.deliveryStatus === "Livré" ||
            o.cashCollectedByLukao) &&
          !o.vendorPaid
      )
      .reduce((sum, o) => sum + o.commissionTotal, 0) + unpaidReferralBonusTotal;

  const vendorPendingAmount = periodOrders
    .filter(
      (o) =>
        o.deliveryStatus !== "Livrée" &&
        o.deliveryStatus !== "Livré" &&
        o.deliveryStatus !== "Annulée" &&
        o.deliveryStatus !== "Annulé" &&
        !o.cashCollectedByLukao
    )
    .reduce((sum, o) => sum + o.commissionTotal, 0);

  const handleOrderFromProduct = (product: Product) => {
    openCreateOrderView(product.id);
  };

  const activeCatalogProducts = products.filter((p) => p.isActive !== false);
  const isPendingValidation = currentProfile?.status === "en_attente";
  const currentVendorTier = currentProfile?.vendorTier || "simple";

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] relative">
      {/* Barre latérale Desktop (Bleu nuit #0B1640) — masquée sur mobile */}
      <Sidebar
        activeRole={activeRole}
        onRoleChange={(r) => {
          if (isRealSuperAdmin) setActiveRole(r);
        }}
        isOpenMobile={false}
        onCloseMobile={() => {}}
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
      />

      {/* Contenu principal */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Topbar
          onToggleMobileMenu={() => {}}
          activeRole={activeRole}
          onRoleChange={(r) => {
            if (isRealSuperAdmin) setActiveRole(r);
          }}
          onOpenNewOrder={() => openCreateOrderView(undefined)}
          onSelectTab={setCurrentTab}
          sellerName={currentProfile?.name || "Vendeur"}
          currentUserName={currentProfile?.name}
          vendorTier={currentVendorTier}
          canSwitchRole={isRealSuperAdmin}
          onSignOut={() => void handleSignOut()}
          notifications={notifications}
          bellPulse={bellPulse}
          onClickNotification={handleClickNotification}
          onMarkAllRead={handleMarkAllRead}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-4xl w-full mx-auto space-y-5 pb-28 lg:pb-8">
          {/* Bandeau non-bloquant si compte en_attente : permet de naviguer sur Gains, Suivi & Profil tout en gardant le catalogue flouté */}
          {isPendingValidation && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <span className="font-extrabold text-nuit block">
                    Compte en attente de validation Lukao.SN
                  </span>
                  <span className="text-nuit-600">
                    Vous pouvez consulter votre profil et vos gains. Le catalogue et les tarifs se débloqueront automatiquement dès validation par l&apos;administration.
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={`https://wa.me/221784243160?text=${encodeURIComponent(
                    `Bonjour l'équipe Lukao.SN, mon compte (${currentProfile?.email || "nouveau compte"}) est en attente de validation. Merci de m'aider à activer mon accès.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-menthe text-nuit font-extrabold inline-flex items-center gap-1"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Support</span>
                </a>
                <a
                  href={`mailto:lukaoacademy@gmail.com?subject=${encodeURIComponent(
                    `[Lukao.SN] Validation de compte (${currentProfile?.email || "nouveau compte"})`
                  )}&body=${encodeURIComponent(
                    `Bonjour l'équipe Lukao.SN, mon compte (${currentProfile?.email || "nouveau compte"}) est en attente de validation. Merci de m'aider à activer mon accès.`
                  )}`}
                  className="px-2.5 py-1.5 rounded-xl bg-white border border-[#E5E7EB] text-nuit font-bold inline-flex items-center gap-1"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>E-mail</span>
                </a>
              </div>
            </div>
          )}

          {dataLoading && (
            <div className="flex items-center justify-center gap-2 py-4 text-xs font-bold text-nuit-400">
              <Loader2 className="w-4 h-4 animate-spin text-menthe-700" />
              <span>Synchronisation en direct avec Supabase...</span>
            </div>
          )}

          {/* 1. ESPACE REVENDEUR */}
          {activeRole === "revendeur" && (
            <>
              {(currentTab === "dashboard" ||
                currentTab === "orders" ||
                currentTab.startsWith("orders-")) && (
                <div className="space-y-4 animate-in fade-in duration-150">
                  <PeriodAnalyticsCard
                    role="revendeur"
                    periodOrders={periodOrders}
                    selection={periodSelection}
                    onChangeSelection={setPeriodSelection}
                    vendorTier={currentVendorTier}
                    onOpenUpgradePro={() => setIsUpgradeProOpen(true)}
                  />
                  <VendorFinancialCards
                    payableAmount={vendorPayableAmount}
                    pendingAmount={vendorPendingAmount}
                    vendorTier={currentVendorTier}
                  />
                  <ReferralCard
                    referralCode={currentProfile?.referralCode}
                    referralsCount={referralsCount}
                    proReferralsCount={proReferralsCount}
                    bonuses={referralBonuses}
                  />
                  <OrdersRealtimeFeed
                    orders={periodOrders}
                    onSelectOrder={setSelectedOrder}
                  />
                </div>
              )}

              {(currentTab === "catalog" || currentTab === "products") && (
                <div className="animate-in fade-in duration-150">
                  <CatalogueView
                    products={activeCatalogProducts}
                    vendorTier={currentVendorTier}
                    isPendingValidation={isPendingValidation}
                    userEmail={currentProfile?.email}
                    onOpenMarketingKit={setMarketingProduct}
                    onOrderProduct={handleOrderFromProduct}
                    onOpenUpgradePro={() => setIsUpgradeProOpen(true)}
                  />
                </div>
              )}

              {currentTab === "create" && (
                <CreateOrderView
                  products={activeCatalogProducts}
                  initialProductId={preselectedProductId}
                  vendorTier={currentVendorTier}
                  isPendingValidation={isPendingValidation}
                  onAddOrder={handleAddOrder}
                />
              )}

              {(currentTab === "gains" || currentTab === "versements") && (
                <GainsView
                  orders={orders}
                  vendorTier={currentVendorTier}
                  urgentRequests={urgentRequests}
                  referralCode={currentProfile?.referralCode}
                  referralsCount={referralsCount}
                  proReferralsCount={proReferralsCount}
                  referralBonuses={referralBonuses}
                  onRequestUrgentPayout={handleRequestUrgentPayout}
                  onOpenUpgradePro={() => setIsUpgradeProOpen(true)}
                />
              )}

              {(currentTab === "settings" || currentTab === "profile") && (
                <ProfileView profile={currentProfile} />
              )}
            </>
          )}

          {/* 2. ESPACE LIVREUR — TOURNÉE & CASH */}
          {activeRole === "livreur" && (
            <DriverWorkspace
              orders={orders}
              periodOrders={periodOrders}
              periodSelection={periodSelection}
              onChangePeriod={setPeriodSelection}
              onUpdateOrder={handleUpdateOrder}
              onRoleChange={(r) => {
                if (isRealSuperAdmin) setActiveRole(r);
              }}
              currentUser={currentProfile}
              canSwitchRole={isRealSuperAdmin}
            />
          )}

          {/* 3. ESPACE ADMIN OPS (SANS FINANCES) OU SUPER-ADMIN (ACCÈS COMPLET) */}
          {(activeRole === "admin" || activeRole === "admin_ops") && (
            <AdminWorkspace
              orders={orders}
              periodOrders={periodOrders}
              periodSelection={periodSelection}
              onChangePeriod={setPeriodSelection}
              products={products}
              team={team}
              onUpdateTeam={setTeam}
              onAddTeamMember={handleAddTeamMember}
              onUpdateTeamMember={handleUpdateTeamMember}
              onDeleteTeamMember={(id) => void handleDeleteTeamMember(id)}
              onUpdateOrder={handleUpdateOrder}
              onUpdateProduct={handleUpdateProduct}
              onAddProduct={handleAddProduct}
              onDeleteProduct={handleDeleteProduct}
              onRoleChange={(r) => {
                if (isRealSuperAdmin) setActiveRole(r);
              }}
              isSuperAdmin={activeRole === "admin"}
              currentUserId={currentProfile?.id}
              permissions={effectiveAdminPermissions}
            />
          )}
        </main>
      </div>

      {/* Barre de navigation inférieure fixe sur Mobile pour Vendeur */}
      {activeRole === "revendeur" && (
        <BottomNav
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          onOpenCreateOrder={() => openCreateOrderView(undefined)}
        />
      )}

      {/* Modale Médias Marketing */}
      <MarketingKitModal
        product={marketingProduct}
        isOpen={!!marketingProduct}
        onClose={() => setMarketingProduct(null)}
        onOrderProduct={(prod) => {
          setMarketingProduct(null);
          handleOrderFromProduct(prod);
        }}
      />

      {/* Modale de détails de commande */}
      <OrderDetailModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
      />

      {/* Modale Plans Vendeurs (Simple / Pro 25 000 FCFA / Pro+ 50 000 FCFA) */}
      <UpgradeToProModal
        isOpen={isUpgradeProOpen}
        onClose={() => setIsUpgradeProOpen(false)}
        vendorName={currentProfile?.name}
        vendorEmail={currentProfile?.email}
        currentTier={currentVendorTier}
      />
    </div>
  );
}
