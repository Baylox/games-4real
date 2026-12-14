import { ErreurJeu } from './erreurs';
import type { Joueur, Partie, PointsJoueur, Vainqueur } from './types';

const POINTS_CIVIL = 2;
const POINTS_INTRUS = 6;
const POINTS_SANS_MOT = 8;

export function calculerPoints(partie: Partie): PointsJoueur[] {
  if (partie.statut !== 'terminee' || partie.vainqueur === null) {
    throw new ErreurJeu('PARTIE_NON_TERMINEE');
  }
  const vainqueur = partie.vainqueur;
  return partie.joueurs.map((joueur) => ({ joueur: joueur.id, points: pointsDe(joueur, vainqueur) }));
}

function pointsDe(joueur: Joueur, vainqueur: Vainqueur): number {
  switch (vainqueur) {
    case 'civils':
      return joueur.role === 'civil' ? POINTS_CIVIL : 0;
    case 'intrus':
      if (joueur.role === 'intrus') return POINTS_INTRUS;
      return joueur.role === 'sans-mot' && !joueur.elimine ? POINTS_SANS_MOT : 0;
    case 'sans-mot':
      return joueur.role === 'sans-mot' ? POINTS_SANS_MOT : 0;
  }
}
