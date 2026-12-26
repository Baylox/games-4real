import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fautesDeLectureFacile } from '../../../shared/ui/regles/aides-test';
import { reglesDuPari } from '../../../shared/paris/libelles-paris';
import { textesDesRegles } from '../../../shared/ui/regles/regles';
import { PIECES } from '../domaine/de';
import {
  annonceDeLaPiece,
  annonceDuTrait,
  bilanFin,
  consigneSansRelance,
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

describe('les règles de Échecs au dé', () => {
  const regles = reglesDuJeu();
  const texte = textesDesRegles(regles)
    .join('\n')
    .replace(/\u00a0/g, ' ');

  it('commencent par le but du jeu, en une phrase', () => {
    assert.equal(
      regles.but.replace(/\u00a0/g, ' '),
      'Prends le roi de ton adversaire, en jouant seulement les pièces que le dé te donne.',
    );
  });

  it('expliquent le pari de la table, dans les détails seulement', () => {
    const section = regles.details.find(({ titre }) => titre === 'Le pari de la table');
    assert.equal(section?.lignes.length, reglesDuPari(false).lignes.length);
    assert.equal(texte.includes('comment la partie finit'), false);
  });

  it('se lisent facilement : peu d’étapes, des phrases courtes', () => {
    assert.deepEqual(fautesDeLectureFacile(regles), []);
  });

  it('n’oublient rien de ce qui change le jeu', () => {
    for (const morceau of [
      'Les blancs commencent',
      '« Lancer le dé »',
      'une de tes pièces de ce type',
      '« Coup joué »',
      'ne peut bouger',
      '« Relancer »',
      'ni échec ni mat',
      'Le premier qui prend le roi de l’autre gagne',
      'pion, cavalier, fou, tour, dame ou roi',
      'une chance sur six',
      'marche habituelle',
      'ou si tu n’en as plus',
      'Jamais parce que le coup te déplaît',
      'pas encore écartée ce tour-ci',
      'autant de fois qu’il le faut',
      'laisser son roi en prise',
      'Le roque compte comme un coup du roi',
      'La prise en passant compte comme un coup de pion',
      'la pièce de ton choix',
      'abandonner',
      '« Fin de partie »',
      'Nulle : personne ne gagne',
    ]) {
      assert.ok(texte.includes(morceau), morceau);
    }
  });

  it('ne parlent ni de points ni de classement', () => {
    assert.doesNotMatch(texte, /points?\b|classement/);
  });

  it('respectent la typographie française', () => {
    for (const ligne of textesDesRegles(regles)) {
      assert.doesNotMatch(ligne, /['"]/, ligne);
      assert.doesNotMatch(ligne, /[^\u00a0][:;?!»]/, ligne);
    }
  });
});

describe('l’exemple de partie', () => {
  const { intro } = exempleDePartie();
  const etapes = exempleDePartie().etapes.map(propre);

  it('raconte la partie de Léa et Bruno en huit étapes, comme la démo', () => {
    assert.match(intro, /Léa/);
    assert.equal(etapes.length, 8);
    assert.match(etapes[0], /Léa a les blancs, Bruno les noirs/);
    // Les tours ne sont coincées qu'avant le premier coup : un cavalier sorti leur ouvre une case.
    assert.match(etapes[0], /« Tour ».*coincées/);
    assert.match(etapes[1], /« Relancer » : « Pion »/);
    assert.doesNotMatch(etapes.join(' '), /Je ne peux pas la jouer|son tour passe/);
    assert.match(etapes[4], /Personne n’annonce « échec »/);
    assert.match(etapes[6], /« Dame ».*prend le roi de Léa/);
    assert.match(etapes[7], /: Bruno gagne\.$/);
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

  it('disent quoi faire quand la sixième pièce est imposée : la nulle, avec « Fin de partie »', () => {
    assert.equal(
      consigneSansRelance(),
      `Plus de relance. Si elle ne bouge pas non plus, la partie est nulle${INS}: touche «${INS}Fin de partie${INS}».`,
    );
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
