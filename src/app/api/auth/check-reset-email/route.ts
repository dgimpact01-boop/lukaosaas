import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const rawEmail =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!rawEmail || !EMAIL_REGEX.test(rawEmail)) {
      return NextResponse.json(
        {
          validFormat: false,
          exists: false,
          error:
            "Erreur dans l'adresse e-mail : vérifiez l'orthographe et réessayez.",
        },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl) {
      return NextResponse.json(
        { error: "Configuration Supabase manquante sur le serveur." },
        { status: 500 }
      );
    }

    // Voie 1 : vérification directe côté serveur Next.js si SUPABASE_SERVICE_ROLE_KEY est définie
    if (serviceRoleKey) {
      const admin = createClient(supabaseUrl, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });

      const { data: profileMatch } = await admin
        .from("profiles")
        .select("id")
        .ilike("email", rawEmail)
        .limit(1)
        .maybeSingle();

      if (profileMatch?.id) {
        return NextResponse.json({ validFormat: true, exists: true });
      }

      let page = 1;
      let found = false;
      while (page <= 10) {
        const { data, error } = await admin.auth.admin.listUsers({
          page,
          perPage: 1000,
        });
        if (error || !data?.users?.length) break;
        if (
          data.users.some(
            (u) => (u.email || "").trim().toLowerCase() === rawEmail
          )
        ) {
          found = true;
          break;
        }
        if (data.users.length < 1000) break;
        page += 1;
      }

      return NextResponse.json({ validFormat: true, exists: found });
    }

    // Voie 2 : relais serveur-à-serveur vers l'Edge Function sécurisée Supabase (qui détient service_role)
    const edgeResp = await fetch(
      `${supabaseUrl}/functions/v1/check-reset-email`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(anonKey ? { apikey: anonKey, Authorization: `Bearer ${anonKey}` } : {}),
        },
        body: JSON.stringify({ email: rawEmail }),
        cache: "no-store",
      }
    );

    const edgeData = await edgeResp.json().catch(() => ({}));
    if (!edgeResp.ok) {
      return NextResponse.json(
        {
          validFormat: edgeData?.validFormat ?? true,
          exists: false,
          error:
            edgeData?.error ||
            "Impossible de vérifier l'adresse e-mail pour le moment.",
        },
        { status: edgeResp.status }
      );
    }

    return NextResponse.json({
      validFormat: true,
      exists: Boolean(edgeData?.exists),
    });
  } catch (err) {
    console.error("[API /api/auth/check-reset-email] Erreur:", err);
    return NextResponse.json(
      { error: "Erreur lors de la vérification de l'adresse e-mail." },
      { status: 500 }
    );
  }
}
