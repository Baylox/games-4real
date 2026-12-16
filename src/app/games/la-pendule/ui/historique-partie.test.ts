import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { estHistorique } from '../../../core/historique/historique';
import { titresDeLaSoiree } from '../../../core/historique/titres';
import { JEUX } from '../../registre';
import { figer } from '../domaine/aides-test';
import { apres, auTourDePapi, commencee, MINUTE } from '../session/aides-test';
import { constaterChute, declarerFin } from '../session/session';
import { JEU_PENDULE, partiePourHistorique } from './historique-partie';

const auTemps = () => figer(constaterChute(auTourDePapi(), apres(6 * MINUTE)));
const nulle = () => figer(declarerFin(commencee(), apres(1_000), { comment: 'nulle' }));

describe('partiePourHistorique', () => {
  it('porte l’identifiant du jeu dans le registre', () => {
    assert.equal(JEU_PENDULE, 'la-pendule');
    assert.ok(JEUX.some((jeu) => jeu.id === JEU_PENDULE));
  });

  it('retient le camp vainqueur, et le perdant comme sorti au premier tour', () => {
    assert.deepEqual(partiePourHistorique(auTemps()), {
      jeu: 'la-pendule',
      vainqueur: 'blancs',
      joueurs: [
        { prenom: 'Léa', role: 'blancs', tourElimination: null },
        { prenom: 'Papi', role: 'noirs', tourElimination: 1 },
      ],
    });
  });

  it('retient une nulle sans perdant', () => {
    assert.deepEqual(partiePourHistorique(nulle()), {
      jeu: 'la-pendule',
      vainqueur: 'nulle',
      joueurs: [
        { prenom: 'Léa', role: 'blancs', tourElimination: null },
        { prenom: 'Papi', role: 'noirs', tourElimination: null },
      ],
    });
  });

  it('donne des parties que l’historique de la soirée accepte, sans fausser ses titres', () => {
    const parties = [partiePourHistorique(auTemps()), partiePourHistorique(nulle())];
    assert.equal(estHistorique(parties), true);
    assert.deepEqual(titresDeLaSoiree(parties), []);
  });

  it('ne se lit qu’à la fin de la partie', () => {
    assert.throws(() => partiePourHistorique(commencee()));
  });
});
