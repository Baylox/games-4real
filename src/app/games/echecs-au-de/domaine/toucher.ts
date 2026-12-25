/**
 * Délai, en millisecondes, pendant lequel un toucher qui suit le lancer, ou « Coup joué », est pris
 * pour une maladresse.
 */
export const DELAI_ENTRE_DEUX_TOUCHERS = 500;

/**
 * Vrai si ce toucher arrive trop tôt après le toucher précédent (lancer du dé ou « Coup joué ») :
 * un double toucher sur « Lancer le dé » ne doit pas finir le tour, ni un double toucher sur
 * « Coup joué » lancer le dé de l'adversaire. Une horloge qui a reculé ne bloque rien.
 */
export function toucherTropRapproche(precedentA: number, maintenant: number): boolean {
  const ecart = maintenant - precedentA;
  return ecart >= 0 && ecart < DELAI_ENTRE_DEUX_TOUCHERS;
}
