/** Nom, dans l'adresse, de l'écran de partie de chaque jeu : `/<jeu>/partie`. */
const ECRAN_DE_PARTIE = 'partie';

/**
 * Dit si l'écran doit rester allumé à cette adresse : oui pendant la partie d'un jeu, quel
 * qu'il soit, non ailleurs (accueil, joueurs, configuration, podium). Un nouveau jeu en profite
 * sans rien déclarer, tant que sa partie se joue à `/<jeu>/partie`.
 */
export function ecranAllumePour(adresse: string): boolean {
  const chemin = adresse.split(/[?#]/, 1)[0] ?? '';
  const segments = chemin.split('/').filter((segment) => segment !== '');
  return segments.length >= 2 && segments[1] === ECRAN_DE_PARTIE;
}
