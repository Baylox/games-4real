import type { FusionDesMots } from '../../../core/transfert/transfert';
import type { Alea, Categorie, DonneesPaires, Paire } from '../domaine/types';
import { rejouer } from './session';
import type { SessionIntrus } from './types';

export const ID_CATEGORIE_FAMILLE = 'mots-de-la-famille';
export const NOM_CATEGORIE_FAMILLE = 'Mots de la famille';
export const MAXIMUM_PAIRES_FAMILLE = 100;
export const LONGUEUR_MAXIMALE_MOT_FAMILLE = 30;
/** Comme dans `paires.json` : « Galette des rois » passe, pas une phrase. */
export const MAXIMUM_DE_MOTS_PAR_MOT = 3;

export type CodeErreurMot = 'MOT_VIDE' | 'MOT_TROP_LONG' | 'TROP_DE_MOTS';
export type CodeErreurPaire = CodeErreurMot | 'MOTS_IDENTIQUES' | 'PAIRE_EN_DOUBLE';
export type CodeErreurMotsFamille = CodeErreurPaire | 'TROP_DE_PAIRES';

/** Le refus de chaque champ, `null` quand il n'y a rien à redire. */
export interface RefusPaire {
  readonly premier: CodeErreurMot | null;
  /** Les refus qui tiennent à la paire entière se lisent sous le second mot. */
  readonly second: CodeErreurPaire | null;
}

export class ErreurMotsFamille extends Error {
  readonly code: CodeErreurMotsFamille;

  constructor(code: CodeErreurMotsFamille) {
    super(code);
    this.name = 'ErreurMotsFamille';
    this.code = code;
  }
}

export function nettoyerMot(mot: string): string {
  return mot.trim().replace(/\s+/g, ' ');
}

/** Sans la casse, les accents ni les espaces en trop : « Pépé » et « pepe » sont le même mot. */
function comparable(mot: string): string {
  return nettoyerMot(mot).normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('fr');
}

export function memeMot(a: string, b: string): boolean {
  return comparable(a) === comparable(b);
}

function verifierMot(candidat: string): CodeErreurMot | null {
  const mot = nettoyerMot(candidat);
  if (mot === '') {
    return 'MOT_VIDE';
  }
  if (mot.length > LONGUEUR_MAXIMALE_MOT_FAMILLE) {
    return 'MOT_TROP_LONG';
  }
  return mot.split(' ').length > MAXIMUM_DE_MOTS_PAR_MOT ? 'TROP_DE_MOTS' : null;
}

/** La paire déjà écrite avec ces deux mots, dans un ordre ou dans l'autre. */
export function paireEnDouble(
  paires: readonly Paire[],
  premier: string,
  second: string,
): Paire | null {
  return (
    paires.find(
      ([a, b]) =>
        (memeMot(a, premier) && memeMot(b, second)) || (memeMot(a, second) && memeMot(b, premier)),
    ) ?? null
  );
}

export function verifierPaireFamille(
  paires: readonly Paire[],
  premier: string,
  second: string,
): RefusPaire {
  const refus = { premier: verifierMot(premier), second: verifierMot(second) };
  if (refus.premier !== null || refus.second !== null) {
    return refus;
  }
  if (memeMot(premier, second)) {
    return { premier: null, second: 'MOTS_IDENTIQUES' };
  }
  return {
    premier: null,
    second: paireEnDouble(paires, premier, second) === null ? null : 'PAIRE_EN_DOUBLE',
  };
}

export function ajouterPaireFamille(
  paires: readonly Paire[],
  premier: string,
  second: string,
): Paire[] {
  if (paires.length >= MAXIMUM_PAIRES_FAMILLE) {
    throw new ErreurMotsFamille('TROP_DE_PAIRES');
  }
  const refus = verifierPaireFamille(paires, premier, second);
  const code = refus.premier ?? refus.second;
  if (code !== null) {
    throw new ErreurMotsFamille(code);
  }
  return [...paires, [nettoyerMot(premier), nettoyerMot(second)]];
}

/** Ajoute les paires apportées à celles du téléphone, sans doublon et dans la limite permise. */
export function fusionnerMotsFamille(
  existantes: readonly Paire[],
  apportees: readonly Paire[],
): FusionDesMots {
  const paires = [...existantes];
  let deja = 0;
  let enTrop = 0;
  for (const [premier, second] of apportees) {
    if (paireEnDouble(paires, premier, second) !== null) {
      deja++;
    } else if (paires.length >= MAXIMUM_PAIRES_FAMILLE) {
      enTrop++;
    } else {
      paires.push([premier, second]);
    }
  }
  return {
    paires,
    ajoutees: paires.length - existantes.length,
    deja,
    enTrop,
    maximum: MAXIMUM_PAIRES_FAMILLE,
  };
}

export function retirerPaireFamille(paires: readonly Paire[], position: number): Paire[] {
  return paires.filter((_, index) => index !== position);
}

/**
 * Relit les paires enregistrées sans jamais échouer : une valeur absente ou illisible ne donne
 * aucune paire, et une entrée qui ne respecte pas les règles est oubliée.
 */
export function lirePairesFamille(valeur: unknown): Paire[] {
  if (!Array.isArray(valeur)) {
    return [];
  }
  let paires: Paire[] = [];
  for (const entree of valeur) {
    if (paires.length >= MAXIMUM_PAIRES_FAMILLE) {
      break;
    }
    if (!estCoupleDeTextes(entree)) {
      continue;
    }
    try {
      paires = ajouterPaireFamille(paires, entree[0], entree[1]);
    } catch (erreur) {
      if (!(erreur instanceof ErreurMotsFamille)) {
        throw erreur;
      }
    }
  }
  return paires;
}

function estCoupleDeTextes(valeur: unknown): valeur is [string, string] {
  return (
    Array.isArray(valeur) && valeur.length === 2 && valeur.every((mot) => typeof mot === 'string')
  );
}

/** Les mots du jeu, précédés de la catégorie de la famille dès qu'elle a une paire. */
export function donneesAvecFamille(
  donnees: DonneesPaires,
  paires: readonly Paire[],
): DonneesPaires {
  if (paires.length === 0) {
    return donnees;
  }
  const famille: Categorie = { id: ID_CATEGORIE_FAMILLE, nom: NOM_CATEGORIE_FAMILLE, paires };
  return { categories: [famille, ...donnees.categories] };
}

/**
 * Rejoue avec les paires de la famille du moment. Si elles ont toutes été retirées depuis la
 * partie précédente, la catégorie quitte les réglages ; s'il ne restait qu'elle, on rejoue avec
 * toutes les catégories du jeu plutôt que de bloquer la table.
 */
export function rejouerAvecFamille(
  session: SessionIntrus,
  donneesDuJeu: DonneesPaires,
  paires: readonly Paire[],
  alea: Alea,
): SessionIntrus {
  const donnees = donneesAvecFamille(donneesDuJeu, paires);
  const jouables = donnees.categories.filter((c) => c.paires.length > 0).map((c) => c.id);
  const sansFamille = session.configuration.categories.filter(
    (id) => id !== ID_CATEGORIE_FAMILLE || paires.length > 0,
  );
  const categories = sansFamille.length > 0 ? sansFamille : jouables;
  return rejouer(
    { ...session, configuration: { ...session.configuration, categories } },
    donnees,
    alea,
  );
}
