import type { Stockage } from '../../../core/stockage/stockage';
import type { FusionDesThemes } from '../../../core/transfert/transfert';
import { memeMot, nettoyerMot } from '../../intrus/session/mots-famille';
import type { FamilleDeThemes } from '../domaine/familles';
import { CLE_THEMES_FAMILLE_BOMBE } from './cles';

export const ID_FAMILLE_THEMES = 'themes-de-la-famille';
export const NOM_FAMILLE_THEMES = 'Thèmes de la famille';
export const MAXIMUM_THEMES_FAMILLE = 50;
/** Comme les thèmes du jeu (`themes.json`) : un thème se lit d'un coup d'œil, avant la mèche. */
export const LONGUEUR_MAXIMALE_THEME_FAMILLE = 60;

export type CodeErreurThemeFamille =
  | 'THEME_VIDE'
  | 'THEME_TROP_LONG'
  | 'THEME_EN_DOUBLE'
  | 'TROP_DE_THEMES';

export class ErreurThemesFamille extends Error {
  readonly code: CodeErreurThemeFamille;

  constructor(code: CodeErreurThemeFamille) {
    super(code);
    this.name = 'ErreurThemesFamille';
    this.code = code;
  }
}

/**
 * Le thème déjà écrit qui se confond avec le candidat : sans la casse, les accents, les espaces
 * en trop ni la différence d'apostrophe, comme les mots de la famille de L'intrus.
 */
export function themeEnDouble(themes: readonly string[], candidat: string): string | null {
  return themes.find((theme) => memeMot(theme, candidat)) ?? null;
}

/** Ce qui empêche d'ajouter ce thème, `null` s'il n'y a rien à redire. */
export function verifierThemeFamille(
  themes: readonly string[],
  candidat: string,
): CodeErreurThemeFamille | null {
  if (themes.length >= MAXIMUM_THEMES_FAMILLE) {
    return 'TROP_DE_THEMES';
  }
  const theme = nettoyerMot(candidat);
  if (theme === '') {
    return 'THEME_VIDE';
  }
  if (theme.length > LONGUEUR_MAXIMALE_THEME_FAMILLE) {
    return 'THEME_TROP_LONG';
  }
  return themeEnDouble(themes, theme) === null ? null : 'THEME_EN_DOUBLE';
}

/** Ajoute le thème nettoyé à la fin de la liste. Lève `ErreurThemesFamille` s'il est refusé. */
export function ajouterThemeFamille(themes: readonly string[], candidat: string): string[] {
  const code = verifierThemeFamille(themes, candidat);
  if (code !== null) {
    throw new ErreurThemesFamille(code);
  }
  return [...themes, nettoyerMot(candidat)];
}

/**
 * Ajoute des thèmes venus d'un autre téléphone, déjà relus par `lireThemesFamille`, à ceux de
 * celui-ci : sans doublon (`themeEnDouble`) et dans la limite permise.
 */
export function fusionnerThemesFamille(
  existants: readonly string[],
  apportes: readonly string[],
): FusionDesThemes {
  const themes = [...existants];
  let deja = 0;
  let enTrop = 0;
  for (const theme of apportes) {
    if (themeEnDouble(themes, theme) !== null) {
      deja++;
    } else if (themes.length >= MAXIMUM_THEMES_FAMILLE) {
      enTrop++;
    } else {
      themes.push(theme);
    }
  }
  return {
    themes,
    ajoutes: themes.length - existants.length,
    deja,
    enTrop,
    maximum: MAXIMUM_THEMES_FAMILLE,
  };
}

export function retirerThemeFamille(themes: readonly string[], position: number): string[] {
  return themes.filter((_, index) => index !== position);
}

/**
 * Relit les thèmes enregistrés sans jamais échouer : une valeur absente ou abîmée ne donne aucun
 * thème, et une entrée qui ne respecte pas les règles est oubliée.
 */
export function lireThemesFamille(valeur: unknown): string[] {
  if (!Array.isArray(valeur)) {
    return [];
  }
  let themes: string[] = [];
  for (const entree of valeur) {
    if (typeof entree === 'string' && verifierThemeFamille(themes, entree) === null) {
      themes = ajouterThemeFamille(themes, entree);
    }
  }
  return themes;
}

const quelconque = (valeur: unknown): valeur is unknown => valeur !== undefined;

/** Les thèmes de la famille enregistrés sur l'appareil. */
export function themesFamilleEnregistres(stockage: Stockage): string[] {
  return lireThemesFamille(stockage.lire<unknown>(CLE_THEMES_FAMILLE_BOMBE, null, quelconque));
}

/** La famille à cocher, absente tant qu'elle n'a aucun thème. */
export function familleDeLaFamille(themes: readonly string[]): FamilleDeThemes | null {
  return themes.length === 0 ? null : { id: ID_FAMILLE_THEMES, nom: NOM_FAMILLE_THEMES, themes };
}
