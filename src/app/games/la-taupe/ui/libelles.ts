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
export function reglesDuJeu(): readonly string[] {
  return [
    `Quatre joueurs, deux camps de deux, une vraie partie d’échecs. Dans chaque camp, on joue un coup sur deux${INS}: le téléphone dit à qui.`,
    `L’un des quatre est la taupe${INS}: elle veut faire perdre son camp sans se faire repérer. Chacun apprend son rôle en secret.`,
    'On commente les coups déjà joués autant qu’on veut, jamais les coups à venir.',
    `Chaque camp a sa pendule${INS}: temps écoulé, partie perdue. Pour abandonner, les deux partenaires doivent être d’accord.`,
    `Au-delà de quatre, les autres sont jurés. ${EN_LETTRES[QUESTIONS_PAR_JURE]} fois par partie, un juré peut arrêter la pendule et demander à un joueur de justifier un coup déjà joué.`,
    `Le camp battu passe en jugement${INS}: ${MINUTES_DE_DEBAT} minutes de débat, où l’on peut se concerter, puis les vainqueurs et les jurés votent en secret contre l’un des deux battus.`,
    'Si la taupe a plus de voix que son partenaire, elle est démasquée et tous les autres gagnent. Sinon, elle gagne seule. À égalité, elle s’en sort.',
    'Si le camp de la taupe gagne la partie d’échecs, elle a perdu, et seul son partenaire gagne.',
    `Partie nulle (pat, répétition, plus assez de pièces)${INS}: personne ne gagne. On ne peut pas convenir d’une nulle.`,
    'Ce jeu ne rapporte pas de points. Pour l’équilibre, mélangez les niveaux dans chaque camp.',
  ];
}

export function exempleDePartie(): { readonly intro: string; readonly etapes: readonly string[] } {
  return {
    intro: 'Léa et Tom ont les blancs, Bruno et Chloé les noirs. Emma est au jury.',
    etapes: [
      `Le téléphone passe entre les quatre joueurs${INS}: Tom est la taupe, et lui seul le sait.`,
      'Léa ouvre, Bruno répond, puis Tom, puis Chloé.',
      'Bruno laisse un cavalier en prise. Tom fait semblant de ne pas le voir et avance un pion.',
      `${cite(`Le cavalier était gratuit${INS}!`)}, dit Léa. Le coup est joué${INS}: elle a le droit.`,
      `Emma arrête la pendule${INS}: ${cite(`Tom, pourquoi ce pion${INS}?`)} Il craignait une fourchette, dit-il.`,
      'Dix coups plus tard, Léa perd une tour, sans le faire exprès. Chloé fait mat.',
      'Jugement. Léa rappelle le cavalier oublié, Tom rappelle la tour perdue.',
      'Bruno vote contre Tom, Chloé et Emma contre Léa.',
      `La taupe était Tom, avec 1 voix sur 3${INS}: il n’est pas démasqué.`,
      'Tom gagne seul, et le mat de Chloé ne compte pas. Avec 2 voix contre lui, tous les autres auraient gagné.',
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
  return `${prenom}, lis ton rôle à l’abri des regards. Il ne se relit pas ensuite.`;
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
