import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BRUNO,
  confier,
  continuer,
  demarrer,
  demarrerA4,
  demarrerA5,
  EMMA,
  horloge,
  jouer,
  jouerA4,
  jouerLaJournee,
  jusquAuSecondDebatA4,
  MAINTENANT,
  passerLaNuit,
  toutLeMondeDesigne,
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
  const confirmation = faireConfiance(confiance, 2, () => 0);
  const suivant = confier(confiance, 2);
  const complice = faireConfiance(poserLaCarte(voirTelegramme(suivant), horloge), EMMA, () => 0);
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
    confirmation,
    voirTelegramme(confirmation),
    suivant,
    complice,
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

function chaqueEtapeDUnePetiteTable(): SessionFaussaires[] {
  const debatA5 = passerLaNuit(demarrerA5());
  const secondDebatA4 = jusquAuSecondDebatA4();
  return [
    demarrerA5(),
    debatA5,
    passerAuVote(debatA5),
    toutLeMondeDesigne(debatA5, BRUNO),
    jouer([BRUNO], undefined, demarrerA5()),
    jouer([BRUNO, 0, EMMA], undefined, demarrerA5()),
    demarrerA4(),
    passerLaNuit(demarrerA4()),
    secondDebatA4,
    passerAuVote(secondDebatA4),
    toutLeMondeDesigne(secondDebatA4, BRUNO),
    toutLeMondeDesigne(secondDebatA4, 0),
    jouerA4(BRUNO),
    jouerA4(0),
  ];
}

describe('estSessionFaussaires', () => {
  it('relit telle quelle une partie à 4 ou à 5, à chaque étape', () => {
    for (const session of chaqueEtapeDUnePetiteTable()) {
      assert.equal(estSessionFaussaires(relire(session)), true, JSON.stringify(session.etape));
    }
  });

  it('refuse une partie qui ne suit pas les règles de sa table', () => {
    const a4 = demarrerA4();
    const debatA4 = passerLaNuit(a4);
    const debatA5 = passerLaNuit(demarrerA5());
    const finA4 = jouerA4(BRUNO);
    const abimees: unknown[] = [
      { ...a4, faussaires: [0, 1] },
      { ...demarrerA5(), faussaires: [1] },
      { ...debatA4, etape: { phase: 'designation' } },
      { ...debatA5, etape: { phase: 'vote', joueur: 0 } },
      { ...debatA4, etape: { phase: 'revelation' } },
      { ...passerLaNuit(), etape: { phase: 'designation' } },
      { ...finA4, nuits: [...finA4.nuits, finA4.nuits[1]] },
      { ...finA4, nuits: finA4.nuits.slice(0, 1) },
      { ...finA4, jours: [] },
    ];
    for (const abimee of abimees) {
      assert.equal(estSessionFaussaires(relire(abimee)), false, JSON.stringify(abimee));
    }
  });

  it('relit telle quelle une partie enregistrée, à chaque étape', () => {
    for (const session of chaqueEtape()) {
      assert.equal(estSessionFaussaires(relire(session)), true, JSON.stringify(session.etape));
    }
  });

  it('relit une partie enregistrée avant les confirmations, même si un complice a été touché', () => {
    const debat = passerLaNuit();
    const confiances = debat.nuits[0].confiances.map((choix, id) => (id === BRUNO ? EMMA : choix));
    const ancienne = relire({ ...debat, nuits: [{ ...debat.nuits[0], confiances }] });
    assert.ok(estSessionFaussaires(ancienne));
    const lendemain = continuer(toutLeMondeDesigne(ancienne, 0));
    const truques = lendemain.nuits[1].telegrammes.filter(({ truque }) => truque);
    assert.deepEqual(truques.flatMap(({ par }) => par).sort(), [BRUNO, EMMA]);
  });

  it('refuse ce qui n’est pas une partie', () => {
    for (const valeur of [null, 'nuit', [], {}, { version: 1 }]) {
      assert.equal(estSessionFaussaires(valeur), false);
    }
  });

  it('refuse une partie abîmée', () => {
    const debut = demarrer();
    const vote = passerAuVote(passerLaNuit());
    const enPleinVote = voter(vote, 3);
    const egalite = [1, 0, 1, 1, 0, 0].reduce((session, suspect) => voter(session, suspect), vote);
    const faite = faireConfiance(poserLaCarte(voirTelegramme(debut), horloge), 2, () => 0);
    const confirmation = { phase: 'nuit', joueur: 0, temps: 'confirmation', vu: false };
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
      { ...debut, etape: confirmation },
      { ...faite, etape: { ...confirmation, complice: 9 } },
      { ...debut, etape: { phase: 'debat', fin: 'bientôt' } },
      { ...debut, etape: { phase: 'revelation' } },
      { ...debut, etape: { phase: 'fin' } },
      { ...debut, etape: { phase: 'autre' } },
      { ...debut, configuration: { ...debut.configuration, discussion: 60 } },
      { ...vote, votes: [0, 1] },
      { ...enPleinVote, votes: [0, null, null, null, null, null] },
      { ...vote, etape: { phase: 'depouillement', designe: 2 } },
      { ...egalite, etape: { phase: 'egalite', exAequo: [2] } },
      { ...vote, etape: { phase: 'egalite', exAequo: [2, 9] } },
      { ...jouer([0, 2]), jours: [{ votes: [1, 0, 1, 1, 1, 1], designe: 1 }] },
      { ...jouerLaJournee(demarrer(), 0), etape: { phase: 'fin' } },
      { ...continuer(jouerLaJournee(demarrer(), 0)), etape: { phase: 'revelation' } },
    ];
    for (const abimee of abimees) {
      assert.equal(estSessionFaussaires(relire(abimee)), false, JSON.stringify(abimee));
    }
  });

  it('refuse chaque défaut seul, à partir d’une étape valide', () => {
    const enPleinVote = voter(passerAuVote(passerLaNuit()), 3);
    const debut = demarrer();
    const [premier, second, ...autres] = debut.nuits[0].telegrammes;
    const apresBruno = toutLeMondeVote(passerLaNuit(jouer([BRUNO])), 0);
    const perdue = jouer([0, 2]);
    for (const valide of [enPleinVote, debut, apresBruno, perdue]) {
      assert.equal(estSessionFaussaires(relire(valide)), true, JSON.stringify(valide.etape));
    }
    const abimees: [string, unknown][] = [
      ['voix d’un votant suivant', { ...enPleinVote, votes: [3, null, 0, null, null, null] }],
      [
        'voix d’un faussaire démasqué',
        { ...apresBruno, votes: apresBruno.votes.map((choix, id) => (id === BRUNO ? 0 : choix)) },
      ],
      [
        'télégrammes intervertis',
        { ...debut, nuits: [{ ...debut.nuits[0], telegrammes: [second, premier, ...autres] }] },
      ],
      [
        'télégramme manquant',
        {
          ...debut,
          nuits: [{ ...debut.nuits[0], telegrammes: debut.nuits[0].telegrammes.slice(0, -1) }],
        },
      ],
      [
        'partie gagnée remise en débat',
        {
          ...perdue,
          nuits: [...perdue.nuits, perdue.nuits[1]],
          votes: perdue.votes.map(() => null),
          etape: { phase: 'debat', fin: MAINTENANT },
        },
      ],
    ];
    for (const [defaut, abimee] of abimees) {
      assert.equal(estSessionFaussaires(relire(abimee)), false, defaut);
    }
  });
});
