import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer, horlogeFigee, mulberry32, prenoms } from '../domaine/aides-test';
import { enVote, idsDeRole } from './aides-test';
import { ErreurSession, type CodeErreurSession } from './erreurs';
import { etatDuVoteSecret } from './lecture';
import { continuerApresRevelation, eliminer, passerAuVote } from './session';
import type { SessionIntrus } from './types';
import { estSessionIntrus } from './validation';
import {
  commencerVoteSecret,
  eliminerLeDesigne,
  prendreLeTelephone,
  revoterEntreExAequo,
  voterEnSecret,
} from './vote-secret';

const erreurSession =
  (code: CodeErreurSession) =>
  (erreur: unknown): boolean =>
    erreur instanceof ErreurSession && erreur.code === code;

/** Cinq joueurs, vote secret coché : la table vient de passer au vote. */
const auVote = (surcharge = {}): SessionIntrus =>
  enVote({ prenoms: prenoms(5), voteSecret: true, ...surcharge }, mulberry32(31));

/** Le votant en cours prend le téléphone et vote pour `cible`. */
const voter = (session: SessionIntrus, cible: number): SessionIntrus =>
  figer(voterEnSecret(prendreLeTelephone(session), cible));

/** Chaque votant, dans l'ordre de la table, donne la voix indiquée. */
const voterTous = (session: SessionIntrus, voix: readonly number[]): SessionIntrus =>
  voix.reduce(voter, session);

const relire = (session: SessionIntrus): unknown => JSON.parse(JSON.stringify(session));

describe('vote secret', () => {
  describe('déroulé', () => {
    it('commence par la discussion : personne ne vote avant « Commencer le vote secret »', () => {
      const vote = auVote();

      assert.deepEqual(etatDuVoteSecret(vote), { etape: 'discussion' });
      assert.throws(() => prendreLeTelephone(vote), erreurSession('VOTE_INCORRECT'));
    });

    it('n’existe pas sans l’option : le vote reste à main levée', () => {
      const vote = enVote({ prenoms: prenoms(5) }, mulberry32(31));

      assert.equal(etatDuVoteSecret(vote), null);
      assert.throws(() => commencerVoteSecret(vote), erreurSession('VOTE_INCORRECT'));
    });

    it('fait passer le téléphone au premier joueur en jeu, qui ne voit rien avant « C’est moi »', () => {
      const scrutin = commencerVoteSecret(auVote());

      assert.deepEqual(etatDuVoteSecret(scrutin), {
        etape: 'passage',
        votant: { id: 0, prenom: 'Alice' },
        rang: 1,
        total: 5,
        revote: false,
      });
    });

    it('après « C’est moi », propose tous les joueurs en jeu sauf le votant lui-même', () => {
      const bulletin = prendreLeTelephone(commencerVoteSecret(auVote()));

      assert.deepEqual(etatDuVoteSecret(bulletin), {
        etape: 'bulletin',
        votant: { id: 0, prenom: 'Alice' },
        candidats: [
          { id: 1, prenom: 'Bruno' },
          { id: 2, prenom: 'Chloé' },
          { id: 3, prenom: 'David' },
          { id: 4, prenom: 'Emma' },
        ],
        revote: false,
        enquete: null,
      });
    });

    it('passe au votant suivant après chaque vote, sans rien dire du vote précédent', () => {
      const apres = voter(commencerVoteSecret(auVote()), 3);

      assert.deepEqual(etatDuVoteSecret(apres), {
        etape: 'passage',
        votant: { id: 1, prenom: 'Bruno' },
        rang: 2,
        total: 5,
        revote: false,
      });
      assert.equal(
        JSON.stringify(etatDuVoteSecret(prendreLeTelephone(apres))).includes('voix'),
        false,
      );
    });

    it('refuse un vote pour soi, pour un joueur hors jeu ou avant « C’est moi »', () => {
      const scrutin = commencerVoteSecret(auVote());
      const bulletin = prendreLeTelephone(scrutin);

      assert.throws(() => voterEnSecret(bulletin, 0), erreurSession('VOTE_INCORRECT'));
      assert.throws(() => voterEnSecret(bulletin, 9), erreurSession('VOTE_INCORRECT'));
      assert.throws(() => voterEnSecret(scrutin, 1), erreurSession('VOTE_INCORRECT'));
    });

    it('ne fait voter que les joueurs encore en jeu, au tour suivant', () => {
      const vote = auVote();
      const civil = idsDeRole(vote, 'civil')[0];
      const voix = [0, 1, 2, 3, 4].map((votant) => (votant === civil ? (civil + 1) % 5 : civil));
      const premier = voterTous(commencerVoteSecret(vote), voix);
      const revelation = eliminerLeDesigne(premier);
      const second = commencerVoteSecret(
        passerAuVote(continuerApresRevelation(revelation, mulberry32(5)), horlogeFigee()),
      );

      const etat = etatDuVoteSecret(second);
      assert.equal(etat?.etape, 'passage');
      assert.equal(etat?.etape === 'passage' && etat.total, 4);
      const candidats = etatDuVoteSecret(prendreLeTelephone(second));
      assert.equal(
        candidats?.etape === 'bulletin' &&
          candidats.candidats.some((joueur) => joueur.id === civil),
        false,
      );
    });
  });

  describe('dépouillement', () => {
    it('révèle le décompte, du plus de voix au moins, et l’éliminé une fois que tout le monde a voté', () => {
      const fini = voterTous(commencerVoteSecret(auVote()), [2, 2, 0, 2, 0]);

      assert.deepEqual(etatDuVoteSecret(fini), {
        etape: 'depouillement',
        decompte: [
          { joueur: { id: 2, prenom: 'Chloé' }, voix: 3 },
          { joueur: { id: 0, prenom: 'Alice' }, voix: 2 },
          { joueur: { id: 1, prenom: 'Bruno' }, voix: 0 },
          { joueur: { id: 3, prenom: 'David' }, voix: 0 },
          { joueur: { id: 4, prenom: 'Emma' }, voix: 0 },
        ],
        designe: { id: 2, prenom: 'Chloé' },
        exAequo: [],
      });
    });

    it('élimine le joueur désigné, dont le rôle est révélé comme au vote à main levée', () => {
      const fini = voterTous(commencerVoteSecret(auVote()), [2, 2, 0, 2, 0]);

      const revelation = eliminerLeDesigne(fini);

      assert.deepEqual(revelation.etape, { phase: 'revelation', joueur: 2 });
      assert.equal(revelation.partie.joueurs[2].elimine, true);
    });

    it('n’élimine personne tant que tout le monde n’a pas voté', () => {
      const enCours = voterTous(commencerVoteSecret(auVote()), [2, 2]);

      assert.throws(() => eliminerLeDesigne(enCours), erreurSession('VOTE_INCORRECT'));
    });

    it('refuse l’élimination à main levée quand le vote est secret', () => {
      const vote = auVote();

      assert.throws(
        () => eliminer(vote, idsDeRole(vote, 'civil')[0]),
        erreurSession('VOTE_INCORRECT'),
      );
    });
  });

  describe('égalité', () => {
    const egalite = (): SessionIntrus => voterTous(commencerVoteSecret(auVote()), [3, 3, 1, 1, 0]);

    it('annonce les ex æquo sans éliminer personne', () => {
      const etat = etatDuVoteSecret(egalite());

      assert.equal(etat?.etape, 'depouillement');
      assert.equal(etat?.etape === 'depouillement' && etat.designe, null);
      assert.deepEqual(etat?.etape === 'depouillement' && etat.exAequo, [
        { id: 1, prenom: 'Bruno' },
        { id: 3, prenom: 'David' },
      ]);
      assert.throws(() => eliminerLeDesigne(egalite()), erreurSession('VOTE_INCORRECT'));
    });

    it('fait revoter tout le monde en secret, entre les ex æquo seulement', () => {
      const revote = revoterEntreExAequo(egalite());

      assert.deepEqual(etatDuVoteSecret(revote), {
        etape: 'passage',
        votant: { id: 0, prenom: 'Alice' },
        rang: 1,
        total: 5,
        revote: true,
      });
      assert.deepEqual(etatDuVoteSecret(prendreLeTelephone(revote)), {
        etape: 'bulletin',
        votant: { id: 0, prenom: 'Alice' },
        candidats: [
          { id: 1, prenom: 'Bruno' },
          { id: 3, prenom: 'David' },
        ],
        revote: true,
        enquete: null,
      });
    });

    it('ne laisse à un ex æquo que les autres ex æquo', () => {
      const bruno = prendreLeTelephone(voter(revoterEntreExAequo(egalite()), 1));

      const etat = etatDuVoteSecret(bruno);
      assert.deepEqual(etat?.etape === 'bulletin' && etat.candidats, [{ id: 3, prenom: 'David' }]);
      assert.throws(() => voterEnSecret(bruno, 2), erreurSession('VOTE_INCORRECT'));
    });

    it('élimine le joueur qui l’emporte au revote', () => {
      const revote = voterTous(revoterEntreExAequo(egalite()), [3, 3, 1, 1, 3]);

      assert.deepEqual(eliminerLeDesigne(revote).etape, { phase: 'revelation', joueur: 3 });
    });

    it('ne fait revoter qu’en cas d’égalité', () => {
      const fini = voterTous(commencerVoteSecret(auVote()), [2, 2, 0, 2, 0]);

      assert.throws(() => revoterEntreExAequo(fini), erreurSession('VOTE_INCORRECT'));
    });
  });

  describe('persistance', () => {
    it('garde les votes en cours après un rechargement, à chaque étape', () => {
      const scrutin = commencerVoteSecret(auVote({ minuteurDiscussion: 2 }));
      const etapes = [
        auVote(),
        scrutin,
        prendreLeTelephone(scrutin),
        voterTous(scrutin, [2, 2]),
        voterTous(scrutin, [3, 3, 1, 1, 0]),
        revoterEntreExAequo(voterTous(scrutin, [3, 3, 1, 1, 0])),
      ];

      for (const session of etapes) {
        const relue = relire(session);
        assert.equal(estSessionIntrus(relue), true, JSON.stringify(session.etape));
        assert.deepEqual(relue, session);
      }
    });

    it('accepte une session enregistrée avant le vote secret', () => {
      const ancienne = enVote({ prenoms: prenoms(5) }, mulberry32(31));

      assert.equal('voteSecret' in ancienne.configuration, false);
      assert.equal(estSessionIntrus(relire(ancienne)), true);
    });

    const scrutinAltere = (champ: string, valeur: unknown): unknown => {
      const brut = relire(voterTous(commencerVoteSecret(auVote()), [2])) as {
        etape: { scrutin: Record<string, unknown> };
      };
      brut.etape.scrutin[champ] = valeur;
      return brut;
    };

    it('refuse un vote secret quand l’option n’est pas cochée', () => {
      const brut = relire(commencerVoteSecret(auVote())) as {
        configuration: Record<string, unknown>;
      };
      brut.configuration['voteSecret'] = false;

      assert.equal(estSessionIntrus(brut), false);
    });

    it('refuse un vote pour soi, un candidat inconnu ou plus de votes que de votants', () => {
      assert.equal(estSessionIntrus(scrutinAltere('voix', [0])), false);
      assert.equal(estSessionIntrus(scrutinAltere('voix', [9])), false);
      assert.equal(estSessionIntrus(scrutinAltere('voix', [2, 2, 0, 2, 0, 1])), false);
    });

    it('refuse des candidats qui ne sont pas en jeu, en double, ou un seul candidat', () => {
      assert.equal(estSessionIntrus(scrutinAltere('candidats', [0, 1, 2, 3, 4, 7])), false);
      assert.equal(estSessionIntrus(scrutinAltere('candidats', [2, 2])), false);
      assert.equal(estSessionIntrus(scrutinAltere('candidats', [2])), false);
    });

    it('refuse un premier vote qui ne propose pas tous les joueurs en jeu', () => {
      assert.equal(estSessionIntrus(scrutinAltere('candidats', [1, 2])), false);
    });

    it('refuse un téléphone en main une fois que tout le monde a voté, ou des champs abîmés', () => {
      const fini = relire(voterTous(commencerVoteSecret(auVote()), [2, 2, 0, 2, 0])) as {
        etape: { scrutin: Record<string, unknown> };
      };
      fini.etape.scrutin['enMain'] = true;

      assert.equal(estSessionIntrus(fini), false);
      assert.equal(estSessionIntrus(scrutinAltere('enMain', 'oui')), false);
      assert.equal(estSessionIntrus(scrutinAltere('revote', 1)), false);
    });
  });
});
