import type { Partie, Vainqueur } from './types';

export function determinerVainqueur(partie: Partie): Vainqueur | null {
  const enJeu = partie.joueurs.filter((joueur) => !joueur.elimine);
  const civilsEnJeu = enJeu.filter((joueur) => joueur.role === 'civil').length;
  if (civilsEnJeu === enJeu.length) {
    return 'civils';
  }
  if (civilsEnJeu <= 1) {
    return 'intrus';
  }
  return null;
}
