import {
  LONGUEUR_MAXIMALE_ALIBI_FAMILLE,
  MAXIMUM_ALIBIS_FAMILLE,
  type CodeErreurAlibiFamille,
} from '../../session/alibis-famille';

/**
 * `alibiExistant` : l'alibi déjà écrit, nommé dans le message d'un doublon, celui de la famille
 * comme celui du jeu.
 */
export function messageErreurAlibiFamille(
  code: CodeErreurAlibiFamille,
  alibiExistant: string | null,
): string {
  switch (code) {
    case 'ALIBI_VIDE':
      return 'Écris un alibi.';
    case 'ALIBI_TROP_LONG':
      return `Un alibi tient en ${LONGUEUR_MAXIMALE_ALIBI_FAMILLE} caractères au plus. Raccourcis-le.`;
    case 'ALIBI_EN_DOUBLE':
      return alibiExistant === null
        ? 'Cet alibi est déjà dans ta liste.'
        : `\u00ab\u00a0${alibiExistant}\u00a0\u00bb est déjà dans ta liste.`;
    case 'ALIBI_DU_JEU':
      return alibiExistant === null
        ? 'Cet alibi est déjà dans le jeu.'
        : `\u00ab\u00a0${alibiExistant}\u00a0\u00bb est déjà un alibi du jeu.`;
    case 'TROP_D_ALIBIS':
      return `Tu as ${MAXIMUM_ALIBIS_FAMILLE} alibis, le maximum. Retire un alibi pour en ajouter un autre.`;
  }
}

/** Un alibi vide n'est signalé qu'après une tentative d'ajout. */
export function refusVisible<C extends CodeErreurAlibiFamille>(
  code: C | null,
  tentative: boolean,
): C | null {
  return code === 'ALIBI_VIDE' && !tentative ? null : code;
}

export function libelleRetrait(alibi: string): string {
  return `Retirer l’alibi ${alibi}`;
}

export function annonceAjout(alibi: string): string {
  return `Alibi \u00ab\u00a0${alibi}\u00a0\u00bb ajouté.`;
}

export function annonceRetrait(alibi: string): string {
  return `Alibi \u00ab\u00a0${alibi}\u00a0\u00bb retiré.`;
}

export function compteDAlibis(nombre: number): string {
  return `${nombre} ${nombre > 1 ? 'alibis' : 'alibi'}`;
}
