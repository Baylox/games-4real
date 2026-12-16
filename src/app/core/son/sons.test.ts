import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  dureeDuSon,
  MOMENTS_DE_SON,
  momentDuTicTac,
  PERIODE_DU_TIC_TAC_EN_MS,
  sonDuMoment,
  type Son,
} from './sons';

function son(moment: (typeof MOMENTS_DE_SON)[number]): Son {
  const trouve = sonDuMoment(moment, true);
  assert.ok(trouve !== null, moment);
  return trouve;
}

const volumeMaximal = (notes: Son): number => Math.max(...notes.map((note) => note.volume));

describe('sonDuMoment', () => {
  it('ne donne aucun son quand les sons sont coupés', () => {
    for (const moment of MOMENTS_DE_SON) {
      assert.equal(sonDuMoment(moment, false), null, moment);
    }
  });

  it('décrit un son pour chaque moment : tic, tac, explosion, élimination et fanfare', () => {
    assert.deepEqual([...MOMENTS_DE_SON], ['tic', 'tac', 'explosion', 'elimination', 'fanfare']);
    for (const moment of MOMENTS_DE_SON) {
      assert.ok(son(moment).length > 0, moment);
    }
  });

  it('ne décrit que des notes jouables : fréquence audible, durée positive, volume entre 0 et 1', () => {
    for (const moment of MOMENTS_DE_SON) {
      for (const note of son(moment)) {
        const repere = `${moment} ${JSON.stringify(note)}`;
        assert.ok(note.frequence >= 20 && note.frequence <= 5_000, repere);
        if (note.frequenceFinale !== undefined) {
          assert.ok(note.frequenceFinale >= 20 && note.frequenceFinale <= 5_000, repere);
        }
        assert.ok(Number.isInteger(note.debutEnMs) && note.debutEnMs >= 0, repere);
        assert.ok(Number.isInteger(note.dureeEnMs) && note.dureeEnMs > 0, repere);
        assert.ok(note.volume > 0 && note.volume <= 1, repere);
        assert.ok(['sinus', 'carre', 'triangle', 'scie', 'bruit'].includes(note.forme), repere);
      }
    }
  });

  it('commence chaque son tout de suite', () => {
    for (const moment of MOMENTS_DE_SON) {
      assert.equal(Math.min(...son(moment).map((note) => note.debutEnMs)), 0, moment);
    }
  });

  it('reste bref : moins de deux secondes pour le plus long', () => {
    for (const moment of MOMENTS_DE_SON) {
      assert.ok(dureeDuSon(son(moment)) < 2_000, moment);
    }
  });

  it('ne dépend que du moment : le même son pour tous les joueurs', () => {
    for (const moment of MOMENTS_DE_SON) {
      assert.deepEqual(sonDuMoment(moment, true), sonDuMoment(moment, true), moment);
    }
    assert.equal(sonDuMoment.length, 2);
  });
});

describe('tic-tac de la mèche', () => {
  it('fait du tic et du tac deux notes sèches, d’une seule note chacune', () => {
    for (const moment of ['tic', 'tac'] as const) {
      assert.equal(son(moment).length, 1, moment);
      assert.ok(dureeDuSon(son(moment)) <= 100, moment);
    }
  });

  it('ne distingue le tic du tac que par la hauteur de la note', () => {
    const [tic] = son('tic');
    const [tac] = son('tac');
    assert.notEqual(tic.frequence, tac.frequence);
    assert.deepEqual({ ...tic, frequence: 0 }, { ...tac, frequence: 0 });
  });

  it('reste discret : moins fort que tous les autres sons', () => {
    for (const moment of ['explosion', 'elimination', 'fanfare'] as const) {
      assert.ok(volumeMaximal(son('tic')) < volumeMaximal(son(moment)), moment);
    }
  });

  it('bat une fois par seconde, à un rythme fixé une fois pour toutes', () => {
    assert.equal(PERIODE_DU_TIC_TAC_EN_MS, 1_000);
  });

  it('laisse le silence entre deux battements', () => {
    assert.ok(dureeDuSon(son('tic')) < PERIODE_DU_TIC_TAC_EN_MS / 2);
  });

  it('alterne tic et tac selon le seul numéro du battement, jamais selon le temps restant', () => {
    const battements = Array.from({ length: 6 }, (_, numero) => momentDuTicTac(numero));
    assert.deepEqual(battements, ['tic', 'tac', 'tic', 'tac', 'tic', 'tac']);
    assert.equal(momentDuTicTac.length, 1);
  });
});

describe('explosion de la bombe', () => {
  it('est le son le plus fort et le plus long de tous', () => {
    const explosion = son('explosion');
    for (const moment of ['tic', 'tac', 'elimination'] as const) {
      assert.ok(volumeMaximal(explosion) > volumeMaximal(son(moment)), moment);
      assert.ok(dureeDuSon(explosion) > dureeDuSon(son(moment)), moment);
    }
  });

  it('mêle un souffle de bruit et un grave qui descend', () => {
    const explosion = son('explosion');
    assert.ok(explosion.some((note) => note.forme === 'bruit'));
    const grave = explosion.find((note) => note.forme !== 'bruit');
    assert.ok(grave !== undefined && grave.frequenceFinale !== undefined);
    assert.ok(grave.frequence <= 200);
    assert.ok(grave.frequenceFinale < grave.frequence);
  });
});

describe('sons de L’intrus', () => {
  const hauteurs = (notes: Son): number[] =>
    [...notes].sort((a, b) => a.debutEnMs - b.debutEnMs).map((note) => note.frequence);

  it('donne à l’élimination un son court, qui descend', () => {
    const elimination = son('elimination');
    assert.ok(dureeDuSon(elimination) <= 600);
    const notes = hauteurs(elimination);
    assert.ok(notes.length >= 2);
    assert.ok(notes[notes.length - 1] < notes[0]);
  });

  it('donne à la fin une petite fanfare qui monte, plus longue que le son d’une élimination', () => {
    const fanfare = son('fanfare');
    const notes = hauteurs(fanfare);
    assert.ok(notes.length >= 3);
    for (let rang = 1; rang < notes.length; rang++) {
      assert.ok(notes[rang] > notes[rang - 1], `note ${rang}`);
    }
    assert.ok(dureeDuSon(fanfare) > dureeDuSon(son('elimination')));
  });

  it('ne joue aucun bruit : seulement des notes', () => {
    for (const moment of ['elimination', 'fanfare'] as const) {
      assert.ok(
        son(moment).every((note) => note.forme !== 'bruit'),
        moment,
      );
    }
  });
});
