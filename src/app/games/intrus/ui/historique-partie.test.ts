import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { estHistorique } from '../../../core/historique/historique';
import { figer } from '../domaine/aides-test';
import type { Partie, Role, Vainqueur } from '../domaine/types';
import { eliminerRole, enVote, raterLaDevinette } from '../session/aides-test';
import type { SessionIntrus } from '../session/types';
import { partiePourHistorique } from './historique-partie';

type Ligne = readonly [prenom: string, role: Role];

function sessionFinie(
  lignes: readonly Ligne[],
  eliminations: readonly string[],
  vainqueur: Vainqueur,
): SessionIntrus {
  const modele = enVote();
  const idDe = (prenom: string): number => lignes.findIndex(([autre]) => autre === prenom);
  const partie: Partie = {
    ...modele.partie,
    joueurs: lignes.map(([prenom, role], id) => ({
      id,
      prenom,
      role,
      mot: role === 'sans-mot' ? null : 'Sapin',
      elimine: eliminations.includes(prenom),
    })),
    statut: 'terminee',
    vainqueur,
    eliminations: eliminations.map((prenom) => ({
      joueur: idDe(prenom),
      role: lignes[idDe(prenom)][1],
    })),
  };
  return figer({ ...modele, partie, etape: { phase: 'fin' } as const });
}

describe('partiePourHistorique', () => {
  it('note le rôle de chacun, le tour de vote des éliminés et le camp vainqueur', () => {
    const session = sessionFinie(
      [
        ['Alice', 'civil'],
        ['Bruno', 'intrus'],
        ['Chloé', 'civil'],
        ['David', 'dindon'],
        ['Emma', 'sans-mot'],
      ],
      ['Chloé', 'David', 'Bruno'],
      'civils',
    );
    assert.deepEqual(partiePourHistorique(session), {
      jeu: 'intrus',
      vainqueur: 'civils',
      joueurs: [
        { prenom: 'Alice', role: 'civil', tourElimination: null },
        { prenom: 'Bruno', role: 'intrus', tourElimination: 3 },
        { prenom: 'Chloé', role: 'civil', tourElimination: 1 },
        { prenom: 'David', role: 'dindon', tourElimination: 2 },
        { prenom: 'Emma', role: 'sans-mot', tourElimination: null },
      ],
    });
  });

  it('donne une entrée que l’historique sait relire, après une vraie partie', () => {
    const session = raterLaDevinette(eliminerRole(enVote(), 'intrus'));
    assert.equal(session.etape.phase, 'fin');
    const entree = partiePourHistorique(session);
    assert.equal(estHistorique(JSON.parse(JSON.stringify([entree]))), true);
    assert.equal(entree.vainqueur, 'civils');
    assert.deepEqual(
      entree.joueurs.filter((joueur) => joueur.tourElimination !== null),
      [
        {
          prenom: entree.joueurs.find((j) => j.role === 'intrus')?.prenom,
          role: 'intrus',
          tourElimination: 1,
        },
      ],
    );
  });

  it('refuse une partie qui n’est pas finie', () => {
    assert.throws(() => partiePourHistorique(enVote()));
  });
});
