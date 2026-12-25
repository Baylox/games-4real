import { ecrireDemo, type DemoEchecs } from '../../../shared/ui/demo-echecs/demo';
import { POSITION_DE_DEPART } from '../../../shared/ui/demo-echecs/echiquier';
import type { Piece } from '../domaine/types';
import { nomDePiece } from './libelles';

const tire = (piece: Piece): string => `Le téléphone lance le dé : « ${nomDePiece(piece)} ».`;

/** Une partie éclair, du premier lancer à la prise du roi, « Voir une démo ». */
export function demoDuJeu(): DemoEchecs {
  return ecrireDemo({
    camps: { blancs: ['Léa'], noirs: ['Bruno'] },
    position: POSITION_DE_DEPART,
    etapes: [
      {
        joueur: 'Léa',
        cases: ['a1', 'h1'],
        texte:
          'Léa a les blancs : elle commence et touche « Lancer le dé ». Le dé donne la tour. Mais ses deux tours sont coincées.',
        telephone: tire('tour'),
      },
      {
        joueur: 'Léa',
        coup: ['f2', 'f3'],
        texte:
          'Léa touche « Relancer ». Le dé donne le pion : elle avance celui qu’elle veut. Puis elle touche « Coup joué ».',
        telephone: tire('pion'),
      },
      {
        joueur: 'Bruno',
        coup: ['e7', 'e5'],
        texte:
          'Bruno lance le dé à son tour : encore le pion. Il en avance un, et sa dame peut maintenant sortir.',
        telephone: tire('pion'),
      },
      {
        joueur: 'Léa',
        coup: ['b1', 'c3'],
        texte: 'Le dé donne le cavalier. Léa en sort un : il saute par-dessus les pions.',
        telephone: tire('cavalier'),
      },
      {
        joueur: 'Bruno',
        coup: ['d8', 'h4'],
        cases: ['e1'],
        texte:
          'Le dé donne la dame. Bruno vise le roi de Léa, en diagonale. Ici, personne n’annonce « échec ».',
        telephone: tire('dame'),
      },
      {
        joueur: 'Léa',
        coup: ['c3', 'd5'],
        texte:
          'Un pion protégerait le roi de Léa, mais le dé donne le cavalier. Aucun cavalier ne peut aider le roi. Léa en joue un quand même.',
        telephone: tire('cavalier'),
      },
      {
        joueur: 'Bruno',
        coup: ['h4', 'e1'],
        texte: 'Le dé redonne la dame à Bruno. Elle prend le roi : Bruno a gagné.',
        telephone: tire('dame'),
      },
      {
        joueur: 'Bruno',
        texte: 'Bruno touche « Fin de partie », puis son prénom.',
        telephone: 'Le téléphone affiche : « Bruno gagne ».',
      },
    ],
  });
}
