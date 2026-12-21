import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { CodeErreur } from '../domaine/types';
import {
  annonceAuTrait,
  bilanFin,
  descriptionArmageddon,
  consignePret,
  descriptionSons,
  descriptionVibrations,
  exempleDePartie,
  libelleAjout,
  libelleCamp,
  messageConfiguration,
  messageJoueursManquants,
  messagePause,
  reglesDuJeu,
  titreFin,
} from './libelles';

const NBSP = ' ';
const cite = (texte: string): string => `«${NBSP}${texte}${NBSP}»`;

describe('règles de La pendule d’échecs', () => {
  it('affiche exactement ces règles, celles de l’issue', () => {
    assert.deepEqual(reglesDuJeu(), [
      `Ton temps ne s’écoule que pendant ton tour${NBSP}; s’il tombe à zéro, tu as perdu.`,
      `On joue une vraie partie d’échecs sur un vrai échiquier, avec les vraies règles${NBSP}: le téléphone ne juge que le temps.`,
      `Deux joueurs choisis parmi les joueurs présents (les joueurs en pause ne jouent pas), l’un avec les blancs, l’autre avec les noirs${NBSP}; un bouton inverse les couleurs.`,
      `Temps de chacun, réglable séparément${NBSP}: 1, 3, 5, 10, 15 ou 30 minutes (5 par défaut). Ajout après chaque coup${NBSP}: aucun, 2 ou 5 secondes (aucun par défaut).`,
      `Les blancs commencent. Après son coup, on touche sa propre moitié de l’écran${NBSP}; si un ajout est réglé, il s’ajoute à ce moment à son temps. Toucher la moitié de l’autre ne fait rien.`,
      `Sous 10 secondes, le temps passe en rouge et le téléphone bipe à chaque seconde.`,
      `Temps écoulé${NBSP}: perdu. Mat ou abandon${NBSP}: on touche ${cite('Fin de partie')} et le vainqueur est celui que l’on désigne. Nulle${NBSP}: personne ne gagne.`,
      `Une pause arrête les deux temps (pour un coup de fil, un café…).`,
      `La victoire rapporte 3 points au classement de la soirée, comme dans les autres jeux${NBSP}; une nulle ne compte pas.`,
      `Avec l’option ${cite('Armageddon')}, il n’y a pas de nulle${NBSP}: si la partie est nulle, ce sont les noirs qui gagnent. Pour équilibrer, on donne plus de temps aux blancs. Quand on inverse les couleurs, avant la partie ou à la ${cite('Revanche')}, les joueurs changent de couleur mais les temps restent aux couleurs${NBSP}: les blancs gardent le temps le plus long.`,
      `Si la page est rechargée, le temps écoulé est décompté et la partie reprend en pause.`,
    ]);
  });

  it('raconte la partie de l’exemple en huit étapes, option « Armageddon » comprise', () => {
    const exemple = exempleDePartie();

    assert.equal(
      exemple.intro,
      'Bruno joue contre Léa, qui débute. Pour équilibrer, Bruno prend 5 minutes et Léa 15 minutes.',
    );
    assert.deepEqual(exemple.etapes, [
      'Léa a les blancs. On pose le téléphone à côté de l’échiquier, chaque moitié de l’écran face à un joueur.',
      `On touche ${cite('Commencer')}${NBSP}: le temps de Léa s’écoule.`,
      `Léa joue son coup, puis touche sa moitié${NBSP}: son temps s’arrête, celui de Bruno part.`,
      'Bruno joue, touche sa moitié, et ainsi de suite.',
      'Quand il ne reste que 10 secondes à Bruno, son temps passe en rouge et le téléphone bipe à chaque seconde.',
      `Le temps de Bruno tombe à zéro${NBSP}: Léa gagne, même si Bruno allait la mettre mat.`,
      `Si quelqu’un est mat, abandonne ou si les deux acceptent la nulle, on touche ${cite('Fin de partie')} et on dit comment elle s’est finie.`,
      `Avec l’option ${cite('Armageddon')}, une nulle ferait gagner Bruno, qui a les noirs${NBSP}: Léa, qui a plus de temps, doit jouer pour gagner.`,
    ]);
  });

  it('décrit l’option « Armageddon » sous sa case', () => {
    assert.equal(
      descriptionArmageddon(),
      `Pas de nulle${NBSP}: une nulle fait gagner les noirs. Donne plus de temps aux blancs pour équilibrer.`,
    );
  });
});

describe('libellés de La pendule d’échecs', () => {
  it('explique chaque erreur de configuration', () => {
    const attendus: Record<CodeErreur, string> = {
      PAS_ASSEZ_DE_JOUEURS: 'Il faut au moins 2 joueurs pour jouer à La pendule d’échecs.',
      DEUX_JOUEURS_ATTENDUS: 'Choisis un joueur pour les blancs et un pour les noirs.',
      PRENOM_VIDE: 'Un joueur n’a pas de prénom.',
      MEME_JOUEUR: 'Choisis deux joueurs différents.',
      TEMPS_INVALIDE: 'Choisis 1, 3, 5, 10, 15 ou 30 minutes.',
      AJOUT_INVALIDE: 'Choisis aucun ajout, 2 ou 5 secondes.',
    };
    for (const [code, message] of Object.entries(attendus)) {
      assert.equal(messageConfiguration(code as CodeErreur), message, code);
    }
    assert.equal(
      messageJoueursManquants(),
      'Il faut au moins 2 joueurs pour jouer à La pendule d’échecs. Ajoute ceux qui manquent.',
    );
  });

  it('nomme les camps et les ajouts', () => {
    assert.equal(libelleCamp('blancs'), 'Blancs');
    assert.equal(libelleCamp('noirs'), 'Noirs');
    assert.equal(libelleAjout(0), 'Aucun');
    assert.equal(libelleAjout(2), `2${NBSP}s`);
    assert.equal(libelleAjout(5), `5${NBSP}s`);
  });

  it('décrit les sons et les vibrations du jeu', () => {
    assert.equal(descriptionSons(), 'Un bip à chaque seconde, sous les 10 dernières secondes.');
    assert.equal(descriptionVibrations(), 'Le téléphone vibre quand un temps tombe à zéro.');
  });

  it('dit quoi faire avant « Commencer », et pourquoi la partie est en pause', () => {
    assert.equal(
      consignePret('Léa'),
      `Pose le téléphone à côté de l’échiquier, chaque moitié face à son joueur. Léa a les blancs et commence.`,
    );
    assert.equal(messagePause(false), `Pause${NBSP}: les deux temps sont arrêtés.`);
    assert.equal(
      messagePause(true),
      `La page a été rechargée${NBSP}: le temps écoulé a été décompté et la partie s’est mise en pause.`,
    );
  });

  it('dit comment la partie s’est finie', () => {
    assert.equal(titreFin('temps', 'Léa'), 'Léa gagne au temps');
    assert.equal(titreFin('mat', 'Bruno'), 'Bruno gagne');
    assert.equal(titreFin('nulle', null), 'Nulle');
    assert.equal(bilanFin('temps', 'Bruno'), 'Le temps de Bruno est tombé à zéro.');
    assert.equal(bilanFin('temps', 'Émile'), 'Le temps d’Émile est tombé à zéro.');
    assert.equal(bilanFin('mat', 'Léa'), 'Mat ou abandon, sur l’échiquier.');
    assert.equal(bilanFin('nulle', null), 'Personne ne gagne.');
  });

  it('annonce la victoire des noirs après une nulle avec l’option « Armageddon »', () => {
    assert.equal(titreFin('nulle', 'Bruno'), 'Bruno gagne');
    assert.equal(
      bilanFin('nulle', 'Léa'),
      `Nulle avec l’option ${cite('Armageddon')}${NBSP}: les noirs gagnent.`,
    );
  });
});

describe('le joueur au trait, pour les lecteurs d’écran', () => {
  it('dit « à toi de jouer », à la suite du prénom et du camp', () => {
    assert.equal(annonceAuTrait(), ', à toi de jouer');
  });
});
