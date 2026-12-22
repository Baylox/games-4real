import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../domaine/aides-test';
import { CONTRATS } from '../domaine/contrats';
import type { Contrat } from '../domaine/types';
import {
  accuserTous,
  ALICE,
  avecLesContrats,
  BRUNO,
  CHLOE,
  DAVID,
  demarrer,
  distribuer,
  jouerLesPlis,
  mancheRacontee,
  partieFinie,
} from '../session/aides-test';
import {
  accuser,
  annulerDernierPli,
  choisirContrat,
  commencerLaManche,
  commencerLesPlis,
  confirmerLeCompte,
  noterPli,
  ouvrirLesAccusations,
  suite,
  verdictSuivant,
} from '../session/session';
import type { SessionFilous } from '../session/types';
import { cleDeLEcran } from './ecran';
import { vueDeLaPartie } from './vue-partie';

const vueDe = (session: SessionFilous) =>
  vueDeLaPartie(session, (prenom) => (prenom === 'Alice' ? 'griotte' : 'or'));
const cle = (session: SessionFilous): string => cleDeLEcran(vueDe(session));
const accusation = ouvrirLesAccusations(confirmerLeCompte(jouerLesPlis()));

describe('la vue donnée aux écrans', () => {
  it('à la donne : l’ordre du jeu et les couleurs', () => {
    const vue = vueDe(avecLesContrats(demarrer(), undefined, CHLOE));
    assert.ok(vue.phase === 'donne');
    assert.equal(vue.numero, 1);
    assert.deepEqual(
      vue.ordre.map(({ prenom, teinte }) => [prenom, teinte]),
      [
        ['Chloé', 'or'],
        ['David', 'or'],
        ['Alice', 'griotte'],
        ['Bruno', 'or'],
      ],
    );
  });

  it('au choix : l’offre de celui qui tient le téléphone, et le prénom de son voisin', () => {
    const vue = vueDe(choisirContrat(commencerLaManche(avecLesContrats(demarrer())), 'double'));
    assert.ok(vue.phase === 'choix');
    assert.equal(vue.joueur.prenom, 'Bruno');
    assert.equal(vue.voisin, 'Chloé');
    assert.deepEqual(vue.offre, ['genereux', 'jumeau']);
  });

  it('des annonces au débat, rien ne nomme un contrat', () => {
    const annonces = distribuer();
    const plis = noterPli(commencerLesPlis(annonces), ALICE);
    const compte = jouerLesPlis();
    for (const session of [annonces, plis, compte, confirmerLeCompte(compte)]) {
      const texte = JSON.stringify(vueDe(session));
      for (const contrat of CONTRATS) {
        assert.ok(!texte.includes(`"${contrat}"`), `${session.etape.phase} : ${contrat}`);
      }
    }
  });

  it('pendant les plis : le numéro du pli, le compte de chacun et le dernier gagnant', () => {
    const debut = vueDe(commencerLesPlis(distribuer()));
    assert.ok(debut.phase === 'plis');
    assert.deepEqual([debut.pli, debut.precedent], [1, null]);

    const suivant = vueDe(noterPli(commencerLesPlis(distribuer()), BRUNO));
    assert.ok(suivant.phase === 'plis');
    assert.deepEqual([suivant.pli, suivant.precedent?.prenom], [2, 'Bruno']);
    assert.deepEqual(
      suivant.joueurs.map(({ plis }) => plis),
      [0, 1, 0, 0],
    );
  });

  it('l’écran d’accusation est le même quels que soient les vrais contrats', () => {
    const autres: readonly Contrat[] = ['suiveur', 'dernier', 'double', 'gourmand'];
    const autrement = distribuer(avecLesContrats(demarrer(), autres), autres);
    assert.deepEqual(
      vueDe(ouvrirLesAccusations(confirmerLeCompte(jouerLesPlis(autrement)))),
      vueDe(accusation),
    );
  });

  it('à l’accusation : les autres, leurs plis, et les contrats que ces plis ont remplis', () => {
    const vue = vueDe(accusation);
    assert.ok(vue.phase === 'accusation');
    assert.equal(vue.joueur.prenom, 'Alice');
    assert.deepEqual(
      vue.cibles.map(({ prenom, plis, voisin, reussies }) => [prenom, plis, voisin, reussies]),
      [
        ['Bruno', 1, 'Chloé', 0],
        ['Chloé', 1, 'David', 0],
        ['David', 2, 'Alice', 0],
      ],
    );
    assert.deepEqual(vue.cibles[1].contrats, ['discret', 'suiveur', 'genereux', 'jumeau']);
  });

  it('ne montre pas aux suivants les accusations déjà faites', () => {
    const vue = JSON.stringify(vueDe(accuser(accusation, DAVID, 'dernier')));
    assert.ok(!vue.includes('accusations'));
  });

  it('à la révélation : un seul contrat, son verdict et ceux qui l’ont deviné', () => {
    const alice = vueDe(accuserTous());
    assert.ok(alice.phase === 'revelation');
    assert.deepEqual(
      [alice.joueur.prenom, alice.contrat, alice.verdict, alice.devins, alice.plis],
      ['Alice', 'double', 'reussi', [], 2],
    );
    assert.ok(!JSON.stringify(alice).includes('"dernier":"'));

    const david = vueDe(verdictSuivant(verdictSuivant(verdictSuivant(accuserTous()))));
    assert.ok(david.phase === 'revelation');
    assert.deepEqual([david.verdict, david.devins, david.dernier], ['decouvert', ['Alice'], true]);
  });

  it('au bilan : les manches réussies, les meilleurs d’abord', () => {
    const vue = vueDe(mancheRacontee());
    assert.ok(vue.phase === 'bilan');
    assert.deepEqual(
      vue.joueurs.map(({ prenom, reussies }) => [prenom, reussies]),
      [
        ['Alice', 1],
        ['Chloé', 1],
        ['Bruno', 0],
        ['David', 0],
      ],
    );
    assert.equal(vue.termine, false);
  });

  it('raconte toute la partie à la fin', () => {
    const vue = vueDe(partieFinie());
    assert.ok(vue.phase === 'fin');
    assert.deepEqual(
      vue.gagnants.map(({ prenom }) => prenom),
      ['Alice'],
    );
    assert.equal(vue.manches.length, 2);
    const [premiere] = vue.manches;
    assert.deepEqual(premiere.lignes[DAVID], {
      joueur: { id: DAVID, prenom: 'David', teinte: 'or' },
      voisin: 'Alice',
      contrat: 'dernier',
      plis: 2,
      verdict: 'decouvert',
      devins: ['Alice'],
      accusation: { cible: 'Alice', voisinDeLaCible: 'Bruno', contrat: 'gourmand', juste: false },
    });
  });
});

describe('la clé de l’écran', () => {
  it('change à chaque écran', () => {
    const choix = commencerLaManche(avecLesContrats(demarrer()));
    const plis = commencerLesPlis(distribuer());
    const compte = jouerLesPlis();
    const cles = [
      demarrer(),
      choix,
      choisirContrat(choix, 'double'),
      distribuer(),
      plis,
      noterPli(plis, BRUNO),
      annulerDernierPli(compte),
      compte,
      confirmerLeCompte(compte),
      accusation,
      accuser(accusation, DAVID, 'dernier'),
      accuserTous(),
      verdictSuivant(accuserTous()),
      mancheRacontee(),
      suite(mancheRacontee(), mulberry32(1)),
      partieFinie(),
    ].map(cle);
    assert.equal(new Set(cles).size, cles.length);
  });
});
