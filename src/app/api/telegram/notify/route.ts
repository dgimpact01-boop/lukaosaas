import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

type TelegramEventPayload =
  | {
      type: "NEW_ORDER";
      orderId: string;
      vendorName: string;
      itemsSummary: string;
      customerName: string;
      customerPhone: string;
      zone: string;
      totalAmount: number;
      commissionTotal: number;
    }
  | {
      type: "PAYOUT_VALIDATED";
      vendorId?: string;
      vendorName: string;
      vendorChatId?: string;
      amount: number;
      orderIds: string[];
      validatedAt: string;
    }
  | {
      type: "TEST";
      triggeredBy?: string;
    };

function escapeHtml(text: string): string {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatFCFA(amount: number): string {
  const safe = Math.round(Number(amount) || 0);
  return `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 })
    .format(safe)
    .replace(/\u202f|\u00a0/g, " ")} FCFA`;
}

function formatDateTimeSN(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  const safeDate = Number.isNaN(d.getTime()) ? new Date() : d;
  const datePart = new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Africa/Dakar",
  }).format(safeDate);
  const timePart = new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Africa/Dakar",
  }).format(safeDate);
  return `${datePart} à ${timePart}`;
}

function getAdminChatIds(): string[] {
  const rawList: string[] = [];
  if (process.env.TELEGRAM_CHAT_ID) {
    rawList.push(process.env.TELEGRAM_CHAT_ID);
  }
  if (process.env.TELEGRAM_CHAT_IDS) {
    rawList.push(...process.env.TELEGRAM_CHAT_IDS.split(","));
  }
  return Array.from(
    new Set(rawList.map((id) => id.trim()).filter(Boolean))
  );
}

async function fetchDynamicChatIdsFromSupabase(
  params:
    | { mode: "ACTIVE_DRIVERS" }
    | { mode: "VENDOR_BY_NAME_OR_ID"; vendorId?: string; vendorName: string }
): Promise<string[]> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl) return [];

  try {
    // Voie 1 : requête serveur directe si SUPABASE_SERVICE_ROLE_KEY est présente
    if (serviceRoleKey) {
      const admin = createClient(supabaseUrl, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });

      if (params.mode === "ACTIVE_DRIVERS") {
        const { data } = await admin
          .from("profiles")
          .select("role, status, telegram_chat_id")
          .eq("status", "actif")
          .not("telegram_chat_id", "is", null);

        return Array.from(
          new Set(
            (data || [])
              .filter((r) => {
                const role = String(r.role || "").trim().toLowerCase();
                return role === "livreur" || role === "driver";
              })
              .map((r) => String(r.telegram_chat_id || "").trim())
              .filter(Boolean)
          )
        );
      }

      const found: string[] = [];
      if (params.vendorId) {
        const { data } = await admin
          .from("profiles")
          .select("telegram_chat_id")
          .eq("id", params.vendorId)
          .maybeSingle();
        if (data?.telegram_chat_id) {
          found.push(String(data.telegram_chat_id).trim());
        }
      }
      if (found.length === 0 && params.vendorName) {
        const { data } = await admin
          .from("profiles")
          .select("telegram_chat_id")
          .ilike("name", params.vendorName)
          .not("telegram_chat_id", "is", null)
          .limit(3);
        for (const r of data || []) {
          if (r.telegram_chat_id) found.push(String(r.telegram_chat_id).trim());
        }
      }
      return Array.from(new Set(found.filter(Boolean)));
    }

    // Voie 2 : relais serveur-à-serveur vers l'Edge Function get-telegram-targets
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const resp = await fetch(`${supabaseUrl}/functions/v1/get-telegram-targets`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(anonKey ? { apikey: anonKey, Authorization: `Bearer ${anonKey}` } : {}),
        },
        body: JSON.stringify(params),
        signal: controller.signal,
        cache: "no-store",
      });
      const data = await resp.json().catch(() => ({}));
      if (Array.isArray(data?.chatIds)) {
        return data.chatIds.map((x: unknown) => String(x || "").trim()).filter(Boolean);
      }
      return [];
    } finally {
      clearTimeout(timeout);
    }
  } catch (err) {
    console.warn("[Lukao Telegram] Lookup dynamique Supabase ignoré:", err);
    return [];
  }
}

function buildMessage(payload: TelegramEventPayload): string | null {
  if (payload.type === "NEW_ORDER") {
    return [
      `🛒 <b>Nouvelle commande Lukao</b> — <code>${escapeHtml(payload.orderId)}</code>`,
      ``,
      `👤 <b>Vendeur :</b> ${escapeHtml(payload.vendorName || "Vendeur")}`,
      `📦 <b>Produit(s) :</b> ${escapeHtml(payload.itemsSummary)}`,
      `🧑 <b>Client :</b> ${escapeHtml(payload.customerName)}`,
      `📞 <b>Téléphone :</b> ${escapeHtml(payload.customerPhone)}`,
      `📍 <b>Zone :</b> ${escapeHtml(payload.zone)}`,
      `💰 <b>Total client :</b> ${escapeHtml(formatFCFA(payload.totalAmount))}`,
      `🎯 <b>Gain vendeur :</b> +${escapeHtml(formatFCFA(payload.commissionTotal))}`,
    ].join("\n");
  }

  if (payload.type === "PAYOUT_VALIDATED") {
    const ordersLabel =
      payload.orderIds && payload.orderIds.length > 0
        ? payload.orderIds.map((id) => `<code>${escapeHtml(id)}</code>`).join(", ")
        : "—";
    return [
      `💸 <b>Versement vendeur validé</b>`,
      ``,
      `👤 <b>Vendeur réglé :</b> ${escapeHtml(payload.vendorName)}`,
      `💰 <b>Montant versé :</b> ${escapeHtml(formatFCFA(payload.amount))}`,
      `🧾 <b>Commande(s) réglée(s) :</b> ${ordersLabel}`,
      `📅 <b>Validé le :</b> ${escapeHtml(formatDateTimeSN(payload.validatedAt))}`,
      `✅ <b>Statut :</b> Règlement confirmé par Lukao`,
    ].join("\n");
  }

  if (payload.type === "TEST") {
    return [
      `✅ <b>Test notifications Telegram — Lukao</b>`,
      ``,
      `La connexion sécurisée avec votre espace Super-Admin est opérationnelle.`,
      `👤 <b>Déclenché par :</b> ${escapeHtml(payload.triggeredBy || "Super-Admin")}`,
      `📅 <b>Date :</b> ${escapeHtml(formatDateTimeSN())}`,
    ].join("\n");
  }

  return null;
}

export async function POST(request: Request) {
  try {
    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const adminChatIds = getAdminChatIds();

    if (!botToken) {
      console.warn("[Lukao Telegram] TELEGRAM_BOT_TOKEN non configuré.");
      return NextResponse.json(
        { ok: false, skipped: true, reason: "Configuration Telegram manquante." },
        { status: 200 }
      );
    }

    const payload = (await request.json().catch(() => null)) as TelegramEventPayload | null;
    if (!payload || !payload.type) {
      return NextResponse.json(
        { ok: false, error: "Type d'événement Telegram manquant." },
        { status: 400 }
      );
    }

    const text = buildMessage(payload);
    if (!text) {
      return NextResponse.json(
        { ok: false, error: "Type d'événement Telegram non reconnu." },
        { status: 400 }
      );
    }

    // Routage intelligent des destinataires (toujours dédupliqués)
    const targetIds = new Set<string>();

    if (payload.type === "TEST") {
      adminChatIds.forEach((id) => targetIds.add(id));
    } else if (payload.type === "NEW_ORDER") {
      adminChatIds.forEach((id) => targetIds.add(id));
      const driverChatIds = await fetchDynamicChatIdsFromSupabase({
        mode: "ACTIVE_DRIVERS",
      });
      driverChatIds.forEach((id) => targetIds.add(id));
    } else if (payload.type === "PAYOUT_VALIDATED") {
      // STRICT : envoyer UNIQUEMENT au telegram_chat_id du vendeur concerné (aucun fallback vers l'Admin)
      if (payload.vendorChatId?.trim()) {
        targetIds.add(payload.vendorChatId.trim());
      }
      const vendorChatIds = await fetchDynamicChatIdsFromSupabase({
        mode: "VENDOR_BY_NAME_OR_ID",
        vendorId: payload.vendorId,
        vendorName: payload.vendorName,
      });
      vendorChatIds.forEach((id) => targetIds.add(id));

      if (targetIds.size === 0) {
        console.log(
          `[Telegram Versement] vendorId=${payload.vendorId || "N/A"} vendorName="${payload.vendorName}" chatId=NONE status=SKIPPED_NOT_LINKED`
        );
        return NextResponse.json(
          {
            ok: false,
            skipped: true,
            vendorNotLinked: true,
            reason: `Le vendeur ${payload.vendorName} n'a pas encore lié son compte Telegram.`,
          },
          { status: 200 }
        );
      }
    }

    const recipients = Array.from(targetIds);
    if (recipients.length === 0) {
      return NextResponse.json(
        { ok: false, skipped: true, reason: "Aucun destinataire Telegram configuré." },
        { status: 200 }
      );
    }

    const results = await Promise.all(
      recipients.map(async (chatId) => {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        try {
          const resp = await fetch(
            `https://api.telegram.org/bot${botToken}/sendMessage`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                chat_id: chatId,
                text,
                parse_mode: "HTML",
                disable_web_page_preview: true,
              }),
              signal: controller.signal,
            }
          );
          const data = await resp.json().catch(() => ({}));
          if (!resp.ok || !data?.ok) {
            console.error(
              `[Lukao Telegram] Échec envoi vers chat ${chatId}:`,
              data?.description || resp.status
            );
            return { chatId, ok: false, error: data?.description || `HTTP ${resp.status}` };
          }
          return { chatId, ok: true };
        } catch (err) {
          console.error(`[Lukao Telegram] Erreur réseau vers chat ${chatId}:`, err);
          return { chatId, ok: false, error: "Timeout ou erreur réseau Telegram" };
        } finally {
          clearTimeout(timeout);
        }
      })
    );

    const sentCount = results.filter((r) => r.ok).length;
    const firstError = results.find((r) => !r.ok)?.error;

    if (payload.type === "PAYOUT_VALIDATED") {
      console.log(
        `[Telegram Versement] vendorId=${payload.vendorId || "N/A"} vendorName="${payload.vendorName}" chatId=${recipients.join(",")} status=${sentCount > 0 ? "SENT" : `FAILED(${firstError || "unknown"})`}`
      );
    }

    return NextResponse.json({
      ok: sentCount > 0,
      sentCount,
      totalRecipients: recipients.length,
      ...(firstError && sentCount === 0 ? { error: `Telegram : ${firstError}` } : {}),
    });
  } catch (err) {
    console.error("[Lukao Telegram] Erreur inattendue route /api/telegram/notify:", err);
    return NextResponse.json(
      { ok: false, error: "Erreur serveur Telegram" },
      { status: 200 }
    );
  }
}
