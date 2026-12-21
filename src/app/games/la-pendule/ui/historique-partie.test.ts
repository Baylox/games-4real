import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { estHistorique, type PartieJouee } from '../../../core/historique/historique';
import { titresDeLaSoiree } from '../../../core/historique/titres';
import { JEUX } from '../../registre';
import { figer } from '../domaine/aides-test';
import { apres, auTourDeBruno, commencee, MINUTE } from '../session/aides-test';
import { constaterChute, declarerFin } from '../session/session';
import { JEU_PENDULE, partiePourHistorique } from './historique-partie';

const auTemps = () => figer(constaterChute(auTourDeBruno(), apres(6 * MINUTE)));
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
        { prenom: 'Bruno', role: 'noirs', tourElimination: 1 },
      ],
    });
  });

  it('retient une nulle sans perdant', () => {
    assert.deepEqual(partiePourHistorique(nulle()), {
      jeu: 'la-pendule',
      vainqueur: 'nulle',
      joueurs: [
        { prenom: 'Léa', role: 'blancs', tourElimination: null },
        { prenom: 'Bruno', role: 'noirs', tourElimination: null },
      ],
    });
  });

  it('retient une nulle avec l’option « Armageddon » comme une victoire des noirs', () => {
    const session = figer(
      declarerFin(commencee({ armageddon: true }), apres(1_000), { comment: 'nulle' }),
    );

    assert.deepEqual(partiePourHistorique(session), {
      jeu: 'la-pendule',
      vainqueur: 'noirs',
      joueurs: [
        { prenom: 'Léa', role: 'blancs', tourElimination: 1 },
        { prenom: 'Bruno', role: 'noirs', tourElimination: null },
      ],
    });
  });

  it('donne des parties que l’historique de la soirée accepte', () => {
    const parties = [partiePourHistorique(auTemps()), partiePourHistorique(nulle())];
    assert.equal(estHistorique(parties), true);
  });

  it('ne fausse pas les titres de la soirée, gagnés à L’intrus par les mêmes joueurs', () => {
    // Trois parties de L'intrus, assez pour décerner les titres, avec Léa et Bruno.
    const intrus: PartieJouee = {
      jeu: 'intrus',
      vainqueur: 'civils',
      joueurs: [
        { prenom: 'Léa', role: 'civil', tourElimination: null },
        { prenom: 'Bruno', role: 'intrus', tourElimination: 1 },
        { prenom: 'Tom', role: 'civil', tourElimination: 2 },
      ],
    };
    const soiree = [intrus, intrus, intrus];
    const titres = titresDeLaSoiree(soiree);
    assert.notDeepEqual(titres, []);

    const avecLaPendule = [
      ...soiree,
      partiePourHistorique(auTemps()),
      partiePourHistorique(nulle()),
      partiePourHistorique(auTemps()),
    ];
    assert.deepEqual(titresDeLaSoiree(avecLaPendule), titres);
  });

  it('ne se lit qu’à la fin de la partie', () => {
    assert.throws(() => partiePourHistorique(commencee()));
  });
});
