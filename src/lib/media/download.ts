export interface DownloadMediaResult {
  method: "share" | "download";
  filename: string;
}

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
};

const EXT_TO_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
};

function sanitizeBaseName(name: string): string {
  return (
    name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "media-lukao"
  );
}

function resolveFilenameAndMime(
  url: string,
  requestedFilename: string,
  blobType: string,
  fallbackMime?: string
): { filename: string; mimeType: string } {
  const cleanBlobType = (blobType || "").split(";")[0].trim().toLowerCase();
  const urlPath = url.split("?")[0].split("#")[0];
  const urlExtMatch = urlPath.match(/\.([a-zA-Z0-9]{2,5})$/);
  const urlExt = urlExtMatch ? urlExtMatch[1].toLowerCase() : "";

  const reqExtMatch = requestedFilename.match(/\.([a-zA-Z0-9]{2,5})$/);
  const reqExt = reqExtMatch ? reqExtMatch[1].toLowerCase() : "";
  const baseWithoutExt = reqExtMatch
    ? requestedFilename.slice(0, -reqExtMatch[0].length)
    : requestedFilename;

  let ext = MIME_TO_EXT[cleanBlobType] || "";
  if (!ext && reqExt && EXT_TO_MIME[reqExt]) ext = reqExt === "jpeg" ? "jpg" : reqExt;
  if (!ext && urlExt && EXT_TO_MIME[urlExt]) ext = urlExt === "jpeg" ? "jpg" : urlExt;
  if (!ext && fallbackMime && MIME_TO_EXT[fallbackMime]) ext = MIME_TO_EXT[fallbackMime];
  if (!ext) ext = "bin";

  const mimeType =
    (cleanBlobType && cleanBlobType !== "application/octet-stream"
      ? cleanBlobType
      : "") ||
    EXT_TO_MIME[ext] ||
    fallbackMime ||
    "application/octet-stream";

  return {
    filename: `${sanitizeBaseName(baseWithoutExt)}.${ext}`,
    mimeType,
  };
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  link.rel = "noopener";
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // Laisse au navigateur mobile le temps d'initier le téléchargement avant de révoquer
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}

function isMobileDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return true;
  if (typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches) {
    return true;
  }
  return false;
}

/**
 * Télécharge un fichier média (image ou vidéo) en blob pour éviter l'ouverture brute
 * de l'URL Supabase dans le navigateur :
 * 1. Fetch en blob + résolution propre du nom et de l'extension (.jpg/.png/.mp4)
 * 2. Sur mobile compatible, ouvre la feuille de partage native (`navigator.share`)
 *    pour enregistrer directement dans la galerie/pellicule
 * 3. Sinon (ou en repli si le partage échoue/est annulé), déclenche un téléchargement
 *    local via `URL.createObjectURL(blob)` + `download` puis révoque l'URL.
 */
export async function downloadOrSaveMedia(
  url: string,
  filename: string,
  fallbackMime?: string
): Promise<DownloadMediaResult> {
  let response: Response;
  try {
    response = await fetch(url, { mode: "cors" });
  } catch {
    throw new Error(
      "Impossible de télécharger ce fichier (erreur réseau ou restriction CORS). Vérifiez votre connexion et réessayez."
    );
  }

  if (!response.ok) {
    throw new Error(
      `Échec du téléchargement du fichier (code ${response.status}). Veuillez réessayer.`
    );
  }

  const rawBlob = await response.blob();
  const { filename: finalFilename, mimeType } = resolveFilenameAndMime(
    url,
    filename,
    rawBlob.type,
    fallbackMime
  );
  const typedBlob =
    rawBlob.type === mimeType ? rawBlob : new Blob([rawBlob], { type: mimeType });

  if (
    isMobileDevice() &&
    typeof navigator !== "undefined" &&
    typeof navigator.canShare === "function" &&
    typeof navigator.share === "function" &&
    typeof File !== "undefined"
  ) {
    try {
      const file = new File([typedBlob], finalFilename, { type: mimeType });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: finalFilename,
        });
        return { method: "share", filename: finalFilename };
      }
    } catch {
      // Repli automatique vers le téléchargement direct si le partage natif échoue ou est annulé
    }
  }

  triggerBlobDownload(typedBlob, finalFilename);
  return { method: "download", filename: finalFilename };
}
