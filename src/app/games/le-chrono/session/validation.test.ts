import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer } from '../domaine/aides-test';
import { dureeVisibleEnMs } from '../domaine/temps';
import {
  DEPART,
  demarrer,
  demarrerUneAnciennePartie,
  essayer,
  jouerJusquALaFin,
  jouerLaManche,
  mancheDeLExemple,
} from './aides-test';
import { resultatDeLaManche } from './lecture';
import { cEstMoi, interrompre, partir } from './session';
import type { SessionChrono } from './types';
import { estSessionChrono } from './validation';

/** Copie modifiable d'une session, pour l'abîmer. */
const copie = (session: SessionChrono): Record<string, unknown> =>
  JSON.parse(JSON.stringify(session)) as Record<string, unknown>;

const auTourDeBruno = (): SessionChrono => essayer(demarrer(), 9_620);
const chronoLance = (): SessionChrono =>
  figer(partir(figer(cEstMoi(auTourDeBruno())), DEPART + 30_000));

describe('estSessionChrono', () => {
  it('accepte une session à chaque étape de la partie, relue telle qu’enregistrée', () => {
    for (const session of [
      demarrer(),
      figer(cEstMoi(demarrer())),
      auTourDeBruno(),
      chronoLance(),
      figer(interrompre(chronoLance())),
      mancheDeLExemple(),
      jouerJusquALaFin(demarrer()),
      jouerJusquALaFin(demarrer({ manches: 5 })),
    ]) {
      assert.equal(estSessionChrono(copie(session)), true, session.etape.phase);
    }
  });

  it('reprend une partie enregistrée avec l’ancienne série « petits », à chaque étape', () => {
    for (const session of [
      demarrerUneAnciennePartie('petits'),
      jouerLaManche(demarrerUneAnciennePartie('petits'), 6_400, 5_100, 7_200),
      jouerJusquALaFin(demarrerUneAnciennePartie('petits')),
    ]) {
      assert.equal(estSessionChrono(copie(session)), true, session.etape.phase);
    }
  });

  it('reprend une partie enregistrée avec la série « habituelles »', () => {
    const session = jouerLaManche(demarrerUneAnciennePartie('habituelles'), 9_620, 10_410, 10_080);
    assert.equal(estSessionChrono(copie(session)), true);
  });

  it('relit une session enregistrée avant le choix des cibles, sans série de cibles', () => {
    const ancienne = copie(mancheDeLExemple());
    ancienne['configuration'] = { prenoms: ['Alice', 'Bruno', 'Chloé'], manches: 3 };
    assert.equal(estSessionChrono(ancienne), true);
  });

  it('refuse une série de cibles inconnue', () => {
    const session = copie(demarrer());
    for (const cibles of ['grands', 6, null]) {
      session['configuration'] = { prenoms: ['Alice', 'Bruno', 'Chloé'], manches: 3, cibles };
      assert.equal(estSessionChrono(session), false, String(cibles));
    }
  });

  it('accepte une partie « Sans dépasser », à chaque étape', () => {
    for (const session of [
      demarrer({ sansDepasser: true }),
      jouerLaManche(demarrer({ sansDepasser: true }), 9_800, 10_050, 9_500),
      jouerJusquALaFin(demarrer({ sansDepasser: true })),
    ]) {
      assert.equal(estSessionChrono(copie(session)), true, session.etape.phase);
    }
  });

  it('refuse une option « Sans dépasser » qui n’est ni vraie ni fausse', () => {
    const session = copie(demarrer());
    for (const sansDepasser of ['oui', 1, null]) {
      session['configuration'] = { prenoms: ['Alice', 'Bruno', 'Chloé'], manches: 3, sansDepasser };
      assert.equal(estSessionChrono(session), false, String(sansDepasser));
    }
  });

  it('relit et classe sans l’option une partie enregistrée avant « Sans dépasser »', () => {
    const ancienne = copie(jouerLaManche(demarrer(), 9_800, 10_050, 9_500));
    ancienne['configuration'] = { prenoms: ['Alice', 'Bruno', 'Chloé'], manches: 3 };

    assert.equal(estSessionChrono(ancienne), true);
    const reprise = ancienne as unknown as SessionChrono;
    assert.deepEqual(
      resultatDeLaManche(reprise).joueurs.map(({ points }) => points),
      [2, 3, 1],
    );
  });

  it('accepte une partie « Sans repère », à chaque étape', () => {
    for (const session of [
      demarrer({ sansRepere: true }),
      jouerLaManche(demarrer({ sansRepere: true, sansDepasser: true }), 9_480, 10_710, 9_500),
      jouerJusquALaFin(demarrer({ sansRepere: true })),
    ]) {
      assert.equal(estSessionChrono(copie(session)), true, session.etape.phase);
    }
  });

  it('refuse une option « Sans repère » qui n’est ni vraie ni fausse', () => {
    const session = copie(demarrer());
    for (const sansRepere of ['oui', 1, null]) {
      session['configuration'] = { prenoms: ['Alice', 'Bruno', 'Chloé'], manches: 3, sansRepere };
      assert.equal(estSessionChrono(session), false, String(sansRepere));
    }
  });

  it('reprend avec le chrono visible 3 secondes une partie enregistrée avant « Sans repère »', () => {
    const ancienne = copie(cEstMoi(demarrer()));
    ancienne['configuration'] = { prenoms: ['Alice', 'Bruno', 'Chloé'], manches: 3 };

    assert.equal(estSessionChrono(ancienne), true);
    const reprise = ancienne as unknown as SessionChrono;
    assert.equal(dureeVisibleEnMs(reprise.configuration), 3_000);
  });

  it('refuse ce qui n’est pas une session', () => {
    for (const valeur of [null, undefined, 42, 'session', [], {}]) {
      assert.equal(estSessionChrono(valeur), false, String(valeur));
    }
  });

  it('refuse une autre version ou une configuration invalide', () => {
    assert.equal(estSessionChrono({ ...copie(demarrer()), version: 2 }), false);
    const seul = copie(demarrer());
    seul['configuration'] = { prenoms: ['Alice'], manches: 3 };
    assert.equal(estSessionChrono(seul), false);
  });

  it('refuse des temps qui ne vont pas avec la tablée ou le joueur en cours', () => {
    const session = copie(auTourDeBruno());
    session['temps'] = [962, null];
    assert.equal(estSessionChrono(session), false);
    session['temps'] = [-1, null, null];
    assert.equal(estSessionChrono(session), false);
    session['temps'] = [962.5, null, null];
    assert.equal(estSessionChrono(session), false);
    // Bruno n'a pas encore joué : il ne peut pas avoir de temps, et Alice doit en avoir un.
    session['temps'] = [962, 1_000, null];
    assert.equal(estSessionChrono(session), false);
    session['temps'] = [null, null, null];
    assert.equal(estSessionChrono(session), false);
  });

  it('refuse un chrono sans heure de départ lisible', () => {
    const session = copie(chronoLance());
    session['etape'] = { phase: 'chrono', depart: 'hier' };
    assert.equal(estSessionChrono(session), false);
    session['etape'] = { phase: 'essai' };
    assert.equal(estSessionChrono(session), false);
  });

  it('refuse une révélation sans la manche jouée, ou une fin avant la dernière manche', () => {
    const revelation = copie(mancheDeLExemple());
    revelation['manchesJouees'] = [];
    assert.equal(estSessionChrono(revelation), false);
    const fin = copie(mancheDeLExemple());
    fin['etape'] = { phase: 'fin' };
    assert.equal(estSessionChrono(fin), false);
  });
});
