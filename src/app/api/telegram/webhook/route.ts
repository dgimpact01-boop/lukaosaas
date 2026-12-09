import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function saveTelegramChatIdForProfile(
  profileId: string,
  chatId: string
): Promise<{ ok: boolean; role?: string | null }> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl) return { ok: false };

  try {
    if (serviceRoleKey) {
      const admin = createClient(supabaseUrl, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const { data, error } = await admin
        .from("profiles")
        .update({ telegram_chat_id: chatId })
        .eq("id", profileId)
        .select("id, role")
        .maybeSingle();
      if (error || !data) return { ok: false };
      return { ok: true, role: data.role };
    }

    const resp = await fetch(`${supabaseUrl}/functions/v1/link-telegram-profile`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(anonKey ? { apikey: anonKey, Authorization: `Bearer ${anonKey}` } : {}),
      },
      body: JSON.stringify({ action: "link", profileId, chatId }),
      cache: "no-store",
    });
    const data = await resp.json().catch(() => ({}));
    return { ok: Boolean(data?.ok), role: data?.role || null };
  } catch (err) {
    console.error("[Lukao Telegram Webhook] Erreur sauvegarde profil:", err);
    return { ok: false };
  }
}

async function sendConfirmationMessage(
  botToken: string,
  chatId: string,
  role?: string | null
) {
  const isDriver = (role || "").toLowerCase() === "livreur";
  const text = isDriver
    ? "✅ Votre compte Lukao est maintenant synchronisé ! Vous recevrez ici vos notifications de nouvelles commandes et livraisons."
    : "✅ Votre compte Lukao est maintenant synchronisé ! Vous recevrez ici vos notifications de versement.";

  await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
    }),
  }).catch((err) => {
    console.warn("[Lukao Telegram Webhook] Erreur envoi confirmation:", err);
  });
}

export async function POST(request: Request) {
  try {
    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const update = await request.json().catch(() => null);
    const message = update?.message;
    const text = typeof message?.text === "string" ? message.text.trim() : "";
    const chatId = message?.chat?.id ? String(message.chat.id).trim() : "";

    if (!text.startsWith("/start") || !chatId) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const parts = text.split(/\s+/);
    const profileId = (parts[1] || "").trim();

    if (!profileId || !UUID_REGEX.test(profileId)) {
      if (botToken) {
        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text: "👋 Bienvenue sur Lukao ! Pour relier automatiquement votre compte, ouvrez votre Profil dans l'application Lukao puis cliquez sur « Activer mes alertes Telegram ».",
          }),
        }).catch(() => {});
      }
      return NextResponse.json({ ok: true, linked: false });
    }

    const saved = await saveTelegramChatIdForProfile(profileId, chatId);
    if (saved.ok && botToken) {
      await sendConfirmationMessage(botToken, chatId, saved.role);
    }

    return NextResponse.json({
      ok: saved.ok,
      linked: saved.ok,
      profileId,
      chatId,
    });
  } catch (err) {
    console.error("[Lukao Telegram Webhook] Erreur:", err);
    return NextResponse.json({ ok: true });
  }
}
