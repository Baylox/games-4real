import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer } from '../domaine/aides-test';
import { apres, auTourDeBruno, commencee, DEBUT, demarrer, MINUTE } from './aides-test';
import { constaterChute, declarerFin, interrompre, mettreEnPause } from './session';
import type { SessionPendule } from './types';
import { estSessionPendule } from './validation';

/** Copie modifiable d'une session, pour l'abîmer. */
const copie = (session: SessionPendule): Record<string, unknown> =>
  JSON.parse(JSON.stringify(session)) as Record<string, unknown>;

describe('estSessionPendule', () => {
  it('accepte une session à chaque étape de la partie, relue telle qu’enregistrée', () => {
    for (const session of [
      demarrer(),
      commencee(),
      auTourDeBruno({ ajout: 5 }),
      figer(mettreEnPause(auTourDeBruno(), apres(30_000))),
      figer(interrompre(auTourDeBruno(), DEBUT.murale + 40_000)),
      figer(constaterChute(auTourDeBruno(), apres(6 * MINUTE))),
      figer(declarerFin(auTourDeBruno(), apres(25_000), { comment: 'mat', gagnant: 1 })),
      figer(declarerFin(commencee(), apres(1_000), { comment: 'nulle' })),
    ]) {
      assert.equal(estSessionPendule(copie(session)), true, JSON.stringify(session.etape));
    }
  });

  it('relit une session enregistrée sans l’option « Armageddon » comme une partie sans elle', () => {
    const ancienne = copie(demarrer());
    assert.equal('armageddon' in (ancienne['configuration'] as object), false);
    assert.equal(estSessionPendule(ancienne), true);
    assert.equal(estSessionPendule(copie(demarrer({ armageddon: true }))), true);
    assert.equal(estSessionPendule(copie(demarrer({ armageddon: false }))), true);
  });

  it('refuse une option « Armageddon » qui n’est pas un booléen', () => {
    for (const armageddon of ['oui', 1, null, {}]) {
      const session = copie(demarrer());
      session['configuration'] = {
        ...(session['configuration'] as object),
        armageddon,
      };
      assert.equal(estSessionPendule(session), false, JSON.stringify(armageddon));
    }
  });

  it('refuse ce qui n’est pas une session', () => {
    for (const valeur of [null, undefined, 42, 'session', [], {}]) {
      assert.equal(estSessionPendule(valeur), false, String(valeur));
    }
  });

  it('refuse une autre version ou une configuration invalide', () => {
    assert.equal(estSessionPendule({ ...copie(demarrer()), version: 2 }), false);
    const seul = copie(demarrer());
    seul['configuration'] = { prenoms: ['Léa'], minutes: [5, 5], ajout: 0 };
    assert.equal(estSessionPendule(seul), false);
  });

  it('refuse des temps restants illisibles', () => {
    for (const restants of [
      [1_000],
      [1_000, 1_000, 1_000],
      [1_000, -1],
      [1_000, 'beaucoup'],
      [1_000, null],
      'tout',
    ]) {
      const session = copie(commencee());
      session['restants'] = restants;
      assert.equal(estSessionPendule(session), false, JSON.stringify(restants));
    }
  });

  it('refuse une étape abîmée', () => {
    for (const etape of [
      { phase: 'tour', joueur: 2, debut: DEBUT },
      { phase: 'tour', joueur: 0, debut: { murale: 'hier', monotone: 1 } },
      { phase: 'tour', joueur: 0 },
      { phase: 'pause', joueur: 1 },
      { phase: 'pause', joueur: 2, apresRechargement: false },
      { phase: 'tour', joueur: 0, debut: { murale: 1, monotone: 'x' } },
      { phase: 'fin', issue: { comment: 'mat' } },
      { phase: 'fin', issue: { comment: 'temps' } },
      { phase: 'fin', issue: { comment: 'pat', gagnant: 0 } },
      { phase: 'fin' },
      { phase: 'revanche' },
    ]) {
      const session = copie(commencee());
      session['etape'] = etape;
      assert.equal(estSessionPendule(session), false, JSON.stringify(etape));
    }
  });
});
