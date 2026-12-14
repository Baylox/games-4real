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
