import { memePrenom } from '../joueurs/joueurs';

export interface ScoreJoueur {
  readonly prenom: string;
  readonly points: number;
}

export type Scores = readonly ScoreJoueur[];

export interface LigneClassement extends ScoreJoueur {
  readonly rang: number;
}

export const SCORES_VIDES: Scores = Object.freeze([]);

export function ajouterPoints(scores: Scores, gains: readonly ScoreJoueur[]): ScoreJoueur[] {
  return gains.reduce<ScoreJoueur[]>(
    (cumul, gain) => {
      const existant = cumul.find((score) => memePrenom(score.prenom, gain.prenom));
      if (existant === undefined) {
        return [...cumul, { prenom: gain.prenom, points: gain.points }];
      }
      return cumul.map((score) =>
        score === existant ? { prenom: score.prenom, points: score.points + gain.points } : score,
      );
    },
    [...scores],
  );
}

/**
 * Ne garde que les gains des joueurs encore inscrits : un prénom renommé ou retiré pendant la
 * partie ne doit pas revenir au classement sous les traits d'un joueur fantôme. `inscrits` vaut
 * `null` quand la liste des joueurs n'a jamais été enregistrée : il n'y a alors rien à comparer.
 */
export function gainsDesInscrits(
  gains: readonly ScoreJoueur[],
  inscrits: readonly string[] | null,
): ScoreJoueur[] {
  if (inscrits === null) {
    return [...gains];
  }
  return gains.filter((gain) => inscrits.some((prenom) => memePrenom(prenom, gain.prenom)));
}

export function classement(scores: Scores): LigneClassement[] {
  const tries = [...scores].sort(
    (a, b) => b.points - a.points || a.prenom.localeCompare(b.prenom, 'fr'),
  );
  return tries.map((score) => ({
    rang: 1 + tries.findIndex((autre) => autre.points === score.points),
    prenom: score.prenom,
    points: score.points,
  }));
}

/** Tant que personne n'a marqué, il n'y a pas de soirée à terminer ni de podium à montrer. */
export function desPointsSontMarques(scores: Scores): boolean {
  return scores.some((score) => score.points > 0);
}

export function renommerDansScores(scores: Scores, ancien: string, nouveau: string): ScoreJoueur[] {
  const renomme = scores.find((score) => memePrenom(score.prenom, ancien));
  if (renomme === undefined) {
    return [...scores];
  }
  const autres = scores.filter((score) => score !== renomme);
  if (autres.some((score) => memePrenom(score.prenom, nouveau))) {
    return ajouterPoints(autres, [{ prenom: nouveau, points: renomme.points }]);
  }
  return scores.map((score) =>
    score === renomme ? { prenom: nouveau, points: score.points } : score,
  );
}

export function retirerDesScores(scores: Scores, prenom: string): ScoreJoueur[] {
  return scores.filter((score) => !memePrenom(score.prenom, prenom));
}

export function estScores(valeur: unknown): valeur is ScoreJoueur[] {
  return (
    Array.isArray(valeur) &&
    valeur.every(
      (score: unknown) =>
        typeof score === 'object' &&
        score !== null &&
        typeof (score as ScoreJoueur).prenom === 'string' &&
        (score as ScoreJoueur).prenom.trim() !== '' &&
        Number.isFinite((score as ScoreJoueur).points) &&
        (score as ScoreJoueur).points >= 0,
    )
  );
}
