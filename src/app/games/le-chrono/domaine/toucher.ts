/** Délai, en millisecondes, pendant lequel un toucher sur un écran qui vient d'arriver est pris pour une maladresse. */
export const DELAI_ENTRE_DEUX_TOUCHERS = 500;

/**
 * Vrai si ce toucher arrive trop tôt après l'apparition de l'écran : un double toucher sur « C’est
 * moi » ne doit pas lancer le chrono. Une horloge qui a reculé ne bloque rien. « Stop » n'y est
 * jamais soumis : un essai ne s'arrête qu'au toucher du joueur.
 */
export function toucherTropRapproche(arriveeDeLEcran: number, maintenant: number): boolean {
  const ecart = maintenant - arriveeDeLEcran;
  return ecart >= 0 && ecart < DELAI_ENTRE_DEUX_TOUCHERS;
}
