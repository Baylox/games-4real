import { listerPrenoms } from '../ui/format';
import type { SectionDeRegles } from '../ui/regles/regles';
import type { FinAParier, PariJuge, PremiereDame, Question } from './paris';

/** Espace insécable, avant « : » et « ? ». */
const INS = '\u00a0';

const FINS: Readonly<Record<FinAParier, string>> = {
  paire: 'Paire prise',
  mat: 'Mat ou abandon',
  temps: 'Au temps',
  nulle: 'Nulle',
};

const QUESTIONS: Readonly<Record<Question, string>> = {
  vainqueur: `Qui gagne${INS}?`,
  dame: `Qui perd sa dame en premier${INS}?`,
  fin: `Comment ça finit${INS}?`,
};

const VERDICTS: Readonly<Record<PariJuge['verdict'], string>> = {
  juste: 'Juste',
  rate: 'Raté',
  annule: 'Ne compte pas',
};

/** « Léa (blancs) », « Bruno (noirs) », « Personne ». `duellistes` : les blancs, puis les noirs. */
export function libelleDame(dame: PremiereDame, duellistes: readonly string[]): string {
  switch (dame) {
    case 'personne':
      return 'Personne';
    case 'inconnue':
      return 'On ne sait plus';
    default:
      return `${duellistes[dame]} (${dame === 0 ? 'blancs' : 'noirs'})`;
  }
}

export const libelleFin = (fin: FinAParier): string => FINS[fin];
export const libelleQuestion = (question: Question): string => QUESTIONS[question];
export const libelleVerdict = (verdict: PariJuge['verdict']): string => VERDICTS[verdict];

export function libelleChoix({ question, choix }: PariJuge): string {
  switch (question) {
    case 'vainqueur':
      return choix;
    case 'dame':
      return choix === 'personne' ? 'Personne' : choix;
    case 'fin':
      return libelleFin(choix as FinAParier);
  }
}

export function libelleJustes(justes: number): string {
  return justes >= 2 ? `${justes}${INS}paris justes` : `${justes}${INS}pari juste`;
}

export function annonceDuFlair(meilleurs: readonly string[]): string {
  if (meilleurs.length === 0) {
    return 'Personne n’a vu juste';
  }
  const exAequo = meilleurs.length > 1 ? ', ex æquo' : '';
  return `Meilleur flair${INS}: ${listerPrenoms(meilleurs)}${exAequo}`;
}

/** Ce que gagne le meilleur flair : une place dans la partie suivante. `gagnant` nul : nulle. */
export function defiDuFlair(
  meilleurs: readonly string[],
  gagnant: string | null,
  duellistes: readonly string[],
): string | null {
  if (meilleurs.length === 0) {
    return null;
  }
  const adversaire = gagnant ?? duellistes.join(' ou ');
  return meilleurs.length === 1
    ? `${meilleurs[0]} peut défier ${adversaire}.`
    : `${listerPrenoms(meilleurs)}, décidez qui défie ${adversaire}.`;
}

export function descriptionOption(): string {
  return 'Ceux qui regardent parient en secret avant le premier coup.';
}

/**
 * La section des règles, la même pour les trois jeux ; `avecLaFin` : on parie aussi sur la fin.
 * `armageddon` : le jeu propose l'option où une nulle fait gagner les noirs, pour le pari aussi.
 */
export function reglesDuPari(
  avecLaFin: boolean,
  { armageddon = false }: { readonly armageddon?: boolean } = {},
): SectionDeRegles {
  return {
    titre: 'Le pari de la table',
    lignes: [
      'À trois ou plus, ceux qui regardent parient avant le premier coup. Pour jouer sans pari, décochez la case avant la partie.',
      'Le téléphone passe de l’un à l’autre. Chacun parie en secret, et garde ses paris pour lui jusqu’à la fin.',
      avecLaFin
        ? 'On parie sur trois choses : qui gagne, qui perd sa dame en premier, et comment la partie finit.'
        : 'On parie sur deux choses : qui gagne, et qui perd sa dame en premier.',
      'Pendant la partie, commentez et chambrez. Jamais souffler un coup.',
      'Une dame sacrifiée ou échangée compte. Celle d’un pion promu ne compte pas.',
      'Retenez qui perd sa dame en premier. Le téléphone le demande à la fin, puis dévoile les paris.',
      'Personne ne sait plus ? Ce pari ne compte pour personne.',
      ...(armageddon
        ? [
            'Nulle : le pari sur le vainqueur est raté pour tous, sauf avec l’option « Armageddon ». Les autres comptent.',
            'Avec « Armageddon », une nulle fait gagner les noirs, pour le pari aussi.',
          ]
        : [
            'Nulle sans vainqueur : le pari sur le vainqueur est raté pour tous. Les autres comptent.',
          ]),
      'Le meilleur flair, c’est celui qui a le plus de paris justes. Il peut défier le vainqueur à la partie suivante.',
      'À égalité, les ex æquo choisissent entre eux qui le défie. Il n’y a rien d’autre à gagner.',
    ],
  };
}
