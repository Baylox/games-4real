import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { auTourDePapi, demarrer } from '../session/aides-test';
import { declarerFin } from '../session/session';
import { JEU_ECHECS_AU_DE, partiePourHistorique } from './historique-partie';

describe('Échecs au dé dans l’historique de la soirée', () => {
  it('retient le camp vainqueur, et le perdant comme sorti au premier tour', () => {
    assert.deepEqual(
      partiePourHistorique(declarerFin(auTourDePapi(), { comment: 'victoire', gagnant: 1 })),
      {
        jeu: JEU_ECHECS_AU_DE,
        vainqueur: 'noirs',
        joueurs: [
          { prenom: 'Léa', role: 'blancs', tourElimination: 1 },
          { prenom: 'Papi', role: 'noirs', tourElimination: null },
        ],
      },
    );
    assert.equal(JEU_ECHECS_AU_DE, 'echecs-au-de');
  });

  it('retient une nulle, sans perdant', () => {
    const partie = partiePourHistorique(declarerFin(demarrer(), { comment: 'nulle' }));

    assert.equal(partie.vainqueur, 'nulle');
    assert.deepEqual(
      partie.joueurs.map(({ tourElimination }) => tourElimination),
      [null, null],
    );
  });
});
