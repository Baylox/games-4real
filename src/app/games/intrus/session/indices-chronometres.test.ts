import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer, horlogeFigee, mulberry32, prenoms } from '../domaine/aides-test';
import { demarrer, distribuerTout, idsDeRole } from './aides-test';
import { ErreurSession, type CodeErreurSession } from './erreurs';
import { chronoALancer, paroleEnCours } from './lecture';
import {
  arriverSurLEcran,
  continuerApresRevelation,
  eliminer,
  lancerLeChrono,
  passerAuVote,
  passerLaParole,
  toucherDuPouce,
} from './session';
import type { SessionIntrus } from './types';
import { estSessionIntrus } from './validation';

const erreurSession =
  (code: CodeErreurSession) =>
  (erreur: unknown): boolean =>
    erreur instanceof ErreurSession && erreur.code === code;

const DEBUT = 1_700_000_000_000;

/** Cinq joueurs, indices chronométrés : l'écran des indices vient d'arriver, rien ne court encore. */
const avantLeChrono = (): SessionIntrus =>
  figer(
    arriverSurLEcran(
      distribuerTout(
        demarrer({ prenoms: prenoms(5), indicesChronometres: true }, mulberry32(41)),
        mulberry32(42),
      ),
      horlogeFigee(DEBUT - 60_000),
    ),
  );

/** Le chrono du premier joueur est parti à DEBUT. */
const auxIndices = (): SessionIntrus =>
  figer(toucherDuPouce(avantLeChrono(), lancerLeChrono, horlogeFigee(DEBUT)));

const ordre = (session: SessionIntrus): readonly number[] =>
  session.etape.phase === 'indices' ? session.etape.ordre : [];

/** Passe la parole jusqu'au dernier joueur de l'ordre. */
const jusquAuDernier = (session: SessionIntrus): SessionIntrus =>
  ordre(session)
    .slice(1)
    .reduce((courante) => passerLaParole(courante), session);

const relire = (session: SessionIntrus): unknown => JSON.parse(JSON.stringify(session));

describe('indices chronométrés', () => {
  it('laisse la table lire l’écran des indices : aucun chrono ne court avant qu’on le lance', () => {
    const session = avantLeChrono();

    assert.equal(paroleEnCours(session), null);
    assert.equal(chronoALancer(session), true);
    assert.equal(estSessionIntrus(relire(session)), true);
    assert.throws(() => passerLaParole(session), erreurSession('PAROLE_INCORRECTE'));
    assert.throws(() => passerAuVote(session, horlogeFigee()), erreurSession('PAROLE_INCORRECTE'));
  });

  it('ne lance le chrono qu’une fois par tour, et jamais sans la variante', () => {
    assert.equal(chronoALancer(auxIndices()), false);
    assert.throws(() => lancerLeChrono(auxIndices()), erreurSession('PAROLE_INCORRECTE'));
    const sans = distribuerTout(demarrer({ prenoms: prenoms(5) }));
    assert.equal(chronoALancer(sans), false);
    assert.throws(() => lancerLeChrono(sans), erreurSession('PAROLE_INCORRECTE'));
  });

  it('donne la parole au premier joueur de l’ordre, chrono parti au toucher', () => {
    const session = auxIndices();
    const [premier, second] = ordre(session);

    assert.equal(session.etape.phase === 'indices' && session.etape.parole, 0);
    assert.deepEqual(paroleEnCours(session), {
      joueur: { id: premier, prenom: session.partie.joueurs[premier].prenom },
      suivant: { id: second, prenom: session.partie.joueurs[second].prenom },
      debut: DEBUT,
    });
  });

  it('n’existe pas sans la variante', () => {
    const session = distribuerTout(demarrer({ prenoms: prenoms(5) }));

    assert.equal(paroleEnCours(session), null);
    assert.equal('parole' in session.etape, false);
    assert.throws(() => passerLaParole(session), erreurSession('PAROLE_INCORRECTE'));
  });

  it('passe la parole au joueur suivant, dont le chrono repart du toucher', () => {
    const session = auxIndices();
    const [, second, troisieme] = ordre(session);

    const suivante = toucherDuPouce(session, passerLaParole, horlogeFigee(DEBUT + 12_000));

    assert.equal(suivante.etape.phase === 'indices' && suivante.etape.parole, 1);
    assert.deepEqual(paroleEnCours(suivante), {
      joueur: { id: second, prenom: suivante.partie.joueurs[second].prenom },
      suivant: { id: troisieme, prenom: suivante.partie.joueurs[troisieme].prenom },
      debut: DEBUT + 12_000,
    });
  });

  it('ne passe la parole à personne après le dernier, qui mène au vote', () => {
    const dernier = jusquAuDernier(auxIndices());

    assert.equal(paroleEnCours(dernier)?.suivant, null);
    assert.throws(() => passerLaParole(dernier), erreurSession('PAROLE_INCORRECTE'));
    assert.equal(passerAuVote(dernier, horlogeFigee()).etape.phase, 'vote');
  });

  it('ne passe au vote qu’une fois que tout le monde a eu la parole', () => {
    assert.throws(
      () => passerAuVote(auxIndices(), horlogeFigee()),
      erreurSession('PAROLE_INCORRECTE'),
    );
  });

  it('attend de nouveau la table à chaque tour', () => {
    const vote = passerAuVote(jusquAuDernier(auxIndices()), horlogeFigee());
    const civil = idsDeRole(vote, 'civil')[0];

    const tour2 = continuerApresRevelation(eliminer(vote, civil), mulberry32(5));

    assert.equal(chronoALancer(tour2), true);
    assert.equal(paroleEnCours(tour2), null);
    assert.equal(ordre(tour2).length, 4);
  });

  it('n’a pas de début de chrono pour une session sans instant d’arrivée', () => {
    const sansArrivee: SessionIntrus = { ...auxIndices(), arriveeEcran: undefined };

    assert.equal(paroleEnCours(sansArrivee)?.debut, null);
  });

  describe('persistance', () => {
    it('garde la parole en cours après un rechargement', () => {
      const session = passerLaParole(auxIndices());

      assert.equal(estSessionIntrus(relire(session)), true);
      assert.deepEqual(relire(session), session);
    });

    it('accepte une session enregistrée avant la variante', () => {
      const ancienne = distribuerTout(demarrer({ prenoms: prenoms(5) }));

      assert.equal('indicesChronometres' in ancienne.configuration, false);
      assert.equal(estSessionIntrus(relire(ancienne)), true);
    });

    type Brut = { etape: Record<string, unknown>; configuration: Record<string, unknown> };
    const altere = (session: SessionIntrus, modifier: (brut: Brut) => void): unknown => {
      const brut = relire(session) as Brut;
      modifier(brut);
      return brut;
    };

    it('refuse une parole sans la variante', () => {
      assert.equal(
        estSessionIntrus(
          altere(distribuerTout(demarrer()), (brut) => (brut['etape']['parole'] = 0)),
        ),
        false,
      );
    });

    it('refuse une parole hors de l’ordre du tour ou un réglage illisible', () => {
      for (const parole of [-1, 5, 1.5, '1', null]) {
        assert.equal(
          estSessionIntrus(altere(auxIndices(), (brut) => (brut['etape']['parole'] = parole))),
          false,
          String(parole),
        );
      }
      assert.equal(
        estSessionIntrus(
          altere(auxIndices(), (brut) => (brut['configuration']['indicesChronometres'] = 'oui')),
        ),
        false,
      );
    });
  });
});
