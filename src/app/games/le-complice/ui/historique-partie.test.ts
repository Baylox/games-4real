import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { estHistorique } from '../../../core/historique/historique';
import { titresDeLaSoiree } from '../../../core/historique/titres';
import { JEUX } from '../../registre';
import { jouerJusquALaFin } from '../session/aides-test';
import { resultatDeLaPartie } from '../session/lecture';
import { JEU_COMPLICE, partiePourHistorique } from './historique-partie';

describe('partiePourHistorique', () => {
  const fin = jouerJusquALaFin();

  it('porte l’identifiant du jeu dans le registre', () => {
    assert.equal(JEU_COMPLICE, 'le-complice');
    assert.ok(JEUX.some((jeu) => jeu.id === JEU_COMPLICE));
    assert.equal(partiePourHistorique(fin).jeu, JEU_COMPLICE);
  });

  it('retient chaque joueur et qui a le plus de points, sans élimination', () => {
    const partie = partiePourHistorique(fin);
    const { joueurs } = resultatDeLaPartie(fin);

    assert.equal(partie.vainqueur, 'gagnant');
    assert.deepEqual(
      partie.joueurs,
      joueurs.map(({ prenom, gagnant }) => ({
        prenom,
        role: gagnant ? 'gagnant' : 'joueur',
        tourElimination: null,
      })),
    );
  });

  it('s’enregistre dans l’historique sans compter pour les titres de L’intrus', () => {
    const historique = [
      partiePourHistorique(fin),
      partiePourHistorique(fin),
      partiePourHistorique(fin),
    ];
    assert.equal(estHistorique(JSON.parse(JSON.stringify(historique))), true);
    assert.deepEqual(titresDeLaSoiree(historique), []);
  });
});
