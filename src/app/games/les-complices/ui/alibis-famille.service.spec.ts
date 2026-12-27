import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { StockageService } from '../../../core/stockage/stockage.service';
import { ALIBIS_A_EMPORTER } from '../../../core/transfert/alibis-a-emporter.token';
import { MAXIMUM_ALIBIS_FAMILLE } from '../session/alibis-famille';
import { CLE_ALIBIS_FAMILLE_COMPLICES } from '../session/cles';
import { ALIBIS } from '../session/donnees';
import { AlibisFamilleService, fournirAlibisFamilleAuTransfert } from './alibis-famille.service';

const quelconque = (valeur: unknown): valeur is unknown => valeur !== undefined;

const MAMIE = 'chez mamie Jeanne';
const KEVIN = 'au mariage de Kevin';

describe('AlibisFamilleService', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  function monter(enregistres?: unknown) {
    const stockage = creerStockageEnMemoire();
    if (enregistres !== undefined) {
      stockage.ecrire(CLE_ALIBIS_FAMILLE_COMPLICES, enregistres);
    }
    TestBed.configureTestingModule({
      providers: [
        { provide: StockageService, useValue: stockage },
        fournirAlibisFamilleAuTransfert(),
      ],
    });
    return { stockage, service: TestBed.inject(AlibisFamilleService) };
  }

  it('relit les alibis enregistrés sur l’appareil', () => {
    expect(monter([MAMIE]).service.alibis()).toEqual([MAMIE]);
  });

  it('ajoute un alibi nettoyé et l’enregistre', () => {
    const { stockage, service } = monter([MAMIE]);

    expect(service.ajouter(`  ${KEVIN} `)).toBeNull();

    expect(service.alibis()).toEqual([MAMIE, KEVIN]);
    expect(stockage.lire(CLE_ALIBIS_FAMILLE_COMPLICES, null, quelconque)).toEqual([MAMIE, KEVIN]);
  });

  it('confie ses alibis au transfert, par le jeton du cœur de l’application', () => {
    const { service } = monter([MAMIE]);
    const aEmporter = TestBed.inject(ALIBIS_A_EMPORTER);

    expect(aEmporter).toBe(service);
    expect(aEmporter.alibis()).toEqual([MAMIE]);
  });

  it('relit des alibis venus d’ailleurs selon ses règles, sans ceux du jeu', () => {
    const { service } = monter();

    expect(
      service.lire(['  chez   mamie Jeanne ', '', 42, MAMIE.toUpperCase(), ALIBIS[0]]),
    ).toEqual([MAMIE]);
    expect(service.lire('cassé')).toEqual([]);
  });

  it('ajoute les alibis apportés, les enregistre, met sa liste à jour et rend son bilan', () => {
    const { stockage, service } = monter([MAMIE]);
    const vus = service.alibis;

    const fusion = service.fusionner([MAMIE.toUpperCase(), KEVIN]);

    expect(fusion).toEqual({
      alibis: [MAMIE, KEVIN],
      ajoutes: 1,
      deja: 1,
      enTrop: 0,
      maximum: MAXIMUM_ALIBIS_FAMILLE,
    });
    expect(vus()).toEqual([MAMIE, KEVIN]);
    expect(stockage.lire(CLE_ALIBIS_FAMILLE_COMPLICES, null, quelconque)).toEqual([MAMIE, KEVIN]);
  });

  it(`se dit complet quand les alibis apportés atteignent ${MAXIMUM_ALIBIS_FAMILLE}`, () => {
    const alibis = Array.from(
      { length: MAXIMUM_ALIBIS_FAMILLE + 1 },
      (_, i) => `dans la maison numéro ${i + 1}`,
    );
    const { service } = monter(alibis.slice(0, 10));
    expect(service.complet()).toBe(false);

    const fusion = service.fusionner(alibis.slice(10));

    expect(service.complet()).toBe(true);
    expect(fusion.enTrop).toBe(1);
    expect(service.alibis()).toEqual(alibis.slice(0, MAXIMUM_ALIBIS_FAMILLE));
  });
});
