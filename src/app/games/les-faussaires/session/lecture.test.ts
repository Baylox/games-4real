import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer } from '../domaine/aides-test';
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
  passerLaNuit,
  toutLeMondeDesigne,
  toutLeMondeVote,
} from './aides-test';
import {
  debatEnCours,
  depouillementEnCours,
  designationEnCours,
  egaliteEnCours,
  nuitEnCours,
  recitDeLaPartie,
  revelationDuJour,
  voteEnCours,
} from './lecture';
import { faireConfiance, passerAuVote, poserLaCarte, voirTelegramme, voter } from './session';
import type { SessionFaussaires } from './types';

const noms = (joueurs: readonly { readonly prenom: string }[]) => joueurs.map((j) => j.prenom);

const auJoueur = (session: SessionFaussaires, joueur: number): SessionFaussaires => {
  let courante = session;
  while (courante.etape.phase === 'nuit' && courante.etape.joueur < joueur) {
    courante = poserLaCarte(voirTelegramme(courante), horloge);
    if (courante.etape.phase === 'nuit' && courante.etape.temps === 'confiance') {
      courante = confier(courante, courante.etape.joueur === 0 ? 2 : 0);
    }
  }
  return courante;
};

describe('ce que voit celui qui tient le téléphone, la nuit', () => {
  it('un honnête voit son camp et son télégramme, aucun complice', () => {
    const session = demarrer();
    const vue = nuitEnCours(session);
    const telegramme = session.nuits[0].telegrammes[0];
    assert.equal(vue.joueur.prenom, 'Alice');
    assert.equal(vue.camp, 'honnete');
    assert.equal(vue.complice, null);
    assert.deepEqual(vue.telegramme, {
      sujet: { id: telegramme.sujet, prenom: session.configuration.prenoms[telegramme.sujet] },
      dit: telegramme.dit,
    });
    assert.equal(vue.numero, 1);
    assert.equal(vue.derniereNuit, false);
  });

  it('un faussaire voit l’autre, sauf si l’autre est démasqué', () => {
    assert.equal(nuitEnCours(auJoueur(demarrer(), BRUNO)).complice?.prenom, 'Emma');
    const seul = continuer(jouerLaJournee(demarrer(), EMMA));
    const vue = nuitEnCours(auJoueur(seul, BRUNO));
    assert.equal(vue.camp, 'faussaire');
    assert.equal(vue.complice, null);
  });

  it('le second faussaire voit qui le premier a truqué, et lui seul', () => {
    const bruno = auJoueur(demarrer(), BRUNO);
    assert.equal(nuitEnCours(bruno).dejaTruque, null, 'le premier faussaire');
    const choix = poserLaCarte(voirTelegramme(bruno), horloge);
    let session = confier(choix, 3);
    for (const joueur of [2, 3]) {
      assert.equal(nuitEnCours(session).dejaTruque, null, `l’honnête ${joueur}`);
      session = auJoueur(session, joueur + 1);
    }
    assert.equal(nuitEnCours(session).camp, 'faussaire');
    assert.equal(nuitEnCours(session).dejaTruque, 'David');
  });

  it('un complice touché n’est pas nommé : c’est l’honnête truqué à sa place', () => {
    const choix = poserLaCarte(voirTelegramme(auJoueur(demarrer(), BRUNO)), horloge);
    const session = confier(choix, EMMA);
    const victime = session.nuits[0].confiances[BRUNO] as number;
    assert.equal(
      nuitEnCours(auJoueur(session, EMMA)).dejaTruque,
      session.configuration.prenoms[victime],
    );
  });

  it('seul, un faussaire ne lit le choix de personne', () => {
    const seul = continuer(jouerLaJournee(demarrer(), BRUNO));
    assert.equal(nuitEnCours(auJoueur(seul, EMMA)).dejaTruque, null);
    assert.equal(nuitEnCours(auJoueur(demarrerA4(), BRUNO)).dejaTruque, null);
  });

  it('rien ne dit jamais qu’un télégramme est faux', () => {
    let session = figer(demarrer());
    for (let joueur = 0; joueur < 6; joueur++) {
      session = auJoueur(session, joueur);
      const vue = JSON.stringify(nuitEnCours(session));
      assert.ok(!vue.includes('truque') && !vue.includes('"par"'));
    }
  });

  it('propose à la confiance tous les autres, sauf un faussaire démasqué', () => {
    assert.deepEqual(noms(nuitEnCours(demarrer()).autres), [
      'Bruno',
      'Chloé',
      'David',
      'Emma',
      'Fanny',
    ]);
    const lendemain = continuer(jouerLaJournee(demarrer(), BRUNO));
    assert.deepEqual(noms(nuitEnCours(lendemain).autres), ['Chloé', 'David', 'Emma', 'Fanny']);
  });

  it('confirme au faussaire qui lira un faux, et à l’honnête que son choix ne change rien', () => {
    const choix = (session: SessionFaussaires) => poserLaCarte(voirTelegramme(session), horloge);
    const honnete = faireConfiance(choix(demarrer()), 3, () => 0);
    assert.deepEqual(nuitEnCours(honnete).confirmation, { victime: null, complice: null });

    const bruno = choix(auJoueur(demarrer(), BRUNO));
    assert.equal(nuitEnCours(bruno).confirmation, null);
    assert.deepEqual(nuitEnCours(faireConfiance(bruno, 3, () => 0)).confirmation, {
      victime: 'David',
      complice: null,
    });
    assert.deepEqual(nuitEnCours(faireConfiance(bruno, EMMA, () => 0)).confirmation, {
      victime: 'Alice',
      complice: 'Emma',
    });
  });

  it('signale le dernier lecteur et la dernière nuit', () => {
    assert.equal(nuitEnCours(demarrer()).dernier, false);
    assert.equal(nuitEnCours(auJoueur(demarrer(), 5)).dernier, true);
    assert.equal(nuitEnCours(jouer([0, BRUNO])).derniereNuit, true);
  });

  it('le dernier au téléphone est l’avant-dernière place quand la dernière est démasquée', () => {
    // Fanny, à la dernière place, est démasquée le premier jour : Emma tient le téléphone en dernier.
    const fanny = 5;
    const lendemain = continuer(jouerLaJournee(demarrer({}, [BRUNO, fanny]), fanny));
    const derniers = new Map<number, boolean>();
    let courante = lendemain;
    while (courante.etape.phase === 'nuit') {
      derniers.set(courante.etape.joueur, nuitEnCours(courante).dernier);
      courante =
        courante.etape.temps === 'confiance'
          ? confier(courante, courante.etape.joueur === 0 ? 2 : 0)
          : poserLaCarte(voirTelegramme(courante), horloge);
    }
    assert.deepEqual(
      [...derniers],
      [
        [0, false],
        [1, false],
        [2, false],
        [3, false],
        [EMMA, true],
      ],
    );
  });
});

describe('le jour', () => {
  it('le premier à parler change chaque jour, un faussaire démasqué étant sauté', () => {
    const debut: SessionFaussaires = { ...demarrer(), premierAParler: 0 };
    assert.equal(debatEnCours(passerLaNuit(debut)).premier.prenom, 'Alice');
    const lendemain = continuer(jouerLaJournee(debut, BRUNO));
    assert.equal(debatEnCours(passerLaNuit(lendemain)).premier.prenom, 'Chloé');
  });

  it('annonce chaque matin les faux de la nuit, sans jamais dire s’il y en a un ou deux', () => {
    const matin = (session: SessionFaussaires) => debatEnCours(passerLaNuit(session)).faux;
    assert.equal(matin(demarrer()), 'un-ou-deux');
    assert.equal(matin(demarrerA5()), 'un');
    assert.equal(matin(demarrerA4()), 'un');
    assert.equal(debatEnCours(jusquAuSecondDebatA4()).faux, 'un');
    // Les deux faussaires ont touché le même honnête : un seul faux, et l'annonce ne le dit pas.
    const memeVictime = continuer(
      jouerLaJournee(demarrerA5(), 0, (joueur) => (joueur === 3 ? 0 : 3)),
    );
    assert.equal(matin(memeVictime), 'un-ou-deux');
    assert.equal(matin(continuer(jouerLaJournee(demarrerA5(), BRUNO))), 'un');
  });

  it('rappelle les camps déjà révélés et où en est la partie', () => {
    const debat = debatEnCours(passerLaNuit(jouer([0, BRUNO])));
    assert.equal(debat.numero, 3);
    assert.deepEqual(debat.bilan, { demasques: 1, erreurs: 1 });
    assert.deepEqual(
      debat.reveles.map(({ prenom, camp }) => [prenom, camp]),
      [
        ['Alice', 'honnete'],
        ['Bruno', 'faussaire'],
      ],
    );
  });

  it('le votant ne voit que les suspects encore possibles, jamais lui ni les votes des autres', () => {
    const vote = voteEnCours(passerAuVote(passerLaNuit(continuer(jouerLaJournee(demarrer(), 2)))));
    assert.equal(vote.votant.prenom, 'Alice');
    assert.deepEqual(noms(vote.suspects), ['Bruno', 'David', 'Emma', 'Fanny']);
    assert.deepEqual(Object.keys(vote).sort(), ['dernier', 'numero', 'suspects', 'votant']);
  });

  it('le dernier votant est l’avant-dernière place quand la dernière est démasquée', () => {
    // Fanny, à la dernière place, est démasquée le premier jour : Emma vote en dernier.
    const fanny = 5;
    const lendemain = continuer(jouerLaJournee(demarrer({}, [BRUNO, fanny]), fanny));
    let courante = passerAuVote(passerLaNuit(lendemain));
    const derniers: [string, boolean][] = [];
    while (courante.etape.phase === 'vote') {
      const vue = voteEnCours(courante);
      derniers.push([vue.votant.prenom, vue.dernier]);
      courante = voter(courante, vue.suspects[0].id);
    }
    assert.deepEqual(derniers, [
      ['Alice', false],
      ['Bruno', false],
      ['Chloé', false],
      ['David', false],
      ['Emma', true],
    ]);
  });

  it('à égalité, nomme les ex æquo, leurs voix et celui qui tranche', () => {
    const debut: SessionFaussaires = { ...demarrer(), premierAParler: 0 };
    const session = [1, 0, 1, 1, 0, 0].reduce(
      (courante, suspect) => voter(courante, suspect),
      passerAuVote(passerLaNuit(debut)),
    );
    const egalite = egaliteEnCours(session);
    assert.deepEqual(noms(egalite.exAequo), ['Alice', 'Bruno']);
    assert.equal(egalite.voix, 3);
    assert.equal(egalite.arbitre.prenom, 'Chloé');
    assert.deepEqual(egalite.demasques, []);
  });

  it('à égalité, nomme les faussaires démasqués, qui ne lèvent plus la main', () => {
    const debut: SessionFaussaires = { ...demarrer(), premierAParler: 0 };
    const lendemain = passerAuVote(passerLaNuit(continuer(jouerLaJournee(debut, BRUNO))));
    const session = [2, 0, 2, 0, 3].reduce(
      (courante, suspect) => voter(courante, suspect),
      lendemain,
    );
    const egalite = egaliteEnCours(session);
    assert.deepEqual(noms(egalite.exAequo), ['Alice', 'Chloé']);
    assert.deepEqual(noms(egalite.demasques), ['Bruno']);
  });

  it('le dépouillement donne les voix et le joueur désigné, sans son camp ni qui a voté quoi', () => {
    const vue = depouillementEnCours(toutLeMondeVote(passerLaNuit(), BRUNO));
    assert.equal(vue.designe.prenom, 'Bruno');
    assert.deepEqual(
      vue.decompte.map(({ joueur, voix }) => [joueur.prenom, voix]),
      [
        ['Bruno', 5],
        ['Alice', 1],
      ],
    );
    assert.deepEqual(Object.keys(vue).sort(), ['decompte', 'designe', 'numero']);
  });

  it('la révélation donne le camp du désigné et où en est la partie', () => {
    const vue = revelationDuJour(jouerLaJournee(demarrer(), BRUNO));
    assert.equal(vue.designe.prenom, 'Bruno');
    assert.equal(vue.camp, 'faussaire');
    assert.deepEqual(vue.bilan, { demasques: 1, erreurs: 0 });
    assert.equal(vue.termine, false);
    assert.equal(revelationDuJour(jouerLaJournee(jouer([0]), 2)).termine, true);
  });
});

describe('à une petite table', () => {
  it('à 4, le faussaire est seul, et la seconde nuit est la dernière', () => {
    const vue = nuitEnCours(auJoueur(demarrerA4(), BRUNO));
    assert.equal(vue.camp, 'faussaire');
    assert.equal(vue.complice, null);
    assert.equal(vue.derniereNuit, false);
  });

  it('dit si le débat mène à l’accusation ou à une autre nuit', () => {
    assert.equal(debatEnCours(passerLaNuit(demarrerA4())).suite, 'nuit');
    assert.equal(debatEnCours(jusquAuSecondDebatA4()).suite, 'vote');
    assert.equal(debatEnCours(passerLaNuit(demarrerA5())).suite, 'vote');
    assert.equal(debatEnCours(passerLaNuit()).suite, 'vote');
  });

  it('à 4 aussi, un autre joueur parle en premier le second jour', () => {
    const premier = debatEnCours(passerLaNuit(demarrerA4())).premier.id;
    assert.equal(debatEnCours(jusquAuSecondDebatA4()).premier.id, (premier + 1) % 4);
  });

  it('au moment d’accuser, propose les camps encore inconnus et nomme qui tranche', () => {
    const debut: SessionFaussaires = { ...demarrerA5(), premierAParler: 0 };
    const lendemain = passerLaNuit(continuer(jouerLaJournee(debut, BRUNO)));
    const vue = designationEnCours(passerAuVote(lendemain));
    assert.equal(vue.numero, 2);
    assert.deepEqual(noms(vue.suspects), ['Alice', 'Chloé', 'David', 'Emma']);
    assert.equal(vue.arbitre.prenom, 'Chloé');
    assert.equal(vue.remplacant.prenom, 'David');
    assert.deepEqual(noms(vue.demasques), ['Bruno']);
  });

  it('au doigt, si celui qui tranche est à égalité, son voisin le remplace', () => {
    const vue = designationEnCours(
      passerAuVote(passerLaNuit({ ...demarrerA5(), premierAParler: 4 })),
    );
    assert.equal(vue.arbitre.prenom, 'Emma');
    assert.equal(vue.remplacant.prenom, 'Alice');
    assert.deepEqual(vue.demasques, []);
  });

  it('au doigt, le remplaçant n’est jamais un faussaire démasqué', () => {
    const debut: SessionFaussaires = { ...demarrerA5(), premierAParler: 2 };
    const lendemain = passerLaNuit(continuer(jouerLaJournee(debut, EMMA)));
    const vue = designationEnCours(passerAuVote(lendemain));
    assert.equal(vue.arbitre.prenom, 'David');
    assert.equal(vue.remplacant.prenom, 'Alice');
    assert.deepEqual(noms(vue.demasques), ['Emma']);
  });

  it('à 4, la révélation est celle du second jour et finit la partie', () => {
    const vue = revelationDuJour(toutLeMondeDesigne(jusquAuSecondDebatA4(), 2));
    assert.equal(vue.numero, 2);
    assert.equal(vue.camp, 'honnete');
    assert.equal(vue.termine, true);
  });

  it('à 4, raconte les deux nuits, et l’accusation le second jour seulement', () => {
    const recit = recitDeLaPartie(jouerA4(BRUNO, (joueur) => (joueur === 2 ? 0 : 2)));
    assert.equal(recit.vainqueur, 'honnete');
    assert.deepEqual(noms(recit.faussaires), ['Bruno']);
    assert.deepEqual(
      recit.journees.map(({ numero, accusation }) => [numero, accusation?.designe.prenom ?? null]),
      [
        [1, null],
        [2, 'Bruno'],
      ],
    );
    assert.equal(recit.journees[1].telegrammes.length, 4);
    assert.deepEqual(
      recit.journees[1].telegrammes
        .filter(({ truque }) => truque)
        .map(({ lecteur, par }) => [lecteur.prenom, noms(par)]),
      [['Chloé', ['Bruno']]],
    );
    assert.equal(recitDeLaPartie(jouerA4(0)).vainqueur, 'faussaire');
  });
});

describe('le récit de la partie', () => {
  it('donne le camp vainqueur et les deux camps', () => {
    const recit = recitDeLaPartie(jouer([0, BRUNO, EMMA]));
    assert.equal(recit.vainqueur, 'honnete');
    assert.deepEqual(noms(recit.faussaires), ['Bruno', 'Emma']);
    assert.deepEqual(noms(recit.honnetes), ['Alice', 'Chloé', 'David', 'Fanny']);
    assert.equal(recitDeLaPartie(jouer([0, 2])).vainqueur, 'faussaire');
  });

  it('raconte chaque nuit : les faux télégrammes, leur auteur, et le vote qui a suivi', () => {
    const recit = recitDeLaPartie(jouer([0, BRUNO, EMMA], (joueur) => (joueur === 3 ? 0 : 3)));
    assert.equal(recit.journees.length, 3);
    const [premiere, deuxieme, troisieme] = recit.journees;
    assert.ok(premiere.telegrammes.filter(({ truque }) => truque).length >= 1);
    assert.deepEqual(
      deuxieme.telegrammes
        .filter(({ truque }) => truque)
        .map(({ lecteur, par }) => [lecteur.prenom, noms(par)]),
      [['David', ['Bruno', 'Emma']]],
    );
    assert.deepEqual(
      troisieme.telegrammes
        .filter(({ truque }) => truque)
        .map(({ lecteur, par }) => [lecteur.prenom, noms(par)]),
      [['David', ['Emma']]],
    );
    assert.deepEqual(
      recit.journees.map(({ accusation }) => [accusation?.designe.prenom, accusation?.camp]),
      [
        ['Alice', 'honnete'],
        ['Bruno', 'faussaire'],
        ['Emma', 'faussaire'],
      ],
    );
    assert.deepEqual(
      premiere.votes.map(({ votant, suspect }) => [votant.prenom, suspect.prenom])[1],
      ['Bruno', 'Alice'],
    );
  });

  it('nomme celui à qui les honnêtes ont le plus fait confiance, faussaire ou non', () => {
    // Les honnêtes se fient à Emma ; les faussaires, qui touchent pour truquer, ne comptent pas.
    const recit = recitDeLaPartie(
      jouer([0, 2], (joueur) => ([BRUNO, EMMA].includes(joueur) ? 3 : EMMA)),
    );
    assert.deepEqual(noms(recit.lesPlusCrus), ['Emma']);
    assert.equal(recit.fois, 8);
  });

  it('ne compte pas les choix des faussaires, même quand ils changeraient le nom en tête', () => {
    // Chez les honnêtes, David mène ; si les faussaires comptaient, Alice passerait devant.
    const seFier = (joueur: number) => [3, 0, 3, 2, 0, 0][joueur];
    const recit = recitDeLaPartie(jouer([0, 2], seFier));
    assert.deepEqual(noms(recit.lesPlusCrus), ['David']);
    assert.equal(recit.fois, 4);
  });

  it('nomme tous les ex æquo, dans l’ordre de la tablée', () => {
    // Chloé et Alice se fient à David, David et Fanny à Alice : deux fois deux par nuit.
    const seFier = (joueur: number) => [3, 2, 3, 0, 2, 0][joueur];
    const recit = recitDeLaPartie(jouer([0, 2], seFier));
    assert.deepEqual(noms(recit.lesPlusCrus), ['Alice', 'David']);
    assert.equal(recit.fois, 4);
  });
});

describe('phases', () => {
  it('ne lit rien d’un écran qui n’est pas le bon', () => {
    const revelation = toutLeMondeDesigne(passerLaNuit(), 2);
    for (const lire of [
      nuitEnCours,
      debatEnCours,
      voteEnCours,
      designationEnCours,
      egaliteEnCours,
      recitDeLaPartie,
    ]) {
      assert.throws(() => lire(revelation), { name: 'ErreurSession' });
    }
  });
});
