import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BRUNO,
  demarrer,
  EMMA,
  horloge,
  jouer,
  passerLaNuit,
  toutLeMondeDesigne,
  toutLeMondeVote,
} from '../session/aides-test';
import { faireConfiance, passerAuVote, poserLaCarte, voirTelegramme } from '../session/session';
import type { SessionFaussaires } from '../session/types';
import { cleDeLEcran } from './ecran';
import { partiePourHistorique } from './historique-partie';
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

  it('raconte tout à la fin', () => {
    const vue = vueDe(jouer([0, BRUNO, EMMA]));
    assert.ok(vue.phase === 'fin');
    assert.equal(vue.vainqueur, 'honnete');
    assert.equal(vue.journees.length, 3);
    assert.equal(vue.honnetes[0].teinte, 'griotte');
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
      faireConfiance(pose, 1, horloge),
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

describe('ce que retient l’historique de la soirée', () => {
  it('garde le camp de chacun et le vainqueur, sans élimination ni point', () => {
    assert.deepEqual(partiePourHistorique(jouer([BRUNO, EMMA])), {
      jeu: 'les-faussaires',
      vainqueur: 'honnete',
      joueurs: ['Alice', 'Bruno', 'Chloé', 'David', 'Emma', 'Fanny'].map((prenom) => ({
        prenom,
        role: prenom === 'Bruno' || prenom === 'Emma' ? 'faussaire' : 'honnete',
        tourElimination: null,
      })),
    });
  });
});
