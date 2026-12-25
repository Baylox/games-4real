import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../domaine/aides-test';
import type { Contrat } from '../domaine/types';
import {
  ACCUSATIONS_RACONTEES,
  accuserTous,
  ALICE,
  avecLesContrats,
  BRUNO,
  CHLOE,
  choisirTous,
  DAVID,
  demarrer,
  distribuer,
  jouerLesPlis,
  mancheRacontee,
  partieFinie,
  sansAnnonces,
  toutReveler,
} from '../session/aides-test';
import {
  accuser,
  annulerDernierPli,
  choisirContrat,
  commencerLaManche,
  commencerLesPlis,
  confirmerLeCompte,
  devoiler,
  noterAnnonce,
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
const passer = (session: SessionFilous): SessionFilous => verdictSuivant(devoiler(session));
const accusation = ouvrirLesAccusations(confirmerLeCompte(jouerLesPlis()));

/** La manche racontée, décalée de deux places : Chloé y tient le rôle d'Alice et marque 4 points. */
function mancheDeChloe(depart: SessionFilous): SessionFilous {
  const contrats: readonly Contrat[] = ['discret', 'dernier', 'paire', 'gourmand'];
  const annonces: readonly Contrat[] = ['discret', 'discret', 'jumeau', 'suiveur'];
  const annoncee = distribuer(avecLesContrats(depart, contrats, CHLOE), contrats, annonces);
  const plis = [CHLOE, CHLOE, BRUNO, ALICE, DAVID, BRUNO];
  return toutReveler(
    accuserTous(jouerLesPlis(annoncee, plis), [
      { cible: DAVID, contrat: 'suiveur' },
      { cible: CHLOE, contrat: 'gourmand' },
      { cible: BRUNO, contrat: 'dernier' },
      { cible: CHLOE, contrat: 'jumeau' },
    ]),
  );
}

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
    const vue = vueDe(choisirContrat(commencerLaManche(avecLesContrats(demarrer())), 'paire'));
    assert.ok(vue.phase === 'choix');
    assert.equal(vue.joueur.prenom, 'Bruno');
    assert.equal(vue.voisin, 'Chloé');
    assert.deepEqual(vue.offre, ['gourmand', 'jumeau']);
  });

  it('des annonces au débat, rien ne dépend des vrais contrats', () => {
    const etapes = (contrats: readonly Contrat[]): SessionFilous[] => {
      const premiere = choisirTous(avecLesContrats(demarrer(), contrats), contrats);
      const annonces = distribuer(avecLesContrats(demarrer(), contrats), contrats);
      const compte = jouerLesPlis(annonces);
      return [
        premiere,
        annonces,
        noterPli(commencerLesPlis(annonces), ALICE),
        compte,
        confirmerLeCompte(compte),
      ];
    };
    assert.deepEqual(
      etapes(['suiveur', 'dernier', 'jumeau', 'gourmand']).map(vueDe),
      etapes(['paire', 'gourmand', 'discret', 'dernier']).map(vueDe),
    );
  });

  it('aux annonces : à qui le tour, puis ce que chacun a dit', () => {
    const debut = vueDe(choisirTous(avecLesContrats(demarrer(), undefined, CHLOE)));
    assert.ok(debut.phase === 'annonces');
    assert.equal(debut.joueur?.prenom, 'Chloé');
    assert.equal(debut.premier.prenom, 'Chloé');

    const fin = vueDe(distribuer());
    assert.ok(fin.phase === 'annonces');
    assert.equal(fin.joueur, null);
    assert.deepEqual(
      fin.annonces.map(({ prenom, annonce }) => [prenom, annonce]),
      [
        ['Alice', 'jumeau'],
        ['Bruno', 'suiveur'],
        ['Chloé', 'discret'],
        ['David', 'discret'],
      ],
    );
  });

  it('l’annonce suit chaque joueur du débat à la fin, ou manque sans dégât', () => {
    const annoncesDe = (session: SessionFilous): unknown => {
      const vue = vueDe(session);
      switch (vue.phase) {
        case 'debat':
          return vue.joueurs.map(({ annonce }) => annonce);
        case 'accusation':
          return vue.cibles.map(({ annonce }) => annonce);
        case 'soupcons':
        case 'revelation':
          return vue.annonce;
        case 'fin':
          return vue.manches[0].lignes.map(({ annonce }) => annonce);
        default:
          return assert.fail(vue.phase);
      }
    };
    const etapes = [
      confirmerLeCompte(jouerLesPlis()),
      accusation,
      accuserTous(),
      devoiler(accuserTous()),
      partieFinie(),
    ];
    assert.deepEqual(etapes.map(annoncesDe), [
      ['jumeau', 'suiveur', 'discret', 'discret'],
      ['suiveur', 'discret', 'discret'],
      'discret',
      'discret',
      ['jumeau', 'suiveur', 'discret', 'discret'],
    ]);
    assert.deepEqual(
      etapes.map((session) => annoncesDe(sansAnnonces(session))),
      [[null, null, null, null], [null, null, null], null, null, [null, null, null, null]],
    );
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

  it('pendant les plis : le pli précédent est le dernier noté, pas le premier', () => {
    const deux = [ALICE, DAVID].reduce(noterPli, commencerLesPlis(distribuer()));
    const trois = noterPli(deux, CHLOE);
    const precedents = [deux, trois].map((session) => {
      const vue = vueDe(session);
      assert.ok(vue.phase === 'plis');
      return [vue.pli, vue.precedent?.prenom];
    });
    assert.deepEqual(precedents, [
      [3, 'David'],
      [4, 'Chloé'],
    ]);
  });

  it('l’écran d’accusation est le même quels que soient les vrais contrats', () => {
    const autres: readonly Contrat[] = ['suiveur', 'dernier', 'jumeau', 'gourmand'];
    const autrement = distribuer(avecLesContrats(demarrer(), autres), autres);
    assert.deepEqual(
      vueDe(ouvrirLesAccusations(confirmerLeCompte(jouerLesPlis(autrement)))),
      vueDe(accusation),
    );
  });

  it('à l’accusation : les autres, leurs plis, et leurs points', () => {
    const vue = vueDe(accusation);
    assert.ok(vue.phase === 'accusation');
    assert.equal(vue.joueur.prenom, 'Alice');
    assert.deepEqual(
      vue.cibles.map(({ prenom, plis, voisin, points }) => [prenom, plis, voisin, points]),
      [
        ['Bruno', 1, 'Chloé', 0],
        ['Chloé', 1, 'David', 0],
        ['David', 2, 'Alice', 0],
      ],
    );
  });

  it('à l’accusation de la deuxième manche : le total de chaque cible', () => {
    const deuxieme = distribuer(avecLesContrats(suite(mancheRacontee(), mulberry32(5))));
    const vue = vueDe(ouvrirLesAccusations(confirmerLeCompte(jouerLesPlis(deuxieme))));
    assert.ok(vue.phase === 'accusation');
    assert.deepEqual([vue.numero, vue.joueur.prenom], [2, 'Alice']);
    assert.deepEqual(
      vue.cibles.map(({ prenom, points }) => [prenom, points]),
      [
        ['Bruno', 1],
        ['Chloé', 3],
        ['David', 1],
      ],
    );
  });

  it('ne montre pas aux suivants les accusations déjà faites', () => {
    const vue = JSON.stringify(vueDe(accuser(accusation, DAVID, 'dernier')));
    assert.ok(!vue.includes('accusations'));
  });

  it('à la révélation : un seul contrat, son verdict et ceux qui l’ont deviné', () => {
    const chloe = vueDe(devoiler(accuserTous()));
    assert.ok(chloe.phase === 'revelation');
    assert.deepEqual(
      [chloe.joueur.prenom, chloe.contrat, chloe.verdict, chloe.devins, chloe.plis, chloe.points],
      ['Chloé', 'discret', 'reussi', [], 1, 3],
    );
    assert.equal(chloe.dernier, false);

    const david = vueDe(devoiler(passer(passer(accuserTous()))));
    assert.ok(david.phase === 'revelation');
    assert.deepEqual([david.verdict, david.devins, david.points], ['decouvert', ['Alice'], 1]);

    const alice = vueDe(devoiler(passer(passer(passer(accuserTous())))));
    assert.ok(alice.phase === 'revelation');
    assert.deepEqual([alice.joueur.prenom, alice.dernier], ['Alice', true]);
  });

  it('avant la révélation : ce que la table soupçonnait, sans le vrai contrat', () => {
    const chloe = vueDe(accuserTous());
    assert.ok(chloe.phase === 'soupcons');
    assert.deepEqual([chloe.joueur.prenom, chloe.soupcons], ['Chloé', []]);

    const alice = vueDe(passer(passer(passer(accuserTous()))));
    assert.ok(alice.phase === 'soupcons');
    assert.deepEqual(alice.soupcons, [
      { contrat: 'gourmand', accusateurs: ['David'] },
      { contrat: 'jumeau', accusateurs: ['Bruno'] },
    ]);
    assert.ok(!JSON.stringify(alice).includes('paire'));
  });

  it('avant la révélation, le contrat le plus soupçonné passe d’abord', () => {
    const accusations = ACCUSATIONS_RACONTEES.map((_, id) => ({
      cible: id === ALICE ? BRUNO : ALICE,
      contrat: id === BRUNO ? ('discret' as const) : ('jumeau' as const),
    }));
    const vue = vueDe(passer(passer(passer(accuserTous(undefined, accusations)))));
    assert.ok(vue.phase === 'soupcons');
    assert.deepEqual(vue.soupcons, [
      { contrat: 'jumeau', accusateurs: ['Chloé', 'David'] },
      { contrat: 'discret', accusateurs: ['Bruno'] },
    ]);
  });

  it('au bilan : les points, les meilleurs d’abord', () => {
    const vue = vueDe(mancheRacontee());
    assert.ok(vue.phase === 'bilan');
    assert.deepEqual(
      vue.joueurs.map(({ prenom, points, gagnes }) => [prenom, points, gagnes]),
      [
        ['Alice', 4, 4],
        ['Chloé', 3, 3],
        ['Bruno', 1, 1],
        ['David', 1, 1],
      ],
    );
    assert.equal(vue.termine, false);
  });

  it('au bilan de la manche qui atteint l’objectif : la partie est terminée', () => {
    const vue = vueDe(mancheRacontee(suite(mancheRacontee(), mulberry32(5))));
    assert.ok(vue.phase === 'bilan');
    assert.deepEqual([vue.numero, vue.joueurs[0].prenom, vue.joueurs[0].points], [2, 'Alice', 8]);
    assert.equal(vue.termine, true);
  });

  it('raconte toute la partie à la fin', () => {
    const vue = vueDe(partieFinie());
    assert.ok(vue.phase === 'fin');
    assert.equal(vue.gagnant.prenom, 'Alice');
    assert.equal(vue.joueurs[0].points, 8);
    assert.equal(vue.manches.length, 2);
    const [premiere] = vue.manches;
    assert.deepEqual(premiere.lignes[DAVID], {
      joueur: { id: DAVID, prenom: 'David', teinte: 'or' },
      voisin: 'Alice',
      contrat: 'dernier',
      annonce: 'discret',
      plis: 2,
      verdict: 'decouvert',
      devins: ['Alice'],
      gain: { rempli: 1, secret: 0, annonce: 0, leurre: 0, accusation: 0 },
      points: 1,
      accusation: { cible: 'Alice', voisinDeLaCible: 'Bruno', contrat: 'gourmand', juste: false },
    });
  });

  it('à la fin : le gagnant est celui qui est en tête, pas le premier de la tablée', () => {
    const alea = mulberry32(5);
    const vue = vueDe(suite(mancheDeChloe(suite(mancheDeChloe(demarrer()), alea)), alea));
    assert.ok(vue.phase === 'fin');
    assert.equal(vue.gagnant.prenom, 'Chloé');
    assert.deepEqual(
      vue.joueurs.map(({ prenom, points }) => [prenom, points]),
      [
        ['Chloé', 8],
        ['Alice', 6],
        ['Bruno', 2],
        ['David', 2],
      ],
    );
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
      choisirContrat(choix, 'paire'),
      choisirTous(),
      noterAnnonce(choisirTous(), ALICE, 'jumeau'),
      distribuer(),
      plis,
      noterPli(plis, BRUNO),
      annulerDernierPli(compte),
      compte,
      confirmerLeCompte(compte),
      accusation,
      accuser(accusation, DAVID, 'dernier'),
      accuserTous(),
      devoiler(accuserTous()),
      passer(accuserTous()),
      mancheRacontee(),
      suite(mancheRacontee(), mulberry32(1)),
      partieFinie(),
    ].map(cle);
    assert.equal(new Set(cles).size, cles.length);
  });
});
