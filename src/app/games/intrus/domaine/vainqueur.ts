import type { Partie, Vainqueur } from './types';

export function determinerVainqueur(partie: Partie): Vainqueur | null {
  const enJeu = partie.joueurs.filter((joueur) => !joueur.elimine);
  const campCivilEnJeu = enJeu.filter((joueur) => joueur.role === 'civil' || joueur.role === 'dindon').length;
  if (campCivilEnJeu === enJeu.length) {
    return 'civils';
  }
  if (campCivilEnJeu <= 1) {
    return 'intrus';
  }
  return null;
}
