import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configuration, DONNEES, mulberry32 } from '../domaine/aides-test';
import type { DonneesPaires, Paire } from '../domaine/types';
import { donneesAvecFamille, ID_CATEGORIE_FAMILLE } from './mots-famille';
import { rejouerAvecFamille } from './rejouer-avec-famille';
import { demarrerSession } from './session';
import type { SessionIntrus } from './types';
import { estSessionIntrus } from './validation';

const MAMIE: Paire = ['Mamie Jeanne', 'Tata Odile'];
const VACANCES: Paire = ['La Baule', 'Arcachon'];

/** Mène la session jusqu'à l'écran de fin, sans se soucier de qui gagne. */
function terminer(session: SessionIntrus): SessionIntrus {
  const partie = { ...session.partie, statut: 'terminee', vainqueur: 'civils' } as const;
  return { ...session, partie, etape: { phase: 'fin' } };
}

describe('mots de la famille : partie suivante', () => {
  const reglages = configuration({ categories: [ID_CATEGORIE_FAMILLE] });

  it('rejoue avec les paires de la famille du moment', () => {
    const finie = terminer(
      demarrerSession(reglages, donneesAvecFamille(DONNEES, [MAMIE]), [], mulberry32(1)),
    );

    const suivante = rejouerAvecFamille(finie, DONNEES, [MAMIE, VACANCES], mulberry32(2));

    assert.equal(suivante.partie.paire.identifiant, `${ID_CATEGORIE_FAMILLE}:La Baule/Arcachon`);
    assert.deepEqual(suivante.configuration.categories, [ID_CATEGORIE_FAMILLE]);
  });

  it('rejoue sans la catégorie de la famille quand toutes ses paires ont été retirées', () => {
    const [premiereCategorie] = DONNEES.categories;
    const finie = terminer(
      demarrerSession(
        configuration({ categories: [ID_CATEGORIE_FAMILLE, premiereCategorie.id] }),
        donneesAvecFamille(DONNEES, [MAMIE]),
        [],
        mulberry32(1),
      ),
    );

    const suivante = rejouerAvecFamille(finie, DONNEES, [], mulberry32(2));

    assert.deepEqual(suivante.configuration.categories, [premiereCategorie.id]);
    assert.equal(suivante.partie.paire.idCategorie, premiereCategorie.id);
  });

  it('rejoue avec toutes les catégories du jeu quand il ne restait que les mots de la famille, retirés depuis', () => {
    const finie = terminer(
      demarrerSession(reglages, donneesAvecFamille(DONNEES, [MAMIE]), [], mulberry32(1)),
    );

    const suivante = rejouerAvecFamille(finie, DONNEES, [], mulberry32(2));

    assert.deepEqual(
      suivante.configuration.categories,
      DONNEES.categories.filter((c) => c.paires.length > 0).map((c) => c.id),
    );
  });
});

describe('ancienne catégorie « Pour les petits », retirée du jeu', () => {
  /** Les mots tels qu’ils étaient quand la partie a été lancée. */
  const ANCIENNES_DONNEES: DonneesPaires = {
    categories: [
      ...DONNEES.categories,
      { id: 'pour-les-petits', nom: 'Pour les petits', paires: [['Chaton', 'Chiot']] },
    ],
  };
  const lancer = (categories: readonly string[]): SessionIntrus =>
    demarrerSession(configuration({ categories }), ANCIENNES_DONNEES, [], mulberry32(1));

  it('laisse une partie enregistrée se reprendre et se finir avec ses mots', () => {
    const enCours = JSON.parse(JSON.stringify(lancer(['pour-les-petits']))) as unknown;

    assert.ok(estSessionIntrus(enCours));
    assert.deepEqual([enCours.partie.paire.motCivil, enCours.partie.paire.motIntrus].sort(), [
      'Chaton',
      'Chiot',
    ]);
  });

  it('rejoue avec toutes les catégories du jeu quand il ne restait qu’elle', () => {
    const finie = terminer(lancer(['pour-les-petits']));

    const suivante = rejouerAvecFamille(finie, DONNEES, [], mulberry32(2));

    assert.deepEqual(
      suivante.configuration.categories,
      DONNEES.categories.filter((c) => c.paires.length > 0).map((c) => c.id),
    );
  });

  it('rejoue avec les autres catégories cochées', () => {
    const [premiereCategorie] = DONNEES.categories;
    const finie = terminer(lancer(['pour-les-petits', premiereCategorie.id]));

    const suivante = rejouerAvecFamille(finie, DONNEES, [], mulberry32(2));

    assert.deepEqual(suivante.configuration.categories, [premiereCategorie.id]);
    assert.equal(suivante.partie.paire.idCategorie, premiereCategorie.id);
  });
});
