"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { AuthGate } from "@/components/auth/AuthGate";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    const initRecoverySession = async () => {
      try {
        if (typeof window !== "undefined") {
          window.sessionStorage.setItem("lukao_password_recovery", "1");
        }
        const supabase = getSupabaseBrowserClient();
        const searchParams =
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search)
            : null;
        const tokenHash = searchParams?.get("token_hash");
        const typeParam = searchParams?.get("type");
        const codeParam = searchParams?.get("code");

        if (tokenHash && typeParam === "recovery") {
          await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: "recovery",
          });
        } else if (codeParam) {
          const {
            data: { session },
          } = await supabase.auth.getSession();
          if (!session) {
            await supabase.auth.exchangeCodeForSession(codeParam);
          }
        } else {
          // Déclenche le parsing du hash #access_token=...&type=recovery
          await supabase.auth.getSession();
        }
      } catch (err) {
        console.error("[Lukao] Erreur initialisation récupération mot de passe:", err);
      } finally {
        if (active) setReady(true);
      }
    };

    void initRecoverySession();

    return () => {
      active = false;
    };
  }, []);

  if (!ready) {
    return (
      <div className="min-h-screen bg-[#F8F7F6] flex flex-col items-center justify-center gap-3 p-4">
        <div className="w-14 h-14 rounded-2xl bg-white border border-[#E5E7EB] flex items-center justify-center overflow-hidden p-1 shadow-xs">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icon-192.png"
            alt="Logo LUKAO"
            className="w-full h-full object-contain"
          />
        </div>
        <div className="flex items-center gap-2 text-xs font-bold text-nuit-500">
          <Loader2 className="w-4 h-4 animate-spin text-nuit" />
          <span>Vérification de votre lien de réinitialisation...</span>
        </div>
      </div>
    );
  }

  return (
    <AuthGate
      initialMode="reset_password"
      onPasswordResetComplete={() => {
        if (typeof window !== "undefined") {
          window.sessionStorage.removeItem("lukao_password_recovery");
          window.localStorage.removeItem("lukao_pending_recovery");
        }
        router.replace("/");
      }}
      onAuthenticated={() => {
        router.replace("/");
      }}
    />
  );
}
