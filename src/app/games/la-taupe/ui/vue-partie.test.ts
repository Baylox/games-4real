import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { TeinteDuPrenom } from '../../../shared/ui/teintes';
import { AVEC_EMMA } from '../domaine/aides-test';
import {
  apres,
  apresCoups,
  apresVotes,
  commencee,
  DEBUT,
  demarrer,
  enJugement,
  MINUTE,
  rolesLus,
} from '../session/aides-test';
import {
  constaterChute,
  declarerFin,
  donnerLaParole,
  interroger,
  passerAuVote,
  reveler,
  toucher,
  voter,
} from '../session/session';
import type { Instant, SessionTaupe } from '../session/types';
import { vueDeLaPartie } from './vue-partie';

const teinteDe: TeinteDuPrenom = () => 'or';
const vue = (session: SessionTaupe, instant: Instant = DEBUT) =>
  vueDeLaPartie(session, instant, teinteDe);

describe('vue de La taupe', () => {
  it('ne donne que le rôle de celui qui tient le téléphone', () => {
    assert.deepEqual(vue(demarrer()), {
      phase: 'roles',
      joueur: { id: 0, prenom: 'Léa', teinte: 'or', taupe: false, vu: false, dernier: false },
    });
  });

  it('ne dit rien de la taupe avant la révélation', () => {
    const jures = { prenoms: AVEC_EMMA };
    const etapes = (taupe: number): readonly SessionTaupe[] => {
      const jugement = enJugement(1, jures, taupe);
      return [
        rolesLus(jures, taupe),
        apresCoups(3, commencee(jures, taupe)),
        interroger(commencee(jures, taupe), DEBUT),
        jugement,
        passerAuVote(jugement, DEBUT.murale + 200_000),
        voter(passerAuVote(jugement, DEBUT.murale + 200_000), 0, DEBUT.murale + 201_000),
        apresVotes(jugement, [0, 2, 2]),
        declarerFin(commencee(jures, taupe), DEBUT, { comment: 'nulle' }),
      ];
    };
    for (const taupe of [1, 2, 3]) {
      assert.deepEqual(
        etapes(taupe).map((session) => vue(session)),
        etapes(0).map((session) => vue(session)),
      );
    }
  });

  it('montre sur chaque moitié qui joue, puis son partenaire', () => {
    const affichee = vue(apresCoups(1), apres(10_000));
    assert.ok(affichee.phase === 'pendule');
    assert.deepEqual(
      affichee.moities.map(({ prenom, camp, auTrait, affichage }) => [
        prenom,
        camp,
        auTrait,
        affichage,
      ]),
      [
        ['Tom', 'blancs', false, '9:50'],
        ['Bruno', 'noirs', true, '10:00'],
      ],
    );
    assert.deepEqual(affichee.partenaires, ['Léa', 'Chloé']);
    assert.deepEqual(
      affichee.camps.map((camp) => camp.prenom),
      ['Léa et Tom', 'Bruno et Chloé'],
    );
    assert.equal(affichee.jures, false, 'pas de juré à quatre');
  });

  it('commence par le premier blanc', () => {
    const affichee = vue(rolesLus());
    assert.ok(affichee.phase === 'pendule');
    assert.equal(affichee.etat, 'pret');
    assert.deepEqual(
      affichee.moities.map(({ prenom, auTrait }) => [prenom, auTrait]),
      [
        ['Léa', true],
        ['Bruno', false],
      ],
    );
  });

  it('propose d’interroger tant qu’il reste une question à un juré', () => {
    const session = commencee({ prenoms: AVEC_EMMA });
    const premiere = vue(session);
    assert.equal(premiere.phase === 'pendule' && premiere.jures, true);
    const epuisee = vue({ ...session, questions: [2] });
    assert.equal(epuisee.phase === 'pendule' && epuisee.jures, false);
  });

  it('liste les jurés et leurs questions restantes, puis celui qui a la parole', () => {
    const attente = interroger(commencee({ prenoms: AVEC_EMMA }), DEBUT);
    assert.deepEqual(vue(attente), {
      phase: 'question',
      orateur: null,
      auTrait: 'Léa',
      jures: [{ id: 4, prenom: 'Emma', teinte: 'or', restantes: 2 }],
    });
    const parole = vue(donnerLaParole(attente, 4));
    assert.equal(parole.phase === 'question' && parole.orateur, 'Emma');
  });

  it('donne à chaque battu son propre temps, blancs comme noirs', () => {
    // Léa 5 s, Bruno 25 s, Tom 12 s, Chloé 40 s : chaque place a un temps différent.
    // La fin est déclarée à l’instant du dernier coup : Léa, au trait, n’a rien repris.
    let session = commencee();
    let ecoule = 0;
    for (const [coup, duree] of [5_000, 25_000, 12_000, 40_000].entries()) {
      ecoule += duree;
      session = toucher(session, coup % 2 === 0 ? 0 : 1, apres(ecoule));
    }
    const tempsDesBattus = (gagnant: 0 | 1): string[][] => {
      const affichee = vue(
        declarerFin(session, apres(ecoule), { comment: 'mat', gagnant }),
        apres(ecoule + 1_000),
      );
      assert.ok(affichee.phase === 'jugement');
      return affichee.battus.map(({ prenom, temps }) => [prenom, temps]);
    };
    assert.deepEqual(tempsDesBattus(1), [
      ['Léa', '0:05'],
      ['Tom', '0:12'],
    ]);
    assert.deepEqual(tempsDesBattus(0), [
      ['Bruno', '0:25'],
      ['Chloé', '0:40'],
    ]);
  });

  it('présente les battus, leur temps, les votants et le temps du débat', () => {
    const jugement = declarerFin(apresCoups(3, commencee({ prenoms: AVEC_EMMA })), apres(40_000), {
      comment: 'mat',
      gagnant: 1,
    });
    const affichee = vue(jugement, apres(40_000 + 30_500));
    assert.ok(affichee.phase === 'jugement');
    assert.deepEqual(
      affichee.battus.map(({ prenom, temps }) => [prenom, temps]),
      [
        ['Léa', '0:10'],
        ['Tom', '0:10'],
      ],
    );
    assert.deepEqual(affichee.votants, ['Bruno', 'Chloé', 'Emma']);
    assert.equal(affichee.debat, '1:30');
    assert.equal(affichee.annulable, true);
    const longtempsApres = vue(jugement, apres(10 * MINUTE));
    assert.equal(longtempsApres.phase === 'jugement' && longtempsApres.debat, null);
    const chute = vue(constaterChute(commencee(), apres(10 * MINUTE)));
    assert.equal(chute.phase === 'jugement' && chute.annulable, false);
  });

  it('fait voter chacun à son tour, sans montrer les votes déjà faits', () => {
    const vote = passerAuVote(enJugement(), DEBUT.murale + 200_000);
    assert.deepEqual(vue(voter(vote, 0, DEBUT.murale + 201_000)), {
      phase: 'vote',
      votant: { id: 3, prenom: 'Chloé', teinte: 'or' },
      suspects: [
        { id: 0, prenom: 'Léa', teinte: 'or' },
        { id: 2, prenom: 'Tom', teinte: 'or' },
      ],
    });
  });

  it('révèle à la fin la taupe, les gagnants et les votes', () => {
    const fin = reveler(
      apresVotes(enJugement(1, { prenoms: AVEC_EMMA }), [2, 0, 0]),
      DEBUT.murale + 300_000,
    );
    const affichee = vue(fin);
    assert.ok(affichee.phase === 'fin');
    assert.equal(affichee.sort, 'echappee');
    assert.equal(affichee.taupe, 'Tom');
    assert.equal(affichee.partenaire, 'Léa');
    assert.equal(affichee.voix, 1);
    assert.equal(affichee.votants, 3);
    assert.deepEqual(affichee.vainqueursAuxEchecs, ['Bruno', 'Chloé']);
    assert.deepEqual(
      affichee.joueurs.map(({ prenom, role, vote, gagne }) => [prenom, role, vote, gagne]),
      [
        ['Léa', 'blancs', null, false],
        ['Bruno', 'noirs', 'Tom', false],
        ['Tom', 'taupe', null, true],
        ['Chloé', 'noirs', 'Léa', false],
        ['Emma', 'jure', 'Léa', false],
      ],
    );
  });
});
