import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { StockageService } from '../../../core/stockage/stockage.service';
import { MOTS_A_EMPORTER } from '../../../core/transfert/mots-a-emporter.token';
import { CLE_MOTS_FAMILLE_INTRUS } from '../session/cles';
import { MAXIMUM_PAIRES_FAMILLE } from '../session/mots-famille';
import { fournirMotsFamilleAuTransfert, MotsFamilleService } from './mots-famille.service';

const estQuelconque = (valeur: unknown): valeur is unknown => valeur !== undefined;

describe('MotsFamilleService, fourni au transfert', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  function monter(): ReturnType<typeof creerStockageEnMemoire> {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_MOTS_FAMILLE_INTRUS, [['Sapin', 'Guirlande']]);
    TestBed.configureTestingModule({
      providers: [
        { provide: StockageService, useValue: stockage },
        fournirMotsFamilleAuTransfert(),
      ],
    });
    return stockage;
  }

  it('est ce que le transfert reçoit comme mots à emporter', () => {
    monter();

    expect(TestBed.inject(MOTS_A_EMPORTER)).toBe(TestBed.inject(MotsFamilleService));
  });

  it('donne au transfert les paires de ce téléphone', () => {
    monter();

    expect(TestBed.inject(MOTS_A_EMPORTER).paires()).toEqual([['Sapin', 'Guirlande']]);
  });

  it('relit les paires apportées avec les règles des mots de la famille', () => {
    monter();
    const mots = TestBed.inject(MOTS_A_EMPORTER);

    expect(mots.lire([['  Mamie   Jeanne', 'Tata Odile ']])).toEqual([
      ['Mamie Jeanne', 'Tata Odile'],
    ]);
    expect(mots.lire([['Sapin', 'sapin']])).toEqual([]);
    expect(mots.lire('Sapin')).toEqual([]);
    expect(
      mots.lire(Array.from({ length: MAXIMUM_PAIRES_FAMILLE + 1 }, (_, i) => [`M ${i}`, `A ${i}`])),
    ).toHaveLength(MAXIMUM_PAIRES_FAMILLE);
  });

  it('enregistre les paires reprises sur le téléphone', () => {
    const stockage = monter();

    const fusion = TestBed.inject(MOTS_A_EMPORTER).fusionner([
      ['guirlande', 'SAPIN'],
      ['La Baule', 'Arcachon'],
    ]);

    expect(fusion).toEqual({
      paires: [
        ['Sapin', 'Guirlande'],
        ['La Baule', 'Arcachon'],
      ],
      ajoutees: 1,
      deja: 1,
      enTrop: 0,
      maximum: 100,
    });
    expect(TestBed.inject(MotsFamilleService).paires()).toEqual(fusion.paires);
    expect(stockage.lire<unknown>(CLE_MOTS_FAMILLE_INTRUS, null, estQuelconque)).toEqual(
      fusion.paires,
    );
  });
});
