import {
  ecrireRegles,
  type ExempleDePartie,
  type ReglesDuJeu,
} from '../../../shared/ui/regles/regles';
import type { ModeAffichageMot } from '../../../core/preferences/affichage-mot';
import { listerPrenoms } from '../../../shared/ui/format';
import type { Camp as NomDeCamp } from '../../la-pendule/session/lecture';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from '../domaine/configuration';
import type { Sort } from '../domaine/jugement';
import type { CodeErreur } from '../domaine/types';
import { DUREE_DU_DEBAT_EN_MS, QUESTIONS_PAR_JURE, type Defaite } from '../session/types';
import type { RoleAffiche } from './vue-partie';

/** Espace insécable, avant « : », « ; », « ! », « ? » et à l'intérieur des guillemets. */
const INS = '\u00a0';

const MINUTES_DE_DEBAT = DUREE_DU_DEBAT_EN_MS / 60_000;

const EN_LETTRES = ['Aucune', 'Une', 'Deux', 'Trois'];

function cite(texte: string): string {
  return `«${INS}${texte}${INS}»`;
}

/**
 * Les règles affichées sur l'écran de configuration. Les nombres viennent du jeu : une règle qui
 * change dans le code change ici aussi.
 */
export function reglesDuJeu(): ReglesDuJeu {
  return ecrireRegles({
    but: 'La taupe veut faire perdre son propre camp sans être démasquée ; les autres veulent gagner et la démasquer.',
    etapes: [
      'Quatre joueurs forment deux camps, les blancs et les noirs, pour une vraie partie d’échecs.',
      'Le téléphone passe de l’un à l’autre. Chacun lit son rôle en secret : l’un des quatre est la taupe.',
      'Les deux partenaires d’un camp jouent un coup sur deux. Le téléphone affiche à qui de jouer. Ton coup joué, touche la moitié de ton camp.',
      `Le camp battu passe en jugement : l’un des deux a-t-il fait exprès de perdre ? Toute la table débat ${MINUTES_DE_DEBAT} minutes.`,
      'Les vainqueurs et les jurés votent en secret contre l’un des deux battus.',
      'Si la taupe a plus de voix que son partenaire, elle est démasquée : tous les autres gagnent. Sinon, elle gagne seule. Mais si son camp a gagné aux échecs, seul son partenaire gagne.',
    ],
    details: [
      {
        titre: 'La taupe',
        lignes: [
          'La taupe est toujours l’un des quatre joueurs, jamais un juré. Son partenaire ne sait rien.',
          'Elle joue des coups permis, comme les autres, mais choisit ceux qui font perdre son camp.',
          'Un sabotage trop visible la trahit. Elle le fait passer pour une étourderie.',
        ],
      },
      {
        titre: 'Parler pendant la partie',
        lignes: [
          'On commente les coups déjà joués autant qu’on veut.',
          'On ne parle jamais des coups à venir, même à son partenaire.',
          'On peut accuser, se défendre et mentir. On ne montre jamais son rôle à l’écran.',
        ],
      },
      {
        titre: 'La pendule',
        lignes: [
          'Chaque camp a son temps, commun aux deux partenaires. Quand il tombe à zéro, le camp a perdu.',
          'Le téléphone retient le temps pris par chaque joueur. Au jugement, il affiche celui des deux battus.',
          'On peut abandonner. Les deux partenaires doivent être d’accord.',
          'Mat ou abandon : touchez « Fin de partie », puis le camp vainqueur.',
        ],
      },
      {
        titre: 'Les jurés',
        lignes: [
          'À plus de quatre joueurs, ceux qui ne jouent pas aux échecs sont jurés : ils surveillent la partie, puis votent.',
          `${EN_LETTRES[QUESTIONS_PAR_JURE]} fois par partie, chaque juré peut arrêter la pendule avec « Un juré interroge ». Il demande à un joueur de justifier un coup déjà joué.`,
        ],
      },
      {
        titre: 'Le jugement',
        lignes: [
          'Le camp battu est toujours jugé, même si la taupe est dans l’autre camp. Personne ne le sait encore.',
          'Les deux battus se défendent, mais ne votent pas.',
          'Pendant le débat, les votants peuvent se mettre d’accord. « Passer au vote » l’arrête avant la fin.',
          'À égalité de voix, la taupe s’en sort et gagne seule.',
        ],
      },
      {
        titre: 'Si le camp de la taupe gagne',
        lignes: [
          'La taupe a raté son sabotage : elle a perdu. Seul son partenaire gagne, sans les adversaires ni les jurés. On vote quand même, mais les voix ne changent rien.',
        ],
      },
      {
        titre: 'Partie nulle',
        lignes: [
          'Pat, répétition ou plus assez de pièces : personne ne gagne, et il n’y a pas de jugement.',
          'Touchez « Fin de partie », puis « Nulle ».',
          'On ne peut pas convenir d’une nulle.',
        ],
      },
      {
        titre: 'Un conseil',
        lignes: ['Mélangez les niveaux dans chaque camp.'],
      },
    ],
  });
}

export function exempleDePartie(): ExempleDePartie {
  return {
    intro: 'Léa et Tom ont les blancs, Bruno et Chloé les noirs. Emma est au jury.',
    etapes: [
      `Le téléphone passe entre les quatre joueurs${INS}: Tom est la taupe, et lui seul le sait.`,
      'Léa ouvre, Bruno répond, puis Tom, puis Chloé.',
      'Plus tard, Bruno laisse un cavalier sans défense. Tom fait semblant de ne pas le voir et avance un pion.',
      `${cite(`Le cavalier était gratuit${INS}!`)}, dit Léa. Le coup est joué${INS}: elle a le droit.`,
      `Emma arrête la pendule${INS}: ${cite(`Tom, pourquoi ce pion${INS}?`)} Tom invente une excuse.`,
      'Dix coups plus tard, Léa perd une tour, sans le faire exprès. Chloé fait mat.',
      'Jugement. Léa rappelle le cavalier oublié, Tom rappelle la tour perdue.',
      'Bruno vote contre Tom, Chloé et Emma contre Léa.',
      `La taupe était Tom, avec 1 voix sur 3${INS}: il n’est pas démasqué.`,
      'Tom gagne seul, malgré le mat de Chloé. Avec 2 voix contre lui, tous les autres auraient gagné.',
    ],
  };
}

export function messageConfiguration(code: CodeErreur): string {
  switch (code) {
    case 'PAS_ASSEZ_DE_JOUEURS':
      return `Il faut au moins ${JOUEURS_MINIMUM} joueurs pour jouer à La taupe.`;
    case 'TROP_DE_JOUEURS':
      return `La taupe se joue à ${JOUEURS_MAXIMUM} joueurs au plus. Mets les autres en pause.`;
    case 'PRENOM_VIDE':
      return 'Un joueur n’a pas de prénom.';
    case 'MEME_JOUEUR':
      return 'Le même joueur est assis à deux places.';
    case 'TEMPS_INVALIDE':
      return 'Choisis le temps de chaque camp.';
  }
}

export function descriptionSons(): string {
  return 'Un bip à chaque seconde, sous les 10 dernières secondes d’un camp.';
}

export function descriptionVibrations(): string {
  return 'Le téléphone vibre quand un temps tombe à zéro et quand la taupe est révélée.';
}

export function titrePassage(prenom: string): string {
  return `Passe le téléphone à ${prenom}`;
}

export function chapeauRole(prenom: string): string {
  return `${prenom}, garde l’écran pour toi. Tu peux relire ton rôle avant de passer le téléphone.`;
}

/** Autant de lettres dans les deux cas : la carte garde la même forme, vue de loin. */
export function texteRole(taupe: boolean): string {
  return taupe ? 'Tu es la taupe' : 'Tu joues loyal';
}

export function consigneRole(taupe: boolean): string {
  return taupe ? 'Fais perdre ton camp sans te trahir.' : 'Fais gagner ton camp, ouvre l’œil.';
}

export function consigneLecture(mode: ModeAffichageMot, ouverte: boolean): string {
  if (mode === 'maintenir') {
    return ouverte ? 'Lâche pour cacher' : 'Garde le doigt ici pour lire ton rôle';
  }
  return ouverte ? 'Touche pour cacher' : 'Touche ici pour lire ton rôle';
}

export function libelleSuiteRole(dernier: boolean): string {
  return dernier ? 'Tout le monde a lu' : 'Joueur suivant';
}

/** Sous la moitié d'un camp : qui jouera son coup suivant. */
export function libelleEnsuite(partenaire: string): string {
  return `Ensuite${INS}: ${partenaire}`;
}

export function titreQuestion(orateur: string | null): string {
  return orateur === null ? `Quel juré interroge${INS}?` : `${orateur} a la parole`;
}

export function chapeauQuestion(orateur: string | null): string {
  return orateur === null
    ? 'La pendule est arrêtée.'
    : 'Demande à un joueur de justifier un coup déjà joué. Pas un mot des coups à venir.';
}

export function questionsRestantes(nombre: number): string {
  return nombre === 0 ? 'Plus de question' : `${nombre} question${nombre >= 2 ? 's' : ''}`;
}

export function titreJugement(battus: readonly string[]): string {
  return `${listerPrenoms(battus)} passent en jugement`;
}

export function chapeauJugement(comment: Defaite['comment'], camp: NomDeCamp): string {
  const defaite =
    comment === 'temps' ? `Les ${camp} n’ont plus de temps.` : `Les ${camp} ont perdu.`;
  return `${defaite} L’un des deux a-t-il saboté la partie${INS}? À eux de se défendre.`;
}

export function libelleDebat(reste: string | null): string {
  return reste === null ? 'Le débat est clos, passez au vote' : `Débat${INS}: ${reste}`;
}

export function annonceDesVotants(votants: readonly string[]): string {
  return `${listerPrenoms(votants)} voteront en secret. Vous pouvez vous mettre d’accord avant.`;
}

export function chapeauVote(prenom: string): string {
  return `${prenom}, qui a saboté la partie${INS}? Vote à l’abri des regards.`;
}

export function titreDepouillement(nulle: boolean): string {
  return nulle ? 'Partie nulle' : 'Tout le monde a voté';
}

export function texteDepouillement(nulle: boolean): string {
  return nulle
    ? `Pas de vainqueur, pas de jugement${INS}: personne ne gagne. Reste à savoir qui était la taupe.`
    : 'Pose le téléphone au milieu de la table, que tout le monde voie.';
}

export function titreFin(taupe: string): string {
  return `La taupe était ${taupe}`;
}

export function bilanFin(fin: {
  readonly sort: Sort;
  readonly partenaire: string;
  readonly voix: number;
  readonly votants: number;
  readonly vainqueursAuxEchecs: readonly string[];
}): string {
  const voix = `avec ${fin.voix} voix sur ${fin.votants}`;
  switch (fin.sort) {
    case 'demasquee':
      return `Démasquée, ${voix}${INS}: tous les autres gagnent.`;
    case 'echappee':
      return `Pas démasquée, ${voix}${INS}: elle gagne, et personne d’autre. La victoire de ${listerPrenoms(fin.vainqueursAuxEchecs)} était truquée.`;
    case 'ratee':
      return `Son camp a gagné la partie${INS}: le sabotage a échoué. La victoire revient à ${fin.partenaire}, malgré la taupe.`;
    case 'nulle':
      return `Partie nulle${INS}: personne ne gagne.`;
  }
}

const ROLES: Readonly<Record<RoleAffiche, string>> = {
  taupe: 'La taupe',
  blancs: 'Blancs',
  noirs: 'Noirs',
  jure: 'Au jury',
};

export function libelleRole(role: RoleAffiche): string {
  return ROLES[role];
}
