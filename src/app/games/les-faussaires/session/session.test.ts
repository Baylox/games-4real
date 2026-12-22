import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configuration, erreurDeCode, mulberry32, pourChaqueGraine } from '../domaine/aides-test';
import {
  BRUNO,
  continuer,
  demarrer,
  EMMA,
  horloge,
  jouer,
  jouerLaJournee,
  MAINTENANT,
  passerLaNuit,
  toutLeMondeDesigne,
} from './aides-test';
import {
  demarrerSession,
  departager,
  faireConfiance,
  passerAuVote,
  poserLaCarte,
  rejouer,
  reveler,
  suite,
  voirTelegramme,
  voter,
} from './session';
import type { SessionFaussaires } from './types';

/** Les votes d'Alice à Fanny, dans l'ordre. */
function voterDansLOrdre(session: SessionFaussaires, suspects: readonly number[]) {
  return suspects.reduce((courante, suspect) => voter(courante, suspect), passerAuVote(session));
}

describe('demarrerSession', () => {
  it('commence par la première nuit, le téléphone chez le premier joueur', () => {
    const session = demarrerSession(configuration(), mulberry32(1));

    assert.equal(session.faussaires.length, 2);
    assert.equal(session.nuits.length, 1);
    assert.deepEqual(session.jours, []);
    assert.deepEqual(session.etape, { phase: 'nuit', joueur: 0, temps: 'lecture', vu: false });
  });

  it('refuse une tablée trop petite', () => {
    assert.throws(
      () => demarrerSession(configuration({ prenoms: ['Alice', 'Bruno'] }), mulberry32(1)),
      erreurDeCode('PAS_ASSEZ_DE_JOUEURS'),
    );
  });

  it('tire au sort qui parle en premier le premier jour', () => {
    const vus = new Set<number>();
    pourChaqueGraine((alea) => vus.add(demarrerSession(configuration(), alea).premierAParler));
    assert.deepEqual([...vus].sort(), [0, 1, 2, 3, 4, 5]);
  });
});

describe('la nuit', () => {
  it('ne laisse pas poser la carte sans avoir lu son télégramme', () => {
    assert.throws(() => poserLaCarte(demarrer(), horloge), erreurDeCode('TELEGRAMME_PAS_VU'));
  });

  it('demande à chacun, honnête ou faussaire, à qui il fait confiance, puis passe au suivant', () => {
    const lu = poserLaCarte(voirTelegramme(demarrer()), horloge);
    assert.deepEqual(lu.etape, { phase: 'nuit', joueur: 0, temps: 'confiance', vu: true });

    const suivant = faireConfiance(lu, 3, horloge);
    assert.deepEqual(suivant.etape, { phase: 'nuit', joueur: 1, temps: 'lecture', vu: false });
    assert.deepEqual(suivant.nuits[0].confiances, [3, null, null, null, null, null]);
  });

  it('refuse de se faire confiance à soi-même, ou à un joueur qui n’existe pas', () => {
    const lu = poserLaCarte(voirTelegramme(demarrer()), horloge);
    for (const choix of [0, 6, -1, 1.5]) {
      assert.throws(() => faireConfiance(lu, choix, horloge), erreurDeCode('CHOIX_INVALIDE'));
    }
  });

  it('refuse de répondre avant d’avoir posé la carte, et de la poser deux fois', () => {
    const lu = voirTelegramme(demarrer());
    assert.throws(() => faireConfiance(lu, 1, horloge), erreurDeCode('ETAPE_INCORRECTE'));
    assert.throws(
      () => poserLaCarte(poserLaCarte(lu, horloge), horloge),
      erreurDeCode('ETAPE_INCORRECTE'),
    );
  });

  it('ouvre le débat après le dernier joueur, pour la durée choisie', () => {
    const jour = passerLaNuit(demarrer({ discussion: 3 }));
    assert.deepEqual(jour.etape, { phase: 'debat', fin: MAINTENANT + 180_000 });
  });

  it('truque, la nuit suivante, le télégramme de ceux que les faussaires ont touchés', () => {
    const session = continuer(
      jouerLaJournee(demarrer(), 0, (joueur) => (joueur === BRUNO ? 2 : joueur === EMMA ? 3 : 1)),
    );
    assert.equal(session.nuits.length, 2);
    assert.deepEqual(
      session.nuits[1].telegrammes
        .filter(({ truque }) => truque)
        .map(({ lecteur, par }) => [lecteur, par]),
      [
        [2, [BRUNO]],
        [3, [EMMA]],
      ],
    );
  });

  it('saute un faussaire démasqué, qu’on ne propose plus à la confiance', () => {
    let session = continuer(jouerLaJournee(demarrer(), 0 + BRUNO));
    session = poserLaCarte(voirTelegramme(session), horloge);
    assert.throws(() => faireConfiance(session, BRUNO, horloge), erreurDeCode('CHOIX_INVALIDE'));
    session = faireConfiance(session, 2, horloge);
    assert.equal(session.etape.phase === 'nuit' && session.etape.joueur, 2);
  });

  it('la troisième nuit est la dernière : on lit, sans rien toucher ensuite', () => {
    const troisieme = jouer([0, BRUNO]);
    assert.equal(troisieme.nuits.length, 3);
    const suivant = poserLaCarte(voirTelegramme(troisieme), horloge);
    assert.deepEqual(suivant.etape, { phase: 'nuit', joueur: 2, temps: 'lecture', vu: false });
    const debat = passerLaNuit(suivant);
    assert.equal(debat.etape.phase, 'debat');
    assert.ok(debat.nuits[2].confiances.every((confiance) => confiance === null));
  });
});

describe('le vote', () => {
  it('fait voter tout le monde, compte les voix, puis révèle le joueur désigné', () => {
    const compte = voterDansLOrdre(passerLaNuit(), [1, 0, 1, 1, 0, 1]);
    assert.deepEqual(compte.etape, { phase: 'depouillement', designe: 1 });
    assert.deepEqual(compte.jours, []);

    const session = reveler(compte);
    assert.deepEqual(session.etape, { phase: 'revelation' });
    assert.deepEqual(session.jours, [{ votes: [1, 0, 1, 1, 0, 1], designe: 1 }]);
  });

  it('refuse de voter pour soi ou contre un joueur déjà désigné', () => {
    const vote = passerAuVote(passerLaNuit());
    assert.throws(() => voter(vote, 0), erreurDeCode('CHOIX_INVALIDE'));

    const lendemain = passerAuVote(passerLaNuit(continuer(jouerLaJournee(demarrer(), 3))));
    assert.throws(() => voter(lendemain, 3), erreurDeCode('CHOIX_INVALIDE'));
  });

  it('laisse voter un honnête désigné, plus un faussaire démasqué', () => {
    const apresErreur = passerAuVote(passerLaNuit(continuer(jouerLaJournee(demarrer(), 0))));
    assert.equal(apresErreur.etape.phase === 'vote' && apresErreur.etape.joueur, 0);

    let session = passerAuVote(passerLaNuit(continuer(jouerLaJournee(demarrer(), BRUNO))));
    session = voter(session, 2);
    assert.equal(session.etape.phase === 'vote' && session.etape.joueur, 2);
    assert.deepEqual(session.votes, [2, null, null, null, null, null]);
  });

  it('demande à la table de départager les ex æquo', () => {
    const session = voterDansLOrdre(passerLaNuit(), [1, 0, 1, 1, 0, 0]);
    assert.deepEqual(session.etape, { phase: 'egalite', exAequo: [0, 1] });
    assert.deepEqual(session.jours, []);
    assert.throws(() => departager(session, 2), erreurDeCode('CHOIX_INVALIDE'));

    const tranche = departager(session, 1);
    assert.deepEqual(tranche.etape, { phase: 'revelation' });
    assert.deepEqual(tranche.jours, [{ votes: [1, 0, 1, 1, 0, 0], designe: 1 }]);
  });
});

describe('la fin', () => {
  it('fait gagner les honnêtes dès que les deux faussaires sont démasqués', () => {
    const session = jouer([BRUNO, EMMA]);
    assert.deepEqual(session.etape, { phase: 'fin' });
    assert.equal(session.jours.length, 2);
  });

  it('fait gagner les faussaires à la seconde erreur', () => {
    assert.deepEqual(jouer([0, 2]).etape, { phase: 'fin' });
    assert.deepEqual(jouer([0, BRUNO, 2]).etape, { phase: 'fin' });
  });

  it('ne dépasse jamais trois nuits', () => {
    assert.equal(jouer([0, BRUNO, EMMA]).nuits.length, 3);
    assert.equal(jouer([0, BRUNO, EMMA]).etape.phase, 'fin');
  });

  it('rejoue avec la même tablée et de nouveaux secrets', () => {
    const fin = jouer([0, 2]);
    const nouvelle = rejouer(fin, mulberry32(9));
    assert.deepEqual(nouvelle.configuration, fin.configuration);
    assert.equal(nouvelle.nuits.length, 1);
    assert.deepEqual(nouvelle.jours, []);
    assert.equal(nouvelle.etape.phase, 'nuit');
  });
});

describe('chaque geste à son heure', () => {
  it('refuse un geste d’une autre phase', () => {
    const nuit = demarrer();
    const debat = passerLaNuit();
    const incorrecte = erreurDeCode('PHASE_INCORRECTE');
    assert.throws(() => passerAuVote(nuit), incorrecte);
    assert.throws(() => voter(debat, 1), incorrecte);
    assert.throws(() => departager(debat, 1), incorrecte);
    assert.throws(() => reveler(debat), incorrecte);
    assert.throws(() => suite(debat, mulberry32(1)), incorrecte);
    assert.throws(() => voirTelegramme(debat), incorrecte);
    assert.throws(() => rejouer(debat, mulberry32(1)), incorrecte);
    assert.throws(() => passerAuVote(toutLeMondeDesigne(debat, 2)), incorrecte);
  });
});
