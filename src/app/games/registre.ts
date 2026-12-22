import type { LoadChildrenCallback } from '@angular/router';
import type { Stockage } from '../core/stockage/stockage';
import type { FamilleDeJeu } from './groupes';
import { CLE_SESSION_INTRUS } from './intrus/session/cles';
import { partieAReprendre } from './intrus/session/reprise';
import { CLE_SESSION_BOMBE } from './la-bombe/session/cles';
import { partieAReprendre as partieDeBombeAReprendre } from './la-bombe/session/reprise';
import {
  JOUEURS_MAXIMUM as MAXIMUM_GUIRLANDE,
  JOUEURS_MINIMUM as MINIMUM_GUIRLANDE,
} from './la-guirlande/domaine/joueurs';
import { CLE_SESSION_GUIRLANDE } from './la-guirlande/session/cles';
import { partieAReprendre as partieDeGuirlandeAReprendre } from './la-guirlande/session/reprise';
import {
  JOUEURS_MAXIMUM as MAXIMUM_CHRONO,
  JOUEURS_MINIMUM as MINIMUM_CHRONO,
} from './le-chrono/domaine/joueurs';
import { CLE_SESSION_CHRONO } from './le-chrono/session/cles';
import { partieAReprendre as partieDeChronoAReprendre } from './le-chrono/session/reprise';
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
  JOUEURS_MAXIMUM as MAXIMUM_TAUPE,
  JOUEURS_MINIMUM as MINIMUM_TAUPE,
} from './la-taupe/domaine/joueurs';
import { CLE_SESSION_TAUPE } from './la-taupe/session/cles';
import { partieAReprendre as partieDeTaupeAReprendre } from './la-taupe/session/reprise';
import { CLE_SESSION_COMPLICE } from './le-complice/session/cles';
import { partieAReprendre as partieDuCompliceAReprendre } from './le-complice/session/reprise';

interface DescriptionJeu {
  readonly id: string;
  readonly titre: string;
  readonly accroche: string;
  readonly joueursMin: number;
  readonly joueursMax: number;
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
    famille: 'soiree',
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
    accroche: 'Trouve un mot sur le thème avant que la bombe n’explose, puis passe-la vite.',
    joueursMin: 3,
    joueursMax: 12,
    famille: 'soiree',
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
    accroche:
      'Chaque nuit, un télégramme te livre le camp de quelqu’un. Mais deux faussaires en truquent, peut-être le tien.',
    joueursMin: MINIMUM_FAUSSAIRES,
    joueursMax: MAXIMUM_FAUSSAIRES,
    famille: 'soiree',
    disponible: true,
    routes: () =>
      import('./les-faussaires/les-faussaires.routes').then((module) => module.ROUTES_FAUSSAIRES),
    cleSession: CLE_SESSION_FAUSSAIRES,
    partieAReprendre: partieDesFaussairesAReprendre,
    chargerConfigurationRetenue: () =>
      import('./les-faussaires/session/reglages').then((module) => module.configurationRetenue),
  },
  {
    id: 'le-grain-de-sable',
    titre: 'Le grain de sable',
    accroche:
      'Tout le monde compte dans sa tête, mais quelqu’un rate exprès. À vous de le démasquer.',
    joueursMin: MINIMUM_GRAIN,
    joueursMax: MAXIMUM_GRAIN,
    famille: 'soiree',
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
  {
    id: 'la-pendule',
    titre: 'La pendule d’échecs',
    accroche:
      'Le téléphone sert de pendule pour une vraie partie d’échecs\u00a0: ton temps ne s’écoule que pendant ton tour.',
    joueursMin: MINIMUM_PENDULE,
    joueursMax: MAXIMUM_PENDULE,
    famille: 'echecs',
    disponible: true,
    routes: () => import('./la-pendule/la-pendule.routes').then((module) => module.ROUTES_PENDULE),
    cleSession: CLE_SESSION_PENDULE,
    partieAReprendre: partieDePenduleAReprendre,
    chargerConfigurationRetenue: () =>
      import('./la-pendule/session/reglages').then((module) => module.configurationRetenue),
  },
  {
    id: 'echec-et-paire',
    titre: 'Échec et paire',
    accroche:
      'Une vraie partie d’échecs, et une paire secrète\u00a0: le premier qui prend les deux pièces de la paire adverse gagne.',
    joueursMin: MINIMUM_PAIRE,
    joueursMax: MAXIMUM_PAIRE,
    famille: 'echecs',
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
    accroche:
      'Le téléphone tire la pièce que tu dois jouer. Pas d’échec ni de mat\u00a0: on gagne en prenant le roi.',
    joueursMin: MINIMUM_ECHECS_AU_DE,
    joueursMax: MAXIMUM_ECHECS_AU_DE,
    famille: 'echecs',
    disponible: true,
    routes: () =>
      import('./echecs-au-de/echecs-au-de.routes').then((module) => module.ROUTES_ECHECS_AU_DE),
    cleSession: CLE_SESSION_ECHECS_AU_DE,
    partieAReprendre: partieDEchecsAuDeAReprendre,
    chargerConfigurationRetenue: () =>
      import('./echecs-au-de/session/reglages').then((module) => module.configurationRetenue),
  },
  {
    id: 'la-taupe',
    titre: 'La taupe',
    accroche:
      'Des échecs à deux contre deux, et une taupe parmi les quatre\u00a0: elle gagne si son camp perd sans qu’on la démasque.',
    joueursMin: MINIMUM_TAUPE,
    joueursMax: MAXIMUM_TAUPE,
    famille: 'echecs',
    disponible: true,
    routes: () => import('./la-taupe/la-taupe.routes').then((module) => module.ROUTES_TAUPE),
    cleSession: CLE_SESSION_TAUPE,
    partieAReprendre: partieDeTaupeAReprendre,
    chargerConfigurationRetenue: () =>
      import('./la-taupe/session/reglages').then((module) => module.configurationRetenue),
  },
  {
    id: 'la-guirlande',
    titre: 'La guirlande',
    accroche:
      'Rejoue de mémoire la guirlande d’ampoules, puis accroches-en une. Une erreur, et tu quittes la manche.',
    joueursMin: MINIMUM_GUIRLANDE,
    joueursMax: MAXIMUM_GUIRLANDE,
    famille: 'autres',
    disponible: true,
    routes: () =>
      import('./la-guirlande/la-guirlande.routes').then((module) => module.ROUTES_GUIRLANDE),
    cleSession: CLE_SESSION_GUIRLANDE,
    partieAReprendre: partieDeGuirlandeAReprendre,
    chargerConfigurationRetenue: () =>
      import('./la-guirlande/session/reglages').then((module) => module.configurationRetenue),
  },
  {
    id: 'le-chrono',
    titre: 'Le chrono à l’aveugle',
    accroche: 'Arrête le chrono le plus près possible de la cible, sans le voir.',
    joueursMin: MINIMUM_CHRONO,
    joueursMax: MAXIMUM_CHRONO,
    famille: 'autres',
    disponible: true,
    routes: () => import('./le-chrono/le-chrono.routes').then((module) => module.ROUTES_CHRONO),
    cleSession: CLE_SESSION_CHRONO,
    partieAReprendre: partieDeChronoAReprendre,
    chargerConfigurationRetenue: () =>
      import('./le-chrono/session/reglages').then((module) => module.configurationRetenue),
  },
  {
    id: 'le-complice',
    titre: 'Le complice',
    accroche:
      'Un quiz en secret, mais un complice voit les bonnes réponses. À vous de le démasquer.',
    joueursMin: 4,
    joueursMax: 10,
    famille: 'autres',
    disponible: true,
    routes: () =>
      import('./le-complice/le-complice.routes').then((module) => module.ROUTES_COMPLICE),
    cleSession: CLE_SESSION_COMPLICE,
    partieAReprendre: partieDuCompliceAReprendre,
    chargerConfigurationRetenue: () =>
      import('./le-complice/session/reglages').then((module) => module.configurationRetenue),
  },
];

export const JEUX_DISPONIBLES: readonly JeuDisponible[] = JEUX.filter(
  (jeu): jeu is JeuDisponible => jeu.disponible,
);
