import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { destinations, fautesDeLaDemo } from '../../../shared/ui/demo-echecs/aides-test';
import { positionsDeLaDemo } from '../../../shared/ui/demo-echecs/demo';
import {
  lirePosition,
  POSITION_DE_DEPART,
  type Case,
} from '../../../shared/ui/demo-echecs/echiquier';
import { PIECES } from '../domaine/de';
import { nomDePiece } from './libelles';
import { demoDuJeu } from './demo';

const demo = demoDuJeu();
const positions = positionsDeLaDemo(demo);

describe('la démo d’Échecs au dé', () => {
  it('ne montre que des coups permis, en phrases courtes', () => {
    assert.deepEqual(fautesDeLaDemo(demo, false), []);
  });

  it('ne joue jamais une autre pièce que celle du dé', () => {
    const coups = demo.etapes.flatMap(({ coup, telephone = '' }, rang) =>
      coup ? [{ piece: positions[rang][coup[1]]?.type, telephone }] : [],
    );
    assert.equal(coups.length, 6);
    for (const { piece, telephone } of coups) {
      const tiree = PIECES.find((face) => telephone.includes(`${nomDePiece(face)}`));
      assert.equal(tiree, piece);
    }
  });

  it('ne relance que quand aucune tour ne peut bouger', () => {
    assert.match(demo.etapes[0].telephone!, /Tour/);
    const depart = lirePosition(POSITION_DE_DEPART);
    for (const tour of demo.etapes[0].cases!) {
      assert.equal(depart[tour]?.type, 'tour');
      assert.deepEqual(destinations(depart, tour), []);
    }
    assert.match(demo.etapes[1].texte, /Relancer/);
  });

  it('finit par la prise du roi, qu’aucun cavalier ne pouvait empêcher', () => {
    const rang = demo.etapes.findLastIndex(({ coup }) => coup !== undefined);
    const avant = positions[rang - 1];
    const [dame, roi] = demo.etapes[rang].coup!;
    assert.deepEqual(avant[roi], { type: 'roi', camp: 'blancs' });
    // La dame visait déjà le roi avant le coup de cavalier.
    const menace = positions[rang - 2];
    assert.ok(destinations(menace, dame).includes(roi));
    const cavaliers = (Object.keys(menace) as Case[]).filter(
      (nom) => menace[nom]?.type === 'cavalier' && menace[nom]?.camp === 'blancs',
    );
    const parades: Case[] = ['h4', 'g3', 'f2'];
    assert.deepEqual(
      cavaliers.flatMap((nom) => destinations(menace, nom)).filter((nom) => parades.includes(nom)),
      [],
    );
  });
});
