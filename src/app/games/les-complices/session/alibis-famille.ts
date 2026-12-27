import type { Stockage } from '../../../core/stockage/stockage';
import type { FusionDesAlibis } from '../../../core/transfert/transfert';
import { memeMot, nettoyerMot } from '../../intrus/session/mots-famille';
import type { Configuration } from '../domaine/types';
// Directement la liste, sans `donnees.ts` : ce module est chargé dès le démarrage pour
// « Changer de téléphone », et les questions du jeu restent dans le morceau de sa route.
import lieux from '../data/alibis.json';
import { CLE_ALIBIS_FAMILLE_COMPLICES } from './cles';

const ALIBIS: readonly string[] = lieux.alibis;

export const MAXIMUM_ALIBIS_FAMILLE = 50;
/** Un alibi se lit d'un coup d'œil sur la carte secrète. */
export const LONGUEUR_MAXIMALE_ALIBI_FAMILLE = 40;

export type CodeErreurAlibiFamille =
  | 'ALIBI_VIDE'
  | 'ALIBI_TROP_LONG'
  | 'ALIBI_EN_DOUBLE'
  | 'ALIBI_DU_JEU'
  | 'TROP_D_ALIBIS';

export class ErreurAlibisFamille extends Error {
  readonly code: CodeErreurAlibiFamille;

  constructor(code: CodeErreurAlibiFamille) {
    super(code);
    this.name = 'ErreurAlibisFamille';
    this.code = code;
  }
}

/**
 * L'alibi de la liste qui se confond avec le candidat : sans la casse, les accents, les espaces en
 * trop ni la différence d'apostrophe, comme les mots de la famille de L'intrus.
 */
export function alibiEnDouble(alibis: readonly string[], candidat: string): string | null {
  return alibis.find((alibi) => memeMot(alibi, candidat)) ?? null;
}

/**
 * Ce qui empêche d'ajouter cet alibi, `null` s'il n'y a rien à redire. Un alibi du jeu est refusé :
 * deux cartes porteraient le même lieu.
 */
export function verifierAlibiFamille(
  alibis: readonly string[],
  candidat: string,
  alibisDuJeu: readonly string[] = ALIBIS,
): CodeErreurAlibiFamille | null {
  if (alibis.length >= MAXIMUM_ALIBIS_FAMILLE) {
    return 'TROP_D_ALIBIS';
  }
  const alibi = nettoyerMot(candidat);
  if (alibi === '') {
    return 'ALIBI_VIDE';
  }
  if (alibi.length > LONGUEUR_MAXIMALE_ALIBI_FAMILLE) {
    return 'ALIBI_TROP_LONG';
  }
  if (alibiEnDouble(alibis, alibi) !== null) {
    return 'ALIBI_EN_DOUBLE';
  }
  return alibiEnDouble(alibisDuJeu, alibi) === null ? null : 'ALIBI_DU_JEU';
}

/** Ajoute l'alibi nettoyé à la fin de la liste. Lève `ErreurAlibisFamille` s'il est refusé. */
export function ajouterAlibiFamille(
  alibis: readonly string[],
  candidat: string,
  alibisDuJeu: readonly string[] = ALIBIS,
): string[] {
  const code = verifierAlibiFamille(alibis, candidat, alibisDuJeu);
  if (code !== null) {
    throw new ErreurAlibisFamille(code);
  }
  return [...alibis, nettoyerMot(candidat)];
}

/**
 * Ajoute des alibis venus d'un autre téléphone, déjà relus par `lireAlibisFamille`, à la suite de
 * ceux du téléphone, sans doublon et sans dépasser le maximum : rien n'est remplacé.
 */
export function fusionnerAlibisFamille(
  existants: readonly string[],
  apportes: readonly string[],
): FusionDesAlibis {
  const alibis = [...existants];
  let deja = 0;
  let enTrop = 0;
  for (const alibi of apportes) {
    if (alibiEnDouble(alibis, alibi) !== null) {
      deja++;
    } else if (alibis.length >= MAXIMUM_ALIBIS_FAMILLE) {
      enTrop++;
    } else {
      alibis.push(alibi);
    }
  }
  return {
    alibis,
    ajoutes: alibis.length - existants.length,
    deja,
    enTrop,
    maximum: MAXIMUM_ALIBIS_FAMILLE,
  };
}

export function retirerAlibiFamille(alibis: readonly string[], position: number): string[] {
  return alibis.filter((_, index) => index !== position);
}

/**
 * Relit les alibis enregistrés sans jamais échouer : une valeur absente ou abîmée ne donne aucun
 * alibi, et une entrée qui ne respecte pas les règles est oubliée.
 */
export function lireAlibisFamille(
  valeur: unknown,
  alibisDuJeu: readonly string[] = ALIBIS,
): string[] {
  if (!Array.isArray(valeur)) {
    return [];
  }
  let alibis: string[] = [];
  for (const entree of valeur) {
    if (typeof entree === 'string' && verifierAlibiFamille(alibis, entree, alibisDuJeu) === null) {
      alibis = ajouterAlibiFamille(alibis, entree, alibisDuJeu);
    }
  }
  return alibis;
}

const quelconque = (valeur: unknown): valeur is unknown => valeur !== undefined;

/** Les alibis de la famille enregistrés sur l'appareil. */
export function alibisFamilleEnregistres(stockage: Stockage): string[] {
  return lireAlibisFamille(stockage.lire<unknown>(CLE_ALIBIS_FAMILLE_COMPLICES, null, quelconque));
}

/**
 * La liste où l'on tire l'alibi de chaque joueur. Option cochée, ceux de la famille rejoignent
 * ceux du jeu : tous ont la même chance, pour les complices comme pour les innocents, sinon un
 * lieu de la famille trahirait les complices.
 */
export function alibisAJouer(
  configuration: Configuration,
  alibisFamille: readonly string[],
  alibisDuJeu: readonly string[] = ALIBIS,
): readonly string[] {
  return configuration.avecAlibisFamille === true
    ? [...alibisDuJeu, ...alibisFamille]
    : alibisDuJeu;
}
