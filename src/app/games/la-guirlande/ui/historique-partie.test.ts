import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { estHistorique } from '../../../core/historique/historique';
import { titresDeLaSoiree } from '../../../core/historique/titres';
import { JEUX } from '../../registre';
import { figer } from '../domaine/aides-test';
import { demarrer, jouerJusquALaFin, jusquAuBilan } from '../session/aides-test';
import { mancheSuivante } from '../session/session';
import { JEU_GUIRLANDE, partiePourHistorique } from './historique-partie';

/** Manche 1 : l'exemple, Bruno dernier. Manches 2 et 3 : Bruno puis Chloé, derniers en lice. */
const partie = () => jouerJusquALaFin(figer(mancheSuivante(jusquAuBilan())));

describe('partiePourHistorique', () => {
  it('porte l’identifiant du jeu dans le registre', () => {
    assert.equal(JEU_GUIRLANDE, 'la-guirlande');
    assert.ok(JEUX.some((jeu) => jeu.id === JEU_GUIRLANDE));
  });

  it('retient le gagnant et la première manche où chacun a été éliminé', () => {
    assert.deepEqual(partiePourHistorique(partie()), {
      jeu: 'la-guirlande',
      vainqueur: 'gagnant',
      joueurs: [
        { prenom: 'Alice', role: 'joueur', tourElimination: 1 },
        { prenom: 'Bruno', role: 'gagnant', tourElimination: 3 },
        { prenom: 'Chloé', role: 'joueur', tourElimination: 1 },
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
