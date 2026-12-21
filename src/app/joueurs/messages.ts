import {
  LONGUEUR_MAXIMALE_PRENOM,
  MAXIMUM_JOUEURS,
  type CodeErreurJoueurs,
} from '../core/joueurs/joueurs';

export function messageErreurJoueurs(code: CodeErreurJoueurs, prenomExistant: string): string {
  switch (code) {
    case 'PRENOM_VIDE':
      return 'Écris un prénom.';
    case 'PRENOM_TROP_LONG':
      return `Choisis un prénom de ${LONGUEUR_MAXIMALE_PRENOM} caractères au plus.`;
    case 'PRENOM_EN_DOUBLE':
      return `${prenomExistant} joue déjà. Ajoute une initiale pour les distinguer, par exemple ${prenomExistant} B.`;
    case 'TROP_DE_JOUEURS':
      return `Vous êtes ${MAXIMUM_JOUEURS}, le maximum. Retire un joueur pour en ajouter un autre.`;
    case 'POSITION_INVALIDE':
      return 'Ce joueur n’existe plus. Recharge la page.';
  }
}

/**
 * Annoncé après le tirage au sort de celui qui commence. Quand le même joueur ressort, le message
 * compte les tirages de suite : il change à chaque toucher et le lecteur d'écran le relit.
 */
export function messageQuiCommence(prenom: string, fois = 1): string {
  return fois <= 1
    ? `C’est ${prenom} qui commence\u00a0!`
    : `Encore ${prenom}, ${fois}\u00a0fois de suite\u00a0! C’est toujours ${prenom} qui commence.`;
}

/** Un prénom vide n'est signalé qu'après une tentative d'ajout ou d'enregistrement. */
export function erreurVisible(
  code: CodeErreurJoueurs | null,
  tentative: boolean,
): CodeErreurJoueurs | null {
  return code === 'PRENOM_VIDE' && !tentative ? null : code;
}
