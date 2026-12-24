import type { Stockage } from '../../../core/stockage/stockage';
import { validerConfiguration } from '../domaine/configuration';
import { ErreurJeu } from '../domaine/erreurs';
import { estDureeMinuteur, type DureeMinuteur } from '../domaine/minuteur';
import type { Configuration, DonneesPaires } from '../domaine/types';
import { CLE_MOTS_FAMILLE_INTRUS, CLE_REGLAGES_INTRUS } from './cles';
import { DONNEES_INTRUS } from './donnees';
import { donneesAvecFamille, lirePairesFamille } from './mots-famille';
import { optionsDeConfiguration } from './options';

/** Ce que l'appareil retient d'une partie lancée : tout sauf les joueurs. */
export interface ReglagesIntrus {
  readonly nombreIntrus: number;
  readonly joueurSansMot: boolean;
  readonly dindon: boolean;
  readonly inseparables: boolean;
  readonly intrusLeSait: boolean;
  readonly contrainteDuTour: boolean;
  /** `null` : pas de minuteur de discussion. */
  readonly minuteurDiscussion: DureeMinuteur | null;
  readonly voteSecret: boolean;
  readonly indicesChronometres: boolean;
  readonly enqueteur: boolean;
  readonly categories: readonly string[];
}

/** Les catégories du jeu sont cochées d'emblée, celle de la famille ne l'est pas. */
const CATEGORIES_DU_JEU = DONNEES_INTRUS.categories.map((categorie) => categorie.id);

export const REGLAGES_PAR_DEFAUT: ReglagesIntrus = {
  nombreIntrus: 1,
  joueurSansMot: false,
  dindon: false,
  inseparables: false,
  intrusLeSait: false,
  contrainteDuTour: false,
  minuteurDiscussion: null,
  voteSecret: false,
  indicesChronometres: false,
  enqueteur: false,
  categories: CATEGORIES_DU_JEU,
};

/** Les catégories du jeu avant que les réglages ne retiennent celles qu'ils connaissaient. */
const CATEGORIES_D_ORIGINE: readonly string[] = [
  'noel-et-fetes',
  'a-table',
  'vie-de-famille-et-maison',
  'loisirs-et-jeux',
  'cinema-tele-et-musique',
  'animaux-et-nature',
  'voyages-et-lieux',
  'vie-quotidienne-et-objets',
  'boulot-et-paperasse',
  'star-wars',
  'comics-et-super-heros',
  'heroic-fantasy',
];

const estObjet = (valeur: unknown): valeur is Record<string, unknown> =>
  typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);

const estNombreIntrus = (valeur: unknown): valeur is number =>
  typeof valeur === 'number' && Number.isInteger(valeur) && valeur >= 1;

const estListeDeTextes = (valeur: unknown): valeur is string[] =>
  Array.isArray(valeur) && valeur.every((element) => typeof element === 'string');

const quelconque = (valeur: unknown): valeur is unknown => valeur !== undefined;

function booleen(brut: Record<string, unknown>, champ: keyof ReglagesIntrus): boolean {
  const valeur = brut[champ];
  return typeof valeur === 'boolean' ? valeur : (REGLAGES_PAR_DEFAUT[champ] as boolean);
}

/**
 * Les catégories enregistrées, plus celles ajoutées au jeu depuis : elles arrivent cochées si
 * l'appareil gardait la plupart des catégories qu'il connaissait. Un choix étroit reste tel quel.
 */
function avecLesNouvelles(gardees: readonly string[], connues: readonly string[]): string[] {
  const connuesGardees = connues.filter((id) => gardees.includes(id));
  const nouvelles =
    connuesGardees.length * 2 > connues.length
      ? CATEGORIES_DU_JEU.filter((id) => !connues.includes(id) && !gardees.includes(id))
      : [];
  return [...gardees, ...nouvelles];
}

/** Les réglages retenus, chaque valeur illisible remplacée par sa valeur par défaut. */
export function lireReglages(stockage: Stockage): ReglagesIntrus {
  const brut = stockage.lire<Record<string, unknown>>(CLE_REGLAGES_INTRUS, {}, estObjet);
  const { nombreIntrus, minuteurDiscussion, categories, categoriesConnues } = brut;
  return {
    nombreIntrus: estNombreIntrus(nombreIntrus) ? nombreIntrus : REGLAGES_PAR_DEFAUT.nombreIntrus,
    joueurSansMot: booleen(brut, 'joueurSansMot'),
    dindon: booleen(brut, 'dindon'),
    inseparables: booleen(brut, 'inseparables'),
    intrusLeSait: booleen(brut, 'intrusLeSait'),
    contrainteDuTour: booleen(brut, 'contrainteDuTour'),
    minuteurDiscussion: estDureeMinuteur(minuteurDiscussion) ? minuteurDiscussion : null,
    voteSecret: booleen(brut, 'voteSecret'),
    indicesChronometres: booleen(brut, 'indicesChronometres'),
    enqueteur: booleen(brut, 'enqueteur'),
    categories: estListeDeTextes(categories)
      ? avecLesNouvelles(
          categories,
          estListeDeTextes(categoriesConnues) ? categoriesConnues : CATEGORIES_D_ORIGINE,
        )
      : REGLAGES_PAR_DEFAUT.categories,
  };
}

export function enregistrerReglages(stockage: Stockage, configuration: Configuration): void {
  const reglages: ReglagesIntrus = {
    nombreIntrus: configuration.nombreIntrus,
    joueurSansMot: configuration.joueurSansMot,
    dindon: configuration.dindon ?? false,
    inseparables: configuration.inseparables ?? false,
    intrusLeSait: configuration.intrusLeSait ?? false,
    contrainteDuTour: configuration.contrainteDuTour ?? false,
    minuteurDiscussion: configuration.minuteurDiscussion ?? null,
    voteSecret: configuration.voteSecret ?? false,
    indicesChronometres: configuration.indicesChronometres ?? false,
    enqueteur: configuration.enqueteur ?? false,
    categories: configuration.categories,
  };
  stockage.ecrire(CLE_REGLAGES_INTRUS, { ...reglages, categoriesConnues: CATEGORIES_DU_JEU });
}

/**
 * Les catégories retenues qui existent encore, dans l'ordre des données. S'il n'en reste aucune,
 * les catégories du jeu, comme sur un appareil neuf.
 */
export function categoriesRetenues(
  retenues: readonly string[],
  donnees: DonneesPaires,
): readonly string[] {
  const encorePresentes = donnees.categories
    .filter((categorie) => categorie.paires.length > 0 && retenues.includes(categorie.id))
    .map((categorie) => categorie.id);
  return encorePresentes.length > 0 ? encorePresentes : CATEGORIES_DU_JEU;
}

/** Les mots du jeu et ceux de la famille enregistrés sur l'appareil. */
function donneesDeLAppareil(stockage: Stockage): DonneesPaires {
  return donneesAvecFamille(
    DONNEES_INTRUS,
    lirePairesFamille(stockage.lire<unknown>(CLE_MOTS_FAMILLE_INTRUS, null, quelconque)),
  );
}

/**
 * La configuration d'une nouvelle partie : les réglages retenus et les joueurs présents. Un rôle
 * devenu impossible avec ces joueurs retombe sur sa valeur par défaut, comme à l'écran de
 * configuration. `null` quand ces joueurs ne permettent pas le jeu.
 */
export function configurationRetenue(
  stockage: Stockage,
  prenoms: readonly string[],
): Configuration | null {
  const reglages = lireReglages(stockage);
  const donnees = donneesDeLAppareil(stockage);
  const choixIntrus = optionsDeConfiguration(prenoms, 1, donnees).intrus.find(
    (option) => option.nombre === reglages.nombreIntrus,
  );
  const nombreIntrus = choixIntrus?.possible ? choixIntrus.nombre : 1;
  const joueurSansMot =
    reglages.joueurSansMot &&
    optionsDeConfiguration(prenoms, nombreIntrus, donnees).sansMot.possible;
  const dindon =
    reglages.dindon &&
    optionsDeConfiguration(prenoms, nombreIntrus, donnees, joueurSansMot).dindon.possible;
  const inseparables =
    reglages.inseparables &&
    optionsDeConfiguration(prenoms, nombreIntrus, donnees, joueurSansMot, dindon).inseparables
      .possible;
  // L'enquêteur se joue avec le vote secret.
  const enqueteur =
    reglages.enqueteur &&
    reglages.voteSecret &&
    optionsDeConfiguration(prenoms, nombreIntrus, donnees, joueurSansMot, dindon, inseparables)
      .enqueteur.possible;
  const { minuteurDiscussion } = reglages;
  const configuration: Configuration = {
    prenoms,
    nombreIntrus,
    joueurSansMot,
    dindon,
    inseparables,
    intrusLeSait: reglages.intrusLeSait,
    contrainteDuTour: reglages.contrainteDuTour,
    // Sans minuteur, le champ reste absent, comme à l'écran de configuration.
    ...(minuteurDiscussion === null ? {} : { minuteurDiscussion }),
    voteSecret: reglages.voteSecret,
    indicesChronometres: reglages.indicesChronometres,
    enqueteur,
    categories: categoriesRetenues(reglages.categories, donnees),
  };
  try {
    validerConfiguration(configuration, donnees);
    return configuration;
  } catch (erreur) {
    if (erreur instanceof ErreurJeu) {
      return null;
    }
    throw erreur;
  }
}
