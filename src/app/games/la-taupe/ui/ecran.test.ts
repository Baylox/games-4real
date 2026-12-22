import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AVEC_EMMA } from '../domaine/aides-test';
import {
  apresCoups,
  apresVotes,
  commencee,
  DEBUT,
  demarrer,
  enJugement,
} from '../session/aides-test';
import {
  donnerLaParole,
  interroger,
  joueurSuivant,
  passerAuVote,
  reveler,
  voirRole,
  voter,
} from '../session/session';
import type { SessionTaupe } from '../session/types';
import { cleDeLEcran } from './ecran';
import { vueDeLaPartie } from './vue-partie';

const cle = (session: SessionTaupe, declaration = false): string =>
  cleDeLEcran(
    vueDeLaPartie(session, DEBUT, () => 'or'),
    declaration,
  );

describe('clé de l’écran', () => {
  it('change à chaque lecteur et à chaque votant', () => {
    const lu = voirRole(demarrer());
    assert.equal(cle(demarrer()), cle(lu), 'lire son rôle ne change pas d’écran');
    assert.notEqual(cle(lu), cle(joueurSuivant(lu, DEBUT.murale + 1_000)));
    const vote = passerAuVote(enJugement(), DEBUT.murale + 200_000);
    assert.notEqual(cle(vote), cle(voter(vote, 0, DEBUT.murale + 201_000)));
  });

  it('garde le même écran de pendule d’un coup à l’autre', () => {
    assert.equal(cle(commencee()), cle(apresCoups(3)));
    assert.notEqual(cle(commencee()), cle(commencee(), true));
  });

  it('distingue le choix du juré, sa parole, le débat, le dépouillement et la fin', () => {
    const attente = interroger(commencee({ prenoms: AVEC_EMMA }), DEBUT);
    const depouillement = apresVotes(enJugement(), [0, 0]);
    const cles = [
      attente,
      donnerLaParole(attente, 4),
      enJugement(),
      depouillement,
      reveler(depouillement, DEBUT.murale + 300_000),
    ].map((session) => cle(session));
    assert.equal(new Set(cles).size, cles.length);
  });
});
