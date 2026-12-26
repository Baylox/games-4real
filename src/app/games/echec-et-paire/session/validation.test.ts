import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer } from '../domaine/aides-test';
import { apres, auTourDeBruno, commencee, DEBUT, demarrer, LEA, MINUTE, prete } from './aides-test';
import {
  accuser,
  constaterChute,
  declarerFin,
  declarerPrise,
  interrompre,
  mettreEnPause,
  prendreEnMain,
  toucher,
} from './session';
import type { SessionPaire } from './types';
import { estSessionPaire } from './validation';

const AVEC_PENDULE = { avecPendule: true, minutes: [15, 5] } as const;

/** Copie modifiable d'une session, pour l'abîmer. */
const copie = (session: SessionPaire): Record<string, unknown> =>
  JSON.parse(JSON.stringify(session)) as Record<string, unknown>;

describe('estSessionPaire', () => {
  it('accepte une session à chaque étape de la partie, relue telle qu’enregistrée', () => {
    for (const session of [
      demarrer(),
      figer(prendreEnMain(demarrer())),
      prete(),
      commencee(),
      auTourDeBruno(AVEC_PENDULE),
      figer(declarerPrise(commencee(), LEA, 'cavalier', apres(1_000))),
      figer(accuser(commencee(), LEA, 'fou', apres(1_000))),
      figer(mettreEnPause(auTourDeBruno(AVEC_PENDULE), apres(30_000))),
      figer(interrompre(auTourDeBruno(AVEC_PENDULE), DEBUT.murale + 40_000)),
      figer(constaterChute(auTourDeBruno(AVEC_PENDULE), apres(6 * MINUTE))),
      figer(declarerFin(auTourDeBruno(), apres(25_000), { comment: 'mat', gagnant: 1 })),
      figer(declarerFin(commencee(), apres(1_000), { comment: 'nulle' })),
    ]) {
      assert.equal(estSessionPaire(copie(session)), true, JSON.stringify(session.etape));
    }
  });

  it('accepte la partie gagnée par la paire', () => {
    let session = figer(accuser(commencee(), LEA, 'fou', apres(1_000)));
    session = figer(toucher(figer(toucher(session, LEA, apres(2_000))), 1, apres(3_000)));
    session = figer(declarerPrise(session, LEA, 'fou', apres(4_000)));

    assert.equal(estSessionPaire(copie(session)), true);
  });

  it('reprend une partie en cours avec l’option « Touché en silence », après un « Touché » muet', () => {
    const silence = { toucheEnSilence: true };
    const session = figer(declarerPrise(commencee(silence), LEA, 'fou', apres(1_000)));

    assert.equal(session.duel.enSilence, true);
    assert.deepEqual(session.annonce, { effet: 'prise-notee', joueur: LEA });
    assert.equal(estSessionPaire(copie(session)), true);
  });

  it('reprend une partie enregistrée avant l’option : le « Touché » s’annonce comme avant', () => {
    const session = copie(figer(declarerPrise(commencee(), LEA, 'fou', apres(1_000))));
    delete (session['duel'] as Record<string, unknown>)['enSilence'];

    assert.equal(estSessionPaire(session), true);
  });

  it('garde l’accusation du tour, en cours ou en pause, à la relecture', () => {
    const accusee = figer(accuser(commencee(AVEC_PENDULE), LEA, 'fou', apres(1_000)));
    for (const session of [accusee, figer(mettreEnPause(accusee, apres(2_000)))]) {
      const relue = copie(session);
      assert.equal(estSessionPaire(relue), true);
      assert.equal((relue['etape'] as Record<string, unknown>)['accusationFaite'], true);
    }
  });

  it('reprend une partie enregistrée avant la règle d’une action par tour : aucune accusation ce tour-ci', () => {
    for (const session of [
      commencee(),
      figer(mettreEnPause(auTourDeBruno(AVEC_PENDULE), apres(30_000))),
    ]) {
      const ancienne = copie(session);
      delete (ancienne['etape'] as Record<string, unknown>)['accusationFaite'];
      assert.equal(estSessionPaire(ancienne), true);
    }
  });

  it('refuse un tour illisible, ou à la fois une prise et une accusation', () => {
    const debut = { phase: 'tour', joueur: 0, debut: DEBUT };
    const pause = { phase: 'pause', joueur: 0, apresRechargement: false };
    for (const etape of [
      { ...debut, priseDeclaree: false, accusationFaite: 'oui' },
      { ...pause, priseDeclaree: false, accusationFaite: 1 },
      { ...debut, priseDeclaree: true, accusationFaite: true },
      { ...pause, priseDeclaree: true, accusationFaite: true },
    ]) {
      assert.equal(estSessionPaire({ ...copie(commencee()), etape }), false, JSON.stringify(etape));
    }
  });

  it('refuse ce qui n’est pas une session', () => {
    for (const valeur of [null, undefined, 42, 'session', [], {}]) {
      assert.equal(estSessionPaire(valeur), false, String(valeur));
    }
  });

  it('refuse une autre version ou une configuration invalide', () => {
    assert.equal(estSessionPaire({ ...copie(demarrer()), version: 2 }), false);
    const session = copie(demarrer());
    session['configuration'] = { ...(session['configuration'] as object), avecPendule: 'oui' };
    assert.equal(estSessionPaire(session), false);
    session['configuration'] = {
      ...(session['configuration'] as object),
      avecPendule: false,
      toucheEnSilence: 1,
    };
    assert.equal(estSessionPaire(session), false);
  });

  it('refuse des paires, des prises ou des accusations illisibles', () => {
    for (const duel of [
      { paires: ['tour', 'dame'] },
      { paires: ['tour'] },
      {
        prises: [
          { tour: 3, fou: 0, cavalier: 0 },
          { tour: 0, fou: 0, cavalier: 0 },
        ],
      },
      {
        prises: [
          { tour: 0, fou: 0 },
          { tour: 0, fou: 0, cavalier: 0 },
        ],
      },
      { accusations: [1, -1] },
      { accusations: [3, 1] },
      { accusations: [2, 1] },
      { fragiles: [false, 'oui'] },
      { devinees: [false] },
      { enSilence: 'oui' },
    ]) {
      const session = copie(commencee());
      session['duel'] = { ...(session['duel'] as object), ...duel };
      assert.equal(estSessionPaire(session), false, JSON.stringify(duel));
    }
  });

  it('refuse une annonce, des temps ou une étape abîmés', () => {
    for (const abime of [
      { annonce: { effet: 'bravo', joueur: 0 } },
      { annonce: { effet: 'rate', joueur: 2 } },
      { restants: [1_000, -1] },
      { etape: { phase: 'decouverte', joueur: 0 } },
      { etape: { phase: 'tour', joueur: 0, debut: { murale: 'hier', monotone: 1 } } },
      { etape: { phase: 'pause', joueur: 1 } },
      { etape: { phase: 'tour', joueur: 0, debut: DEBUT } },
      { etape: { phase: 'pause', joueur: 1, apresRechargement: false } },
      { etape: { phase: 'fin', issue: { comment: 'paire' } } },
      { etape: { phase: 'fin', issue: { comment: 'pat', gagnant: 0 } } },
      { etape: { phase: 'revanche' } },
    ]) {
      assert.equal(
        estSessionPaire({ ...copie(commencee()), ...abime }),
        false,
        JSON.stringify(abime),
      );
    }
  });

  it('reprend une partie enregistrée juste après une fausse accusation', () => {
    const session = figer(accuser(commencee(), LEA, 'cavalier', apres(1_000)));

    assert.deepEqual(session.annonce, { effet: 'fausse-accusation', joueur: LEA });
    assert.equal(estSessionPaire(copie(session)), true);
  });

  it('refuse une étape valide dont un seul champ est abîmé', () => {
    const decouverte = figer(prendreEnMain(demarrer()));
    const pause = figer(mettreEnPause(auTourDeBruno(AVEC_PENDULE), apres(30_000)));
    const cas: [string, SessionPaire, string, unknown][] = [
      ['decouverte', decouverte, 'joueur', 2],
      ['decouverte', decouverte, 'joueur', null],
      ['decouverte', decouverte, 'enMain', 'oui'],
      ['tour', commencee(), 'joueur', 2],
      ['tour', commencee(), 'joueur', null],
      ['tour', commencee(), 'debut', undefined],
      ['tour', commencee(), 'debut', {}],
      ['tour', commencee(), 'debut', { murale: DEBUT.murale, monotone: 'x' }],
      ['tour', commencee(), 'debut', { murale: 'hier', monotone: DEBUT.monotone }],
      ['pause', pause, 'joueur', 2],
      ['pause', pause, 'joueur', null],
      ['pause', pause, 'apresRechargement', undefined],
    ];
    for (const [phase, session, champ, valeur] of cas) {
      const relue = copie(session);
      const etape = relue['etape'] as Record<string, unknown>;
      assert.equal(etape['phase'], phase);
      assert.equal(estSessionPaire(relue), true, `${phase} valide`);
      etape[champ] = valeur;
      assert.equal(estSessionPaire(relue), false, `${phase}.${champ} = ${String(valeur)}`);
    }
  });

  it('refuse des prises ou des accusations non entières ou négatives, accepte le maximum', () => {
    const avec = (duel: Record<string, unknown>) => {
      const session = copie(commencee());
      session['duel'] = { ...(session['duel'] as object), ...duel };
      return estSessionPaire(session);
    };
    const prises = (fou: number) => [
      { tour: 0, fou, cavalier: 0 },
      { tour: 0, fou: 0, cavalier: 0 },
    ];
    assert.equal(avec({ accusations: [0.5, 1] }), false);
    assert.equal(avec({ prises: prises(0.5) }), false);
    assert.equal(avec({ prises: prises(-1) }), false);
    assert.equal(avec({ prises: prises(2) }), true);
    assert.equal(avec({ prises: prises(3) }), false);
  });
});
