import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { estHistorique, type PartieJouee } from '../../../core/historique/historique';
import { titresDeLaSoiree } from '../../../core/historique/titres';
import { JEUX } from '../../registre';
import { prenoms } from '../domaine/aides-test';
import { demarrer, jouerJusquALaFin } from '../session/aides-test';
import type { SessionDe1A10 } from '../session/types';
import { JEU_DE_1_A_10, partiePourHistorique } from './historique-partie';

/** Trois manches sans faute à quatre : Alice, Bruno et Chloé ont été capitaines, pas David. */
function partieFinie(): SessionDe1A10 {
  return jouerJusquALaFin(demarrer({ prenoms: prenoms(4), manches: 3 }));
}

const partieDeLIntrus = (intrus: string): PartieJouee => ({
  jeu: 'intrus',
  vainqueur: 'intrus',
  joueurs: [
    { prenom: 'Alice', role: intrus === 'Alice' ? 'intrus' : 'civil', tourElimination: null },
    { prenom: 'Bruno', role: intrus === 'Bruno' ? 'intrus' : 'civil', tourElimination: 1 },
    { prenom: 'Chloé', role: intrus === 'Chloé' ? 'intrus' : 'civil', tourElimination: null },
  ],
});

describe('partiePourHistorique', () => {
  it('porte l’identifiant du jeu dans le registre', () => {
    assert.equal(JEU_DE_1_A_10, 'de-1-a-10');
    assert.ok(JEUX.some((jeu) => jeu.id === JEU_DE_1_A_10 && jeu.disponible));
    assert.equal(partiePourHistorique(partieFinie()).jeu, JEU_DE_1_A_10);
  });

  it('retient qui a le plus de points : personne n’est éliminé dans ce jeu', () => {
    assert.deepEqual(partiePourHistorique(partieFinie()), {
      jeu: 'de-1-a-10',
      vainqueur: 'gagnant',
      joueurs: [
        { prenom: 'Alice', role: 'gagnant', tourElimination: null },
        { prenom: 'Bruno', role: 'gagnant', tourElimination: null },
        { prenom: 'Chloé', role: 'gagnant', tourElimination: null },
        { prenom: 'David', role: 'joueur', tourElimination: null },
      ],
    });
  });

  it('donne une partie que l’historique de la soirée accepte', () => {
    assert.equal(estHistorique([partiePourHistorique(partieFinie())]), true);
  });

  it('ne se lit qu’à la fin de la partie', () => {
    assert.throws(() => partiePourHistorique(demarrer()));
  });

  it('ne fausse pas les titres de la soirée, qui ne comptent que L’intrus', () => {
    const intrus = [partieDeLIntrus('Alice'), partieDeLIntrus('Bruno'), partieDeLIntrus('Chloé')];
    const parties = Array.from({ length: 5 }, () => partiePourHistorique(partieFinie()));

    assert.deepEqual(titresDeLaSoiree(parties), []);
    assert.deepEqual(
      titresDeLaSoiree([parties[0], intrus[0], parties[1], intrus[1], intrus[2], ...parties]),
      titresDeLaSoiree(intrus),
    );
    assert.ok(titresDeLaSoiree(intrus).length > 0);
  });
});
