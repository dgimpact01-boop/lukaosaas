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
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!supabaseUrl) return { ok: false };

  try {
    if (serviceRoleKey) {
      const admin = createClient(supabaseUrl, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      if (body.action === "check") {
        const { data, error } = await admin
          .from("profiles")
          .select("id, role, telegram_chat_id")
          .eq("id", body.profileId)
          .maybeSingle();
        if (!error && data) {
          return {
            ok: true,
            linked: Boolean(data.telegram_chat_id),
            telegramChatId: data.telegram_chat_id || null,
            role: data.role || null,
          };
        }
      } else {
        const { data, error } = await admin
          .from("profiles")
          .update({ telegram_chat_id: body.chatId })
          .eq("id", body.profileId)
          .select("id, role, telegram_chat_id")
          .maybeSingle();
        if (!error && data) {
          return {
            ok: true,
            linked: true,
            telegramChatId: data.telegram_chat_id,
            role: data.role,
          };
        }
      }
      // Si Voie 1 échoue ou ne trouve rien (ex: clé non service_role / RLS), bascule sur Voie 2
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
    console.warn("[Lukao Telegram sync-link] Erreur DB:", err);
    return { ok: false };
  }
}

type TelegramUpdatesResponse = {
  ok?: boolean;
  error_code?: number;
  result?: Array<{
    update_id?: number;
    message?: {
      text?: string;
      chat?: { id?: number | string };
    };
  }>;
};

async function fetchTelegramUpdates(
  botToken: string
): Promise<TelegramUpdatesResponse> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const resp = await fetch(
      `https://api.telegram.org/bot${botToken}/getUpdates?limit=50&allowed_updates=["message"]`,
      { signal: controller.signal, cache: "no-store" }
    );
    return (await resp.json().catch(() => ({}))) as TelegramUpdatesResponse;
  } finally {
    clearTimeout(timeout);
  }
}

async function handleSyncLink(profileId: string) {
  if (!profileId || !UUID_REGEX.test(profileId)) {
    return NextResponse.json(
      { ok: false, linked: false, error: "Identifiant de profil invalide." },
      { status: 400 }
    );
  }

  // 1. Vérifie d'abord si le profil est déjà lié en base (mis à jour par /api/telegram/webhook en production)
  const check = await callProfileLink({ action: "check", profileId });
  if (check.linked && check.telegramChatId) {
    return NextResponse.json({
      ok: true,
      linked: true,
      telegramChatId: check.telegramChatId,
      source: "database",
    });
  }

  // En production (Vercel / www.lukao.app), le webhook /api/telegram/webhook gère les /start.
  // NE JAMAIS appeler getUpdates ni deleteWebhook en production, sinon cela supprimerait le webhook !
  const isProduction =
    process.env.NODE_ENV === "production" || process.env.VERCEL === "1";
  if (isProduction) {
    return NextResponse.json({ ok: true, linked: false, source: "webhook" });
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!botToken) {
    return NextResponse.json({ ok: true, linked: false });
  }

  // 2. Uniquement en local (localhost), utilise getUpdates pour tester sans domaine public
  let updatesData: TelegramUpdatesResponse = await fetchTelegramUpdates(
    botToken
  ).catch(() => ({}));
  if (!updatesData?.ok && updatesData?.error_code === 409) {
    await fetch(
      `https://api.telegram.org/bot${botToken}/deleteWebhook?drop_pending_updates=false`,
      { cache: "no-store" }
    ).catch(() => {});
    updatesData = await fetchTelegramUpdates(botToken).catch(() => ({}));
  }

  if (!updatesData?.ok || !Array.isArray(updatesData.result)) {
    return NextResponse.json({ ok: true, linked: false });
  }

  // 3. Cherche le message le plus récent contenant `/start <profileId>` (avec ou sans tirets)
  const compactProfileId = profileId.replace(/-/g, "").toLowerCase();
  const matchingUpdate = [...updatesData.result].reverse().find((u) => {
    const txt = (u?.message?.text || "").trim();
    if (!/^\/start(@\w+)?(\s|$)/i.test(txt)) return false;
    const arg = txt.replace(/^\/start(@\w+)?/i, "").trim().replace(/^lk_/i, "").toLowerCase();
    return arg === profileId.toLowerCase() || arg === compactProfileId;
  });

  const matchedChatId = matchingUpdate?.message?.chat?.id
    ? String(matchingUpdate.message.chat.id).trim()
    : "";

  if (!matchedChatId) {
    return NextResponse.json({ ok: true, linked: false });
  }

  // 4. Enregistre le telegram_chat_id dans public.profiles via service role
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
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const profileId = (searchParams.get("profileId") || "").trim();
    return await handleSyncLink(profileId);
  } catch (err) {
    console.error("[Lukao Telegram sync-link GET] Erreur:", err);
    return NextResponse.json({ ok: false, linked: false }, { status: 200 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const profileId =
      typeof body?.profileId === "string" ? body.profileId.trim() : "";
    return await handleSyncLink(profileId);
  } catch (err) {
    console.error("[Lukao Telegram sync-link POST] Erreur:", err);
    return NextResponse.json({ ok: false, linked: false }, { status: 200 });
  }
}
