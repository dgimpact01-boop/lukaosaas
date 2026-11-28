import { Order } from "@/types";
import { formatFCFA } from "@/lib/format/money";
import { formatDateSN } from "@/lib/format/date";

/**
 * Destinataire principal des notifications e-mail Lukao.
 * Prêt à être branché sur une Supabase Edge Function (ex. Resend / Postmark)
 * lors de l'étape de connexion Supabase.
 */
export const LUKAO_ADMIN_EMAIL = "lukaoacademy@gmail.com";

export type NotificationEventType =
  | "ORDER_CREATED"
  | "ORDER_STATUS_UPDATED"
  | "ORDER_CANCELLED"
  | "ACCOUNT_APPROVED";

export interface EmailNotificationPayload {
  to: string;
  subject: string;
  eventType: NotificationEventType;
  orderId: string;
  createdAt: string; // format jour/mois/année
  bodyText: string;
  metadata: {
    customerName: string;
    customerPhone: string;
    zone: string;
    deliveryFee: number;
    totalAmount: number;
    status: string;
    cancellationReason?: string;
    cancellationDetails?: string;
  };
}

/**
 * Construit un payload d'e-mail structuré prêt à être envoyé via Supabase Edge Functions.
 */
export function buildOrderEmailPayload(
  order: Order,
  eventType: NotificationEventType
): EmailNotificationPayload {
  const dateFormatted = formatDateSN(order.date);
  const isRegions =
    order.deliveryFee >= 2000 || order.zone.toLowerCase().startsWith("région");
  const deliveryLabel = isRegions
    ? "Régions (+2 000 FCFA)"
    : "Dakar gratuit (0 FCFA)";

  let subject = `[Lukao] Commande ${order.id} — ${formatFCFA(order.totalAmount)}`;
  if (eventType === "ORDER_CREATED") {
    subject = `[Lukao] Nouvelle commande ${order.id} — ${formatFCFA(order.totalAmount)} (${deliveryLabel})`;
  } else if (eventType === "ORDER_CANCELLED") {
    subject = `[Lukao] Commande annulée ${order.id} — ${order.cancellationReason || "Annulée"}`;
  } else {
    subject = `[Lukao] Statut mis à jour ${order.id} → ${order.deliveryStatus}`;
  }

  const lines = [
    `Date : ${dateFormatted}`,
    `Référence : ${order.id}`,
    `Statut : ${order.deliveryStatus}`,
    `Client : ${order.customerName} (${order.customerPhone})`,
    `Zone : ${order.zone} — ${deliveryLabel}`,
    `Articles : ${order.itemsSummary}`,
    `Total client : ${formatFCFA(order.totalAmount)}`,
    `Mode de paiement : ${
      order.paymentMethod === "wave"
        ? "Wave (vérifié manuellement hors plateforme)"
        : order.paymentMethod === "orange_money"
        ? "Orange Money (vérifié manuellement hors plateforme)"
        : "Cash à la livraison"
    }`,
  ];

  if (eventType === "ORDER_CANCELLED") {
    lines.push(`Motif d'annulation : ${order.cancellationReason || "Non précisé"}`);
    if (order.cancellationDetails) {
      lines.push(`Notes de précision : ${order.cancellationDetails}`);
    }
  }

  return {
    to: LUKAO_ADMIN_EMAIL,
    subject,
    eventType,
    orderId: order.id,
    createdAt: dateFormatted,
    bodyText: lines.join("\n"),
    metadata: {
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      zone: order.zone,
      deliveryFee: order.deliveryFee,
      totalAmount: order.totalAmount,
      status: order.deliveryStatus,
      cancellationReason: order.cancellationReason,
      cancellationDetails: order.cancellationDetails,
    },
  };
}

/**
 * Service d'envoi e-mail prêt pour Supabase :
 * - En local (sans Supabase configuré), prépare et journalise le payload.
 * - Dès que NEXT_PUBLIC_SUPABASE_URL et la Edge Function `send-order-email`
 *   seront activés, le POST s'exécutera automatiquement vers lukaoacademy@gmail.com.
 */
export async function sendOrderEmailNotification(
  order: Order,
  eventType: NotificationEventType,
  accessToken?: string
): Promise<{ queued: boolean; payload: EmailNotificationPayload }> {
  const payload = buildOrderEmailPayload(order, eventType);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (supabaseUrl && (accessToken || supabaseAnonKey)) {
    try {
      await fetch(`${supabaseUrl}/functions/v1/send-order-email`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken || supabaseAnonKey}`,
          ...(supabaseAnonKey ? { apikey: supabaseAnonKey } : {}),
        },
        body: JSON.stringify(payload),
      });
      return { queued: true, payload };
    } catch {
      return { queued: false, payload };
    }
  }

  if (typeof window !== "undefined") {
    console.info("[Lukao Email Service — prêt Supabase]", payload.to, payload.subject);
  }
  return { queued: true, payload };
}

/**
 * Envoie un e-mail de confirmation d'accès à un utilisateur dès que
 * le Super-Admin valide/active son compte dans l'onglet Équipe.
 */
export async function sendAccountApprovedEmail(
  member: { name: string; email?: string; role: string },
  accessToken?: string
): Promise<boolean> {
  if (!member.email) return false;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || (!accessToken && !supabaseAnonKey)) return false;

  const dateStr = formatDateSN(new Date().toISOString());
  const payload = {
    to: member.email,
    subject: `[Lukao.SN] Votre compte ${member.role} est validé !`,
    eventType: "ACCOUNT_APPROVED" as NotificationEventType,
    createdAt: dateStr,
    bodyText: [
      `Bonjour ${member.name},`,
      ``,
      `Bonne nouvelle ! Vos informations ont été vérifiées et validées par l'administration Lukao.SN le ${dateStr}.`,
      `Votre espace ${member.role} est désormais pleinement actif.`,
      ``,
      `Connectez-vous dès maintenant sur Lukao.SN pour commencer.`,
      ``,
      `Support officiel Lukao.SN : +221 78 424 31 60 • lukaoacademy@gmail.com`,
    ].join("\n"),
    metadata: {
      memberName: member.name,
      role: member.role,
    },
  };

  try {
    const resp = await fetch(`${supabaseUrl}/functions/v1/send-order-email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken || supabaseAnonKey}`,
        ...(supabaseAnonKey ? { apikey: supabaseAnonKey } : {}),
      },
      body: JSON.stringify(payload),
    });
    return resp.ok;
  } catch {
    return false;
  }
}

/**
 * Léger signal sonore discret (Web Audio API, sans fichier audio externe)
 * déclenché à l'arrivée d'une nouvelle notification interne.
 */
export function playNotificationPing(): void {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.22);
  } catch {
    // Ignore si le navigateur bloque l'audio avant interaction
  }
}
