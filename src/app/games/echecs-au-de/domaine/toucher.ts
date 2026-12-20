/** Délai, en millisecondes, pendant lequel un toucher qui suit le lancer est pris pour une maladresse. */
export const DELAI_ENTRE_DEUX_TOUCHERS = 500;

/**
 * Vrai si ce toucher arrive trop tôt après le lancer du dé : un double toucher sur « Lancer le dé »
 * ne doit pas finir le tour. Une horloge qui a reculé ne bloque rien.
 */
export function toucherTropRapproche(lanceA: number, maintenant: number): boolean {
  const ecart = maintenant - lanceA;
  return ecart >= 0 && ecart < DELAI_ENTRE_DEUX_TOUCHERS;
}
