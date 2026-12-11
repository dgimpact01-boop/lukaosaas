import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const COMPACT_UUID_REGEX = /^[0-9a-f]{32}$/i;

function normalizeProfileUuid(raw: string): string | null {
  const cleaned = raw.trim().replace(/^lk_/i, "");
  if (UUID_REGEX.test(cleaned)) {
    return cleaned.toLowerCase();
  }
  if (COMPACT_UUID_REGEX.test(cleaned)) {
    const h = cleaned.toLowerCase();
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }
  return null;
}

async function sendTelegramReply(botToken: string, chatId: string, text: string) {
  try {
    const resp = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text,
        }),
      }
    );
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data?.ok) {
      console.error(
        `[Lukao Telegram Webhook] Échec réponse vers chat ${chatId}:`,
        data?.description || resp.status
      );
    }
  } catch (err) {
    console.error("[Lukao Telegram Webhook] Erreur réseau sendMessage:", err);
  }
}

async function saveTelegramChatIdForProfile(
  profileId: string,
  chatId: string
): Promise<{ ok: boolean; role?: string | null; error?: string }> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!supabaseUrl) {
    console.error("[Lukao Telegram Webhook] NEXT_PUBLIC_SUPABASE_URL manquant.");
    return { ok: false, error: "missing_supabase_url" };
  }

  try {
    // Voie 1 : client Supabase service_role directement côté serveur
    if (serviceRoleKey) {
      const admin = createClient(supabaseUrl, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });

      // Recherche par id (public.profiles.id) puis par auth_user_id si besoin
      const byId = await admin
        .from("profiles")
        .update({ telegram_chat_id: chatId })
        .eq("id", profileId)
        .select("id, role")
        .maybeSingle();

      if (!byId.error && byId.data) {
        return { ok: true, role: byId.data.role };
      }

      const byAuth = await admin
        .from("profiles")
        .update({ telegram_chat_id: chatId })
        .eq("auth_user_id", profileId)
        .select("id, role")
        .maybeSingle();

      if (!byAuth.error && byAuth.data) {
        return { ok: true, role: byAuth.data.role };
      }

      console.warn(
        `[Lukao Telegram Webhook] Voie 1 sans résultat pour ${profileId} (${byId.error?.message || "0 ligne / RLS"}), bascule vers Edge Function link-telegram-profile.`
      );
    }

    // Voie 2 : fallback automatique via l'Edge Function Supabase (qui possède la vraie clé service_role)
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
    if (!resp.ok || !data?.ok) {
      console.error(
        `[Lukao Telegram Webhook] Échec Edge Function link-telegram-profile (${profileId}):`,
        data?.error || resp.status
      );
      return { ok: false, error: data?.error || `HTTP ${resp.status}` };
    }
    return { ok: true, role: data?.role || null };
  } catch (err) {
    console.error("[Lukao Telegram Webhook] Exception sauvegarde profil:", err);
    return { ok: false, error: "exception" };
  }
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    webhook: "ready",
    bot: "@lukao_sn_bot",
  });
}

export async function POST(request: Request) {
  try {
    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const update = await request.json().catch(() => null);
    const message = update?.message;
    const rawText = typeof message?.text === "string" ? message.text.trim() : "";
    const chatId = message?.chat?.id ? String(message.chat.id).trim() : "";

    if (!chatId || !/^\/start(@\w+)?(\s|$)/i.test(rawText)) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    // Extrait proprement le paramètre après `/start` (gère `/start <id>` et `/start@lukao_sn_bot <id>`)
    const param = rawText.replace(/^\/start(@\w+)?/i, "").trim();

    if (!param) {
      console.log(`[Lukao Telegram Webhook] /start sans paramètre reçu de chat=${chatId}`);
      if (botToken) {
        await sendTelegramReply(
          botToken,
          chatId,
          "👋 Bienvenue sur Lukao !\n\nPour connecter votre compte automatiquement, ouvrez votre espace Profil sur www.lukao.app puis appuyez sur « Activer mes alertes Telegram »."
        );
      }
      return NextResponse.json({ ok: true, linked: false, reason: "missing_param" });
    }

    const normalizedProfileId = normalizeProfileUuid(param);
    if (!normalizedProfileId) {
      console.warn(
        `[Lukao Telegram Webhook] Paramètre /start invalide reçu de chat=${chatId}: "${param}"`
      );
      if (botToken) {
        await sendTelegramReply(
          botToken,
          chatId,
          "⚠️ Ce lien de connexion Lukao est invalide ou expiré. Retournez dans votre Profil sur www.lukao.app et cliquez à nouveau sur « Activer mes alertes Telegram »."
        );
      }
      return NextResponse.json({ ok: true, linked: false, reason: "invalid_param" });
    }

    const saved = await saveTelegramChatIdForProfile(normalizedProfileId, chatId);

    if (saved.ok) {
      console.log(
        `[Lukao Telegram Webhook] Liaison réussie profileId=${normalizedProfileId} chatId=${chatId} role=${saved.role || "unknown"}`
      );
      if (botToken) {
        const isDriver = (saved.role || "").toLowerCase() === "livreur";
        const confirmText = isDriver
          ? "✅ Votre compte Livreur Lukao.SN est maintenant connecté aux alertes Telegram ! Vous recevrez ici vos notifications de nouvelles commandes et livraisons."
          : "✅ Votre compte Vendeur Lukao.SN est maintenant connecté aux alertes Telegram ! Vous recevrez ici vos notifications de versement.";
        await sendTelegramReply(botToken, chatId, confirmText);
      }
      return NextResponse.json({
        ok: true,
        linked: true,
        profileId: normalizedProfileId,
        chatId,
      });
    }

    // Compte introuvable ou erreur DB -> réponse claire dans Telegram (jamais silencieux)
    if (botToken) {
      await sendTelegramReply(
        botToken,
        chatId,
        "⚠️ Impossible de relier ce compte Lukao pour le moment (lien expiré ou compte introuvable). Rouvrez votre Profil sur www.lukao.app et réessayez."
      );
    }

    return NextResponse.json({
      ok: false,
      linked: false,
      profileId: normalizedProfileId,
      error: saved.error || "link_failed",
    });
  } catch (err) {
    console.error("[Lukao Telegram Webhook] Erreur inattendue:", err);
    return NextResponse.json({ ok: true });
  }
}
