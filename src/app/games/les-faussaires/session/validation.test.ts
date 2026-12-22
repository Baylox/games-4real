import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BRUNO,
  continuer,
  demarrer,
  EMMA,
  horloge,
  jouer,
  jouerLaJournee,
  passerLaNuit,
  toutLeMondeVote,
} from './aides-test';
import { faireConfiance, passerAuVote, poserLaCarte, voirTelegramme, voter } from './session';
import type { SessionFaussaires } from './types';
import { estSessionFaussaires } from './validation';

const relire = (session: unknown): unknown => JSON.parse(JSON.stringify(session));

function chaqueEtape(): SessionFaussaires[] {
  const debut = demarrer();
  const lu = voirTelegramme(debut);
  const confiance = poserLaCarte(lu, horloge);
  const suivant = faireConfiance(confiance, 2, horloge);
  const debat = passerLaNuit();
  const vote = passerAuVote(debat);
  const enPleinVote = voter(vote, 3);
  const egalite = [1, 0, 1, 1, 0, 0].reduce((session, suspect) => voter(session, suspect), vote);
  const revelation = jouerLaJournee(demarrer(), BRUNO);
  const deuxiemeNuit = continuer(revelation);
  return [
    debut,
    lu,
    confiance,
    suivant,
    debat,
    vote,
    enPleinVote,
    egalite,
    toutLeMondeVote(debat, BRUNO),
    revelation,
    deuxiemeNuit,
    passerLaNuit(deuxiemeNuit),
    jouer([0, BRUNO]),
    passerLaNuit(jouer([0, BRUNO])),
    jouer([BRUNO, EMMA]),
    jouer([0, BRUNO, 2]),
  ];
}

describe('estSessionFaussaires', () => {
  it('relit telle quelle une partie enregistrée, à chaque étape', () => {
    for (const session of chaqueEtape()) {
      assert.equal(estSessionFaussaires(relire(session)), true, JSON.stringify(session.etape));
    }
  });

  it('refuse ce qui n’est pas une partie', () => {
    for (const valeur of [null, 'nuit', [], {}, { version: 1 }]) {
      assert.equal(estSessionFaussaires(valeur), false);
    }
  });

  it('refuse une partie abîmée', () => {
    const debut = demarrer();
    const vote = passerAuVote(passerLaNuit());
    const abimees: unknown[] = [
      { ...debut, version: 99 },
      { ...debut, faussaires: [1] },
      { ...debut, faussaires: [1, 1] },
      { ...debut, faussaires: [1, 9] },
      { ...debut, premierAParler: 6 },
      { ...debut, nuits: [] },
      { ...debut, nuits: [{ telegrammes: [], confiances: [] }] },
      { ...debut, nuits: [...debut.nuits, ...debut.nuits] },
      { ...debut, etape: { phase: 'nuit', joueur: 7, temps: 'lecture', vu: false } },
      { ...debut, etape: { phase: 'nuit', joueur: 0, temps: 'autre', vu: false } },
      { ...debut, etape: { phase: 'debat', fin: 'bientôt' } },
      { ...debut, etape: { phase: 'revelation' } },
      { ...debut, etape: { phase: 'fin' } },
      { ...debut, etape: { phase: 'autre' } },
      { ...debut, configuration: { ...debut.configuration, discussion: 60 } },
      { ...vote, votes: [0, 1] },
      { ...vote, votes: [0, null, null, null, null, null] },
      { ...vote, etape: { phase: 'depouillement', designe: 2 } },
      { ...vote, etape: { phase: 'egalite', exAequo: [2] } },
      { ...vote, etape: { phase: 'egalite', exAequo: [2, 9] } },
      { ...jouer([0, 2]), jours: [{ votes: [1, 0, 1, 1, 1, 1], designe: 1 }] },
    ];
    for (const abimee of abimees) {
      assert.equal(estSessionFaussaires(relire(abimee)), false, JSON.stringify(abimee));
    }
  });
});
