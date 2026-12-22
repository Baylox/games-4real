import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer } from '../domaine/aides-test';
import {
  BRUNO,
  continuer,
  demarrer,
  EMMA,
  horloge,
  jouer,
  jouerLaJournee,
  passerLaNuit,
  toutLeMondeDesigne,
  toutLeMondeVote,
} from './aides-test';
import {
  debatEnCours,
  depouillementEnCours,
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
      courante = faireConfiance(courante, courante.etape.joueur === 0 ? 2 : 0, horloge);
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

  it('signale le dernier lecteur et la dernière nuit', () => {
    assert.equal(nuitEnCours(demarrer()).dernier, false);
    assert.equal(nuitEnCours(auJoueur(demarrer(), 5)).dernier, true);
    assert.equal(nuitEnCours(jouer([0, BRUNO])).derniereNuit, true);
  });
});

describe('le jour', () => {
  it('le premier à parler change chaque jour, un faussaire démasqué étant sauté', () => {
    const debut: SessionFaussaires = { ...demarrer(), premierAParler: 0 };
    assert.equal(debatEnCours(passerLaNuit(debut)).premier.prenom, 'Alice');
    const lendemain = continuer(jouerLaJournee(debut, BRUNO));
    assert.equal(debatEnCours(passerLaNuit(lendemain)).premier.prenom, 'Chloé');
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
      recit.journees.map(({ designe, camp }) => [designe.prenom, camp]),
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
});

describe('phases', () => {
  it('ne lit rien d’un écran qui n’est pas le bon', () => {
    const revelation = toutLeMondeDesigne(passerLaNuit(), 2);
    for (const lire of [nuitEnCours, debatEnCours, voteEnCours, egaliteEnCours, recitDeLaPartie]) {
      assert.throws(() => lire(revelation), { name: 'ErreurSession' });
    }
  });
});
