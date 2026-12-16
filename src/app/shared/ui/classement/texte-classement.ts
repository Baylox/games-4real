import type { LigneClassement } from '../../../core/scores/scores';
import { formaterPoints } from '../format';

const TITRE = 'Le classement de la soirée';

/** Le classement en texte seul, court, à coller dans une messagerie : un titre puis un joueur par ligne. */
export function texteDuClassement(lignes: readonly LigneClassement[]): string {
  return [
    TITRE,
    ...lignes.map(
      (ligne) => `${ligne.rang}. ${ligne.prenom}\u00a0: ${formaterPoints(ligne.points)}`,
    ),
  ].join('\n');
}
