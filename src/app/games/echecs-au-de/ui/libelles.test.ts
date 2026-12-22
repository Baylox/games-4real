import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { PIECES } from '../domaine/de';
import {
  annonceDeLaPiece,
  annonceDuTrait,
  bilanFin,
  descriptionSons,
  descriptionVibrations,
  exempleDePartie,
  libelleCamp,
  libelleTours,
  messageConfiguration,
  messageJoueursManquants,
  nomDePiece,
  reglesDuJeu,
  symboleDePiece,
  titreFin,
} from './libelles';

const INS = '\u00a0';
const propre = (texte: string): string => texte.replace(/\s+/g, ' ');

describe('les règles d’Échecs au dé', () => {
  const regles = reglesDuJeu().map(propre);

  it('tiennent en six points', () => {
    assert.equal(regles.length, 6);
  });

  it('1. les blancs commencent, le dé tire une pièce sur six', () => {
    assert.match(regles[0], /Les blancs commencent/);
    assert.match(regles[0], /« Lancer le dé »/);
    assert.match(regles[0], /pion, cavalier, fou, tour, dame et roi/);
    assert.match(regles[0], /une chance sur six/);
  });

  it('2. on joue une pièce de ce type, à sa marche habituelle, puis « Coup joué »', () => {
    assert.match(regles[1], /une pièce de ce type/);
    assert.match(regles[1], /marche habituelle/);
    assert.match(regles[1], /« Coup joué »/);
  });

  it('3. si elle ne peut pas bouger, « Relancer » tire une autre pièce, autant de fois qu’il faut', () => {
    assert.match(regles[2], /ne peut bouger/);
    assert.match(regles[2], /« Relancer »/);
    assert.match(regles[2], /une autre pièce/);
    assert.match(regles[2], /autant de fois qu’il le faut/);
    assert.match(regles[2], /pas encore écartée ce tour-ci/);
    assert.doesNotMatch(regles[2], /Je ne peux pas la jouer|le tour passe/);
  });

  it('4. ni échec ni mat : on gagne en prenant le roi adverse', () => {
    assert.match(regles[3], /ni échec ni mat/);
    assert.match(regles[3], /prenant le roi adverse/);
  });

  it('5. roque, prise en passant et promotion', () => {
    assert.match(regles[4], /roque compte comme un coup du roi/);
    assert.match(regles[4], /prise en passant, comme un coup de pion/);
    assert.match(regles[4], /pièce de son choix/);
  });

  it('6. abandon ou nulle avec « Fin de partie » ; une nulle ne fait pas de gagnant', () => {
    assert.match(regles[5], /abandonner/);
    assert.match(regles[5], /nulle/);
    assert.match(regles[5], /« Fin de partie »/);
    assert.match(regles[5], /personne ne gagne/);
    assert.doesNotMatch(regles.join(' '), /points|classement/);
  });

  it('respectent la typographie française : espace insécable avant « : » et « ; »', () => {
    for (const regle of reglesDuJeu()) {
      assert.doesNotMatch(regle, / [:;?!]/, regle);
      assert.doesNotMatch(regle, /'/, regle);
    }
  });
});

describe('l’exemple de partie', () => {
  const { intro } = exempleDePartie();
  const etapes = exempleDePartie().etapes.map(propre);

  it('raconte la partie de Léa et Bruno en neuf étapes', () => {
    assert.match(intro, /Léa/);
    assert.equal(etapes.length, 9);
    assert.match(etapes[0], /Léa a les blancs, Bruno les noirs/);
    assert.match(etapes[0], /« Cavalier »/);
    assert.match(etapes[2], /« Relancer »/);
    assert.match(etapes[2], /« Pion »/);
    assert.doesNotMatch(etapes.join(' '), /Je ne peux pas la jouer|son tour passe/);
    assert.match(etapes[3], /Personne n’annonce « échec »/);
    assert.match(etapes[7], /il prend le roi de Léa/);
    assert.match(etapes[8], /: Bruno gagne\.$/);
  });
});

describe('les pièces du dé', () => {
  it('ont un nom', () => {
    assert.deepEqual(PIECES.map(nomDePiece), ['Pion', 'Cavalier', 'Fou', 'Tour', 'Dame', 'Roi']);
  });

  it('ont le symbole d’échecs de la couleur du joueur, sans rendu en émoji', () => {
    assert.equal(symboleDePiece('cavalier', 'blancs'), '♘\uFE0E');
    assert.equal(symboleDePiece('roi', 'blancs'), '♔\uFE0E');
    assert.equal(symboleDePiece('pion', 'noirs'), '♟\uFE0E');
    assert.equal(symboleDePiece('dame', 'noirs'), '♛\uFE0E');
  });

  it('s’annoncent aux lecteurs d’écran', () => {
    assert.equal(annonceDeLaPiece('Léa', 'cavalier'), `Léa doit jouer un cavalier.`);
    assert.equal(annonceDeLaPiece('Bruno', 'tour'), `Bruno doit jouer une tour.`);
    assert.equal(annonceDeLaPiece('Bruno', 'roi'), `Bruno doit jouer son roi.`);
  });
});

describe('le changement de joueur', () => {
  it('s’annonce aux lecteurs d’écran, avec le prénom et le camp', () => {
    assert.equal(annonceDuTrait('Bruno', 'noirs'), 'À Bruno de jouer, les noirs.');
    assert.equal(annonceDuTrait('Léa', 'blancs'), 'À Léa de jouer, les blancs.');
  });
});

describe('les réglages du téléphone', () => {
  it('disent quand le téléphone sonne et vibre : au lancer et à la relance du dé', () => {
    assert.match(descriptionSons(), /dé qui roule/);
    assert.match(descriptionSons(), /lancer/);
    assert.match(descriptionSons(), /relance/);
    assert.match(descriptionVibrations(), /vibre/);
    assert.match(descriptionVibrations(), /lancer/);
    assert.match(descriptionVibrations(), /relance/);
  });
});

describe('les autres libellés', () => {
  it('nomment les camps', () => {
    assert.equal(libelleCamp('blancs'), 'Blancs');
    assert.equal(libelleCamp('noirs'), 'Noirs');
  });

  it('comptent les tours joués', () => {
    assert.equal(libelleTours(0), `0${INS}tour joué`);
    assert.equal(libelleTours(1), `1${INS}tour joué`);
    assert.equal(libelleTours(12), `12${INS}tours joués`);
  });

  it('annoncent la fin : le vainqueur, ou la nulle', () => {
    assert.equal(titreFin('Bruno'), 'Bruno gagne');
    assert.equal(titreFin(null), 'Nulle');
    assert.equal(bilanFin('victoire'), 'Roi pris ou abandon, sur l’échiquier.');
    assert.equal(bilanFin('nulle'), 'Personne ne gagne.');
  });

  it('expliquent une configuration impossible', () => {
    assert.match(messageJoueursManquants(), /au moins 2 joueurs/);
    assert.equal(messageConfiguration('MEME_JOUEUR'), 'Choisis deux joueurs différents.');
    assert.equal(
      messageConfiguration('DEUX_JOUEURS_ATTENDUS'),
      'Choisis un joueur pour les blancs et un pour les noirs.',
    );
    assert.equal(messageConfiguration('PRENOM_VIDE'), 'Un joueur n’a pas de prénom.');
  });
});
