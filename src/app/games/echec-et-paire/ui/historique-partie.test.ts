import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { estHistorique } from '../../../core/historique/historique';
import { JEUX } from '../../registre';
import { figer } from '../domaine/aides-test';
import { apres, commencee, LEA } from '../session/aides-test';
import { accuser, declarerFin, declarerPrise } from '../session/session';
import { JEU_PAIRE, partiePourHistorique } from './historique-partie';

describe('partiePourHistorique', () => {
  it('porte l’identifiant du jeu dans le registre', () => {
    assert.equal(JEU_PAIRE, 'echec-et-paire');
    assert.ok(JEUX.some((jeu) => jeu.id === JEU_PAIRE));
  });

  it('retient le camp vainqueur, et le perdant comme sorti au premier tour', () => {
    let session = figer(accuser(commencee(), LEA, 'fou', apres(1_000)));
    session = figer(declarerPrise(session, LEA, 'fou', apres(2_000)));
    const partie = partiePourHistorique(session);

    assert.deepEqual(partie, {
      jeu: 'echec-et-paire',
      vainqueur: 'blancs',
      joueurs: [
        { prenom: 'Léa', role: 'blancs', tourElimination: null },
        { prenom: 'Papi', role: 'noirs', tourElimination: 1 },
      ],
    });
    assert.equal(estHistorique([partie]), true);
  });

  it('retient une nulle sans perdant', () => {
    const session = figer(declarerFin(commencee(), apres(1_000), { comment: 'nulle' }));

    assert.equal(partiePourHistorique(session).vainqueur, 'nulle');
    assert.ok(partiePourHistorique(session).joueurs.every((j) => j.tourElimination === null));
  });
});
