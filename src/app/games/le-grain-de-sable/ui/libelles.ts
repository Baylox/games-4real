import {
  ecrireRegles,
  type ExempleDePartie,
  type ReglesDuJeu,
} from '../../../shared/ui/regles/regles';
import type { ModeAffichageMot } from '../../../core/preferences/affichage-mot';
import {
  CIBLES,
  ECART_D_UN_GRAIN,
  ECART_MAXIMUM,
  NOMBRE_DE_MANCHES,
  SECONDES_APRES_LA_CIBLE,
} from '../domaine/chrono';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from '../domaine/configuration';
import { DUREE_VISIBLE_EN_MS } from '../domaine/temps';
import type { CodeErreur, Ecart } from '../domaine/types';
import { GRAINS_POUR_GAGNER, type Issue } from '../domaine/verdict';
import type { EssaiDevoile, LigneAffichee, MancheAffichee, SuiteDuBilan } from './vue-partie';

/** Espace insécable, avant « : », « ; », « ! », « ? », « s » et à l'intérieur des guillemets. */
const INS = '\u00a0';

const SECONDES_VISIBLES = DUREE_VISIBLE_EN_MS / 1_000;

const cite = (texte: string): string => `«${INS}${texte}${INS}»`;

const enSecondes = (ecart: Ecart): string => String(ecart / 2).replace('.', ',');

/** Un écart en demi-secondes, tel que l'écran l'affiche : « 0,5 s ». */
export function formaterEcart(ecart: Ecart): string {
  return `${enSecondes(ecart)}${INS}s`;
}

/** Un temps en centièmes de seconde, tel que le chrono l'affiche : « 2,62 s ». */
export function formaterTemps(centiemes: number): string {
  const secondes = Math.floor(centiemes / 100);
  return `${secondes},${String(centiemes % 100).padStart(2, '0')}${INS}s`;
}

/** « 2 secondes » : à partir de là, un écart est un grain de sable. */
const SEUIL = `${enSecondes(ECART_D_UN_GRAIN)} secondes`;

/** « 8, 12 puis 16 secondes » */
const LES_CIBLES = `${CIBLES.slice(0, -1).join(', ')} puis ${CIBLES[CIBLES.length - 1]} secondes`;

const compter = (nombre: number, singulier: string, pluriel = `${singulier}s`): string =>
  `${nombre}${INS}${nombre >= 2 ? pluriel : singulier}`;

/** « 1 grain de sable », « 2 grains de sable » */
export function nomDuGrain(nombre: number): string {
  return compter(nombre, 'grain de sable', 'grains de sable');
}

/**
 * Les règles affichées sur l'écran de configuration. Les nombres viennent du domaine : une règle
 * qui change dans le jeu change ici aussi.
 */
export function reglesDuJeu(): ReglesDuJeu {
  return ecrireRegles({
    but: 'Démasquez le saboteur : il rate exprès son chrono, et il ment.',
    etapes: [
      'Chacun lit son rôle en secret. Un seul joueur sabote, toute la partie.',
      `À ton tour, touche « Partir ». Le chrono se cache après ${SECONDES_VISIBLES} secondes. Compte dans ta tête.`,
      'Touche « Stop » au plus près de la cible. Puis lis ton écart, en secret.',
      'Le téléphone montre tous les écarts, sans les prénoms. Chacun dit lequel est le sien. On a le droit de mentir.',
      `Un écart de ${SEUIL} ou plus est un grain de sable. Le saboteur doit en poser un dans deux manches sur trois.`,
      'À la fin, débattez, puis votez en secret. Le saboteur gagne avec ses deux grains, s’il n’est pas démasqué. Sinon, la table gagne.',
    ],
    details: [
      {
        titre: 'La partie',
        lignes: [
          `De ${JOUEURS_MINIMUM} à ${JOUEURS_MAXIMUM} joueurs présents. Les joueurs en pause ne jouent pas.`,
          `${NOMBRE_DE_MANCHES} manches. Les cibles : ${LES_CIBLES}.`,
        ],
      },
      {
        titre: 'Pendant un essai',
        lignes: [
          'Avant de compter, lis la question à voix haute.',
          'La table en débat pendant ton essai. Elle a le droit de te déconcentrer.',
          'Interdit : dire un nombre, compter à voix haute, regarder une montre.',
          'Interdit aussi : montrer ou annoncer son écart avant la liste.',
          'Tourne l’écran vers toi pour cacher ton pouce.',
        ],
      },
      {
        titre: 'Ton écart',
        lignes: [
          `Il est arrondi à la demi-seconde : ${formaterEcart(ECART_MAXIMUM)} au plus.`,
          `L’écran reste le même jusqu’à ${SECONDES_APRES_LA_CIBLE} secondes après la cible, que tu touches « Stop » tôt, tard ou jamais.`,
          'Personne ne peut donc deviner ton écart à la durée.',
        ],
      },
      {
        titre: 'Les annonces',
        lignes: [
          'Posez le téléphone au milieu de la table. Il note les annonces, puis compare.',
          'Trop de joueurs réclament un écart, ou personne n’avoue le pire : quelqu’un ment.',
          'Quand tu joues avec la table, dire la vérité l’aide presque toujours, même si ton essai est mauvais.',
        ],
      },
      {
        titre: 'Les manches propres',
        lignes: [
          'Une manche sans grain de sable est propre.',
          'Deux manches propres : la table gagne aussitôt. Le saboteur ne peut plus en rater deux.',
        ],
      },
      {
        titre: 'Le vote',
        lignes: [
          'Le saboteur est démasqué s’il a strictement plus de voix que tout autre joueur.',
          'À égalité, il s’échappe.',
          'Seuls comptent les grains qu’il a posés lui-même.',
        ],
      },
      {
        titre: 'Un essai coupé',
        lignes: [
          'Trois causes : page rechargée, écran quitté, téléphone verrouillé.',
          'Coupé avant « Stop », il recommence.',
          'Coupé après « Stop », il garde son écart.',
        ],
      },
    ],
  });
}

/** Une partie racontée pas à pas, affichée sous les règles. */
export function exempleDePartie(): ExempleDePartie {
  const [demi, une, trois] = [1, 2, 6].map(formaterEcart);
  return {
    intro: 'Alice, Bruno, Chloé, David et Emma jouent. Chloé sabote, elle seule le sait.',
    etapes: [
      `Manche 1, cible ${CIBLES[0]} secondes. Alice lit sa question, la table s’en mêle, elle compte et lit ${cite(demi)}. Chloé, elle, laisse filer le chrono${INS}: ${cite(trois)}.`,
      `Le téléphone montre la liste${INS}: ${[demi, demi, une, une, trois].join(', ')}. Un grain de sable.`,
      `Alice et Bruno annoncent ${demi}, David et Emma ${une}. Chloé ment${INS}: ${cite(demi)}.`,
      `${demi} est deux fois sur la liste, trois joueurs le réclament, et personne n’avoue ${trois}${INS}: Alice, Bruno ou Chloé ment.`,
      `Manche 2, Chloé vise juste. David se laisse distraire, pose un grain de sable et l’avoue.`,
      `Manche 3, Chloé rate encore exprès et réclame l’écart de Bruno. Cette fois, il était seul à l’avoir${INS}: Bruno ou Chloé ment.`,
      `Au vote, Alice et Bruno désignent Chloé${INS}; Chloé, David et Emma désignent Bruno.`,
      `Chloé a posé ses deux grains et n’a que 2 voix contre 3${INS}: elle gagne. Avec le vote d’Emma contre Chloé, la table gagnait.`,
    ],
  };
}

export function messageJoueursManquants(): string {
  return `${messageConfiguration('PAS_ASSEZ_DE_JOUEURS')} Ajoute ceux qui manquent.`;
}

export function messageConfiguration(code: CodeErreur): string {
  switch (code) {
    case 'PAS_ASSEZ_DE_JOUEURS':
      return `Il faut au moins ${JOUEURS_MINIMUM} joueurs pour jouer au Grain de sable.`;
    case 'TROP_DE_JOUEURS':
      return `Le grain de sable se joue à ${JOUEURS_MAXIMUM} joueurs au plus.`;
    case 'PRENOM_VIDE':
      return 'Un joueur n’a pas de prénom.';
    case 'PRENOM_EN_DOUBLE':
      return 'Deux joueurs portent le même prénom.';
    case 'PAS_ASSEZ_DE_QUESTIONS':
      return 'Il n’y a pas assez de questions pour jouer.';
    case 'ANNONCE_INVALIDE':
      return 'Choisis un écart de la liste.';
    case 'SUSPECT_INVALIDE':
      return 'Désigne un autre joueur que toi.';
  }
}

export function descriptionSons(): string {
  return 'Deux notes quand le saboteur est dévoilé. Rien pendant les essais.';
}

export function descriptionVibrations(): string {
  return 'Le téléphone vibre quand un rôle s’affiche et quand le saboteur est dévoilé. Jamais pendant les essais.';
}

export function libelleManche(manche: number): string {
  return `Manche ${manche} sur ${NOMBRE_DE_MANCHES}`;
}

export function titrePassage(prenom: string): string {
  return `Passe le téléphone à ${prenom}`;
}

export function tourDe(prenom: string): string {
  return `À toi, ${prenom}`;
}

export function libelleCible(cible: number): string {
  return `Cible${INS}: ${cible} secondes`;
}

// Le rôle.

export function chapeauRole(prenom: string): string {
  return `${prenom}, garde l’écran pour toi. Les autres, regardez ailleurs.`;
}

export function legendeRole(): string {
  return 'Ton rôle';
}

/** Deux textes de même allure : la carte ne trahit rien à qui la verrait de loin. */
export function texteRole(sabote: boolean): string {
  return sabote ? 'Tu sabotes la partie' : 'Tu joues avec la table';
}

/** Sous la carte, le même pour tous. */
export function rappelDesMissions(): string {
  return `Avec la table${INS}: vise juste. Qui sabote${INS}: rate de ${SEUIL} ou plus, dans au moins deux manches, sans te faire démasquer.`;
}

export function libelleSuiteRole(dernier: boolean): string {
  return dernier ? 'Commencer la manche' : 'Joueur suivant';
}

/** Le bouton sous la carte. `quoi` : « ton rôle », « ton écart ». */
export function consigneLecture(mode: ModeAffichageMot, visible: boolean, quoi: string): string {
  if (mode === 'toucher') {
    return visible ? `Touche encore pour cacher ${quoi}` : `Touche ici pour lire ${quoi}`;
  }
  return visible ? `Relâche pour cacher ${quoi}` : `Maintiens ici pour lire ${quoi}`;
}

// L'essai.

export function consigneQuestion(prenom: string): string {
  return `${prenom}, lis cette question à voix haute. La table en débat pendant ton essai, sans dire un seul nombre.`;
}

/** Tout se lit avant « Partir » : pendant que le temps court, l'écran ne dit plus rien de nouveau. */
export function consigneEssai(cible: number): string {
  return `Garde l’écran tourné vers toi. Le chrono s’affiche ${SECONDES_VISIBLES} secondes, puis se cache. Compte dans ta tête et touche ${cite('Stop')} à ${cible} secondes. Ton écart s’affiche un peu plus tard${INS}: d’ici là, fais comme si tu comptais encore.`;
}

export function messageInterrompu(): string {
  return `L’essai a été coupé avant ${cite('Stop')}${INS}: il est annulé. Recommence-le depuis le début.`;
}

/** À la place du chrono, une fois « Stop » touché. */
export function confirmationStop(): string {
  return 'Noté';
}

export function chapeauEcart(prenom: string): string {
  return `${prenom}, lis ton écart sans le montrer. N’en dis rien avant la liste.`;
}

export function legendeEcart(): string {
  return 'Ton écart';
}

export function libelleSuiteEcart(dernier: boolean): string {
  return dernier ? 'Voir la manche' : 'Joueur suivant';
}

// Les annonces et le bilan.

export function titreAnnonces(prenom: string | null): string {
  return prenom === null ? 'Tout le monde a parlé' : `${prenom}, quel écart est le tien${INS}?`;
}

export function chapeauAnnonces(complet: boolean): string {
  return complet
    ? 'Comparez maintenant les annonces à la liste.'
    : 'Posez le téléphone au milieu de la table. Dis ton écart à voix haute, vrai ou faux, et touche-le.';
}

/** Sous un écart de la liste, pendant les annonces. */
export function libelleSurLaListe(nombre: number): string {
  return `${nombre} sur la liste`;
}

/** « 2 sur la liste, 3 annoncés » */
export function detailDeLaLigne({ nombre, joueurs }: LigneAffichee): string {
  const annonces =
    joueurs.length === 0 ? 'personne ne l’avoue' : compter(joueurs.length, 'annoncé');
  return `${libelleSurLaListe(nombre)}, ${annonces}`;
}

/** Vrai si cet écart n'est pas réclamé par autant de joueurs que la liste en montre. */
export function ligneDouteuse({ nombre, joueurs }: LigneAffichee): boolean {
  return joueurs.length !== nombre;
}

export function titreBilan({ propre, grains }: MancheAffichee): string {
  return propre ? 'Manche propre' : nomDuGrain(grains);
}

export function texteBilan(
  { propre, lignes }: Pick<MancheAffichee, 'propre' | 'lignes'>,
  suite: SuiteDuBilan,
): string {
  if (!propre) {
    return lignes.some(ligneDouteuse)
      ? 'Les annonces ne collent pas à la liste. Quelqu’un ment.'
      : 'Les annonces collent à la liste. Reste à savoir qui a raté exprès.';
  }
  const constat = `Aucun écart de ${SEUIL} ou plus.`;
  switch (suite) {
    case 'manche':
      return `${constat} Encore une manche propre, et la table gagne.`;
    case 'debat':
      return `${constat} Au débat, maintenant.`;
    case 'fin':
      return `${constat} C’est la deuxième${INS}: la table a gagné.`;
  }
}

export function libelleSuiteBilan(suite: SuiteDuBilan): string {
  switch (suite) {
    case 'manche':
      return 'Manche suivante';
    case 'debat':
      return 'Passer au débat';
    case 'fin':
      return 'Voir le résultat';
  }
}

// Le débat et le vote.

export function titreDebat(): string {
  return `Qui sabote${INS}?`;
}

export function chapeauDebat(): string {
  return 'Recoupez les annonces, accusez, défendez-vous. Puis votez en secret, chacun son tour.';
}

/** « Manche 2, cible 12 secondes » */
export function titreDeManche({ numero, cible }: MancheAffichee): string {
  return `Manche ${numero}, cible ${cible} secondes`;
}

export function chapeauVote(prenom: string): string {
  return `${prenom}, désigne en secret qui sabote la partie.`;
}

export function titreConfirmationVote(prenom: string): string {
  return `Désigner ${prenom}${INS}?`;
}

export function libelleConfirmationVote(prenom: string): string {
  return `Désigner ${prenom}`;
}

// La fin.

export function titreFin(issue: Issue, saboteur: string): string {
  return issue === 'echappe' ? `${saboteur} s’échappe et gagne` : 'La table gagne';
}

/**
 * `grains` et `voix` : ceux du saboteur. Le jeu ne connaît pas le genre des joueurs : la phrase
 * nomme le joueur au lieu d'accorder « démasqué ».
 */
export function texteFin(issue: Issue, saboteur: string, grains: number, voix: number): string {
  const constat = `${saboteur} sabotait la partie`;
  switch (issue) {
    case 'echappe':
      return `${constat}${INS}: ${nomDuGrain(grains)} posés, et ${voix === 0 ? 'aucune voix' : `${voix}${INS}voix ne ${voix >= 2 ? 'suffisent' : 'suffit'} pas`}.`;
    case 'demasque':
      return `${constat}${INS}: ${voix}${INS}voix, plus que tout autre joueur.`;
    case 'rate':
      return grains === 0
        ? `${constat}, mais n’a posé aucun grain de sable.`
        : `${constat}, mais n’a posé qu’un grain de sable sur les ${GRAINS_POUR_GAGNER} qu’il fallait.`;
    case 'propre':
      return `Deux manches propres${INS}: ${saboteur}, qui sabotait la partie, ne peut plus en rater deux.`;
  }
}

/** Les vrais écarts d'un joueur, manche après manche : « 3 s (annoncé 0,5 s) · 0,5 s · 0 s ». */
export function detailDesEssais(essais: readonly EssaiDevoile[]): string {
  return essais
    .map(({ ecart, annonce }) =>
      annonce === null || annonce === ecart
        ? formaterEcart(ecart)
        : `${formaterEcart(ecart)} (annoncé ${formaterEcart(annonce)})`,
    )
    .join(' · ');
}

export function libelleVoix(voix: number): string {
  return `${voix}${INS}voix`;
}
