/** Voix reçues par un candidat au vote secret. */
export interface VoixObtenues {
  readonly joueur: number;
  readonly voix: number;
}

export interface Depouillement {
  /** Un résultat par candidat, dans l'ordre des candidats, même sans voix. */
  readonly decompte: readonly VoixObtenues[];
  /** Ceux qui ont le plus de voix, dans l'ordre des candidats : un seul, ou les ex æquo. */
  readonly designes: readonly number[];
}

/** Compte les voix données aux candidats : au revote, seuls les ex æquo sont candidats. */
export function depouiller(candidats: readonly number[], voix: readonly number[]): Depouillement {
  const decompte = candidats.map((joueur) => ({ joueur, voix: voix.filter((cible) => cible === joueur).length }));
  const maximum = Math.max(...decompte.map((ligne) => ligne.voix));
  return { decompte, designes: decompte.filter((ligne) => ligne.voix === maximum).map((ligne) => ligne.joueur) };
}

/** On vote pour un candidat, jamais pour soi, comme au Complice. */
export function peutVoterPour(votant: number, cible: number, candidats: readonly number[]): boolean {
  return cible !== votant && candidats.includes(cible);
}
