import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../domaine/aides-test';
import {
  accuserTous,
  avecLesContrats,
  demarrer,
  distribuer,
  jouerLesPlis,
  mancheRacontee,
  partieFinie,
} from './aides-test';
import {
  accuser,
  choisirContrat,
  commencerLaManche,
  commencerLesPlis,
  confirmerLeCompte,
  devoiler,
  mancheEnCours,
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
  annonces: distribuer(),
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
});
