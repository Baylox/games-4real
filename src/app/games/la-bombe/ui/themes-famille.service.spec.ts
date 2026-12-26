import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { StockageService } from '../../../core/stockage/stockage.service';
import { CLE_THEMES_FAMILLE_BOMBE } from '../session/cles';
import { MAXIMUM_THEMES_FAMILLE } from '../session/themes-famille';
import { ThemesFamilleService } from './themes-famille.service';

const quelconque = (valeur: unknown): valeur is unknown => valeur !== undefined;

const GERARD = 'Une manie de tonton Gérard';
const JULIE = 'Une excuse de Julie pour arriver en retard';

describe('ThemesFamilleService', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  function monter(enregistres?: unknown) {
    const stockage = creerStockageEnMemoire();
    if (enregistres !== undefined) {
      stockage.ecrire(CLE_THEMES_FAMILLE_BOMBE, enregistres);
    }
    TestBed.configureTestingModule({
      providers: [{ provide: StockageService, useValue: stockage }],
    });
    return { stockage, service: TestBed.inject(ThemesFamilleService) };
  }

  it('relit les thèmes enregistrés sur l’appareil', () => {
    expect(monter([GERARD]).service.themes()).toEqual([GERARD]);
  });

  it('part d’une liste vide devant une valeur abîmée', () => {
    expect(monter('cassé').service.themes()).toEqual([]);
  });

  it('ajoute un thème nettoyé et l’enregistre', () => {
    const { stockage, service } = monter([GERARD]);

    expect(service.ajouter(`  ${JULIE} `)).toBeNull();

    expect(service.themes()).toEqual([GERARD, JULIE]);
    expect(stockage.lire(CLE_THEMES_FAMILLE_BOMBE, null, quelconque)).toEqual([GERARD, JULIE]);
  });

  it('refuse un thème en double, sans rien changer', () => {
    const { stockage, service } = monter([GERARD]);

    expect(service.ajouter(GERARD.toUpperCase())).toBe('THEME_EN_DOUBLE');

    expect(service.themes()).toEqual([GERARD]);
    expect(stockage.lire(CLE_THEMES_FAMILLE_BOMBE, null, quelconque)).toEqual([GERARD]);
  });

  it('retire un thème et l’oublie sur l’appareil', () => {
    const { stockage, service } = monter([GERARD, JULIE]);

    service.retirer(0);

    expect(service.themes()).toEqual([JULIE]);
    expect(stockage.lire(CLE_THEMES_FAMILLE_BOMBE, null, quelconque)).toEqual([JULIE]);
  });

  it(`se dit complet à ${MAXIMUM_THEMES_FAMILLE} thèmes`, () => {
    const themes = Array.from({ length: MAXIMUM_THEMES_FAMILLE }, (_, i) => `Un souvenir ${i}`);
    const { service } = monter(themes.slice(1));
    expect(service.complet()).toBe(false);

    service.ajouter(themes[0]);

    expect(service.complet()).toBe(true);
  });
});
