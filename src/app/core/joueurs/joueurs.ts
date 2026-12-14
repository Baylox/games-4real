export const MAXIMUM_JOUEURS = 12;
export const LONGUEUR_MAXIMALE_PRENOM = 20;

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
