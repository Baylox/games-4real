import { reglesDuPari } from '../../../shared/paris/libelles-paris';
import {
  ecrireRegles,
  type ExempleDePartie,
  type ReglesDuJeu,
} from '../../../shared/ui/regles/regles';
import { dePrenom } from '../../../shared/ui/format';
import {
  AJOUTS_POSSIBLES,
  JOUEURS_MINIMUM,
  MINUTES_PAR_DEFAUT,
  MINUTES_POSSIBLES,
} from '../domaine/configuration';
import { SEUIL_ALERTE_EN_MS } from '../domaine/temps';
import type { Ajout, CodeErreur } from '../domaine/types';
import type { Camp } from '../session/lecture';
import type { Issue } from '../session/types';

/** Espace insécable, avant « : », « ; », « ! », « ? », « s » et à l'intérieur des guillemets. */
const INS = ' ';

const SECONDES_D_ALERTE = SEUIL_ALERTE_EN_MS / 1_000;

/** « 3 ou 5 », « 1, 3, 5 ou 10 » */
function enumerer(elements: readonly (number | string)[]): string {
  return `${elements.slice(0, -1).join(', ')} ou ${elements[elements.length - 1]}`;
}

function cite(texte: string): string {
  return `«${INS}${texte}${INS}»`;
}

/** « aucun, 2 ou 5 » : les ajouts proposés, « aucun » pour zéro. */
const AJOUTS_EN_TOUTES_LETTRES = AJOUTS_POSSIBLES.map((ajout) =>
  ajout === 0 ? 'aucun' : String(ajout),
);

/**
 * Les règles affichées sur l'écran de configuration. Les nombres viennent du domaine : une règle
 * qui change dans le jeu change ici aussi.
 */
export function reglesDuJeu(): ReglesDuJeu {
  return ecrireRegles({
    but: 'Gagne ta partie d’échecs avant que ton temps tombe à zéro.',
    etapes: [
      'Posez le téléphone à côté d’un vrai échiquier, une moitié de l’écran face à chaque joueur.',
      'Touchez « Commencer ». Les blancs commencent, et leur temps s’écoule.',
      'Joue ton coup, puis touche ta moitié de l’écran. Ton temps s’arrête, celui de l’autre part.',
      'Si ton temps tombe à zéro, tu as perdu, même si tu étais en train de gagner.',
      'Mat ou abandon : touchez « Fin de partie », puis le prénom du vainqueur.',
    ],
    details: [
      {
        titre: 'Les échecs',
        lignes: [
          'On joue avec les vraies règles. Le téléphone ne juge que le temps.',
          'Nulle : touchez « Fin de partie », puis « Nulle ». Personne ne gagne, sauf avec l’option « Armageddon ».',
        ],
      },
      {
        titre: 'Les joueurs',
        lignes: [
          'Deux joueurs, choisis parmi les présents. Les joueurs en pause ne jouent pas.',
          'L’un a les blancs, l’autre les noirs. Un bouton inverse les couleurs.',
        ],
      },
      {
        titre: 'Les temps',
        lignes: [
          `Chacun a le sien : ${enumerer(MINUTES_POSSIBLES)} minutes (${MINUTES_PAR_DEFAUT} par défaut).`,
          `Un ajout est possible après chaque coup : ${enumerer(AJOUTS_EN_TOUTES_LETTRES)} secondes (aucun par défaut).`,
          'L’ajout compte quand tu touches ta moitié.',
          'Tu oublies de toucher ta moitié ? Ton temps continue de s’écouler.',
          'Toucher la moitié de l’autre ne fait rien.',
          `Sous ${SECONDES_D_ALERTE} secondes, le temps passe en rouge. Si les sons sont activés, le téléphone bipe à chaque seconde.`,
        ],
      },
      {
        titre: 'Les pauses',
        lignes: [
          'Une pause arrête les deux temps.',
          'Si la page est rechargée, le temps écoulé est décompté et la partie reprend en pause.',
        ],
      },
      {
        titre: 'L’option « Armageddon »',
        lignes: [
          'Il n’y a pas de nulle : une nulle fait gagner les noirs.',
          'Pour équilibrer, donnez plus de temps aux blancs.',
          'On peut inverser les couleurs avant la partie, ou à la « Revanche ». Les temps ne bougent pas : les blancs gardent le temps le plus long.',
        ],
      },
      reglesDuPari(true, { armageddon: true }),
    ],
  });
}

/** La partie de l'issue, racontée pas à pas sous les règles. */
export function exempleDePartie(): ExempleDePartie {
  return {
    intro:
      'Bruno joue contre Léa, qui débute. Pour équilibrer, Bruno prend 5 minutes et Léa 15 minutes.',
    etapes: [
      'Léa a les blancs. On pose le téléphone à côté de l’échiquier, chaque moitié de l’écran face à un joueur.',
      `On touche ${cite('Commencer')}${INS}: le temps de Léa s’écoule.`,
      `Léa joue son coup, puis touche sa moitié${INS}: son temps s’arrête, celui de Bruno part.`,
      'Bruno joue, touche sa moitié, et ainsi de suite.',
      `Quand il ne reste que ${SECONDES_D_ALERTE} secondes à Bruno, son temps passe en rouge et le téléphone bipe à chaque seconde.`,
      `Le temps de Bruno tombe à zéro${INS}: Léa gagne, même si Bruno allait la mettre mat.`,
      `Si quelqu’un est mat, abandonne ou si les deux acceptent la nulle, on touche ${cite('Fin de partie')} et on dit comment elle s’est finie.`,
      `Avec l’option ${cite('Armageddon')}, une nulle ferait gagner Bruno, qui a les noirs${INS}: Léa, qui a plus de temps, doit jouer pour gagner.`,
    ],
  };
}

export function messageJoueursManquants(): string {
  return `${messageConfiguration('PAS_ASSEZ_DE_JOUEURS')} Ajoute ceux qui manquent.`;
}

export function messageConfiguration(code: CodeErreur): string {
  switch (code) {
    case 'PAS_ASSEZ_DE_JOUEURS':
      return `Il faut au moins ${JOUEURS_MINIMUM} joueurs pour jouer à La pendule d’échecs.`;
    case 'DEUX_JOUEURS_ATTENDUS':
      return 'Choisis un joueur pour les blancs et un pour les noirs.';
    case 'PRENOM_VIDE':
      return 'Un joueur n’a pas de prénom.';
    case 'MEME_JOUEUR':
      return 'Choisis deux joueurs différents.';
    case 'TEMPS_INVALIDE':
      return `Choisis ${enumerer(MINUTES_POSSIBLES)} minutes.`;
    case 'AJOUT_INVALIDE':
      return `Choisis ${enumerer(AJOUTS_EN_TOUTES_LETTRES).replace('aucun', 'aucun ajout')} secondes.`;
  }
}

export function libelleCamp(camp: Camp): string {
  return camp === 'blancs' ? 'Blancs' : 'Noirs';
}

export function libelleAjout(ajout: Ajout): string {
  return ajout === 0 ? 'Aucun' : `${ajout}${INS}s`;
}

/** Sous la case de l'option, sur l'écran de configuration. */
export function descriptionArmageddon(): string {
  return `Pas de nulle${INS}: une nulle fait gagner les noirs. Donne plus de temps aux blancs pour équilibrer.`;
}

export function descriptionSons(): string {
  return `Un bip à chaque seconde, sous les ${SECONDES_D_ALERTE} dernières secondes.`;
}

export function descriptionVibrations(): string {
  return 'Le téléphone vibre quand un temps tombe à zéro.';
}

/**
 * Lu par les lecteurs d'écran à la suite du prénom et du camp, sur la moitié du joueur dont le
 * temps s'écoule : à l'écran, seule son apparence le montre.
 */
export function annonceAuTrait(): string {
  return ', à toi de jouer';
}

/** Lu par les lecteurs d'écran quand un joueur touche sa moitié : le trait passe à l'autre. */
export function annonceTraitPasse(prenom: string): string {
  return `À ${prenom} de jouer.`;
}

/** Lu par les lecteurs d'écran, une fois, quand le temps du joueur au trait passe en alerte. */
export function annonceAlerte(prenom: string): string {
  return `${prenom}, moins de ${SECONDES_D_ALERTE} secondes.`;
}

/** `blancs` : le prénom de celui qui a les blancs. */
export function consignePret(blancs: string): string {
  return `Pose le téléphone à côté de l’échiquier, chaque moitié face à son joueur. ${blancs} a les blancs et commence.`;
}

export function messagePause(apresRechargement: boolean): string {
  return apresRechargement
    ? `La page a été rechargée${INS}: le temps écoulé a été décompté et la partie s’est mise en pause.`
    : `Pause${INS}: les deux temps sont arrêtés.`;
}

/** `gagnant` : `null` pour une nulle, sauf avec l'option « Armageddon ». */
export function titreFin(comment: Issue['comment'], gagnant: string | null): string {
  if (gagnant === null) {
    return 'Nulle';
  }
  return comment === 'temps' ? `${gagnant} gagne au temps` : `${gagnant} gagne`;
}

/** `perdant` : `null` pour une nulle, sauf avec l'option « Armageddon ». */
export function bilanFin(comment: Issue['comment'], perdant: string | null): string {
  switch (comment) {
    case 'temps':
      return `Le temps ${dePrenom(perdant ?? '')} est tombé à zéro.`;
    case 'mat':
      return 'Mat ou abandon, sur l’échiquier.';
    case 'nulle':
      return perdant === null
        ? 'Personne ne gagne.'
        : `Nulle avec l’option ${cite('Armageddon')}${INS}: les noirs gagnent.`;
  }
}
