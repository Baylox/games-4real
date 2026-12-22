import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validerConfiguration } from './configuration';
import { ErreurJeu } from './erreurs';
import type { CodeErreur } from './types';

const tablee = (nombre: number): string[] =>
  Array.from({ length: nombre }, (_, id) => `Joueur ${id + 1}`);

function refuse(prenoms: readonly string[], code: CodeErreur): void {
  assert.throws(
    () => validerConfiguration({ prenoms }),
    (erreur) => erreur instanceof ErreurJeu && erreur.code === code,
  );
}

describe('validerConfiguration', () => {
  it('accepte de 4 à 10 joueurs', () => {
    for (let nombre = 4; nombre <= 10; nombre += 1) {
      assert.doesNotThrow(() => validerConfiguration({ prenoms: tablee(nombre) }));
    }
  });

  it('refuse une tablée trop petite ou trop grande', () => {
    refuse(tablee(3), 'PAS_ASSEZ_DE_JOUEURS');
    refuse(tablee(11), 'TROP_DE_JOUEURS');
  });

  it('refuse un prénom vide ou en double, à la casse et aux espaces près', () => {
    refuse(['Alice', 'Bruno', 'Chloé', ' '], 'PRENOM_VIDE');
    refuse(['Alice', 'Bruno', 'Chloé', ' alice '], 'PRENOM_EN_DOUBLE');
  });
});
