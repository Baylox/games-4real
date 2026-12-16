import { memePrenom, nettoyerPrenom } from './joueurs';

/** Les couleurs des joueurs, enregistrées à part pour ne pas toucher à la liste des prénoms. */
export const CLE_COULEURS_DES_JOUEURS = 'joueurs-couleurs';

/** Autant que de teintes de papillote : `shared/ui/teintes.ts` donne le nom de chacune. */
export const NOMBRE_DE_COULEURS = 7;

/** La couleur d'un joueur, choisie à son inscription : elle le suit quelle que soit sa place. */
export interface CouleurDuJoueur {
  readonly prenom: string;
  readonly couleur: number;
}

/**
 * La première couleur qu'aucun joueur ne porte ; au-delà de sept joueurs, on recommence par la
 * couleur la moins portée, la première d'abord.
 */
export function couleurLibre(prises: readonly number[]): number {
  const portees = Array.from(
    { length: NOMBRE_DE_COULEURS },
    (_, couleur) => prises.filter((prise) => prise === couleur).length,
  );
  return portees.indexOf(Math.min(...portees));
}

/**
 * Les couleurs des joueurs inscrits, dans l'ordre de la table : chacun garde la sienne, ceux qui
 * n'en ont pas encore reçoivent la première libre, et les joueurs partis libèrent la leur.
 */
export function accorderCouleurs(
  prenoms: readonly string[],
  couleurs: readonly CouleurDuJoueur[],
): CouleurDuJoueur[] {
  const connues = prenoms.map(
    (prenom) => couleurs.find((ligne) => memePrenom(ligne.prenom, prenom))?.couleur ?? null,
  );
  const prises = connues.filter((couleur): couleur is number => couleur !== null);
  return prenoms.map((prenom, index) => {
    const connue = connues[index];
    if (connue !== null) {
      return { prenom, couleur: connue };
    }
    const couleur = couleurLibre(prises);
    prises.push(couleur);
    return { prenom, couleur };
  });
}

/** Le joueur renommé garde sa couleur. */
export function renommerCouleur(
  couleurs: readonly CouleurDuJoueur[],
  ancien: string,
  nouveau: string,
): CouleurDuJoueur[] {
  return couleurs.map((ligne) =>
    memePrenom(ligne.prenom, ancien) ? { ...ligne, prenom: nettoyerPrenom(nouveau) } : ligne,
  );
}

/** La couleur d'un joueur d'après son prénom ; la première pour un prénom inconnu. */
export function couleurDuPrenom(couleurs: readonly CouleurDuJoueur[], prenom: string): number {
  return couleurs.find((ligne) => memePrenom(ligne.prenom, prenom))?.couleur ?? 0;
}

/**
 * Relit les couleurs sans jamais échouer. Sans couleurs lisibles (premier chargement après leur
 * arrivée), chaque joueur reçoit celle de sa place dans la liste, celle qu'il avait jusque-là.
 */
export function lireCouleurs(prenoms: readonly string[], valeur: unknown): CouleurDuJoueur[] {
  if (!estListeDeCouleurs(valeur)) {
    return prenoms.map((prenom, index) => ({ prenom, couleur: index % NOMBRE_DE_COULEURS }));
  }
  return accorderCouleurs(prenoms, valeur);
}

export function estListeDeCouleurs(valeur: unknown): valeur is CouleurDuJoueur[] {
  return (
    Array.isArray(valeur) &&
    valeur.every(
      (ligne: unknown) =>
        typeof ligne === 'object' &&
        ligne !== null &&
        typeof (ligne as { prenom?: unknown }).prenom === 'string' &&
        estCouleur((ligne as { couleur?: unknown }).couleur),
    )
  );
}

function estCouleur(valeur: unknown): boolean {
  return (
    Number.isInteger(valeur) && (valeur as number) >= 0 && (valeur as number) < NOMBRE_DE_COULEURS
  );
}
