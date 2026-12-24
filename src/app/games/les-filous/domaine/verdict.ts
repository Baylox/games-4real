import { estRempli } from './contrats';
import type { Gain, MancheJouee, Objectif, Verdict } from './types';

/** Ceux qui ont deviné le contrat de `cible`, qu'il soit rempli ou raté. */
export function devinsDe({ contrats, accusations }: MancheJouee, cible: number): number[] {
  return accusations.flatMap((accusation, accusateur) =>
    accusation.cible === cible && accusation.contrat === contrats[cible] ? [accusateur] : [],
  );
}

/** Un contrat est réussi s'il est rempli et que personne ne l'a deviné. */
export function verdicts(manche: MancheJouee): Verdict[] {
  const { contrats, plis } = manche;
  return contrats.map((contrat, joueur) => {
    if (!estRempli(contrat, joueur, plis, contrats.length)) {
      return 'rate';
    }
    return devinsDe(manche, joueur).length > 0 ? 'decouvert' : 'reussi';
  });
}

/**
 * Ce que la manche rapporte à chacun. Une accusation juste paie même contre un contrat raté, et une
 * fausse paie celui qu'elle vise : un joueur dont le contrat est raté a encore quelque chose à jouer.
 * Dire vrai paie un point de plus que mentir, sans quoi personne n'a de raison de dire vrai.
 */
export function gains(manche: MancheJouee): Gain[] {
  const { contrats, annonces, accusations } = manche;
  return verdicts(manche).map((verdict, joueur) => {
    const { cible, contrat } = accusations[joueur];
    const trompe = accusations.some(
      (accusation) => accusation.cible === joueur && accusation.contrat !== contrats[joueur],
    );
    const reussite = annonces?.[joueur] === contrats[joueur] ? 3 : 2;
    return {
      contrat: verdict === 'reussi' ? reussite : 0,
      leurre: trompe ? 1 : 0,
      accusation: contrats[cible] === contrat ? 1 : 0,
    };
  });
}

export function pointsDe({ contrat, leurre, accusation }: Gain): number {
  return contrat + leurre + accusation;
}

/** Les points de chaque joueur, toutes manches réunies. */
export function totaux(manches: readonly MancheJouee[], nombre: number): number[] {
  const parManche = manches.map((manche) => gains(manche).map(pointsDe));
  return Array.from({ length: nombre }, (_, id) =>
    parManche.reduce((total, points) => total + points[id], 0),
  );
}

/** Terminée dès qu'un joueur a assez de points, seul en tête. */
export function estTerminee(points: readonly number[], objectif: Objectif): boolean {
  return Math.max(...points) >= objectif && enTete(points).length === 1;
}

/** Les joueurs qui ont le plus de points. */
export function enTete(points: readonly number[]): number[] {
  const meilleur = Math.max(...points);
  return points.flatMap((nombre, id) => (nombre === meilleur ? [id] : []));
}
