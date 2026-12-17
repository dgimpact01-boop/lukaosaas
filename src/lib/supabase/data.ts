import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  AdminPermissions,
  AppNotification,
  CatalogSortMode,
  Order,
  OrderItem,
  Product,
  ReferralBonus,
  TeamMember,
  UrgentPayoutRequest,
  UserRole,
  VendorTier,
} from "@/types";

export interface ProfileRow {
  id: string;
  auth_user_id: string | null;
  name: string;
  role: "Vendeur" | "Livreur" | "Admin" | "Super-Admin";
  phone: string;
  email: string | null;
  city: string;
  joined_date: string;
  status: "en_attente" | "actif" | "suspendu";
  refused?: boolean | null;
  vendor_tier?: VendorTier | null;
  referral_code?: string | null;
  referred_by?: string | null;
  telegram_chat_id?: string | null;
  permissions: AdminPermissions | null;
}

export interface ProductRow {
  id: string;
  name: string;
  category: Product["category"];
  description: string;
  recommended_price: number;
  commission: number;
  pro_gain?: number | null;
  simple_gain?: number | null;
  floor_price: number;
  stock_count: number;
  status: Product["status"];
  is_active?: boolean;
  icon_type: Product["iconType"];
  icon_bg: string;
  photos_count: number;
  photos: string[] | null;
  profile_photo: string | null;
  video_duration: string;
  video_format: string;
  video_url: string | null;
  video_mime_type: string | null;
  video_label: string | null;
  pitch_text: string;
}

export interface OrderRow {
  id: string;
  date: string;
  customer_name: string;
  customer_phone: string;
  zone: string;
  landmark: string | null;
  articles: OrderItem[] | null;
  items_summary: string;
  total_amount: number;
  commission_total: number;
  delivery_fee: number;
  payment_method: Order["paymentMethod"];
  payment_status: Order["paymentStatus"];
  delivery_status: Order["deliveryStatus"];
  status_key: Order["statusKey"];
  cash_collected_by_lukao: boolean;
  admin_cash_verified: boolean;
  vendor_paid: boolean;
  vendor_paid_at: string | null;
  assigned_driver: string | null;
  driver_id: string | null;
  vendor_name: string;
  vendor_id: string | null;
  cancellation_reason: string | null;
  cancellation_details: string | null;
  notes: string | null;
}

export interface NotificationRow {
  id: string;
  order_id: string | null;
  title: string;
  description: string;
  date: string;
  read: boolean;
  target_roles: UserRole[] | null;
  variant: AppNotification["variant"];
}

export const DEFAULT_ADMIN_PERMISSIONS: AdminPermissions = {
  manageOrders: false,
  manageCatalog: false,
  viewFinancesAndCash: false,
  manageVendorPayouts: false,
  viewTopSellers: false,
};

export function mapRoleToUserRole(role: TeamMember["role"]): UserRole {
  if (role === "Super-Admin") return "admin";
  if (role === "Admin") return "admin_ops";
  if (role === "Livreur") return "livreur";
  return "revendeur";
}

export function mapProfileRow(row: ProfileRow): TeamMember {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    phone: row.phone || "",
    email: row.email || undefined,
    city: row.city || "Dakar",
    joinedDate: row.joined_date,
    status: row.refused ? "refuse" : row.status,
    vendorTier: row.vendor_tier === "pro" ? "pro" : "simple",
    referralCode: row.referral_code || undefined,
    referredBy: row.referred_by || undefined,
    telegramChatId: row.telegram_chat_id || undefined,
    permissions:
      row.role === "Admin"
        ? { ...DEFAULT_ADMIN_PERMISSIONS, ...(row.permissions || {}) }
        : row.role === "Super-Admin"
        ? {
            manageOrders: true,
            manageCatalog: true,
            viewFinancesAndCash: true,
            manageVendorPayouts: true,
            viewTopSellers: true,
          }
        : undefined,
  };
}

export function mapProductRow(row: ProductRow): Product {
  const rawPhotos = Array.isArray(row.photos) ? row.photos : [];
  const photoSlots = [0, 1, 2].map((i) =>
    typeof rawPhotos[i] === "string" ? rawPhotos[i].trim() : ""
  );
  const nonEmptyPhotos = photoSlots.filter(Boolean);
  const baseCommission = Number(row.commission) || 0;
  const proGain =
    row.pro_gain !== null && row.pro_gain !== undefined
      ? Number(row.pro_gain)
      : baseCommission;
  const simpleGain =
    row.simple_gain !== null && row.simple_gain !== undefined
      ? Number(row.simple_gain)
      : Math.max(500, baseCommission - 1000);
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    description: row.description || "",
    recommendedPrice: Number(row.recommended_price) || 0,
    commission: proGain,
    proGain,
    simpleGain,
    floorPrice: Number(row.floor_price) || 0,
    stockCount: Number(row.stock_count) || 0,
    status: row.status,
    isActive: row.is_active !== false,
    iconType: row.icon_type || "watch",
    iconBg: row.icon_bg || "bg-menthe-50 text-menthe-700 border-menthe/30",
    photosCount: nonEmptyPhotos.length > 0 ? nonEmptyPhotos.length : Number(row.photos_count) || 0,
    photos: nonEmptyPhotos.length > 0 ? photoSlots : undefined,
    profilePhoto: row.profile_photo || nonEmptyPhotos[0] || undefined,
    videoDuration: row.video_duration || "",
    videoFormat: row.video_format || "Format Statut WhatsApp",
    videoUrl: row.video_url || undefined,
    videoMimeType: row.video_mime_type || undefined,
    videoLabel: row.video_label || undefined,
    pitchText: row.pitch_text || "",
  };
}

export function mapOrderRow(row: OrderRow): Order {
  return {
    id: row.id,
    date: row.date,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    zone: row.zone,
    landmark: row.landmark || undefined,
    articles: Array.isArray(row.articles) ? row.articles : [],
    itemsSummary: row.items_summary,
    totalAmount: Number(row.total_amount) || 0,
    commissionTotal: Number(row.commission_total) || 0,
    deliveryFee: Number(row.delivery_fee) === 2000 ? 2000 : 0,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    deliveryStatus: row.delivery_status,
    statusKey: row.status_key,
    cashCollectedByLukao: Boolean(row.cash_collected_by_lukao),
    adminCashVerified: Boolean(row.admin_cash_verified),
    vendorPaid: Boolean(row.vendor_paid),
    vendorPaidAt: row.vendor_paid_at || undefined,
    assignedDriver: row.assigned_driver || undefined,
    vendorName: row.vendor_name || "Vendeur",
    cancellationReason: row.cancellation_reason || undefined,
    cancellationDetails: row.cancellation_details || undefined,
    notes: row.notes || undefined,
  };
}

export function mapNotificationRow(row: NotificationRow): AppNotification {
  return {
    id: row.id,
    orderId: row.order_id || undefined,
    title: row.title,
    description: row.description || "",
    date: row.date,
    read: Boolean(row.read),
    targetRoles: Array.isArray(row.target_roles) ? row.target_roles : [],
    variant: row.variant || "status",
  };
}

// ============================================================================
// CHARGEMENT INITIAL
// ============================================================================

export async function fetchCurrentUserProfile(): Promise<{
  profile: TeamMember | null;
  authUserId: string | null;
  email: string | null;
}> {
  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { profile: null, authUserId: null, email: null };
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (error || !data) {
    return { profile: null, authUserId: user.id, email: user.email || null };
  }

  return {
    profile: mapProfileRow(data as ProfileRow),
    authUserId: user.id,
    email: user.email || null,
  };
}

export async function fetchAllWorkspaceData(): Promise<{
  orders: Order[];
  products: Product[];
  team: TeamMember[];
  notifications: AppNotification[];
}> {
  const supabase = getSupabaseBrowserClient();

  const [ordersRes, productsRes, teamRes, notifsRes] = await Promise.all([
    supabase
      .from("orders")
      .select("*")
      .eq("is_archived", false)
      .order("date", { ascending: false }),
    supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("profiles")
      .select("*")
      .eq("is_demo", false)
      .order("joined_date", { ascending: false }),
    supabase
      .from("notifications")
      .select("*")
      .eq("is_archived", false)
      .order("date", { ascending: false })
      .limit(60),
  ]);

  return {
    orders: ((ordersRes.data || []) as OrderRow[]).map(mapOrderRow),
    products: ((productsRes.data || []) as ProductRow[]).map(mapProductRow),
    team: ((teamRes.data || []) as ProfileRow[]).map(mapProfileRow),
    notifications: ((notifsRes.data || []) as NotificationRow[]).map(
      mapNotificationRow
    ),
  };
}

// ============================================================================
// MUTATIONS COMMANDES
// ============================================================================

export async function insertOrderInSupabase(
  order: Order,
  vendorProfileId?: string
): Promise<Order | null> {
  const supabase = getSupabaseBrowserClient();
  const deliveryFee = order.deliveryFee >= 2000 ? 2000 : 0;

  const payload = {
    id: order.id,
    date: order.date,
    customer_name: order.customerName,
    customer_phone: order.customerPhone,
    zone: order.zone,
    landmark: order.landmark || null,
    articles: order.articles,
    items_summary: order.itemsSummary,
    total_amount: Math.round(order.totalAmount),
    commission_total: Math.round(order.commissionTotal),
    delivery_fee: deliveryFee,
    payment_method: order.paymentMethod,
    payment_status: order.paymentStatus,
    delivery_status: order.deliveryStatus,
    status_key: order.statusKey,
    cash_collected_by_lukao: Boolean(order.cashCollectedByLukao),
    admin_cash_verified: Boolean(order.adminCashVerified),
    vendor_paid: Boolean(order.vendorPaid),
    assigned_driver: order.assignedDriver || null,
    vendor_name: order.vendorName || "Vendeur",
    vendor_id: vendorProfileId || null,
    cancellation_reason: order.cancellationReason || null,
    cancellation_details: order.cancellationDetails || null,
    notes: order.notes || null,
  };

  const { data, error } = await supabase
    .from("orders")
    .insert(payload)
    .select("*")
    .single();

  if (error) {
    console.error("[Lukao Supabase] Erreur création commande:", error.message);
    return null;
  }

  return mapOrderRow(data as OrderRow);
}

export async function updateOrderInSupabase(
  orderId: string,
  patch: Partial<Order>
): Promise<Order | null> {
  const supabase = getSupabaseBrowserClient();
  const dbPatch: Record<string, unknown> = {};

  if (patch.deliveryStatus !== undefined)
    dbPatch.delivery_status = patch.deliveryStatus;
  if (patch.statusKey !== undefined) dbPatch.status_key = patch.statusKey;
  if (patch.paymentStatus !== undefined)
    dbPatch.payment_status = patch.paymentStatus;
  if (patch.cashCollectedByLukao !== undefined)
    dbPatch.cash_collected_by_lukao = patch.cashCollectedByLukao;
  if (patch.adminCashVerified !== undefined)
    dbPatch.admin_cash_verified = patch.adminCashVerified;
  if (patch.vendorPaid !== undefined) {
    dbPatch.vendor_paid = patch.vendorPaid;
    dbPatch.vendor_paid_at = patch.vendorPaid ? new Date().toISOString() : null;
  }
  if (patch.assignedDriver !== undefined)
    dbPatch.assigned_driver = patch.assignedDriver;
  if (patch.cancellationReason !== undefined)
    dbPatch.cancellation_reason = patch.cancellationReason;
  if (patch.cancellationDetails !== undefined)
    dbPatch.cancellation_details = patch.cancellationDetails;
  if (patch.notes !== undefined) dbPatch.notes = patch.notes;

  const { data, error } = await supabase
    .from("orders")
    .update(dbPatch)
    .eq("id", orderId)
    .select("*")
    .single();

  if (error) {
    console.error("[Lukao Supabase] Erreur mise à jour commande:", error.message);
    return null;
  }

  return mapOrderRow(data as OrderRow);
}

// ============================================================================
// MUTATIONS PRODUITS & UPLOAD SUPABASE STORAGE (marketing-media)
// ============================================================================

export async function uploadMarketingMedia(
  file: File,
  folder: "photos" | "videos"
): Promise<{ publicUrl: string; mimeType: string } | null> {
  const supabase = getSupabaseBrowserClient();
  const ext = file.name.split(".").pop()?.toLowerCase() || (folder === "videos" ? "mp4" : "jpg");
  const safeName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage
    .from("marketing-media")
    .upload(safeName, file, {
      cacheControl: "3600",
      upsert: true,
      contentType: file.type || undefined,
    });

  if (error) {
    console.error("[Lukao Storage] Erreur upload média:", error.message);
    return null;
  }

  const { data } = supabase.storage.from("marketing-media").getPublicUrl(safeName);
  return {
    publicUrl: data.publicUrl,
    mimeType: file.type || (folder === "videos" ? "video/mp4" : "image/jpeg"),
  };
}

export async function insertProductInSupabase(
  product: Product
): Promise<Product | null> {
  const supabase = getSupabaseBrowserClient();
  const photos = (product.photos || []).filter(Boolean).slice(0, 3);

  const { data, error } = await supabase
    .from("products")
    .insert({
      id: product.id,
      name: product.name,
      category: product.category,
      description: product.description,
      recommended_price: Math.round(product.recommendedPrice),
      commission: Math.round(product.proGain ?? product.commission),
      pro_gain: Math.round(product.proGain ?? product.commission),
      simple_gain: Math.round(product.simpleGain ?? Math.max(0, (product.proGain ?? product.commission) - 1000)),
      floor_price: Math.round(product.floorPrice),
      stock_count: Math.round(product.stockCount),
      status: product.status,
      icon_type: product.iconType,
      icon_bg: product.iconBg,
      photos_count: photos.length,
      photos,
      profile_photo: product.profilePhoto || photos[0] || null,
      video_duration: product.videoDuration,
      video_format: product.videoFormat,
      video_url: product.videoUrl || null,
      video_mime_type: product.videoMimeType || null,
      video_label: product.videoLabel || null,
      pitch_text: product.pitchText,
    })
    .select("*")
    .single();

  if (error) {
    console.error("[Lukao Supabase] Erreur ajout produit:", error.message);
    return null;
  }

  return mapProductRow(data as ProductRow);
}

export async function updateProductInSupabase(
  productId: string,
  patch: Partial<Product>
): Promise<Product | null> {
  const supabase = getSupabaseBrowserClient();
  const dbPatch: Record<string, unknown> = {};

  if (patch.name !== undefined) dbPatch.name = patch.name.trim() || "Produit";
  if (patch.category !== undefined) dbPatch.category = patch.category;
  if (patch.description !== undefined) dbPatch.description = patch.description ?? "";
  if (patch.iconType !== undefined) dbPatch.icon_type = patch.iconType || "watch";
  if (patch.recommendedPrice !== undefined)
    dbPatch.recommended_price = Math.max(0, Math.round(patch.recommendedPrice));
  if (patch.commission !== undefined)
    dbPatch.commission = Math.max(0, Math.round(patch.commission));
  if (patch.proGain !== undefined) {
    dbPatch.pro_gain = Math.max(0, Math.round(patch.proGain));
    dbPatch.commission = Math.max(0, Math.round(patch.proGain));
  }
  if (patch.simpleGain !== undefined)
    dbPatch.simple_gain = Math.max(0, Math.round(patch.simpleGain));
  if (patch.floorPrice !== undefined)
    dbPatch.floor_price = Math.max(0, Math.round(patch.floorPrice));
  if (patch.stockCount !== undefined)
    dbPatch.stock_count = Math.max(0, Math.round(patch.stockCount));
  if (patch.status !== undefined) dbPatch.status = patch.status;
  if (patch.isActive !== undefined) dbPatch.is_active = Boolean(patch.isActive);
  if (patch.photosCount !== undefined)
    dbPatch.photos_count = Math.min(3, Math.max(0, Math.round(patch.photosCount)));
  if (patch.photos !== undefined)
    dbPatch.photos = Array.isArray(patch.photos) ? patch.photos : [];
  if ("profilePhoto" in patch)
    dbPatch.profile_photo = patch.profilePhoto || null;
  if ("videoUrl" in patch) dbPatch.video_url = patch.videoUrl || null;
  if ("videoMimeType" in patch)
    dbPatch.video_mime_type = patch.videoMimeType || null;
  if ("videoLabel" in patch)
    dbPatch.video_label = patch.videoLabel || null;
  // video_duration est NOT NULL dans public.products : toujours envoyer "" au lieu de null
  if ("videoDuration" in patch)
    dbPatch.video_duration = patch.videoDuration ?? "";
  if (patch.pitchText !== undefined) dbPatch.pitch_text = patch.pitchText ?? "";

  const { data, error } = await supabase
    .from("products")
    .update(dbPatch)
    .eq("id", productId)
    .select("*")
    .single();

  if (error) {
    console.error("[Lukao Supabase] Erreur mise à jour produit:", error.message);
    return null;
  }

  return mapProductRow(data as ProductRow);
}

export async function deleteProductInSupabase(productId: string): Promise<boolean> {
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase.from("products").delete().eq("id", productId);
  if (error) {
    console.error("[Lukao Supabase] Erreur suppression produit:", error.message);
    return false;
  }
  return true;
}

// ============================================================================
// MUTATIONS ÉQUIPE (SUPER-ADMIN)
// ============================================================================

export async function insertTeamMemberInSupabase(
  member: Omit<TeamMember, "id">
): Promise<TeamMember | null> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("profiles")
    .insert({
      name: member.name,
      role: member.role,
      phone: member.phone,
      email: member.email || null,
      city: member.city || "Dakar",
      joined_date: member.joinedDate,
      status: member.status,
      permissions:
        member.role === "Admin"
          ? member.permissions || DEFAULT_ADMIN_PERMISSIONS
          : member.role === "Super-Admin"
          ? {
              manageOrders: true,
              manageCatalog: true,
              viewFinancesAndCash: true,
              manageVendorPayouts: true,
              viewTopSellers: true,
            }
          : DEFAULT_ADMIN_PERMISSIONS,
    })
    .select("*")
    .single();

  if (error) {
    console.error("[Lukao Supabase] Erreur création membre:", error.message);
    return null;
  }

  return mapProfileRow(data as ProfileRow);
}

export async function updateTeamMemberInSupabase(
  memberId: string,
  patch: Partial<
    Pick<
      TeamMember,
      "status" | "permissions" | "role" | "city" | "phone" | "vendorTier" | "telegramChatId"
    >
  >
): Promise<TeamMember | null> {
  const supabase = getSupabaseBrowserClient();
  const dbPatch: Record<string, unknown> = {};
  if (patch.status !== undefined) {
    if (patch.status === "refuse") {
      dbPatch.status = "suspendu";
      dbPatch.refused = true;
    } else {
      dbPatch.status = patch.status;
      dbPatch.refused = false;
    }
  }
  if (patch.permissions !== undefined) dbPatch.permissions = patch.permissions;
  if (patch.role !== undefined) dbPatch.role = patch.role;
  if (patch.city !== undefined) dbPatch.city = patch.city;
  if (patch.phone !== undefined) dbPatch.phone = patch.phone;
  if (patch.vendorTier !== undefined) dbPatch.vendor_tier = patch.vendorTier;
  if ("telegramChatId" in patch) {
    dbPatch.telegram_chat_id = patch.telegramChatId?.trim() || null;
  }

  const { data, error } = await supabase
    .from("profiles")
    .update(dbPatch)
    .eq("id", memberId)
    .select("*")
    .single();

  if (error) {
    console.error("[Lukao Supabase] Erreur mise à jour membre:", error.message);
    return null;
  }

  return mapProfileRow(data as ProfileRow);
}

export async function createTeamMemberWithPasswordInSupabase(
  member: Omit<TeamMember, "id"> & { password: string },
  accessToken?: string
): Promise<{ ok: boolean; profile?: TeamMember; error?: string }> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || (!accessToken && !supabaseAnonKey)) {
    return { ok: false, error: "Configuration Supabase manquante" };
  }

  try {
    const resp = await fetch(`${supabaseUrl}/functions/v1/create-team-member`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken || supabaseAnonKey}`,
        ...(supabaseAnonKey ? { apikey: supabaseAnonKey } : {}),
      },
      body: JSON.stringify({
        name: member.name,
        email: member.email,
        password: member.password,
        phone: member.phone,
        role: member.role,
        city: member.city || "Dakar",
        permissions: member.permissions,
      }),
    });
    const json = await resp.json();
    if (!resp.ok || !json?.ok || !json?.profile) {
      return { ok: false, error: json?.error || "Impossible de créer le compte." };
    }
    return { ok: true, profile: mapProfileRow(json.profile as ProfileRow) };
  } catch {
    return { ok: false, error: "Erreur réseau lors de la création du compte." };
  }
}

export async function fetchReferralSummary(profileId: string): Promise<{
  referralsCount: number;
  proReferralsCount: number;
  bonuses: ReferralBonus[];
}> {
  const supabase = getSupabaseBrowserClient();

  const [referralsRes, bonusesRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, vendor_tier")
      .eq("referred_by", profileId),
    supabase
      .from("referral_bonuses")
      .select("*")
      .eq("referrer_id", profileId)
      .order("created_at", { ascending: false }),
  ]);

  const refs = (referralsRes.data || []) as { id: string; vendor_tier?: string | null }[];
  const proCount = refs.filter((r) => r.vendor_tier === "pro").length;
  const bonuses: ReferralBonus[] = ((bonusesRes.data || []) as Record<string, unknown>[]).map(
    (row) => ({
      id: String(row.id),
      referrerId: String(row.referrer_id),
      referredId: String(row.referred_id),
      referredName: String(row.referred_name || "Filleul"),
      amount: Number(row.amount) || 1000,
      status: row.status === "verse" ? "verse" : "a_payer",
      createdAt: String(row.created_at),
      paidAt: row.paid_at ? String(row.paid_at) : undefined,
    })
  );

  return {
    referralsCount: refs.length,
    proReferralsCount: proCount,
    bonuses,
  };
}

export async function deleteTeamMemberInSupabase(
  profileId: string,
  accessToken?: string
): Promise<{ ok: boolean; error?: string }> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || (!accessToken && !supabaseAnonKey)) {
    return { ok: false, error: "Configuration Supabase manquante" };
  }

  try {
    const resp = await fetch(`${supabaseUrl}/functions/v1/delete-team-member`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken || supabaseAnonKey}`,
        ...(supabaseAnonKey ? { apikey: supabaseAnonKey } : {}),
      },
      body: JSON.stringify({ profileId }),
    });
    const json = await resp.json();
    if (!resp.ok || !json?.ok) {
      return { ok: false, error: json?.error || "Erreur suppression membre" };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Erreur réseau lors de la suppression" };
  }
}

// ============================================================================
// DEMANDES DE VERSEMENT URGENT (1 FOIS / SEMAINE VENDEURS PRO)
// ============================================================================

export async function fetchUrgentPayoutRequests(): Promise<UrgentPayoutRequest[]> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("urgent_payout_requests")
    .select("*")
    .order("requested_at", { ascending: false })
    .limit(50);

  if (error || !data) return [];

  return data.map((row: Record<string, unknown>) => ({
    id: String(row.id),
    vendorId: String(row.vendor_id),
    vendorName: String(row.vendor_name),
    amount: Number(row.amount) || 0,
    status: row.status === "traite" ? "traite" : "en_attente",
    requestedAt: String(row.requested_at),
  }));
}

export async function insertUrgentPayoutRequest(params: {
  vendorId: string;
  vendorName: string;
  amount: number;
}): Promise<UrgentPayoutRequest | null> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("urgent_payout_requests")
    .insert({
      vendor_id: params.vendorId,
      vendor_name: params.vendorName,
      amount: Math.round(params.amount),
      status: "en_attente",
    })
    .select("*")
    .single();

  if (error || !data) {
    console.error("[Lukao Supabase] Erreur demande versement urgent:", error?.message);
    return null;
  }

  return {
    id: String(data.id),
    vendorId: String(data.vendor_id),
    vendorName: String(data.vendor_name),
    amount: Number(data.amount) || 0,
    status: data.status === "traite" ? "traite" : "en_attente",
    requestedAt: String(data.requested_at),
  };
}

// ============================================================================
// MUTATIONS NOTIFICATIONS
// ============================================================================

export async function insertNotificationInSupabase(
  notif: AppNotification
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase.from("notifications").insert({
    id: notif.id,
    order_id: notif.orderId || null,
    title: notif.title,
    description: notif.description,
    date: notif.date,
    read: notif.read,
    target_roles: notif.targetRoles,
    variant: notif.variant,
  });

  if (error) {
    console.error("[Lukao Supabase] Erreur notification:", error.message);
  }
}

export async function markNotificationReadInSupabase(notifId: string): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  await supabase.from("notifications").update({ read: true }).eq("id", notifId);
}

export async function markAllNotificationsReadInSupabase(
  role: UserRole
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  await supabase
    .from("notifications")
    .update({ read: true })
    .contains("target_roles", [role])
    .eq("read", false);
}

// ============================================================================
// RÉGLAGES GLOBAUX (TRI DU CATALOGUE)
// ============================================================================

export async function fetchCatalogSortMode(): Promise<CatalogSortMode> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("app_settings")
    .select("value")
    .eq("key", "catalog_sort_mode")
    .maybeSingle();

  if (error || !data?.value) return "alpha";
  return data.value === "best_sellers" ? "best_sellers" : "alpha";
}

export async function updateCatalogSortMode(
  mode: CatalogSortMode
): Promise<boolean> {
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase.from("app_settings").upsert(
    {
      key: "catalog_sort_mode",
      value: mode,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" }
  );

  if (error) {
    console.error("[Lukao Supabase] Erreur mise à jour tri catalogue:", error.message);
    return false;
  }
  return true;
}
