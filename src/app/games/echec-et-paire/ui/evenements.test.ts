import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer } from '../domaine/aides-test';
import {
  apres,
  auTourDeBruno,
  commencee,
  fragileAuTourDeLea,
  LEA,
  MINUTE,
  PAPI,
} from '../session/aides-test';
import { accuser, constaterChute, declarerFin, declarerPrise, toucher } from '../session/session';
import { evenementEntre } from './evenements';

describe('evenementEntre : ce qui fait sonner et vibrer le téléphone', () => {
  it('le « Touché »', () => {
    const avant = commencee();
    assert.equal(
      evenementEntre(avant, figer(declarerPrise(avant, LEA, 'fou', apres(1)))),
      'touche',
    );
  });

  it('chaque accusation, juste ou fausse', () => {
    const avant = commencee();
    assert.equal(evenementEntre(avant, figer(accuser(avant, LEA, 'fou', apres(1)))), 'bien-vu');
    assert.equal(
      evenementEntre(avant, figer(accuser(avant, LEA, 'tour', apres(1)))),
      'fausse-accusation',
    );
  });

  it('la victoire, par la paire ou par le mat ; la chute du temps à part', () => {
    const fragile = fragileAuTourDeLea();
    assert.equal(
      evenementEntre(fragile, figer(declarerPrise(fragile, LEA, 'fou', apres(4_000)))),
      'victoire',
    );
    const enCours = auTourDeBruno();
    assert.equal(
      evenementEntre(
        enCours,
        figer(declarerFin(enCours, apres(1), { comment: 'mat', gagnant: PAPI })),
      ),
      'victoire',
    );
    const pendule = auTourDeBruno({ avecPendule: true, minutes: [15, 1] });
    assert.equal(
      evenementEntre(pendule, figer(constaterChute(pendule, apres(2 * MINUTE)))),
      'chute',
    );
  });

  it('rien pour une prise ratée, un tour qui passe ou une nulle', () => {
    const avant = commencee();
    assert.equal(
      evenementEntre(avant, figer(declarerPrise(avant, LEA, 'cavalier', apres(1)))),
      null,
    );
    assert.equal(evenementEntre(avant, figer(toucher(avant, LEA, apres(1)))), null);
    assert.equal(
      evenementEntre(avant, figer(declarerFin(avant, apres(1), { comment: 'nulle' }))),
      null,
    );
    assert.equal(evenementEntre(avant, avant), null);
  });

  it('rien pour un « Touché » silencieux : il ne doit pas se trahir', () => {
    const avant = commencee({ toucheEnSilence: true });
    assert.equal(evenementEntre(avant, figer(declarerPrise(avant, LEA, 'fou', apres(1)))), null);
    assert.equal(
      evenementEntre(avant, figer(declarerPrise(avant, LEA, 'cavalier', apres(1)))),
      null,
    );
  });
});
