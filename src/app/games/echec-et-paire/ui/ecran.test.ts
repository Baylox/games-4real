import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer } from '../domaine/aides-test';
import { apres, auTourDeBruno, commencee, demarrer, LEA, prete } from '../session/aides-test';
import { declarerFin, declarerPrise, paireVue, prendreEnMain } from '../session/session';
import type { SessionPaire } from '../session/types';
import { cleDeLEcran } from './ecran';
import { vueDeLaPartie } from './vue-partie';

const cle = (session: SessionPaire, declaration = false): string =>
  cleDeLEcran(
    vueDeLaPartie(session, apres(1_000), () => 'or'),
    declaration,
  );

describe('cleDeLEcran', () => {
  it('change à chaque étape de la découverte des paires', () => {
    const passage = demarrer();
    const lecture = figer(prendreEnMain(passage));
    const passageABruno = figer(paireVue(lecture));
    const cles = [passage, lecture, passageABruno, prete()].map((session) => cle(session));

    assert.equal(new Set(cles).size, 4);
  });

  it('reste la même pendule du premier au dernier coup, prises et annonces comprises', () => {
    assert.equal(cle(prete()), 'pendule');
    assert.equal(cle(commencee()), 'pendule');
    assert.equal(cle(auTourDeBruno()), 'pendule');
    assert.equal(cle(figer(declarerPrise(commencee(), LEA, 'cavalier', apres(1_000)))), 'pendule');
  });

  it('distingue « Fin de partie » et l’écran de fin', () => {
    assert.equal(cle(commencee(), true), 'declaration');
    assert.equal(cle(figer(declarerFin(commencee(), apres(1_000), { comment: 'nulle' }))), 'fin');
  });
});
