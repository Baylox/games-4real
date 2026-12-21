import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validerConfiguration } from './configuration';
import { aLeMotDesCivils } from './enqueteur';
import { creerPartie } from './partie';
import { calculerPoints } from './points';
import {
  configuration,
  construirePartie,
  DONNEES,
  erreurDeCode,
  jouerAuHasard,
  pourChaqueGraine,
  prenoms,
} from './aides-test';
import type { Configuration } from './types';

const AVEC_ENQUETEUR = { enqueteur: true, voteSecret: true } as const;

const CONFIGURATIONS: readonly Partial<Configuration>[] = [
  { prenoms: prenoms(5), ...AVEC_ENQUETEUR },
  { prenoms: prenoms(6), dindon: true, ...AVEC_ENQUETEUR },
  { prenoms: prenoms(6), inseparables: true, ...AVEC_ENQUETEUR },
  { prenoms: prenoms(9), nombreIntrus: 2, joueurSansMot: true, dindon: true, inseparables: true, ...AVEC_ENQUETEUR },
];

describe('enquêteur', () => {
  it('se joue à partir de 5 joueurs', () => {
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: prenoms(4), ...AVEC_ENQUETEUR }), DONNEES),
      erreurDeCode('ENQUETEUR_INTERDIT'),
    );
    assert.doesNotThrow(() => validerConfiguration(configuration({ prenoms: prenoms(5), ...AVEC_ENQUETEUR }), DONNEES));
  });

  it('ne se joue qu’avec le vote secret, seul moment où chacun tient le téléphone seul', () => {
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: prenoms(5), enqueteur: true }), DONNEES),
      erreurDeCode('ENQUETEUR_SANS_VOTE_SECRET'),
    );
  });

  it('est un seul civil ordinaire, ni dindon ni inséparable, qui garde le mot des civils', () => {
    for (const surcharge of CONFIGURATIONS) {
      pourChaqueGraine((alea) => {
        const partie = creerPartie(configuration(surcharge), DONNEES, [], alea);
        const enqueteurs = partie.joueurs.filter((joueur) => joueur.enqueteur === true);
        assert.equal(enqueteurs.length, 1);
        assert.equal(enqueteurs[0].role, 'civil');
        assert.equal(enqueteurs[0].inseparable, undefined);
        assert.equal(enqueteurs[0].mot, partie.paire.motCivil);
      });
    }
  });

  it('n’existe pas sans l’option, et ne change pas le tirage des parties sans lui', () => {
    pourChaqueGraine((alea, graine) => {
      const partie = creerPartie(configuration({ prenoms: prenoms(6), inseparables: true }), DONNEES, [], alea);
      assert.equal(partie.joueurs.some((joueur) => 'enqueteur' in joueur), false, String(graine));
    });
  });

  it('marque comme un civil, quel que soit le camp qui gagne', () => {
    for (const surcharge of CONFIGURATIONS) {
      pourChaqueGraine((alea) => {
        const etapes = jouerAuHasard(creerPartie(configuration(surcharge), DONNEES, [], alea), alea);
        const fin = etapes[etapes.length - 1];
        const points = calculerPoints(fin);
        const enqueteur = fin.joueurs.find((joueur) => joueur.enqueteur === true);
        const civil = fin.joueurs.find((joueur) => joueur.role === 'civil' && joueur.enqueteur !== true);
        assert.ok(enqueteur !== undefined && civil !== undefined);
        assert.equal(points[enqueteur.id].points, points[civil.id].points);
      });
    }
  });

  it('apprend que le provocateur a le mot des civils, mais pas le joueur sans mot ni l’intrus', () => {
    const partie = construirePartie({ roles: ['civil', 'dindon', 'sans-mot', 'intrus'] });
    assert.deepEqual(partie.joueurs.map(aLeMotDesCivils), [true, true, false, false]);
  });
});
