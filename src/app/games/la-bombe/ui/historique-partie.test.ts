import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { estHistorique, type PartieJouee } from '../../../core/historique/historique';
import { titresDeLaSoiree } from '../../../core/historique/titres';
import { JEUX } from '../../registre';
import { figer, horlogeFigee, mulberry32, prenoms } from '../domaine/aides-test';
import { allumer, demarrer, exploser, jouerJusquALaFin, suivante } from '../session/aides-test';
import { passerLeTelephone } from '../session/session';
import type { SessionBombe } from '../session/types';
import { JEU_BOMBE, partiePourHistorique } from './historique-partie';

function passer(session: SessionBombe): SessionBombe {
  return figer(passerLeTelephone(session, mulberry32(5), horlogeFigee(session.dernierGeste + 600)));
}

/** Manche 1 : Alice. Manche 2 : Alice passe à Bruno. Manche 3 : Bruno garde la bombe. */
function partieATroisManches(): SessionBombe {
  let session = suivante(exploser(allumer(demarrer({ prenoms: prenoms(3), manches: 3 }))));
  session = suivante(exploser(passer(allumer(session))));
  return suivante(exploser(allumer(session)));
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
    assert.equal(JEU_BOMBE, 'la-bombe');
    assert.ok(JEUX.some((jeu) => jeu.id === JEU_BOMBE));
    assert.equal(partiePourHistorique(partieATroisManches()).jeu, JEU_BOMBE);
  });

  it('retient le gagnant et la première manche perdue par chacun', () => {
    assert.deepEqual(partiePourHistorique(partieATroisManches()), {
      jeu: 'la-bombe',
      vainqueur: 'gagnant',
      joueurs: [
        { prenom: 'Alice', role: 'joueur', tourElimination: 1 },
        { prenom: 'Bruno', role: 'joueur', tourElimination: 2 },
        { prenom: 'Chloé', role: 'gagnant', tourElimination: null },
      ],
    });
  });

  it('ne retient comme gagnant que le vainqueur du départage', () => {
    // Alice garde la bombe à chaque manche, puis Bruno au départage : Chloé gagne seule.
    const partie = partiePourHistorique(
      jouerJusquALaFin(demarrer({ prenoms: prenoms(3), manches: 3 })),
    );

    assert.deepEqual(partie.joueurs, [
      { prenom: 'Alice', role: 'joueur', tourElimination: 1 },
      { prenom: 'Bruno', role: 'joueur', tourElimination: null },
      { prenom: 'Chloé', role: 'gagnant', tourElimination: null },
    ]);
  });

  it('donne une partie que l’historique de la soirée accepte', () => {
    assert.equal(estHistorique([partiePourHistorique(partieATroisManches())]), true);
    assert.equal(estHistorique([partiePourHistorique(jouerJusquALaFin(demarrer()))]), true);
  });

  it('ne se lit qu’à la fin de la partie', () => {
    assert.throws(() => partiePourHistorique(demarrer()));
  });

  it('ne fausse pas les titres de la soirée, qui ne comptent que L’intrus', () => {
    const intrus = [partieDeLIntrus('Alice'), partieDeLIntrus('Bruno'), partieDeLIntrus('Chloé')];
    const bombes = Array.from({ length: 5 }, () => partiePourHistorique(partieATroisManches()));

    assert.deepEqual(titresDeLaSoiree(bombes), []);
    assert.deepEqual(titresDeLaSoiree([...bombes.slice(0, 2), ...intrus.slice(0, 2)]), []);
    assert.deepEqual(
      titresDeLaSoiree([bombes[0], intrus[0], bombes[1], intrus[1], intrus[2], ...bombes]),
      titresDeLaSoiree(intrus),
    );
    assert.ok(titresDeLaSoiree(intrus).length > 0);
  });
});
