/**
 * Formatage des montants en Francs CFA (XOF / FCFA)
 * Conforme aux normes sénégalaises et aux exigences de Lukao.
 * Exemple: 1250000 -> "1 250 000 FCFA"
 */
export function formatFCFA(amount: number): string {
  // Le Franc CFA n'a pas de centimes.
  const formatted = new Intl.NumberFormat("fr-SN", {
    style: "decimal",
    maximumFractionDigits: 0,
  }).format(amount);

  // Normalisation de l'espace fine ou insécable pour affichage net
  return `${formatted.replace(/\s/g, " ")} FCFA`;
}
