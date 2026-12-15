import { ErreurJeu } from './erreurs';
import { determinerVainqueur } from './vainqueur';
import type { Partie } from './types';

export function eliminerJoueur(partie: Partie, idJoueur: number): Partie {
  if (partie.statut === 'terminee') {
    throw new ErreurJeu('PARTIE_TERMINEE');
  }
  if (partie.statut === 'attente-devinette') {
    throw new ErreurJeu('DEVINETTE_EN_ATTENTE');
  }
  const elimine = partie.joueurs.find((joueur) => joueur.id === idJoueur);
  if (elimine === undefined) {
    throw new ErreurJeu('JOUEUR_INCONNU');
  }
  if (elimine.elimine) {
    throw new ErreurJeu('JOUEUR_DEJA_ELIMINE');
  }

  const suivante: Partie = {
    ...partie,
    joueurs: partie.joueurs.map((joueur) => (joueur.id === idJoueur ? { ...joueur, elimine: true } : joueur)),
    eliminations: [...partie.eliminations, { joueur: idJoueur, role: elimine.role }],
  };
  // Dernière chance : l'intrus comme le joueur sans mot peuvent encore deviner le mot des civils.
  if (elimine.role === 'sans-mot' || elimine.role === 'intrus') {
    return { ...suivante, statut: 'attente-devinette' };
  }
  const vainqueur = determinerVainqueur(suivante);
  return vainqueur === null ? suivante : { ...suivante, statut: 'terminee', vainqueur };
}
