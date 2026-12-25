import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { estMat, fautesDeLaDemo } from '../../../shared/ui/demo-echecs/aides-test';
import { positionsDeLaDemo } from '../../../shared/ui/demo-echecs/demo';
import { verdict } from '../domaine/jugement';
import { joueurAuCoup } from '../session/session';
import { titreFin, titreJugement } from './libelles';
import { demoDuJeu } from './demo';

const PLACES = ['Léa', 'Bruno', 'Tom', 'Chloé'];
const demo = demoDuJeu();
const positions = positionsDeLaDemo(demo);

describe('la démo de La taupe', () => {
  it('ne montre que des coups légaux, en phrases courtes', () => {
    assert.deepEqual(fautesDeLaDemo(demo), []);
  });

  it('fait jouer les quatre dans l’ordre du jeu, un coup sur deux par camp', () => {
    const coups = demo.etapes.filter(({ coup }) => coup !== undefined);
    assert.deepEqual(
      coups.map(({ joueur }) => joueur),
      [0, 1, 2, 3].map((coup) => PLACES[joueurAuCoup(coup)]),
    );
    assert.deepEqual(
      [...demo.camps.blancs, ...demo.camps.noirs],
      [PLACES[0], PLACES[2], PLACES[1], PLACES[3]],
    );
  });

  it('mène à un vrai mat, juste après le coup saboté', () => {
    const rang = demo.etapes.findLastIndex(({ coup }) => coup !== undefined);
    assert.ok(estMat(positions[rang], 'blancs'));
    assert.equal(demo.etapes[rang - 1].joueur, 'Tom');
  });

  it('juge comme le jeu : deux voix contre la taupe, tous les autres gagnent', () => {
    const partie = { taupe: 2, joueurs: 4, battu: 0 } as const;
    assert.equal(verdict({ ...partie, votes: [2, 2] }).sort, 'demasquee');
    assert.deepEqual(verdict({ ...partie, votes: [2, 0] }).gagnants, [2]);
    const telephone = demo.etapes.map((etape) => etape.telephone).join(' ');
    assert.ok(telephone.includes(titreJugement(['Léa', 'Tom'])));
    assert.ok(telephone.includes(titreFin('Tom')));
  });
});
