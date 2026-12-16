import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer } from '../domaine/aides-test';
import { demarrer, jouerJusquALaFin, suivante } from '../session/aides-test';
import {
  commencerLeQuiz,
  joueurSuivant,
  passerAuVote,
  repondre,
  voirRole,
  voter,
} from '../session/session';
import type { SessionComplice } from '../session/types';
import { cleDeLEcran } from './ecran';
import { vueDeLaPartie } from './vue-partie';

const cle = (session: SessionComplice): string => cleDeLEcran(vueDeLaPartie(session, () => 'or'));

/** Chaque écran d'une manche entière, jusqu'à la révélation comprise. */
function ecransDUneManche(session: SessionComplice): SessionComplice[] {
  const ecrans: SessionComplice[] = [session];
  let courante = session;
  while (courante.etape.phase !== 'revelation') {
    const { etape } = courante;
    if (etape.phase === 'roles') {
      courante = figer(joueurSuivant(figer(voirRole(courante))));
    } else if (etape.phase === 'quiz') {
      courante = figer(etape.question === null ? commencerLeQuiz(courante) : repondre(courante, 0));
    } else if (etape.phase === 'scores') {
      courante = figer(passerAuVote(courante));
    } else if (etape.phase === 'vote') {
      courante = figer(voter(courante, etape.joueur === 0 ? 1 : 0));
    }
    ecrans.push(courante);
  }
  return ecrans;
}

describe('cleDeLEcran', () => {
  it('change à chaque écran : joueur, question, étape et manche', () => {
    const premiere = ecransDUneManche(demarrer());
    const seconde = ecransDUneManche(suivante(premiere[premiere.length - 1]));
    const cles = [...premiere, ...seconde, jouerJusquALaFin()].map(cle);

    assert.equal(new Set(cles).size, cles.length);
  });

  it('ne change pas quand le joueur affiche son rôle', () => {
    const roles = demarrer();
    assert.equal(cle(roles), cle(figer(voirRole(roles))));
  });
});
