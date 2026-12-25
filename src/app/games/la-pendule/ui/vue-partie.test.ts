import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  bilanDesParis,
  ouvrirLesParis,
  placerUnPari,
  repondreSurLaDame,
} from '../../../shared/paris/paris';
import type { Teinte } from '../../../shared/ui/teintes';
import { figer } from '../domaine/aides-test';
import { apres, auTourDeBruno, commencee, DEBUT, demarrer, MINUTE } from '../session/aides-test';
import { constaterChute, declarerFin, interrompre, mettreEnPause } from '../session/session';
import { vueDeLaPartie } from './vue-partie';

const teinteDe = (prenom: string): Teinte => (prenom === 'Léa' ? 'sapin' : 'or');

describe('vueDeLaPartie', () => {
  it('avant « Commencer » : les deux temps, les blancs au trait', () => {
    assert.deepEqual(vueDeLaPartie(demarrer(), DEBUT, teinteDe), {
      phase: 'pendule',
      etat: 'pret',
      apresRechargement: false,
      moities: [
        {
          id: 0,
          prenom: 'Léa',
          teinte: 'sapin',
          camp: 'blancs',
          affichage: '15:00',
          alerte: false,
          auTrait: true,
        },
        {
          id: 1,
          prenom: 'Bruno',
          teinte: 'or',
          camp: 'noirs',
          affichage: '5:00',
          alerte: false,
          auTrait: false,
        },
      ],
    });
  });

  it('pendant le tour de Bruno : son temps s’écoule, en rouge sous 10 secondes', () => {
    const session = auTourDeBruno();
    const vue = vueDeLaPartie(session, apres(20_000 + 5 * MINUTE - 9_500), teinteDe);

    assert.equal(vue.phase, 'pendule');
    assert.ok(vue.phase === 'pendule');
    assert.equal(vue.etat, 'tour');
    assert.deepEqual(
      vue.moities.map(({ affichage, alerte, auTrait }) => ({ affichage, alerte, auTrait })),
      [
        { affichage: '14:40', alerte: false, auTrait: false },
        { affichage: '9,5', alerte: true, auTrait: true },
      ],
    );
  });

  it('en pause, et le dit après un rechargement', () => {
    const enPause = vueDeLaPartie(
      figer(mettreEnPause(auTourDeBruno(), apres(30_000))),
      DEBUT,
      teinteDe,
    );
    assert.ok(enPause.phase === 'pendule');
    assert.equal(enPause.etat, 'pause');
    assert.equal(enPause.apresRechargement, false);
    assert.equal(enPause.moities[1].auTrait, true);

    const recharge = vueDeLaPartie(
      figer(interrompre(auTourDeBruno(), DEBUT.murale + 40_000)),
      DEBUT,
      teinteDe,
    );
    assert.ok(recharge.phase === 'pendule');
    assert.equal(recharge.apresRechargement, true);
  });

  it('à la fin : comment elle s’est finie, le vainqueur et les temps restants', () => {
    const session = figer(constaterChute(auTourDeBruno(), apres(6 * MINUTE)));

    assert.deepEqual(vueDeLaPartie(session, apres(7 * MINUTE), teinteDe), {
      phase: 'fin',
      comment: 'temps',
      gagnant: 'Léa',
      perdant: 'Bruno',
      joueurs: [
        { id: 0, prenom: 'Léa', teinte: 'sapin', camp: 'blancs', affichage: '14:40' },
        { id: 1, prenom: 'Bruno', teinte: 'or', camp: 'noirs', affichage: '0,0' },
      ],
    });
  });

  it('une nulle n’a ni vainqueur ni perdant', () => {
    const vue = vueDeLaPartie(
      figer(declarerFin(commencee(), apres(1_000), { comment: 'nulle' })),
      DEBUT,
      teinteDe,
    );
    assert.ok(vue.phase === 'fin');
    assert.equal(vue.gagnant, null);
    assert.equal(vue.perdant, null);
  });

  it('avec « Armageddon », la nulle fait gagner Bruno, et le pari sur lui est juste', () => {
    const vue = vueDeLaPartie(
      figer(declarerFin(commencee({ armageddon: true }), apres(1_000), { comment: 'nulle' })),
      DEBUT,
      teinteDe,
    );
    assert.ok(vue.phase === 'fin');
    assert.equal(vue.gagnant, 'Bruno');

    const ouverts = ouvrirLesParis(
      ['Léa', 'Bruno', 'Chloé'],
      ['Léa', 'Bruno'],
      ['mat', 'temps', 'nulle'],
    );
    assert.ok(ouverts !== null);
    const table = repondreSurLaDame(
      placerUnPari(ouverts, { vainqueur: 1, dame: 'personne', fin: 'nulle' }),
      'personne',
    );
    const bilan = bilanDesParis(table, vue.gagnant, vue.comment);

    assert.deepEqual(bilan?.parieurs[0]?.verdicts, [
      { question: 'vainqueur', choix: 'Bruno', verdict: 'juste' },
      { question: 'dame', choix: 'personne', verdict: 'juste' },
      { question: 'fin', choix: 'nulle', verdict: 'juste' },
    ]);
    assert.deepEqual(bilan?.meilleurs, ['Chloé']);
  });
});
