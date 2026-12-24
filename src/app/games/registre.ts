import type { LoadChildrenCallback } from '@angular/router';
import type { Stockage } from '../core/stockage/stockage';
import type { FamilleDeJeu } from './groupes';
import { CLE_SESSION_INTRUS } from './intrus/session/cles';
import { partieAReprendre } from './intrus/session/reprise';
import { CLE_SESSION_BOMBE } from './la-bombe/session/cles';
import { partieAReprendre as partieDeBombeAReprendre } from './la-bombe/session/reprise';
import {
  JOUEURS_MAXIMUM as MAXIMUM_GRAIN,
  JOUEURS_MINIMUM as MINIMUM_GRAIN,
} from './le-grain-de-sable/domaine/joueurs';
import { CLE_SESSION_GRAIN } from './le-grain-de-sable/session/cles';
import { partieAReprendre as partieDeGrainAReprendre } from './le-grain-de-sable/session/reprise';
import {
  JOUEURS_MAXIMUM as MAXIMUM_PENDULE,
  JOUEURS_MINIMUM as MINIMUM_PENDULE,
} from './la-pendule/domaine/joueurs';
import { CLE_SESSION_PENDULE } from './la-pendule/session/cles';
import { partieAReprendre as partieDePenduleAReprendre } from './la-pendule/session/reprise';
import {
  JOUEURS_MAXIMUM as MAXIMUM_PAIRE,
  JOUEURS_MINIMUM as MINIMUM_PAIRE,
} from './echec-et-paire/domaine/joueurs';
import { CLE_SESSION_PAIRE } from './echec-et-paire/session/cles';
import { partieAReprendre as partieDePaireAReprendre } from './echec-et-paire/session/reprise';
import {
  JOUEURS_MAXIMUM as MAXIMUM_ECHECS_AU_DE,
  JOUEURS_MINIMUM as MINIMUM_ECHECS_AU_DE,
} from './echecs-au-de/domaine/joueurs';
import { CLE_SESSION_ECHECS_AU_DE } from './echecs-au-de/session/cles';
import { partieAReprendre as partieDEchecsAuDeAReprendre } from './echecs-au-de/session/reprise';
import {
  JOUEURS_MAXIMUM as MAXIMUM_FAUSSAIRES,
  JOUEURS_MINIMUM as MINIMUM_FAUSSAIRES,
} from './les-faussaires/domaine/joueurs';
import { CLE_SESSION_FAUSSAIRES } from './les-faussaires/session/cles';
import { partieAReprendre as partieDesFaussairesAReprendre } from './les-faussaires/session/reprise';
import {
  JOUEURS_MAXIMUM as MAXIMUM_FILOUS,
  JOUEURS_MINIMUM as MINIMUM_FILOUS,
} from './les-filous/domaine/joueurs';
import { CLE_SESSION_FILOUS } from './les-filous/session/cles';
import { partieAReprendre as partieDesFilousAReprendre } from './les-filous/session/reprise';
import {
  JOUEURS_MAXIMUM as MAXIMUM_NUIT,
  JOUEURS_MINIMUM as MINIMUM_NUIT,
} from './ne-quittez-pas/domaine/joueurs';
import { CLE_SESSION_NUIT } from './ne-quittez-pas/session/cles';
import { partieAReprendre as partieDeNuitAReprendre } from './ne-quittez-pas/session/reprise';
import {
  JOUEURS_MAXIMUM as MAXIMUM_TAUPE,
  JOUEURS_MINIMUM as MINIMUM_TAUPE,
} from './la-taupe/domaine/joueurs';
import { CLE_SESSION_TAUPE } from './la-taupe/session/cles';
import { partieAReprendre as partieDeTaupeAReprendre } from './la-taupe/session/reprise';
import {
  JOUEURS_MAXIMUM as MAXIMUM_COMPLICES,
  JOUEURS_MINIMUM as MINIMUM_COMPLICES,
} from './les-complices/domaine/joueurs';
import { CLE_SESSION_COMPLICES } from './les-complices/session/cles';
import { partieAReprendre as partieDesComplicesAReprendre } from './les-complices/session/reprise';

interface DescriptionJeu {
  readonly id: string;
  readonly titre: string;
  readonly accroche: string;
  readonly joueursMin: number;
  readonly joueursMax: number;
  /** Vrai quand deux joueurs s'affrontent, même si toute la tablée est inscrite. */
  readonly enDuel?: boolean;
  /** Groupe où l'accueil range le jeu (voir `groupes.ts`). */
  readonly famille: FamilleDeJeu;
}

export interface JeuDisponible extends DescriptionJeu {
  readonly disponible: true;
  readonly routes: LoadChildrenCallback;
  /** Clé de stockage de la partie en cours, pour proposer de la reprendre depuis l'accueil. */
  readonly cleSession: string;
  /** Dit si la valeur lue sous `cleSession` est une partie arrêtée en chemin, à reprendre. */
  readonly partieAReprendre: (session: unknown) => boolean;
  /**
   * Charge la fonction qui monte la configuration d'une nouvelle partie à partir des réglages
   * retenus sur l'appareil et des joueurs présents (`null` quand ces joueurs ne permettent pas le
   * jeu). La route `/<id>/rejouer` du jeu lance cette partie. Chargée à la demande, comme la
   * route : les réglages tirent les données du jeu, qui n'ont pas leur place dans le chargement
   * initial du site.
   */
  readonly chargerConfigurationRetenue: () => Promise<
    (
      stockage: Stockage,
      prenoms: readonly string[],
    ) => { readonly prenoms: readonly string[] } | null
  >;
}

export interface JeuAVenir extends DescriptionJeu {
  readonly disponible: false;
}

export type Jeu = JeuDisponible | JeuAVenir;

export const JEUX: readonly Jeu[] = [
  {
    id: 'intrus',
    titre: 'L’intrus',
    accroche: 'Tout le monde a le même mot, sauf l’intrus. À vous de le démasquer.',
    joueursMin: 3,
    joueursMax: 12,
    famille: 'menteurs',
    disponible: true,
    routes: () => import('./intrus/intrus.routes').then((module) => module.ROUTES_INTRUS),
    cleSession: CLE_SESSION_INTRUS,
    partieAReprendre,
    chargerConfigurationRetenue: () =>
      import('./intrus/session/reglages').then((module) => module.configurationRetenue),
  },
  {
    id: 'la-bombe',
    titre: 'La bombe',
    accroche: 'Trouve un mot sur le thème, et passe vite le téléphone.',
    joueursMin: 3,
    joueursMax: 12,
    famille: 'vite',
    disponible: true,
    routes: () => import('./la-bombe/la-bombe.routes').then((module) => module.ROUTES_BOMBE),
    cleSession: CLE_SESSION_BOMBE,
    partieAReprendre: partieDeBombeAReprendre,
    chargerConfigurationRetenue: () =>
      import('./la-bombe/session/reglages').then((module) => module.configurationRetenue),
  },
  {
    id: 'les-faussaires',
    titre: 'Les faussaires',
    accroche: 'Chaque nuit, un télégramme te livre un camp. Mais certains sont truqués.',
    joueursMin: MINIMUM_FAUSSAIRES,
    joueursMax: MAXIMUM_FAUSSAIRES,
    famille: 'menteurs',
    disponible: true,
    routes: () =>
      import('./les-faussaires/les-faussaires.routes').then((module) => module.ROUTES_FAUSSAIRES),
    cleSession: CLE_SESSION_FAUSSAIRES,
    partieAReprendre: partieDesFaussairesAReprendre,
    chargerConfigurationRetenue: () =>
      import('./les-faussaires/session/reglages').then((module) => module.configurationRetenue),
  },
  {
    id: 'les-complices',
    titre: 'Les complices',
    accroche:
      'Deux complices ont le même alibi et se cherchent. Les autres mentent pour les piéger.',
    joueursMin: MINIMUM_COMPLICES,
    joueursMax: MAXIMUM_COMPLICES,
    famille: 'menteurs',
    disponible: true,
    routes: () =>
      import('./les-complices/les-complices.routes').then((module) => module.ROUTES_COMPLICES),
    cleSession: CLE_SESSION_COMPLICES,
    partieAReprendre: partieDesComplicesAReprendre,
    chargerConfigurationRetenue: () =>
      import('./les-complices/session/configuration-retenue').then(
        (module) => module.configurationRetenue,
      ),
  },
  {
    id: 'les-filous',
    titre: 'Les filous',
    accroche:
      'Un vrai jeu de cartes, et un contrat secret. Remplis-le sans que personne le devine.',
    joueursMin: MINIMUM_FILOUS,
    joueursMax: MAXIMUM_FILOUS,
    famille: 'cartes',
    disponible: true,
    routes: () => import('./les-filous/les-filous.routes').then((module) => module.ROUTES_FILOUS),
    cleSession: CLE_SESSION_FILOUS,
    partieAReprendre: partieDesFilousAReprendre,
    chargerConfigurationRetenue: () =>
      import('./les-filous/session/reglages').then((module) => module.configurationRetenue),
  },
  {
    id: 'ne-quittez-pas',
    titre: 'Ne quittez pas',
    accroche: 'Le téléphone sonne. Qui décroche\u00a0? Et qui ment en raccrochant\u00a0?',
    joueursMin: MINIMUM_NUIT,
    joueursMax: MAXIMUM_NUIT,
    famille: 'menteurs',
    disponible: true,
    routes: () =>
      import('./ne-quittez-pas/ne-quittez-pas.routes').then((module) => module.ROUTES_NUIT),
    cleSession: CLE_SESSION_NUIT,
    partieAReprendre: partieDeNuitAReprendre,
    chargerConfigurationRetenue: () =>
      import('./ne-quittez-pas/session/configuration-retenue').then(
        (module) => module.configurationRetenue,
      ),
  },
  {
    id: 'la-taupe',
    titre: 'La taupe',
    accroche: 'Des échecs à deux contre deux. L’un des quatre veut faire perdre son camp.',
    joueursMin: MINIMUM_TAUPE,
    joueursMax: MAXIMUM_TAUPE,
    famille: 'echiquier',
    disponible: true,
    routes: () => import('./la-taupe/la-taupe.routes').then((module) => module.ROUTES_TAUPE),
    cleSession: CLE_SESSION_TAUPE,
    partieAReprendre: partieDeTaupeAReprendre,
    chargerConfigurationRetenue: () =>
      import('./la-taupe/session/reglages').then((module) => module.configurationRetenue),
  },
  {
    id: 'echec-et-paire',
    titre: 'Échec et paire',
    accroche: 'Une vraie partie d’échecs, et une paire secrète à prendre à l’autre.',
    joueursMin: MINIMUM_PAIRE,
    joueursMax: MAXIMUM_PAIRE,
    enDuel: true,
    famille: 'echiquier',
    disponible: true,
    routes: () =>
      import('./echec-et-paire/echec-et-paire.routes').then((module) => module.ROUTES_PAIRE),
    cleSession: CLE_SESSION_PAIRE,
    partieAReprendre: partieDePaireAReprendre,
    chargerConfigurationRetenue: () =>
      import('./echec-et-paire/session/reglages').then((module) => module.configurationRetenue),
  },
  {
    id: 'echecs-au-de',
    titre: 'Échecs au dé',
    accroche: 'Le téléphone tire la pièce que tu dois jouer. On gagne en prenant le roi.',
    joueursMin: MINIMUM_ECHECS_AU_DE,
    joueursMax: MAXIMUM_ECHECS_AU_DE,
    enDuel: true,
    famille: 'echiquier',
    disponible: true,
    routes: () =>
      import('./echecs-au-de/echecs-au-de.routes').then((module) => module.ROUTES_ECHECS_AU_DE),
    cleSession: CLE_SESSION_ECHECS_AU_DE,
    partieAReprendre: partieDEchecsAuDeAReprendre,
    chargerConfigurationRetenue: () =>
      import('./echecs-au-de/session/reglages').then((module) => module.configurationRetenue),
  },
  {
    id: 'la-pendule',
    titre: 'La pendule d’échecs',
    accroche: 'Le téléphone sert de pendule pour une vraie partie d’échecs.',
    joueursMin: MINIMUM_PENDULE,
    joueursMax: MAXIMUM_PENDULE,
    enDuel: true,
    famille: 'echiquier',
    disponible: true,
    routes: () => import('./la-pendule/la-pendule.routes').then((module) => module.ROUTES_PENDULE),
    cleSession: CLE_SESSION_PENDULE,
    partieAReprendre: partieDePenduleAReprendre,
    chargerConfigurationRetenue: () =>
      import('./la-pendule/session/reglages').then((module) => module.configurationRetenue),
  },
  {
    id: 'le-grain-de-sable',
    titre: 'Le grain de sable',
    accroche: 'Tout le monde compte dans sa tête. Quelqu’un rate exprès.',
    joueursMin: MINIMUM_GRAIN,
    joueursMax: MAXIMUM_GRAIN,
    famille: 'vite',
    disponible: true,
    routes: () =>
      import('./le-grain-de-sable/le-grain-de-sable.routes').then(
        (module) => module.ROUTES_GRAIN_DE_SABLE,
      ),
    cleSession: CLE_SESSION_GRAIN,
    partieAReprendre: partieDeGrainAReprendre,
    chargerConfigurationRetenue: () =>
      import('./le-grain-de-sable/session/reglages').then((module) => module.configurationRetenue),
  },
];

export const JEUX_DISPONIBLES: readonly JeuDisponible[] = JEUX.filter(
  (jeu): jeu is JeuDisponible => jeu.disponible,
);

/**
 * Le nom des jeux retirés du site : ils ne se jouent plus, mais les soirées archivées sur les
 * téléphones les citent encore.
 */
const JEUX_RETIRES: readonly (readonly [id: string, titre: string])[] = [
  ['la-guirlande', 'La guirlande'],
  ['le-chrono', 'Le chrono à l’aveugle'],
  ['le-complice', 'Le complice'],
];

/** Le titre de chaque jeu par identifiant, jeux retirés compris, pour lire les soirées passées. */
export const TITRES_DES_JEUX: ReadonlyMap<string, string> = new Map([
  ...JEUX_RETIRES,
  ...JEUX.map((jeu) => [jeu.id, jeu.titre] as const),
]);
