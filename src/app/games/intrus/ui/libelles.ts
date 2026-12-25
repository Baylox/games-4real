import {
  avecInsecables,
  ecrireRegles,
  type ExempleDePartie,
  type ReglesDuJeu,
} from '../../../shared/ui/regles/regles';
import type { ModeAffichageMot } from '../../../core/preferences/affichage-mot';
import { dePrenom, listerPrenoms } from '../../../shared/ui/format';
import type { IdContrainte } from '../domaine/contraintes';
import { DUREE_INDICE_EN_SECONDES, type TempsDeParole } from '../domaine/chrono-indice';
import type { DureeMinuteur } from '../domaine/minuteur';
import type { CodeErreur, Role, Vainqueur } from '../domaine/types';
import type { ResultatPartie } from '../session/lecture';
import type { SuiteRevelation } from '../session/session';

export function titreVictoire({
  vainqueur,
  nombreIntrus,
  joueurs,
}: Pick<ResultatPartie, 'vainqueur' | 'nombreIntrus' | 'joueurs'>): string {
  switch (vainqueur) {
    case 'civils':
      return 'Les civils gagnent';
    case 'intrus':
      return nombreIntrus > 1 ? 'Les intrus gagnent' : 'L’intrus gagne';
    case 'sans-mot': {
      const gagnant = joueurs.find((joueur) => joueur.role === 'sans-mot');
      return `${gagnant?.prenom ?? 'Le joueur sans mot'} gagne la partie`;
    }
  }
}

export function libelleRole(role: Role): string {
  switch (role) {
    case 'civil':
      return 'Civil';
    case 'intrus':
      return 'Intrus';
    case 'sans-mot':
      return 'Sans mot';
    case 'dindon':
      return 'Dindon';
  }
}

export function annonceIntrus(prenoms: readonly string[]): string {
  return prenoms.length > 1
    ? `Les intrus étaient ${listerPrenoms(prenoms)}`
    : `L’intrus était ${listerPrenoms(prenoms)}`;
}

export interface AnnonceDeFin<J> {
  readonly role: 'intrus' | 'sans-mot' | 'dindon' | 'inseparables' | 'enqueteur';
  readonly joueurs: readonly J[];
  readonly texte: string;
}

/** Qui était qui, en tête de l'écran de fin : le joueur sans mot passe devant s'il a gagné, les inséparables ferment la marche. */
export function annoncesDeFin<J extends { readonly prenom: string }>(resultat: {
  readonly vainqueur: Vainqueur;
  readonly intrus: readonly J[];
  readonly sansMot: (J & { readonly elimine: boolean }) | null;
  readonly dindon?: (J & { readonly elimine: boolean }) | null;
  /** Les deux joueurs liés, ou aucun. */
  readonly inseparables?: readonly J[];
  /** L'enquêteur, ou `null` sans l'option. */
  readonly enqueteur?: J | null;
}): AnnonceDeFin<J>[] {
  const {
    vainqueur,
    intrus,
    sansMot,
    dindon = null,
    inseparables = [],
    enqueteur = null,
  } = resultat;
  const annonces: AnnonceDeFin<J>[] = [
    { role: 'intrus', joueurs: intrus, texte: annonceIntrus(intrus.map((j) => j.prenom)) },
  ];
  if (sansMot !== null) {
    const annonce: AnnonceDeFin<J> = {
      role: 'sans-mot',
      joueurs: [sansMot],
      texte: annonceSansMot(sansMot.prenom, victoireSansMot(vainqueur, sansMot.elimine)),
    };
    annonces.splice(vainqueur === 'sans-mot' ? 0 : 1, 0, annonce);
  }
  if (dindon !== null) {
    annonces.push({
      role: 'dindon',
      joueurs: [dindon],
      texte: annonceDindon(dindon.prenom, dindon.elimine),
    });
  }
  if (inseparables.length > 0) {
    annonces.push({
      role: 'inseparables',
      joueurs: inseparables,
      texte: annonceInseparables(inseparables.map((j) => j.prenom)),
    });
  }
  if (enqueteur !== null) {
    annonces.push({
      role: 'enqueteur',
      joueurs: [enqueteur],
      texte: annonceEnqueteur(enqueteur.prenom),
    });
  }
  return annonces;
}

/** Comment le joueur sans mot a gagné seul : éliminé, par sa devinette ; resté en jeu, en survivant aux intrus. */
export type VictoireSansMot = 'devinette' | 'jusqu-au-bout';

function victoireSansMot(vainqueur: Vainqueur, elimine: boolean): VictoireSansMot | null {
  if (vainqueur !== 'sans-mot') {
    return null;
  }
  return elimine ? 'devinette' : 'jusqu-au-bout';
}

export function annonceSansMot(prenom: string, victoire: VictoireSansMot | null): string {
  const annonce = `Le joueur sans mot était ${prenom}`;
  switch (victoire) {
    case 'devinette':
      return `${annonce}, qui a deviné le mot des civils`;
    case 'jusqu-au-bout':
      return `${annonce}, qui a tenu jusqu’au bout`;
    case null:
      return annonce;
  }
}

export function annonceDindon(prenom: string, elimine: boolean): string {
  return elimine
    ? `Le dindon était ${prenom}, qui s’est fait éliminer`
    : `Le dindon était ${prenom}, qui ne s’est pas fait éliminer`;
}

export function annonceInseparables(prenoms: readonly string[]): string {
  return `Les inséparables étaient ${listerPrenoms(prenoms)}`;
}

export function annonceEnqueteur(prenom: string): string {
  return `L’enquêteur était ${prenom}`;
}

/** Ligne lue par l'enquêteur sous son mot, sur son papier. */
export function mentionEnqueteur(): string {
  return 'Tu es l’enquêteur\u00a0: en votant, tu pourras enquêter une fois.';
}

/** Sous l'option de l'enquêteur, tant que le vote secret n'est pas coché. */
export function conditionEnqueteur(): string {
  return 'Se joue avec le vote secret\u00a0: coche-le dans les variantes.';
}

/** La réponse que l'enquêteur lit sur son bulletin. */
export function texteEnquete(prenom: string, aLeMotDesCivils: boolean): string {
  return aLeMotDesCivils
    ? `${prenom} a le mot des civils.`
    : `${prenom} n’a pas le mot des civils.`;
}

export function libelleEnqueterSur(prenom: string): string {
  return `Enquêter sur ${prenom}`;
}

/** Ligne lue par un inséparable sous son mot, sur son papier. */
export function mentionInseparable(prenom: string): string {
  return `Ton inséparable\u00a0: ${prenom}. Vous sortez ensemble.`;
}

/** `inseparable` : prénom de l'inséparable qui sort avec le joueur éliminé, toujours un civil comme lui. */
export function titreRevelation(
  prenom: string,
  role: Role,
  inseparable: string | null = null,
): string {
  if (inseparable !== null) {
    return `${prenom} et ${inseparable} avaient le mot des civils`;
  }
  switch (role) {
    case 'civil':
      return `${prenom} avait le mot des civils`;
    case 'intrus':
      return `${prenom} avait le mot de l’intrus`;
    case 'sans-mot':
      return `${prenom} n’avait pas de mot`;
    case 'dindon':
      return `${prenom} était le dindon`;
  }
}

/** Ce que porte la face de la carte, à la révélation : le rôle, ou « Civils » quand deux inséparables sortent ensemble. */
export function libelleRoleRevele(role: Role, aDeux: boolean): string {
  return aDeux ? 'Civils' : libelleRole(role);
}

export function texteRevelation(
  prenom: string,
  role: Role,
  suite: SuiteRevelation,
  inseparable: string | null = null,
): string {
  if (inseparable !== null) {
    const sortie = `${prenom} et ${inseparable} étaient inséparables\u00a0: ${inseparable} sort aussi.`;
    return suite === 'fin'
      ? `${sortie} Il ne reste plus assez de civils\u00a0: la partie est finie.`
      : `${sortie} La partie continue.`;
  }
  if (suite === 'devinette') {
    return `Dernière chance pour ${prenom} : deviner le mot des civils.`;
  }
  if (role === 'dindon') {
    return suite === 'fin'
      ? 'Le dindon a réussi son coup : il gagne. Mais il ne reste plus assez de civils : la partie est finie.'
      : 'Le dindon a réussi son coup : il gagne. La partie continue.';
  }
  return suite === 'fin'
    ? 'Il ne reste plus assez de civils\u00a0: la partie est finie.'
    : 'Fausse piste. La partie continue.';
}

export function libelleSuite(suite: SuiteRevelation): string {
  switch (suite) {
    case 'devinette':
      return 'Passer à la devinette';
    case 'fin':
      return 'Voir les résultats';
    case 'tour-suivant':
      return 'Commencer le tour suivant';
  }
}

export function libelleNombreIntrus(nombre: number): string {
  return `${nombre} intrus`;
}

export function explicationIndisponible(
  joueursRequis: number | null,
  nombreIntrus?: number,
  avecSansMot = false,
  avecDindon = false,
  avecInseparables = false,
): string {
  const avec =
    nombreIntrus === undefined
      ? ''
      : ` avec ${listerPrenoms([
          libelleNombreIntrus(nombreIntrus),
          ...(avecSansMot ? ['un joueur sans mot'] : []),
          ...(avecDindon ? ['un dindon'] : []),
          ...(avecInseparables ? ['des inséparables'] : []),
        ])}`;
  return joueursRequis === null
    ? `Impossible${avec}.`
    : `Possible à partir de ${joueursRequis} joueurs${avec}.`;
}

export function messageConfiguration(code: CodeErreur): string {
  switch (code) {
    case 'AUCUNE_CATEGORIE':
      return 'Coche au moins une catégorie.';
    case 'NOMBRE_JOUEURS_INVALIDE':
    case 'PRENOM_VIDE':
    case 'PRENOM_EN_DOUBLE':
      return 'Vérifie la liste des joueurs avant de lancer la partie.';
    default:
      return 'Ce réglage n’est pas possible avec ce nombre de joueurs. Change le nombre d’intrus.';
  }
}

export function consigneAffichage(
  mode: ModeAffichageMot,
  visible: boolean,
  objet = 'ton mot',
): string {
  if (mode === 'toucher') {
    return visible ? `Touche encore pour cacher ${objet}` : `Touche ici pour lire ${objet}`;
  }
  return visible ? `Relâche pour cacher ${objet}` : `Maintiens ici pour lire ${objet}`;
}

export function libelleModeAffichage(mode: ModeAffichageMot): string {
  return mode === 'toucher' ? 'Toucher pour afficher, toucher pour cacher' : 'Maintenir appuyé';
}

/** Résumé du volet « Les rôles » replié, ex. « 2 intrus · joueur sans mot · dindon · inséparables ». */
export function resumeRoles(
  nombreIntrus: number,
  joueurSansMot: boolean,
  dindon: boolean,
  inseparables = false,
  enqueteur = false,
): string {
  return [
    libelleNombreIntrus(nombreIntrus),
    ...(joueurSansMot ? ['joueur sans mot'] : []),
    ...(dindon ? ['dindon'] : []),
    ...(inseparables ? ['inséparables'] : []),
    ...(enqueteur ? ['enquêteur'] : []),
  ].join(' · ');
}

/** Résumé du volet « Les mots » replié, à partir des noms des catégories cochées. */
export function resumeCategories(nomsChoisis: readonly string[], total: number): string {
  const [premiere] = nomsChoisis;
  if (premiere === undefined) {
    return 'Aucune catégorie';
  }
  if (nomsChoisis.length === total) {
    return 'Toutes les catégories';
  }
  return nomsChoisis.length === 1 ? premiere : `${nomsChoisis.length} catégories sur ${total}`;
}

/** Résumé du volet « Affichage du mot » replié. */
export function resumeModeAffichage(mode: ModeAffichageMot): string {
  return mode === 'toucher' ? 'Toucher pour afficher' : 'Maintenir appuyé';
}

/** Ce que fait un rôle en option : le même texte sous l'option et dans les règles du jeu. */
export function descriptionRoleEnOption(
  role: 'sans-mot' | 'dindon' | 'inseparables' | 'enqueteur',
): string {
  switch (role) {
    case 'sans-mot':
      return 'Il n’a pas de mot et doit bluffer. Il ne parle jamais en premier. Il joue avec les intrus\u00a0: s’il est encore en jeu quand ils gagnent, il gagne aussi. Éliminé, il a un seul essai pour dire le mot des civils\u00a0: s’il le trouve, il gagne seul. Il gagne seul aussi s’il tient jusqu’au bout, une fois tous les intrus éliminés.';
    case 'dindon':
      return 'Il a le mot des civils et sait qu’il est le dindon. Il veut se faire éliminer. S’il y arrive, il gagne, quel que soit le camp vainqueur. Sinon, il perd, même si les civils gagnent.';
    case 'inseparables':
      return 'Deux civils tirés au sort sont liés. Chacun lit le prénom de l’autre sous son mot. Si l’un est éliminé, l’autre sort avec lui. Ils gagnent avec les civils.';
    case 'enqueteur':
      return 'C’est un civil tiré au sort, et il le sait. Une seule fois dans la partie, pendant le vote secret, il choisit un joueur. Le téléphone lui dit, à lui seul, si ce joueur a le mot des civils. C’est oui pour le dindon, non pour le joueur sans mot et les intrus. Il gagne avec les civils.';
  }
}

export function descriptionContrainteDuTour(): string {
  return 'À chaque tour, le téléphone tire une contrainte. Tous les indices doivent la respecter\u00a0: un verbe, une couleur, un métier…';
}

export function descriptionIntrusLeSait(): string {
  return 'Chaque intrus lit «\u00a0Tu es l’intrus\u00a0» sous son mot. S’il y en a deux, ils ne se connaissent pas. Chacun bluffe, et écoute les indices pour deviner le mot des civils.';
}

/** Sous le mot de chaque intrus, avec la variante « L'intrus le sait ». */
export function mentionIntrus(): string {
  return 'Tu es l’intrus\u00a0: bluffe pour ne pas te faire repérer.';
}

/** Sous le réglage « Sons » : le même son pour tous, qui ne dit rien du rôle révélé. */
export function descriptionSons(): string {
  return 'Un son court à chaque révélation, un bip quand le temps d’un indice chronométré est écoulé, et deux notes à la fin de la partie.';
}

export function descriptionMinuteurDeDiscussion(): string {
  return 'Vous avez une, deux ou trois minutes pour discuter avant chaque vote. Le temps ne bloque rien\u00a0: vous pouvez voter avant la fin, et après.';
}

/** Libellé d'un choix de durée, `null` pour jouer sans minuteur. */
export function libelleDureeMinuteur(duree: DureeMinuteur | null): string {
  return duree === null ? 'Aucun' : `${duree} min`;
}

/** Résumé du volet « Les variantes » replié, ex. « L'intrus le sait · contrainte du tour · minuteur de 2 min ». */
export function resumeVariantes(
  contrainteDuTour: boolean,
  minuteurDiscussion: DureeMinuteur | null = null,
  intrusLeSait = false,
  voteSecret = false,
  indicesChronometres = false,
): string {
  const variantes = [
    ...(intrusLeSait ? ['l’intrus le sait'] : []),
    ...(contrainteDuTour ? ['contrainte du tour'] : []),
    ...(indicesChronometres ? ['indices chronométrés'] : []),
    ...(minuteurDiscussion === null
      ? []
      : [`minuteur de ${libelleDureeMinuteur(minuteurDiscussion)}`]),
    ...(voteSecret ? ['vote secret'] : []),
  ].join(' · ');
  return variantes === '' ? 'Aucune' : variantes.charAt(0).toUpperCase() + variantes.slice(1);
}

export function descriptionIndicesChronometres(): string {
  return `Chacun a ${DUREE_INDICE_EN_SECONDES} secondes pour donner son indice. Le chrono part quand la table est prête. Le temps ne bloque rien\u00a0: un dépassement s’affiche, et la table en tire ses conclusions.`;
}

/** Au-dessus du chrono, à l'écran des indices : à qui est la parole. */
export function consigneParole(prenom: string): string {
  return `À toi, ${prenom}\u00a0: ton indice en ${DUREE_INDICE_EN_SECONDES} secondes.`;
}

/** Le bouton qui passe la parole, une fois l'indice donné. */
export function libellePasserLaParole(prenom: string): string {
  return `Au tour de ${prenom}`;
}

/** Le chrono de l'indice : les secondes restantes, puis le dépassement. */
export function libelleTempsDeParole({ restantes, depassement }: TempsDeParole): string {
  if (restantes > 0) {
    return `${restantes} s`;
  }
  return depassement === 0 ? 'Temps écoulé' : `Temps dépassé de ${depassement} s`;
}

export function descriptionVoteSecret(): string {
  return 'Chacun vote à son tour, en secret, sur le téléphone. On ne vote pas pour soi. Le téléphone donne ensuite les voix et l’éliminé. En cas d’égalité, vous revotez en secret entre les ex æquo.';
}

/** Sous « Passe le téléphone à … », au vote secret. */
export function chapeauPassageVote(prenom: string, rang: number, total: number): string {
  return `Vote ${rang} sur ${total}. ${prenom}, garde l’écran pour toi\u00a0: ton vote reste secret.`;
}

export function titreBulletin(prenom: string): string {
  return `${prenom}, pour qui votes-tu\u00a0?`;
}

export function libelleVoteContre(prenom: string): string {
  return `Voter contre ${prenom}`;
}

export function libelleVoix(voix: number): string {
  return voix === 0 ? 'aucune voix' : `${voix} voix`;
}

/** Sous le décompte du vote secret : le joueur désigné, ou les ex æquo qu'il faut départager. */
export function annonceDepouillement(designe: string | null, exAequo: readonly string[]): string {
  return designe !== null
    ? `${designe} a reçu le plus de voix.`
    : `Égalité entre ${listerPrenoms(exAequo)}\u00a0: revotez en secret entre les ex æquo.`;
}

/** Temps restant du minuteur, en minutes et secondes : « 2:05 ». */
export function libelleTempsRestant(secondes: number): string {
  const minutes = Math.floor(secondes / 60);
  return `${minutes}:${String(secondes % 60).padStart(2, '0')}`;
}

export function messageFinDeDiscussion(): string {
  return 'Fin de la discussion, place au vote.';
}

const CONSIGNES_DES_CONTRAINTES: Readonly<Record<IdContrainte, string>> = {
  verbe: 'Votre indice doit être un verbe.',
  adjectif: 'Votre indice doit être un adjectif.',
  court: 'Votre indice fait cinq lettres au plus.',
  long: 'Votre indice fait au moins huit lettres.',
  voyelle: 'Votre indice commence par une voyelle.',
  'sans-e': 'Votre indice ne contient pas la lettre E.',
  lieu: 'Votre indice doit être un lieu.',
  couleur: 'Votre indice doit être une couleur.',
  aliment: 'Votre indice doit se manger ou se boire.',
  prenom: 'Votre indice doit être un prénom.',
  metier: 'Votre indice doit être un métier.',
  objet: 'Votre indice doit être un objet.',
  personne: 'Votre indice doit être une personne connue.',
  emotion: 'Votre indice doit être une émotion.',
};

/** Consigne lue à toute la table sur l'écran des indices. */
export function texteContrainte(contrainte: IdContrainte): string {
  return CONSIGNES_DES_CONTRAINTES[contrainte];
}

export interface RolesEnJeu {
  readonly nombreIntrus: number;
  readonly joueurSansMot: boolean;
  readonly dindon: boolean;
  /** Deux civils liés qui sortent ensemble. Absent : pas d'inséparables. */
  readonly inseparables?: boolean;
  /** Un civil enquêteur. Absent : pas d'enquêteur. */
  readonly enqueteur?: boolean;
  /** Variante « L'intrus le sait ». Absent : l'intrus ne sait pas qu'il l'est. */
  readonly intrusLeSait?: boolean;
  /** Minutes de discussion avant chaque vote, `null` ou absent sans la variante. */
  readonly minuteurDiscussion?: DureeMinuteur | null;
  /** Variante « Indices chronométrés ». Absent : pas de chrono aux indices. */
  readonly indicesChronometres?: boolean;
  /** Variante « Vote secret ». Absent : le vote se fait à main levée. */
  readonly voteSecret?: boolean;
}

/** Rappel affiché à toute la table au premier tour : le principe, une ligne par rôle en option, puis le minuteur. */
export function rappelDeLaPartie({
  nombreIntrus,
  joueurSansMot,
  dindon,
  inseparables = false,
  enqueteur = false,
  intrusLeSait = false,
  indicesChronometres = false,
  minuteurDiscussion = null,
  voteSecret = false,
}: RolesEnJeu): string[] {
  const exception =
    nombreIntrus > 1
      ? `sauf les ${nombreIntrus} intrus. Ils ${intrusLeSait ? 'savent' : 'ne savent pas'} qu’ils le sont.`
      : `sauf l’intrus. Il ${intrusLeSait ? 'sait' : 'ne sait pas'} qu’il l’est.`;
  return [
    `Tout le monde a le même mot, ${exception}`,
    `Un intrus éliminé a un seul essai pour dire le mot des civils et gagner.${joueurSansMot ? ' Le joueur sans mot aussi.' : ''}`,
    ...(joueurSansMot
      ? [
          'Le joueur sans mot bluffe. Il joue avec les intrus, puis pour lui seul s’ils sont tous éliminés.',
        ]
      : []),
    ...(dindon ? ['Le dindon a le mot des civils. Il veut se faire éliminer.'] : []),
    ...(inseparables
      ? ['Deux civils sont inséparables. Si l’un est éliminé, l’autre sort avec lui.']
      : []),
    ...(enqueteur
      ? [
          'Un civil est l’enquêteur. Une fois, en votant, il apprend si un joueur a le mot des civils.',
        ]
      : []),
    ...(indicesChronometres
      ? [`Chacun a ${DUREE_INDICE_EN_SECONDES} secondes pour donner son indice.`]
      : []),
    ...(minuteurDiscussion === null
      ? []
      : [
          `Avant chaque vote, vous avez ${minuteurDiscussion} ${minuteurDiscussion > 1 ? 'minutes' : 'minute'} pour discuter.`,
        ]),
    ...(voteSecret ? ['Le vote est secret, sur le téléphone. On ne vote pas pour soi.'] : []),
  ];
}

export function enjeuDevinette(prenom: string, role: 'intrus' | 'sans-mot'): string {
  const gagnant = role === 'intrus' ? 'le camp des intrus' : prenom;
  return `Si c’est le bon mot, ${gagnant} gagne la partie.`;
}

/** Les cas limites de la devinette, dans les règles et au moment de trancher. */
export function regleDuMotJuste(): string {
  return 'Singulier ou pluriel, avec ou sans article, c’est juste\u00a0; un synonyme, non.';
}

/** Le bouton qui lance le premier chrono du tour, une fois l'écran lu par la table. */
export function libelleLancerLeChrono(prenom: string): string {
  return `Lancer le chrono ${dePrenom(prenom)}`;
}

/** Les règles de l'écran de configuration. */
export function reglesDuJeu(): ReglesDuJeu {
  return ecrireRegles({
    but: 'Les civils ont tous le même mot et cherchent l’intrus, qui en a un autre et veut leur échapper.',
    etapes: [
      'Passez-vous le téléphone. Chacun lit son mot en secret, et ne le montre à personne.',
      'Les civils ont tous le même mot, par exemple plage. L’intrus a un mot proche, par exemple piscine. Le téléphone ne dit à personne son camp : l’intrus, c’est peut-être toi.',
      'Chacun à son tour donne un indice à voix haute : un seul mot qui va avec le sien. Trop précis, il aide l’intrus. Trop vague, il te rend suspect.',
      'Discutez, puis votez pour éliminer un joueur. Le téléphone révèle son rôle. Si c’était un civil, la partie continue sans lui, avec un nouveau tour d’indices.',
      'Un intrus éliminé a une dernière chance : deviner le mot des civils et le dire à voix haute. S’il le trouve, son camp gagne.',
      'Les civils gagnent quand tous les intrus sont éliminés. Les intrus gagnent dès qu’il ne reste qu’un seul civil en jeu.',
    ],
    details: [
      {
        titre: 'Civil ou intrus ?',
        lignes: [
          'Pour le savoir, écoute les indices des autres. Ils ne vont pas avec ton mot ? L’intrus, c’est sans doute toi.',
          'Dans ce cas, devine leur mot, et fais semblant de l’avoir.',
          'À partir de 6 joueurs, vous pouvez mettre deux intrus. Ils ont le même mot, et ne se connaissent pas.',
          'Avec la variante « L’intrus le sait », le téléphone prévient l’intrus.',
        ],
      },
      {
        titre: 'Un bon indice',
        lignes: [
          'Le mot des civils est « plage », et celui de l’intrus « piscine ».',
          'Trop précis : « marée ». L’intrus devine votre mot, et peut faire semblant.',
          'Trop vague : « agréable ». La table croit que tu n’as pas le bon mot.',
          'Bien choisi : « serviette ». Il va avec la plage, mais aussi avec la piscine : l’intrus n’apprend rien.',
          'Ne dis jamais ton mot, ni un mot de la même famille. Pour « plage », « plagiste » est interdit.',
          'Un indice interdit ? La table le refuse, et tu en donnes un autre.',
          'Un indice déjà dit par un autre ? Il ne compte pas : trouves-en un nouveau.',
        ],
      },
      {
        titre: 'Le vote',
        lignes: [
          'On vote à main levée, ou sur le téléphone avec la variante « Vote secret ».',
          'Le joueur qui a le plus de voix est éliminé. Il faut éliminer quelqu’un à chaque tour.',
          'En cas d’égalité, vous revotez entre les ex æquo, jusqu’à ce qu’un seul soit en tête.',
          'Un joueur éliminé ne donne plus d’indice et ne vote plus. Si c’était un civil, il ne dit pas son mot.',
        ],
      },
      {
        titre: 'La dernière chance',
        lignes: [
          'L’intrus éliminé dit un seul mot. Il n’a pas de second essai.',
          'Si la partie finit là de toute façon, le téléphone montre le mot des civils à tous. La table tranche.',
          'Si la partie peut encore continuer, lui seul regarde ce mot, en secret, et dit s’il l’avait trouvé.',
          regleDuMotJuste(),
        ],
      },
      {
        titre: 'La fin de la partie',
        lignes: [
          'À 3 joueurs, un seul civil éliminé, et l’intrus gagne. À 5 joueurs avec un intrus, il en faut trois.',
          'Avec un joueur sans mot, les civils doivent l’éliminer aussi.',
          'Le dindon a le mot des civils : pour ce compte, c’est un civil.',
          'Plus aucun intrus, et un seul joueur avec le mot des civils ? Le joueur sans mot gagne seul.',
        ],
      },
      {
        titre: 'Les rôles en option',
        repere: 'options',
        lignes: [
          { nom: 'Le joueur sans mot', texte: descriptionRoleEnOption('sans-mot') },
          { nom: 'Le dindon', texte: descriptionRoleEnOption('dindon') },
          { nom: 'Les inséparables', texte: descriptionRoleEnOption('inseparables') },
          { nom: 'L’enquêteur', texte: descriptionRoleEnOption('enqueteur') },
        ],
      },
      {
        titre: 'Les variantes',
        repere: 'variantes',
        lignes: [
          { nom: 'L’intrus le sait', texte: descriptionIntrusLeSait() },
          { nom: 'La contrainte du tour', texte: descriptionContrainteDuTour() },
          { nom: 'Les indices chronométrés', texte: descriptionIndicesChronometres() },
          { nom: 'Le minuteur de discussion', texte: descriptionMinuteurDeDiscussion() },
          { nom: 'Le vote secret', texte: descriptionVoteSecret() },
        ],
      },
      {
        titre: 'Les mots',
        repere: 'mots',
        lignes: [
          'Le mot est tiré au sort dans les catégories cochées.',
          'Tu peux ajouter tes propres paires, les mots de la famille : prénoms, lieux de vacances, blagues maison.',
        ],
      },
    ],
  });
}

/** Une partie racontée sous les règles, avec les mots donnés en exemple : les tests la rejouent. */
export function exempleDePartie(): ExempleDePartie {
  const etapes = [
    'Le mot des civils est « plage ». Bruno est l’intrus : il a « piscine », et ne sait pas qu’il est l’intrus.',
    'Chloé dit « serviette », et David « bronzer ». Bruno ne se doute de rien.',
    'Alice dit « marée ». C’est trop précis.',
    'Bruno comprend : pas de marée dans une piscine. L’intrus, c’est lui. Les autres ont sans doute « plage ».',
    'Il dit « coquillage », pour faire croire qu’il a leur mot. Emma dit « agréable ». C’est trop vague.',
    'Au vote, Emma a le plus de voix. Elle est éliminée. Le téléphone révèle qu’elle était du côté des civils.',
    'Il reste quatre joueurs : nouveau tour d’indices, nouveau vote. Cette fois, Bruno est éliminé. C’était l’intrus.',
    'Il a une dernière chance. Il dit « plage » : c’est le mot des civils. L’intrus gagne.',
    'S’il s’était trompé, les civils auraient gagné. « Marée » leur a coûté la partie.',
  ];
  return {
    intro: 'Alice, Bruno, Chloé, David et Emma jouent, avec un seul intrus.',
    etapes: etapes.map(avecInsecables),
  };
}
