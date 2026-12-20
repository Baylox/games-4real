import type { SessionPaire } from '../session/types';

/** Les moments où le téléphone sonne et vibre, selon les réglages. */
export type Evenement = 'touche' | 'bien-vu' | 'fausse-accusation' | 'victoire' | 'chute';

/**
 * Ce qui vient de se passer entre deux états de la partie : le « Touché », une accusation, la
 * victoire (par la paire ou par le mat), ou la chute du temps. `null` pour le reste : une prise
 * ratée, une prise notée en silence (le « Touché » ne doit pas se trahir), un tour qui passe, une
 * nulle.
 */
export function evenementEntre(avant: SessionPaire, apres: SessionPaire): Evenement | null {
  if (apres === avant) {
    return null;
  }
  if (apres.etape.phase === 'fin') {
    if (avant.etape.phase === 'fin') {
      return null;
    }
    switch (apres.etape.issue.comment) {
      case 'temps':
        return 'chute';
      case 'nulle':
        return null;
      default:
        return 'victoire';
    }
  }
  if (apres.annonce === null || apres.annonce === avant.annonce) {
    return null;
  }
  const { effet } = apres.annonce;
  return effet === 'rate' || effet === 'prise-notee' ? null : effet;
}
