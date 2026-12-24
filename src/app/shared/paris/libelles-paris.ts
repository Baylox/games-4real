import { listerPrenoms } from '../ui/format';
import type { SectionDeRegles } from '../ui/regles/regles';
import type { FinAParier, PariJuge, PremierePrise, Question } from './paris';

/** Espace insécable, avant « : » et « ? ». */
const INS = '\u00a0';

const PRISES: Readonly<Record<PremierePrise, string>> = {
  pion: 'Pion',
  cavalier: 'Cavalier',
  fou: 'Fou',
  tour: 'Tour',
  dame: 'Dame',
  aucune: 'Aucune, ou on ne sait plus',
};

const FINS: Readonly<Record<FinAParier, string>> = {
  paire: 'Paire prise',
  mat: 'Mat ou abandon',
  temps: 'Au temps',
  nulle: 'Nulle',
};

const QUESTIONS: Readonly<Record<Question, string>> = {
  vainqueur: `Qui gagne${INS}?`,
  prise: `Première pièce prise${INS}?`,
  fin: `Comment ça finit${INS}?`,
};

const VERDICTS: Readonly<Record<PariJuge['verdict'], string>> = {
  juste: 'Juste',
  rate: 'Raté',
  annule: 'Ne compte pas',
};

export const libellePrise = (prise: PremierePrise): string => PRISES[prise];
export const libelleFin = (fin: FinAParier): string => FINS[fin];
export const libelleQuestion = (question: Question): string => QUESTIONS[question];
export const libelleVerdict = (verdict: PariJuge['verdict']): string => VERDICTS[verdict];

export function libelleChoix({ question, choix }: PariJuge): string {
  switch (question) {
    case 'vainqueur':
      return choix;
    case 'prise':
      return libellePrise(choix as PremierePrise);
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

/** La section des règles, la même pour les trois jeux ; `avecLaFin` : on parie aussi sur la fin. */
export function reglesDuPari(avecLaFin: boolean): SectionDeRegles {
  return {
    titre: 'Le pari de la table',
    lignes: [
      'À trois ou plus, ceux qui regardent parient avant le premier coup. Une case, avant la partie, permet de s’en passer.',
      'Le téléphone passe entre eux, en secret.',
      avecLaFin
        ? 'On parie sur le vainqueur, la première pièce prise, et comment la partie finit.'
        : 'On parie sur le vainqueur et sur la première pièce prise.',
      'Pendant la partie, commentez et chambrez. Jamais souffler un coup.',
      'Retenez la première pièce prise : le téléphone la demande à la fin, puis dévoile les paris.',
      'Personne ne sait plus ? Ce pari ne compte pas.',
      'Nulle : sans vainqueur, le pari sur le vainqueur est raté pour tous.',
      'Le meilleur flair peut défier le vainqueur à la partie suivante. Il n’y a rien d’autre à gagner.',
    ],
  };
}
