import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

type VendorOrderAlertStatus = "Confirmée" | "Livrée" | "Annulée";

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
      type: "ORDER_STATUS_UPDATE";
      orderId: string;
      status: VendorOrderAlertStatus;
      itemsSummary: string;
      commissionTotal: number;
      vendorId?: string;
      vendorName: string;
      vendorChatId?: string;
      cancellationReason?: string;
      pendingBalance?: number;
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

// Garde-fou anti-doublon en mémoire (en complément de la table atomique public.telegram_order_alerts)
const memorySentOrderAlerts = new Set<string>();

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

function buildMessage(
  payload: TelegramEventPayload,
  computedPendingBalance?: number
): string | null {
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

  if (payload.type === "ORDER_STATUS_UPDATE") {
    const balance =
      typeof computedPendingBalance === "number"
        ? computedPendingBalance
        : Number(payload.pendingBalance) || 0;

    if (payload.status === "Confirmée") {
      return [
        `✅ <b>Commande confirmée</b> — <code>${escapeHtml(payload.orderId)}</code>`,
        `📦 ${escapeHtml(payload.itemsSummary)}`,
        `🎯 Commission : +${escapeHtml(formatFCFA(payload.commissionTotal))}`,
        `💰 Solde en attente : <b>${escapeHtml(formatFCFA(balance))}</b>`,
      ].join("\n");
    }

    if (payload.status === "Livrée") {
      return [
        `🎉 <b>Commande livrée !</b> — <code>${escapeHtml(payload.orderId)}</code>`,
        `📦 ${escapeHtml(payload.itemsSummary)}`,
        `💵 Commission créditée : <b>+${escapeHtml(formatFCFA(payload.commissionTotal))}</b>`,
        `💰 Nouveau solde en attente : <b>${escapeHtml(formatFCFA(balance))}</b>`,
      ].join("\n");
    }

    if (payload.status === "Annulée") {
      const reason = payload.cancellationReason?.trim();
      const lines = [
        `❌ <b>Commande annulée</b> — <code>${escapeHtml(payload.orderId)}</code>`,
        `📦 ${escapeHtml(payload.itemsSummary)}`,
      ];
      if (reason) {
        lines.push(`📝 Motif : ${escapeHtml(reason)}`);
      }
      lines.push(`💰 Solde en attente : <b>${escapeHtml(formatFCFA(balance))}</b>`);
      return lines.join("\n");
    }

    return null;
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

async function resolveVendorContextForOrderStatus(payload: {
  orderId: string;
  status: VendorOrderAlertStatus;
  commissionTotal: number;
  vendorId?: string;
  vendorName: string;
  vendorChatId?: string;
  pendingBalance?: number;
}): Promise<{
  chatIds: string[];
  pendingBalance: number;
  resolvedVendorId?: string;
}> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const chatSet = new Set<string>();
  if (payload.vendorChatId?.trim()) {
    chatSet.add(payload.vendorChatId.trim());
  }

  let resolvedVendorId = payload.vendorId?.trim() || undefined;
  let resolvedVendorName = payload.vendorName?.trim() || "";
  let pendingBalance =
    typeof payload.pendingBalance === "number" ? payload.pendingBalance : 0;

  if (supabaseUrl && serviceRoleKey) {
    try {
      const admin = createClient(supabaseUrl, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });

      // 1. Résoudre vendor_id / vendor_name depuis la commande si manquant (ex. action Livreur)
      if (!resolvedVendorId || !resolvedVendorName) {
        const { data: orderRow } = await admin
          .from("orders")
          .select("vendor_id, vendor_name")
          .eq("id", payload.orderId)
          .maybeSingle();
        if (orderRow?.vendor_id && !resolvedVendorId) {
          resolvedVendorId = String(orderRow.vendor_id).trim();
        }
        if (orderRow?.vendor_name && !resolvedVendorName) {
          resolvedVendorName = String(orderRow.vendor_name).trim();
        }
      }

      // 2. Récupérer le telegram_chat_id du vendeur
      if (resolvedVendorId) {
        const { data: prof } = await admin
          .from("profiles")
          .select("telegram_chat_id")
          .eq("id", resolvedVendorId)
          .maybeSingle();
        if (prof?.telegram_chat_id) {
          chatSet.add(String(prof.telegram_chat_id).trim());
        }
      }
      if (chatSet.size === 0 && resolvedVendorName) {
        const { data: profs } = await admin
          .from("profiles")
          .select("id, telegram_chat_id")
          .ilike("name", resolvedVendorName)
          .not("telegram_chat_id", "is", null)
          .limit(2);
        for (const p of profs || []) {
          if (p.telegram_chat_id) chatSet.add(String(p.telegram_chat_id).trim());
          if (!resolvedVendorId && p.id) resolvedVendorId = String(p.id).trim();
        }
      }

      // 3. Calculer le solde en attente exact (livrées / cash encaissé non encore versées + primes parrainage)
      if (resolvedVendorId || resolvedVendorName) {
        const ordersQuery = admin
          .from("orders")
          .select(
            "id, commission_total, delivery_status, cash_collected_by_lukao, vendor_paid, is_archived"
          )
          .eq("vendor_paid", false);

        const { data: vendorOrders } = resolvedVendorId
          ? await ordersQuery.eq("vendor_id", resolvedVendorId)
          : await ordersQuery.ilike("vendor_name", resolvedVendorName);

        let ordersPayable = 0;
        let sawTargetOrder = false;

        for (const row of vendorOrders || []) {
          if (row.is_archived) continue;
          const isTarget = row.id === payload.orderId;
          if (isTarget) sawTargetOrder = true;

          // Pour la commande qui vient de transiter, utiliser le nouveau statut (évite toute course avec l'UPDATE client)
          const effectiveStatus = isTarget
            ? payload.status
            : String(row.delivery_status || "");
          const isDeliveredOrCollected =
            effectiveStatus === "Livrée" ||
            effectiveStatus === "Livré" ||
            (!isTarget && Boolean(row.cash_collected_by_lukao));

          if (isDeliveredOrCollected) {
            ordersPayable += Number(row.commission_total) || 0;
          }
        }

        if (!sawTargetOrder && payload.status === "Livrée") {
          ordersPayable += Number(payload.commissionTotal) || 0;
        }

        let unpaidBonuses = 0;
        if (resolvedVendorId) {
          const { data: bonusRows } = await admin
            .from("referral_bonuses")
            .select("amount")
            .eq("referrer_id", resolvedVendorId)
            .eq("status", "a_payer");
          for (const b of bonusRows || []) {
            unpaidBonuses += Number(b.amount) || 0;
          }
        }

        pendingBalance = ordersPayable + unpaidBonuses;
      }
    } catch (err) {
      console.warn("[Lukao Telegram] Calcul contexte statut vendeur ignoré:", err);
    }
  }

  if (chatSet.size === 0) {
    const fallbackIds = await fetchDynamicChatIdsFromSupabase({
      mode: "VENDOR_BY_NAME_OR_ID",
      vendorId: resolvedVendorId,
      vendorName: resolvedVendorName,
    });
    fallbackIds.forEach((id) => chatSet.add(id));
  }

  return {
    chatIds: Array.from(chatSet),
    pendingBalance,
    resolvedVendorId,
  };
}

async function claimOrderStatusDedup(
  orderId: string,
  status: VendorOrderAlertStatus
): Promise<{ claimed: boolean; usedDb: boolean }> {
  const key = `${orderId}::${status}`;
  if (memorySentOrderAlerts.has(key)) {
    return { claimed: false, usedDb: false };
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (supabaseUrl && serviceRoleKey) {
    try {
      const admin = createClient(supabaseUrl, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const { error } = await admin.from("telegram_order_alerts").insert({
        order_id: orderId,
        status_key: status,
      });
      if (error) {
        if (error.code === "23505") {
          memorySentOrderAlerts.add(key);
          return { claimed: false, usedDb: true };
        }
        console.warn("[Lukao Telegram] Erreur dedup DB (repli mémoire):", error.message);
      } else {
        memorySentOrderAlerts.add(key);
        return { claimed: true, usedDb: true };
      }
    } catch (err) {
      console.warn("[Lukao Telegram] Exception dedup DB (repli mémoire):", err);
    }
  }

  memorySentOrderAlerts.add(key);
  return { claimed: true, usedDb: false };
}

async function releaseOrderStatusDedup(
  orderId: string,
  status: VendorOrderAlertStatus,
  usedDb: boolean
): Promise<void> {
  const key = `${orderId}::${status}`;
  memorySentOrderAlerts.delete(key);
  if (!usedDb) return;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) return;
  try {
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    await admin
      .from("telegram_order_alerts")
      .delete()
      .eq("order_id", orderId)
      .eq("status_key", status);
  } catch {
    // silencieux
  }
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

    // Routage intelligent des destinataires (toujours dédupliqués)
    const targetIds = new Set<string>();
    let computedPendingBalance: number | undefined;
    let dedupClaim: { orderId: string; status: VendorOrderAlertStatus; usedDb: boolean } | null =
      null;

    if (payload.type === "TEST") {
      adminChatIds.forEach((id) => targetIds.add(id));
    } else if (payload.type === "NEW_ORDER") {
      adminChatIds.forEach((id) => targetIds.add(id));
      const driverChatIds = await fetchDynamicChatIdsFromSupabase({
        mode: "ACTIVE_DRIVERS",
      });
      driverChatIds.forEach((id) => targetIds.add(id));
    } else if (payload.type === "ORDER_STATUS_UPDATE") {
      const ctx = await resolveVendorContextForOrderStatus(payload);
      computedPendingBalance = ctx.pendingBalance;
      ctx.chatIds.forEach((id) => targetIds.add(id));

      if (targetIds.size === 0) {
        console.log(
          `[Telegram Statut] orderId=${payload.orderId} status=${payload.status} vendor="${payload.vendorName}" chatId=NONE status=SKIPPED_NOT_LINKED`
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

      // Anti-doublon atomique par (orderId, status) quel que soit l'acteur
      const claim = await claimOrderStatusDedup(payload.orderId, payload.status);
      if (!claim.claimed) {
        console.log(
          `[Telegram Statut] orderId=${payload.orderId} status=${payload.status} status=SKIPPED_DUPLICATE`
        );
        return NextResponse.json(
          {
            ok: true,
            skipped: true,
            duplicate: true,
            reason: "Alerte déjà envoyée pour cette transition de statut.",
          },
          { status: 200 }
        );
      }
      dedupClaim = {
        orderId: payload.orderId,
        status: payload.status,
        usedDb: claim.usedDb,
      };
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

    const text = buildMessage(payload, computedPendingBalance);
    if (!text) {
      if (dedupClaim) {
        await releaseOrderStatusDedup(
          dedupClaim.orderId,
          dedupClaim.status,
          dedupClaim.usedDb
        );
      }
      return NextResponse.json(
        { ok: false, error: "Type d'événement Telegram non reconnu." },
        { status: 400 }
      );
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

    if (dedupClaim && sentCount === 0) {
      await releaseOrderStatusDedup(
        dedupClaim.orderId,
        dedupClaim.status,
        dedupClaim.usedDb
      );
    }

    if (payload.type === "ORDER_STATUS_UPDATE") {
      console.log(
        `[Telegram Statut] orderId=${payload.orderId} status=${payload.status} vendor="${payload.vendorName}" chatId=${recipients.join(",")} result=${sentCount > 0 ? "SENT" : `FAILED(${firstError || "unknown"})`}`
      );
    }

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
