import {
  LONGUEUR_MAXIMALE_THEME_FAMILLE,
  MAXIMUM_THEMES_FAMILLE,
  type CodeErreurThemeFamille,
} from '../../session/themes-famille';

/** `themeExistant` : le thème déjà écrit, nommé dans le message d'un doublon. */
export function messageErreurThemeFamille(
  code: CodeErreurThemeFamille,
  themeExistant: string | null,
): string {
  switch (code) {
    case 'THEME_VIDE':
      return 'Écris un thème.';
    case 'THEME_TROP_LONG':
      return `Un thème tient en ${LONGUEUR_MAXIMALE_THEME_FAMILLE} caractères au plus. Raccourcis-le.`;
    case 'THEME_EN_DOUBLE':
      return themeExistant === null
        ? 'Ce thème est déjà dans ta liste.'
        : `\u00ab\u00a0${themeExistant}\u00a0\u00bb est déjà dans ta liste.`;
    case 'TROP_DE_THEMES':
      return `Tu as ${MAXIMUM_THEMES_FAMILLE} thèmes, le maximum. Retire un thème pour en ajouter un autre.`;
  }
}

/** Un thème vide n'est signalé qu'après une tentative d'ajout. */
export function refusVisible<C extends CodeErreurThemeFamille>(
  code: C | null,
  tentative: boolean,
): C | null {
  return code === 'THEME_VIDE' && !tentative ? null : code;
}

export function libelleRetrait(theme: string): string {
  return `Retirer le thème ${theme}`;
}

export function annonceAjout(theme: string): string {
  return `Thème \u00ab\u00a0${theme}\u00a0\u00bb ajouté.`;
}

export function annonceRetrait(theme: string): string {
  return `Thème \u00ab\u00a0${theme}\u00a0\u00bb retiré.`;
}

export function compteDeThemes(nombre: number): string {
  return `${nombre} ${nombre > 1 ? 'thèmes' : 'thème'}`;
}
