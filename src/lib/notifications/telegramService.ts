import { Order } from "@/types";

async function postTelegramNotification(body: Record<string, unknown>): Promise<{
  ok: boolean;
  sentCount?: number;
  skipped?: boolean;
  vendorNotLinked?: boolean;
  reason?: string;
  error?: string;
}> {
  try {
    const resp = await fetch("/api/telegram/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await resp.json().catch(() => ({}));
    return {
      ok: Boolean(data?.ok),
      sentCount: typeof data?.sentCount === "number" ? data.sentCount : 0,
      skipped: Boolean(data?.skipped),
      vendorNotLinked: Boolean(data?.vendorNotLinked),
      reason: typeof data?.reason === "string" ? data.reason : undefined,
      error: typeof data?.error === "string" ? data.error : undefined,
    };
  } catch (err) {
    console.warn("[Lukao Telegram] Erreur silencieuse d'envoi:", err);
    return { ok: false, error: "Erreur réseau" };
  }
}

/**
 * Alerte instantanée lors de la création d'une nouvelle commande (non bloquante).
 */
export function notifyTelegramNewOrder(order: Order): void {
  void postTelegramNotification({
    type: "NEW_ORDER",
    orderId: order.id,
    vendorName: order.vendorName || "Vendeur",
    itemsSummary: order.itemsSummary,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    zone: order.zone,
    totalAmount: order.totalAmount,
    commissionTotal: order.commissionTotal,
  });
}

/**
 * Alerte vendeur courte lors d'une transition de statut (Confirmée, Livrée, Annulée).
 * Anti-doublon garanti côté serveur par (orderId, status).
 */
export function notifyTelegramOrderStatusUpdate(params: {
  orderId: string;
  status: "Confirmée" | "Livrée" | "Annulée";
  itemsSummary: string;
  commissionTotal: number;
  vendorId?: string;
  vendorName: string;
  vendorChatId?: string;
  cancellationReason?: string;
  pendingBalance?: number;
}): void {
  void postTelegramNotification({
    type: "ORDER_STATUS_UPDATE",
    orderId: params.orderId,
    status: params.status,
    itemsSummary: params.itemsSummary,
    commissionTotal: params.commissionTotal,
    vendorId: params.vendorId,
    vendorName: params.vendorName,
    vendorChatId: params.vendorChatId,
    cancellationReason: params.cancellationReason,
    pendingBalance: params.pendingBalance,
  });
}

/**
 * Alerte envoyée UNIQUEMENT lorsqu'un versement vendeur est validé / marqué comme versé.
 */
export async function notifyTelegramPayoutValidated(params: {
  vendorId?: string;
  vendorName: string;
  vendorChatId?: string;
  amount: number;
  orderIds: string[];
  validatedAt: string;
}) {
  return postTelegramNotification({
    type: "PAYOUT_VALIDATED",
    vendorId: params.vendorId,
    vendorName: params.vendorName,
    vendorChatId: params.vendorChatId,
    amount: params.amount,
    orderIds: params.orderIds,
    validatedAt: params.validatedAt,
  });
}

/**
 * Envoi d'un message de test manuel depuis l'Espace Super-Admin.
 */
export async function sendTelegramTestMessage(triggeredBy?: string): Promise<{
  ok: boolean;
  sentCount?: number;
  error?: string;
}> {
  return postTelegramNotification({
    type: "TEST",
    triggeredBy: triggeredBy || "Super-Admin",
  });
}
