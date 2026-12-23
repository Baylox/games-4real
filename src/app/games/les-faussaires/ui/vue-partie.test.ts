import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BRUNO,
  confier,
  demarrer,
  demarrerA5,
  EMMA,
  horloge,
  jouer,
  jouerA4,
  jusquAuSecondDebatA4,
  passerLaNuit,
  toutLeMondeDesigne,
  toutLeMondeVote,
} from '../session/aides-test';
import { faireConfiance, passerAuVote, poserLaCarte, voirTelegramme } from '../session/session';
import type { SessionFaussaires } from '../session/types';
import { cleDeLEcran } from './ecran';
import { vueDeLaPartie } from './vue-partie';

const vueDe = (session: SessionFaussaires) =>
  vueDeLaPartie(session, (prenom) => (prenom === 'Alice' ? 'griotte' : 'or'));
const cle = (session: SessionFaussaires): string => cleDeLEcran(vueDe(session));

describe('la vue donnée aux écrans', () => {
  it('habille chaque joueur de sa couleur', () => {
    const vue = vueDe(passerAuVote(passerLaNuit()));
    assert.ok(vue.phase === 'vote');
    assert.equal(vue.votant.teinte, 'griotte');
    assert.equal(vue.suspects[0].teinte, 'or');
  });

  it('ne contient avant la révélation ni les faussaires, ni les faux, ni les votes', () => {
    const debat = passerLaNuit();
    for (const session of [demarrer(), debat, passerAuVote(debat), toutLeMondeVote(debat, BRUNO)]) {
      const texte = JSON.stringify(vueDe(session));
      for (const secret of ['truque', '"par"', 'faussaires', 'confiances', '"votes"']) {
        assert.ok(!texte.includes(secret), `${session.etape.phase} : ${secret}`);
      }
    }
  });

  it('au moment de dire à qui l’on se fie, ne contient plus ni camp ni télégramme', () => {
    const vue = vueDe(poserLaCarte(voirTelegramme(demarrer()), horloge));
    assert.equal(vue.phase, 'confiance');
    assert.deepEqual(Object.keys(vue).sort(), ['autres', 'dernier', 'joueur', 'numero', 'phase']);
  });

  it('à la confirmation, ne contient que l’effet du choix, jamais le télégramme', () => {
    const vue = vueDe(
      faireConfiance(poserLaCarte(voirTelegramme(demarrer()), horloge), 2, () => 0),
    );
    assert.equal(vue.phase, 'confirmation');
    assert.deepEqual(Object.keys(vue).sort(), [
      'complice',
      'dernier',
      'format',
      'joueur',
      'numero',
      'phase',
      'victime',
      'vu',
    ]);
  });

  it('raconte tout à la fin', () => {
    const vue = vueDe(jouer([0, BRUNO, EMMA]));
    assert.ok(vue.phase === 'fin');
    assert.equal(vue.vainqueur, 'honnete');
    assert.equal(vue.journees.length, 3);
    assert.equal(vue.honnetes[0].teinte, 'griotte');
  });
});

describe('la vue d’une petite table', () => {
  it('donne aux écrans le format de la partie', () => {
    const debat = vueDe(jusquAuSecondDebatA4());
    assert.ok(debat.phase === 'debat');
    assert.equal(debat.format.nombreDeFaussaires, 1);
    assert.equal(debat.suite, 'vote');
  });

  it('au vote au doigt, propose les suspects avec leur couleur et nomme qui tranche, sans secret', () => {
    const session = passerAuVote(passerLaNuit({ ...demarrerA5(), premierAParler: 2 }));
    const vue = vueDe(session);
    assert.ok(vue.phase === 'designation');
    assert.equal(vue.suspects.length, 5);
    assert.equal(vue.suspects[0].teinte, 'griotte');
    assert.equal(vue.arbitre, 'Chloé');
    assert.equal(vue.remplacant, 'David');
    assert.deepEqual(vue.demasques, []);
    assert.doesNotMatch(JSON.stringify(vue), /truque|faussaires|"par"/);
    assert.equal(cle(session), 'designation:1');
  });

  it('à 4, raconte tout à la fin', () => {
    const vue = vueDe(jouerA4(0));
    assert.ok(vue.phase === 'fin');
    assert.equal(vue.vainqueur, 'faussaire');
    assert.equal(vue.format.nombreDeFaussaires, 1);
    assert.equal(vue.journees.length, 2);
  });
});

describe('la clé de l’écran', () => {
  it('change à chaque écran, pas quand on lit son télégramme', () => {
    const debut = demarrer();
    const lu = voirTelegramme(debut);
    assert.equal(cle(debut), cle(lu));

    const pose = poserLaCarte(lu, horloge);
    const debat = passerLaNuit(debut);
    const cles = [
      debut,
      pose,
      faireConfiance(pose, 1, () => 0),
      confier(pose, 1),
      debat,
      passerAuVote(debat),
      toutLeMondeVote(debat, 0),
      toutLeMondeDesigne(debat, 0),
      jouer([0]),
      jouer([0, 2]),
    ].map(cle);
    assert.equal(new Set(cles).size, cles.length);
  });
});
