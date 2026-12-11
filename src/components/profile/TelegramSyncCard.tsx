"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Send,
  CheckCircle2,
  Loader2,
  ExternalLink,
  RefreshCw,
  Unlink,
  ChevronDown,
  Copy,
  Check,
} from "lucide-react";
import { fetchCurrentUserProfile } from "@/lib/supabase/data";

const TELEGRAM_BOT_USERNAME = "lukao_sn_bot";
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface TelegramSyncCardProps {
  profileId?: string;
  telegramChatId?: string;
  role: "revendeur" | "livreur";
  onSaveTelegramChatId?: (chatId: string) => Promise<boolean>;
  onSyncedChatId?: (chatId: string) => void;
}

export function TelegramSyncCard({
  profileId,
  telegramChatId,
  role,
  onSaveTelegramChatId,
  onSyncedChatId,
}: TelegramSyncCardProps) {
  const [resolvedProfileId, setResolvedProfileId] = useState<string>(
    profileId && UUID_REGEX.test(profileId.trim()) ? profileId.trim() : ""
  );
  const [connectedId, setConnectedId] = useState<string>(telegramChatId || "");
  const [manualInput, setManualInput] = useState<string>(telegramChatId || "");
  const [showManual, setShowManual] = useState(false);
  const [isPolling, setIsPolling] = useState(false);
  const [pollSecondsLeft, setPollSecondsLeft] = useState(0);
  const [checkingOnce, setCheckingOnce] = useState(false);
  const [savingManual, setSavingManual] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [copiedStartCmd, setCopiedStartCmd] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Garantit que resolvedProfileId est toujours un UUID valide (repli auto Supabase si prop vide)
  useEffect(() => {
    if (profileId && UUID_REGEX.test(profileId.trim())) {
      setResolvedProfileId(profileId.trim());
      return;
    }
    let active = true;
    void fetchCurrentUserProfile().then(({ profile }) => {
      if (!active || !profile?.id) return;
      if (UUID_REGEX.test(profile.id.trim())) {
        setResolvedProfileId(profile.id.trim());
      }
      if (profile.telegramChatId && !telegramChatId) {
        setConnectedId(profile.telegramChatId);
        setManualInput(profile.telegramChatId);
      }
    });
    return () => {
      active = false;
    };
  }, [profileId, telegramChatId]);

  useEffect(() => {
    setConnectedId(telegramChatId || "");
    setManualInput(telegramChatId || "");
  }, [telegramChatId]);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
    setIsPolling(false);
    setPollSecondsLeft(0);
  }, []);

  useEffect(() => {
    return () => stopPolling();
  }, [stopPolling]);

  const checkTelegramSync = useCallback(
    async (silent = false): Promise<boolean> => {
      if (!resolvedProfileId) return false;
      if (!silent) setCheckingOnce(true);
      try {
        const resp = await fetch(
          `/api/telegram/sync-link?profileId=${encodeURIComponent(resolvedProfileId)}`,
          { cache: "no-store" }
        );
        const data = await resp.json().catch(() => ({}));
        if (data?.linked && data?.telegramChatId) {
          const nextId = String(data.telegramChatId);
          setConnectedId(nextId);
          setManualInput(nextId);
          setShowManual(false);
          stopPolling();
          setStatusMsg("Compte Telegram connecté avec succès ✓");
          setTimeout(() => setStatusMsg(null), 4000);
          if (onSyncedChatId) onSyncedChatId(nextId);
          return true;
        }
        if (!silent) {
          setStatusMsg(
            "Pas encore détecté : ouvrez @lukao_sn_bot, cliquez sur « Démarrer », puis revenez ici."
          );
          setTimeout(() => setStatusMsg(null), 4500);
        }
        return false;
      } catch {
        return false;
      } finally {
        if (!silent) setCheckingOnce(false);
      }
    },
    [resolvedProfileId, onSyncedChatId, stopPolling]
  );

  // Vérification instantanée dès que l'utilisateur revient de l'app Telegram vers Lukao (mobile / PWA)
  useEffect(() => {
    if (!isPolling || !resolvedProfileId) return;

    const handleReturnToApp = () => {
      if (document.visibilityState === "visible") {
        void checkTelegramSync(true);
      }
    };

    document.addEventListener("visibilitychange", handleReturnToApp);
    window.addEventListener("focus", handleReturnToApp);
    return () => {
      document.removeEventListener("visibilitychange", handleReturnToApp);
      window.removeEventListener("focus", handleReturnToApp);
    };
  }, [isPolling, resolvedProfileId, checkTelegramSync]);

  // Vérification silencieuse au montage si le profil vient d'être lié avant un rechargement mobile
  useEffect(() => {
    if (resolvedProfileId && !telegramChatId) {
      void checkTelegramSync(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedProfileId]);

  // Jeton alphanumérique pur (32 car. hex sans tirets) : 100 % préservé par tous les clients Telegram iOS/Android
  const startToken = resolvedProfileId
    ? resolvedProfileId.replace(/-/g, "").toLowerCase()
    : "";
  const deepLink = startToken
    ? `https://t.me/${TELEGRAM_BOT_USERNAME}?start=${startToken}`
    : "";

  const startPolling = () => {
    if (!resolvedProfileId) return;

    stopPolling();
    setIsPolling(true);
    setPollSecondsLeft(60);
    setStatusMsg(null);

    const startedAt = Date.now();
    countdownRef.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      const remaining = Math.max(0, 60 - elapsed);
      setPollSecondsLeft(remaining);
      if (remaining <= 0) {
        stopPolling();
      }
    }, 1000);

    pollTimerRef.current = setInterval(() => {
      if (Date.now() - startedAt >= 60_000) {
        stopPolling();
        return;
      }
      void checkTelegramSync(true);
    }, 2500);
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveTelegramChatId || savingManual) return;
    setSavingManual(true);
    setStatusMsg(null);
    const cleaned = manualInput.trim();
    const ok = await onSaveTelegramChatId(cleaned);
    setSavingManual(false);
    if (ok) {
      setConnectedId(cleaned);
      setShowManual(false);
      stopPolling();
      setStatusMsg(
        cleaned
          ? "ID Telegram enregistré avec succès ✓"
          : "Compte Telegram dissocié."
      );
      setTimeout(() => setStatusMsg(null), 3500);
    } else {
      setStatusMsg("Impossible d'enregistrer l'ID Telegram pour le moment.");
      setTimeout(() => setStatusMsg(null), 3500);
    }
  };

  const handleDisconnect = async () => {
    if (!onSaveTelegramChatId || disconnecting) return;
    setDisconnecting(true);
    setStatusMsg(null);
    const ok = await onSaveTelegramChatId("");
    setDisconnecting(false);
    if (ok) {
      setConnectedId("");
      setManualInput("");
      stopPolling();
      setStatusMsg("Compte Telegram dissocié.");
      setTimeout(() => setStatusMsg(null), 3000);
    }
  };

  const title =
    role === "livreur"
      ? "Alertes Telegram (nouvelles commandes)"
      : "Alertes Telegram (versements)";

  const subtitle =
    role === "livreur"
      ? "Recevez instantanément sur Telegram chaque nouvelle commande à livrer."
      : "Recevez instantanément sur Telegram la confirmation de chaque versement validé.";

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] shadow-2xs space-y-3.5">
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm sm:text-base font-extrabold font-display text-nuit">
              {title}
            </h3>
            {connectedId && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]">
                <CheckCircle2 className="w-3 h-3 stroke-[2.5]" />
                <span>Telegram connecté</span>
              </span>
            )}
          </div>
          <p className="text-xs text-nuit-500 mt-1">{subtitle}</p>
        </div>

        <div className="w-9 h-9 rounded-xl bg-[#F4F1EE] border border-[#E6E1DB] text-nuit flex items-center justify-center shrink-0">
          <Send className="w-4 h-4 text-menthe" />
        </div>
      </div>

      {/* État CONNECTÉ */}
      {connectedId ? (
        <div className="space-y-2.5">
          <div className="p-3 rounded-xl bg-[#F8F7F6] border border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <span className="text-[11px] text-nuit-400 block">
                Compte lié via @{TELEGRAM_BOT_USERNAME}
              </span>
              <span className="font-mono font-extrabold text-nuit">
                ID : {connectedId}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={deepLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={startPolling}
                className="px-3 py-1.5 rounded-lg bg-white hover:bg-[#F4F1EE] border border-[#E5E7EB] text-nuit text-[11px] font-bold transition-colors"
              >
                Changer de compte
              </a>
              <button
                type="button"
                disabled={disconnecting}
                onClick={() => void handleDisconnect()}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-[11px] font-bold transition-colors disabled:opacity-50"
              >
                <Unlink className="w-3 h-3" />
                <span>{disconnecting ? "..." : "Dissocier"}</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* État NON CONNECTÉ : Lien natif <a> vers https://t.me/lukao_sn_bot?start=<startToken> (jamais vide) */
        <div className="space-y-2.5">
          {deepLink ? (
            <a
              href={deepLink}
              target="_blank"
              rel="noopener noreferrer"
              onClick={startPolling}
              className="w-full py-3 px-4 rounded-xl bg-menthe hover:bg-menthe-600 text-white font-extrabold text-xs sm:text-sm shadow-2xs transition-all flex items-center justify-center gap-2 active:scale-[0.99]"
            >
              <Send className="w-4 h-4" />
              <span>Activer mes alertes Telegram</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-85" />
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="w-full py-3 px-4 rounded-xl bg-nuit/60 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 opacity-75 cursor-not-allowed"
            >
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Préparation du lien Telegram...</span>
            </button>
          )}

          {isPolling && (
            <div className="p-3 rounded-xl bg-[#F4F1EE] border border-[#E6E1DB] space-y-2 text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-nuit font-bold">
                  <Loader2 className="w-4 h-4 animate-spin text-menthe shrink-0" />
                  <span>
                    Cliquez sur <strong>Démarrer</strong> dans Telegram... ({pollSecondsLeft}s)
                  </span>
                </div>
                <button
                  type="button"
                  disabled={checkingOnce}
                  onClick={() => void checkTelegramSync(false)}
                  className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-nuit text-[11px] font-extrabold hover:bg-[#F8F7F6] shrink-0"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${checkingOnce ? "animate-spin" : ""}`}
                  />
                  <span>Vérifier maintenant</span>
                </button>
              </div>
              {startToken && (
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#E6E1DB] text-[11px] text-nuit-500">
                  <span className="truncate">
                    Si le bouton Démarrer n&apos;apparaît pas, envoyez la commande :
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const cmd = `/start ${startToken}`;
                      if (navigator?.clipboard?.writeText) {
                        void navigator.clipboard.writeText(cmd);
                      }
                      setCopiedStartCmd(true);
                      setTimeout(() => setCopiedStartCmd(false), 2500);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#E5E7EB] text-nuit font-bold shrink-0"
                  >
                    {copiedStartCmd ? (
                      <>
                        <Check className="w-3 h-3 text-menthe" />
                        <span>Copié</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copier /start</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Saisie manuelle de secours (repliable) */}
      <div className="pt-1 border-t border-[#F3F4F6]">
        <button
          type="button"
          onClick={() => setShowManual((prev) => !prev)}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-nuit-500 hover:text-nuit transition-colors"
        >
          <span>Saisir ou modifier mon ID Telegram manuellement</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${
              showManual ? "rotate-180" : ""
            }`}
          />
        </button>

        {showManual && (
          <form
            onSubmit={(e) => void handleManualSubmit(e)}
            className="mt-2.5 space-y-2.5"
          >
            <p className="text-[11px] text-nuit-500 leading-relaxed">
              1. Ouvrez <strong>@{TELEGRAM_BOT_USERNAME}</strong> sur Telegram et cliquez sur{" "}
              <strong>Démarrer</strong>.<br />
              2. Récupérez votre ID sur <strong>@userinfobot</strong> et collez-le ici.
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                inputMode="numeric"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="Ex: 7545990278"
                className="flex-1 min-w-0 px-3.5 py-2 rounded-xl bg-[#F8F7F6] border border-[#E5E7EB] text-base font-semibold text-nuit focus:bg-white focus:outline-none focus:ring-2 focus:ring-menthe"
              />
              <button
                type="submit"
                disabled={savingManual}
                className="px-4 py-2 rounded-xl bg-nuit hover:bg-nuit-800 text-white font-extrabold text-xs shrink-0 transition-colors disabled:opacity-60"
              >
                {savingManual ? "Enregistrement..." : "Enregistrer"}
              </button>
            </div>
          </form>
        )}
      </div>

      {statusMsg && (
        <p className="text-xs font-bold text-nuit bg-[#F4F1EE] border border-[#E6E1DB] rounded-xl px-3 py-2">
          {statusMsg}
        </p>
      )}
    </div>
  );
}
