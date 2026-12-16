import { Injectable, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  provideRouter,
  Router,
  UrlTree,
  type ActivatedRouteSnapshot,
  type RouterStateSnapshot,
} from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { CLE_JOUEURS, CLE_JOUEURS_EN_PAUSE } from '../core/joueurs/joueurs';
import { creerStockageEnMemoire, type Stockage } from '../core/stockage/stockage';
import { StockageService } from '../core/stockage/stockage.service';
import { rejouerGuard } from './rejouer.guard';

interface ConfigurationDeTest {
  readonly prenoms: readonly string[];
  readonly manches: number;
}

@Injectable()
class StoreDeTest {
  readonly lancees: ConfigurationDeTest[] = [];
  /** Vrai quand une partie de ce jeu est arrêtée en chemin. */
  readonly aReprendre = signal(false);

  demarrer(configuration: ConfigurationDeTest): void {
    this.lancees.push(configuration);
  }
}

/** Se joue à trois au moins, en autant de manches que l'appareil en a retenu. */
const configurationRetenue = (
  stockage: Stockage,
  prenoms: readonly string[],
): ConfigurationDeTest | null =>
  prenoms.length >= 3
    ? {
        prenoms,
        manches: stockage.lire('jeu-de-test:manches', 3, (v): v is number => typeof v === 'number'),
      }
    : null;

function activer(
  prenoms: readonly string[],
  enPause: readonly string[] = [],
  partieEnCours = false,
): string {
  const stockage = creerStockageEnMemoire();
  stockage.ecrire(CLE_JOUEURS, prenoms);
  stockage.ecrire(CLE_JOUEURS_EN_PAUSE, enPause);
  stockage.ecrire('jeu-de-test:manches', 5);
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: StockageService, useValue: stockage }, StoreDeTest],
  });
  TestBed.inject(StoreDeTest).aReprendre.set(partieEnCours);
  const garde = rejouerGuard('jeu-de-test', StoreDeTest, configurationRetenue);
  const resultat = TestBed.runInInjectionContext(() =>
    garde({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
  );
  if (!(resultat instanceof UrlTree)) {
    throw new Error('La garde doit toujours rediriger');
  }
  return TestBed.inject(Router).serializeUrl(resultat);
}

describe('rejouerGuard', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('lance une partie avec les réglages retenus et les joueurs présents, puis ouvre l’écran de jeu', () => {
    const adresse = activer(['Alice', 'Bruno', 'Chloé', 'David'], ['Bruno']);

    expect(adresse).toBe('/jeu-de-test/partie');
    expect(TestBed.inject(StoreDeTest).lancees).toEqual([
      { prenoms: ['Alice', 'Chloé', 'David'], manches: 5 },
    ]);
  });

  it('mène à la configuration, sans rien lancer, quand les joueurs présents ne permettent pas le jeu', () => {
    const adresse = activer(['Alice', 'Bruno']);

    expect(adresse).toBe('/jeu-de-test');
    expect(TestBed.inject(StoreDeTest).lancees).toEqual([]);
  });

  it('mène à la partie en cours au lieu de la remplacer', () => {
    const adresse = activer(['Alice', 'Bruno', 'Chloé'], [], true);

    expect(adresse).toBe('/jeu-de-test/partie');
    expect(TestBed.inject(StoreDeTest).lancees).toEqual([]);
  });
});
