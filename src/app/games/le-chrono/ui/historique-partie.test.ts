import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { estHistorique } from '../../../core/historique/historique';
import { titresDeLaSoiree } from '../../../core/historique/titres';
import { JEUX } from '../../registre';
import { figer } from '../domaine/aides-test';
import { demarrer, jouerJusquALaFin, mancheDeLExemple } from '../session/aides-test';
import { mancheSuivante } from '../session/session';
import { JEU_CHRONO, partiePourHistorique } from './historique-partie';

/** Manche 1 : l'exemple, Chloé au plus près. Manches 2 et 3 : Chloé encore. */
const partie = () => jouerJusquALaFin(figer(mancheSuivante(mancheDeLExemple())));

describe('partiePourHistorique', () => {
  it('porte l’identifiant du jeu dans le registre', () => {
    assert.equal(JEU_CHRONO, 'le-chrono');
    assert.ok(JEUX.some((jeu) => jeu.id === JEU_CHRONO));
  });

  it('retient le gagnant et la première manche que chacun n’a pas remportée', () => {
    assert.deepEqual(partiePourHistorique(partie()), {
      jeu: 'le-chrono',
      vainqueur: 'gagnant',
      joueurs: [
        { prenom: 'Alice', role: 'joueur', tourElimination: 1 },
        { prenom: 'Bruno', role: 'joueur', tourElimination: 1 },
        { prenom: 'Chloé', role: 'gagnant', tourElimination: null },
      ],
    });
  });

  it('donne une partie que l’historique de la soirée accepte, sans fausser ses titres', () => {
    const parties = [
      partiePourHistorique(partie()),
      partiePourHistorique(jouerJusquALaFin(demarrer())),
    ];
    assert.equal(estHistorique(parties), true);
    assert.deepEqual(titresDeLaSoiree(parties), []);
  });

  it('ne se lit qu’à la fin de la partie', () => {
    assert.throws(() => partiePourHistorique(demarrer()));
  });
});
