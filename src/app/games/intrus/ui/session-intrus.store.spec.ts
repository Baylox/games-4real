import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { ALEA } from '../../../core/alea.token';
import { HORLOGE } from '../../../core/horloge.token';
import { creerStockageEnMemoire, type Stockage } from '../../../core/stockage/stockage';
import { StockageService } from '../../../core/stockage/stockage.service';
import type { Configuration } from '../domaine/types';
import { CLE_HISTORIQUE_INTRUS, CLE_MOTS_FAMILLE_INTRUS } from '../session/cles';
import { ID_CATEGORIE_FAMILLE } from '../session/mots-famille';
import { DELAI_ENTRE_DEUX_TOUCHERS } from '../session/session';
import { MotsFamilleService } from './mots-famille.service';
import { SessionIntrusStore } from './session-intrus.store';

const MAMIE = ['Mamie Jeanne', 'Tata Odile'];
const VACANCES = ['La Baule', 'Arcachon'];
const IDENTIFIANT_MAMIE = `${ID_CATEGORIE_FAMILLE}:Mamie Jeanne/Tata Odile`;
const IDENTIFIANT_VACANCES = `${ID_CATEGORIE_FAMILLE}:La Baule/Arcachon`;

const MOTS_DE_LA_FAMILLE_SEULS: Configuration = {
  prenoms: ['Alice', 'Bruno', 'Chloé'],
  nombreIntrus: 1,
  joueurSansMot: false,
  categories: [ID_CATEGORIE_FAMILLE],
};

/** L'heure du téléphone, qu'on avance entre deux gestes comme le ferait une vraie tablée. */
let instant = 0;

function plusTard(): void {
  instant += DELAI_ENTRE_DEUX_TOUCHERS;
}

const estQuelconque = (valeur: unknown): valeur is unknown => valeur !== undefined;

/** Un nouveau store sur le même appareil, comme après un rechargement de la page. */
function ouvrir(stockage: Stockage): SessionIntrusStore {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      { provide: StockageService, useValue: stockage },
      { provide: ALEA, useValue: () => 0 },
      { provide: HORLOGE, useValue: () => instant },
      SessionIntrusStore,
    ],
  });
  return TestBed.inject(SessionIntrusStore);
}

function appareilAvec(...paires: string[][]): Stockage {
  const stockage = creerStockageEnMemoire();
  stockage.ecrire(CLE_MOTS_FAMILLE_INTRUS, paires);
  return stockage;
}

/** Élimine les joueurs un à un jusqu'à l'écran de fin, en ratant toute devinette. */
function finirLaPartie(store: SessionIntrusStore): void {
  while (store.session()?.etape.phase === 'distribution') {
    store.voirMot();
    plusTard();
    store.joueurSuivant();
  }
  for (let garde = 0; garde < 50 && store.session()?.etape.phase !== 'fin'; garde++) {
    plusTard();
    const session = store.session();
    switch (session?.etape.phase) {
      case 'indices':
        store.passerAuVote();
        break;
      case 'vote':
        store.eliminer(session.partie.joueurs.find((joueur) => !joueur.elimine)?.id ?? 0);
        break;
      case 'revelation':
        store.continuer();
        break;
      case 'devinette':
        store.proposerMot('Cornichon');
        plusTard();
        store.validerDevinette();
        break;
    }
  }
}

describe('SessionIntrusStore et les mots de la famille', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('tire une paire de la famille quand sa catégorie est cochée, et la note dans l’historique', () => {
    const stockage = appareilAvec(MAMIE);
    const store = ouvrir(stockage);

    store.demarrer(MOTS_DE_LA_FAMILLE_SEULS);

    const partie = store.session()?.partie;
    expect(partie?.paire.identifiant).toBe(IDENTIFIANT_MAMIE);
    expect(partie?.joueurs.every(({ mot }) => mot !== null && MAMIE.includes(mot))).toBe(true);
    expect(stockage.lire<unknown>(CLE_HISTORIQUE_INTRUS, null, estQuelconque)).toEqual([
      IDENTIFIANT_MAMIE,
    ]);
  });

  it('recharge une partie en cours même si sa paire a été retirée depuis', () => {
    const stockage = appareilAvec(MAMIE);
    const store = ouvrir(stockage);
    store.demarrer(MOTS_DE_LA_FAMILLE_SEULS);
    const enCours = store.session();

    TestBed.inject(MotsFamilleService).retirer(0);
    expect(stockage.lire<unknown>(CLE_MOTS_FAMILLE_INTRUS, null, estQuelconque)).toEqual([]);
    const rechargee = ouvrir(stockage).session();

    expect(rechargee).not.toBeNull();
    expect(rechargee).toEqual(enCours);
    expect(rechargee?.partie.paire.identifiant).toBe(IDENTIFIANT_MAMIE);
  });

  it('rejoue avec une paire de la famille pas encore jouée', () => {
    const store = ouvrir(appareilAvec(MAMIE, VACANCES));
    store.demarrer(MOTS_DE_LA_FAMILLE_SEULS);
    const premiere = store.session()?.partie.paire.identifiant;
    finirLaPartie(store);

    store.rejouer();

    const seconde = store.session()?.partie.paire.identifiant;
    expect([premiere, seconde].sort()).toEqual([IDENTIFIANT_VACANCES, IDENTIFIANT_MAMIE].sort());
    expect(store.session()?.pairesJouees).toEqual([premiere, seconde]);
  });

  it('rejoue avec les mots du jeu quand les paires de la famille ont toutes été retirées', () => {
    const store = ouvrir(appareilAvec(MAMIE));
    store.demarrer(MOTS_DE_LA_FAMILLE_SEULS);
    finirLaPartie(store);
    TestBed.inject(MotsFamilleService).retirer(0);

    store.rejouer();

    const session = store.session();
    expect(session?.etape.phase).toBe('distribution');
    expect(session?.partie.paire.idCategorie).not.toBe(ID_CATEGORIE_FAMILLE);
    expect(session?.configuration.categories).not.toContain(ID_CATEGORIE_FAMILLE);
  });
});
