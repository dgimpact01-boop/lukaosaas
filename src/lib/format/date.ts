/**
 * Formatage des dates au format strict sénégalais / français : jour/mois/année (JJ/MM/AAAA)
 * Exemples : 20/11/2026 ou 19/11/2026
 */
export function formatDateSN(dateString: string | Date): string {
  const date = typeof dateString === "string" ? new Date(dateString) : dateString;

  if (isNaN(date.getTime())) {
    return dateString as string;
  }

  // Format strict JJ/MM/AAAA (ex: 20/11/2026)
  return new Intl.DateTimeFormat("fr-SN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Africa/Dakar",
  }).format(date);
}
