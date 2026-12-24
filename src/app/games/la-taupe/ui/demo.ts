import { ecrireDemo, type DemoEchecs } from '../../../shared/ui/demo-echecs/demo';
import { POSITION_DE_DEPART } from '../../../shared/ui/demo-echecs/echiquier';
import { libelleEnsuite, titreFin, titreJugement } from './libelles';

const SECRETS = { blancs: 'Tom est la taupe', noirs: 'aucune taupe' };

/** Le mat le plus court des échecs, un coup par joueur, puis le jugement : « Voir une démo ». */
export function demoDuJeu(): DemoEchecs {
  return ecrireDemo({
    camps: { blancs: ['Léa', 'Tom'], noirs: ['Bruno', 'Chloé'] },
    position: POSITION_DE_DEPART,
    etapes: [
      {
        joueur: null,
        texte:
          'Léa et Tom ont les blancs, Bruno et Chloé les noirs. Chacun a lu son rôle en secret. Toi, tu le sais : Tom est la taupe. Il veut faire perdre son propre camp.',
        telephone: 'Le téléphone a montré à chacun son rôle, et rien d’autre.',
        secrets: SECRETS,
      },
      {
        joueur: 'Léa',
        coup: ['f2', 'f3'],
        texte: 'Léa avance un pion. Elle joue loyal, mais ce coup découvre un peu son roi.',
        telephone: `Le téléphone montre qui jouera le prochain coup des blancs : « ${libelleEnsuite('Tom')} ».`,
        secrets: SECRETS,
      },
      {
        joueur: 'Bruno',
        coup: ['e7', 'e5'],
        texte: 'Bruno avance un pion. La dame noire peut maintenant sortir.',
        telephone:
          'Bruno touche la moitié des noirs. Le téléphone arrête leur temps et fait partir celui des blancs.',
        secrets: SECRETS,
      },
      {
        joueur: 'Tom',
        coup: ['g2', 'g4'],
        cases: ['e1'],
        texte:
          'Ce pion pouvait encore protéger le roi : Tom l’éloigne exprès. À voix haute, il dit : « Je voulais attaquer ! »',
        telephone: 'Le téléphone ne signale rien. À vous d’ouvrir l’œil.',
        secrets: SECRETS,
      },
      {
        joueur: 'Chloé',
        coup: ['d8', 'h4'],
        cases: ['e1'],
        texte:
          'La dame de Chloé attaque le roi. Il ne peut ni fuir ni être protégé : c’est mat. Les noirs ont gagné aux échecs.',
        telephone: 'Chloé touche « Fin de partie », puis « Bruno et Chloé ».',
        secrets: SECRETS,
      },
      {
        joueur: null,
        cases: ['f3', 'g4'],
        texte:
          'Léa et Tom ont chacun joué un mauvais coup. Qui l’a fait exprès ? Chacun se défend et accuse l’autre.',
        telephone: `Le téléphone affiche : « ${titreJugement(['Léa', 'Tom'])} ». Il compte le temps du débat.`,
        secrets: SECRETS,
      },
      {
        joueur: null,
        texte:
          'Les vainqueurs votent : Bruno d’abord, puis Chloé. Chacun vote en secret, contre Léa ou contre Tom. Tous deux choisissent Tom.',
        telephone: 'Le téléphone passe de Bruno à Chloé et garde leurs votes.',
        secrets: SECRETS,
      },
      {
        joueur: null,
        texte:
          'Tom a plus de voix que Léa : la taupe est démasquée. Tous les autres gagnent, même Léa. Avec une voix chacun, Tom aurait gagné seul.',
        telephone: `Le téléphone révèle : « ${titreFin('Tom')} ».`,
        secrets: SECRETS,
      },
    ],
  });
}
