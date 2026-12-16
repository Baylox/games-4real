import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { estHistorique } from '../../../core/historique/historique';
import { figer, horlogeFigee, mulberry32, prenoms } from '../domaine/aides-test';
import type { Partie, Role, Vainqueur } from '../domaine/types';
import { eliminerRole, enVote, raterLaDevinette } from '../session/aides-test';
import { continuerApresRevelation, eliminer, passerAuVote } from '../session/session';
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

  it('donne aux deux inséparables sortis ensemble le même numéro de vote, sans décaler les votes suivants', () => {
    const alea = mulberry32(51);
    const tour = (session: SessionIntrus): SessionIntrus =>
      passerAuVote(continuerApresRevelation(session, alea), horlogeFigee());
    const depart = enVote({ prenoms: prenoms(6), inseparables: true }, alea);
    const seul = depart.partie.joueurs.find(
      (joueur) => joueur.role === 'civil' && joueur.inseparable === undefined,
    );
    const lies = depart.partie.joueurs.filter((joueur) => joueur.inseparable !== undefined);
    const intrus = depart.partie.joueurs.find((joueur) => joueur.role === 'intrus');
    assert.ok(seul && intrus && lies.length === 2);

    const apresSeul = tour(eliminer(depart, seul.id));
    const apresPaire = tour(eliminer(apresSeul, lies[1].id));
    const fin = raterLaDevinette(eliminer(apresPaire, intrus.id), alea);
    assert.equal(fin.etape.phase, 'fin');
    const entree = partiePourHistorique(fin);

    const ligne = (prenom: string) => entree.joueurs.find((joueur) => joueur.prenom === prenom);
    assert.equal(ligne(seul.prenom)?.tourElimination, 1);
    for (const inseparable of lies) {
      assert.deepEqual(ligne(inseparable.prenom), {
        prenom: inseparable.prenom,
        role: 'civil',
        tourElimination: 2,
      });
    }
    assert.equal(ligne(intrus.prenom)?.tourElimination, 3);
    assert.equal(entree.joueurs.filter((joueur) => joueur.tourElimination === null).length, 2);
    assert.equal(estHistorique(JSON.parse(JSON.stringify([entree]))), true);
  });

  it('refuse une partie qui n’est pas finie', () => {
    assert.throws(() => partiePourHistorique(enVote()));
  });
});
