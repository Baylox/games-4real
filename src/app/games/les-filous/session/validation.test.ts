import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../domaine/aides-test';
import {
  accuserTous,
  avecLesContrats,
  choisirTous,
  demarrer,
  distribuer,
  jouerLesPlis,
  mancheRacontee,
  partieFinie,
  sansAnnonces,
} from './aides-test';
import {
  accuser,
  choisirContrat,
  commencerLaManche,
  commencerLesPlis,
  confirmerLeCompte,
  devoiler,
  mancheEnCours,
  noterAnnonce,
  noterPli,
  ouvrirLesAccusations,
  suite,
  verdictSuivant,
} from './session';
import type { Contrat } from '../domaine/types';
import type { Manche, SessionFilous } from './types';
import { estSessionFilous } from './validation';

const choix = commencerLaManche(avecLesContrats(demarrer()));
const plis = noterPli(commencerLesPlis(distribuer()), 0);
const debat = confirmerLeCompte(jouerLesPlis());
const accusation = accuser(ouvrirLesAccusations(debat), 3, 'dernier');

const ETAPES: Readonly<Record<string, SessionFilous>> = {
  donne: demarrer(),
  choix,
  'choix du deuxième': choisirContrat(choix, 'paire'),
  'première annonce': choisirTous(),
  'deuxième annonce': noterAnnonce(choisirTous(), 0, 'jumeau'),
  'annonces notées': distribuer(),
  plis,
  compte: jouerLesPlis(),
  debat,
  accusation,
  soupcons: accuserTous(),
  revelation: devoiler(accuserTous()),
  'deuxièmes soupçons': verdictSuivant(devoiler(accuserTous())),
  bilan: mancheRacontee(),
  'deuxième manche': suite(mancheRacontee(), mulberry32(2)),
  fin: partieFinie(),
};

const avecLaManche = (session: SessionFilous, manche: Partial<Manche>): unknown => ({
  ...session,
  manches: [...session.manches.slice(0, -1), { ...mancheEnCours(session), ...manche }],
});

describe('la relecture d’une partie enregistrée', () => {
  for (const [nom, session] of Object.entries(ETAPES)) {
    it(`accepte une partie arrêtée ici : ${nom}`, () => {
      assert.equal(estSessionFilous(JSON.parse(JSON.stringify(session))), true);
    });
  }

  it('accepte à chaque étape une partie enregistrée avant les annonces notées', () => {
    for (const [nom, session] of Object.entries(ETAPES)) {
      assert.equal(estSessionFilous(JSON.parse(JSON.stringify(sansAnnonces(session)))), true, nom);
    }
  });

  it('refuse ce qui n’est pas une partie', () => {
    for (const valeur of [null, undefined, 3, 'x', [], {}, { ...demarrer(), version: 0 }]) {
      assert.equal(estSessionFilous(valeur), false);
    }
    assert.equal(estSessionFilous({ ...demarrer(), manches: [] }), false);
    assert.equal(estSessionFilous({ ...demarrer(), etape: { phase: 'sieste' } }), false);
    assert.equal(
      estSessionFilous({ ...demarrer(), configuration: { prenoms: ['A'], objectif: 7 } }),
      false,
    );
  });

  it('refuse une partie enregistrée avec les anciennes règles : elle ne se compte plus', () => {
    for (const session of Object.values(ETAPES)) {
      assert.equal(estSessionFilous({ ...session, version: 1 }), false);
    }
  });

  it('refuse une manche abîmée', () => {
    const abimees: unknown[] = [
      avecLaManche(plis, { premier: 4 }),
      avecLaManche(plis, { plis: [9] }),
      avecLaManche(plis, { plis: [0, 0, 0, 0, 0, 0] }),
      avecLaManche(plis, { contrats: ['paire', null, 'discret', 'dernier'] }),
      avecLaManche(plis, { contrats: ['suiveur', 'gourmand', 'discret', 'dernier'] }),
      avecLaManche(plis, { annonces: ['jumeau', null, 'discret', 'discret'] }),
      avecLaManche(plis, { annonces: ['jumeau'] }),
      avecLaManche(plis, { annonces: ['jumeau', 'jumeau', 'jumeau', 'genereux' as Contrat] }),
      avecLaManche(plis, { annonces: null as unknown as Contrat[] }),
      avecLaManche(choisirTous(), { annonces: [null, 'jumeau', null, null] }),
      avecLaManche(choix, { annonces: ['jumeau', null, null, null] }),
      avecLaManche(plis, { offres: [] }),
      avecLaManche(debat, { plis: [0, 1] }),
      avecLaManche(accusation, { accusations: [null, null, null, null] }),
      avecLaManche(accusation, {
        accusations: [{ cible: 0, contrat: 'paire' }, null, null, null],
      }),
      avecLaManche(accusation, {
        accusations: [{ cible: 3, contrat: 'genereux' as Contrat }, null, null, null],
      }),
      { ...choix, etape: { phase: 'choix', joueur: 2 } },
      { ...accusation, etape: { phase: 'accusation', joueur: 8 } },
      { ...distribuer(), etape: { phase: 'revelation', joueur: 0 } },
      { ...distribuer(), etape: { phase: 'soupcons', joueur: 0 } },
      { ...mancheRacontee(), etape: { phase: 'fin' } },
      { ...demarrer(), manches: [mancheEnCours(demarrer()), mancheEnCours(demarrer())] },
    ];
    abimees.forEach((valeur, rang) => {
      assert.equal(estSessionFilous(valeur), false, `cas ${rang}`);
    });
  });

  it('refuse une manche passée restée incomplète', () => {
    const deuxieme = suite(mancheRacontee(), mulberry32(2));
    const [premiere] = deuxieme.manches;
    const avecLaPremiere = (manche: Partial<Manche>): unknown => ({
      ...deuxieme,
      manches: [{ ...premiere, ...manche }, ...deuxieme.manches.slice(1)],
    });
    assert.equal(estSessionFilous(avecLaPremiere({})), true);
    const abimees: unknown[] = [
      avecLaPremiere({ contrats: [null, ...premiere.contrats.slice(1)] }),
      avecLaPremiere({ annonces: [null, ...(premiere.annonces ?? []).slice(1)] }),
      avecLaPremiere({ accusations: [null, ...premiere.accusations.slice(1)] }),
      avecLaPremiere({ plis: premiere.plis.slice(1) }),
    ];
    abimees.forEach((valeur, rang) => {
      assert.equal(estSessionFilous(valeur), false, `cas ${rang}`);
    });
  });

  it('refuse une phase inconnue, même sur une manche racontée', () => {
    assert.equal(estSessionFilous({ ...mancheRacontee(), etape: { phase: 'sieste' } }), false);
    assert.equal(estSessionFilous({ ...mancheRacontee(), etape: {} }), false);
  });

  it('refuse une phase dont la manche n’est pas dans l’état attendu', () => {
    const sansContrat = [null, null, null, null];
    const abimees: Record<string, unknown> = {
      'donne avec un pli': avecLaManche(demarrer(), { plis: [0] }),
      'annonces avec un pli': avecLaManche(choisirTous(), { plis: [0] }),
      'annonces sans contrats': avecLaManche(choisirTous(), { contrats: sansContrat }),
      'débat avec une accusation': avecLaManche(debat, {
        accusations: [{ cible: 3, contrat: 'dernier' }, null, null, null],
      }),
      'accusation sans contrats': avecLaManche(accusation, { contrats: sansContrat }),
      'accusation avec deux plis': avecLaManche(accusation, { plis: [0, 1] }),
      'bilan sur une manche en cours': { ...plis, etape: { phase: 'bilan' } },
    };
    for (const [nom, valeur] of Object.entries(abimees)) {
      assert.equal(estSessionFilous(valeur), false, nom);
    }
  });

  it('refuse une étape qui a besoin d’un joueur sans en nommer un', () => {
    assert.equal(estSessionFilous({ ...choix, etape: { phase: 'choix' } }), false);
    assert.equal(
      estSessionFilous({ ...ouvrirLesAccusations(debat), etape: { phase: 'accusation' } }),
      false,
    );
    assert.equal(estSessionFilous({ ...accuserTous(), etape: { phase: 'soupcons' } }), false);
    assert.equal(
      estSessionFilous({ ...devoiler(accuserTous()), etape: { phase: 'revelation' } }),
      false,
    );
  });

  it('refuse une configuration que la partie n’accepterait pas', () => {
    const { configuration } = demarrer();
    assert.equal(
      estSessionFilous({ ...demarrer(), configuration: { ...configuration, objectif: 3 } }),
      false,
    );
    assert.equal(
      estSessionFilous({
        ...demarrer(),
        configuration: { ...configuration, prenoms: [1, 2, 3, 4] },
      }),
      false,
    );
  });

  it('refuse une manche à la forme impossible', () => {
    const [offre0, ...offres] = mancheEnCours(demarrer()).offres;
    const accusationsRacontees = mancheEnCours(mancheRacontee()).accusations;
    const avecUneAccusation = (accusation: unknown): unknown =>
      avecLaManche(mancheRacontee(), {
        accusations: [accusation, ...accusationsRacontees.slice(1)] as Manche['accusations'],
      });
    const abimees: Record<string, unknown> = {
      'offre en double': avecLaManche(demarrer(), {
        offres: [['paire', 'paire'], ...offres] as unknown as Manche['offres'],
      }),
      'offre de trois contrats': avecLaManche(demarrer(), {
        offres: [[...offre0, 'discret'], ...offres] as unknown as Manche['offres'],
      }),
      'offre au contrat inconnu': avecLaManche(demarrer(), {
        offres: [['paire', 'genereux'], ...offres] as unknown as Manche['offres'],
      }),
      'trois contrats': avecLaManche(demarrer(), { contrats: [null, null, null] }),
      'trois accusations': avecLaManche(demarrer(), { accusations: [null, null, null] }),
      'accusation d’une cible hors table': avecUneAccusation({ cible: 9, contrat: 'paire' }),
      'accusation d’une cible négative': avecUneAccusation({ cible: -1, contrat: 'paire' }),
      'pli décimal': avecLaManche(plis, { plis: [0.5] }),
      'pli négatif': avecLaManche(plis, { plis: [-1] }),
    };
    for (const [nom, valeur] of Object.entries(abimees)) {
      assert.equal(estSessionFilous(valeur), false, nom);
    }
  });
});
