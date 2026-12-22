import type { Accusation, Verdict } from './types';

export interface Compte {
  /** Combien de tableaux ont disparu : un par voleur qui a décroché. */
  readonly vols: number;
  /** Vrai quand rien ou tout a disparu : il n'y a plus personne à accuser. */
  readonly decide: boolean;
}

export function issueDuCompte(voleurs: readonly number[], appeles: readonly number[]): Compte {
  const vols = appeles.filter((id) => voleurs.includes(id)).length;
  return { vols, decide: vols === 0 || vols === appeles.length };
}

/** `accuses` est `null` quand le compte des tableaux a suffi. */
export function verdict(
  voleurs: readonly number[],
  appeles: readonly number[],
  accuses: Accusation | null,
): Verdict {
  if (issueDuCompte(voleurs, appeles).vols === 0) {
    return { vainqueur: 'maison', raison: 'aucun-vol' };
  }
  if (accuses === null) {
    return { vainqueur: 'bande', raison: 'tout-vole' };
  }
  if (accuses === 'egalite') {
    return { vainqueur: 'bande', raison: 'egalite' };
  }
  return accuses.every((id) => voleurs.includes(id))
    ? { vainqueur: 'maison', raison: 'demasques' }
    : { vainqueur: 'bande', raison: 'innocent-accuse' };
}
