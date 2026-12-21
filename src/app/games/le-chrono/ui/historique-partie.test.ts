import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { estHistorique } from '../../../core/historique/historique';
import { titresDeLaSoiree } from '../../../core/historique/titres';
import { JEUX } from '../../registre';
import { figer } from '../domaine/aides-test';
import {
  demarrer,
  demarrerUneAnciennePartie,
  jouerJusquALaFin,
  jouerLaManche,
  mancheDeLExemple,
} from '../session/aides-test';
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

  it('classe chaque manche avec les cibles d’une partie enregistrée avec la série « petits »', () => {
    // Cibles 6, 8, 10 : Alice pile aux deux premières, Bruno pile à la troisième.
    let session = demarrerUneAnciennePartie('petits');
    for (const [alice, bruno] of [
      [6_000, 9_000],
      [8_000, 11_000],
      [5_000, 10_000],
    ]) {
      session = figer(mancheSuivante(jouerLaManche(session, alice, bruno, 1_000)));
    }
    assert.deepEqual(
      partiePourHistorique(session).joueurs.map(({ prenom, tourElimination }) => ({
        prenom,
        tourElimination,
      })),
      [
        { prenom: 'Alice', tourElimination: 3 },
        { prenom: 'Bruno', tourElimination: 1 },
        { prenom: 'Chloé', tourElimination: 1 },
      ],
    );
  });

  it('avec « Sans dépasser », compte une manche dépassée comme non remportée', () => {
    // Manche 1, cible 10 : Chloé dépasse, Alice la remporte. Ensuite, Chloé au plus près.
    let session = jouerLaManche(demarrer({ sansDepasser: true }), 9_800, 9_000, 10_010);
    session = jouerJusquALaFin(figer(mancheSuivante(session)));
    assert.deepEqual(
      partiePourHistorique(session).joueurs.map(({ prenom, tourElimination }) => ({
        prenom,
        tourElimination,
      })),
      [
        { prenom: 'Alice', tourElimination: 2 },
        { prenom: 'Bruno', tourElimination: 1 },
        { prenom: 'Chloé', tourElimination: 1 },
      ],
    );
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
