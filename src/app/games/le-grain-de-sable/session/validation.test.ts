import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { PRENOMS } from '../domaine/aides-test';
import {
  auDebat,
  demarrer,
  essayer,
  jouerJusquALaFin,
  jouerLaManche,
  jouerLesEssais,
  lireLesRoles,
} from './aides-test';
import {
  annoncer,
  arreter,
  cEstMoi,
  continuer,
  interrompre,
  partir,
  passerAuVote,
  passerLeTelephone,
  voirEcart,
  voirRole,
  voter,
} from './session';
import type { SessionGrain } from './types';
import { estSessionGrain } from './validation';

const relire = (session: unknown): unknown => JSON.parse(JSON.stringify(session));

const essaiPret = cEstMoi(lireLesRoles());
const chrono = partir(essaiPret, 12.5);
const annonces = jouerLesEssais(lireLesRoles(), [1, 1, 6, 2, 2]);
const deuxPropres = continuer(
  jouerLesEssais(continuer(jouerLesEssais(lireLesRoles(), [0, 0, 0, 0, 0])), [0, 0, 0, 0, 0]),
);

/** Une session à chaque étape qu'un rechargement peut trouver. */
const ETAPES: Readonly<Record<string, SessionGrain>> = {
  'rôle pas encore lu': demarrer(),
  'rôle lu': voirRole(demarrer()),
  passage: lireLesRoles(),
  essai: essaiPret,
  'essai interrompu': interrompre(chrono),
  'chrono avant « Stop »': chrono,
  'chrono après « Stop »': arreter(chrono, 9_000),
  'écart pas encore lu': essayer(lireLesRoles(), 3),
  'écart lu': voirEcart(essayer(lireLesRoles(), 3)),
  'deuxième joueur': passerLeTelephone(voirEcart(essayer(lireLesRoles(), 3))),
  annonces,
  'annonces entamées': annoncer(annonces, 1),
  'annonces toutes données': [1, 1, 1, 2, 2].reduce((s, ecart) => annoncer(s, ecart), annonces),
  bilan: jouerLaManche(lireLesRoles(), [1, 1, 6, 2, 2]),
  'bilan d’une manche propre': jouerLaManche(lireLesRoles(), [0, 0, 0, 0, 0]),
  'deuxième manche': continuer(jouerLaManche(lireLesRoles(), [1, 1, 6, 2, 2])),
  débat: auDebat(),
  vote: passerAuVote(auDebat()),
  'vote entamé': voter(passerAuVote(auDebat()), 1),
  fin: jouerJusquALaFin(),
  'fin sans vote': deuxPropres,
};

describe('estSessionGrain', () => {
  for (const [nom, session] of Object.entries(ETAPES)) {
    it(`reprend une partie enregistrée : ${nom}`, () => {
      assert.equal(estSessionGrain(relire(session)), true);
    });
  }

  it('refuse ce qui n’est pas une session', () => {
    for (const valeur of [null, undefined, 3, 'x', [], {}, { version: 1 }]) {
      assert.equal(estSessionGrain(valeur), false);
    }
  });

  const abimee = (session: SessionGrain, surcharge: Record<string, unknown>): unknown => ({
    ...(relire(session) as object),
    ...surcharge,
  });

  it('refuse une valeur impossible', () => {
    const cas: readonly Record<string, unknown>[] = [
      { version: 2 },
      { configuration: { prenoms: PRENOMS.slice(0, 3) } },
      { configuration: { prenoms: [1, 2, 3, 4, 5] } },
      { saboteur: 5 },
      { saboteur: -1 },
      { questions: ['Une seule'] },
      { questions: null },
      { manche: 0 },
      { manche: 4 },
      { joueur: 5 },
      { ecarts: [0, 0] },
      { ecarts: [7, null, null, null, null] },
      { annonces: [null] },
      { votes: [0] },
      { votes: 'x' },
      { manchesJouees: [{}] },
      { etape: null },
      { etape: { phase: 'ailleurs' } },
      { etape: { phase: 'roles' } },
      { etape: { phase: 'essai' } },
      { etape: { phase: 'chrono', depart: 'x', ecart: null } },
      { etape: { phase: 'chrono', depart: 1, ecart: 9 } },
    ];
    for (const surcharge of cas) {
      assert.equal(
        estSessionGrain(abimee(ETAPES['passage'], surcharge)),
        false,
        JSON.stringify(surcharge),
      );
    }
  });

  it('refuse une étape que rien n’a pu précéder', () => {
    const phases = ['ecart', 'annonces', 'bilan', 'debat', 'vote', 'fin'];
    for (const phase of phases) {
      const etape = { phase, vu: false };
      assert.equal(estSessionGrain(abimee(ETAPES['passage'], { etape })), false, phase);
    }
    assert.equal(estSessionGrain(abimee(ETAPES['vote'], { votes: [1, 2] })), false);
    assert.equal(estSessionGrain(abimee(ETAPES['bilan'], { manchesJouees: [] })), false);
    assert.equal(estSessionGrain(abimee(ETAPES['débat'], { etape: { phase: 'fin' } })), false);
  });
});
