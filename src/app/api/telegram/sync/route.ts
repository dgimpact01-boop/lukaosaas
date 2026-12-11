import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function callProfileLink(
  body:
    | { action: "check"; profileId: string }
    | { action: "link"; profileId: string; chatId: string }
): Promise<{
  ok: boolean;
  linked?: boolean;
  telegramChatId?: string | null;
  role?: string | null;
}> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl) return { ok: false };

  try {
    if (serviceRoleKey) {
      const admin = createClient(supabaseUrl, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      if (body.action === "check") {
        const { data } = await admin
          .from("profiles")
          .select("id, role, telegram_chat_id")
          .eq("id", body.profileId)
          .maybeSingle();
        return {
          ok: true,
          linked: Boolean(data?.telegram_chat_id),
          telegramChatId: data?.telegram_chat_id || null,
          role: data?.role || null,
        };
      }
      const { data, error } = await admin
        .from("profiles")
        .update({ telegram_chat_id: body.chatId })
        .eq("id", body.profileId)
        .select("id, role, telegram_chat_id")
        .maybeSingle();
      if (error || !data) return { ok: false };
      return {
        ok: true,
        linked: true,
        telegramChatId: data.telegram_chat_id,
        role: data.role,
      };
    }

    const resp = await fetch(`${supabaseUrl}/functions/v1/link-telegram-profile`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(anonKey ? { apikey: anonKey, Authorization: `Bearer ${anonKey}` } : {}),
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    return (await resp.json().catch(() => ({ ok: false }))) as {
      ok: boolean;
      linked?: boolean;
      telegramChatId?: string | null;
      role?: string | null;
    };
  } catch (err) {
    console.warn("[Lukao Telegram Sync] Erreur DB:", err);
    return { ok: false };
  }
}

/**
 * Route de vérification & synchronisation locale (getUpdates) pour localhost et polling 3s :
 * 1. Vérifie d'abord si le profil a déjà été lié par le webhook en base.
 * 2. Sinon, interroge Telegram getUpdates pour détecter `/start <profileId>`,
 *    enregistre `telegram_chat_id` dans `public.profiles` et envoie la confirmation Telegram.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const profileId =
      typeof body?.profileId === "string" ? body.profileId.trim() : "";

    if (!profileId || !UUID_REGEX.test(profileId)) {
      return NextResponse.json(
        { ok: false, linked: false, error: "Identifiant de profil invalide." },
        { status: 400 }
      );
    }

    // 1. Vérifie si déjà synchronisé en base (ex: via webhook en production)
    const check = await callProfileLink({ action: "check", profileId });
    if (check.linked && check.telegramChatId) {
      return NextResponse.json({
        ok: true,
        linked: true,
        telegramChatId: check.telegramChatId,
        source: "database",
      });
    }

    // En production, ne jamais appeler getUpdates (conflit avec /api/telegram/webhook)
    if (process.env.NODE_ENV === "production" || process.env.VERCEL === "1") {
      return NextResponse.json({ ok: true, linked: false, source: "webhook" });
    }

    // 2. Fallback getUpdates (fonctionne en local sur localhost sans domaine public)
    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
    if (!botToken) {
      return NextResponse.json({ ok: true, linked: false });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    let updatesData: {
      ok?: boolean;
      result?: Array<{
        update_id?: number;
        message?: {
          text?: string;
          chat?: { id?: number | string };
        };
      }>;
    } = {};

    try {
      const resp = await fetch(
        `https://api.telegram.org/bot${botToken}/getUpdates?limit=30&allowed_updates=["message"]`,
        { signal: controller.signal, cache: "no-store" }
      );
      updatesData = await resp.json().catch(() => ({}));
    } catch {
      return NextResponse.json({ ok: true, linked: false });
    } finally {
      clearTimeout(timeout);
    }

    if (!updatesData?.ok || !Array.isArray(updatesData.result)) {
      return NextResponse.json({ ok: true, linked: false });
    }

    // Cherche le message le plus récent contenant `/start <profileId>`
    const matchingUpdate = [...updatesData.result].reverse().find((u) => {
      const txt = (u?.message?.text || "").trim();
      if (!txt.startsWith("/start")) return false;
      const arg = (txt.split(/\s+/)[1] || "").trim();
      return arg.toLowerCase() === profileId.toLowerCase();
    });

    const matchedChatId = matchingUpdate?.message?.chat?.id
      ? String(matchingUpdate.message.chat.id).trim()
      : "";

    if (!matchedChatId) {
      return NextResponse.json({ ok: true, linked: false });
    }

    const linkedRes = await callProfileLink({
      action: "link",
      profileId,
      chatId: matchedChatId,
    });

    if (linkedRes.ok) {
      const isDriver = (linkedRes.role || "").toLowerCase() === "livreur";
      const confirmText = isDriver
        ? "✅ Votre compte Lukao est maintenant synchronisé ! Vous recevrez ici vos notifications de nouvelles commandes et livraisons."
        : "✅ Votre compte Lukao est maintenant synchronisé ! Vous recevrez ici vos notifications de versement.";

      await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: matchedChatId,
          text: confirmText,
        }),
      }).catch(() => {});

      return NextResponse.json({
        ok: true,
        linked: true,
        telegramChatId: matchedChatId,
        source: "getUpdates",
      });
    }

    return NextResponse.json({ ok: true, linked: false });
  } catch (err) {
    console.error("[Lukao Telegram Sync] Erreur:", err);
    return NextResponse.json({ ok: false, linked: false }, { status: 200 });
  }
}
