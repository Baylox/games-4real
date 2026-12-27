import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { prenoms } from '../domaine/aides-test';
import { CLE_ALIBIS_FAMILLE_COMPLICES, CLE_REGLAGES_COMPLICES } from './cles';
import { configurationRetenue, enregistrerReglages, lireReglages } from './configuration-retenue';

const quelconque = (valeur: unknown): valeur is unknown => valeur !== undefined;

describe('réglages des Complices retenus sur l’appareil', () => {
  it('laisse les alibis de la famille de côté sur un appareil neuf', () => {
    assert.deepEqual(lireReglages(creerStockageEnMemoire()), { avecAlibisFamille: false });
  });

  it('retient le choix de la partie lancée, sans les joueurs', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, { prenoms: prenoms(4), avecAlibisFamille: true });

    assert.deepEqual(lireReglages(stockage), { avecAlibisFamille: true });
    assert.deepEqual(stockage.lire<unknown>(CLE_REGLAGES_COMPLICES, null, quelconque), {
      avecAlibisFamille: true,
    });
  });

  it('retient « sans » pour une partie lancée sans l’option', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, { prenoms: prenoms(4), avecAlibisFamille: true });
    enregistrerReglages(stockage, { prenoms: prenoms(4) });

    assert.deepEqual(lireReglages(stockage), { avecAlibisFamille: false });
  });

  it('ramène une valeur abîmée à « décochée »', () => {
    for (const valeur of [null, 'oui', [true], {}, { avecAlibisFamille: 'true' }, 1]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_COMPLICES, valeur);

      assert.deepEqual(
        lireReglages(stockage),
        { avecAlibisFamille: false },
        JSON.stringify(valeur),
      );
    }
  });
});

describe('configurationRetenue', () => {
  it('lance les joueurs présents avec le choix retenu', () => {
    const stockage = creerStockageEnMemoire();
    assert.deepEqual(configurationRetenue(stockage, prenoms(4)), {
      prenoms: prenoms(4),
      avecAlibisFamille: false,
    });

    enregistrerReglages(stockage, { prenoms: prenoms(5), avecAlibisFamille: true });
    stockage.ecrire(CLE_ALIBIS_FAMILLE_COMPLICES, ['chez mamie Jeanne']);
    assert.deepEqual(configurationRetenue(stockage, prenoms(6)), {
      prenoms: prenoms(6),
      avecAlibisFamille: true,
    });
  });

  it('laisse l’option de côté tant que la famille n’a aucun alibi, comme la configuration', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, { prenoms: prenoms(5), avecAlibisFamille: true });

    assert.deepEqual(configurationRetenue(stockage, prenoms(5)), {
      prenoms: prenoms(5),
      avecAlibisFamille: false,
    });
  });

  it('garde l’option décochée quand la famille a des alibis mais que « sans » est retenu', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, { prenoms: prenoms(5), avecAlibisFamille: true });
    enregistrerReglages(stockage, { prenoms: prenoms(5) });
    stockage.ecrire(CLE_ALIBIS_FAMILLE_COMPLICES, ['chez mamie Jeanne', 'au marché']);

    assert.deepEqual(configurationRetenue(stockage, prenoms(5)), {
      prenoms: prenoms(5),
      avecAlibisFamille: false,
    });
  });

  it('ne lance rien quand les joueurs présents ne permettent pas le jeu', () => {
    assert.equal(configurationRetenue(creerStockageEnMemoire(), prenoms(3)), null);
    assert.equal(configurationRetenue(creerStockageEnMemoire(), prenoms(11)), null);
  });
});
