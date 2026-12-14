export type UserRole = "revendeur" | "livreur" | "admin_ops" | "admin";

export type CatalogSortMode = "alpha" | "best_sellers";

export interface AdminPermissions {
  manageOrders: boolean; // Avancer les statuts et annuler avec motif + note
  manageCatalog: boolean; // Produits et médias marketing
  viewFinancesAndCash: boolean; // Voir les finances & valider le cash livreur
  manageVendorPayouts: boolean; // Gérer les versements vendeurs (Wave / Orange Money)
  viewTopSellers: boolean; // Voir le Top 3 meilleurs vendeurs (avec montants en FCFA)
}

export type VendorTier = "simple" | "pro";

export interface TeamMember {
  id: string;
  name: string;
  role: "Vendeur" | "Livreur" | "Admin" | "Super-Admin";
  phone: string;
  email?: string;
  city: string;
  joinedDate: string;
  status: "en_attente" | "actif" | "suspendu" | "refuse";
  vendorTier?: VendorTier;
  referralCode?: string;
  referredBy?: string;
  telegramChatId?: string;
  permissions?: AdminPermissions;
}

export interface ReferralBonus {
  id: string;
  referrerId: string;
  referredId: string;
  referredName: string;
  amount: number;
  status: "a_payer" | "verse";
  createdAt: string;
  paidAt?: string;
}

export interface UrgentPayoutRequest {
  id: string;
  vendorId: string;
  vendorName: string;
  amount: number;
  status: "en_attente" | "traite";
  requestedAt: string;
}

export interface AppNotification {
  id: string;
  orderId?: string;
  title: string;
  description: string;
  date: string; // ISO string, affiché en jour/mois/année
  read: boolean;
  targetRoles: UserRole[];
  variant: "new" | "status" | "cancel" | "payout";
}

export type OrderStatus =
  | "nouvelle"
  | "confirmee"
  | "preparation"
  | "en_route"
  | "livree"
  | "reportee"
  | "annulee";

export type PaymentMethod = "wave" | "orange_money" | "cash";

export type PaymentStatus =
  | "paye_wave"
  | "paye_orange"
  | "cash_livraison"
  | "en_attente";

export interface OrderItem {
  name: string;
  quantity: number;
  unitPrice: number;
  commission: number;
}

export interface Order {
  id: string; // ex: LK-2026-000124
  date: string; // ISO string
  customerName: string;
  customerPhone: string;
  zone: string;
  landmark?: string;
  articles: OrderItem[];
  itemsSummary: string; // ex: "1x Montre Connectée Ultra Pro"
  totalAmount: number; // en FCFA
  commissionTotal: number; // gain pour le revendeur en FCFA
  deliveryFee: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  deliveryStatus:
    | "Nouvelle"
    | "Confirmée"
    | "En préparation"
    | "En route"
    | "Livrée"
    | "Annulée"
    | "Non expédié"
    | "Livré"
    | "En cours"
    | "Reporté"
    | "Annulé";
  statusKey: OrderStatus;
  cashCollectedByLukao?: boolean;
  adminCashVerified?: boolean;
  vendorPaid?: boolean;
  vendorPaidAt?: string;
  assignedDriver?: string;
  vendorName?: string;
  cancellationReason?: string;
  cancellationDetails?: string;
  notes?: string;
}

export interface DashboardStats {
  pendingOrdersCount: number;
  pendingOrdersTrend: string;
  weeklyEarnings: number;
  weeklyEarningsTrend: string;
  activeProductsCount: number;
  activeProductsDescription: string;
  conversionRate: number;
  conversionRateTrend: string;
}

export interface Product {
  id: string;
  name: string;
  category: "Électronique" | "Maison" | "Beauté & Bien-être" | "Mode" | "Tous";
  description: string;
  recommendedPrice: number; // Prix conseillé en FCFA
  commission: number; // Commission par défaut en FCFA
  proGain?: number; // Gain manuel Vendeur Pro en FCFA
  simpleGain?: number; // Gain manuel Vendeur Simple en FCFA
  floorPrice: number; // Prix plancher en FCFA
  stockCount: number;
  status: "disponible" | "rupture";
  isActive?: boolean; // false = produit désactivé/masqué du catalogue actif (historique conservé)
  iconType: "watch" | "headphones" | "blender" | "serum" | "fan" | "bag";
  iconBg: string;
  // Médias marketing
  photosCount: number;
  photos?: string[]; // Jusqu'à 3 photos HD (data URLs / liens)
  profilePhoto?: string; // Photo de profil sélectionnée (Photo HD 1 en priorité, sinon aléatoire parmi 2/3)
  videoDuration: string;
  videoFormat: string;
  videoUrl?: string; // Vidéo démo 15s (object URL / lien)
  videoMimeType?: string; // Type MIME d'origine (ex: video/mp4, video/webm)
  videoLabel?: string;
  pitchText: string;
}
