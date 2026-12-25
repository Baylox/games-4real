import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ajouterPartie,
  estHistorique,
  HISTORIQUE_VIDE,
  MAXIMUM_PARTIES,
  partieDesInscrits,
  renommerDansHistorique,
  retirerDeHistorique,
  type Historique,
  type PartieJouee,
} from './historique';

const PARTIE: PartieJouee = Object.freeze({
  jeu: 'intrus',
  vainqueur: 'civils',
  joueurs: Object.freeze([
    Object.freeze({ prenom: 'Alice', role: 'civil', tourElimination: null }),
    Object.freeze({ prenom: 'Bruno', role: 'intrus', tourElimination: 1 }),
    Object.freeze({ prenom: 'Chloé', role: 'civil', tourElimination: null }),
  ]),
});

const partieNumero = (numero: number): PartieJouee => ({
  jeu: 'intrus',
  vainqueur: `camp-${numero}`,
  joueurs: [{ prenom: 'Alice', role: 'civil', tourElimination: null }],
});

describe('historique', () => {
  describe('partieDesInscrits', () => {
    const partie: PartieJouee = {
      jeu: 'intrus',
      vainqueur: 'civils',
      joueurs: [
        { prenom: 'Léa', role: 'civil', tourElimination: null },
        { prenom: 'Tom', role: 'intrus', tourElimination: 1 },
        { prenom: 'Zoé', role: 'civil', tourElimination: null },
      ],
    };

    it('ne garde que les lignes des joueurs inscrits', () => {
      assert.deepEqual(partieDesInscrits(partie, ['lou', 'Zoé', 'tom']), {
        ...partie,
        joueurs: [
          { prenom: 'Tom', role: 'intrus', tourElimination: 1 },
          { prenom: 'Zoé', role: 'civil', tourElimination: null },
        ],
      });
    });

    it('rend la partie telle quelle quand tous sont inscrits', () => {
      assert.equal(partieDesInscrits(partie, ['Zoé', 'Tom', 'Léa']), partie);
    });

    it('oublie la partie quand plus aucun de ses joueurs n’est inscrit', () => {
      assert.equal(partieDesInscrits(partie, ['Lou']), null);
      assert.equal(partieDesInscrits(partie, []), null);
    });

    it('garde la partie quand la liste des joueurs n’a jamais été enregistrée', () => {
      assert.equal(partieDesInscrits(partie, null), partie);
    });
  });

  describe('ajouterPartie', () => {
    it('part d’un historique vide', () => {
      assert.deepEqual(HISTORIQUE_VIDE, []);
    });

    it('range la nouvelle partie après les précédentes, sans modifier l’historique reçu', () => {
      const historique: Historique = Object.freeze([partieNumero(1)]);
      assert.deepEqual(ajouterPartie(historique, PARTIE), [partieNumero(1), PARTIE]);
      assert.deepEqual(historique, [partieNumero(1)]);
    });

    it('ne garde que les dernières parties pour ne pas remplir l’appareil', () => {
      assert.equal(MAXIMUM_PARTIES, 200);
      let historique: Historique = HISTORIQUE_VIDE;
      for (let numero = 1; numero <= MAXIMUM_PARTIES + 2; numero += 1) {
        historique = ajouterPartie(historique, partieNumero(numero));
      }
      assert.equal(historique.length, MAXIMUM_PARTIES);
      assert.equal(historique[0].vainqueur, 'camp-3');
      assert.equal(historique.at(-1)?.vainqueur, `camp-${MAXIMUM_PARTIES + 2}`);
    });
  });

  describe('renommerDansHistorique', () => {
    it('renomme le joueur dans toutes les parties, sans tenir compte de la casse', () => {
      const resultat = renommerDansHistorique([PARTIE, PARTIE], 'bruno', 'Bob');
      assert.deepEqual(
        resultat.map((partie) => partie.joueurs.map((joueur) => joueur.prenom)),
        [
          ['Alice', 'Bob', 'Chloé'],
          ['Alice', 'Bob', 'Chloé'],
        ],
      );
      assert.deepEqual(resultat[0].joueurs[1], {
        prenom: 'Bob',
        role: 'intrus',
        tourElimination: 1,
      });
    });

    it('laisse l’historique tel quel pour un prénom inconnu, sans modifier celui reçu', () => {
      assert.deepEqual(renommerDansHistorique([PARTIE], 'Zoé', 'Bob'), [PARTIE]);
      renommerDansHistorique([PARTIE], 'Alice', 'Bob');
      assert.equal(PARTIE.joueurs[0].prenom, 'Alice');
    });

    it('fusionne avec le joueur qui porte déjà le nouveau prénom : une seule ligne par partie', () => {
      const ancienne: PartieJouee = {
        jeu: 'intrus',
        vainqueur: 'intrus',
        joueurs: [
          { prenom: 'Bob', role: 'intrus', tourElimination: null },
          { prenom: 'Alice', role: 'civil', tourElimination: 1 },
        ],
      };
      const resultat = renommerDansHistorique([ancienne, PARTIE], 'Bruno', 'bob');
      // Partie où « Bob » jouait déjà : rien ne change, son écriture d’origine est gardée.
      assert.deepEqual(resultat[0], ancienne);
      // Partie de Bruno : ses lignes rejoignent celles de Bob, sous la même écriture.
      assert.deepEqual(
        resultat[1].joueurs.map((joueur) => joueur.prenom),
        ['Alice', 'Bob', 'Chloé'],
      );
    });

    it('corrige la casse d’un prénom sans perdre aucune de ses lignes', () => {
      const partie = (role: string, tourElimination: number | null): PartieJouee => ({
        jeu: 'intrus',
        vainqueur: 'civils',
        joueurs: [
          { prenom: 'Alice', role: 'civil', tourElimination: null },
          { prenom: 'bruno', role, tourElimination },
        ],
      });
      const resultat = renommerDansHistorique(
        [partie('intrus', 1), partie('civil', null)],
        'bruno',
        'Bruno',
      );
      assert.deepEqual(resultat, [
        {
          ...partie('intrus', 1),
          joueurs: [
            { prenom: 'Alice', role: 'civil', tourElimination: null },
            { prenom: 'Bruno', role: 'intrus', tourElimination: 1 },
          ],
        },
        {
          ...partie('civil', null),
          joueurs: [
            { prenom: 'Alice', role: 'civil', tourElimination: null },
            { prenom: 'Bruno', role: 'civil', tourElimination: null },
          ],
        },
      ]);
    });

    it('ne garde qu’une ligne si les deux prénoms figuraient dans la même partie', () => {
      const resultat = renommerDansHistorique([PARTIE], 'Bruno', 'Alice');
      assert.deepEqual(resultat[0].joueurs, [
        { prenom: 'Alice', role: 'civil', tourElimination: null },
        { prenom: 'Chloé', role: 'civil', tourElimination: null },
      ]);
    });
  });

  describe('retirerDeHistorique', () => {
    it('retire les lignes du joueur de toutes les parties, qui restent comptées', () => {
      const resultat = retirerDeHistorique([PARTIE, PARTIE], 'BRUNO');
      assert.equal(resultat.length, 2);
      assert.deepEqual(
        resultat[0].joueurs.map((joueur) => joueur.prenom),
        ['Alice', 'Chloé'],
      );
      assert.equal(resultat[0].vainqueur, 'civils');
    });

    it('oublie une partie dont il ne reste aucun joueur', () => {
      assert.deepEqual(retirerDeHistorique([partieNumero(1), PARTIE], 'Alice').length, 1);
    });
  });

  describe('estHistorique', () => {
    it('accepte un historique vide ou bien formé', () => {
      assert.equal(estHistorique([]), true);
      assert.equal(estHistorique([PARTIE]), true);
      assert.equal(estHistorique(JSON.parse(JSON.stringify([PARTIE, partieNumero(2)]))), true);
    });

    it('refuse tout ce qui n’a pas la forme attendue', () => {
      const joueur = { prenom: 'Alice', role: 'civil', tourElimination: null };
      const refuses: unknown[] = [
        null,
        undefined,
        'historique',
        {},
        [null],
        [{ jeu: 'intrus', vainqueur: 'civils' }],
        [{ jeu: 'intrus', vainqueur: 'civils', joueurs: 'Alice' }],
        [{ jeu: 3, vainqueur: 'civils', joueurs: [joueur] }],
        [{ jeu: 'intrus', vainqueur: null, joueurs: [joueur] }],
        [{ jeu: 'intrus', vainqueur: 'civils', joueurs: [null] }],
        [{ jeu: 'intrus', vainqueur: 'civils', joueurs: [{ ...joueur, prenom: '  ' }] }],
        [{ jeu: 'intrus', vainqueur: 'civils', joueurs: [{ ...joueur, role: 4 }] }],
        [{ jeu: 'intrus', vainqueur: 'civils', joueurs: [{ ...joueur, tourElimination: 0 }] }],
        [{ jeu: 'intrus', vainqueur: 'civils', joueurs: [{ ...joueur, tourElimination: 1.5 }] }],
        [{ jeu: 'intrus', vainqueur: 'civils', joueurs: [{ prenom: 'Alice', role: 'civil' }] }],
      ];
      for (const valeur of refuses) {
        assert.equal(estHistorique(valeur), false, JSON.stringify(valeur));
      }
    });
  });
});
