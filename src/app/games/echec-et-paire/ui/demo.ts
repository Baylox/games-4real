import { ecrireDemo, type DemoEchecs } from '../../../shared/ui/demo-echecs/demo';
import { texteAnnonce, titreFin, consigneDuTour } from './libelles';

const PRENOMS = ['Léa', 'Bruno'];
const annonce = (joueur: 0 | 1, effet: Parameters<typeof texteAnnonce>[0]['effet']): string =>
  `« ${texteAnnonce({ joueur, effet }, PRENOMS)} »`;

const secrets = (blancs: string, noirs: string) => ({
  blancs: `Secret : les tours${blancs}`,
  noirs: `Secret : les fous${noirs}`,
});
const INTACTES = secrets('', '');
const LEA_FRAGILE = secrets(', fragiles', '');
const BRUNO_TOUCHE = secrets(', fragiles', ', touchés');

/** Une fin de partie en dix étapes, « Voir une démo » : manquer, déduire, accuser, prendre la paire. */
export function demoDuJeu(): DemoEchecs {
  return ecrireDemo({
    camps: { blancs: ['Léa'], noirs: ['Bruno'] },
    position: 'r1bq1r1k/p1p2ppp/3b1n2/3N4/Q7/4P1P1/PP3PBP/R4RK1',
    marquees: ['a1', 'f1', 'c8', 'd6'],
    etapes: [
      {
        joueur: null,
        texte:
          'La partie est bien engagée. Léa a les blancs, Bruno les noirs. Chacun ne connaît que sa propre paire. Toi, tu vois les deux : ce sont les pièces marquées d’un point.',
        telephone: 'Le téléphone garde les paires secrètes.',
        secrets: INTACTES,
      },
      {
        joueur: 'Léa',
        coup: ['d5', 'f6'],
        texte:
          'Le cavalier de Léa prend un cavalier. Léa touche « J’ai pris… », puis « Cavalier ».',
        telephone: `Le téléphone annonce : ${annonce(0, 'rate')}. La paire de Bruno, ce ne sont pas les cavaliers.`,
        secrets: INTACTES,
      },
      {
        joueur: 'Bruno',
        coup: ['d8', 'f6'],
        texte: 'La dame de Bruno prend le cavalier de Léa. Bruno le déclare aussi.',
        telephone: `Le téléphone annonce : ${annonce(1, 'rate')}. La paire de Léa, ce ne sont pas les cavaliers.`,
        secrets: INTACTES,
      },
      {
        joueur: 'Léa',
        coup: ['g2', 'a8'],
        texte: 'Le fou de Léa traverse l’échiquier et prend une tour. Léa la déclare.',
        telephone: `Le téléphone annonce : ${annonce(0, 'rate')}. Ce ne sont pas les tours non plus.`,
        secrets: INTACTES,
      },
      {
        joueur: 'Léa',
        cases: ['c8', 'd6'],
        texte:
          'Ni les cavaliers, ni les tours : ce sont forcément les fous. Il n’y a plus de doute, donc Léa n’a plus le droit d’accuser. Elle doit prendre les deux fous.',
        telephone: `Le téléphone grise « J’accuse ». Il affiche : « ${consigneDuTour(true)} »`,
        secrets: INTACTES,
      },
      {
        joueur: 'Bruno',
        cases: ['a1', 'f1'],
        texte:
          'Pour Bruno, le doute est permis : les tours ou les fous ? Il a le droit d’accuser. Il touche « J’accuse », puis « Les tours ».',
        telephone: `Le téléphone annonce : ${annonce(1, 'bien-vu')}. Une seule tour suffira à Bruno.`,
        secrets: LEA_FRAGILE,
      },
      {
        joueur: 'Bruno',
        coup: ['c8', 'a6'],
        cases: ['f1'],
        texte: 'Bruno joue ensuite son coup. Son fou menace une tour de Léa.',
        telephone: 'Bruno touche sa moitié de l’écran. Le téléphone passe le tour à Léa.',
        secrets: LEA_FRAGILE,
      },
      {
        joueur: 'Léa',
        coup: ['a4', 'a6'],
        texte: 'La dame de Léa prend ce fou. Il fait partie de la paire de Bruno.',
        telephone: `Le téléphone annonce : ${annonce(0, 'touche')}.`,
        secrets: BRUNO_TOUCHE,
      },
      {
        joueur: 'Bruno',
        coup: ['f6', 'b2'],
        cases: ['a1'],
        texte:
          'La dame de Bruno prend un pion et menace une tour. S’il la prend au tour suivant, il gagne. Mais il a oublié son autre fou.',
        telephone: 'Le téléphone ne dit rien : un pion ne se déclare pas.',
        secrets: BRUNO_TOUCHE,
      },
      {
        joueur: 'Léa',
        coup: ['a6', 'd6'],
        texte:
          'La dame de Léa prend le second fou. Elle a les deux pièces de la paire : la partie s’arrête là, sans mat.',
        telephone: `Le téléphone annonce : « ${titreFin('paire', 'Léa')} ».`,
        secrets: secrets(', fragiles', ', pris'),
      },
    ],
  });
}
