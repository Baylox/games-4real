/** Délai, en millisecondes, pendant lequel un toucher sur un écran qui vient d'arriver est pris pour une maladresse. */
export const DELAI_ENTRE_DEUX_TOUCHERS = 500;

/**
 * Vrai si ce toucher arrive trop tôt après l'apparition de l'écran. Les boutons se succèdent au
 * même endroit : un double toucher ne doit ni valider un rangement ni sauter une révélation.
 * Une horloge qui a reculé ne bloque rien : le toucher est alors accepté.
 */
export function toucherTropRapproche(arriveeDeLEcran: number, maintenant: number): boolean {
  const ecart = maintenant - arriveeDeLEcran;
  return ecart >= 0 && ecart < DELAI_ENTRE_DEUX_TOUCHERS;
}
