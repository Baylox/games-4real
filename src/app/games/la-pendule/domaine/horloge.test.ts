import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  adversaire,
  avecRestant,
  ecouleEntre,
  restantApresRechargement,
  restantsPendantLeTour,
  type Instant,
} from './horloge';

const DEBUT: Instant = { murale: 1_700_000_000_000, monotone: 50_000 };

const apres = (millisecondes: number): Instant => ({
  murale: DEBUT.murale + millisecondes,
  monotone: DEBUT.monotone + millisecondes,
});

describe('l’horloge à deux temps, partagée par les jeux d’échecs', () => {
  it('donne l’adversaire de chaque joueur', () => {
    assert.equal(adversaire(0), 1);
    assert.equal(adversaire(1), 0);
  });

  it('mesure le temps écoulé sur les deux horloges, ensemble', () => {
    assert.equal(ecouleEntre(DEBUT, apres(3_000)), 3_000);
  });

  it('compte la veille du téléphone : l’horloge monotone s’arrête, l’heure murale continue', () => {
    const enVeille = { murale: DEBUT.murale + 60_000, monotone: DEBUT.monotone + 1_000 };

    assert.equal(ecouleEntre(DEBUT, enVeille), 60_000);
  });

  it('garde l’horloge monotone quand l’heure murale recule, et ne rend jamais de temps', () => {
    assert.equal(
      ecouleEntre(DEBUT, { murale: DEBUT.murale - 5_000, monotone: 50_000 + 2_000 }),
      2_000,
    );
    assert.equal(ecouleEntre(apres(1_000), DEBUT), 0);
  });

  it('remplace le temps d’un seul joueur, sans jamais descendre sous zéro', () => {
    assert.deepEqual(avecRestant([10_000, 20_000], 1, 15_000), [10_000, 15_000]);
    assert.deepEqual(avecRestant([10_000, 20_000], 0, -3), [0, 20_000]);
  });

  it('décompte, pendant un tour, le seul temps du joueur au trait', () => {
    assert.deepEqual(
      restantsPendantLeTour([10_000, 20_000], 1, DEBUT, apres(4_000)),
      [10_000, 16_000],
    );
    assert.deepEqual(restantsPendantLeTour([10_000, 20_000], 0, DEBUT, apres(12_000)), [0, 20_000]);
  });

  it('après un rechargement, décompte le tour à l’heure murale seule', () => {
    assert.equal(restantApresRechargement(60_000, DEBUT, DEBUT.murale + 20_000), 40_000);
    assert.equal(restantApresRechargement(60_000, DEBUT, DEBUT.murale + 90_000), -30_000);
    assert.equal(restantApresRechargement(60_000, DEBUT, DEBUT.murale - 5_000), 60_000);
  });
});
