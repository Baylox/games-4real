import type { Stockage } from '../stockage/stockage';

export const CLE_GRAND_TEXTE = 'preferences:grand-texte';
export const CLE_FORT_CONTRASTE = 'preferences:fort-contraste';
export const CLE_LECTURE_FACILE = 'preferences:lecture-facile';

/** Requête média par laquelle le système demande plus de contraste. */
export const REQUETE_CONTRASTE_ELEVE = '(prefers-contrast: more)';

export interface ConfortDeLecture {
  readonly grandTexte: boolean;
  readonly fortContraste: boolean;
  readonly lectureFacile: boolean;
}

/** Attributs posés sur `<html>` : les feuilles de style s'y accrochent. */
export interface AttributsDeConfort {
  readonly 'data-grand-texte': 'oui' | null;
  readonly 'data-contraste': 'fort' | null;
  readonly 'data-lecture-facile': 'oui' | null;
}

const estBooleen = (valeur: unknown): valeur is boolean => typeof valeur === 'boolean';

export function lireGrandTexte(stockage: Stockage): boolean {
  return stockage.lire<boolean>(CLE_GRAND_TEXTE, false, estBooleen);
}

export function enregistrerGrandTexte(stockage: Stockage, actif: boolean): void {
  stockage.ecrire(CLE_GRAND_TEXTE, actif);
}

export function lireLectureFacile(stockage: Stockage): boolean {
  return stockage.lire<boolean>(CLE_LECTURE_FACILE, false, estBooleen);
}

export function enregistrerLectureFacile(stockage: Stockage, actif: boolean): void {
  stockage.ecrire(CLE_LECTURE_FACILE, actif);
}

/** Le choix du joueur, ou `null` tant qu'il n'a touché à rien. */
export function lireChoixFortContraste(stockage: Stockage): boolean | null {
  return stockage.lire<boolean | null>(CLE_FORT_CONTRASTE, null, estBooleen);
}

export function enregistrerChoixFortContraste(stockage: Stockage, actif: boolean): void {
  stockage.ecrire(CLE_FORT_CONTRASTE, actif);
}

/** Sans choix du joueur, le système décide ; un choix explicite l'emporte dans les deux sens. */
export function fortContrasteEffectif(choix: boolean | null, systeme: boolean): boolean {
  return choix ?? systeme;
}

export function attributsDeConfort(confort: ConfortDeLecture): AttributsDeConfort {
  return {
    'data-grand-texte': confort.grandTexte ? 'oui' : null,
    'data-contraste': confort.fortContraste ? 'fort' : null,
    'data-lecture-facile': confort.lectureFacile ? 'oui' : null,
  };
}

/** « Grand texte, fort contraste et lecture facile » : les réglages actifs. */
export function resumeDuConfort(confort: ConfortDeLecture): string {
  const actifs = [
    ...(confort.grandTexte ? ['grand texte'] : []),
    ...(confort.fortContraste ? ['fort contraste'] : []),
    ...(confort.lectureFacile ? ['lecture facile'] : []),
  ];
  if (actifs.length === 0) {
    return 'Affichage habituel';
  }
  const fin = actifs[actifs.length - 1];
  const resume = actifs.length === 1 ? fin : `${actifs.slice(0, -1).join(', ')} et ${fin}`;
  return resume.charAt(0).toLocaleUpperCase('fr') + resume.slice(1);
}
