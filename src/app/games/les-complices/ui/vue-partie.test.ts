import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ancienDebat,
  demarrer,
  FAUSSE,
  jouer,
  JUSTE,
  lireLesCartes,
  passerAuDebat,
  passerAuPremierDebat,
  passerAuVote,
  toutLeMondeVote,
} from '../session/aides-test';
import {
  choisirLaCarteARelire,
  passerLaCarte,
  relireUneCarte,
  voirLaCarte,
  voter,
} from '../session/session';
import type { SessionComplices } from '../session/types';
import { cleDeLEcran } from './ecran';
import { vueDeLaPartie } from './vue-partie';

const vue = (session: SessionComplices) => vueDeLaPartie(session, () => 'or');
const VOTES = [FAUSSE, JUSTE, FAUSSE, FAUSSE, JUSTE];

describe('ce que les écrans des Complices reçoivent', () => {
  it('la carte de celui qui tient le téléphone, et aucune autre', () => {
    const chezBruno = passerLaCarte(voirLaCarte(demarrer()));
    assert.deepEqual(vue(chezBruno), {
      phase: 'cartes',
      joueur: { id: 1, prenom: 'Bruno', teinte: 'or' },
      complice: true,
      alibi: 'au casino',
      vu: false,
      dernier: false,
    });
  });

  it('avant la fin, ni alibi, ni camp, ni vote dès que la table parle', () => {
    for (const session of [
      lireLesCartes(),
      passerAuDebat(),
      passerAuPremierDebat(),
      relireUneCarte(passerAuDebat()),
      passerAuVote(),
      voter(passerAuVote(), JUSTE),
      toutLeMondeVote(VOTES),
    ]) {
      const texte = JSON.stringify(vue(session));
      for (const secret of ['au casino', 'au zoo', 'complice', 'touches', 'votes']) {
        assert.equal(texte.includes(secret), false, `${session.etape.phase} : ${secret}`);
      }
    }
  });

  it('la carte relue, seule', () => {
    const texte = JSON.stringify(vue(choisirLaCarteARelire(relireUneCarte(lireLesCartes()), 0)));
    assert.ok(texte.includes('au zoo'));
    assert.equal(texte.includes('au casino'), false);
  });

  it('toute l’histoire à la fin', () => {
    const fin = vue(jouer(VOTES));
    assert.equal(fin.phase, 'fin');
    assert.ok(JSON.stringify(fin).includes('au casino'));
  });
});

describe('la discussion', () => {
  it('dit s’il reste un mot à demander', () => {
    assert.deepEqual(vue(passerAuPremierDebat()), { phase: 'debat', resteUnMot: true });
    assert.deepEqual(vue(passerAuDebat()), { phase: 'debat', resteUnMot: false });
    assert.deepEqual(vue(ancienDebat()), { phase: 'debat', resteUnMot: false });
  });
});

describe('la clé de l’écran', () => {
  it('change à chaque écran, pas quand on lit sa carte', () => {
    const debut = demarrer();
    assert.equal(cleDeLEcran(vue(debut)), cleDeLEcran(vue(voirLaCarte(debut))));
    const question = lireLesCartes();
    const relecture = relireUneCarte(question);
    const cles = [
      debut,
      passerLaCarte(voirLaCarte(debut)),
      question,
      relecture,
      choisirLaCarteARelire(relecture, 2),
      passerAuPremierDebat(),
      passerAuDebat(),
      passerAuVote(),
      voter(passerAuVote(), JUSTE),
      toutLeMondeVote(VOTES),
      jouer(VOTES),
    ].map((session) => cleDeLEcran(vue(session)));
    assert.equal(new Set(cles).size, cles.length);
  });
});
