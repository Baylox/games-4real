import type { LoadChildrenCallback } from '@angular/router';
import { CLE_SESSION_DE_1_A_10 } from './de-1-a-10/session/cles';
import { partieAReprendre as partieDe1A10AReprendre } from './de-1-a-10/session/reprise';
import { CLE_SESSION_INTRUS } from './intrus/session/cles';
import { partieAReprendre } from './intrus/session/reprise';
import { CLE_SESSION_BOMBE } from './la-bombe/session/cles';
import { partieAReprendre as partieDeBombeAReprendre } from './la-bombe/session/reprise';

interface DescriptionJeu {
  readonly id: string;
  readonly titre: string;
  readonly accroche: string;
  readonly joueursMin: number;
  readonly joueursMax: number;
}

export interface JeuDisponible extends DescriptionJeu {
  readonly disponible: true;
  readonly routes: LoadChildrenCallback;
  /** Clé de stockage de la partie en cours, pour proposer de la reprendre depuis l'accueil. */
  readonly cleSession: string;
  /** Dit si la valeur lue sous `cleSession` est une partie arrêtée en chemin, à reprendre. */
  readonly partieAReprendre: (session: unknown) => boolean;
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
    disponible: true,
    routes: () => import('./intrus/intrus.routes').then((module) => module.ROUTES_INTRUS),
    cleSession: CLE_SESSION_INTRUS,
    partieAReprendre,
  },
  {
    id: 'la-bombe',
    titre: 'La bombe',
    accroche: 'Trouve un mot sur le thème avant que la bombe n’explose, puis passe-la vite.',
    joueursMin: 3,
    joueursMax: 12,
    disponible: true,
    routes: () => import('./la-bombe/la-bombe.routes').then((module) => module.ROUTES_BOMBE),
    cleSession: CLE_SESSION_BOMBE,
    partieAReprendre: partieDeBombeAReprendre,
  },
  {
    id: 'de-1-a-10',
    titre: 'De 1 à 10',
    accroche: 'Donne une réponse à la hauteur de ton numéro secret, le capitaine vous range.',
    joueursMin: 3,
    joueursMax: 10,
    disponible: true,
    routes: () => import('./de-1-a-10/de-1-a-10.routes').then((module) => module.ROUTES_DE_1_A_10),
    cleSession: CLE_SESSION_DE_1_A_10,
    partieAReprendre: partieDe1A10AReprendre,
  },
  {
    id: 'longueur-d-onde',
    titre: 'Longueur d’onde',
    accroche: 'Place l’aiguille au bon endroit entre deux idées opposées.',
    joueursMin: 4,
    joueursMax: 12,
    disponible: false,
  },
  {
    id: 'le-complice',
    titre: 'Le complice',
    accroche: 'Un joueur aide le meneur en secret. Saurez-vous le repérer ?',
    joueursMin: 4,
    joueursMax: 12,
    disponible: false,
  },
];

export const JEUX_DISPONIBLES: readonly JeuDisponible[] = JEUX.filter(
  (jeu): jeu is JeuDisponible => jeu.disponible,
);
