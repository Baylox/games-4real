import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../core/stockage/stockage';
import { JEUX_DISPONIBLES } from '../../games/registre';
import {
  CLE_MATERIEL,
  enregistrerMateriel,
  jeuxPossibles,
  lireMateriel,
  pourquoiAucunJeu,
  tirerUnJeu,
  type Materiel,
} from './choix';

const possibles = (presents: number, materiel: readonly Materiel[] = []): string[] =>
  jeuxPossibles(JEUX_DISPONIBLES, presents, materiel).map((jeu) => jeu.id);

const DUELS = ['echec-et-paire', 'echecs-au-de', 'la-pendule'];

describe('jeux possibles pour la tablée', () => {
  it('sans matériel, ne garde que les jeux où le téléphone suffit', () => {
    const aCinq = possibles(5);

    for (const id of ['intrus', 'la-bombe', 'les-faussaires', 'les-complices', 'ne-quittez-pas']) {
      assert.ok(aCinq.includes(id), id);
    }
    for (const id of ['les-filous', 'la-taupe', ...DUELS]) {
      assert.ok(!aCinq.includes(id), id);
    }
  });

  it('ajoute les jeux de cartes ou d’échecs quand la table a le matériel', () => {
    assert.ok(possibles(5, ['cartes']).includes('les-filous'));
    assert.ok(!possibles(5, ['cartes']).includes('la-taupe'));
    assert.ok(possibles(5, ['echiquier']).includes('la-taupe'));
    assert.ok(!possibles(5, ['echiquier']).includes('les-filous'));
  });

  it('respecte le nombre de joueurs de chaque jeu', () => {
    assert.deepEqual(possibles(3), ['intrus', 'la-bombe']);
    assert.ok(!possibles(6, ['cartes']).includes('les-filous'));
  });

  it('ne propose un duel d’échecs qu’à deux exactement', () => {
    assert.deepEqual(possibles(2, ['cartes', 'echiquier']), DUELS);
    for (const presents of [1, 3, 4, 5, 8, 12]) {
      for (const duel of DUELS) {
        assert.ok(!possibles(presents, ['echiquier']).includes(duel), `${duel} à ${presents}`);
      }
    }
  });

  it('ne propose rien sans joueur, ni à un joueur seul', () => {
    assert.deepEqual(possibles(0, ['cartes', 'echiquier']), []);
    assert.deepEqual(possibles(1, ['cartes', 'echiquier']), []);
  });
});

describe('tirage du jeu proposé', () => {
  const A = { id: 'a' };
  const B = { id: 'b' };
  const C = { id: 'c' };

  /** Tous les jeux que le hasard peut donner. */
  const tirables = (
    jeux: readonly { id: string }[],
    dernier: string | null,
    ecartes: readonly string[],
  ): string[] => [
    ...new Set(
      [0, 0.2, 0.4, 0.6, 0.8, 0.999].map(
        (alea) => tirerUnJeu(jeux, dernier, ecartes, () => alea)?.id ?? 'aucun',
      ),
    ),
  ];

  it('suit le hasard reçu', () => {
    assert.deepEqual(tirables([A, B, C], null, []), ['a', 'b', 'c']);
  });

  it('laisse de côté le dernier jeu joué et les jeux écartés', () => {
    assert.deepEqual(tirables([A, B, C], 'a', []), ['b', 'c']);
    assert.deepEqual(tirables([A, B, C], 'a', ['b']), ['c']);
  });

  it('revient au dernier jeu joué quand tous les autres sont écartés', () => {
    assert.deepEqual(tirables([A, B, C], 'a', ['b', 'c']), ['a']);
  });

  it('une fois le tour fait, reprend sans répéter le jeu qu’on vient d’écarter', () => {
    assert.deepEqual(tirables([A, B, C], null, ['a', 'b', 'c']), ['a', 'b']);
    assert.deepEqual(tirables([A, B, C], 'a', ['b', 'c', 'a']), ['b', 'c']);
    assert.deepEqual(tirables([A, B], 'a', ['a', 'b']), ['a']);
  });

  it('redonne le seul jeu possible, faute d’autre', () => {
    assert.deepEqual(tirables([A], 'a', ['a']), ['a']);
  });

  it('ne tire rien quand aucun jeu n’est possible', () => {
    assert.equal(
      tirerUnJeu([], null, [], () => 0),
      null,
    );
  });
});

describe('pourquoi aucun jeu', () => {
  const pourquoi = (presents: number): string => pourquoiAucunJeu(JEUX_DISPONIBLES, presents);

  it('dit simplement ce qui manque', () => {
    assert.equal(pourquoi(0), 'Tout le monde est en pause.');
    assert.equal(pourquoi(1), 'Aucun jeu ne se joue seul.');
    assert.equal(pourquoi(2), 'À 2 joueurs, il faut un échiquier.');
    assert.equal(pourquoi(20), 'Aucun jeu ne se joue à 20.');
  });
});

describe('matériel retenu sur l’appareil', () => {
  it('rien du tout par défaut', () => {
    assert.deepEqual(lireMateriel(creerStockageEnMemoire()), []);
  });

  it('se relit tel qu’il a été coché', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerMateriel(stockage, ['echiquier']);
    assert.deepEqual(lireMateriel(stockage), ['echiquier']);
  });

  it('ignore une valeur illisible', () => {
    for (const valeur of ['cartes', ['cartes', 'dés'], null, { cartes: true }]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_MATERIEL, valeur);
      assert.deepEqual(lireMateriel(stockage), []);
    }
  });
});
