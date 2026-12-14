"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  X,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Copy,
  Check,
  Download,
  ShoppingCart,
  Image as ImageIcon,
  Film,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { Product } from "@/types";
import { formatFCFA } from "@/lib/format/money";
import { downloadOrSaveMedia } from "@/lib/media/download";

interface MarketingKitModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  onOrderProduct: (product: Product) => void;
}

// Génère un visuel PNG haute qualité à la volée si le produit n'a pas encore de photo importée par l'Admin
function downloadFallbackImage(product: Product, index: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#1A1D21";
  ctx.fillRect(0, 0, 1080, 1080);

  ctx.strokeStyle = "#E53935";
  ctx.lineWidth = 16;
  ctx.strokeRect(40, 40, 1000, 1000);

  ctx.fillStyle = "#E53935";
  ctx.font = "bold 44px sans-serif";
  ctx.fillText("LUKAO SÉNÉGAL — KIT MARKETING", 90, 140);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 64px sans-serif";
  ctx.fillText(product.name.slice(0, 28), 90, 460);

  ctx.fillStyle = "#E53935";
  ctx.font = "bold 76px sans-serif";
  ctx.fillText(formatFCFA(product.recommendedPrice), 90, 580);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "36px sans-serif";
  ctx.fillText("Livraison gratuite à Dakar • Paiement à la réception", 90, 680);
  ctx.fillStyle = "#94A3B8";
  ctx.font = "30px sans-serif";
  ctx.fillText(`Visuel HD ${index + 1} / 3`, 90, 960);

  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png", 1.0);
  link.download = `${product.name.toLowerCase().replace(/\s+/g, "-")}-photo-hd-${index + 1}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function MarketingKitModal({
  product,
  isOpen,
  onClose,
  onOrderProduct,
}: MarketingKitModalProps) {
  const [copied, setCopied] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [videoRatioLabel, setVideoRatioLabel] = useState<string>("Format d'origine (9:16)");
  const [videoNaturalAspect, setVideoNaturalAspect] = useState<number>(9 / 16);
  const [isVideoPlaying, setIsVideoPlaying] = useState<boolean>(false);
  const [isVideoMuted, setIsVideoMuted] = useState<boolean>(false);
  const [videoPlaybackError, setVideoPlaybackError] = useState<boolean>(false);
  const [downloadFeedback, setDownloadFeedback] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Réinitialiser l'état vidéo quand on change de produit ou ferme la modale
  useEffect(() => {
    setIsVideoPlaying(false);
    setIsVideoMuted(false);
    setVideoPlaybackError(false);
    setVideoNaturalAspect(9 / 16);
    setVideoRatioLabel("Format d'origine (9:16)");
    setDownloadError(null);
    setDownloadingKey(null);
  }, [product?.id, isOpen]);

  // Navigation clavier dans la visionneuse photo
  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIndex(null);
      if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 2) % 3));
      }
      if (e.key === "ArrowRight") {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % 3));
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxIndex]);

  if (!isOpen || !product) return null;

  const photoSlots = [
    product.photos?.[0] || "",
    product.photos?.[1] || "",
    product.photos?.[2] || "",
  ];
  const uploadedCount = photoSlots.filter(Boolean).length;

  const triggerFeedback = (msg: string) => {
    setDownloadError(null);
    setDownloadFeedback(msg);
    setTimeout(() => setDownloadFeedback(null), 3200);
  };

  // Téléchargement / enregistrement galerie d'une photo spécifique (via blob + Web Share mobile)
  const handleDownloadPhoto = async (index: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const key = `photo-${index}`;
    if (downloadingKey) return;

    const src = photoSlots[index];
    setDownloadError(null);

    if (src) {
      setDownloadingKey(key);
      try {
        const baseName = `${product.name.toLowerCase().replace(/\s+/g, "-")}-photo-hd-${index + 1}`;
        const result = await downloadOrSaveMedia(src, baseName, "image/jpeg");
        triggerFeedback(
          result.method === "share"
            ? `Photo HD ${index + 1} prête à enregistrer dans votre galerie.`
            : `Photo HD ${index + 1} téléchargée (${result.filename}).`
        );
      } catch (err) {
        setDownloadError(
          err instanceof Error
            ? err.message
            : "Erreur lors du téléchargement de l'image."
        );
      } finally {
        setDownloadingKey(null);
      }
    } else {
      downloadFallbackImage(product, index);
      triggerFeedback(`Visuel HD ${index + 1} téléchargé en PNG (1080×1080).`);
    }
  };

  // Lecture / Pause explicite avec son activé
  const handleTogglePlay = async () => {
    const v = videoRef.current;
    if (!v) return;
    try {
      if (v.paused) {
        v.muted = isVideoMuted;
        v.volume = 1;
        await v.play();
        setIsVideoPlaying(true);
      } else {
        v.pause();
        setIsVideoPlaying(false);
      }
    } catch {
      setVideoPlaybackError(true);
    }
  };

  const handleToggleMute = () => {
    const v = videoRef.current;
    const nextMuted = !isVideoMuted;
    setIsVideoMuted(nextMuted);
    if (v) {
      v.muted = nextMuted;
      if (!nextMuted) v.volume = 1;
    }
  };

  // Téléchargement / enregistrement galerie dédié de la vidéo produit (via blob + Web Share mobile)
  const handleDownloadVideo = async () => {
    if (downloadingKey) return;
    setDownloadError(null);

    if (product.videoUrl) {
      setDownloadingKey("video");
      try {
        const cleanName =
          product.videoLabel && product.videoLabel.includes(".")
            ? product.videoLabel
            : `${product.name.toLowerCase().replace(/\s+/g, "-")}-video.mp4`;
        const result = await downloadOrSaveMedia(
          product.videoUrl,
          cleanName,
          product.videoMimeType || "video/mp4"
        );
        triggerFeedback(
          result.method === "share"
            ? "Vidéo prête à enregistrer dans votre galerie."
            : `Vidéo téléchargée (${result.filename}).`
        );
      } catch (err) {
        setDownloadError(
          err instanceof Error
            ? err.message
            : "Erreur lors du téléchargement de la vidéo."
        );
      } finally {
        setDownloadingKey(null);
      }
    } else {
      triggerFeedback(
        "Aucune vidéo importée pour ce produit. Ajoutez une vidéo dans Espace Admin → Catalogue."
      );
    }
  };

  const handleCopyPitch = () => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(product.pitchText);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const isPortrait = videoNaturalAspect < 0.95;

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-nuit/75 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={onClose}
      >
        <div
          className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#E5E7EB] overflow-hidden flex flex-col max-h-[92vh] animate-in slide-in-from-bottom duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          {/* En-tête de la modale */}
          <div className="p-5 pb-3 bg-white flex items-start justify-between border-b border-[#F1F5F9]">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-menthe-700 bg-menthe-50 px-2 py-0.5 rounded border border-menthe/30 inline-block mb-1">
                KIT MARKETING LUKAO
              </span>
              <h3 className="text-base sm:text-lg font-bold font-display text-nuit">
                {product.name}
              </h3>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-nuit-400 hover:text-nuit hover:bg-[#F5F6F8] rounded-full transition-colors"
              aria-label="Fermer la modale"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Contenu scrollable */}
          <div className="p-5 space-y-4 overflow-y-auto text-xs text-nuit">
            {/* Message feedback / erreur téléchargement */}
            {downloadFeedback && (
              <div className="p-2.5 rounded-xl bg-menthe-50 border border-menthe/40 text-nuit text-[11px] font-bold flex items-center gap-2">
                <Check className="w-4 h-4 text-menthe-700 shrink-0 stroke-[2.5]" />
                <span>{downloadFeedback}</span>
              </div>
            )}
            {downloadError && (
              <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[11px] font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{downloadError}</span>
              </div>
            )}

            {/* ======================================================= */}
            {/* 1. 3 PHOTOS HD + VISIONNEUSE + TÉLÉCHARGEMENT PAR IMAGE */}
            {/* ======================================================= */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-nuit text-xs">
                  Photos HD ({uploadedCount > 0 ? `${uploadedCount} importée(s)` : "3 visuels"})
                </span>
                <span className="text-[10px] text-nuit-400 font-medium">
                  Cliquez sur une photo pour l&apos;agrandir
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {photoSlots.map((photoSrc, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-[#E5E7EB] bg-[#F5F6F8] overflow-hidden flex flex-col group hover:border-menthe transition-all"
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      className="relative aspect-square w-full overflow-hidden flex flex-col items-center justify-center bg-[#F5F6F8] focus:outline-none"
                      aria-label={`Agrandir Photo HD ${idx + 1}`}
                    >
                      {photoSrc ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photoSrc}
                            alt={`${product.name} — Photo HD ${idx + 1}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                          <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-nuit/75 text-white flex items-center justify-center">
                            <Maximize2 className="w-3 h-3" />
                          </span>
                        </>
                      ) : (
                        <div className="p-2 flex flex-col items-center justify-center">
                          <div className="w-9 h-9 rounded-xl bg-white border border-[#E5E7EB] flex items-center justify-center text-menthe-700 mb-1">
                            <ImageIcon className="w-4 h-4" />
                          </div>
                          <span className="text-[10px] font-bold text-nuit">
                            Photo HD {idx + 1}
                          </span>
                        </div>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={downloadingKey !== null}
                      onClick={(e) => handleDownloadPhoto(idx, e)}
                      className="w-full py-1.5 px-2 bg-white hover:bg-menthe-50 border-t border-[#E5E7EB] text-[10px] font-extrabold text-nuit flex items-center justify-center gap-1 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {downloadingKey === `photo-${idx}` ? (
                        <>
                          <Loader2 className="w-3 h-3 text-menthe-700 animate-spin shrink-0" />
                          <span className="truncate">Téléchargement...</span>
                        </>
                      ) : (
                        <>
                          <Download className="w-3 h-3 text-menthe-700 stroke-[2.5] shrink-0" />
                          <span>Télécharger</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* ======================================================= */}
            {/* 2. LECTEUR VIDÉO AVEC SON + FORMAT D'ORIGINE + DOWNLOAD */}
            {/* ======================================================= */}
            <div className="rounded-2xl border border-[#E5E7EB] bg-white overflow-hidden shadow-2xs">
              <div className="px-3.5 py-2.5 bg-[#F5F6F8] border-b border-[#F1F5F9] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Film className="w-4 h-4 text-menthe-700 shrink-0" />
                  <div className="min-w-0">
                    <span className="font-extrabold text-nuit text-xs block leading-tight">
                      Vidéo produit ({product.videoDuration || "max 2 min"})
                    </span>
                    <span className="text-[10px] text-nuit-400 block truncate">
                      {product.videoUrl
                        ? videoRatioLabel
                        : product.videoLabel || "Format Statut WhatsApp (9:16)"}
                    </span>
                  </div>
                </div>

                {/* Contrôle son rapide si vidéo importée */}
                {product.videoUrl && !videoPlaybackError && (
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-[#E5E7EB] text-[10px] font-bold text-nuit shrink-0"
                    title={isVideoMuted ? "Activer le son" : "Couper le son"}
                  >
                    {isVideoMuted ? (
                      <>
                        <VolumeX className="w-3.5 h-3.5 text-nuit-400" />
                        <span>Muet</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5 text-menthe-700" />
                        <span>Son activé</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Zone lecteur vidéo respectant strictement le ratio d'origine sans écran noir ni rognage */}
              <div className="bg-nuit flex items-center justify-center p-3">
                {product.videoUrl && !videoPlaybackError ? (
                  <div
                    className="relative flex items-center justify-center mx-auto rounded-xl overflow-hidden bg-nuit-900"
                    style={{
                      aspectRatio: `${videoNaturalAspect}`,
                      maxHeight: isPortrait ? "56vh" : "42vh",
                      width: isPortrait ? "auto" : "100%",
                      maxWidth: "100%",
                    }}
                  >
                    <video
                      ref={videoRef}
                      key={product.videoUrl}
                      controls
                      playsInline
                      muted={isVideoMuted}
                      preload="auto"
                      poster={product.profilePhoto || photoSlots[0] || undefined}
                      onLoadedMetadata={(e) => {
                        const v = e.currentTarget;
                        if (v.videoWidth && v.videoHeight) {
                          const aspect = v.videoWidth / v.videoHeight;
                          setVideoNaturalAspect(aspect);
                          const ratio =
                            aspect < 0.95
                              ? `Portrait 9:16 (${v.videoWidth}×${v.videoHeight})`
                              : aspect > 1.05
                              ? `Paysage (${v.videoWidth}×${v.videoHeight})`
                              : `Carré 1:1 (${v.videoWidth}×${v.videoHeight})`;
                          setVideoRatioLabel(ratio);
                        }
                        // Évite l'écran noir de la frame 0 sur certains MP4 mobiles
                        try {
                          if (v.currentTime === 0 && v.duration > 0.2) {
                            v.currentTime = 0.1;
                          }
                        } catch {
                          // ignore seek error on stream
                        }
                      }}
                      onPlay={() => setIsVideoPlaying(true)}
                      onPause={() => setIsVideoPlaying(false)}
                      onEnded={() => setIsVideoPlaying(false)}
                      onError={() => setVideoPlaybackError(true)}
                      className="w-full h-full object-contain rounded-xl"
                    >
                      <source
                        src={product.videoUrl}
                        type={product.videoMimeType || "video/mp4"}
                      />
                    </video>

                    {/* Bouton Play central net avant lecture pour éviter un écran sombre vide */}
                    {!isVideoPlaying && (
                      <button
                        type="button"
                        onClick={handleTogglePlay}
                        className="absolute inset-0 flex items-center justify-center bg-nuit/25 hover:bg-nuit/35 transition-colors"
                        aria-label="Lire la vidéo avec le son"
                      >
                        <span className="w-14 h-14 rounded-full bg-menthe text-white flex items-center justify-center shadow-lg border-4 border-white/80">
                          <Play className="w-6 h-6 fill-white ml-0.5" />
                        </span>
                      </button>
                    )}
                  </div>
                ) : product.videoUrl && videoPlaybackError ? (
                  <div className="w-full py-6 px-4 text-center flex flex-col items-center justify-center gap-2 text-white">
                    <div className="w-11 h-11 rounded-full bg-menthe/20 border border-menthe/40 text-menthe flex items-center justify-center">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold">
                      Aperçu non pris en charge par ce navigateur ({product.videoLabel || "Vidéo"})
                    </p>
                    <p className="text-[11px] text-nuit-300 max-w-xs">
                      Le fichier est bien enregistré. Utilisez le bouton ci-dessous pour télécharger la vidéo dans son format d&apos;origine avec le son.
                    </p>
                  </div>
                ) : (
                  <div className="w-full py-6 px-4 text-center flex flex-col items-center justify-center gap-2">
                    <div className="w-12 h-12 rounded-full bg-menthe/20 border border-menthe/40 text-menthe flex items-center justify-center">
                      <Play className="w-5 h-5 fill-menthe ml-0.5" />
                    </div>
                    <p className="text-xs font-bold text-white">
                      Vidéo produit (max 2 min — Format Statut WhatsApp)
                    </p>
                    <p className="text-[11px] text-nuit-300 max-w-xs">
                      Importez une vidéo MP4 depuis l&apos;Espace Admin → Catalogue pour la lire ici avec le son dans son format d&apos;origine.
                    </p>
                  </div>
                )}
              </div>

              {/* Barre basse dédiée à la vidéo : toujours visible et fonctionnelle */}
              <div className="p-3 bg-white border-t border-[#F1F5F9] flex items-center justify-between gap-2">
                {product.videoUrl && !videoPlaybackError ? (
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F5F6F8] hover:bg-white border border-[#E5E7EB] text-nuit text-xs font-bold shrink-0"
                  >
                    {isVideoPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-nuit" />
                        <span>Lire avec son</span>
                      </>
                    )}
                  </button>
                ) : (
                  <span className="text-[11px] text-nuit-400 font-medium truncate">
                    {product.videoUrl ? "Fichier prêt au téléchargement" : "Aucune vidéo importée"}
                  </span>
                )}

                <button
                  type="button"
                  disabled={downloadingKey !== null}
                  onClick={handleDownloadVideo}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-menthe hover:bg-menthe-600 text-white text-xs font-extrabold shadow-2xs shrink-0 transition-all active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {downloadingKey === "video" ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Téléchargement...</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5 stroke-[2.5]" />
                      <span>Télécharger la vidéo</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* ======================================================= */}
            {/* 3. TEXTE D'ACCROCHE / STATUT WHATSAPP PRÊT À COPIER     */}
            {/* ======================================================= */}
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 space-y-2 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-nuit text-xs">
                  Texte d&apos;accroche / Statut WhatsApp :
                </span>
                <button
                  type="button"
                  onClick={handleCopyPitch}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold text-menthe-700 bg-menthe-50 hover:bg-menthe-100 border border-menthe/30 transition-all active:scale-95"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-menthe-700 stroke-[3]" />
                      <span>Copié !</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-menthe-700 stroke-[2.5]" />
                      <span>Copier</span>
                    </>
                  )}
                </button>
              </div>

              <div className="p-3 bg-[#F5F6F8] rounded-xl border border-[#F1F5F9] text-xs text-nuit-700 leading-relaxed font-normal italic whitespace-pre-line">
                &quot;{product.pitchText}&quot;
              </div>
            </div>
          </div>

          {/* Bouton Commander en bas */}
          <div className="p-4 bg-white border-t border-[#F1F5F9]">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOrderProduct(product);
              }}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs sm:text-sm font-extrabold bg-nuit hover:bg-nuit-800 text-white shadow-sm transition-all active:scale-[0.99]"
            >
              <ShoppingCart className="w-4 h-4 text-menthe stroke-[2.5]" />
              <span>+ Commander ce produit</span>
            </button>
          </div>
        </div>
      </div>

      {/* ======================================================= */}
      {/* VISIONNEUSE PHOTO PLEIN ÉCRAN (LIGHTBOX)                */}
      {/* ======================================================= */}
      {lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-[60] bg-nuit/95 backdrop-blur-md flex flex-col justify-between px-4 animate-in fade-in duration-150"
          style={{
            paddingTop: "calc(env(safe-area-inset-top, 0px) + 24px)",
            paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 16px)",
          }}
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="flex items-start justify-between gap-3 text-white max-w-3xl w-full mx-auto pt-1"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0 flex-1 pr-1">
              <span className="text-xs font-extrabold text-menthe uppercase tracking-wider leading-tight block mb-1">
                Photo HD {lightboxIndex + 1} / 3
              </span>
              <span className="text-sm sm:text-base font-extrabold text-white leading-snug block line-clamp-2 break-words">
                {product.name}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white flex items-center justify-center shrink-0 transition-colors active:scale-95"
              aria-label="Fermer la visionneuse"
            >
              <X className="w-6 h-6 stroke-[2.5]" />
            </button>
          </div>

          <div
            className="flex-1 flex items-center justify-center relative my-4 max-w-3xl w-full mx-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxIndex((lightboxIndex + 2) % 3)}
              className="absolute left-0 sm:left-2 z-10 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur-xs"
              aria-label="Photo précédente"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="px-12 flex items-center justify-center w-full h-full">
              {photoSlots[lightboxIndex] ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={photoSlots[lightboxIndex]}
                  alt={`${product.name} — Photo HD ${lightboxIndex + 1}`}
                  className="max-w-full max-h-[70vh] object-contain rounded-2xl shadow-2xl border border-white/15"
                />
              ) : (
                <div className="w-full max-w-sm aspect-square rounded-3xl bg-nuit-800 border-2 border-menthe/40 p-6 flex flex-col items-center justify-center text-center text-white space-y-3 shadow-2xl">
                  <div className="w-16 h-16 rounded-2xl bg-menthe/20 text-menthe flex items-center justify-center">
                    <ImageIcon className="w-8 h-8" />
                  </div>
                  <div className="text-base font-extrabold font-display">
                    {product.name}
                  </div>
                  <div className="text-lg font-extrabold text-menthe font-display">
                    {formatFCFA(product.recommendedPrice)}
                  </div>
                  <p className="text-xs text-nuit-300">
                    Visuel HD {lightboxIndex + 1} / 3 — Importez vos photos depuis Admin → Catalogue.
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setLightboxIndex((lightboxIndex + 1) % 3)}
              className="absolute right-0 sm:right-2 z-10 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur-xs"
              aria-label="Photo suivante"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div
            className="max-w-3xl w-full mx-auto flex flex-col sm:flex-row items-center justify-between gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2">
              {[0, 1, 2].map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${
                    lightboxIndex === idx
                      ? "bg-menthe text-white"
                      : "bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  Photo {idx + 1}
                </button>
              ))}
            </div>

            {downloadError && (
              <div className="w-full p-2.5 rounded-xl bg-red-500/20 border border-red-400/50 text-red-100 text-xs font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-300 shrink-0" />
                <span>{downloadError}</span>
              </div>
            )}

            <button
              type="button"
              disabled={downloadingKey !== null}
              onClick={() => handleDownloadPhoto(lightboxIndex)}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-menthe hover:bg-menthe-600 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-md active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {downloadingKey === `photo-${lightboxIndex}` ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Téléchargement...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 stroke-[2.5]" />
                  <span>Télécharger Photo HD {lightboxIndex + 1} (pleine qualité)</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
