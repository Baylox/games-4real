import { entierAleatoire, melanger } from './hasard';
import type { Alea, Partie } from './types';

export function ordreDeParole(partie: Partie, alea: Alea): number[] {
  const enJeu = partie.joueurs.filter((joueur) => !joueur.elimine);
  const ordre = melanger(
    enJeu.filter((joueur) => joueur.role !== 'sans-mot').map((joueur) => joueur.id),
    alea,
  );
  const sansMot = enJeu.find((joueur) => joueur.role === 'sans-mot');
  if (sansMot !== undefined) {
    // Sans mot, il ne peut s'inspirer d'aucun indice s'il parle en premier.
    const position = 1 + entierAleatoire(ordre.length, alea);
    ordre.splice(position, 0, sansMot.id);
  }
  return ordre;
}
