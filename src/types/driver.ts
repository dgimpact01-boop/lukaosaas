import { PaymentMethod } from "@/types";

export type DriverDeliveryStatus =
  | "assignee"
  | "en_route"
  | "livree"
  | "reportee";

export interface DriverDelivery {
  id: string; // ex: LK-2026-000124
  date: string; // ISO string
  customerName: string;
  customerPhone: string;
  deliveryArea: "dakar" | "regions";
  deliveryFee: number; // 0 FCFA Dakar, 2000 FCFA Régions
  cityOrDistrict: string;
  landmark: string;
  itemsSummary: string;
  quantity: number;
  productAmount: number; // en FCFA
  totalOrderAmount: number; // productAmount + deliveryFee
  cashToCollect: number; // 0 si déjà payé Wave / Orange Money hors plateforme
  paymentMethod: PaymentMethod;
  status: DriverDeliveryStatus;
  reportReason?: string;
  notes?: string;
}

export interface CashRemittance {
  id: string;
  date: string; // ISO string
  amount: number; // en FCFA
  deliveriesCount: number;
  status: "valide" | "en_attente";
  note: string;
}
