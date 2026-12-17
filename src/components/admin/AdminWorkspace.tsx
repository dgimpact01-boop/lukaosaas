"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import {
  ClipboardList,
  LayoutGrid,
  Wallet,
  Users,
  Search,
  Phone,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ClipboardCheck,
  PackageCheck,
  Navigation,
  ArrowRight,
  Banknote,
  Plus,
  Minus,
  Pencil,
  Info,
  Store,
  Truck,
  ShieldCheck,
  UserCheck,
  UserX,
  Clock,
  Image as ImageIcon,
  Film,
  Upload,
  X,
  EyeOff,
  Eye,
  Trash2,
  Ban,
  Copy,
  Check,
  ChevronDown,
  ChevronRight,
  Send,
  ArrowUpDown,
} from "lucide-react";
import {
  AdminPermissions,
  CatalogSortMode,
  Order,
  Product,
  TeamMember,
  UserRole,
} from "@/types";
import { AdminBottomNav, AdminTab } from "./AdminBottomNav";
import { TopSellersCard } from "./TopSellersCard";
import { PeriodAnalyticsCard } from "@/components/dashboard/PeriodAnalyticsCard";
import { PeriodSelection } from "@/lib/format/period";
import { formatFCFA } from "@/lib/format/money";
import { formatDateSN } from "@/lib/format/date";
import { uploadMarketingMedia } from "@/lib/supabase/data";
import { PhoneInput, validatePhoneNumber } from "@/components/ui/PhoneInput";
import { OrderDetailModal } from "@/components/orders/OrderDetailModal";
import {
  notifyTelegramPayoutValidated,
  sendTelegramTestMessage,
} from "@/lib/notifications/telegramService";

interface AdminWorkspaceProps {
  orders: Order[];
  periodOrders: Order[];
  periodSelection: PeriodSelection;
  onChangePeriod: (next: PeriodSelection) => void;
  products: Product[];
  team: TeamMember[];
  onUpdateTeam: React.Dispatch<React.SetStateAction<TeamMember[]>>;
  onAddTeamMember?: (
    member: Omit<TeamMember, "id"> & { password?: string }
  ) => Promise<{ ok: boolean; error?: string }> | void;
  onUpdateTeamMember?: (
    memberId: string,
    patch: Partial<
      Pick<TeamMember, "status" | "permissions" | "vendorTier" | "telegramChatId">
    >
  ) => void;
  onDeleteTeamMember?: (memberId: string) => void;
  onUpdateOrder: (orderId: string, patch: Partial<Order>) => void;
  onSelectOrder?: (order: Order) => void;
  onUpdateProduct: (
    productId: string,
    patch: Partial<Product>
  ) => Promise<boolean> | void;
  onAddProduct: (product: Product) => void;
  onDeleteProduct?: (productId: string) => void;
  catalogSortMode?: CatalogSortMode;
  onChangeCatalogSortMode?: (mode: CatalogSortMode) => void;
  onOpenMarketingKit?: (product: Product) => void;
  onOrderProduct?: (product: Product) => void;
  onRoleChange: (role: UserRole) => void;
  isSuperAdmin: boolean;
  currentUserId?: string;
  permissions: AdminPermissions;
  activeTab?: AdminTab;
  onChangeTab?: (tab: AdminTab) => void;
}

interface PayoutRecord {
  id: string;
  vendorName: string;
  operator: "Wave" | "Orange Money";
  phone: string;
  amount: number;
  date: string;
  note: string;
}

const CANCELLATION_REASONS = [
  "Client injoignable",
  "Client a annulé / changé d'avis",
  "Adresse introuvable",
  "Faux numéro",
  "Autre motif",
];

const LIFECYCLE_STEPS = [
  { key: "Nouvelle", short: "Nouvelle" },
  { key: "Confirmée", short: "Confirmée" },
  { key: "En route", short: "En route" },
  { key: "Livrée", short: "Livrée" },
] as const;

const INITIAL_TEAM: TeamMember[] = [
  {
    id: "usr-1",
    name: "Moussa Diop",
    role: "Vendeur",
    phone: "+221 77 458 90 12",
    email: "moussa.diop@lukao.sn",
    city: "Dakar",
    joinedDate: "2026-10-12T09:00:00Z",
    status: "actif",
  },
  {
    id: "usr-2",
    name: "Cheikh Ndiaye",
    role: "Livreur",
    phone: "+221 77 812 45 60",
    city: "Dakar & Banlieue",
    joinedDate: "2026-10-18T11:30:00Z",
    status: "actif",
  },
  {
    id: "usr-admin-ops",
    name: "Aminata Diallo",
    role: "Admin",
    phone: "+221 77 309 41 22",
    email: "aminata.ops@lukao.sn",
    city: "Dakar (Bureau)",
    joinedDate: "2026-10-25T10:00:00Z",
    status: "actif",
    permissions: {
      manageOrders: true,
      manageCatalog: true,
      viewFinancesAndCash: false,
      manageVendorPayouts: false,
      viewTopSellers: false,
    },
  },
  {
    id: "usr-3",
    name: "Sokhna Mbaye",
    role: "Vendeur",
    phone: "+221 78 304 19 88",
    city: "Pikine",
    joinedDate: "2026-11-21T08:40:00Z",
    status: "en_attente",
  },
  {
    id: "usr-4",
    name: "Lamine Gueye",
    role: "Livreur",
    phone: "+221 76 519 42 10",
    city: "Thiès",
    joinedDate: "2026-11-20T16:15:00Z",
    status: "en_attente",
  },
];

const INITIAL_PAYOUT_HISTORY: PayoutRecord[] = [
  {
    id: "PAY-2026-089",
    vendorName: "Moussa Diop",
    operator: "Wave",
    phone: "+221 77 458 90 12",
    amount: 42500,
    date: "2026-11-15T17:00:00Z",
    note: "Versement hebdomadaire Wave (hors plateforme)",
  },
  {
    id: "PAY-2026-088",
    vendorName: "Aïssatou Sow",
    operator: "Orange Money",
    phone: "+221 77 601 23 44",
    amount: 31000,
    date: "2026-11-15T16:40:00Z",
    note: "Versement hebdomadaire Orange Money (hors plateforme)",
  },
];

function normalizeStatus(status: Order["deliveryStatus"]): string {
  if (status === "Non expédié") return "Nouvelle";
  if (status === "En préparation") return "Confirmée";
  if (status === "Livré") return "Livrée";
  if (status === "En cours") return "En route";
  if (status === "Annulé") return "Annulée";
  return status;
}

export function AdminWorkspace({
  orders,
  periodOrders,
  periodSelection,
  onChangePeriod,
  products,
  team,
  onUpdateTeam,
  onAddTeamMember,
  onUpdateTeamMember,
  onDeleteTeamMember,
  onUpdateOrder,
  onSelectOrder,
  onUpdateProduct,
  onAddProduct,
  onDeleteProduct,
  catalogSortMode = "alpha",
  onChangeCatalogSortMode,
  onOpenMarketingKit,
  onOrderProduct,
  onRoleChange,
  isSuperAdmin,
  currentUserId,
  permissions,
  activeTab,
  onChangeTab,
}: AdminWorkspaceProps) {
  const canViewFinances = isSuperAdmin || permissions.viewFinancesAndCash;
  const canManagePayouts = isSuperAdmin || permissions.manageVendorPayouts;
  const canViewTopSellers = isSuperAdmin || permissions.viewTopSellers;

  const [internalAdminTab, setInternalAdminTab] = useState<AdminTab>("commandes");
  const adminTab: AdminTab = activeTab ?? internalAdminTab;
  const setAdminTab = (tab: AdminTab) => {
    setInternalAdminTab(tab);
    if (onChangeTab) onChangeTab(tab);
  };
  const effectiveTab: AdminTab =
    adminTab === "versements" && !canManagePayouts ? "commandes" : adminTab;

  const [filterStatus, setFilterStatus] = useState<string>("Toutes");
  const [searchQuery, setSearchQuery] = useState("");
  const [adminDetailProdId, setAdminDetailProdId] = useState<string | null>(null);
  const adminDetailProd = adminDetailProdId
    ? products.find((p) => p.id === adminDetailProdId) ?? null
    : null;

  useEffect(() => {
    if (!adminDetailProdId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAdminDetailProdId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [adminDetailProdId]);

  // Ajout membre Équipe + panneau repliable de recherche & filtres rapides
  const [showAddMember, setShowAddMember] = useState(false);
  const [showTeamList, setShowTeamList] = useState(false);
  const [teamSearchQuery, setTeamSearchQuery] = useState("");
  const [teamQuickFilter, setTeamQuickFilter] = useState<
    "Tous" | "Simple" | "Pro" | "Pro+" | "Livreur"
  >("Tous");
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberPhoneCountry, setNewMemberPhoneCountry] = useState("SN");
  const [newMemberPhone, setNewMemberPhone] = useState("");
  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [newMemberPassword, setNewMemberPassword] = useState("");
  const [showNewMemberPassword, setShowNewMemberPassword] = useState(false);
  const [copiedNewMemberPassword, setCopiedNewMemberPassword] = useState(false);
  const [creatingMember, setCreatingMember] = useState(false);
  const [createMemberError, setCreateMemberError] = useState<string | null>(null);
  const [createMemberSuccess, setCreateMemberSuccess] = useState<string | null>(null);
  const [newMemberRole, setNewMemberRole] =
    useState<TeamMember["role"]>("Vendeur");
  const [newMemberPerms, setNewMemberPerms] = useState<AdminPermissions>({
    manageOrders: true,
    manageCatalog: true,
    viewFinancesAndCash: false,
    manageVendorPayouts: false,
    viewTopSellers: false,
  });
  const [editingPermsMemberId, setEditingPermsMemberId] = useState<string | null>(
    null
  );

  // Annulation
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelNotes, setCancelNotes] = useState("");
  const [cancelError, setCancelError] = useState<string | null>(null);

  // Catalogue édition & ajout (avec Médias Marketing synchronisés Vendeur)
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [editRecommended, setEditRecommended] = useState<number>(0);
  const [editFloor, setEditFloor] = useState<number>(0);
  const [editProGain, setEditProGain] = useState<number>(0);
  const [editSimpleGain, setEditSimpleGain] = useState<number>(0);
  const [editStock, setEditStock] = useState<number>(0);
  const [editPhotos, setEditPhotos] = useState<string[]>(["", "", ""]);
  const [editName, setEditName] = useState<string>("");
  const [editCategory, setEditCategory] = useState<Product["category"]>("Électronique");
  const [editDescription, setEditDescription] = useState<string>("");
  const [editVideoUrl, setEditVideoUrl] = useState<string>("");
  const [editVideoMime, setEditVideoMime] = useState<string>("video/mp4");
  const [editVideoLabel, setEditVideoLabel] = useState<string>("");
  const [editVideoDuration, setEditVideoDuration] = useState<string>("");
  const [editVideoError, setEditVideoError] = useState<string | null>(null);
  const [editVideoUploading, setEditVideoUploading] = useState<boolean>(false);
  const [editSaveError, setEditSaveError] = useState<string | null>(null);
  const [editSaving, setEditSaving] = useState<boolean>(false);
  const [editPitchText, setEditPitchText] = useState<string>("");
  const editSessionRef = useRef<number>(0);

  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProdName, setNewProdName] = useState("");
  const [newProdCategory, setNewProdCategory] =
    useState<Product["category"]>("Électronique");
  const [newProdDesc, setNewProdDesc] = useState("");
  const [newProdRecommended, setNewProdRecommended] = useState<number>(15000);
  const [newProdFloor, setNewProdFloor] = useState<number>(11000);
  const [newProdProGain, setNewProdProGain] = useState<number>(4000);
  const [newProdSimpleGain, setNewProdSimpleGain] = useState<number>(2500);
  const [newProdStock, setNewProdStock] = useState<number>(20);
  const [newProdPhotos, setNewProdPhotos] = useState<string[]>(["", "", ""]);
  const [newProdVideoUrl, setNewProdVideoUrl] = useState<string>("");
  const [newProdVideoMime, setNewProdVideoMime] = useState<string>("video/mp4");
  const [newProdVideoLabel, setNewProdVideoLabel] = useState<string>(
    "Vidéo produit (max 2 min)"
  );
  const [newProdVideoDuration, setNewProdVideoDuration] = useState<string>("");
  const [newProdVideoError, setNewProdVideoError] = useState<string | null>(null);
  const [newProdVideoUploading, setNewProdVideoUploading] = useState<boolean>(false);
  const [newProdPitchText, setNewProdPitchText] = useState<string>("");

  // Versements vendeurs (100% synchronisés avec les vraies commandes payées Supabase)
  const [payoutFeedback, setPayoutFeedback] = useState<string | null>(null);
  const [telegramTesting, setTelegramTesting] = useState(false);
  const [telegramTestFeedback, setTelegramTestFeedback] = useState<{
    ok: boolean;
    msg: string;
  } | null>(null);
  const [memberTelegramDrafts, setMemberTelegramDrafts] = useState<
    Record<string, string>
  >({});
  const [savedTelegramMemberId, setSavedTelegramMemberId] = useState<
    string | null
  >(null);
  const [showAllPayoutsModal, setShowAllPayoutsModal] = useState(false);
  const [payoutSearchQuery, setPayoutSearchQuery] = useState("");
  const [selectedPayoutId, setSelectedPayoutId] = useState<string | null>(null);
  const [selectedPayoutOrder, setSelectedPayoutOrder] = useState<Order | null>(null);
  const [confirmHideProdId, setConfirmHideProdId] = useState<string | null>(null);
  const [confirmDeleteProdId, setConfirmDeleteProdId] = useState<string | null>(null);
  const [confirmDeleteMemberId, setConfirmDeleteMemberId] = useState<string | null>(null);

  // Verrouillage scroll arrière-plan + touche Échap (en ordre d'empilement) pour les modales Versements
  useEffect(() => {
    if (!showAllPayoutsModal && !selectedPayoutId && !selectedPayoutOrder) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (selectedPayoutOrder) {
          setSelectedPayoutOrder(null);
        } else if (selectedPayoutId) {
          setSelectedPayoutId(null);
        } else {
          setShowAllPayoutsModal(false);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showAllPayoutsModal, selectedPayoutId, selectedPayoutOrder]);

  const formatDateTimeSN = (iso: string): string => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return formatDateSN(iso);
    const datePart = formatDateSN(iso);
    const timePart = new Intl.DateTimeFormat("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Africa/Dakar",
    }).format(d);
    return `${datePart} à ${timePart}`;
  };

  // =========================================================
  // CALCULS KPI EN DIRECT (FCFA)
  // =========================================================
  const activeOrders = periodOrders.filter((o) => {
    const s = normalizeStatus(o.deliveryStatus);
    return s !== "Livrée" && s !== "Annulée";
  });

  const deliveredOrders = orders.filter(
    (o) => normalizeStatus(o.deliveryStatus) === "Livrée"
  );

  const driverCashToVerify = deliveredOrders
    .filter((o) => o.paymentMethod === "cash" && !o.adminCashVerified)
    .reduce((sum, o) => sum + o.totalAmount, 0);

  // Groupement dynamique des gains « À payer » par vendeur réel
  const unpaidDeliveredOrders = deliveredOrders.filter((o) => !o.vendorPaid);
  const vendorPayableList = Array.from(
    unpaidDeliveredOrders.reduce((map, o) => {
      const name = o.vendorName || "Vendeur";
      const existing = map.get(name) || { vendorName: name, amount: 0, orders: [] as Order[] };
      existing.amount += o.commissionTotal;
      existing.orders.push(o);
      map.set(name, existing);
      return map;
    }, new Map<string, { vendorName: string; amount: number; orders: Order[] }>())
      .values()
  );

  const totalVendorsPayable = unpaidDeliveredOrders.reduce(
    (sum, o) => sum + o.commissionTotal,
    0
  );

  // Historique synchronisé des versements effectués (issu directement des commandes payées Supabase)
  const syncedPayoutHistory = useMemo(() => {
    const paidOrders = orders.filter((o) => o.vendorPaid);
    const grouped = new Map<
      string,
      {
        id: string;
        vendorName: string;
        amount: number;
        paidAt: string;
        orderIds: string[];
        orders: Order[];
      }
    >();

    paidOrders.forEach((o) => {
      const vendorName = o.vendorName || "Vendeur";
      const paidAt = o.vendorPaidAt || o.date;
      const d = new Date(paidAt);
      const minuteBucket = Number.isNaN(d.getTime())
        ? paidAt
        : `${d.getUTCFullYear()}-${d.getUTCMonth()}-${d.getUTCDate()}-${d.getUTCHours()}-${d.getUTCMinutes()}`;
      const key = `${vendorName.toLowerCase()}__${minuteBucket}`;
      const existing = grouped.get(key);
      if (existing) {
        existing.amount += o.commissionTotal;
        existing.orderIds.push(o.id);
        existing.orders.push(o);
        if (new Date(paidAt).getTime() > new Date(existing.paidAt).getTime()) {
          existing.paidAt = paidAt;
        }
      } else {
        grouped.set(key, {
          id: `pay-${o.id}`,
          vendorName,
          amount: o.commissionTotal,
          paidAt,
          orderIds: [o.id],
          orders: [o],
        });
      }
    });

    return Array.from(grouped.values()).sort(
      (a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime()
    );
  }, [orders]);

  const selectedPayout = useMemo(
    () => syncedPayoutHistory.find((p) => p.id === selectedPayoutId) || null,
    [syncedPayoutHistory, selectedPayoutId]
  );

  const handleOpenOrderFromPayout = (order: Order) => {
    // Ouvre les détails de la commande en empilement au-dessus de "Détail du versement"
    // sans fermer "Détail du versement" ni quitter l'onglet Versements
    setSelectedPayoutOrder(order);
  };

  const filteredModalPayouts = useMemo(() => {
    const q = payoutSearchQuery.trim().toLowerCase();
    if (!q) return syncedPayoutHistory;
    return syncedPayoutHistory.filter((p) => {
      const matchVendor = p.vendorName.toLowerCase().includes(q);
      const matchOrders = p.orderIds.some((id) => id.toLowerCase().includes(q));
      return matchVendor || matchOrders;
    });
  }, [syncedPayoutHistory, payoutSearchQuery]);

  const totalAlreadyPaid = syncedPayoutHistory.reduce(
    (sum, p) => sum + p.amount,
    0
  );
  const pendingUsersCount = team.filter((m) => m.status === "en_attente").length;

  // Liste réelle des livreurs issus de Supabase (public.profiles avec rôle Livreur)
  const realDrivers = team.filter(
    (m) =>
      m.role.toLowerCase() === "livreur" &&
      m.status !== "suspendu" &&
      m.status !== "refuse"
  );

  // =========================================================
  // HANDLERS COMMANDES
  // =========================================================
  const handleAdvanceStatus = (order: Order) => {
    const current = normalizeStatus(order.deliveryStatus);
    if (current === "Nouvelle") {
      onUpdateOrder(order.id, {
        deliveryStatus: "Confirmée",
        statusKey: "confirmee",
      });
    } else if (current === "Confirmée") {
      onUpdateOrder(order.id, {
        deliveryStatus: "En route",
        statusKey: "en_route",
      });
    } else if (current === "En route") {
      onUpdateOrder(order.id, {
        deliveryStatus: "Livrée",
        statusKey: "livree",
        cashCollectedByLukao: true,
      });
    }
    if (cancellingOrderId === order.id) setCancellingOrderId(null);
  };

  const handleConfirmCancel = (orderId: string) => {
    if (!cancelReason) {
      setCancelError("Veuillez choisir un motif d'annulation.");
      return;
    }
    if (!cancelNotes.trim()) {
      setCancelError("Veuillez saisir une note de précision.");
      return;
    }
    onUpdateOrder(orderId, {
      deliveryStatus: "Annulée",
      statusKey: "annulee",
      cancellationReason: cancelReason,
      cancellationDetails: cancelNotes.trim(),
      commissionTotal: 0,
      cashCollectedByLukao: false,
      adminCashVerified: false,
    });
    setCancellingOrderId(null);
    setCancelReason("");
    setCancelNotes("");
    setCancelError(null);
  };

  // =========================================================
  // HANDLERS CATALOGUE & MÉDIAS MARKETING
  // =========================================================
  const handlePhotoFileChange = async (
    index: number,
    file: File | undefined,
    mode: "new" | "edit"
  ) => {
    if (!file) return;
    const sessionId = mode === "edit" ? editSessionRef.current : -1;
    const uploaded = await uploadMarketingMedia(file, "photos");
    if (mode === "edit" && editSessionRef.current !== sessionId) return;

    if (uploaded?.publicUrl) {
      if (mode === "new") {
        setNewProdPhotos((prev) => {
          const next = [...prev];
          next[index] = uploaded.publicUrl;
          return next;
        });
      } else {
        setEditPhotos((prev) => {
          const next = [...prev];
          next[index] = uploaded.publicUrl;
          return next;
        });
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (mode === "edit" && editSessionRef.current !== sessionId) return;
      const result = typeof reader.result === "string" ? reader.result : "";
      if (mode === "new") {
        setNewProdPhotos((prev) => {
          const next = [...prev];
          next[index] = result;
          return next;
        });
      } else {
        setEditPhotos((prev) => {
          const next = [...prev];
          next[index] = result;
          return next;
        });
      }
    };
    reader.readAsDataURL(file);
  };

  // Sélectionne Photo HD 1 en priorité, sinon aléatoirement parmi Photo HD 2 et Photo HD 3 disponibles
  const pickProfilePhoto = (photosArr: string[]): string | undefined => {
    if (photosArr[0]) return photosArr[0];
    const fallbacks = [photosArr[1], photosArr[2]].filter(Boolean);
    if (fallbacks.length === 0) return undefined;
    return fallbacks[Math.floor(Math.random() * fallbacks.length)];
  };

  const MAX_VIDEO_DURATION_SECONDS = 120; // 2 minutes maximum
  const MAX_VIDEO_SIZE_BYTES = 200 * 1024 * 1024; // 200 Mo maximum

  const formatVideoDuration = (seconds: number): string => {
    const total = Math.max(1, Math.round(seconds));
    if (total < 60) return `${total}s`;
    const mins = Math.floor(total / 60);
    const rem = total % 60;
    return rem > 0 ? `${mins} min ${rem}s` : `${mins} min`;
  };

  const readVideoDuration = (file: File): Promise<number | null> =>
    new Promise((resolve) => {
      const objectUrl = URL.createObjectURL(file);
      const video = document.createElement("video");
      video.preload = "metadata";
      let settled = false;
      const done = (val: number | null) => {
        if (settled) return;
        settled = true;
        URL.revokeObjectURL(objectUrl);
        resolve(val);
      };
      const timer = setTimeout(() => done(null), 5000);
      video.onloadedmetadata = () => {
        clearTimeout(timer);
        done(Number.isFinite(video.duration) && video.duration > 0 ? video.duration : null);
      };
      video.onerror = () => {
        clearTimeout(timer);
        done(null);
      };
      video.src = objectUrl;
    });

  const handleVideoFileChange = async (
    file: File | undefined,
    mode: "new" | "edit"
  ) => {
    if (!file) return;
    const sessionId = mode === "edit" ? editSessionRef.current : -1;
    if (mode === "new") setNewProdVideoError(null);
    else setEditVideoError(null);

    if (file.size > MAX_VIDEO_SIZE_BYTES) {
      const msg = "La vidéo dépasse la taille maximale autorisée de 200 Mo.";
      if (mode === "new") setNewProdVideoError(msg);
      else setEditVideoError(msg);
      return;
    }

    const detectedSeconds = await readVideoDuration(file);
    if (mode === "edit" && editSessionRef.current !== sessionId) return;
    if (
      detectedSeconds !== null &&
      detectedSeconds > MAX_VIDEO_DURATION_SECONDS + 0.5
    ) {
      const msg = `Vidéo trop longue (${formatVideoDuration(detectedSeconds)}). Durée maximale autorisée : 2 minutes (120s).`;
      if (mode === "new") setNewProdVideoError(msg);
      else setEditVideoError(msg);
      return;
    }

    const formattedDuration =
      detectedSeconds !== null ? formatVideoDuration(detectedSeconds) : "";
    const localPreviewUrl = URL.createObjectURL(file);
    const localMime = file.type || "video/mp4";

    // Aperçu immédiat dans le formulaire avant même la fin du téléversement
    if (mode === "new") {
      setNewProdVideoUrl(localPreviewUrl);
      setNewProdVideoMime(localMime);
      setNewProdVideoLabel(file.name);
      setNewProdVideoDuration(formattedDuration);
      setNewProdVideoUploading(true);
    } else {
      setEditVideoUrl(localPreviewUrl);
      setEditVideoMime(localMime);
      setEditVideoLabel(file.name);
      setEditVideoDuration(formattedDuration);
      setEditVideoUploading(true);
    }

    const uploaded = await uploadMarketingMedia(file, "videos");
    if (mode === "edit" && editSessionRef.current !== sessionId) return;
    const finalUrl = uploaded?.publicUrl || localPreviewUrl;
    const mime = uploaded?.mimeType || localMime;

    if (mode === "new") {
      setNewProdVideoUrl(finalUrl);
      setNewProdVideoMime(mime);
      setNewProdVideoUploading(false);
    } else {
      setEditVideoUrl(finalUrl);
      setEditVideoMime(mime);
      setEditVideoUploading(false);
    }
  };

  const resetEditProductState = () => {
    editSessionRef.current += 1;
    setEditingProdId(null);
    setEditName("");
    setEditCategory("Électronique");
    setEditDescription("");
    setEditPhotos(["", "", ""]);
    setEditVideoUrl("");
    setEditVideoMime("video/mp4");
    setEditVideoLabel("");
    setEditVideoDuration("");
    setEditVideoError(null);
    setEditVideoUploading(false);
    setEditSaveError(null);
    setEditSaving(false);
    setEditPitchText("");
  };

  const startEditProduct = (prod: Product) => {
    editSessionRef.current += 1;
    setEditingProdId(prod.id);
    setEditName(prod.name || "");
    setEditCategory(prod.category || "Électronique");
    setEditDescription(prod.description || "");
    setEditRecommended(prod.recommendedPrice);
    setEditFloor(prod.floorPrice);
    setEditProGain(prod.proGain ?? prod.commission);
    setEditSimpleGain(prod.simpleGain ?? Math.max(500, prod.commission - 1000));
    setEditStock(prod.stockCount);
    setEditPhotos([
      prod.photos?.[0] || "",
      prod.photos?.[1] || "",
      prod.photos?.[2] || "",
    ]);
    setEditVideoUrl(prod.videoUrl || "");
    setEditVideoMime(prod.videoMimeType || "video/mp4");
    setEditVideoLabel(prod.videoLabel || prod.videoFormat || "Vidéo produit (max 2 min)");
    setEditVideoDuration(prod.videoUrl ? (prod.videoDuration || "") : "");
    setEditVideoError(null);
    setEditVideoUploading(false);
    setEditSaveError(null);
    setEditSaving(false);
    setEditPitchText(prod.pitchText || "");
  };

  const saveEditProduct = async (prodId: string) => {
    if (editSaving) return;
    setEditSaveError(null);
    setEditSaving(true);
    const existingProd = products.find((p) => p.id === prodId);
    const safeName = editName.trim() || existingProd?.name || "Produit";
    const safeDesc = editDescription.trim();
    const safeRec = Math.max(0, editRecommended);
    const safeFloor = Math.min(safeRec, Math.max(0, editFloor));
    const safeProGain = Math.max(0, editProGain);
    const safeSimpleGain = Math.max(0, editSimpleGain);
    const safeStock = Math.max(0, editStock);
    const normalizedSlots = [
      editPhotos[0] || "",
      editPhotos[1] || "",
      editPhotos[2] || "",
    ];
    const cleanedPhotos = normalizedSlots.filter(Boolean);
    const chosenProfile = pickProfilePhoto(normalizedSlots);
    const hasVideo = Boolean(editVideoUrl);
    const iconType: Product["iconType"] =
      editCategory === "Maison"
        ? "blender"
        : editCategory === "Beauté & Bien-être"
        ? "serum"
        : editCategory === "Mode"
        ? "bag"
        : "watch";

    const result = await onUpdateProduct(prodId, {
      name: safeName,
      category: editCategory,
      description: safeDesc,
      iconType,
      recommendedPrice: safeRec,
      floorPrice: safeFloor,
      commission: safeProGain,
      proGain: safeProGain,
      simpleGain: safeSimpleGain,
      stockCount: safeStock,
      status: safeStock > 0 ? "disponible" : "rupture",
      photos: normalizedSlots,
      profilePhoto: chosenProfile,
      photosCount: cleanedPhotos.length > 0 ? cleanedPhotos.length : 0,
      videoUrl: hasVideo ? editVideoUrl : undefined,
      videoMimeType: hasVideo ? (editVideoMime || "video/mp4") : undefined,
      videoDuration: hasVideo ? (editVideoDuration || "max 2 min") : "",
      videoLabel: hasVideo ? (editVideoLabel.trim() || "Vidéo produit (max 2 min)") : "",
      pitchText: editPitchText.trim(),
    });

    if (result === false) {
      setEditSaving(false);
      setEditSaveError(
        "Impossible d'enregistrer ce produit dans la base. Réessayez dans un instant."
      );
      return;
    }
    resetEditProductState();
  };

  const adjustStock = (prod: Product, delta: number) => {
    const nextStock = Math.max(0, prod.stockCount + delta);
    onUpdateProduct(prod.id, {
      stockCount: nextStock,
      status: nextStock > 0 ? "disponible" : "rupture",
    });
  };

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdName.trim()) return;
    const safeRec = Math.max(1000, newProdRecommended);
    const safeFloor = Math.min(safeRec, Math.max(500, newProdFloor));
    const safeStock = Math.max(0, newProdStock);
    const cleanedPhotos = newProdPhotos.filter(Boolean);
    const chosenProfile = pickProfilePhoto(newProdPhotos);
    const defaultPitch = `🔥 ${newProdName.trim()} disponible à Dakar ! ${newProdDesc.trim() ? newProdDesc.trim() + " " : ""
      }Prix promo : ${formatFCFA(safeRec)}. Livraison gratuite à Dakar, paiement à la réception ! 🇸🇳`;

    const newProd: Product = {
      id: `prod-${Date.now()}`,
      name: newProdName.trim(),
      category: newProdCategory,
      description:
        newProdDesc.trim() ||
        "Produit en stock à Dakar, prêt pour livraison rapide.",
      recommendedPrice: safeRec,
      floorPrice: safeFloor,
      commission: Math.max(0, newProdProGain),
      proGain: Math.max(0, newProdProGain),
      simpleGain: Math.max(0, newProdSimpleGain),
      stockCount: safeStock,
      status: safeStock > 0 ? "disponible" : "rupture",
      iconType:
        newProdCategory === "Maison"
          ? "blender"
          : newProdCategory === "Beauté & Bien-être"
            ? "serum"
            : newProdCategory === "Mode"
              ? "bag"
              : "watch",
      iconBg: "bg-menthe-50 text-menthe-700 border-menthe/30",
      photos: newProdPhotos,
      profilePhoto: chosenProfile,
      photosCount: cleanedPhotos.length > 0 ? cleanedPhotos.length : 3,
      videoDuration: newProdVideoUrl ? (newProdVideoDuration || "max 2 min") : "",
      videoFormat: "Format Statut WhatsApp",
      videoUrl: newProdVideoUrl || undefined,
      videoMimeType: newProdVideoUrl ? (newProdVideoMime || "video/mp4") : undefined,
      videoLabel: newProdVideoUrl
        ? (newProdVideoLabel.trim() || "Vidéo produit (max 2 min)")
        : "",
      pitchText: newProdPitchText.trim() || defaultPitch,
    };
    onAddProduct(newProd);
    setNewProdName("");
    setNewProdDesc("");
    setNewProdPhotos(["", "", ""]);
    setNewProdVideoUrl("");
    setNewProdVideoMime("video/mp4");
    setNewProdVideoLabel("Vidéo produit (max 2 min)");
    setNewProdVideoDuration("");
    setNewProdVideoError(null);
    setNewProdVideoUploading(false);
    setNewProdPitchText("");
    setShowAddProduct(false);
  };

  // =========================================================
  // HANDLERS VERSEMENTS VENDEURS (DYNAMIQUES)
  // =========================================================
  const handleMarkVendorPaid = (
    vendorName: string,
    vendorOrders: Order[],
    amount: number
  ) => {
    if (amount <= 0 || vendorOrders.length === 0) return;
    const todayIso = new Date().toISOString();
    vendorOrders.forEach((o) => {
      onUpdateOrder(o.id, { vendorPaid: true, vendorPaidAt: todayIso });
    });
    const vendorMember = team.find(
      (m) => m.name.trim().toLowerCase() === vendorName.trim().toLowerCase()
    );
    const baseMsg = `Versement de ${formatFCFA(amount)} marqué comme versé à ${vendorName} le ${formatDateTimeSN(todayIso)}.`;
    setPayoutFeedback(baseMsg);
    void notifyTelegramPayoutValidated({
      vendorId: vendorMember?.id,
      vendorName,
      vendorChatId: vendorMember?.telegramChatId,
      amount,
      orderIds: vendorOrders.map((o) => o.id),
      validatedAt: todayIso,
    }).then((res) => {
      if (res?.vendorNotLinked) {
        setPayoutFeedback(
          `${baseMsg} (Info : ${vendorName} n'a pas encore lié son Telegram.)`
        );
      }
    });
    setTimeout(() => setPayoutFeedback(null), 5000);
  };

  const handleTestTelegram = async () => {
    if (telegramTesting) return;
    setTelegramTesting(true);
    setTelegramTestFeedback(null);
    const res = await sendTelegramTestMessage("Super-Admin Lukao");
    setTelegramTesting(false);
    if (res.ok) {
      setTelegramTestFeedback({
        ok: true,
        msg: "Message de test envoyé sur Telegram avec succès ✓",
      });
    } else {
      setTelegramTestFeedback({
        ok: false,
        msg: res.error || "Impossible d'envoyer le message Telegram pour le moment.",
      });
    }
    setTimeout(() => setTelegramTestFeedback(null), 5000);
  };

  // Filtrage combiné (recherche nom / téléphone sans indicatif-espaces / e-mail + 5 filtres rapides)
  const filteredTeam = team.filter((member) => {
    if (teamQuickFilter === "Simple") {
      if (member.role !== "Vendeur" || (member.vendorTier || "simple") !== "simple") {
        return false;
      }
    } else if (teamQuickFilter === "Pro") {
      if (member.role !== "Vendeur" || member.vendorTier !== "pro") {
        return false;
      }
    } else if (teamQuickFilter === "Pro+") {
      if (member.role !== "Vendeur" || (member.vendorTier as string) !== "pro_plus") {
        return false;
      }
    } else if (teamQuickFilter === "Livreur") {
      if (member.role !== "Livreur") {
        return false;
      }
    }

    const rawQ = teamSearchQuery.trim().toLowerCase();
    if (!rawQ) return true;

    const nameMatch = member.name.toLowerCase().includes(rawQ);
    const emailMatch = (member.email || "").toLowerCase().includes(rawQ);
    const rawPhoneMatch = (member.phone || "").toLowerCase().includes(rawQ);

    const qDigits = rawQ.replace(/\D/g, "");
    const qDigitsNoPrefix = qDigits.startsWith("221") ? qDigits.slice(3) : qDigits;
    const memberDigits = (member.phone || "").replace(/\D/g, "");
    const memberDigitsNoPrefix = memberDigits.startsWith("221")
      ? memberDigits.slice(3)
      : memberDigits;

    const digitMatch =
      qDigits.length > 0 &&
      (memberDigits.includes(qDigits) ||
        (qDigitsNoPrefix.length > 0 &&
          memberDigitsNoPrefix.includes(qDigitsNoPrefix)));

    return nameMatch || emailMatch || rawPhoneMatch || digitMatch;
  });

  // Filtrage commandes Admin
  const filterTabs = [
    "Toutes",
    "Nouvelle",
    "Confirmée",
    "En route",
    "Livrée",
    "Annulée",
  ];
  const filteredOrders = periodOrders.filter((o) => {
    if (filterStatus !== "Toutes" && normalizeStatus(o.deliveryStatus) !== filterStatus) {
      return false;
    }
    if (searchQuery.trim() !== "") {
      const q = searchQuery.toLowerCase();
      return (
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        o.zone.toLowerCase().includes(q) ||
        o.itemsSummary.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <>
      {/* ========================================================= */}
      {/* 1. ONGLET PILOTAGE DES COMMANDES & ANNULATIONS            */}
      {/* ========================================================= */}
      {effectiveTab === "commandes" && (
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* Tableau de bord Admin avec Calendrier & Périodes (sans totaux financiers si Admin Ops) */}
          <PeriodAnalyticsCard
            role={canViewFinances ? "admin" : "admin_ops"}
            periodOrders={periodOrders}
            selection={periodSelection}
            onChangeSelection={onChangePeriod}
          />

          {/* Cartes KPI : les cartes financières globales sont totalement masquées pour Admin sans finances */}
          <div
            className={`grid grid-cols-1 gap-3 ${
              canViewFinances ? "sm:grid-cols-3" : "sm:grid-cols-1"
            }`}
          >
            <div className="bg-white rounded-2xl p-4 border border-[#E5E7EB] shadow-2xs flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-medium text-nuit-500 block">
                  Commandes en cours (période)
                </span>
                <div className="text-2xl font-extrabold font-display text-nuit mt-1">
                  {activeOrders.length}
                </div>
                <span className="text-[11px] text-nuit-400">
                  Sur {periodOrders.length} sur la période
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-nuit text-menthe flex items-center justify-center shrink-0">
                <ClipboardList className="w-5 h-5" />
              </div>
            </div>

            {canViewFinances && (
              <>
                <div className="bg-white rounded-2xl p-4 border border-[#E5E7EB] shadow-2xs flex items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-medium text-nuit-500 block">
                      Cash livreurs à vérifier
                    </span>
                    <div className="text-xl sm:text-2xl font-extrabold font-display text-nuit mt-1">
                      {formatFCFA(driverCashToVerify)}
                    </div>
                    <span className="text-[11px] text-nuit-400">
                      Encaissé sur colis livrés
                    </span>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-menthe-50 text-menthe-700 border border-menthe/30 flex items-center justify-center shrink-0">
                    <Banknote className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-[#E5E7EB] shadow-2xs flex items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-medium text-nuit-500 block">
                      Gains vendeurs « À payer »
                    </span>
                    <div className="text-xl sm:text-2xl font-extrabold font-display text-menthe-700 mt-1">
                      {formatFCFA(totalVendorsPayable)}
                    </div>
                    <span className="text-[11px] text-nuit-400">
                      Wave / OM manuel hors app
                    </span>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-menthe-50 text-menthe-700 border border-menthe/30 flex items-center justify-center shrink-0">
                    <Wallet className="w-5 h-5" />
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Top 3 Meilleurs Vendeurs (toujours visible pour Super-Admin ; visible pour Admin uniquement si permission cochée) */}
          {canViewTopSellers && (
            <TopSellersCard
              periodOrders={periodOrders}
              periodSelection={periodSelection}
              team={team}
            />
          )}

          {/* Recherche */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-nuit-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="N° LK-2026..., client, +221, zone..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#E5E7EB] rounded-2xl text-xs font-medium text-nuit placeholder:text-nuit-400 focus:outline-none focus:ring-2 focus:ring-menthe shadow-2xs"
            />
          </div>

          {/* Filtres par statut */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            {filterTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilterStatus(tab)}
                className={`px-3.5 py-1.5 rounded-full whitespace-nowrap transition-colors font-bold ${filterStatus === tab
                  ? "bg-nuit text-white shadow-2xs"
                  : "bg-white text-nuit-500 hover:text-nuit hover:bg-[#F5F6F8] border border-[#E5E7EB]"
                  }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Liste des commandes synchronisées */}
          <div className="space-y-3.5">
            {filteredOrders.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center border border-[#E5E7EB] text-xs text-nuit-400">
                Aucune commande dans ce filtre.
              </div>
            ) : (
              filteredOrders.map((order) => {
                const status = normalizeStatus(order.deliveryStatus);
                const dateObj = new Date(order.date);
                const hh = String(dateObj.getHours()).padStart(2, "0");
                const mm = String(dateObj.getMinutes()).padStart(2, "0");
                const formattedDate = `${formatDateSN(order.date)}, ${hh}:${mm}`;
                const cleanPhone = order.customerPhone.replace(/\s+/g, "");
                const isRegions =
                  order.deliveryFee >= 2000 ||
                  order.zone.toLowerCase().startsWith("région");
                const isPrepaid =
                  order.paymentMethod === "wave" ||
                  order.paymentMethod === "orange_money";
                const stepIdx = LIFECYCLE_STEPS.findIndex((s) => s.key === status);
                const isCancelling = cancellingOrderId === order.id;

                let nextLabel = "";
                let NextIcon = ArrowRight;
                let isFinal = false;
                if (status === "Nouvelle") {
                  nextLabel = "Confirmer la commande";
                  NextIcon = ClipboardCheck;
                } else if (status === "Confirmée") {
                  nextLabel = "Passer En route";
                  NextIcon = Navigation;
                } else if (status === "En route") {
                  nextLabel = "Marquer Livrée";
                  NextIcon = CheckCircle2;
                  isFinal = true;
                }

                return (
                  <div
                    key={order.id}
                    className="bg-white rounded-2xl p-4 border border-[#E5E7EB] shadow-2xs space-y-3"
                  >
                    {/* Ligne 1 : Référence + Date + Statut */}
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-extrabold font-mono text-nuit">
                          {order.id}
                        </span>
                        <span className="text-nuit-300">•</span>
                        <span className="text-[11px] text-nuit-400 font-medium truncate">
                          {formattedDate}
                        </span>
                      </div>

                      {status === "Nouvelle" && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-nuit text-menthe shrink-0">
                          Nouvelle
                        </span>
                      )}
                      {status === "Confirmée" && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-nuit-50 text-[#1A1D21] border border-nuit-200 shrink-0">
                          Confirmée
                        </span>
                      )}
                      {status === "En route" && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-menthe-50 text-menthe-700 border border-menthe/30 shrink-0">
                          En route
                        </span>
                      )}
                      {status === "Livrée" && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-menthe-50 text-menthe-700 border border-menthe/30 shrink-0">
                          Livrée
                        </span>
                      )}
                      {status === "Annulée" && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-50 text-red-600 border border-red-200 shrink-0">
                          Annulée
                        </span>
                      )}
                    </div>

                    {/* Barre de progression cycle de vie */}
                    {status !== "Annulée" && (
                      <div className="grid grid-cols-4 gap-1">
                        {LIFECYCLE_STEPS.map((step, idx) => {
                          const isDone = idx <= stepIdx;
                          const isCurrent = idx === stepIdx;
                          return (
                            <div key={step.key} className="space-y-1">
                              <div
                                className={`h-1.5 rounded-full ${isDone ? "bg-menthe" : "bg-[#E5E7EB]"
                                  }`}
                              />
                              <span
                                className={`block text-[9px] text-center truncate ${isCurrent
                                  ? "font-extrabold text-nuit"
                                  : isDone
                                    ? "font-semibold text-menthe-700"
                                    : "text-nuit-400"
                                  }`}
                              >
                                {step.short}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Vendeur + Client + Bouton Appeler */}
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-nuit-400 block">
                          Vendeur :{" "}
                          <strong className="text-nuit">
                            {order.vendorName || "Vendeur"}
                          </strong>
                        </span>
                        <div className="text-sm font-extrabold text-nuit mt-0.5 truncate">
                          {order.customerName}
                        </div>
                        <div className="text-xs font-semibold text-nuit-500">
                          {order.customerPhone}
                        </div>
                      </div>

                      <a
                        href={`tel:${cleanPhone}`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F5F6F8] hover:bg-nuit hover:text-white text-nuit border border-[#E5E7EB] text-xs font-bold shrink-0 transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>Appeler</span>
                      </a>
                    </div>

                    {/* Zone + Quartier + Assignation Livreur */}
                    <div className="p-3 rounded-xl bg-[#F5F6F8] border border-[#F1F5F9] space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold ${isRegions
                            ? "bg-nuit text-white"
                            : "bg-menthe-50 text-menthe-700 border border-menthe/30"
                            }`}
                        >
                          {isRegions
                            ? "Régions — 2 000 FCFA"
                            : "Dakar — Gratuit (0 FCFA)"}
                        </span>

                        <span className="text-[10px] font-bold text-nuit-500">
                          {order.paymentMethod === "wave"
                            ? "Wave (vérifié hors app)"
                            : order.paymentMethod === "orange_money"
                              ? "Orange Money (vérifié hors app)"
                              : "Cash à la livraison"}
                        </span>
                      </div>

                      <div className="flex items-start gap-1.5 text-nuit font-semibold">
                        <MapPin className="w-3.5 h-3.5 text-menthe-700 shrink-0 mt-0.5" />
                        <span>
                          {order.zone}
                          {order.landmark ? ` — ${order.landmark}` : ""}
                        </span>
                      </div>

                      {/* Assignation livreur (dynamique depuis Supabase, sans débordement mobile) */}
                      <div className="pt-1 flex items-center gap-2 min-w-0 max-w-full overflow-hidden">
                        <Truck className="w-3.5 h-3.5 text-nuit-400 shrink-0" />
                        <select
                          value={
                            realDrivers.some((d) => d.name === order.assignedDriver)
                              ? order.assignedDriver || ""
                              : ""
                          }
                          disabled={realDrivers.length === 0}
                          onChange={(e) =>
                            onUpdateOrder(order.id, {
                              assignedDriver: e.target.value || undefined,
                            })
                          }
                          className="w-full min-w-0 max-w-full box-border truncate py-1.5 px-2.5 bg-white border border-[#E5E7EB] rounded-lg text-xs font-bold text-nuit focus:outline-none focus:ring-2 focus:ring-menthe disabled:opacity-70 disabled:bg-[#F5F6F8]"
                        >
                          {realDrivers.length === 0 ? (
                            <option value="">Aucun livreur disponible</option>
                          ) : (
                            <>
                              <option value="">Livreur : Non assigné</option>
                              {realDrivers.map((drv) => (
                                <option key={drv.id} value={drv.name}>
                                  Livreur : {drv.name}
                                </option>
                              ))}
                            </>
                          )}
                        </select>
                      </div>
                    </div>

                    {/* Produits + Total Client + Commission Vendeur */}
                    <div className="p-3 rounded-xl bg-white border border-[#E5E7EB] flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <div className="font-bold text-nuit truncate">
                          {order.itemsSummary}
                        </div>
                        <div className="text-[11px] text-nuit-500 mt-0.5">
                          Total client :{" "}
                          <strong className="text-nuit">
                            {formatFCFA(order.totalAmount)}
                          </strong>
                        </div>
                      </div>
                      {canViewFinances ? (
                        <div className="text-right shrink-0">
                          <span className="text-[10px] font-bold uppercase text-nuit-400 block">
                            Commission vendeur
                          </span>
                          <span
                            className={`text-sm font-extrabold font-display ${status === "Annulée"
                              ? "line-through text-nuit-400"
                              : "text-menthe-700"
                              }`}
                          >
                            {formatFCFA(order.commissionTotal)}
                          </span>
                        </div>
                      ) : (
                        <div className="text-right shrink-0">
                          <span className="text-[10px] font-bold uppercase text-nuit-400 block">
                            Prix unitaire
                          </span>
                          <span className="text-sm font-extrabold font-display text-nuit">
                            {formatFCFA(
                              order.articles[0]?.unitPrice || order.totalAmount
                            )}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Motif + note si annulée */}
                    {status === "Annulée" && (
                      <div className="p-3 rounded-xl bg-red-50/80 border border-red-200 text-xs text-red-800 space-y-1">
                        <div className="flex items-center gap-1.5 font-extrabold">
                          <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                          <span>
                            Motif : {order.cancellationReason || "Annulée"}
                          </span>
                        </div>
                        {order.cancellationDetails && (
                          <p className="text-[11px] text-red-700 leading-relaxed">
                            Note de précision : {order.cancellationDetails}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Formulaire d'annulation Admin */}
                    {isCancelling && (
                      <div className="p-3.5 rounded-2xl bg-[#F5F6F8] border border-red-200 space-y-3 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-nuit">
                            Annuler {order.id} (Admin)
                          </span>
                          <button
                            type="button"
                            onClick={() => setCancellingOrderId(null)}
                            className="text-[11px] font-bold text-nuit-400 hover:text-nuit"
                          >
                            Fermer
                          </button>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[11px] font-bold text-nuit block">
                            Motif d&apos;annulation <span className="text-red-500">*</span>
                          </label>
                          {CANCELLATION_REASONS.map((reason) => (
                            <button
                              key={reason}
                              type="button"
                              onClick={() => {
                                setCancelReason(reason);
                                setCancelError(null);
                              }}
                              className={`w-full text-left px-3 py-2 rounded-xl border text-xs font-semibold ${cancelReason === reason
                                ? "border-red-500 bg-red-50 text-red-700 font-bold"
                                : "border-[#E5E7EB] bg-white text-nuit"
                                }`}
                            >
                              {reason}
                            </button>
                          ))}
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-nuit block mb-1">
                            Notes de précision <span className="text-red-500">*</span>
                          </label>
                          <textarea
                            rows={2}
                            value={cancelNotes}
                            onChange={(e) => {
                              setCancelNotes(e.target.value);
                              setCancelError(null);
                            }}
                            placeholder="Détaillez la raison de l'annulation..."
                            className="w-full p-2.5 bg-white border border-[#E5E7EB] rounded-xl text-xs text-nuit focus:outline-none focus:ring-2 focus:ring-red-400"
                          />
                        </div>

                        {cancelError && (
                          <p className="text-[11px] font-bold text-red-600">
                            {cancelError}
                          </p>
                        )}

                        <button
                          type="button"
                          onClick={() => handleConfirmCancel(order.id)}
                          className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs"
                        >
                          Confirmer l&apos;annulation
                        </button>
                      </div>
                    )}

                    {/* Boutons d'action selon le statut */}
                    {status !== "Livrée" && status !== "Annulée" && (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleAdvanceStatus(order)}
                          className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-2xs transition-all active:scale-[0.99] ${isFinal
                            ? "bg-menthe hover:bg-menthe-600 text-white"
                            : "bg-nuit hover:bg-nuit-800 text-white"
                            }`}
                        >
                          <NextIcon
                            className={`w-4 h-4 shrink-0 ${isFinal ? "text-nuit stroke-[2.5]" : "text-menthe"
                              }`}
                          />
                          <span>{nextLabel}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setCancellingOrderId(isCancelling ? null : order.id);
                            setCancelReason("");
                            setCancelNotes("");
                            setCancelError(null);
                          }}
                          className="py-2.5 px-3 rounded-xl text-xs font-bold border border-red-200 bg-white hover:bg-red-50 text-red-600 flex items-center gap-1 shrink-0"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Annuler</span>
                        </button>
                      </div>
                    )}

                    {/* Validation de réception du cash livreur sur commande Livrée (uniquement si accès finances) */}
                    {status === "Livrée" && canViewFinances && (
                      <div className="pt-2 border-t border-[#F1F5F9] flex items-center justify-between gap-2 flex-wrap text-xs">
                        {isPrepaid ? (
                          <span className="inline-flex items-center gap-1.5 text-nuit font-bold">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Payé Wave / OM (vérifié hors plateforme)</span>
                          </span>
                        ) : order.adminCashVerified ? (
                          <span className="inline-flex items-center gap-1.5 text-menthe-700 font-bold">
                            <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                            <span>
                              Cash livreur reçu &amp; validé ({formatFCFA(order.totalAmount)})
                            </span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateOrder(order.id, { adminCashVerified: true })
                            }
                            className="w-full py-2.5 px-3 rounded-xl bg-menthe hover:bg-menthe-600 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-2xs active:scale-[0.99]"
                          >
                            <Banknote className="w-4 h-4 stroke-[2.5]" />
                            <span>
                              Valider réception cash livreur ({formatFCFA(order.totalAmount)})
                            </span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. ONGLET CATALOGUE & STOCKS (SYNCHRONISÉ VENDEUR)        */}
      {/* ========================================================= */}
      {effectiveTab === "catalogue" && (
        <div className="space-y-4 min-w-0 max-w-full animate-in fade-in duration-150">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold font-display text-nuit">
                Catalogue &amp; Stocks Dakar
              </h2>
              <p className="text-xs text-nuit-400">
                Toute modification de prix ou stock se synchronise en direct côté Vendeur.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddProduct(!showAddProduct)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-menthe hover:bg-menthe-600 text-white text-xs font-extrabold shadow-2xs shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Ajouter</span>
            </button>
          </div>

          {/* Sélecteur de tri global du catalogue (Vendeur, Admin, Super-Admin) */}
          {onChangeCatalogSortMode && (
            <div className="bg-white rounded-2xl p-3 border border-[#E5E7EB] shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-nuit">
                <ArrowUpDown className="w-4 h-4 text-menthe-700 shrink-0" />
                <span>Ordre d&apos;affichage du catalogue :</span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => onChangeCatalogSortMode("alpha")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-colors ${
                    catalogSortMode === "alpha"
                      ? "bg-nuit text-white shadow-2xs"
                      : "bg-[#F5F6F8] text-nuit-500 hover:text-nuit border border-[#E5E7EB]"
                  }`}
                >
                  Alphabétique (A → Z)
                </button>
                <button
                  type="button"
                  onClick={() => onChangeCatalogSortMode("best_sellers")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-colors ${
                    catalogSortMode === "best_sellers"
                      ? "bg-menthe text-white shadow-2xs"
                      : "bg-[#F5F6F8] text-nuit-500 hover:text-nuit border border-[#E5E7EB]"
                  }`}
                >
                  Produits les plus vendus
                </button>
              </div>
            </div>
          )}

          {/* Formulaire d'ajout produit */}
          {showAddProduct && (
            <form
              onSubmit={handleCreateProduct}
              className="bg-white rounded-2xl p-4 sm:p-5 border border-menthe/40 shadow-xs space-y-3 text-xs"
            >
              <h3 className="font-extrabold text-sm text-nuit">
                Nouveau produit catalogue
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-nuit block mb-1">
                    Nom du produit *
                  </label>
                  <input
                    type="text"
                    required
                    value={newProdName}
                    onChange={(e) => setNewProdName(e.target.value)}
                    placeholder="Ex: Baffle Bluetooth Étanchéité IPX7"
                    className="w-full p-2.5 bg-[#F5F6F8] border border-[#E5E7EB] rounded-xl text-xs font-semibold text-nuit"
                  />
                </div>
                <div>
                  <label className="font-bold text-nuit block mb-1">Catégorie</label>
                  <select
                    value={newProdCategory}
                    onChange={(e) =>
                      setNewProdCategory(e.target.value as Product["category"])
                    }
                    className="w-full p-2.5 bg-[#F5F6F8] border border-[#E5E7EB] rounded-xl text-xs font-bold text-nuit"
                  >
                    <option value="Électronique">Électronique</option>
                    <option value="Maison">Maison</option>
                    <option value="Beauté & Bien-être">Beauté &amp; Bien-être</option>
                    <option value="Mode">Mode</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-nuit block mb-1">Description</label>
                <input
                  type="text"
                  value={newProdDesc}
                  onChange={(e) => setNewProdDesc(e.target.value)}
                  placeholder="Caractéristiques principales..."
                  className="w-full p-2.5 bg-[#F5F6F8] border border-[#E5E7EB] rounded-xl text-xs text-nuit"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-bold text-nuit block mb-1">
                    Prix conseillé
                  </label>
                  <input
                    type="number"
                    value={newProdRecommended}
                    onChange={(e) =>
                      setNewProdRecommended(parseInt(e.target.value, 10) || 0)
                    }
                    className="w-full p-2 bg-[#F5F6F8] border border-[#E5E7EB] rounded-xl text-xs font-bold text-nuit"
                  />
                </div>
                <div>
                  <label className="font-bold text-nuit block mb-1">
                    Prix plancher
                  </label>
                  <input
                    type="number"
                    value={newProdFloor}
                    onChange={(e) =>
                      setNewProdFloor(parseInt(e.target.value, 10) || 0)
                    }
                    className="w-full p-2 bg-[#F5F6F8] border border-[#E5E7EB] rounded-xl text-xs font-bold text-nuit"
                  />
                </div>
                <div>
                  <label className="font-bold text-nuit block mb-1">Stock</label>
                  <input
                    type="number"
                    value={newProdStock}
                    onChange={(e) =>
                      setNewProdStock(parseInt(e.target.value, 10) || 0)
                    }
                    className="w-full p-2 bg-[#F5F6F8] border border-[#E5E7EB] rounded-xl text-xs font-bold text-nuit"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="font-bold text-nuit block mb-1">
                    Gain Vendeur Pro (FCFA)
                  </label>
                  <input
                    type="number"
                    value={newProdProGain}
                    onChange={(e) =>
                      setNewProdProGain(parseInt(e.target.value, 10) || 0)
                    }
                    className="w-full p-2 bg-menthe-50/40 border border-menthe/40 rounded-xl text-xs font-bold text-nuit"
                  />
                </div>
                <div>
                  <label className="font-bold text-nuit block mb-1">
                    Gain Vendeur Simple (FCFA)
                  </label>
                  <input
                    type="number"
                    value={newProdSimpleGain}
                    onChange={(e) =>
                      setNewProdSimpleGain(parseInt(e.target.value, 10) || 0)
                    }
                    className="w-full p-2 bg-[#F5F6F8] border border-[#E5E7EB] rounded-xl text-xs font-bold text-nuit"
                  />
                </div>
              </div>

              {/* Section Médias Marketing (synchronisée avec le Kit Marketing Vendeur) */}
              <div className="p-3.5 rounded-xl bg-[#F5F6F8] border border-[#E5E7EB] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-xs text-nuit flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-menthe-700" />
                    <span>Médias Marketing (Kit Vendeur WhatsApp)</span>
                  </span>
                  <span className="text-[10px] font-bold text-menthe-700">
                    3 Photos HD + 1 Vidéo (max 2 min)
                  </span>
                </div>

                {/* 3 Photos HD */}
                <div>
                  <label className="text-[11px] font-bold text-nuit block mb-1.5">
                    3 Photos HD (visuels produit / statut WhatsApp)
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[0, 1, 2].map((idx) => (
                      <div key={idx} className="relative">
                        {newProdPhotos[idx] ? (
                          <div className="aspect-square rounded-xl overflow-hidden border border-menthe bg-white relative">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={newProdPhotos[idx]}
                              alt={`Photo HD ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setNewProdPhotos((prev) => {
                                  const next = [...prev];
                                  next[idx] = "";
                                  return next;
                                })
                              }
                              className="absolute top-1 right-1 w-5 h-5 rounded-full bg-nuit/80 text-white flex items-center justify-center"
                              aria-label={`Supprimer Photo ${idx + 1}`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <label className="aspect-square rounded-xl border border-dashed border-[#CBD5E1] bg-white hover:border-menthe cursor-pointer flex flex-col items-center justify-center gap-1 text-center p-2 transition-colors">
                            <Upload className="w-4 h-4 text-nuit-400" />
                            <span className="text-[10px] font-bold text-nuit">
                              Photo HD {idx + 1}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) =>
                                handlePhotoFileChange(idx, e.target.files?.[0], "new")
                              }
                            />
                          </label>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* 1 Vidéo produit (max 2 min) */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-nuit block">
                    1 Vidéo produit (max 2 min — 200 Mo max)
                  </label>

                  {newProdVideoUrl ? (
                    <div className="rounded-xl border border-menthe bg-white p-2 space-y-2">
                      <div className="relative rounded-lg overflow-hidden bg-black">
                        <video
                          key={newProdVideoUrl}
                          src={newProdVideoUrl}
                          controls
                          playsInline
                          preload="metadata"
                          className="w-full max-h-56 rounded-lg bg-black object-contain"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setNewProdVideoUrl("");
                            setNewProdVideoMime("video/mp4");
                            setNewProdVideoLabel("Vidéo produit (max 2 min)");
                            setNewProdVideoDuration("");
                            setNewProdVideoError(null);
                          }}
                          className="absolute top-2 right-2 w-7 h-7 rounded-full bg-nuit/85 hover:bg-red-600 text-white flex items-center justify-center shadow-md border border-white/25 transition-colors"
                          aria-label="Supprimer la vidéo"
                          title="Supprimer la vidéo"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2 px-1">
                        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-nuit truncate min-w-0">
                          <Film className="w-3.5 h-3.5 text-menthe-700 shrink-0" />
                          <span className="truncate">{newProdVideoLabel}</span>
                          {newProdVideoDuration && (
                            <span className="px-1.5 py-0.5 rounded bg-menthe-50 text-menthe-700 border border-menthe/30 text-[10px] font-bold shrink-0">
                              {newProdVideoDuration}
                            </span>
                          )}
                          {newProdVideoUploading && (
                            <span className="text-[10px] text-nuit-400 shrink-0">
                              Envoi...
                            </span>
                          )}
                        </span>
                        <label className="text-[10px] font-bold text-menthe-700 hover:underline cursor-pointer shrink-0">
                          Remplacer
                          <input
                            type="file"
                            accept="video/*"
                            className="hidden"
                            onChange={(e) => {
                              handleVideoFileChange(e.target.files?.[0], "new");
                              e.target.value = "";
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  ) : (
                    <label className="w-full px-3 py-2.5 rounded-xl border border-dashed border-[#CBD5E1] bg-white hover:border-menthe cursor-pointer flex items-center justify-between gap-2 transition-colors">
                      <span className="flex items-center gap-2 truncate text-[11px] font-semibold text-nuit">
                        <Film className="w-4 h-4 text-menthe-700 shrink-0" />
                        <span className="truncate">
                          Importer une vidéo produit (max 2 min)
                        </span>
                      </span>
                      <span className="text-[10px] font-bold text-menthe-700 shrink-0">
                        Parcourir
                      </span>
                      <input
                        type="file"
                        accept="video/*"
                        className="hidden"
                        onChange={(e) => {
                          handleVideoFileChange(e.target.files?.[0], "new");
                          e.target.value = "";
                        }}
                      />
                    </label>
                  )}

                  {newProdVideoError && (
                    <p className="text-[11px] font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
                      {newProdVideoError}
                    </p>
                  )}
                </div>

                {/* Texte d'accroche / statut WhatsApp */}
                <div>
                  <label className="text-[11px] font-bold text-nuit block mb-1">
                    Texte d&apos;accroche / Statut WhatsApp prêt à copier-coller
                  </label>
                  <textarea
                    rows={3}
                    value={newProdPitchText}
                    onChange={(e) => setNewProdPitchText(e.target.value)}
                    placeholder="🔥 Disponible à Dakar ! Livraison gratuite partout à Dakar, paiement à la réception..."
                    className="w-full p-2.5 bg-white border border-[#E5E7EB] rounded-xl text-xs text-nuit placeholder:text-nuit-400 focus:outline-none focus:ring-2 focus:ring-menthe"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddProduct(false)}
                  className="px-3.5 py-2 rounded-xl border border-[#E5E7EB] text-nuit font-bold"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={newProdVideoUploading}
                  className="px-4 py-2 rounded-xl bg-nuit text-white font-bold disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {newProdVideoUploading ? "Téléversement vidéo..." : "Enregistrer le produit"}
                </button>
              </div>
            </form>
          )}

          {/* Liste compacte des produits (clic -> fiche complète) */}
          <div className="space-y-2.5 min-w-0 max-w-full">
            {products.map((prod) => {
              const isEditing = editingProdId === prod.id;
              const isOutOfStock = prod.status === "rupture" || prod.stockCount <= 0;
              const profileSrc =
                prod.profilePhoto ||
                prod.photos?.[0] ||
                prod.photos?.[1] ||
                prod.photos?.[2];

              if (!isEditing) {
                return (
                  <div
                    key={prod.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setAdminDetailProdId(prod.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setAdminDetailProdId(prod.id);
                      }
                    }}
                    className="bg-white rounded-2xl p-3 sm:p-3.5 border border-[#E5E7EB] shadow-2xs hover:border-menthe/70 hover:shadow-xs transition-all cursor-pointer flex items-center gap-3 min-w-0 max-w-full"
                  >
                    {profileSrc ? (
                      <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl border border-[#E5E7EB] overflow-hidden shrink-0 bg-[#F5F6F8]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={profileSrc}
                          alt={prod.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl border border-[#E5E7EB] bg-[#F5F6F8] text-nuit-400 flex items-center justify-center shrink-0">
                        <ImageIcon className="w-6 h-6 text-menthe-700" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="text-sm font-extrabold text-nuit leading-snug line-clamp-2 break-words">
                          {prod.name}
                        </h3>
                        {prod.isActive === false && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#F1F5F9] text-nuit-500 border border-[#CBD5E1] shrink-0">
                            Masqué
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs">
                        <span className="font-extrabold text-menthe-700 font-display whitespace-nowrap">
                          Gain : +{formatFCFA(prod.proGain ?? prod.commission)}
                        </span>
                        <span className="text-nuit-500 font-semibold whitespace-nowrap">
                          Conseillé : {formatFCFA(prod.recommendedPrice)}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isOutOfStock ? (
                        <span className="inline-flex items-center px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-[#F1F5F9] text-nuit-400 border border-[#E5E7EB]">
                          Rupture
                        </span>
                      ) : onOrderProduct ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOrderProduct(prod);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-extrabold bg-menthe hover:bg-menthe-600 text-white shadow-2xs transition-all active:scale-95 whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5 stroke-[3]" />
                          <span>Commander</span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={prod.id}
                  className="bg-white rounded-2xl p-4 border border-[#E5E7EB] shadow-2xs space-y-3 min-w-0 max-w-full overflow-hidden"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      {profileSrc ? (
                        <div className="w-14 h-14 rounded-2xl border border-[#E5E7EB] overflow-hidden shrink-0 bg-[#F5F6F8]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={profileSrc}
                            alt={prod.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="w-14 h-14 rounded-2xl border border-[#E5E7EB] bg-[#F5F6F8] text-nuit-400 flex items-center justify-center shrink-0">
                          <ImageIcon className="w-6 h-6 text-menthe-700" />
                        </div>
                      )}

                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase text-nuit-400">
                          {prod.category}
                        </span>
                        <h3 className="text-sm font-extrabold text-nuit leading-tight">
                          {prod.name}
                        </h3>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {prod.isActive === false && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#F1F5F9] text-nuit-500 border border-[#CBD5E1]">
                          Masqué
                        </span>
                      )}
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${prod.stockCount > 0
                          ? "bg-menthe-50 text-menthe-700 border border-menthe/30"
                          : "bg-red-50 text-red-600 border border-red-200"
                          }`}
                      >
                        {prod.stockCount > 0
                          ? `Stock : ${prod.stockCount}`
                          : "Rupture"}
                      </span>
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="p-3 rounded-xl bg-[#F5F6F8] border border-[#E5E7EB] space-y-3 text-xs">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] font-bold text-nuit-500 block mb-1">
                            Nom du produit (titre) *
                          </label>
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            placeholder="Nom du produit..."
                            className="w-full p-2 bg-white border border-[#E5E7EB] rounded-lg text-base sm:text-xs font-bold text-nuit focus:outline-none focus:ring-2 focus:ring-menthe"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-nuit-500 block mb-1">
                            Catégorie
                          </label>
                          <select
                            value={editCategory}
                            onChange={(e) =>
                              setEditCategory(e.target.value as Product["category"])
                            }
                            className="w-full p-2 bg-white border border-[#E5E7EB] rounded-lg text-base sm:text-xs font-bold text-nuit focus:outline-none focus:ring-2 focus:ring-menthe"
                          >
                            <option value="Électronique">Électronique</option>
                            <option value="Maison">Maison</option>
                            <option value="Beauté & Bien-être">Beauté &amp; Bien-être</option>
                            <option value="Mode">Mode</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-nuit-500 block mb-1">
                          Description du produit
                        </label>
                        <textarea
                          rows={2}
                          value={editDescription}
                          onChange={(e) => setEditDescription(e.target.value)}
                          placeholder="Caractéristiques principales..."
                          className="w-full p-2 bg-white border border-[#E5E7EB] rounded-lg text-base sm:text-xs text-nuit focus:outline-none focus:ring-2 focus:ring-menthe"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="text-[10px] font-bold text-nuit-500 block mb-1">
                            Prix conseillé
                          </label>
                          <input
                            type="number"
                            value={editRecommended}
                            onChange={(e) =>
                              setEditRecommended(parseInt(e.target.value, 10) || 0)
                            }
                            className="w-full p-2 bg-white border border-[#E5E7EB] rounded-lg font-bold text-nuit"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-nuit-500 block mb-1">
                            Prix plancher
                          </label>
                          <input
                            type="number"
                            value={editFloor}
                            onChange={(e) =>
                              setEditFloor(parseInt(e.target.value, 10) || 0)
                            }
                            className="w-full p-2 bg-white border border-[#E5E7EB] rounded-lg font-bold text-nuit"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-nuit-500 block mb-1">
                            Stock
                          </label>
                          <input
                            type="number"
                            value={editStock}
                            onChange={(e) =>
                              setEditStock(parseInt(e.target.value, 10) || 0)
                            }
                            className="w-full p-2 bg-white border border-[#E5E7EB] rounded-lg font-bold text-nuit"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] font-bold text-menthe-700 block mb-1">
                            Gain Vendeur Pro (FCFA)
                          </label>
                          <input
                            type="number"
                            value={editProGain}
                            onChange={(e) =>
                              setEditProGain(parseInt(e.target.value, 10) || 0)
                            }
                            className="w-full p-2 bg-white border border-menthe/40 rounded-lg font-bold text-nuit"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-nuit-500 block mb-1">
                            Gain Vendeur Simple (FCFA)
                          </label>
                          <input
                            type="number"
                            value={editSimpleGain}
                            onChange={(e) =>
                              setEditSimpleGain(parseInt(e.target.value, 10) || 0)
                            }
                            className="w-full p-2 bg-white border border-[#E5E7EB] rounded-lg font-bold text-nuit"
                          />
                        </div>
                      </div>

                      {/* Édition Médias Marketing (3 Photos HD + 1 Vidéo produit max 2 min + Texte WhatsApp) */}
                      <div className="pt-2 border-t border-[#E5E7EB] space-y-2.5">
                        <span className="text-[11px] font-extrabold text-nuit flex items-center gap-1.5">
                          <ImageIcon className="w-3.5 h-3.5 text-menthe-700" />
                          <span>Médias Marketing (3 Photos HD, Vidéo max 2 min &amp; Texte)</span>
                        </span>

                        <div className="grid grid-cols-3 gap-2">
                          {[0, 1, 2].map((idx) => (
                            <div key={idx} className="relative">
                              {editPhotos[idx] ? (
                                <div className="aspect-square rounded-lg overflow-hidden border border-menthe bg-white relative">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={editPhotos[idx]}
                                    alt={`Photo HD ${idx + 1}`}
                                    className="w-full h-full object-cover"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEditPhotos((prev) => {
                                        const next = [...prev];
                                        next[idx] = "";
                                        return next;
                                      })
                                    }
                                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-nuit/80 text-white flex items-center justify-center"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              ) : (
                                <label className="aspect-square rounded-lg border border-dashed border-[#CBD5E1] bg-white hover:border-menthe cursor-pointer flex flex-col items-center justify-center gap-0.5 text-center p-1.5">
                                  <Upload className="w-3.5 h-3.5 text-nuit-400" />
                                  <span className="text-[9px] font-bold text-nuit">
                                    Photo HD {idx + 1}
                                  </span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                      handlePhotoFileChange(
                                        idx,
                                        e.target.files?.[0],
                                        "edit"
                                      );
                                      e.target.value = "";
                                    }}
                                  />
                                </label>
                              )}
                            </div>
                          ))}
                        </div>

                        <div className="space-y-1.5">
                          {editVideoUrl ? (
                            <div className="rounded-lg border border-menthe bg-white p-2 space-y-2">
                              <div className="relative rounded-lg overflow-hidden bg-black">
                                <video
                                  key={editVideoUrl}
                                  src={editVideoUrl}
                                  controls
                                  playsInline
                                  preload="metadata"
                                  className="w-full max-h-56 rounded-lg bg-black object-contain"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditVideoUrl("");
                                    setEditVideoMime("video/mp4");
                                    setEditVideoLabel("Vidéo produit (max 2 min)");
                                    setEditVideoDuration("");
                                    setEditVideoError(null);
                                  }}
                                  className="absolute top-2 right-2 w-7 h-7 rounded-full bg-nuit/85 hover:bg-red-600 text-white flex items-center justify-center shadow-md border border-white/25 transition-colors"
                                  aria-label="Supprimer la vidéo"
                                  title="Supprimer la vidéo"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <div className="flex items-center justify-between gap-2 px-1">
                                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-nuit truncate min-w-0">
                                  <Film className="w-3.5 h-3.5 text-menthe-700 shrink-0" />
                                  <span className="truncate">{editVideoLabel || "Vidéo produit"}</span>
                                  {editVideoDuration && (
                                    <span className="px-1.5 py-0.5 rounded bg-menthe-50 text-menthe-700 border border-menthe/30 text-[10px] font-bold shrink-0">
                                      {editVideoDuration}
                                    </span>
                                  )}
                                  {editVideoUploading && (
                                    <span className="text-[10px] text-nuit-400 shrink-0">
                                      Envoi...
                                    </span>
                                  )}
                                </span>
                                <label className="text-[10px] font-bold text-menthe-700 hover:underline cursor-pointer shrink-0">
                                  Remplacer
                                  <input
                                    type="file"
                                    accept="video/*"
                                    className="hidden"
                                    onChange={(e) => {
                                      handleVideoFileChange(e.target.files?.[0], "edit");
                                      e.target.value = "";
                                    }}
                                  />
                                </label>
                              </div>
                            </div>
                          ) : (
                            <label className="w-full px-3 py-2 rounded-lg border border-dashed border-[#CBD5E1] bg-white hover:border-menthe cursor-pointer flex items-center justify-between gap-2">
                              <span className="flex items-center gap-2 truncate text-[11px] font-semibold text-nuit">
                                <Film className="w-3.5 h-3.5 text-menthe-700 shrink-0" />
                                <span className="truncate">
                                  Importer une vidéo produit (max 2 min)
                                </span>
                              </span>
                              <span className="text-[10px] font-bold text-menthe-700 shrink-0">
                                Max 2 min • 200 Mo max
                              </span>
                              <input
                                type="file"
                                accept="video/*"
                                className="hidden"
                                onChange={(e) => {
                                  handleVideoFileChange(e.target.files?.[0], "edit");
                                  e.target.value = "";
                                }}
                              />
                            </label>
                          )}

                          {editVideoError && (
                            <p className="text-[11px] font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
                              {editVideoError}
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-nuit-500 block mb-1">
                            Texte d&apos;accroche / Statut WhatsApp
                          </label>
                          <textarea
                            rows={2}
                            value={editPitchText}
                            onChange={(e) => setEditPitchText(e.target.value)}
                            className="w-full p-2 bg-white border border-[#E5E7EB] rounded-lg text-xs text-nuit focus:outline-none focus:ring-2 focus:ring-menthe"
                          />
                        </div>
                      </div>

                      {editSaveError && (
                        <p className="text-[11px] font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
                          {editSaveError}
                        </p>
                      )}

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          disabled={editSaving}
                          onClick={resetEditProductState}
                          className="px-3 py-1.5 rounded-lg border border-[#E5E7EB] bg-white font-bold text-nuit disabled:opacity-60"
                        >
                          Annuler
                        </button>
                        <button
                          type="button"
                          disabled={editVideoUploading || editSaving}
                          onClick={() => void saveEditProduct(prod.id)}
                          className="px-3.5 py-1.5 rounded-lg bg-menthe text-white font-extrabold disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                          {editVideoUploading
                            ? "Téléversement vidéo..."
                            : editSaving
                            ? "Enregistrement..."
                            : "Enregistrer"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="bg-[#F5F6F8] rounded-xl p-3 border border-[#F1F5F9] grid grid-cols-3 gap-2 text-center">
                        <div>
                          <span className="text-[10px] text-nuit-400 block">
                            Prix conseillé
                          </span>
                          <span className="text-xs sm:text-sm font-extrabold text-nuit font-display">
                            {formatFCFA(prod.recommendedPrice)}
                          </span>
                        </div>
                        <div className="border-x border-[#E2E8F0]">
                          <span className="text-[10px] text-nuit-400 block">
                            Gain Pro / Simple
                          </span>
                          <span className="text-xs sm:text-sm font-extrabold text-menthe-700 font-display block">
                            +{formatFCFA(prod.proGain ?? prod.commission)}
                          </span>
                          <span className="text-[10px] text-nuit-500 font-semibold block">
                            Simple : +{formatFCFA(prod.simpleGain ?? Math.max(500, prod.commission - 1000))}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-nuit-400 block">
                            Prix plancher
                          </span>
                          <span className="text-xs sm:text-sm font-extrabold text-nuit font-display">
                            {formatFCFA(prod.floorPrice)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap text-[10px] font-semibold text-nuit-500">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F5F6F8] border border-[#E5E7EB]">
                          <ImageIcon className="w-3 h-3 text-menthe-700" />
                          {(prod.photos?.filter(Boolean).length || prod.photosCount || 3)} Photos HD
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F5F6F8] border border-[#E5E7EB]">
                          <Film className="w-3 h-3 text-nuit" />
                          {prod.videoUrl
                            ? prod.videoDuration
                              ? `Vidéo (${prod.videoDuration})`
                              : "Vidéo produit"
                            : "Vidéo (max 2 min)"}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-menthe-50 text-menthe-700 border border-menthe/30">
                          Texte WhatsApp prêt ✓
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 min-w-0 max-w-full">
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => adjustStock(prod, -1)}
                            className="w-8 h-8 rounded-lg border border-[#E5E7EB] bg-[#F5F6F8] hover:bg-white text-nuit flex items-center justify-center"
                            aria-label="Diminuer le stock"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-extrabold text-nuit min-w-[56px] text-center">
                            {prod.stockCount} en stock
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustStock(prod, 1)}
                            className="w-8 h-8 rounded-lg border border-[#E5E7EB] bg-[#F5F6F8] hover:bg-white text-nuit flex items-center justify-center"
                            aria-label="Augmenter le stock"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 min-w-0 max-w-full">
                          <button
                            type="button"
                            onClick={() => startEditProduct(prod)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F5F6F8] text-xs font-bold text-nuit shrink-0"
                          >
                            <Pencil className="w-3.5 h-3.5 shrink-0" />
                            <span>Modifier</span>
                          </button>

                          {prod.isActive === false ? (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateProduct(prod.id, { isActive: true })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-menthe-50 border border-menthe/40 text-xs font-bold text-menthe-700 hover:bg-menthe/20 shrink-0"
                            >
                              <Eye className="w-3.5 h-3.5 shrink-0" />
                              <span>Réactiver</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteProdId(null);
                                setConfirmHideProdId(
                                  confirmHideProdId === prod.id ? null : prod.id
                                );
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-menthe/30 bg-white hover:bg-menthe-50 text-xs font-bold text-menthe-700 shrink-0"
                            >
                              <EyeOff className="w-3.5 h-3.5 shrink-0" />
                              <span>Masquer</span>
                            </button>
                          )}

                          {onDeleteProduct && (
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmHideProdId(null);
                                setConfirmDeleteProdId(
                                  confirmDeleteProdId === prod.id ? null : prod.id
                                );
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-red-200 bg-white hover:bg-red-50 text-xs font-bold text-red-600 shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5 shrink-0" />
                              <span>Supprimer</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {confirmDeleteProdId === prod.id && onDeleteProduct && (
                        <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                          <span className="text-red-800 font-semibold">
                            Supprimer définitivement « {prod.name} » du catalogue ? L&apos;historique des anciennes commandes reste intact.
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteProdId(null)}
                              className="px-2.5 py-1 rounded-lg bg-white border border-[#E5E7EB] text-nuit font-bold"
                            >
                              Annuler
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteProduct(prod.id);
                                setConfirmDeleteProdId(null);
                              }}
                              className="px-3 py-1 rounded-lg bg-red-600 text-white font-extrabold"
                            >
                              Supprimer
                            </button>
                          </div>
                        </div>
                      )}

                      {confirmHideProdId === prod.id && (
                        <div className="p-3 rounded-xl bg-red-50/70 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                          <span className="text-red-800 font-semibold">
                            Désactiver et masquer ce produit du catalogue vendeur ? L&apos;historique des commandes est conservé.
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setConfirmHideProdId(null)}
                              className="px-2.5 py-1 rounded-lg bg-white border border-[#E5E7EB] text-nuit font-bold"
                            >
                              Annuler
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateProduct(prod.id, { isActive: false });
                                setConfirmHideProdId(null);
                              }}
                              className="px-3 py-1 rounded-lg bg-red-600 text-white font-extrabold"
                            >
                              Confirmer
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>

          {/* Fiche produit complète au clic (Admin / Super-Admin) */}
          {adminDetailProd && (() => {
            const isOutOfStock =
              adminDetailProd.status === "rupture" || adminDetailProd.stockCount <= 0;
            const profileSrc =
              adminDetailProd.profilePhoto ||
              adminDetailProd.photos?.[0] ||
              adminDetailProd.photos?.[1] ||
              adminDetailProd.photos?.[2];

            return (
              <div
                className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-nuit/75 backdrop-blur-sm animate-in fade-in duration-150"
                onClick={() => setAdminDetailProdId(null)}
              >
                <div
                  className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#E5E7EB] overflow-hidden flex flex-col max-h-[90vh] animate-in slide-in-from-bottom duration-200"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="p-4 sm:p-5 pb-3 bg-white flex items-start justify-between gap-3 border-b border-[#F1F5F9]">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap mb-1">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-nuit-500 bg-[#F5F6F8] px-2 py-0.5 rounded border border-[#E5E7EB]">
                          {adminDetailProd.category}
                        </span>
                        {adminDetailProd.isActive === false && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#F1F5F9] text-nuit-500 border border-[#CBD5E1]">
                            Masqué
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            adminDetailProd.stockCount > 0
                              ? "bg-menthe-50 text-menthe-700 border border-menthe/30"
                              : "bg-red-50 text-red-600 border border-red-200"
                          }`}
                        >
                          {adminDetailProd.stockCount > 0
                            ? `Stock : ${adminDetailProd.stockCount}`
                            : "Rupture"}
                        </span>
                      </div>
                      <h3 className="text-base sm:text-lg font-extrabold font-display text-nuit leading-snug break-words">
                        {adminDetailProd.name}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => setAdminDetailProdId(null)}
                      className="w-9 h-9 rounded-full bg-[#F5F6F8] hover:bg-[#E5E7EB] text-nuit flex items-center justify-center shrink-0 transition-colors"
                      aria-label="Fermer la fiche produit"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="p-4 sm:p-5 space-y-4 overflow-y-auto text-xs text-nuit">
                    <div className="flex items-start gap-3.5">
                      {profileSrc ? (
                        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border border-[#E5E7EB] overflow-hidden shrink-0 bg-[#F5F6F8]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={profileSrc}
                            alt={adminDetailProd.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border border-[#E5E7EB] bg-[#F5F6F8] flex items-center justify-center shrink-0">
                          <ImageIcon className="w-7 h-7 text-menthe-700" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <span className="text-[11px] font-bold text-nuit-400 uppercase tracking-wider block mb-1">
                          Description
                        </span>
                        <p className="text-xs sm:text-sm text-nuit-600 leading-relaxed whitespace-pre-line">
                          {adminDetailProd.description || "Aucune description renseignée."}
                        </p>
                      </div>
                    </div>

                    <div className="bg-[#F5F6F8] rounded-xl p-3 border border-[#F1F5F9] grid grid-cols-3 gap-2 text-center">
                      <div>
                        <span className="text-[10px] text-nuit-400 block">
                          Prix conseillé
                        </span>
                        <span className="text-xs sm:text-sm font-extrabold text-nuit font-display">
                          {formatFCFA(adminDetailProd.recommendedPrice)}
                        </span>
                      </div>
                      <div className="border-x border-[#E2E8F0]">
                        <span className="text-[10px] text-nuit-400 block">
                          Gain Pro / Simple
                        </span>
                        <span className="text-xs sm:text-sm font-extrabold text-menthe-700 font-display block">
                          +{formatFCFA(adminDetailProd.proGain ?? adminDetailProd.commission)}
                        </span>
                        <span className="text-[10px] text-nuit-500 font-semibold block">
                          Simple : +
                          {formatFCFA(
                            adminDetailProd.simpleGain ??
                              Math.max(500, adminDetailProd.commission - 1000)
                          )}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-nuit-400 block">
                          Prix plancher
                        </span>
                        <span className="text-xs sm:text-sm font-extrabold text-nuit font-display">
                          {formatFCFA(adminDetailProd.floorPrice)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap text-[10px] font-semibold text-nuit-500">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F5F6F8] border border-[#E5E7EB]">
                        <ImageIcon className="w-3 h-3 text-menthe-700" />
                        {adminDetailProd.photos?.filter(Boolean).length ||
                          adminDetailProd.photosCount ||
                          3}{" "}
                        Photos HD
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F5F6F8] border border-[#E5E7EB]">
                        <Film className="w-3 h-3 text-nuit" />
                        {adminDetailProd.videoUrl
                          ? adminDetailProd.videoDuration
                            ? `Vidéo (${adminDetailProd.videoDuration})`
                            : "Vidéo produit"
                          : "Vidéo (max 2 min)"}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-menthe-50 text-menthe-700 border border-menthe/30">
                        Texte WhatsApp prêt ✓
                      </span>
                    </div>

                    {/* Contrôle stock & actions Admin */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#F1F5F9]">
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => adjustStock(adminDetailProd, -1)}
                          className="w-8 h-8 rounded-lg border border-[#E5E7EB] bg-[#F5F6F8] hover:bg-white text-nuit flex items-center justify-center"
                          aria-label="Diminuer le stock"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-extrabold text-nuit min-w-[64px] text-center">
                          {adminDetailProd.stockCount} en stock
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustStock(adminDetailProd, 1)}
                          className="w-8 h-8 rounded-lg border border-[#E5E7EB] bg-[#F5F6F8] hover:bg-white text-nuit flex items-center justify-center"
                          aria-label="Augmenter le stock"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setAdminDetailProdId(null);
                            startEditProduct(adminDetailProd);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F5F6F8] text-xs font-bold text-nuit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Modifier</span>
                        </button>

                        {adminDetailProd.isActive === false ? (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateProduct(adminDetailProd.id, { isActive: true })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-menthe-50 border border-menthe/40 text-xs font-bold text-menthe-700 hover:bg-menthe/20"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Réactiver</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteProdId(null);
                              setConfirmHideProdId(
                                confirmHideProdId === adminDetailProd.id
                                  ? null
                                  : adminDetailProd.id
                              );
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-menthe/30 bg-white hover:bg-menthe-50 text-xs font-bold text-menthe-700"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Masquer</span>
                          </button>
                        )}

                        {onDeleteProduct && (
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmHideProdId(null);
                              setConfirmDeleteProdId(
                                confirmDeleteProdId === adminDetailProd.id
                                  ? null
                                  : adminDetailProd.id
                              );
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-red-200 bg-white hover:bg-red-50 text-xs font-bold text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Supprimer</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {confirmDeleteProdId === adminDetailProd.id && onDeleteProduct && (
                      <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        <span className="text-red-800 font-semibold">
                          Supprimer définitivement « {adminDetailProd.name} » du catalogue ?
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteProdId(null)}
                            className="px-2.5 py-1 rounded-lg bg-white border border-[#E5E7EB] text-nuit font-bold"
                          >
                            Annuler
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteProduct(adminDetailProd.id);
                              setConfirmDeleteProdId(null);
                              setAdminDetailProdId(null);
                            }}
                            className="px-3 py-1 rounded-lg bg-red-600 text-white font-extrabold"
                          >
                            Supprimer
                          </button>
                        </div>
                      </div>
                    )}

                    {confirmHideProdId === adminDetailProd.id && (
                      <div className="p-3 rounded-xl bg-red-50/70 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        <span className="text-red-800 font-semibold">
                          Désactiver et masquer ce produit du catalogue vendeur ?
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setConfirmHideProdId(null)}
                            className="px-2.5 py-1 rounded-lg bg-white border border-[#E5E7EB] text-nuit font-bold"
                          >
                            Annuler
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateProduct(adminDetailProd.id, { isActive: false });
                              setConfirmHideProdId(null);
                            }}
                            className="px-3 py-1 rounded-lg bg-red-600 text-white font-extrabold"
                          >
                            Confirmer
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Boutons Médias Marketing + Commander en pied de modale */}
                  <div className="p-4 sm:p-5 pt-3 bg-white border-t border-[#F1F5F9] grid grid-cols-2 gap-2.5">
                    {onOpenMarketingKit && (
                      <button
                        type="button"
                        onClick={() => {
                          setAdminDetailProdId(null);
                          onOpenMarketingKit(adminDetailProd);
                        }}
                        className="flex items-center justify-center gap-1.5 py-3 px-3 rounded-xl text-xs font-bold bg-white hover:bg-[#F5F6F8] text-nuit border border-[#E5E7EB] shadow-2xs transition-all active:scale-95"
                      >
                        <ImageIcon className="w-4 h-4 text-nuit-500" />
                        <span>Médias Marketing</span>
                      </button>
                    )}
                    {isOutOfStock ? (
                      <button
                        type="button"
                        disabled
                        className="py-3 px-3 rounded-xl text-xs font-semibold bg-[#F1F5F9] text-nuit-400 cursor-not-allowed text-center"
                      >
                        Indisponible
                      </button>
                    ) : onOrderProduct ? (
                      <button
                        type="button"
                        onClick={() => {
                          setAdminDetailProdId(null);
                          onOrderProduct(adminDetailProd);
                        }}
                        className="flex items-center justify-center gap-1.5 py-3 px-3 rounded-xl text-xs font-extrabold bg-menthe hover:bg-menthe-600 text-white shadow-2xs transition-all active:scale-95"
                      >
                        <Plus className="w-4 h-4 stroke-[3]" />
                        <span>+ Commander</span>
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. ONGLET VERSEMENTS VENDEURS (WAVE / OM MANUEL)          */}
      {/* ========================================================= */}
      {effectiveTab === "versements" && canManagePayouts && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold font-display text-nuit">
                Versements Vendeurs (Wave / Orange Money)
              </h2>
              <p className="text-xs text-nuit-400">
                Virements effectués manuellement hors plateforme par Lukao puis marqués comme versés.
              </p>
            </div>
            {isSuperAdmin && (
              <button
                type="button"
                disabled={telegramTesting}
                onClick={() => void handleTestTelegram()}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F4F1EE] hover:bg-[#EAE5DF] border border-[#E6E1DB] text-nuit text-xs font-extrabold transition-colors shrink-0 disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5 text-menthe" />
                <span>{telegramTesting ? "Envoi test..." : "Tester Telegram"}</span>
              </button>
            )}
          </div>

          {telegramTestFeedback && (
            <div
              className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
                telegramTestFeedback.ok
                  ? "bg-[#F4F1EE] border-[#E6E1DB] text-nuit"
                  : "bg-red-50 border-red-200 text-red-700"
              }`}
            >
              {telegramTestFeedback.ok ? (
                <CheckCircle2 className="w-4 h-4 text-nuit shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              )}
              <span>{telegramTestFeedback.msg}</span>
            </div>
          )}

          {payoutFeedback && (
            <div className="p-3.5 rounded-2xl bg-menthe-50 border border-menthe/40 text-nuit text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-menthe-700 shrink-0" />
              <span>{payoutFeedback}</span>
            </div>
          )}

          {/* Carte sombre synthèse */}
          <div className="bg-nuit text-white rounded-3xl p-5 shadow-md">
            <span className="text-xs text-nuit-300 block">
              Total gains vendeurs « À payer »
            </span>
            <div className="text-3xl font-extrabold font-display text-menthe mt-1">
              {formatFCFA(totalVendorsPayable)}
            </div>
            <div className="mt-4 pt-4 border-t border-white/15 flex items-center justify-between text-xs">
              <span className="text-nuit-300">Déjà versé (historique)</span>
              <span className="font-extrabold font-display text-white text-sm">
                {formatFCFA(totalAlreadyPaid)}
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-nuit-50/80 border border-nuit-200 flex items-start gap-2.5 text-xs text-nuit">
            <Info className="w-4 h-4 text-nuit shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Effectuez le transfert manuellement depuis le compte Wave / Orange Money de Lukao, puis cliquez sur <strong>« Marquer comme versé »</strong> pour horodater le règlement en <strong>jour/mois/année</strong>.
            </p>
          </div>

          {/* Liste dynamique des vendeurs à payer */}
          <div className="space-y-3">
            <h3 className="text-sm font-extrabold font-display text-nuit">
              Gains « À payer » par vendeur
            </h3>

            {vendorPayableList.length === 0 ? (
              <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB] text-center text-xs text-nuit-400">
                Aucun gain vendeur à payer pour le moment (0 FCFA).
              </div>
            ) : (
              vendorPayableList.map((vp) => {
                const memberInfo = team.find(
                  (m) => m.name.toLowerCase() === vp.vendorName.toLowerCase()
                );
                return (
                  <div
                    key={vp.vendorName}
                    className="bg-white rounded-2xl p-4 border border-[#E5E7EB] shadow-2xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-extrabold text-sm text-nuit">
                          {vp.vendorName}
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-xs">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-nuit-50 text-[#1A1D21] border border-nuit-200 font-bold text-[10px]">
                            Wave / Orange Money
                          </span>
                          {memberInfo?.phone && (
                            <span className="font-semibold text-nuit-500">
                              {memberInfo.phone}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-bold uppercase text-nuit-400 block">
                          À payer
                        </span>
                        <span className="text-base font-extrabold font-display text-menthe-700">
                          {formatFCFA(vp.amount)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleMarkVendorPaid(vp.vendorName, vp.orders, vp.amount)
                      }
                      className="w-full py-2.5 px-4 rounded-xl bg-menthe hover:bg-menthe-600 text-white font-extrabold text-xs shadow-2xs transition-all active:scale-[0.99]"
                    >
                      Marquer comme versé ({formatFCFA(vp.amount)})
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Historique des versements effectués (synchronisé Supabase) */}
          <div className="space-y-2.5 pt-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold font-display text-nuit">
                Historique des versements effectués
              </h3>
              <button
                type="button"
                onClick={() => {
                  setPayoutSearchQuery("");
                  setShowAllPayoutsModal(true);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F4F1EE] hover:bg-[#EAE5DF] border border-[#E6E1DB] text-nuit text-xs font-extrabold transition-colors shrink-0"
              >
                <span>Voir plus</span>
                {syncedPayoutHistory.length > 0 && (
                  <span className="text-[10px] font-bold text-nuit-500">
                    ({syncedPayoutHistory.length})
                  </span>
                )}
              </button>
            </div>

            {syncedPayoutHistory.length === 0 ? (
              <div className="bg-white rounded-2xl p-5 border border-[#E5E7EB] text-center text-xs text-nuit-400">
                Aucun versement enregistré pour le moment.
              </div>
            ) : (
              syncedPayoutHistory.slice(0, 3).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPayoutId(p.id)}
                  className="w-full text-left bg-white hover:bg-[#FAF9F7] rounded-2xl p-4 border border-[#E5E7EB] hover:border-nuit/35 shadow-2xs flex items-center justify-between gap-3 cursor-pointer transition-all group"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-xs sm:text-sm text-nuit group-hover:underline">
                        {p.vendorName}
                      </span>
                      <span className="text-[11px] text-nuit-400 font-medium">
                        • {formatDateTimeSN(p.paidAt)}
                      </span>
                    </div>
                    <p className="text-[11px] text-nuit-500 mt-1 truncate">
                      {p.orderIds.length === 1
                        ? `Commande ${p.orderIds[0]}`
                        : `${p.orderIds.length} commandes réglées : ${p.orderIds.join(", ")}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right">
                      <div className="font-extrabold text-sm font-display text-nuit tabular-nums">
                        {formatFCFA(p.amount)}
                      </div>
                      <span className="inline-block text-[10px] font-bold text-nuit bg-[#F4F1EE] px-2 py-0.5 rounded-full border border-[#E6E1DB] mt-0.5">
                        Versé
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-nuit-400 group-hover:text-nuit group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Modale Portal verrouillée : Historique complet des versements + Recherche instantanée */}
          {showAllPayoutsModal &&
            typeof document !== "undefined" &&
            createPortal(
              <div
                className="fixed inset-0 z-[100] bg-nuit/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
                onClick={() => setShowAllPayoutsModal(false)}
              >
                <div
                  className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#E5E7EB] flex flex-col max-h-[88vh] overflow-hidden"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* En-tête fixe */}
                  <div className="p-4 sm:p-5 bg-nuit text-white flex items-center justify-between gap-3 shrink-0">
                    <div className="min-w-0">
                      <h3 className="text-sm sm:text-base font-extrabold font-display leading-tight">
                        Historique complet des versements
                      </h3>
                      <p className="text-[11px] text-white/75 mt-0.5">
                        {syncedPayoutHistory.length} versement{syncedPayoutHistory.length > 1 ? "s" : ""} • Total versé :{" "}
                        <strong className="text-white">{formatFCFA(totalAlreadyPaid)}</strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAllPayoutsModal(false)}
                      aria-label="Fermer l'historique des versements"
                      className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Barre de recherche fixe (16px anti-zoom) */}
                  <div className="p-3.5 sm:p-4 bg-[#F8F7F6] border-b border-[#E5E7EB] shrink-0">
                    <div className="relative">
                      <Search className="w-4 h-4 text-nuit-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={payoutSearchQuery}
                        onChange={(e) => setPayoutSearchQuery(e.target.value)}
                        placeholder="Rechercher par vendeur ou n° de commande..."
                        className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white border border-[#E5E7EB] text-base font-medium text-nuit placeholder:text-nuit-400 focus:outline-none focus:ring-2 focus:ring-menthe"
                      />
                      {payoutSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setPayoutSearchQuery("")}
                          aria-label="Effacer la recherche"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-nuit-400 hover:text-nuit"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Liste scrollable isolée */}
                  <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 sm:p-4 space-y-2.5 bg-[#F8F7F6]">
                    {filteredModalPayouts.length === 0 ? (
                      <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB] text-center text-xs text-nuit-400">
                        {payoutSearchQuery.trim()
                          ? `Aucun versement trouvé pour « ${payoutSearchQuery.trim()} ».`
                          : "Aucun versement enregistré pour le moment."}
                      </div>
                    ) : (
                      filteredModalPayouts.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setSelectedPayoutId(p.id)}
                          className="w-full text-left bg-white hover:bg-[#FAF9F7] rounded-2xl p-4 border border-[#E5E7EB] hover:border-nuit/35 shadow-2xs flex items-center justify-between gap-3 cursor-pointer transition-all group"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-extrabold text-xs sm:text-sm text-nuit group-hover:underline">
                                {p.vendorName}
                              </span>
                              <span className="text-[11px] text-nuit-400 font-medium">
                                • {formatDateTimeSN(p.paidAt)}
                              </span>
                            </div>
                            <p className="text-[11px] text-nuit-500 mt-1 break-words">
                              {p.orderIds.length === 1
                                ? `Commande ${p.orderIds[0]}`
                                : `${p.orderIds.length} commandes réglées : ${p.orderIds.join(", ")}`}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <div className="text-right">
                              <div className="font-extrabold text-sm font-display text-nuit tabular-nums">
                                {formatFCFA(p.amount)}
                              </div>
                              <span className="inline-block text-[10px] font-bold text-nuit bg-[#F4F1EE] px-2 py-0.5 rounded-full border border-[#E6E1DB] mt-0.5">
                                Versé
                              </span>
                            </div>
                            <ChevronRight className="w-4 h-4 text-nuit-400 group-hover:text-nuit group-hover:translate-x-0.5 transition-all shrink-0" />
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>,
              document.body
            )}

          {/* Modale Portal dédiée : Commandes traitées & livrées incluses dans ce versement */}
          {selectedPayout &&
            typeof document !== "undefined" &&
            createPortal(
              <div
                className="fixed inset-0 z-[110] bg-nuit/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
                onClick={() => setSelectedPayoutId(null)}
              >
                <div
                  className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#E5E7EB] flex flex-col max-h-[88vh] overflow-hidden"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* En-tête fixe */}
                  <div className="p-4 sm:p-5 bg-nuit text-white flex items-start justify-between gap-3 shrink-0">
                    <div className="min-w-0">
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/10 text-white/90 mb-1.5">
                        Détail du versement
                      </span>
                      <h3 className="text-sm sm:text-base font-extrabold font-display leading-tight">
                        {selectedPayout.vendorName}
                      </h3>
                      <p className="text-[11px] text-white/75 mt-0.5">
                        Versé le {formatDateTimeSN(selectedPayout.paidAt)} •{" "}
                        <strong className="text-white">
                          {formatFCFA(selectedPayout.amount)}
                        </strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedPayoutId(null)}
                      aria-label="Fermer les commandes du versement"
                      className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Sous-bandeau explicatif */}
                  <div className="px-4 py-2.5 bg-[#F4F1EE] border-b border-[#E6E1DB] flex items-center justify-between gap-2 text-[11px] font-bold text-nuit shrink-0">
                    <span>
                      {selectedPayout.orders.length} commande
                      {selectedPayout.orders.length > 1 ? "s" : ""} traitée
                      {selectedPayout.orders.length > 1 ? "s" : ""} et livrée
                      {selectedPayout.orders.length > 1 ? "s" : ""}
                    </span>
                    <span className="text-nuit-500 font-medium">
                      Cliquez sur une commande pour ouvrir sa fiche
                    </span>
                  </div>

                  {/* Liste scrollable des commandes du versement */}
                  <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 sm:p-4 space-y-2.5 bg-[#F8F7F6]">
                    {selectedPayout.orders.map((ord) => (
                      <button
                        key={ord.id}
                        type="button"
                        onClick={() => handleOpenOrderFromPayout(ord)}
                        className="w-full text-left bg-white hover:bg-[#FAF9F7] rounded-2xl p-4 border border-[#E5E7EB] hover:border-nuit/35 shadow-2xs space-y-2 cursor-pointer transition-all group"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap min-w-0">
                            <span className="font-mono font-extrabold text-xs sm:text-sm text-nuit group-hover:underline">
                              {ord.id}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F4F1EE] text-nuit border border-[#E6E1DB]">
                              Traitée &amp; livrée
                            </span>
                          </div>
                          <ChevronRight className="w-4 h-4 text-nuit-400 group-hover:text-nuit group-hover:translate-x-0.5 transition-all shrink-0" />
                        </div>

                        <div className="text-xs text-nuit-600 flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-nuit">{ord.customerName}</span>
                          <span className="text-nuit-400">•</span>
                          <span className="truncate">{ord.zone}</span>
                        </div>

                        <div className="pt-2 border-t border-[#F3F4F6] flex items-center justify-between gap-2 text-xs">
                          <div>
                            <span className="text-[10px] text-nuit-400 block">
                              Montant commande
                            </span>
                            <span className="font-extrabold text-nuit font-display tabular-nums">
                              {formatFCFA(ord.totalAmount)}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] text-nuit-400 block">
                              Gain versé au vendeur
                            </span>
                            <span className="font-extrabold text-nuit font-display tabular-nums">
                              +{formatFCFA(ord.commissionTotal)}
                            </span>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>,
              document.body
            )}

          {/* Modale empilée (z-120) : Détails de la commande ouverte depuis "Détail du versement" */}
          <OrderDetailModal
            order={selectedPayoutOrder}
            onClose={() => setSelectedPayoutOrder(null)}
          />
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. ONGLET ÉQUIPE (CRÉATION, PERMISSIONS & SUSPENSION)     */}
      {/* ========================================================= */}
      {effectiveTab === "equipe" && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold font-display text-nuit">
                Équipe, Permissions &amp; Validation
              </h2>
              <p className="text-xs text-nuit-400">
                Ajoutez des membres, gérez les permissions Admin et suspendez temporairement sans supprimer l&apos;historique.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowAddMember((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-menthe hover:bg-menthe-600 text-white text-xs font-extrabold shadow-2xs shrink-0 active:scale-95 transition-transform"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Ajouter un membre</span>
            </button>
          </div>

          {createMemberSuccess && (
            <div className="p-3.5 rounded-2xl bg-menthe-50 border border-menthe/40 text-xs font-bold text-menthe-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-menthe-700 shrink-0" />
              <span>{createMemberSuccess}</span>
            </div>
          )}

          {/* Formulaire « + Ajouter un membre » avec mot de passe initial (Auth confirmé) & permissions granulaires */}
          {showAddMember && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setCreateMemberError(null);
                setCreateMemberSuccess(null);
                if (!newMemberName.trim()) return;
                const phoneCheck = validatePhoneNumber(
                  newMemberPhoneCountry,
                  newMemberPhone
                );
                if (!phoneCheck.valid) {
                  setCreateMemberError(
                    phoneCheck.error || "Numéro de téléphone invalide."
                  );
                  return;
                }
                if (!newMemberEmail.trim()) {
                  setCreateMemberError("L'adresse e-mail est obligatoire pour créer le compte.");
                  return;
                }
                if (newMemberPassword.length < 6) {
                  setCreateMemberError("Le mot de passe initial doit contenir au moins 6 caractères.");
                  return;
                }
                const newMember: TeamMember = {
                  id: `usr-${Date.now()}`,
                  name: newMemberName.trim(),
                  phone: phoneCheck.formattedFull,
                  email: newMemberEmail.trim(),
                  role: newMemberRole,
                  city: "Dakar",
                  joinedDate: new Date().toISOString(),
                  status: "actif",
                  permissions:
                    newMemberRole === "Admin"
                      ? { ...newMemberPerms }
                      : newMemberRole === "Super-Admin"
                      ? {
                          manageOrders: true,
                          manageCatalog: true,
                          viewFinancesAndCash: true,
                          manageVendorPayouts: true,
                          viewTopSellers: true,
                        }
                      : undefined,
                };
                if (onAddTeamMember) {
                  setCreatingMember(true);
                  const { id: _unused, ...memberPayload } = newMember;
                  const result = await onAddTeamMember({
                    ...memberPayload,
                    password: newMemberPassword,
                  });
                  setCreatingMember(false);
                  if (result && !result.ok) {
                    setCreateMemberError(
                      result.error || "Erreur lors de la création du compte."
                    );
                    return;
                  }
                } else {
                  onUpdateTeam((prev) => [newMember, ...prev]);
                }
                setCreateMemberSuccess(
                  `Compte ${newMember.name} (${newMember.email}) créé et confirmé ! Connexion immédiate possible.`
                );
                setTimeout(() => setCreateMemberSuccess(null), 6000);
                setNewMemberName("");
                setNewMemberPhoneCountry("SN");
                setNewMemberPhone("");
                setNewMemberEmail("");
                setNewMemberPassword("");
                setShowNewMemberPassword(false);
                setNewMemberRole("Vendeur");
                setShowAddMember(false);
              }}
              className="bg-white rounded-2xl p-4 sm:p-5 border border-menthe/50 shadow-xs space-y-3.5 text-xs animate-in fade-in duration-150"
            >
              <h3 className="text-sm font-extrabold font-display text-nuit">
                Nouveau membre de l&apos;équipe Lukao.SN
              </h3>

              {createMemberError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700">
                  {createMemberError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-nuit block mb-1">
                    Nom complet <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    placeholder="Ex: Mariama Ndiaye"
                    className="w-full p-2.5 bg-[#F5F6F8] border border-[#E5E7EB] rounded-xl font-semibold text-nuit focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe"
                  />
                </div>

                <PhoneInput
                  label="Téléphone"
                  countryCode={newMemberPhoneCountry}
                  onCountryChange={setNewMemberPhoneCountry}
                  localNumber={newMemberPhone}
                  onLocalNumberChange={setNewMemberPhone}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-nuit block mb-1">
                    E-mail <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={newMemberEmail}
                    onChange={(e) => setNewMemberEmail(e.target.value)}
                    placeholder="prenom@gmail.com"
                    className="w-full p-2.5 bg-[#F5F6F8] border border-[#E5E7EB] rounded-xl font-medium text-nuit focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe"
                  />
                </div>

                <div>
                  <label className="font-bold text-nuit block mb-1">
                    Mot de passe initial (min. 6 car.) <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <div className="relative flex-1 min-w-0">
                      <input
                        type={showNewMemberPassword ? "text" : "password"}
                        required
                        minLength={6}
                        value={newMemberPassword}
                        onChange={(e) => setNewMemberPassword(e.target.value)}
                        placeholder="Min. 6 caractères"
                        className="w-full pl-3 pr-9 py-2.5 bg-[#F5F6F8] border border-[#E5E7EB] rounded-xl font-medium text-nuit focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewMemberPassword((prev) => !prev)}
                        aria-label={
                          showNewMemberPassword
                            ? "Masquer le mot de passe"
                            : "Afficher le mot de passe"
                        }
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-nuit-400 hover:text-nuit"
                      >
                        {showNewMemberPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={!newMemberPassword}
                      onClick={() => {
                        if (!newMemberPassword) return;
                        if (navigator?.clipboard?.writeText) {
                          void navigator.clipboard.writeText(newMemberPassword);
                        }
                        setCopiedNewMemberPassword(true);
                        setTimeout(() => setCopiedNewMemberPassword(false), 2000);
                      }}
                      title="Copier le mot de passe"
                      className="px-2.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F5F6F8] hover:bg-menthe-50 text-nuit font-bold shrink-0 disabled:opacity-40 inline-flex items-center gap-1"
                    >
                      {copiedNewMemberPassword ? (
                        <Check className="w-4 h-4 text-menthe-700" />
                      ) : (
                        <Copy className="w-4 h-4 text-nuit-500" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="font-bold text-nuit block mb-1">
                  Rôle <span className="text-red-500">*</span>
                </label>
                <select
                  value={newMemberRole}
                  onChange={(e) =>
                    setNewMemberRole(e.target.value as TeamMember["role"])
                  }
                  className="w-full p-2.5 bg-[#F5F6F8] border border-[#E5E7EB] rounded-xl font-bold text-nuit focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe"
                >
                  <option value="Vendeur">Vendeur</option>
                  <option value="Livreur">Livreur</option>
                  <option value="Admin">Admin (permissions granulaires)</option>
                  <option value="Super-Admin">Super-Admin (accès complet)</option>
                </select>
              </div>

              {/* Cases à cocher de permissions granulaires lorsque le rôle Admin est sélectionné */}
              {newMemberRole === "Admin" && (
                <div className="p-3.5 rounded-xl bg-[#F5F6F8] border border-[#E5E7EB] space-y-2.5">
                  <span className="font-extrabold text-xs text-nuit block">
                    Permissions de cet Admin :
                  </span>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newMemberPerms.manageOrders}
                      onChange={(e) =>
                        setNewMemberPerms((p) => ({
                          ...p,
                          manageOrders: e.target.checked,
                        }))
                      }
                      className="mt-0.5 accent-[#1A1D21] w-4 h-4 rounded"
                    />
                    <span className="text-nuit font-semibold leading-snug">
                      Gérer les commandes{" "}
                      <span className="text-nuit-400 font-normal">
                        (avancer les statuts et annuler avec motif + note)
                      </span>
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newMemberPerms.manageCatalog}
                      onChange={(e) =>
                        setNewMemberPerms((p) => ({
                          ...p,
                          manageCatalog: e.target.checked,
                        }))
                      }
                      className="mt-0.5 accent-[#1A1D21] w-4 h-4 rounded"
                    />
                    <span className="text-nuit font-semibold leading-snug">
                      Gérer le catalogue &amp; les stocks{" "}
                      <span className="text-nuit-400 font-normal">
                        (produits et médias marketing)
                      </span>
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newMemberPerms.viewFinancesAndCash}
                      onChange={(e) =>
                        setNewMemberPerms((p) => ({
                          ...p,
                          viewFinancesAndCash: e.target.checked,
                        }))
                      }
                      className="mt-0.5 accent-[#1A1D21] w-4 h-4 rounded"
                    />
                    <span className="text-nuit font-semibold leading-snug">
                      Voir les finances &amp; valider le cash livreur
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newMemberPerms.manageVendorPayouts}
                      onChange={(e) =>
                        setNewMemberPerms((p) => ({
                          ...p,
                          manageVendorPayouts: e.target.checked,
                        }))
                      }
                      className="mt-0.5 accent-[#1A1D21] w-4 h-4 rounded"
                    />
                    <span className="text-nuit font-semibold leading-snug">
                      Gérer les versements vendeurs (Wave / Orange Money)
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newMemberPerms.viewTopSellers}
                      onChange={(e) =>
                        setNewMemberPerms((p) => ({
                          ...p,
                          viewTopSellers: e.target.checked,
                        }))
                      }
                      className="mt-0.5 accent-[#1A1D21] w-4 h-4 rounded"
                    />
                    <span className="text-nuit font-semibold leading-snug">
                      Voir le Top 3 meilleurs vendeurs (avec montants en FCFA)
                    </span>
                  </label>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddMember(false)}
                  className="px-3.5 py-2 rounded-xl border border-[#E5E7EB] text-nuit font-bold"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={creatingMember}
                  className="px-4 py-2 rounded-xl bg-nuit hover:bg-nuit-800 text-white font-bold disabled:opacity-50"
                >
                  {creatingMember ? "Création..." : "Créer le membre"}
                </button>
              </div>
            </form>
          )}

          {/* Panneau repliable des membres inscrits (masqué par défaut) */}
          <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-2xs overflow-hidden">
            <button
              type="button"
              onClick={() => setShowTeamList((prev) => !prev)}
              aria-expanded={showTeamList}
              className="w-full p-4 flex items-center justify-between gap-3 hover:bg-[#F5F6F8] transition-colors text-left"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-nuit text-menthe flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-sm font-extrabold font-display text-nuit block truncate">
                    {showTeamList
                      ? `Masquer les membres inscrits (${team.length})`
                      : `Voir les membres inscrits (${team.length})`}
                  </span>
                  <span className="text-[11px] text-nuit-400 block">
                    {pendingUsersCount > 0
                      ? `${pendingUsersCount} demande(s) en attente de validation`
                      : "Rechercher par nom, téléphone ou e-mail"}
                  </span>
                </div>
              </div>
              <ChevronDown
                className={`w-5 h-5 text-nuit-500 shrink-0 transition-transform duration-200 ${
                  showTeamList ? "rotate-180" : ""
                }`}
              />
            </button>

            {showTeamList && (
              <div className="p-4 pt-3 border-t border-[#F1F5F9] space-y-3 bg-[#F5F6F8]/50">
                {/* Barre de recherche instantanée (16px anti-zoom) */}
                <div className="relative">
                  <Search className="w-4 h-4 text-nuit-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={teamSearchQuery}
                    onChange={(e) => setTeamSearchQuery(e.target.value)}
                    placeholder="Rechercher par nom, téléphone ou e-mail..."
                    className="w-full pl-10 pr-9 py-2.5 bg-white border border-[#E5E7EB] rounded-2xl text-base font-medium text-nuit placeholder:text-nuit-400 focus:outline-none focus:ring-2 focus:ring-menthe"
                  />
                  {teamSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setTeamSearchQuery("")}
                      aria-label="Effacer la recherche"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-nuit-400 hover:text-nuit"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* 5 filtres rapides horizontaux : Tous, Simple, Pro, Pro+, Livreur */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {(["Tous", "Simple", "Pro", "Pro+", "Livreur"] as const).map(
                    (filterItem) => (
                      <button
                        key={filterItem}
                        type="button"
                        onClick={() => setTeamQuickFilter(filterItem)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap transition-colors shrink-0 ${
                          teamQuickFilter === filterItem
                            ? "bg-nuit text-menthe shadow-2xs"
                            : "bg-white text-nuit-500 border border-[#E5E7EB] hover:text-nuit"
                        }`}
                      >
                        {filterItem}
                      </button>
                    )
                  )}
                </div>

                {/* Liste filtrée des membres */}
                {filteredTeam.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-white border border-[#E5E7EB] text-center text-xs text-nuit-400">
                    Aucun membre ne correspond à votre recherche ou au filtre « {teamQuickFilter} ».
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredTeam.map((member) => (
              <div
                key={member.id}
                className={`bg-white rounded-2xl p-4 border shadow-2xs space-y-3 transition-colors ${
                  member.status === "suspendu"
                    ? "border-red-200 bg-red-50/20"
                    : "border-[#E5E7EB]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-sm text-nuit">
                        {member.name}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          member.role === "Admin" || member.role === "Super-Admin"
                            ? "bg-nuit text-menthe"
                            : "bg-[#F1F5F9] text-nuit-600"
                        }`}
                      >
                        {member.role}
                      </span>

                      {member.role === "Vendeur" && (
                        <div className="inline-flex items-center rounded-lg border border-[#E5E7EB] bg-[#F5F6F8] p-0.5 text-[10px] font-extrabold">
                          <button
                            type="button"
                            onClick={() => {
                              if (onUpdateTeamMember) {
                                onUpdateTeamMember(member.id, { vendorTier: "simple" });
                              } else {
                                onUpdateTeam((prev) =>
                                  prev.map((m) =>
                                    m.id === member.id
                                      ? { ...m, vendorTier: "simple" }
                                      : m
                                  )
                                );
                              }
                            }}
                            className={`px-2 py-0.5 rounded-md transition-colors ${
                              (member.vendorTier || "simple") === "simple"
                                ? "bg-white text-nuit shadow-2xs"
                                : "text-nuit-400 hover:text-nuit"
                            }`}
                          >
                            Simple
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (onUpdateTeamMember) {
                                onUpdateTeamMember(member.id, { vendorTier: "pro" });
                              } else {
                                onUpdateTeam((prev) =>
                                  prev.map((m) =>
                                    m.id === member.id
                                      ? { ...m, vendorTier: "pro" }
                                      : m
                                  )
                                );
                              }
                            }}
                            className={`px-2 py-0.5 rounded-md transition-colors ${
                              member.vendorTier === "pro"
                                ? "bg-nuit text-menthe shadow-2xs"
                                : "text-nuit-400 hover:text-nuit"
                            }`}
                          >
                            Pro
                          </button>
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-nuit-500 mt-1">
                      {member.phone}
                      {member.email ? ` • ${member.email}` : ""} • {member.city}
                    </p>
                    <p className="text-[10px] text-nuit-400 mt-0.5">
                      Inscrit le {formatDateSN(member.joinedDate)}
                    </p>

                    {/* ID Telegram éditable directement par le Super-Admin */}
                    {isSuperAdmin && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <div className="flex items-center gap-1.5 flex-1 min-w-[175px]">
                          <Send className="w-3.5 h-3.5 text-menthe shrink-0" />
                          <input
                            type="text"
                            inputMode="numeric"
                            value={
                              memberTelegramDrafts[member.id] ??
                              member.telegramChatId ??
                              ""
                            }
                            onChange={(e) =>
                              setMemberTelegramDrafts((prev) => ({
                                ...prev,
                                [member.id]: e.target.value,
                              }))
                            }
                            placeholder="ID Telegram (ex: 7545990278)"
                            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[#F8F7F6] border border-[#E5E7EB] text-base sm:text-xs font-semibold text-nuit focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const nextId = (
                              memberTelegramDrafts[member.id] ??
                              member.telegramChatId ??
                              ""
                            ).trim();
                            if (onUpdateTeamMember) {
                              onUpdateTeamMember(member.id, {
                                telegramChatId: nextId || undefined,
                              });
                            } else {
                              onUpdateTeam((prev) =>
                                prev.map((m) =>
                                  m.id === member.id
                                    ? { ...m, telegramChatId: nextId || undefined }
                                    : m
                                )
                              );
                            }
                            setSavedTelegramMemberId(member.id);
                            setTimeout(() => setSavedTelegramMemberId(null), 2200);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-[#F4F1EE] hover:bg-[#EAE5DF] border border-[#E6E1DB] text-nuit text-[11px] font-extrabold shrink-0 transition-colors"
                        >
                          {savedTelegramMemberId === member.id
                            ? "Enregistré ✓"
                            : "Enregistrer ID"}
                        </button>
                      </div>
                    )}
                  </div>

                  {member.status === "actif" && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-menthe-50 text-menthe-700 border border-menthe/30 shrink-0">
                      <CheckCircle2 className="w-3 h-3" />
                      Actif
                    </span>
                  )}
                  {member.status === "en_attente" && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-menthe-50 text-menthe-700 border border-menthe/30 shrink-0">
                      <Clock className="w-3 h-3" />
                      En attente
                    </span>
                  )}
                  {member.status === "suspendu" && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-red-600 text-white shrink-0">
                      <XCircle className="w-3 h-3" />
                      Suspendu
                    </span>
                  )}
                  {member.status === "refuse" && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-nuit text-white shrink-0">
                      <Ban className="w-3 h-3" />
                      Refusé
                    </span>
                  )}
                </div>

                {/* Badges de permissions + édition inline par le Super-Admin pour les membres Admin */}
                {member.role === "Admin" && member.permissions && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                      {member.permissions.manageOrders && (
                        <span className="px-2 py-0.5 rounded-md bg-menthe-50 text-menthe-700 border border-menthe/30">
                          ✓ Commandes
                        </span>
                      )}
                      {member.permissions.manageCatalog && (
                        <span className="px-2 py-0.5 rounded-md bg-menthe-50 text-menthe-700 border border-menthe/30">
                          ✓ Catalogue &amp; Stocks
                        </span>
                      )}
                      {member.permissions.viewFinancesAndCash ? (
                        <span className="px-2 py-0.5 rounded-md bg-menthe-50 text-menthe-700 border border-menthe/30">
                          ✓ Finances &amp; Cash
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-[#F1F5F9] text-nuit-400">
                          ✗ Finances masquées
                        </span>
                      )}
                      {member.permissions.manageVendorPayouts ? (
                        <span className="px-2 py-0.5 rounded-md bg-menthe-50 text-menthe-700 border border-menthe/30">
                          ✓ Versements Wave/OM
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-[#F1F5F9] text-nuit-400">
                          ✗ Versements masqués
                        </span>
                      )}
                      {member.permissions.viewTopSellers ? (
                        <span className="px-2 py-0.5 rounded-md bg-menthe-50 text-menthe-700 border border-menthe/30">
                          ✓ Top 3 Vendeurs (FCFA)
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-[#F1F5F9] text-nuit-400">
                          ✗ Top 3 masqué
                        </span>
                      )}

                      {isSuperAdmin && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingPermsMemberId(
                              editingPermsMemberId === member.id ? null : member.id
                            )
                          }
                          className="ml-auto inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-[#E5E7EB] text-nuit hover:border-menthe"
                        >
                          <Pencil className="w-2.5 h-2.5" />
                          <span>
                            {editingPermsMemberId === member.id
                              ? "Fermer"
                              : "Permissions"}
                          </span>
                        </button>
                      )}
                    </div>

                    {isSuperAdmin && editingPermsMemberId === member.id && (
                      <div className="p-3 rounded-xl bg-[#F5F6F8] border border-[#E5E7EB] space-y-2 text-xs">
                        {(
                          [
                            {
                              key: "manageOrders",
                              label: "Gérer les commandes",
                            },
                            {
                              key: "manageCatalog",
                              label: "Gérer le catalogue & les stocks",
                            },
                            {
                              key: "viewFinancesAndCash",
                              label: "Voir les finances & valider le cash livreur",
                            },
                            {
                              key: "manageVendorPayouts",
                              label: "Gérer les versements vendeurs (Wave / Orange Money)",
                            },
                            {
                              key: "viewTopSellers",
                              label: "Voir le Top 3 meilleurs vendeurs (avec montants en FCFA)",
                            },
                          ] as { key: keyof AdminPermissions; label: string }[]
                        ).map((item) => (
                          <label
                            key={item.key}
                            className="flex items-start gap-2 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={!!member.permissions?.[item.key]}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                if (member.permissions) {
                                  const nextPerms: AdminPermissions = {
                                    ...member.permissions,
                                    [item.key]: checked,
                                  };
                                  if (onUpdateTeamMember) {
                                    onUpdateTeamMember(member.id, {
                                      permissions: nextPerms,
                                    });
                                  } else {
                                    onUpdateTeam((prev) =>
                                      prev.map((m) =>
                                        m.id === member.id
                                          ? { ...m, permissions: nextPerms }
                                          : m
                                      )
                                    );
                                  }
                                }
                              }}
                              className="mt-0.5 accent-[#1A1D21] w-4 h-4 rounded"
                            />
                            <span className="font-semibold text-nuit leading-snug">
                              {item.label}
                            </span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {member.status === "suspendu" && (
                  <p className="text-[11px] font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                    Accès temporairement bloqué — l&apos;historique de ses commandes, livraisons et versements reste intégralement conservé.
                  </p>
                )}

                {(() => {
                  const isPrimarySuperAdmin =
                    member.email?.toLowerCase() === "lukaoacademy@gmail.com";
                  const isSelfAccount = Boolean(
                    currentUserId && member.id === currentUserId
                  );
                  const isProtected = isPrimarySuperAdmin || isSelfAccount;

                  return (
                    <div className="space-y-2 pt-1">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <button
                          type="button"
                          disabled={member.status === "actif"}
                          onClick={() => {
                            if (onUpdateTeamMember) {
                              onUpdateTeamMember(member.id, { status: "actif" });
                            } else {
                              onUpdateTeam((prev) =>
                                prev.map((m) =>
                                  m.id === member.id ? { ...m, status: "actif" } : m
                                )
                              );
                            }
                          }}
                          className="py-2 px-2.5 rounded-xl text-xs font-extrabold bg-menthe hover:bg-menthe-600 text-white disabled:opacity-40 flex items-center justify-center gap-1"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Activer</span>
                        </button>

                        <button
                          type="button"
                          disabled={member.status === "suspendu" || isProtected}
                          title={
                            isPrimarySuperAdmin
                              ? "Le Super-Admin principal est protégé"
                              : isSelfAccount
                              ? "Impossible de suspendre votre propre compte"
                              : "Suspendre temporairement"
                          }
                          onClick={() => {
                            if (isProtected) return;
                            if (onUpdateTeamMember) {
                              onUpdateTeamMember(member.id, { status: "suspendu" });
                            } else {
                              onUpdateTeam((prev) =>
                                prev.map((m) =>
                                  m.id === member.id
                                    ? { ...m, status: "suspendu" }
                                    : m
                                )
                              );
                            }
                          }}
                          className="py-2 px-2.5 rounded-xl text-xs font-bold border border-menthe/30 bg-white hover:bg-menthe-50 text-menthe-700 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1"
                        >
                          <UserX className="w-3.5 h-3.5" />
                          <span>{isPrimarySuperAdmin ? "Protégé" : "Suspendre"}</span>
                        </button>

                        <button
                          type="button"
                          disabled={member.status === "refuse" || isProtected}
                          onClick={() => {
                            if (isProtected) return;
                            if (onUpdateTeamMember) {
                              onUpdateTeamMember(member.id, { status: "refuse" });
                            } else {
                              onUpdateTeam((prev) =>
                                prev.map((m) =>
                                  m.id === member.id
                                    ? { ...m, status: "refuse" }
                                    : m
                                )
                              );
                            }
                          }}
                          className="py-2 px-2.5 rounded-xl text-xs font-bold border border-[#E5E7EB] bg-white hover:bg-[#F5F6F8] text-nuit disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Refuser</span>
                        </button>

                        <button
                          type="button"
                          disabled={isProtected || !isSuperAdmin}
                          title={
                            isPrimarySuperAdmin
                              ? "Le Super-Admin principal ne peut pas être supprimé"
                              : "Supprimer définitivement (permet une réinscription avec le même e-mail)"
                          }
                          onClick={() => {
                            if (isProtected || !isSuperAdmin) return;
                            setConfirmDeleteMemberId(
                              confirmDeleteMemberId === member.id ? null : member.id
                            );
                          }}
                          className="py-2 px-2.5 rounded-xl text-xs font-bold border border-red-200 bg-white hover:bg-red-50 text-red-600 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Supprimer</span>
                        </button>
                      </div>

                      {confirmDeleteMemberId === member.id && onDeleteTeamMember && (
                        <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                          <span className="text-red-800 font-semibold">
                            Supprimer définitivement {member.name} ({member.email || member.phone}) ? Il pourra se réinscrire avec la même adresse e-mail.
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteMemberId(null)}
                              className="px-2.5 py-1 rounded-lg bg-white border border-[#E5E7EB] text-nuit font-bold"
                            >
                              Annuler
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteTeamMember(member.id);
                                setConfirmDeleteMemberId(null);
                              }}
                              className="px-3 py-1 rounded-lg bg-red-600 text-white font-extrabold"
                            >
                              Confirmer
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sélecteur rapide d'espace (incluant Admin Ops sans finances) */}
          <div className="bg-white rounded-2xl p-4 border border-[#E5E7EB] shadow-2xs space-y-3">
            <h3 className="text-sm font-extrabold font-display text-nuit">
              Basculer d&apos;espace (Test des rôles)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <button
                type="button"
                onClick={() => onRoleChange("revendeur")}
                className="py-2.5 px-2 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F5F6F8] text-nuit font-bold flex flex-col items-center gap-1"
              >
                <Store className="w-4 h-4 text-nuit-500" />
                <span>Vendeur</span>
              </button>
              <button
                type="button"
                onClick={() => onRoleChange("livreur")}
                className="py-2.5 px-2 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F5F6F8] text-nuit font-bold flex flex-col items-center gap-1"
              >
                <Truck className="w-4 h-4 text-nuit-500" />
                <span>Livreur</span>
              </button>
              <button
                type="button"
                onClick={() => onRoleChange("admin_ops")}
                className={`py-2.5 px-2 rounded-xl text-nuit font-bold flex flex-col items-center gap-1 ${
                  !isSuperAdmin
                    ? "border-2 border-menthe bg-menthe-50/40 font-extrabold"
                    : "border border-[#E5E7EB] bg-white hover:bg-[#F5F6F8]"
                }`}
              >
                <ClipboardList className="w-4 h-4 text-menthe-700" />
                <span>Admin Ops</span>
              </button>
              <button
                type="button"
                onClick={() => onRoleChange("admin")}
                className={`py-2.5 px-2 rounded-xl text-nuit font-bold flex flex-col items-center gap-1 ${
                  isSuperAdmin
                    ? "border-2 border-menthe bg-menthe-50/40 font-extrabold"
                    : "border border-[#E5E7EB] bg-white hover:bg-[#F5F6F8]"
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-menthe-700" />
                <span>Super-Admin</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Barre de navigation inférieure mobile dédiée Admin */}
      <AdminBottomNav
        currentTab={effectiveTab}
        onSelectTab={setAdminTab}
        activeOrdersCount={activeOrders.length}
        pendingUsersCount={pendingUsersCount}
        showPayoutsTab={canManagePayouts}
      />
    </>
  );
}
