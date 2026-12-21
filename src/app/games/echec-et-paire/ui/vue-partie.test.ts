import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer } from '../domaine/aides-test';
import {
  apres,
  auTourDeBruno,
  commencee,
  DEBUT,
  demarrer,
  fragileAuTourDeLea,
  LEA,
  MINUTE,
  PAPI,
  prete,
} from '../session/aides-test';
import {
  accuser,
  declarerFin,
  declarerPrise,
  mettreEnPause,
  prendreEnMain,
  toucher,
} from '../session/session';
import type { SessionPaire } from '../session/types';
import { vueDeLaPartie, type VuePartie } from './vue-partie';

const NBSP = ' ';
const AVEC_PENDULE = { avecPendule: true, minutes: [15, 5] } as const;

const vue = (session: SessionPaire, instant = apres(1_000)): VuePartie =>
  vueDeLaPartie(session, instant, (prenom) => (prenom === 'Léa' ? 'or' : 'sapin'));

function pendule(session: SessionPaire, instant = apres(1_000)) {
  const resultat = vue(session, instant);
  assert.equal(resultat.phase, 'pendule');
  return resultat;
}

describe('vueDeLaPartie', () => {
  describe('la découverte des paires', () => {
    it('fait passer le téléphone, sans rien dire de la paire', () => {
      assert.deepEqual(vue(demarrer()), {
        phase: 'decouverte',
        id: LEA,
        prenom: 'Léa',
        teinte: 'or',
        enMain: false,
        paire: null,
      });
    });

    it('donne sa paire au seul joueur qui tient le téléphone', () => {
      assert.deepEqual(vue(figer(prendreEnMain(demarrer()))), {
        phase: 'decouverte',
        id: LEA,
        prenom: 'Léa',
        teinte: 'or',
        enMain: true,
        paire: 'tour',
      });
    });
  });

  describe('la pendule', () => {
    it('avant « Commencer » : les deux moitiés, sans temps ni actions, paires secrètes', () => {
      const resultat = pendule(prete());

      assert.equal(resultat.etat, 'pret');
      assert.equal(resultat.avecPendule, false);
      assert.deepEqual(
        resultat.moities.map(({ prenom, camp, auTrait }) => ({ prenom, camp, auTrait })),
        [
          { prenom: 'Léa', camp: 'blancs', auTrait: true },
          { prenom: 'Bruno', camp: 'noirs', auTrait: false },
        ],
      );
      assert.deepEqual(resultat.cotes, [
        { id: LEA, etat: 'Paire secrète', actions: null },
        { id: PAPI, etat: 'Paire secrète', actions: null },
      ]);
      assert.equal(resultat.annonce, null);
    });

    it('ne propose « J’ai pris… » et « J’accuse » qu’au joueur au trait, pendant son tour', () => {
      const resultat = pendule(auTourDeBruno());

      assert.equal(resultat.cotes[LEA].actions, null);
      assert.deepEqual(resultat.cotes[PAPI].actions, {
        prises: [
          { piece: 'tour', possible: true },
          { piece: 'fou', possible: true },
          { piece: 'cavalier', possible: true },
        ],
        prendrePossible: true,
        accusations: 1,
        accuserPossible: true,
      });

      const enPause = pendule(figer(mettreEnPause(auTourDeBruno(AVEC_PENDULE), apres(30_000))));
      assert.equal(enPause.cotes[PAPI].actions, null);
    });

    it('montre les temps avec la pendule', () => {
      const resultat = pendule(auTourDeBruno(AVEC_PENDULE), apres(30_000));

      assert.equal(resultat.avecPendule, true);
      assert.deepEqual(
        resultat.moities.map((moitie) => moitie.affichage),
        ['14:40', '4:50'],
      );
    });

    it('annonce sur les deux moitiés, et grise « J’accuse » sans accusation', () => {
      const session = figer(accuser(commencee(), LEA, 'cavalier', apres(1_000)));
      const resultat = pendule(session);

      assert.equal(resultat.annonce, `Accusation fausse${NBSP}: la paire de Léa devient fragile`);
      assert.equal(resultat.cotes[LEA].etat, 'Paire fragile');
      assert.equal(resultat.cotes[PAPI].etat, 'Paire secrète');
      assert.equal(resultat.cotes[LEA].actions?.accusations, 0);
      assert.equal(resultat.cotes[LEA].actions?.accuserPossible, false);
    });

    it('nomme une paire touchée, connue de tous, et grise alors « J’accuse »', () => {
      const session = figer(declarerPrise(commencee(), LEA, 'fou', apres(1_000)));
      const resultat = pendule(session);

      assert.equal(resultat.annonce, `Touché, Léa${NBSP}: plus qu’une`);
      assert.equal(resultat.cotes[PAPI].etat, `Touché${NBSP}: les fous`);
      assert.equal(resultat.cotes[LEA].etat, 'Paire secrète');
      assert.equal(resultat.cotes[LEA].actions?.accuserPossible, false);
      assert.deepEqual(resultat.cotes[LEA].actions?.prises[1], { piece: 'fou', possible: true });
    });

    it('grise « J’ai pris… » après la prise du tour, et chaque pièce après deux prises', () => {
      let instant = 1_000;
      const plusTard = () => apres((instant += 1_000));
      let session = figer(declarerPrise(commencee(), LEA, 'cavalier', plusTard()));
      assert.equal(pendule(session).cotes[LEA].actions?.prendrePossible, false);

      session = figer(toucher(figer(toucher(session, LEA, plusTard())), PAPI, plusTard()));
      assert.equal(pendule(session).cotes[LEA].actions?.prendrePossible, true);
      session = figer(declarerPrise(session, LEA, 'cavalier', plusTard()));
      session = figer(toucher(figer(toucher(session, LEA, plusTard())), PAPI, plusTard()));

      assert.deepEqual(pendule(session).cotes[LEA].actions?.prises[2], {
        piece: 'cavalier',
        possible: false,
      });
    });

    it('une prise ou une accusation par tour : l’une grise l’autre jusqu’au tour suivant', () => {
      const apresPrise = figer(declarerPrise(commencee(), LEA, 'cavalier', apres(1_000)));
      assert.equal(pendule(apresPrise).cotes[LEA].actions?.accuserPossible, false);

      const apresAccusation = figer(accuser(commencee(), LEA, 'fou', apres(1_000)));
      assert.equal(pendule(apresAccusation).cotes[LEA].actions?.prendrePossible, false);

      const tourSuivant = figer(toucher(apresPrise, LEA, apres(2_000)));
      assert.equal(pendule(tourSuivant, apres(3_000)).cotes[PAPI].actions?.prendrePossible, true);
      assert.equal(pendule(tourSuivant, apres(3_000)).cotes[PAPI].actions?.accuserPossible, true);
    });

    it('grise « J’accuse » quand sa propre paire n’est plus intacte', () => {
      let session = figer(declarerPrise(auTourDeBruno(), PAPI, 'tour', apres(21_000)));
      session = figer(toucher(session, PAPI, apres(22_000)));

      assert.equal(pendule(session).cotes[LEA].actions?.accusations, 1);
      assert.equal(pendule(session).cotes[LEA].actions?.accuserPossible, false);
    });

    it('ne nomme jamais une paire encore secrète, même fragile après une accusation juste', () => {
      const session = figer(accuser(commencee(), LEA, 'fou', apres(1_000)));
      const { moities, cotes, annonce } = pendule(session);
      // Les boutons de « J’ai pris… » nomment toutes les pièces : tout le reste se tait.
      const texte = JSON.stringify({ moities, annonce, etats: cotes.map((cote) => cote.etat) });

      assert.equal(cotes[PAPI].etat, 'Paire fragile');
      assert.doesNotMatch(texte, /tour|fou|cavalier/i);
    });
  });

  describe('l’option « Touché en silence »', () => {
    const SILENCE = { toucheEnSilence: true } as const;

    it('montre la même annonce et le même état pour une prise ratée et une première pièce de la paire', () => {
      const ratee = pendule(
        figer(declarerPrise(commencee(SILENCE), LEA, 'cavalier', apres(1_000))),
      );
      const touchee = pendule(figer(declarerPrise(commencee(SILENCE), LEA, 'fou', apres(1_000))));

      assert.equal(ratee.annonce, 'Prise notée, Léa');
      assert.equal(touchee.annonce, 'Prise notée, Léa');
      assert.deepEqual(touchee.cotes, ratee.cotes);
      assert.equal(touchee.cotes[PAPI].etat, 'Paire secrète');
      // Au tour suivant de Léa, « J’accuse » reste possible : rien ne trahit le « Touché ».
      const passer = (session: SessionPaire) =>
        figer(toucher(figer(toucher(session, LEA, apres(2_000))), PAPI, apres(3_000)));
      const plusTard = pendule(
        passer(figer(declarerPrise(commencee(SILENCE), LEA, 'fou', apres(1_000)))),
        apres(4_000),
      );
      assert.equal(plusTard.cotes[LEA].actions?.accuserPossible, true);
    });

    it('laisse « J’accuse » au joueur touché, et dit « Paire fragile » après une fausse accusation', () => {
      let session = figer(declarerPrise(auTourDeBruno(SILENCE), PAPI, 'tour', apres(21_000)));
      session = figer(toucher(session, PAPI, apres(22_000)));
      assert.equal(pendule(session).cotes[LEA].etat, 'Paire secrète');
      assert.equal(pendule(session).cotes[LEA].actions?.accuserPossible, true);

      session = figer(accuser(session, LEA, 'cavalier', apres(23_000)));
      assert.equal(pendule(session).cotes[LEA].etat, 'Paire fragile');
    });
  });

  describe('la fin', () => {
    it('révèle les deux paires, le vainqueur et ses points', () => {
      const session = figer(
        declarerPrise(fragileAuTourDeLea(AVEC_PENDULE), LEA, 'fou', apres(4_000)),
      );

      assert.deepEqual(vue(session), {
        phase: 'fin',
        comment: 'paire',
        gagnant: 'Léa',
        perdant: 'Bruno',
        avecPendule: true,
        joueurs: [
          {
            id: LEA,
            prenom: 'Léa',
            teinte: 'or',
            camp: 'blancs',
            paire: 'Les tours',
            affichage: '14:57',
            points: 3,
          },
          {
            id: PAPI,
            prenom: 'Bruno',
            teinte: 'sapin',
            camp: 'noirs',
            paire: 'Les fous',
            affichage: '4:59',
            points: 0,
          },
        ],
      });
    });

    it('une nulle : ni vainqueur, ni perdant', () => {
      const resultat = vue(figer(declarerFin(commencee(), apres(MINUTE), { comment: 'nulle' })));

      assert.equal(resultat.phase, 'fin');
      assert.equal(resultat.phase === 'fin' && resultat.gagnant, null);
      assert.equal(resultat.phase === 'fin' && resultat.perdant, null);
    });
  });

  it('se lit à l’instant donné', () => {
    assert.equal(pendule(commencee(AVEC_PENDULE), DEBUT).moities[0].affichage, '15:00');
  });
});
