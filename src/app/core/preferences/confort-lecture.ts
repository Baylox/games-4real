import type { Stockage } from '../stockage/stockage';

export const CLE_GRAND_TEXTE = 'preferences:grand-texte';
export const CLE_FORT_CONTRASTE = 'preferences:fort-contraste';

/** Requête média par laquelle le système demande plus de contraste. */
export const REQUETE_CONTRASTE_ELEVE = '(prefers-contrast: more)';

export interface ConfortDeLecture {
  readonly grandTexte: boolean;
  readonly fortContraste: boolean;
}

/** Attributs posés sur `<html>` : les feuilles de style s'y accrochent. */
export interface AttributsDeConfort {
  readonly 'data-grand-texte': 'oui' | null;
  readonly 'data-contraste': 'fort' | null;
}

const estBooleen = (valeur: unknown): valeur is boolean => typeof valeur === 'boolean';

export function lireGrandTexte(stockage: Stockage): boolean {
  return stockage.lire<boolean>(CLE_GRAND_TEXTE, false, estBooleen);
}

export function enregistrerGrandTexte(stockage: Stockage, actif: boolean): void {
  stockage.ecrire(CLE_GRAND_TEXTE, actif);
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
  };
}

export function resumeDuConfort(confort: ConfortDeLecture): string {
  if (confort.grandTexte && confort.fortContraste) {
    return 'Grand texte et fort contraste';
  }
  if (confort.grandTexte) {
    return 'Grand texte';
  }
  return confort.fortContraste ? 'Fort contraste' : 'Affichage habituel';
}
