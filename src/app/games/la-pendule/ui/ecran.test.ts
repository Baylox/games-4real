import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer } from '../domaine/aides-test';
import { apres, auTourDePapi, commencee, DEBUT, demarrer } from '../session/aides-test';
import { declarerFin, mettreEnPause } from '../session/session';
import type { SessionPendule } from '../session/types';
import { cleDeLEcran } from './ecran';
import { vueDeLaPartie } from './vue-partie';

const cle = (session: SessionPendule, declaration = false): string =>
  cleDeLEcran(
    vueDeLaPartie(session, apres(25_000), () => 'or'),
    declaration,
  );

describe('cleDeLEcran', () => {
  it('ne change pas pendant que la pendule tourne : coups, pause, temps qui passe', () => {
    const pendule = cle(demarrer());
    for (const session of [
      commencee(),
      auTourDePapi(),
      figer(mettreEnPause(auTourDePapi(), apres(22_000))),
    ]) {
      assert.equal(cle(session), pendule);
    }
    assert.equal(
      cleDeLEcran(
        vueDeLaPartie(auTourDePapi(), DEBUT, () => 'or'),
        false,
      ),
      cleDeLEcran(
        vueDeLaPartie(auTourDePapi(), apres(90_000), () => 'or'),
        false,
      ),
    );
  });

  it('change pour « Fin de partie », puis pour l’écran de fin', () => {
    const fin = figer(declarerFin(commencee(), apres(1_000), { comment: 'nulle' }));
    const cles = [cle(commencee()), cle(commencee(), true), cle(fin)];

    assert.equal(new Set(cles).size, 3);
  });
});
