"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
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
import {
  AdminPermissions,
  AppNotification,
  CatalogSortMode,
  Order,
  Product,
  ReferralBonus,
  TeamMember,
  UrgentPayoutRequest,
  UserRole,
} from "@/types";
import { PeriodSelection, filterOrdersByPeriod } from "@/lib/format/period";
import { sortCatalogProducts } from "@/lib/catalogue/sort";
import { formatFCFA } from "@/lib/format/money";
import {
  playNotificationPing,
  sendOrderEmailNotification,
  sendAccountApprovedEmail,
} from "@/lib/notifications/emailService";
import {
  notifyTelegramNewOrder,
  notifyTelegramOrderStatusUpdate,
} from "@/lib/notifications/telegramService";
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
  fetchCatalogSortMode,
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
  updateCatalogSortMode,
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
  const [authErrorMessage, setAuthErrorMessage] = useState<string | null>(null);
  const [currentProfile, setCurrentProfile] = useState<TeamMember | null>(null);
  const [accessToken, setAccessToken] = useState<string | undefined>(undefined);

  const [activeRole, setActiveRole] = useState<UserRole>("revendeur");
  const [currentTab, setCurrentTab] = useState<string>("dashboard");
  const [driverTab, setDriverTab] = useState<"tournee" | "cash" | "profil">("tournee");
  const [adminTab, setAdminTab] = useState<"commandes" | "catalogue" | "versements" | "equipe">("commandes");

  // État synchronisé en temps réel avec Supabase (PostgreSQL + Realtime)
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [catalogSortMode, setCatalogSortMode] = useState<CatalogSortMode>("alpha");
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

  const currentProfileRef = useRef<TeamMember | null>(null);
  const lastSilentSyncRef = useRef<number>(0);
  const silentSyncInFlightRef = useRef<boolean>(false);
  const pendingProductSavesRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    currentProfileRef.current = currentProfile;
  }, [currentProfile]);

  const syncWorkspaceSilently = useCallback(async (force = false) => {
    const profile = currentProfileRef.current;
    if (!profile || profile.status !== "actif") return;
    const now = Date.now();
    if (!force && (silentSyncInFlightRef.current || now - lastSilentSyncRef.current < 1500)) {
      return;
    }
    silentSyncInFlightRef.current = true;
    lastSilentSyncRef.current = now;
    try {
      const supabase = getSupabaseBrowserClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.access_token) {
        supabase.realtime.setAuth(session.access_token);
      }

      const [workspace, urgentList, refSummary, sortMode] = await Promise.all([
        fetchAllWorkspaceData(),
        fetchUrgentPayoutRequests(),
        fetchReferralSummary(profile.id),
        fetchCatalogSortMode(),
      ]);
      setOrders(workspace.orders);
      setProducts((prev) => {
        if (pendingProductSavesRef.current.size === 0) {
          return workspace.products;
        }
        const prevById = new Map(prev.map((p) => [p.id, p]));
        return workspace.products.map((remote) =>
          pendingProductSavesRef.current.has(remote.id) && prevById.has(remote.id)
            ? prevById.get(remote.id)!
            : remote
        );
      });
      setTeam(workspace.team);
      setNotifications(workspace.notifications);
      setUrgentRequests(urgentList);
      setReferralsCount(refSummary.referralsCount);
      setProReferralsCount(refSummary.proReferralsCount);
      setReferralBonuses(refSummary.bonuses);
      setCatalogSortMode(sortMode);
      setSelectedOrder((curr) =>
        curr ? workspace.orders.find((o) => o.id === curr.id) ?? null : null
      );
      setMarketingProduct((curr) =>
        curr ? workspace.products.find((p) => p.id === curr.id) ?? null : null
      );
    } catch (err) {
      console.error("[Lukao Realtime] Erreur resynchronisation silencieuse:", err);
    } finally {
      silentSyncInFlightRef.current = false;
    }
  }, []);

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

      const { profile } = await fetchCurrentUserProfile();

      // Sécurité : si la session Auth existe mais la ligne public.profiles a été supprimée,
      // déconnecter automatiquement et renvoyer vers la connexion avec "Ce compte n'existe plus."
      if (!profile) {
        await supabase.auth.signOut();
        setIsAuthenticated(false);
        setCurrentProfile(null);
        setAccessToken(undefined);
        setOrders([]);
        setProducts([]);
        setTeam([]);
        setNotifications([]);
        setAuthInfoMessage(null);
        setAuthErrorMessage("Ce compte n'existe plus.");
        setAuthInitialMode("login");
        setShowAuthScreen(true);
        setAuthLoading(false);
        return;
      }

      setIsAuthenticated(true);
      setAccessToken(session.access_token);
      supabase.realtime.setAuth(session.access_token);
      setAuthErrorMessage(null);
      setCurrentProfile(profile);

      if (profile.status !== "suspendu") {
        setActiveRole(mapRoleToUserRole(profile.role));
        if (profile.status === "actif") {
          setDataLoading(true);
          const [workspace, urgentList, refSummary, sortMode] = await Promise.all([
            fetchAllWorkspaceData(),
            fetchUrgentPayoutRequests(),
            fetchReferralSummary(profile.id),
            fetchCatalogSortMode(),
          ]);
          setOrders(workspace.orders);
          setProducts(workspace.products);
          setTeam(workspace.team);
          setNotifications(workspace.notifications);
          setUrgentRequests(urgentList);
          setReferralsCount(refSummary.referralsCount);
          setProReferralsCount(refSummary.proReferralsCount);
          setReferralBonuses(refSummary.bonuses);
          setCatalogSortMode(sortMode);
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
      const pendingTs = Number(window.localStorage.getItem("lukao_pending_recovery") || "0");
      const hasRecentPendingRecovery =
        pendingTs > 0 && Date.now() - pendingTs < 60 * 60 * 1000;
      const isRecoveryUrl =
        hash.includes("type=recovery") ||
        searchParams.get("type") === "recovery" ||
        window.sessionStorage.getItem("lukao_password_recovery") === "1" ||
        (Boolean(searchParams.get("code")) && hasRecentPendingRecovery);

      if (isRecoveryUrl) {
        window.sessionStorage.setItem("lukao_password_recovery", "1");
        setIsPasswordRecovery(true);
        setAuthInitialMode("reset_password");
        setShowAuthScreen(true);

        const tokenHash = searchParams.get("token_hash");
        if (tokenHash && searchParams.get("type") === "recovery") {
          const sb = getSupabaseBrowserClient();
          void sb.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" });
        }
      }
    }

    void loadSessionAndData();

    const supabase = getSupabaseBrowserClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        if (typeof window !== "undefined") {
          window.sessionStorage.setItem("lukao_password_recovery", "1");
        }
        setIsPasswordRecovery(true);
        setAuthInitialMode("reset_password");
        setShowAuthScreen(true);
        setAuthLoading(false);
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
        supabase.realtime.setAuth(session.access_token);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [loadSessionAndData]);

  // Abonnements Supabase Realtime sur orders, products, profiles, notifications, urgent_payout_requests et referral_bonuses
  const currentProfileId = currentProfile?.id ?? null;
  const currentProfileStatus = currentProfile?.status ?? null;

  useEffect(() => {
    if (!isAuthenticated || !currentProfileId || currentProfileStatus === "suspendu") {
      return;
    }

    const supabase = getSupabaseBrowserClient();
    let isDisposed = false;
    let needsResyncOnSubscribe = false;

    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (!isDisposed && session?.access_token) {
        supabase.realtime.setAuth(session.access_token);
      }
    });

    const channel = supabase
      .channel(`lukao-realtime-sync-${currentProfileId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const raw = payload.new as OrderRow & { is_archived?: boolean | null };
            if (raw.is_archived) return;
            const next = mapOrderRow(raw);
            setOrders((prev) =>
              prev.some((o) => o.id === next.id)
                ? prev.map((o) => (o.id === next.id ? next : o))
                : [next, ...prev]
            );
          } else if (payload.eventType === "UPDATE") {
            const raw = payload.new as OrderRow & { is_archived?: boolean | null };
            if (raw.is_archived) {
              setOrders((prev) => prev.filter((o) => o.id !== raw.id));
              setSelectedOrder((curr) => (curr?.id === raw.id ? null : curr));
              return;
            }
            const next = mapOrderRow(raw);
            setOrders((prev) =>
              prev.some((o) => o.id === next.id)
                ? prev.map((o) => (o.id === next.id ? next : o))
                : [next, ...prev]
            );
            setSelectedOrder((curr) => (curr?.id === next.id ? next : curr));
          } else if (payload.eventType === "DELETE") {
            const oldId = (payload.old as { id?: string } | null)?.id;
            if (oldId) {
              setOrders((prev) => prev.filter((o) => o.id !== oldId));
              setSelectedOrder((curr) => (curr?.id === oldId ? null : curr));
            }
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
              prev.some((p) => p.id === next.id)
                ? prev.map((p) => (p.id === next.id ? next : p))
                : [next, ...prev]
            );
          } else if (payload.eventType === "UPDATE") {
            const next = mapProductRow(payload.new as ProductRow);
            setProducts((prev) =>
              prev.some((p) => p.id === next.id)
                ? prev.map((p) => (p.id === next.id ? next : p))
                : [next, ...prev]
            );
            setMarketingProduct((curr) => (curr?.id === next.id ? next : curr));
          } else if (payload.eventType === "DELETE") {
            const oldId = (payload.old as { id?: string } | null)?.id;
            if (oldId) {
              setProducts((prev) => prev.filter((p) => p.id !== oldId));
              setMarketingProduct((curr) => (curr?.id === oldId ? null : curr));
            }
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "profiles" },
        (payload) => {
          const activeProfile = currentProfileRef.current;
          if (payload.eventType === "INSERT") {
            const next = mapProfileRow(payload.new as ProfileRow);
            setTeam((prev) =>
              prev.some((m) => m.id === next.id)
                ? prev.map((m) => (m.id === next.id ? next : m))
                : [next, ...prev]
            );
          } else if (payload.eventType === "UPDATE") {
            const next = mapProfileRow(payload.new as ProfileRow);
            setTeam((prev) =>
              prev.some((m) => m.id === next.id)
                ? prev.map((m) => (m.id === next.id ? next : m))
                : [next, ...prev]
            );
            if (activeProfile && next.id === activeProfile.id) {
              const wasPending = activeProfile.status === "en_attente";
              setCurrentProfile(next);
              if (wasPending && next.status === "actif") {
                setActiveRole(mapRoleToUserRole(next.role));
                currentProfileRef.current = next;
                void syncWorkspaceSilently(true);
              }
            }
          } else if (payload.eventType === "DELETE") {
            const deletedId = (payload.old as { id?: string } | null)?.id;
            if (deletedId) {
              setTeam((prev) => prev.filter((m) => m.id !== deletedId));
              if (activeProfile && deletedId === activeProfile.id) {
                void supabase.auth.signOut();
                setIsAuthenticated(false);
                setCurrentProfile(null);
                setAccessToken(undefined);
                setOrders([]);
                setProducts([]);
                setTeam([]);
                setNotifications([]);
                setAuthInfoMessage(null);
                setAuthErrorMessage("Ce compte n'existe plus.");
                setAuthInitialMode("login");
                setShowAuthScreen(true);
              }
            }
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const next = mapNotificationRow(payload.new as NotificationRow);
            setNotifications((prev) =>
              prev.some((n) => n.id === next.id) ? prev : [next, ...prev]
            );
            setBellPulse(true);
            playNotificationPing();
            setTimeout(() => setBellPulse(false), 1800);
          } else if (payload.eventType === "UPDATE") {
            const next = mapNotificationRow(payload.new as NotificationRow);
            setNotifications((prev) =>
              prev.map((n) => (n.id === next.id ? next : n))
            );
          } else if (payload.eventType === "DELETE") {
            const oldId = (payload.old as { id?: string } | null)?.id;
            if (oldId) {
              setNotifications((prev) => prev.filter((n) => n.id !== oldId));
            }
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "urgent_payout_requests" },
        () => {
          void fetchUrgentPayoutRequests().then(setUrgentRequests);
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "referral_bonuses" },
        () => {
          const activeId = currentProfileRef.current?.id;
          if (!activeId) return;
          void fetchReferralSummary(activeId).then((refSummary) => {
            setReferralsCount(refSummary.referralsCount);
            setProReferralsCount(refSummary.proReferralsCount);
            setReferralBonuses(refSummary.bonuses);
          });
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "app_settings" },
        (payload) => {
          const row = payload.new as { key?: string; value?: string } | null;
          if (row?.key === "catalog_sort_mode") {
            setCatalogSortMode(
              row.value === "best_sellers" ? "best_sellers" : "alpha"
            );
          }
        }
      )
      .subscribe((status) => {
        if (isDisposed) return;
        if (status === "SUBSCRIBED") {
          if (needsResyncOnSubscribe) {
            needsResyncOnSubscribe = false;
            void syncWorkspaceSilently(true);
          }
        } else if (
          status === "CHANNEL_ERROR" ||
          status === "TIMED_OUT" ||
          status === "CLOSED"
        ) {
          needsResyncOnSubscribe = true;
          void syncWorkspaceSilently(false);
        }
      });

    // Resynchronisation silencieuse au retour sur l'application (mobile / PWA / changement d'onglet / retour réseau)
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void syncWorkspaceSilently(false);
      }
    };
    const handleFocus = () => {
      void syncWorkspaceSilently(false);
    };
    const handleOnline = () => {
      void syncWorkspaceSilently(true);
    };

    if (typeof window !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange);
      window.addEventListener("focus", handleFocus);
      window.addEventListener("online", handleOnline);
    }

    return () => {
      isDisposed = true;
      if (typeof window !== "undefined") {
        document.removeEventListener("visibilitychange", handleVisibilityChange);
        window.removeEventListener("focus", handleFocus);
        window.removeEventListener("online", handleOnline);
      }
      void supabase.removeChannel(channel);
    };
  }, [isAuthenticated, currentProfileId, currentProfileStatus, syncWorkspaceSilently]);

  const handleSignOut = async () => {
    const supabase = getSupabaseBrowserClient();
    await supabase.auth.signOut();
    setIsAuthenticated(false);
    setCurrentProfile(null);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F5F6F8] flex flex-col items-center justify-center gap-3">
        <div className="w-14 h-14 rounded-2xl bg-white border border-[#E5E7EB] flex items-center justify-center overflow-hidden p-1 shadow-xs">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icon-192.png"
            alt="Logo LUKAO"
            className="w-full h-full object-contain"
          />
        </div>
        <div className="flex items-center gap-2 text-xs font-bold text-nuit-500">
          <Loader2 className="w-4 h-4 animate-spin text-nuit" />
          <span>Connexion sécurisée à Lukao...</span>
        </div>
      </div>
    );
  }

  if (isPasswordRecovery) {
    return (
      <AuthGate
        initialMode="reset_password"
        onPasswordResetComplete={() => {
          if (typeof window !== "undefined") {
            window.sessionStorage.removeItem("lukao_password_recovery");
            window.localStorage.removeItem("lukao_pending_recovery");
            window.history.replaceState(null, "", window.location.pathname);
          }
          setIsPasswordRecovery(false);
          void loadSessionAndData();
        }}
        onAuthenticated={() => {
          setIsPasswordRecovery(false);
          void loadSessionAndData();
        }}
      />
    );
  }

  if (!isAuthenticated) {
    if (!showAuthScreen) {
      return (
        <LandingPage
          onOpenAuth={(tab) => {
            setAuthInfoMessage(null);
            setAuthErrorMessage(null);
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
        initialErrorMessage={authErrorMessage}
        onBackToLanding={() => {
          setAuthInfoMessage(null);
          setAuthErrorMessage(null);
          setShowAuthScreen(false);
          if (typeof window !== "undefined") {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        }}
        onAuthenticated={() => {
          setAuthInfoMessage(null);
          setAuthErrorMessage(null);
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
        newOrder.vendorName || currentProfile?.name || "Vendeur",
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
    notifyTelegramNewOrder(enrichedOrder);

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

      // Alerte Telegram courte au vendeur sur transition Confirmée / Livrée / Annulée (anti-doublon client + serveur)
      const normalizeAlertStatus = (
        st?: string
      ): "Confirmée" | "Livrée" | "Annulée" | null => {
        if (st === "Confirmée") return "Confirmée";
        if (st === "Livrée" || st === "Livré") return "Livrée";
        if (st === "Annulée" || st === "Annulé") return "Annulée";
        return null;
      };

      const nextAlertStatus = normalizeAlertStatus(patch.deliveryStatus);
      const prevAlertStatus = normalizeAlertStatus(existing?.deliveryStatus);

      if (nextAlertStatus && prevAlertStatus !== nextAlertStatus) {
        const vendorKey = (updatedOrder.vendorName || "").trim().toLowerCase();
        const vendorProfile = team.find(
          (m) => m.name.trim().toLowerCase() === vendorKey
        );
        const fallbackPendingBalance = orders
          .map((o) => (o.id === orderId ? updatedOrder : o))
          .filter(
            (o) =>
              (o.vendorName || "").trim().toLowerCase() === vendorKey &&
              (o.deliveryStatus === "Livrée" ||
                o.deliveryStatus === "Livré" ||
                o.cashCollectedByLukao) &&
              !o.vendorPaid
          )
          .reduce((sum, o) => sum + (Number(o.commissionTotal) || 0), 0);

        notifyTelegramOrderStatusUpdate({
          orderId: updatedOrder.id,
          status: nextAlertStatus,
          itemsSummary: updatedOrder.itemsSummary,
          commissionTotal: updatedOrder.commissionTotal,
          vendorId: vendorProfile?.id,
          vendorName: updatedOrder.vendorName || "Vendeur",
          vendorChatId: vendorProfile?.telegramChatId,
          cancellationReason:
            nextAlertStatus === "Annulée"
              ? patch.cancellationReason || updatedOrder.cancellationReason
              : undefined,
          pendingBalance: fallbackPendingBalance,
        });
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

  // Mise à jour / ajout produit -> Supabase (avec réconciliation fiable et protection contre sync concurrente)
  const handleUpdateProduct = async (
    productId: string,
    patch: Partial<Product>
  ): Promise<boolean> => {
    pendingProductSavesRef.current.add(productId);
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, ...patch } : p))
    );
    try {
      const saved = await updateProductInSupabase(productId, patch);
      if (saved) {
        setProducts((prev) =>
          prev.map((p) => (p.id === productId ? saved : p))
        );
        return true;
      }
      console.error(
        "[Lukao] Échec persistance produit dans Supabase:",
        productId
      );
      return false;
    } finally {
      pendingProductSavesRef.current.delete(productId);
    }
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
    patch: Partial<
      Pick<TeamMember, "status" | "permissions" | "vendorTier" | "telegramChatId">
    >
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
    if (currentProfile && memberId === currentProfile.id) {
      setCurrentProfile((prev) => (prev ? { ...prev, ...patch } : prev));
    }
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
    if (activeRole !== "revendeur") {
      setActiveRole("revendeur");
    }
    openCreateOrderView(product.id);
  };

  const handleChangeCatalogSortMode = (mode: CatalogSortMode) => {
    setCatalogSortMode(mode);
    void updateCatalogSortMode(mode);
  };

  const sortedProducts = sortCatalogProducts(products, orders, catalogSortMode);
  const activeCatalogProducts = sortedProducts.filter((p) => p.isActive !== false);
  const isPendingValidation = currentProfile?.status === "en_attente";
  const currentVendorTier = currentProfile?.vendorTier || "simple";

  return (
    <div className="flex min-h-screen lg:h-screen lg:overflow-hidden bg-[#F8F7F6] relative">
      {/* Barre latérale Desktop fixe (h-screen, défilement indépendant) — masquée sur mobile */}
      <Sidebar
        activeRole={activeRole}
        onRoleChange={(r) => {
          if (isRealSuperAdmin) setActiveRole(r);
        }}
        isOpenMobile={false}
        onCloseMobile={() => {}}
        currentTab={
          activeRole === "livreur"
            ? `driver-${driverTab}`
            : activeRole === "admin" || activeRole === "admin_ops"
            ? `admin-${adminTab}`
            : currentTab
        }
        onSelectTab={(tab) => {
          if (tab === "driver-tournee") {
            setDriverTab("tournee");
          } else if (tab === "driver-cash") {
            setDriverTab("cash");
          } else if (tab === "driver-profil") {
            setDriverTab("profil");
          } else if (tab === "admin-commandes") {
            setAdminTab("commandes");
          } else if (tab === "admin-catalogue") {
            setAdminTab("catalogue");
          } else if (tab === "admin-versements") {
            setAdminTab("versements");
          } else if (tab === "admin-equipe") {
            setAdminTab("equipe");
          } else {
            setCurrentTab(tab);
          }
        }}
        canSwitchRole={isRealSuperAdmin}
        canManagePayouts={
          activeRole === "admin" || effectiveAdminPermissions.manageVendorPayouts
        }
        userName={currentProfile?.name || "Vendeur"}
        vendorTier={currentVendorTier}
        onSignOut={() => void handleSignOut()}
      />

      {/* Zone principale à droite (défilement indépendant souris & clavier sur desktop) */}
      <div className="flex-1 flex flex-col min-w-0 lg:h-screen lg:overflow-hidden">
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

        <main
          tabIndex={0}
          className="flex-1 min-h-0 lg:overflow-y-auto lg:overscroll-contain p-4 sm:p-6 lg:p-8 pb-28 lg:pb-10 focus:outline-none"
        >
          <div className="max-w-6xl w-full mx-auto space-y-5 lg:space-y-6">
          {/* Bandeau non-bloquant si compte en_attente : permet de naviguer sur Gains, Suivi & Profil tout en gardant le catalogue flouté */}
          {isPendingValidation && (
            <div className="p-3.5 rounded-2xl bg-menthe-50 border border-menthe/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-menthe-700 shrink-0 mt-0.5" />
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
                  className="px-3 py-1.5 rounded-xl bg-menthe text-white font-extrabold inline-flex items-center gap-1"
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
              {currentTab === "dashboard" && (
                <div className="space-y-5 animate-in fade-in duration-150">
                  {/* Accueil personnalisé Desktop + Boutons d'action rapides */}
                  <div className="hidden lg:flex items-center justify-between gap-4 bg-white rounded-2xl p-5 border border-[#E5E7EB] shadow-2xs">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h1 className="text-xl font-extrabold font-display text-nuit tracking-tight">
                          Bonjour, {currentProfile?.name || "Vendeur"}
                        </h1>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-[#F4F1EE] text-nuit border border-[#E6E1DB]">
                          {currentVendorTier === "pro" ? "Plan Pro" : "Plan (S)"}
                        </span>
                      </div>
                      <p className="text-xs text-nuit-500 mt-1">
                        Pilotez vos ventes, suivez vos commandes en temps réel et encaissez vos gains en FCFA.
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setCurrentTab("catalog")}
                        className="px-4 py-2.5 rounded-xl bg-menthe hover:bg-menthe-600 text-white text-xs font-extrabold shadow-xs transition-colors"
                      >
                        Ouvrir le catalogue
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (activeCatalogProducts.length > 0 && !isPendingValidation) {
                            setMarketingProduct(activeCatalogProducts[0]);
                          } else {
                            setCurrentTab("catalog");
                          }
                        }}
                        className="px-4 py-2.5 rounded-xl bg-[#F4F1EE] hover:bg-[#EAE5DF] border border-[#E6E1DB] text-nuit text-xs font-extrabold transition-colors"
                      >
                        Partager un produit
                      </button>
                    </div>
                  </div>

                  {/* Grille 2 colonnes sur Desktop : Gauche = Indicateurs + Commandes récentes | Droite = Carte sombre #1A1D21 gains à recevoir */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <div className="lg:col-span-7 space-y-5 order-2 lg:order-1 min-w-0">
                      <VendorFinancialCards
                        payableAmount={vendorPayableAmount}
                        pendingAmount={vendorPendingAmount}
                        vendorTier={currentVendorTier}
                      />
                      <OrdersRealtimeFeed
                        orders={periodOrders}
                        onSelectOrder={setSelectedOrder}
                      />
                    </div>

                    <div className="lg:col-span-5 space-y-5 order-1 lg:order-2 min-w-0">
                      <PeriodAnalyticsCard
                        role="revendeur"
                        periodOrders={periodOrders}
                        selection={periodSelection}
                        onChangeSelection={setPeriodSelection}
                        vendorTier={currentVendorTier}
                        onOpenUpgradePro={() => setIsUpgradeProOpen(true)}
                      />

                      <div className="hidden lg:block bg-white rounded-2xl p-5 border border-[#E5E7EB] shadow-2xs space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-nuit uppercase tracking-wider">
                            Raccourcis Vendeur
                          </span>
                          <span className="text-[11px] font-semibold text-nuit-400">
                            Dakar 0 FCFA • Régions 2 000 FCFA
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => setCurrentTab("gains")}
                            className="p-3 rounded-xl bg-[#F8F7F6] hover:bg-[#F4F1EE] border border-[#E5E7EB] text-left transition-colors"
                          >
                            <span className="text-xs font-extrabold text-nuit block">
                              Ventes &amp; Gains
                            </span>
                            <span className="text-[11px] text-nuit-500 mt-0.5 block">
                              Historique &amp; parrainage
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setCurrentTab("orders")}
                            className="p-3 rounded-xl bg-[#F8F7F6] hover:bg-[#F4F1EE] border border-[#E5E7EB] text-left transition-colors"
                          >
                            <span className="text-xs font-extrabold text-nuit block">
                              Toutes mes commandes
                            </span>
                            <span className="text-[11px] text-nuit-500 mt-0.5 block">
                              Suivi complet en direct
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {(currentTab === "orders" || currentTab.startsWith("orders-")) && (
                <div className="space-y-5 animate-in fade-in duration-150">
                  <PeriodAnalyticsCard
                    role="revendeur"
                    periodOrders={periodOrders}
                    selection={periodSelection}
                    onChangeSelection={setPeriodSelection}
                    vendorTier={currentVendorTier}
                    onOpenUpgradePro={() => setIsUpgradeProOpen(true)}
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
                <ProfileView
                  profile={currentProfile}
                  referralsCount={referralsCount}
                  proReferralsCount={proReferralsCount}
                  referralBonuses={referralBonuses}
                  onSaveTelegramChatId={async (chatId) => {
                    if (!currentProfile) return false;
                    const updated = await updateTeamMemberInSupabase(currentProfile.id, {
                      telegramChatId: chatId,
                    });
                    if (updated) {
                      setCurrentProfile(updated);
                      setTeam((prev) =>
                        prev.map((m) => (m.id === updated.id ? updated : m))
                      );
                      return true;
                    }
                    return false;
                  }}
                  onSyncedTelegramChatId={(chatId) => {
                    if (!currentProfile) return;
                    setCurrentProfile((prev) =>
                      prev ? { ...prev, telegramChatId: chatId } : prev
                    );
                    setTeam((prev) =>
                      prev.map((m) =>
                        m.id === currentProfile.id
                          ? { ...m, telegramChatId: chatId }
                          : m
                      )
                    );
                  }}
                />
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
              activeTab={driverTab}
              onChangeTab={setDriverTab}
              onSaveTelegramChatId={async (chatId) => {
                if (!currentProfile) return false;
                const updated = await updateTeamMemberInSupabase(currentProfile.id, {
                  telegramChatId: chatId,
                });
                if (updated) {
                  setCurrentProfile(updated);
                  setTeam((prev) =>
                    prev.map((m) => (m.id === updated.id ? updated : m))
                  );
                  return true;
                }
                return false;
              }}
              onSyncedTelegramChatId={(chatId) => {
                if (!currentProfile) return;
                setCurrentProfile((prev) =>
                  prev ? { ...prev, telegramChatId: chatId } : prev
                );
                setTeam((prev) =>
                  prev.map((m) =>
                    m.id === currentProfile.id
                      ? { ...m, telegramChatId: chatId }
                      : m
                  )
                );
              }}
            />
          )}

          {/* 3. ESPACE ADMIN OPS (SANS FINANCES) OU SUPER-ADMIN (ACCÈS COMPLET) */}
          {(activeRole === "admin" || activeRole === "admin_ops") && (
            <AdminWorkspace
              orders={orders}
              periodOrders={periodOrders}
              periodSelection={periodSelection}
              onChangePeriod={setPeriodSelection}
              products={sortedProducts}
              team={team}
              onUpdateTeam={setTeam}
              onAddTeamMember={handleAddTeamMember}
              onUpdateTeamMember={handleUpdateTeamMember}
              onDeleteTeamMember={(id) => void handleDeleteTeamMember(id)}
              onUpdateOrder={handleUpdateOrder}
              onSelectOrder={setSelectedOrder}
              onUpdateProduct={handleUpdateProduct}
              onAddProduct={handleAddProduct}
              onDeleteProduct={handleDeleteProduct}
              catalogSortMode={catalogSortMode}
              onChangeCatalogSortMode={handleChangeCatalogSortMode}
              onOpenMarketingKit={(prod) => setMarketingProduct(prod)}
              onOrderProduct={handleOrderFromProduct}
              onRoleChange={(r) => {
                if (isRealSuperAdmin) setActiveRole(r);
              }}
              isSuperAdmin={activeRole === "admin"}
              currentUserId={currentProfile?.id}
              permissions={effectiveAdminPermissions}
              activeTab={adminTab}
              onChangeTab={setAdminTab}
            />
          )}
          </div>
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
