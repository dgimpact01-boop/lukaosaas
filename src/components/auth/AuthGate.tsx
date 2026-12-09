"use client";

import React, { useState, useEffect } from "react";
import {
  Lock,
  Mail,
  User,
  Phone,
  ShieldAlert,
  ArrowRight,
  Loader2,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  MessageCircle,
  ExternalLink,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { Logo } from "@/components/layout/Logo";
import { PhoneInput, validatePhoneNumber } from "@/components/ui/PhoneInput";

interface AuthGateProps {
  suspendedProfileName?: string | null;
  suspendedProfileEmail?: string | null;
  blockedReason?: "suspendu" | "refuse";
  initialMode?: "login" | "signup" | "reset_password";
  initialInfoMessage?: string | null;
  initialErrorMessage?: string | null;
  onBackToLanding?: () => void;
  onPasswordResetComplete?: () => void;
  onAuthenticated: () => void;
  onSignOut?: () => void;
}

type AuthScreenMode = "login" | "signup" | "forgot_password" | "reset_password";

export function AuthGate({
  suspendedProfileName,
  suspendedProfileEmail,
  blockedReason = "suspendu",
  initialMode = "login",
  initialInfoMessage = null,
  initialErrorMessage = null,
  onBackToLanding,
  onPasswordResetComplete,
  onAuthenticated,
  onSignOut,
}: AuthGateProps) {
  const [mode, setMode] = useState<AuthScreenMode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phoneCountry, setPhoneCountry] = useState("SN");
  const [phoneLocal, setPhoneLocal] = useState("");
  const [savedReferralCode, setSavedReferralCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const forgotEmailInputRef = React.useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const refFromUrl = params.get("ref")?.trim().toUpperCase();
    if (refFromUrl) {
      window.localStorage.setItem("lukao_ref_code", refFromUrl);
      setSavedReferralCode(refFromUrl);
    } else {
      const stored = window.localStorage.getItem("lukao_ref_code");
      if (stored) setSavedReferralCode(stored);
    }
  }, []);
  const [errorMsg, setErrorMsg] = useState<string | null>(initialErrorMessage);
  const [infoMsg, setInfoMsg] = useState<string | null>(initialInfoMessage);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (initialInfoMessage) {
      setInfoMsg(initialInfoMessage);
    }
  }, [initialInfoMessage]);

  useEffect(() => {
    if (initialErrorMessage) {
      setErrorMsg(initialErrorMessage);
    }
  }, [initialErrorMessage]);

  if (suspendedProfileName) {
    const isRefused = blockedReason === "refuse";
    const accountEmail = suspendedProfileEmail || "non précisé";
    const suspendedWaText = isRefused
      ? `Bonjour l'équipe Lukao.SN, ma demande d'accès (${accountEmail}) a été refusée. Merci de m'aider à comprendre ou réexaminer mon dossier.`
      : `Bonjour l'équipe Lukao.SN, mon compte (${accountEmail}) est suspendu actuellement. Merci de m'aider à vérifier mon accès.`;
    const suspendedWaUrl = `https://wa.me/221784243160?text=${encodeURIComponent(
      suspendedWaText
    )}`;
    const suspendedMailUrl = `mailto:lukaoacademy@gmail.com?subject=${encodeURIComponent(
      isRefused
        ? `[Lukao.SN] Demande d'accès refusée (${accountEmail})`
        : `[Lukao.SN] Demande de vérification — Compte suspendu (${accountEmail})`
    )}&body=${encodeURIComponent(suspendedWaText)}`;

    return (
      <div className="min-h-screen bg-[#F8F7F6] flex items-center justify-center px-4 pb-8 safe-top-page">
        <div className="w-full max-w-md bg-white rounded-3xl border border-[#E5E7EB] shadow-card p-6 sm:p-8 text-center space-y-5">
          <div className="flex justify-center">
            <Logo />
          </div>
          <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto border border-red-200">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-extrabold font-display text-nuit">
              {isRefused
                ? "Demande d'accès refusée"
                : "Compte temporairement suspendu"}
            </h1>
            <p className="text-xs text-nuit-500 leading-relaxed">
              {isRefused ? (
                <>
                  Bonjour <strong>{suspendedProfileName}</strong>, votre demande
                  d&apos;accès à <strong>Lukao.SN</strong> n&apos;a pas été retenue par
                  l&apos;administration. Contactez le support pour plus d&apos;informations.
                </>
              ) : (
                <>
                  Bonjour <strong>{suspendedProfileName}</strong>, votre accès
                  opérationnel à <strong>Lukao.SN</strong> est actuellement suspendu.
                  Votre historique de commandes et vos gains restent intacts.
                </>
              )}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-[#F5F6F8] border border-[#E5E7EB] text-xs text-nuit space-y-2.5">
            <p className="font-extrabold">Support officiel Lukao.SN</p>
            <a
              href={suspendedWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 px-3.5 rounded-xl bg-menthe hover:bg-menthe-600 text-white font-extrabold flex items-center justify-between gap-2 transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>WhatsApp : +221 78 424 31 60</span>
              </span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-80" />
            </a>
            <a
              href={suspendedMailUrl}
              className="w-full py-2.5 px-3.5 rounded-xl bg-white hover:bg-[#F1F5F9] border border-[#E5E7EB] text-nuit font-bold flex items-center justify-between gap-2 transition-colors"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Mail className="w-4 h-4 text-nuit-500 shrink-0" />
                <span className="truncate">lukaoacademy@gmail.com</span>
              </span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0 text-nuit-400" />
            </a>
          </div>
          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="w-full py-3 rounded-2xl bg-nuit text-white text-xs font-extrabold hover:bg-nuit-800 transition-colors"
            >
              Se déconnecter
            </button>
          )}
        </div>
      </div>
    );
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        if (error.message.toLowerCase().includes("email not confirmed")) {
          setErrorMsg(
            "Votre adresse e-mail n'est pas encore confirmée. Cliquez sur le lien de confirmation reçu dans votre boîte e-mail."
          );
        } else {
          setErrorMsg(
            error.message === "Invalid login credentials"
              ? "Adresse e-mail ou mot de passe incorrect."
              : error.message
          );
        }
        return;
      }
      onAuthenticated();
    } catch {
      setErrorMsg("Impossible de joindre Lukao.SN. Réessayez.");
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!fullName.trim()) {
      setErrorMsg("Veuillez saisir votre nom complet.");
      return;
    }
    const phoneCheck = validatePhoneNumber(phoneCountry, phoneLocal);
    if (!phoneCheck.valid) {
      setErrorMsg(phoneCheck.error || "Numéro de téléphone invalide.");
      return;
    }
    if (password.length < 6) {
      setErrorMsg("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Les deux mots de passe ne correspondent pas.");
      return;
    }

    setLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const emailRedirectTo =
        typeof window !== "undefined" ? `${window.location.origin}/` : undefined;
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo,
          data: {
            name: fullName.trim(),
            phone: phoneCheck.formattedFull,
            ...(savedReferralCode ? { referral_code: savedReferralCode } : {}),
          },
        },
      });
      if (error) {
        setErrorMsg(error.message);
        return;
      }

      if (data.session) {
        onAuthenticated();
      } else {
        setInfoMsg(
          `Compte créé ! Un e-mail de confirmation standard vient d'être envoyé à ${email.trim()}. Cliquez sur le lien dans votre boîte e-mail, puis connectez-vous.`
        );
        setMode("login");
      }
    } catch {
      setErrorMsg("Impossible de créer le compte. Réessayez.");
    } finally {
      setLoading(false);
    }
  };

  const sendResetLinkForValidEmail = async (trimmedEmail: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
      setErrorMsg(
        "Erreur dans l'adresse e-mail : vérifiez l'orthographe et réessayez."
      );
      return;
    }

    setLoading(true);
    try {
      // 1. Vérification côté serveur (clé service_role sécurisée) que le compte existe bien
      const checkResp = await fetch("/api/auth/check-reset-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail }),
      });
      const checkData = await checkResp.json().catch(() => ({}));

      if (checkResp.status === 400 || checkData?.validFormat === false) {
        setErrorMsg(
          checkData?.error ||
            "Erreur dans l'adresse e-mail : vérifiez l'orthographe et réessayez."
        );
        return;
      }

      if (!checkResp.ok) {
        setErrorMsg(
          checkData?.error ||
            "Impossible de vérifier l'adresse e-mail. Réessayez."
        );
        return;
      }

      if (!checkData?.exists) {
        setResetEmailSent(false);
        setErrorMsg(
          "Erreur : cette adresse e-mail n'est associée à aucun compte Lukao. Vérifiez l'adresse et corrigez-la."
        );
        return;
      }

      // 2. Compte vérifié -> envoi du lien de réinitialisation Supabase
      const supabase = getSupabaseBrowserClient();
      const redirectTo =
        typeof window !== "undefined"
          ? `${window.location.origin}/reset-password`
          : undefined;
      if (typeof window !== "undefined") {
        window.localStorage.setItem("lukao_pending_recovery", String(Date.now()));
      }
      const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo,
      });
      if (error) {
        setErrorMsg(error.message);
      } else {
        setResetEmailSent(true);
        setInfoMsg(
          `Un lien de réinitialisation a été envoyé à ${trimmedEmail}. Vérifiez votre boîte e-mail (et vos spams).`
        );
      }
    } catch {
      setErrorMsg("Impossible d'envoyer l'e-mail de réinitialisation.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    await sendResetLinkForValidEmail(email.trim().toLowerCase());
  };

  const handleUpdateRecoveredPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (newPassword.length < 6) {
      setErrorMsg("Le nouveau mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setErrorMsg("Les deux mots de passe ne correspondent pas.");
      return;
    }

    setLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) {
        setErrorMsg(
          error.message === "New password should be different from the old password."
            ? "Le nouveau mot de passe doit être différent de l'ancien."
            : error.message
        );
        return;
      }

      if (typeof window !== "undefined") {
        window.sessionStorage.removeItem("lukao_password_recovery");
        window.localStorage.removeItem("lukao_pending_recovery");
      }
      setNewPassword("");
      setConfirmNewPassword("");
      setPassword("");
      setInfoMsg(
        "Votre nouveau mot de passe a été enregistré avec succès ! Redirection vers votre espace Lukao..."
      );
      if (onPasswordResetComplete) {
        setTimeout(() => {
          onPasswordResetComplete();
        }, 900);
      }
    } catch {
      setErrorMsg("Impossible de mettre à jour le mot de passe. Réessayez.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F7F6] flex items-start justify-center px-4 pb-10 safe-top-page sm:pt-10">
      <div className="w-full max-w-md space-y-4">
        {/* En-tête sombre Bleu nuit Lukao.SN — cliquable pour revenir vers la Landing Page */}
        <button
          type="button"
          onClick={onBackToLanding}
          title="Retourner à la page d'accueil Lukao.SN"
          className="w-full text-left bg-nuit hover:bg-nuit-800 text-white rounded-3xl p-5 sm:p-6 shadow-card relative overflow-hidden transition-colors group cursor-pointer"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-menthe/20 text-menthe border border-menthe/30 tracking-wide uppercase">
                Sénégal • FCFA
              </span>
              <h1 className="text-2xl font-extrabold font-display mt-2 tracking-tight">
                Lukao.SN
              </h1>
              <p className="text-xs text-white/75 mt-1">
                E-commerce sans stock &amp; logistique • Dakar 0 FCFA • Régions 2 000 FCFA
              </p>
              {onBackToLanding && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-menthe mt-2 group-hover:underline">
                  <ArrowLeft className="w-3 h-3" />
                  <span>Retour à l&apos;accueil</span>
                </span>
              )}
            </div>
            <div className="w-11 h-11 rounded-2xl bg-white border border-white/20 flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icon-192.png"
                alt="Logo Lukao"
                className="w-full h-full object-contain p-1"
              />
            </div>
          </div>
        </button>

        {/* Formulaire Blanc pur */}
        <div className="bg-white rounded-3xl border border-[#E5E7EB] shadow-card p-6 space-y-5">
          {(mode === "login" || mode === "signup") && (
            <div className="flex p-1 bg-[#F5F6F8] rounded-2xl border border-[#E5E7EB]">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`flex-1 py-2 text-xs font-extrabold rounded-xl transition-colors ${
                  mode === "login"
                    ? "bg-nuit text-white"
                    : "text-nuit-500 hover:text-nuit"
                }`}
              >
                Connexion
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`flex-1 py-2 text-xs font-extrabold rounded-xl transition-colors ${
                  mode === "signup"
                    ? "bg-nuit text-white"
                    : "text-nuit-500 hover:text-nuit"
                }`}
              >
                Créer un compte
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="p-3 rounded-2xl bg-menthe-50 border border-menthe/40 text-xs font-semibold text-menthe-800 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-menthe-700 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {/* MODE CONNEXION */}
          {mode === "login" && (
            <form onSubmit={handleLogin} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-nuit">
                  Adresse e-mail
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-nuit-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="exemple@gmail.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#F5F6F8] border border-[#E5E7EB] text-xs font-medium text-nuit focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-bold text-nuit">
                    Mot de passe
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("forgot_password");
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className="text-[11px] font-bold text-menthe-700 hover:underline"
                  >
                    Mot de passe oublié ?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-nuit-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showLoginPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-[#F5F6F8] border border-[#E5E7EB] text-xs font-medium text-nuit focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label={
                      showLoginPassword
                        ? "Masquer le mot de passe"
                        : "Afficher le mot de passe"
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-nuit-400 hover:text-nuit transition-colors"
                  >
                    {showLoginPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-2xl bg-menthe hover:bg-menthe-600 text-white font-extrabold text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>Se connecter à Lukao.SN</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* MODE CRÉATION DE COMPTE */}
          {mode === "signup" && (
            <form onSubmit={handleSignup} className="space-y-3">
              {savedReferralCode && (
                <div className="px-3 py-2 rounded-xl bg-menthe-50 border border-menthe/40 text-[11px] font-bold text-menthe-800 flex items-center justify-between gap-2">
                  <span>Code parrainage appliqué : {savedReferralCode}</span>
                  <span className="text-menthe-700">✓</span>
                </div>
              )}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-nuit">
                  Nom complet
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-nuit-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ex: Mamadou Ndiaye"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#F5F6F8] border border-[#E5E7EB] text-xs font-medium text-nuit focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe"
                  />
                </div>
              </div>

              <PhoneInput
                label="Numéro de téléphone"
                countryCode={phoneCountry}
                onCountryChange={setPhoneCountry}
                localNumber={phoneLocal}
                onLocalNumberChange={setPhoneLocal}
                required
              />

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-nuit">
                  Adresse e-mail
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-nuit-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="exemple@gmail.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#F5F6F8] border border-[#E5E7EB] text-xs font-medium text-nuit focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-nuit">
                    Mot de passe
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-nuit-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showSignupPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="6 car. min."
                      className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-[#F5F6F8] border border-[#E5E7EB] text-xs font-medium text-nuit focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignupPassword((prev) => !prev)}
                      aria-label={
                        showSignupPassword
                          ? "Masquer le mot de passe"
                          : "Afficher le mot de passe"
                      }
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-nuit-400 hover:text-nuit transition-colors"
                    >
                      {showSignupPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-nuit">
                    Confirmer le mot de passe
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-nuit-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirmer"
                      className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-[#F5F6F8] border border-[#E5E7EB] text-xs font-medium text-nuit focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={
                        showConfirmPassword
                          ? "Masquer la confirmation du mot de passe"
                          : "Afficher la confirmation du mot de passe"
                      }
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-nuit-400 hover:text-nuit transition-colors"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-2xl bg-menthe hover:bg-menthe-600 text-white font-extrabold text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>Créer mon compte</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* MODE DÉFINIR UN NOUVEAU MOT DE PASSE (LIEN DE RÉINITIALISATION) */}
          {mode === "reset_password" && (
            <form onSubmit={handleUpdateRecoveredPassword} className="space-y-4">
              <div>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-menthe-50 text-menthe-700 border border-menthe/40 uppercase">
                  Réinitialisation sécurisée
                </span>
                <h2 className="text-base font-extrabold font-display text-nuit mt-2">
                  Définir un nouveau mot de passe
                </h2>
                <p className="text-xs text-nuit-400 mt-0.5">
                  Saisissez et confirmez votre nouveau mot de passe Lukao.SN.
                </p>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-nuit">
                  Nouveau mot de passe
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-nuit-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showNewPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="6 caractères minimum"
                    className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-[#F5F6F8] border border-[#E5E7EB] text-base font-medium text-nuit focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={
                      showNewPassword
                        ? "Masquer le nouveau mot de passe"
                        : "Afficher le nouveau mot de passe"
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-nuit-400 hover:text-nuit transition-colors"
                  >
                    {showNewPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-nuit">
                  Confirmer le mot de passe
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-nuit-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showConfirmNewPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Confirmez le mot de passe"
                    className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-[#F5F6F8] border border-[#E5E7EB] text-base font-medium text-nuit focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmNewPassword((prev) => !prev)}
                    aria-label={
                      showConfirmNewPassword
                        ? "Masquer la confirmation"
                        : "Afficher la confirmation"
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-nuit-400 hover:text-nuit transition-colors"
                  >
                    {showConfirmNewPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-2xl bg-menthe hover:bg-menthe-600 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>Enregistrer mon nouveau mot de passe</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* MODE MOT DE PASSE OUBLIÉ */}
          {mode === "forgot_password" && (
            <form onSubmit={handleForgotPassword} noValidate className="space-y-4">
              <div>
                <h2 className="text-sm font-extrabold font-display text-nuit">
                  Réinitialiser votre mot de passe
                </h2>
                <p className="text-[11px] text-nuit-400 mt-0.5">
                  {resetEmailSent
                    ? "Vérifiez votre boîte e-mail ou corrigez l'adresse si nécessaire."
                    : "Entrez votre adresse e-mail Lukao pour recevoir un lien sécurisé."}
                </p>
              </div>

              {!resetEmailSent ? (
                <>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-nuit-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      ref={forgotEmailInputRef}
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errorMsg) setErrorMsg(null);
                      }}
                      placeholder="exemple@gmail.com"
                      className={`w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#F8F7F6] border text-base font-medium text-nuit focus:bg-white focus:outline-none focus:ring-2 ${
                        errorMsg
                          ? "border-red-400 focus:ring-red-400"
                          : "border-[#E5E7EB] focus:ring-menthe"
                      }`}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 rounded-2xl bg-menthe hover:bg-menthe-600 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <span>Envoyer le lien de réinitialisation</span>
                    )}
                  </button>
                </>
              ) : (
                <div className="space-y-2.5">
                  <div className="p-3 rounded-2xl bg-[#F8F7F6] border border-[#E5E7EB] text-xs text-nuit flex items-center gap-2">
                    <Mail className="w-4 h-4 text-nuit-500 shrink-0" />
                    <span className="font-bold truncate">{email.trim().toLowerCase()}</span>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 rounded-2xl bg-menthe hover:bg-menthe-600 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <span>Renvoyer le lien</span>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setResetEmailSent(false);
                      setInfoMsg(null);
                      setErrorMsg(null);
                      setTimeout(() => forgotEmailInputRef.current?.focus(), 50);
                    }}
                    className="w-full py-2.5 rounded-2xl bg-[#F4F1EE] hover:bg-[#EAE5DF] border border-[#E6E1DB] text-nuit font-extrabold text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
                  >
                    <span>Corriger l&apos;adresse e-mail</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setResetEmailSent(false);
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className="w-full inline-flex items-center justify-center gap-1 text-xs font-bold text-nuit-500 hover:text-nuit"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Retour à la connexion</span>
              </button>
            </form>
          )}

          <p className="text-[11px] text-center text-nuit-400 pt-1">
            Support Lukao.SN : +221 78 424 31 60 • lukaoacademy@gmail.com
          </p>
        </div>
      </div>
    </div>
  );
}
