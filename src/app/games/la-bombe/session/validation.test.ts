import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { prenoms } from '../domaine/aides-test';
import { DUREES_DE_MECHE } from '../domaine/meche';
import { allumer, demarrer, exploser, jouerJusquALaFin, suivante } from './aides-test';
import type { SessionBombe } from './types';
import { estSessionBombe } from './validation';

const copie = (session: SessionBombe): Record<string, unknown> =>
  JSON.parse(JSON.stringify(session)) as Record<string, unknown>;

const PASSAGE = demarrer({ prenoms: prenoms(4), manches: 3 });
const MECHE = allumer(PASSAGE);
const EXPLOSION = exploser(MECHE);
const DEUXIEME_MANCHE = suivante(EXPLOSION);
const FIN = jouerJusquALaFin(PASSAGE);

describe('estSessionBombe', () => {
  it('accepte une session relue à chaque phase', () => {
    for (const session of [PASSAGE, MECHE, EXPLOSION, DEUXIEME_MANCHE, FIN]) {
      assert.equal(estSessionBombe(copie(session)), true, session.etape.phase);
    }
  });

  it('refuse ce qui n’est pas une session', () => {
    for (const valeur of [null, undefined, 3, 'session', [], {}]) {
      assert.equal(estSessionBombe(valeur), false, JSON.stringify(valeur));
    }
  });

  it('refuse une autre version', () => {
    assert.equal(estSessionBombe({ ...copie(PASSAGE), version: 2 }), false);
  });

  it('refuse une configuration abîmée', () => {
    for (const configuration of [
      null,
      { prenoms: ['Alice', 'Bruno'], manches: 3 },
      { prenoms: ['Alice', 'Bruno', 4], manches: 3 },
      { prenoms: ['Alice', 'Bruno', ' '], manches: 3 },
      { prenoms: ['Alice', 'Bruno', 'alice'], manches: 3 },
      { prenoms: prenoms(13), manches: 3 },
      { prenoms: prenoms(4), manches: 4 },
      { prenoms: prenoms(4) },
    ]) {
      assert.equal(
        estSessionBombe({ ...copie(PASSAGE), configuration }),
        false,
        JSON.stringify(configuration),
      );
    }
  });

  it('refuse une manche hors de la partie', () => {
    for (const manche of [0, 4, 1.5, '1', null]) {
      assert.equal(estSessionBombe({ ...copie(PASSAGE), manche }), false, String(manche));
    }
  });

  it('refuse une manche au-delà de la partie, même avec une explosion par manche finie', () => {
    // Témoins : la même forme à la dernière manche est acceptée.
    assert.equal(estSessionBombe({ ...copie(PASSAGE), manche: 3, explosions: [0, 1] }), true);
    assert.equal(
      estSessionBombe({ ...copie(EXPLOSION), manche: 3, explosions: [1, 2, EXPLOSION.joueur] }),
      true,
    );
    assert.equal(
      estSessionBombe({ ...copie(PASSAGE), manche: 4, explosions: [0, 1, 2] }),
      false,
      'passage',
    );
    assert.equal(
      estSessionBombe({
        ...copie(EXPLOSION),
        manche: 4,
        explosions: [1, 2, 3, EXPLOSION.joueur],
      }),
      false,
      'explosion',
    );
  });

  it('refuse un joueur en cours qui n’est pas à la table', () => {
    for (const joueur of [-1, 4, 0.5, '0', null]) {
      assert.equal(estSessionBombe({ ...copie(PASSAGE), joueur }), false, String(joueur));
    }
  });

  it('refuse un thème absent ou vide, ou un historique abîmé', () => {
    for (const theme of ['', '  ', 3, null]) {
      assert.equal(estSessionBombe({ ...copie(PASSAGE), theme }), false, String(theme));
    }
    for (const themesJoues of [null, 'Un fruit', [3]]) {
      assert.equal(
        estSessionBombe({ ...copie(PASSAGE), themesJoues }),
        false,
        JSON.stringify(themesJoues),
      );
    }
  });

  it('refuse une heure du dernier geste qui n’est pas un nombre', () => {
    for (const dernierGeste of [null, '0', Number.NaN, undefined]) {
      assert.equal(
        estSessionBombe({ ...copie(PASSAGE), dernierGeste }),
        false,
        String(dernierGeste),
      );
    }
  });

  it('refuse une phase inconnue ou une étape abîmée', () => {
    for (const etape of [null, {}, { phase: 'vote' }, 'passage']) {
      assert.equal(estSessionBombe({ ...copie(PASSAGE), etape }), false, JSON.stringify(etape));
    }
  });

  it('refuse une mèche sans heure d’explosion', () => {
    for (const heureExplosion of [undefined, null, '12', Number.NaN]) {
      assert.equal(
        estSessionBombe({ ...copie(MECHE), etape: { phase: 'meche', heureExplosion } }),
        false,
        String(heureExplosion),
      );
    }
  });

  const mecheQuiExploseA = (heureExplosion: number): Record<string, unknown> => ({
    ...copie(MECHE),
    etape: { phase: 'meche', heureExplosion },
  });

  it('refuse une mèche qui explose au plus tard à l’heure du dernier geste', () => {
    for (const ecart of [0, -1, -60_000]) {
      assert.equal(
        estSessionBombe(mecheQuiExploseA(MECHE.dernierGeste + ecart)),
        false,
        String(ecart),
      );
    }
  });

  it('refuse une mèche qui brûlerait plus longtemps que la durée maximale', () => {
    for (const ecart of [DUREES_DE_MECHE.normale.maximum + 1, 3_600_000]) {
      assert.equal(
        estSessionBombe(mecheQuiExploseA(MECHE.dernierGeste + ecart)),
        false,
        String(ecart),
      );
    }
  });

  it('accepte une mèche aux bornes de sa durée', () => {
    for (const ecart of [1, DUREES_DE_MECHE.normale.maximum]) {
      assert.equal(
        estSessionBombe(mecheQuiExploseA(MECHE.dernierGeste + ecart)),
        true,
        String(ecart),
      );
    }
  });

  const mecheEnPause = (tempsRestant: unknown): Record<string, unknown> => ({
    ...copie(MECHE),
    etape: { ...(copie(MECHE)['etape'] as object), tempsRestant },
  });

  it('accepte une mèche en pause, jusqu’à la durée maximale restante', () => {
    for (const tempsRestant of [1, 12_345.5, DUREES_DE_MECHE.normale.maximum]) {
      assert.equal(estSessionBombe(mecheEnPause(tempsRestant)), true, String(tempsRestant));
    }
  });

  it('refuse un temps restant abîmé, nul ou plus long que la mèche', () => {
    for (const tempsRestant of [
      null,
      '12',
      Number.NaN,
      0,
      -1,
      DUREES_DE_MECHE.normale.maximum + 1,
    ]) {
      assert.equal(estSessionBombe(mecheEnPause(tempsRestant)), false, String(tempsRestant));
    }
  });

  it('relit une session sans mèche, enregistrée avant son choix, comme une mèche normale', () => {
    assert.equal(MECHE.configuration.meche, undefined);
    assert.equal(estSessionBombe(mecheQuiExploseA(MECHE.dernierGeste + 60_000)), true);
  });

  it('accepte une mèche courte jusqu’à 30 secondes, pas au-delà', () => {
    const courte = allumer(demarrer({ prenoms: prenoms(4), manches: 3, meche: 'courte' }));
    const qui = (ecart: number): Record<string, unknown> => ({
      ...copie(courte),
      etape: { phase: 'meche', heureExplosion: courte.dernierGeste + ecart },
    });

    assert.equal(estSessionBombe(copie(courte)), true);
    for (const ecart of [1, 30_000]) {
      assert.equal(estSessionBombe(qui(ecart)), true, String(ecart));
    }
    for (const ecart of [30_001, 60_000]) {
      assert.equal(estSessionBombe(qui(ecart)), false, String(ecart));
    }
  });

  it('refuse une mèche inconnue dans la configuration', () => {
    for (const meche of ['longue', '', 3, null]) {
      const configuration = { prenoms: prenoms(4), manches: 3, meche };
      assert.equal(
        estSessionBombe({ ...copie(PASSAGE), configuration }),
        false,
        JSON.stringify(meche),
      );
    }
  });

  it('refuse des explosions qui ne désignent pas un joueur de la table', () => {
    for (const explosions of [null, [4], [-1], ['0'], [0.5]]) {
      assert.equal(
        estSessionBombe({ ...copie(EXPLOSION), explosions }),
        false,
        JSON.stringify(explosions),
      );
    }
  });

  it('refuse un nombre d’explosions qui ne correspond pas à la manche en cours', () => {
    assert.equal(estSessionBombe({ ...copie(PASSAGE), explosions: [0] }), false);
    assert.equal(estSessionBombe({ ...copie(MECHE), explosions: [0] }), false);
    assert.equal(estSessionBombe({ ...copie(DEUXIEME_MANCHE), explosions: [] }), false);
    assert.equal(estSessionBombe({ ...copie(EXPLOSION), explosions: [] }), false);
    assert.equal(estSessionBombe({ ...copie(FIN), explosions: [0, 0] }), false);
  });

  it('refuse une explosion qui n’est pas dans les mains du joueur en cours', () => {
    assert.equal(estSessionBombe({ ...copie(EXPLOSION), explosions: [1] }), false);
  });

  it('refuse une fin de partie avant la dernière manche', () => {
    assert.equal(estSessionBombe({ ...copie(EXPLOSION), etape: { phase: 'fin' } }), false);
  });

  it('reprend une session enregistrée avant les familles de thèmes', () => {
    const ancienne = copie(PASSAGE);
    assert.equal('familles' in (ancienne['configuration'] as object), false);
    assert.equal(estSessionBombe(ancienne), true);
  });

  it('accepte une session qui retient ses familles de thèmes', () => {
    const session = demarrer({ prenoms: prenoms(4), manches: 3, familles: ['souvenirs'] });
    assert.equal(estSessionBombe(copie(session)), true);
  });

  it('reprend une session enregistrée avec la famille « Pour les petits », retirée', () => {
    const session = copie(demarrer({ prenoms: prenoms(4), manches: 3 }));
    const configuration = session['configuration'] as Record<string, unknown>;
    assert.equal(
      estSessionBombe({
        ...session,
        configuration: { ...configuration, familles: ['pour-les-petits'] },
        theme: 'Un jouet',
      }),
      true,
    );
  });

  it('refuse des familles abîmées ou vides', () => {
    for (const familles of [null, 'voyages', [3], []]) {
      assert.equal(
        estSessionBombe({
          ...copie(PASSAGE),
          configuration: { prenoms: prenoms(4), manches: 3, familles },
        }),
        false,
        JSON.stringify(familles),
      );
    }
  });

  it('reprend une session enregistrée avant « Dernière manche explosive »', () => {
    const ancienne = copie(FIN);
    assert.equal('derniereMancheExplosive' in (ancienne['configuration'] as object), false);
    assert.equal(estSessionBombe(ancienne), true);
  });

  it('accepte une session avec « Dernière manche explosive », cochée ou non', () => {
    for (const derniereMancheExplosive of [true, false]) {
      const session = demarrer({ prenoms: prenoms(4), manches: 3, derniereMancheExplosive });
      assert.equal(estSessionBombe(copie(jouerJusquALaFin(session))), true);
    }
  });

  it('refuse une valeur abîmée de « Dernière manche explosive »', () => {
    for (const derniereMancheExplosive of ['oui', 1, null]) {
      assert.equal(
        estSessionBombe({
          ...copie(PASSAGE),
          configuration: { prenoms: prenoms(4), manches: 3, derniereMancheExplosive },
        }),
        false,
        JSON.stringify(derniereMancheExplosive),
      );
    }
  });

  describe('demi-tour', () => {
    const AVEC_OPTION = allumer(demarrer({ prenoms: prenoms(4), manches: 3, demiTour: true }));

    it('accepte les deux sens avec l’option, et une session sans sens ni annonce', () => {
      for (const sens of ['tablee', 'inverse']) {
        for (const demiTour of [true, false]) {
          assert.equal(
            estSessionBombe({ ...copie(AVEC_OPTION), sens, demiTour }),
            true,
            `${sens} ${demiTour}`,
          );
        }
      }
      const ancienne = copie(MECHE);
      delete ancienne['sens'];
      delete ancienne['demiTour'];
      assert.equal(estSessionBombe(ancienne), true);
    });

    it('refuse un sens invalide', () => {
      for (const sens of ['avant', '', 1, -1, null, true]) {
        assert.equal(estSessionBombe({ ...copie(AVEC_OPTION), sens }), false, JSON.stringify(sens));
      }
    });

    it('refuse une annonce de demi-tour qui n’est ni oui ni non', () => {
      for (const demiTour of ['oui', 1, null]) {
        assert.equal(
          estSessionBombe({ ...copie(AVEC_OPTION), demiTour }),
          false,
          JSON.stringify(demiTour),
        );
      }
    });

    it('refuse un demi-tour dans une partie lancée sans l’option', () => {
      assert.equal(estSessionBombe({ ...copie(MECHE), sens: 'inverse' }), false);
      assert.equal(estSessionBombe({ ...copie(MECHE), demiTour: true }), false);
      assert.equal(estSessionBombe({ ...copie(MECHE), sens: 'tablee', demiTour: false }), true);
    });
  });

  describe('départage', () => {
    /** Alice garde la bombe aux trois manches : Bruno, Chloé et David finissent ex æquo. */
    let derniere = PASSAGE;
    for (let manche = 1; manche < 3; manche++) {
      derniere = suivante(exploser(allumer(derniere)));
    }
    derniere = exploser(allumer(derniere));
    const DEPARTAGE = suivante(derniere);
    const MECHE_DEPARTAGE = allumer(DEPARTAGE);
    const EXPLOSION_DEPARTAGE = exploser(MECHE_DEPARTAGE);
    const DEUXIEME_DEPARTAGE = suivante(EXPLOSION_DEPARTAGE);
    const FIN_DEPARTAGE = jouerJusquALaFin(DEUXIEME_DEPARTAGE);

    it('accepte un départage relu à chaque étape', () => {
      for (const session of [
        DEPARTAGE,
        MECHE_DEPARTAGE,
        EXPLOSION_DEPARTAGE,
        DEUXIEME_DEPARTAGE,
        FIN_DEPARTAGE,
      ]) {
        assert.equal(estSessionBombe(copie(session)), true, session.etape.phase);
      }
      assert.deepEqual(FIN_DEPARTAGE.departage, [1, 2]);
    });

    it('refuse un départage abîmé', () => {
      for (const departage of [null, 'Bruno', [1.5], [7], [1, 1]]) {
        assert.equal(
          estSessionBombe({ ...copie(EXPLOSION_DEPARTAGE), departage }),
          false,
          JSON.stringify(departage),
        );
      }
    });

    it('refuse un départage avant la fin des manches prévues', () => {
      assert.equal(estSessionBombe({ ...copie(PASSAGE), departage: [] }), false);
      assert.equal(estSessionBombe({ ...copie(MECHE), departage: [] }), false);
    });

    it('refuse un départage sans ex æquo, ou avec un joueur qui n’était pas en tête', () => {
      // Alice a perdu les trois manches : elle ne peut pas sortir du départage.
      assert.equal(estSessionBombe({ ...copie(EXPLOSION_DEPARTAGE), departage: [0] }), false);
      // Alice, Bruno puis Chloé ont perdu une manche : David finit seul en tête.
      const unSeulEnTete: Record<string, unknown> = {
        ...copie(EXPLOSION_DEPARTAGE),
        explosions: [0, 1, 2],
      };
      delete unSeulEnTete['departage'];
      assert.equal(estSessionBombe({ ...unSeulEnTete, etape: { phase: 'fin' } }), true);
      assert.equal(
        estSessionBombe({ ...unSeulEnTete, etape: { phase: 'fin' }, departage: [] }),
        false,
      );
    });

    it('refuse un joueur en cours qui n’est plus en lice', () => {
      assert.equal(estSessionBombe({ ...copie(DEPARTAGE), joueur: 0 }), false);
      assert.equal(estSessionBombe({ ...copie(DEUXIEME_DEPARTAGE), joueur: 1 }), false);
    });

    it('refuse une explosion du départage qui n’est pas dans les mains du joueur en cours', () => {
      assert.equal(estSessionBombe({ ...copie(EXPLOSION_DEPARTAGE), joueur: 2 }), false);
    });

    it('refuse une fin de partie tant que plusieurs joueurs restent en lice', () => {
      assert.equal(
        estSessionBombe({ ...copie(EXPLOSION_DEPARTAGE), etape: { phase: 'fin' } }),
        false,
      );
    });

    it('refuse une manche de départage avec un seul joueur en lice', () => {
      assert.equal(
        estSessionBombe({ ...copie(FIN_DEPARTAGE), etape: { phase: 'passage' }, joueur: 3 }),
        false,
      );
    });
  });
});
