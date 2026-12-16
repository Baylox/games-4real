export const MAXIMUM_JOUEURS = 12;
export const LONGUEUR_MAXIMALE_PRENOM = 20;

/** La liste des prénoms, dans l'ordre de la table. Son format n'a jamais changé. */
export const CLE_JOUEURS = 'joueurs';
/** Les prénoms des joueurs en pause, enregistrés à part pour ne pas toucher à la liste. */
export const CLE_JOUEURS_EN_PAUSE = 'joueurs-en-pause';

export type CodeErreurJoueurs =
  | 'PRENOM_VIDE'
  | 'PRENOM_TROP_LONG'
  | 'PRENOM_EN_DOUBLE'
  | 'TROP_DE_JOUEURS'
  | 'POSITION_INVALIDE';

export class ErreurJoueurs extends Error {
  readonly code: CodeErreurJoueurs;

  constructor(code: CodeErreurJoueurs) {
    super(code);
    this.name = 'ErreurJoueurs';
    this.code = code;
  }
}

export function nettoyerPrenom(prenom: string): string {
  return prenom.trim().replace(/\s+/g, ' ');
}

/** Même comparaison que le domaine, qui refuse les doublons sans tenir compte de la casse. */
export function memePrenom(a: string, b: string): boolean {
  return nettoyerPrenom(a).toLowerCase() === nettoyerPrenom(b).toLowerCase();
}

export function verifierPrenom(
  prenoms: readonly string[],
  candidat: string,
  indexIgnore?: number,
): CodeErreurJoueurs | null {
  const prenom = nettoyerPrenom(candidat);
  if (prenom === '') {
    return 'PRENOM_VIDE';
  }
  if (prenom.length > LONGUEUR_MAXIMALE_PRENOM) {
    return 'PRENOM_TROP_LONG';
  }
  const doublon = prenoms.some(
    (autre, index) => index !== indexIgnore && memePrenom(autre, prenom),
  );
  return doublon ? 'PRENOM_EN_DOUBLE' : null;
}

export function ajouterJoueur(prenoms: readonly string[], prenom: string): string[] {
  if (prenoms.length >= MAXIMUM_JOUEURS) {
    throw new ErreurJoueurs('TROP_DE_JOUEURS');
  }
  exigerPrenomValide(prenoms, prenom);
  return [...prenoms, nettoyerPrenom(prenom)];
}

export function retirerJoueur(prenoms: readonly string[], index: number): string[] {
  exigerPosition(prenoms, index);
  return prenoms.filter((_, position) => position !== index);
}

export function renommerJoueur(
  prenoms: readonly string[],
  index: number,
  prenom: string,
): string[] {
  exigerPosition(prenoms, index);
  exigerPrenomValide(prenoms, prenom, index);
  return prenoms.map((ancien, position) => (position === index ? nettoyerPrenom(prenom) : ancien));
}

export function deplacerJoueur(prenoms: readonly string[], depuis: number, vers: number): string[] {
  exigerPosition(prenoms, depuis);
  exigerPosition(prenoms, vers);
  const resultat = [...prenoms];
  const [deplace] = resultat.splice(depuis, 1);
  resultat.splice(vers, 0, deplace);
  return resultat;
}

/**
 * Fait tourner la tablée pour que ce joueur commence : il passe en tête et les autres suivent
 * dans l'ordre où ils sont assis, ceux en pause compris. Le téléphone passe toujours au voisin.
 */
export function fairePasserEnTete(prenoms: readonly string[], index: number): string[] {
  exigerPosition(prenoms, index);
  return [...prenoms.slice(index), ...prenoms.slice(0, index)];
}

/** Il faut au moins deux joueurs présents pour que tirer au sort qui commence ait un sens. */
export function peutTirerQuiCommence(
  prenoms: readonly string[],
  enPause: readonly string[],
): boolean {
  return joueursPresents(prenoms, enPause).length >= 2;
}

/**
 * Tire au sort, parmi les joueurs présents, celui qui commence, et renvoie sa place dans la liste
 * complète ; null s'il y a moins de deux joueurs présents. Le hasard est injecté : `alea` rend un
 * nombre de [0, 1[.
 */
export function tirerQuiCommence(
  prenoms: readonly string[],
  enPause: readonly string[],
  alea: () => number,
): number | null {
  if (!peutTirerQuiCommence(prenoms, enPause)) {
    return null;
  }
  const places = prenoms.flatMap((prenom, index) => (estEnPause(enPause, prenom) ? [] : [index]));
  return places[Math.min(places.length - 1, Math.floor(alea() * places.length))];
}

export function estEnPause(enPause: readonly string[], prenom: string): boolean {
  return enPause.some((autre) => memePrenom(autre, prenom));
}

/** Les joueurs à qui distribuer une nouvelle partie : tout le monde sauf ceux en pause. */
export function joueursPresents(prenoms: readonly string[], enPause: readonly string[]): string[] {
  return prenoms.filter((prenom) => !estEnPause(enPause, prenom));
}

/** Met en pause le joueur à cette position, ou le fait reprendre s'il l'était déjà. */
export function basculerPause(
  prenoms: readonly string[],
  enPause: readonly string[],
  index: number,
): string[] {
  exigerPosition(prenoms, index);
  const prenom = prenoms[index];
  return prenoms.filter((autre) =>
    memePrenom(autre, prenom) ? !estEnPause(enPause, prenom) : estEnPause(enPause, autre),
  );
}

export function renommerEnPause(
  enPause: readonly string[],
  ancien: string,
  nouveau: string,
): string[] {
  return enPause.map((prenom) => (memePrenom(prenom, ancien) ? nettoyerPrenom(nouveau) : prenom));
}

/**
 * Relit les joueurs en pause sans jamais échouer : une valeur absente ou inattendue ne met
 * personne en pause, et un prénom qui n'est plus dans la liste est oublié.
 */
export function lirePauses(prenoms: readonly string[], valeur: unknown): string[] {
  return estListeDePauses(valeur) ? prenoms.filter((prenom) => estEnPause(valeur, prenom)) : [];
}

export function estListeDePauses(valeur: unknown): valeur is string[] {
  return Array.isArray(valeur) && valeur.every((prenom) => typeof prenom === 'string');
}

export function estListeDePrenoms(valeur: unknown): valeur is string[] {
  if (!Array.isArray(valeur) || valeur.length > MAXIMUM_JOUEURS) {
    return false;
  }
  return valeur.every(
    (prenom, index) =>
      typeof prenom === 'string' &&
      verifierPrenom(valeur.slice(0, index) as string[], prenom) === null,
  );
}

function exigerPrenomValide(
  prenoms: readonly string[],
  prenom: string,
  indexIgnore?: number,
): void {
  const erreur = verifierPrenom(prenoms, prenom, indexIgnore);
  if (erreur !== null) {
    throw new ErreurJoueurs(erreur);
  }
}

function exigerPosition(prenoms: readonly string[], index: number): void {
  if (!Number.isInteger(index) || index < 0 || index >= prenoms.length) {
    throw new ErreurJoueurs('POSITION_INVALIDE');
  }
}
