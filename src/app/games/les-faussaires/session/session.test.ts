import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configuration, erreurDeCode, mulberry32, pourChaqueGraine } from '../domaine/aides-test';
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
  jouerLaJournee,
  MAINTENANT,
  passerLaNuit,
  type SeFier,
  toutLeMondeDesigne,
} from './aides-test';
import {
  accuser,
  demarrerSession,
  departager,
  faireConfiance,
  passerAuVote,
  passerALaNuit,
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

    const suivant = confier(lu, 3);
    assert.deepEqual(suivant.etape, { phase: 'nuit', joueur: 1, temps: 'lecture', vu: false });
    assert.deepEqual(suivant.nuits[0].confiances, [3, null, null, null, null, null]);
  });

  it('confirme le choix à chacun, avec les mêmes gestes que la lecture', () => {
    const lu = poserLaCarte(voirTelegramme(demarrer()), horloge);
    const confirmation = faireConfiance(lu, 3, mulberry32(1));
    assert.deepEqual(confirmation.etape, {
      phase: 'nuit',
      joueur: 0,
      temps: 'confirmation',
      vu: false,
    });
    assert.throws(() => poserLaCarte(confirmation, horloge), erreurDeCode('TELEGRAMME_PAS_VU'));
    assert.throws(
      () => faireConfiance(confirmation, 2, mulberry32(1)),
      erreurDeCode('ETAPE_INCORRECTE'),
    );
    const suivant = poserLaCarte(voirTelegramme(confirmation), horloge);
    assert.deepEqual(suivant.etape, { phase: 'nuit', joueur: 1, temps: 'lecture', vu: false });
  });

  it('un faussaire qui touche son complice truque un honnête à la place, et le retient', () => {
    let session = demarrer();
    session = confier(poserLaCarte(voirTelegramme(session), horloge), 2);
    session = poserLaCarte(voirTelegramme(session), horloge);
    const victimes = new Set<number>();
    pourChaqueGraine((alea) => {
      const confirmation = faireConfiance(session, EMMA, alea);
      assert.ok(confirmation.etape.phase === 'nuit');
      assert.equal(confirmation.etape.complice, EMMA);
      victimes.add(confirmation.nuits[0].confiances[BRUNO] as number);
    });
    assert.deepEqual([...victimes].sort(), [0, 2, 3, 5]);
  });

  it('refuse de se faire confiance à soi-même, ou à un joueur qui n’existe pas', () => {
    const lu = poserLaCarte(voirTelegramme(demarrer()), horloge);
    for (const choix of [0, 6, -1, 1.5]) {
      assert.throws(() => confier(lu, choix), erreurDeCode('CHOIX_INVALIDE'));
    }
  });

  it('refuse de répondre avant d’avoir posé la carte, et de choisir sans toucher de prénom', () => {
    const lu = voirTelegramme(demarrer());
    assert.throws(() => confier(lu, 1), erreurDeCode('ETAPE_INCORRECTE'));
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
    assert.throws(() => confier(session, BRUNO), erreurDeCode('CHOIX_INVALIDE'));
    session = confier(session, 2);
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

  it('ne rend pas le téléphone à un faussaire démasqué à la première place', () => {
    const alice = 0;
    const seFier: SeFier = (joueur) => (joueur === 1 ? 2 : 1);
    const nuit = continuer(jouerLaJournee(demarrer({}, [alice, EMMA]), alice, seFier));
    assert.deepEqual(nuit.etape, { phase: 'nuit', joueur: 1, temps: 'lecture', vu: false });

    const vote = passerAuVote(passerLaNuit(nuit, seFier));
    assert.deepEqual(vote.etape, { phase: 'vote', joueur: 1 });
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

describe('à 5 joueurs', () => {
  it('l’accusation se fait au doigt : un seul toucher, sans faire tourner le téléphone', () => {
    const accusation = passerAuVote(passerLaNuit(demarrerA5()));
    assert.deepEqual(accusation.etape, { phase: 'designation' });
    assert.throws(() => voter(accusation, 1), erreurDeCode('PHASE_INCORRECTE'));

    const session = accuser(accusation, BRUNO);
    assert.deepEqual(session.etape, { phase: 'revelation' });
    assert.deepEqual(session.jours, [{ votes: [null, null, null, null, null], designe: BRUNO }]);
    assert.equal(continuer(session).nuits.length, 2);
  });

  it('refuse d’accuser un joueur dont le camp est connu, ou qui n’existe pas', () => {
    const lendemain = continuer(jouerLaJournee(demarrerA5(), 0));
    const accusation = passerAuVote(passerLaNuit(lendemain));
    for (const choix of [0, 5, -1]) {
      assert.throws(() => accuser(accusation, choix), erreurDeCode('CHOIX_INVALIDE'));
    }
  });

  it('se gagne et se perd comme à une grande table', () => {
    assert.deepEqual(jouer([0, BRUNO, EMMA], undefined, demarrerA5()).etape, { phase: 'fin' });
    assert.deepEqual(jouer([0, 2], undefined, demarrerA5()).etape, { phase: 'fin' });
    assert.equal(jouer([0, BRUNO], undefined, demarrerA5()).etape.phase, 'nuit');
  });
});

describe('à 4 joueurs', () => {
  const secondeNuit = () => continuerSansVote(passerLaNuit(demarrerA4()));
  const continuerSansVote = (session: SessionFaussaires) => passerALaNuit(session, mulberry32(3));

  it('cache un seul faussaire', () => {
    assert.deepEqual(demarrerA4().faussaires, [BRUNO]);
  });

  it('le premier débat mène à la seconde nuit, sans accusation', () => {
    const debat = passerLaNuit(demarrerA4());
    assert.throws(() => passerAuVote(debat), erreurDeCode('ETAPE_INCORRECTE'));

    const nuit = passerALaNuit(debat, mulberry32(3));
    assert.equal(nuit.nuits.length, 2);
    assert.deepEqual(nuit.jours, []);
    assert.deepEqual(nuit.etape, { phase: 'nuit', joueur: 0, temps: 'lecture', vu: false });
    assert.deepEqual(
      nuit.nuits[1].telegrammes.filter(({ truque }) => truque).map(({ par }) => par),
      [[BRUNO]],
    );
  });

  it('la seconde nuit est la dernière : on lit seulement, puis on débat et on accuse', () => {
    const debat = passerLaNuit(secondeNuit());
    assert.equal(debat.etape.phase, 'debat');
    assert.ok(debat.nuits[1].confiances.every((confiance) => confiance === null));
    assert.throws(() => passerALaNuit(debat, mulberry32(3)), erreurDeCode('ETAPE_INCORRECTE'));
    assert.deepEqual(passerAuVote(debat).etape, { phase: 'designation' });
  });

  it('une seule accusation finit la partie, juste ou non', () => {
    const accusation = passerAuVote(passerLaNuit(secondeNuit()));
    for (const choix of [BRUNO, 2]) {
      assert.deepEqual(continuer(accuser(accusation, choix)).etape, { phase: 'fin' });
    }
  });

  it('à une plus grande table, le débat mène toujours à une accusation', () => {
    for (const debat of [passerLaNuit(demarrerA5()), passerLaNuit()]) {
      assert.throws(() => passerALaNuit(debat, mulberry32(3)), erreurDeCode('ETAPE_INCORRECTE'));
    }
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
    assert.throws(() => accuser(debat, 1), incorrecte);
    assert.throws(() => accuser(passerAuVote(debat), 1), incorrecte);
    assert.throws(() => passerALaNuit(nuit, mulberry32(1)), incorrecte);
    assert.throws(() => suite(debat, mulberry32(1)), incorrecte);
    assert.throws(() => voirTelegramme(debat), incorrecte);
    assert.throws(() => rejouer(debat, mulberry32(1)), incorrecte);
    assert.throws(() => passerAuVote(toutLeMondeDesigne(debat, 2)), incorrecte);
  });
});
