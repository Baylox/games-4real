import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer, mulberry32, prenoms } from '../domaine/aides-test';
import { demarrer, enVote } from './aides-test';
import { ErreurSession, type CodeErreurSession } from './erreurs';
import { etatDuVoteSecret, joueurADistribuer, resultatDeLaPartie } from './lecture';
import type { SessionIntrus } from './types';
import { estSessionIntrus } from './validation';
import {
  commencerVoteSecret,
  eliminerLeDesigne,
  enqueter,
  prendreLeTelephone,
  votants,
  voterEnSecret,
} from './vote-secret';

const erreurSession =
  (code: CodeErreurSession) =>
  (erreur: unknown): boolean =>
    erreur instanceof ErreurSession && erreur.code === code;

const CONFIGURATION = { prenoms: prenoms(6), enqueteur: true, voteSecret: true } as const;

const auVote = (): SessionIntrus => enVote(CONFIGURATION, mulberry32(51));

const idEnqueteur = (session: SessionIntrus): number =>
  session.partie.joueurs.findIndex((joueur) => joueur.enqueteur === true);

/** Un autre joueur en jeu que `votant` et que `evite`, pour un vote sans conséquence. */
const autreQue = (session: SessionIntrus, votant: number, evite = -1): number =>
  votants(session).find((id) => id !== votant && id !== evite) ?? -1;

/** Le téléphone fait le tour jusqu'à l'enquêteur, qui tient le téléphone devant son bulletin. */
function bulletinDeLEnqueteur(session: SessionIntrus = auVote()): SessionIntrus {
  const enqueteur = idEnqueteur(session);
  let courante = commencerVoteSecret(session);
  for (const votant of votants(courante)) {
    courante = prendreLeTelephone(courante);
    if (votant === enqueteur) {
      return figer(courante);
    }
    courante = voterEnSecret(courante, autreQue(courante, votant, enqueteur));
  }
  throw new Error('enquêteur introuvable');
}

const relire = (session: SessionIntrus): unknown => JSON.parse(JSON.stringify(session));

describe('enquêteur', () => {
  it('lit qu’il est l’enquêteur sous son mot, et lui seul', () => {
    const session = demarrer(CONFIGURATION, mulberry32(51));
    const enqueteur = idEnqueteur(session);
    for (const joueur of session.partie.joueurs) {
      const papier = joueurADistribuer({
        ...session,
        etape: { phase: 'distribution', joueur: joueur.id, motVu: false },
      });
      assert.equal(papier.enqueteur, joueur.id === enqueteur, joueur.prenom);
    }
  });

  it('peut enquêter sur un joueur en jeu, sauf lui-même, depuis son bulletin secret', () => {
    const bulletin = bulletinDeLEnqueteur();
    const enqueteur = idEnqueteur(bulletin);

    const etat = etatDuVoteSecret(bulletin);
    assert.equal(etat?.etape, 'bulletin');
    assert.deepEqual(etat?.etape === 'bulletin' && etat.enquete, {
      etat: 'possible',
      joueurs: votants(bulletin)
        .filter((id) => id !== enqueteur)
        .map((id) => ({ id, prenom: bulletin.partie.joueurs[id].prenom })),
    });
  });

  it('ne propose aucune enquête aux autres votants', () => {
    const session = prendreLeTelephone(commencerVoteSecret(auVote()));
    const etat = etatDuVoteSecret(session);

    assert.notEqual(votants(session)[0], idEnqueteur(session));
    assert.equal(etat?.etape === 'bulletin' && etat.enquete, null);
    assert.throws(() => enqueter(session, 1), erreurSession('ENQUETE_INCORRECTE'));
  });

  it('apprend si le joueur choisi a le mot des civils, puis vote comme les autres', () => {
    const bulletin = bulletinDeLEnqueteur();
    const enqueteur = idEnqueteur(bulletin);
    const intrus = bulletin.partie.joueurs.find((joueur) => joueur.role === 'intrus')?.id ?? -1;

    const apres = enqueter(bulletin, intrus);

    assert.deepEqual(apres.enquete, { cible: intrus });
    const etat = etatDuVoteSecret(apres);
    assert.deepEqual(etat?.etape === 'bulletin' && etat.enquete, {
      etat: 'faite',
      cible: { id: intrus, prenom: apres.partie.joueurs[intrus].prenom },
      aLeMotDesCivils: false,
    });
    const vote = voterEnSecret(apres, autreQue(apres, enqueteur));
    assert.equal(etatDuVoteSecret(vote)?.etape === 'bulletin', false);
  });

  it('répond oui pour un civil', () => {
    const bulletin = bulletinDeLEnqueteur();
    const enqueteur = idEnqueteur(bulletin);
    const civil =
      bulletin.partie.joueurs.find(
        (joueur) => joueur.role === 'civil' && joueur.id !== enqueteur && !joueur.elimine,
      )?.id ?? -1;

    const etat = etatDuVoteSecret(enqueter(bulletin, civil));

    assert.equal(
      etat?.etape === 'bulletin' && etat.enquete?.etat === 'faite' && etat.enquete.aLeMotDesCivils,
      true,
    );
  });

  it('n’enquête qu’une fois dans la partie, ni sur lui-même, ni avant « C’est moi »', () => {
    const bulletin = bulletinDeLEnqueteur();
    const enqueteur = idEnqueteur(bulletin);
    const cible = autreQue(bulletin, enqueteur);

    assert.throws(() => enqueter(bulletin, enqueteur), erreurSession('ENQUETE_INCORRECTE'));
    assert.throws(
      () => enqueter(enqueter(bulletin, cible), cible),
      erreurSession('ENQUETE_INCORRECTE'),
    );
    assert.throws(
      () =>
        enqueter(
          {
            ...bulletin,
            etape: {
              phase: 'vote',
              scrutin: { candidats: votants(bulletin), voix: [], enMain: false, revote: false },
            },
          },
          cible,
        ),
      erreurSession('ENQUETE_INCORRECTE'),
    );
  });

  it('dit à l’écran de fin qui était l’enquêteur', () => {
    const vote = auVote();
    const intrus = vote.partie.joueurs.find((joueur) => joueur.role === 'intrus')?.id ?? -1;
    let scrutin = commencerVoteSecret(vote);
    for (const votant of votants(scrutin)) {
      scrutin = voterEnSecret(
        prendreLeTelephone(scrutin),
        votant === intrus ? autreQue(scrutin, intrus) : intrus,
      );
    }
    const devinette = eliminerLeDesigne(scrutin);
    assert.equal(devinette.etape.phase, 'revelation');
    const fin: SessionIntrus = {
      ...devinette,
      partie: { ...devinette.partie, statut: 'terminee', vainqueur: 'civils' },
      etape: { phase: 'fin' },
    };

    const joueurs = resultatDeLaPartie(fin).joueurs;
    assert.deepEqual(
      joueurs.filter((joueur) => joueur.enqueteur).map((joueur) => joueur.id),
      [idEnqueteur(vote)],
    );
  });

  describe('persistance', () => {
    it('garde l’enquête faite après un rechargement', () => {
      const bulletin = bulletinDeLEnqueteur();
      const apres = enqueter(bulletin, autreQue(bulletin, idEnqueteur(bulletin)));

      assert.equal(estSessionIntrus(relire(apres)), true);
      assert.deepEqual(relire(apres), apres);
    });

    it('accepte une session enregistrée avant l’enquêteur', () => {
      const ancienne = enVote({ prenoms: prenoms(6) }, mulberry32(51));

      assert.equal('enqueteur' in ancienne.configuration, false);
      assert.equal(estSessionIntrus(relire(ancienne)), true);
    });

    type Brut = {
      configuration: Record<string, unknown>;
      partie: { joueurs: Record<string, unknown>[] };
      enquete?: unknown;
    };
    const altere = (session: SessionIntrus, modifier: (brut: Brut) => void): unknown => {
      const brut = relire(session) as Brut;
      modifier(brut);
      return brut;
    };

    it('refuse une enquête sur l’enquêteur lui-même, hors de la table, ou sans l’option', () => {
      const session = auVote();
      const enqueteur = idEnqueteur(session);
      assert.equal(
        estSessionIntrus(altere(session, (brut) => (brut.enquete = { cible: enqueteur }))),
        false,
      );
      assert.equal(
        estSessionIntrus(altere(session, (brut) => (brut.enquete = { cible: 9 }))),
        false,
      );
      assert.equal(estSessionIntrus(altere(session, (brut) => (brut.enquete = 2))), false);
      const sansOption = enVote({ prenoms: prenoms(6), voteSecret: true }, mulberry32(51));
      assert.equal(
        estSessionIntrus(altere(sansOption, (brut) => (brut.enquete = { cible: 1 }))),
        false,
      );
    });

    it('refuse un enquêteur qui n’est pas un civil ordinaire, deux enquêteurs, ou aucun avec l’option', () => {
      const session = auVote();
      const enqueteur = idEnqueteur(session);
      const intrus = session.partie.joueurs.find((joueur) => joueur.role === 'intrus')?.id ?? -1;
      const autre = autreQue(session, enqueteur, intrus);

      assert.equal(
        estSessionIntrus(
          altere(session, (brut) => delete brut.partie.joueurs[enqueteur]['enqueteur']),
        ),
        false,
      );
      assert.equal(
        estSessionIntrus(
          altere(session, (brut) => (brut.partie.joueurs[autre]['enqueteur'] = true)),
        ),
        false,
      );
      assert.equal(
        estSessionIntrus(
          altere(session, (brut) => {
            delete brut.partie.joueurs[enqueteur]['enqueteur'];
            brut.partie.joueurs[intrus]['enqueteur'] = true;
          }),
        ),
        false,
      );
      assert.equal(
        estSessionIntrus(altere(session, (brut) => (brut.configuration['enqueteur'] = false))),
        false,
      );
    });
  });
});
