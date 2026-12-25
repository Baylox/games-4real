import {
  avecInsecables,
  ecrireRegles,
  type ExempleDePartie,
  type ReglesDuJeu,
} from '../../../shared/ui/regles/regles';
import type { ModeAffichageMot } from '../../../core/preferences/affichage-mot';
import { dePrenom, listerPrenoms } from '../../../shared/ui/format';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from '../domaine/configuration';
import { formatDe, type Format } from '../domaine/format';
import type { FauxAnnonces } from '../domaine/nuit';
import type { Camp, CodeErreur } from '../domaine/types';
import type { Bilan } from '../domaine/vote';
import type { SuiteDuDebat } from '../session/types';

const laNuitEtLeJour = (combienDeFaux: string): readonly string[] => [
  'La nuit, le téléphone fait le tour. Chacun lit en secret son camp : honnête ou faussaire. Il lit aussi un télégramme.',
  `Un télégramme est un message court sur un autre joueur : « Paul est honnête », par exemple. Chaque nuit, ${combienDeFaux} lit un télégramme faux, sans le savoir.`,
  'Puis chacun touche en secret le prénom d’un autre joueur. Tu es honnête : ton choix ne change rien, il aide à cacher qui est faussaire. Tu es faussaire : la personne touchée lira un télégramme faux la nuit suivante.',
  'Le jour, posez le téléphone. Chacun dit à voix haute ce qu’il a lu, en vrai ou en mentant. Cherchez qui ment, et qui a lu un faux sans le savoir.',
];

const CE_QUE_DIT_UN_TELEGRAMME = [
  'Le tien ne parle jamais de toi.',
  'Il parle chaque nuit d’une autre personne, tant que c’est possible.',
  'Un télégramme faux dit le contraire de la vérité : « honnête » pour un faussaire, « faussaire » pour un honnête.',
  'Rien ne te prévient s’il est faux.',
] as const;

const ANNONCE_DU_MATIN = [
  'Les nuits suivantes, seuls les faussaires rendent des télégrammes faux.',
  'Chaque matin, le téléphone annonce combien d’honnêtes ont lu un faux.',
  'S’il peut y en avoir deux, il dit « un ou deux ».',
] as const;

const LE_MEME_GESTE = [
  'L’écran demande à tous : « À qui fais-tu le plus confiance ? » Le geste est le même pour tous.',
  'Après ton choix, le téléphone te dit en secret ce qu’il change.',
  'Le choix d’un honnête ne change rien.',
] as const;
const DERNIERE_NUIT =
  'La dernière nuit, personne ne touche de prénom : il n’y a plus de nuit suivante.';

const PENDANT_LE_DEBAT = [
  'Raconte ton télégramme, puis demande à un autre : « Et toi, tu as lu quoi ? »',
  'Tout le monde a le droit de mentir, même un honnête. Mais un honnête aide son camp en disant vrai.',
  'Tout se dit, rien ne se montre. Ni papier, ni crayon.',
] as const;
const EGALITE_AU_DOIGT =
  'En cas d’égalité, la personne qui a parlé en premier choisit entre les plus montrés. Si elle est elle-même à égalité, l’écran nomme une autre personne.';
const LE_RECIT = 'Le téléphone raconte à la fin qui a truqué quoi.';

/**
 * Les règles affichées sur l'écran de configuration : celles de cette table, et rien sur les autres.
 */
export function reglesDuJeu(nombreJoueurs: number): ReglesDuJeu {
  const format = formatDe(nombreJoueurs);
  return ecrireRegles(format.nombreDeFaussaires === 1 ? reglesAUnFaussaire() : reglesADeux(format));
}

function reglesAUnFaussaire(): ReglesDuJeu {
  return {
    but: 'Les honnêtes doivent démasquer le seul faussaire, et lui doit faire accuser un honnête à sa place.',
    etapes: [
      ...laNuitEtLeJour('un honnête'),
      'Jouez une seconde nuit, puis un second débat. Ensuite, tous ensemble, chacun montre un autre joueur du doigt. Vous n’accusez qu’une seule fois.',
      'Le téléphone révèle le camp de la personne la plus montrée. Elle est faussaire : les honnêtes gagnent. Elle est honnête : le faussaire gagne.',
    ],
    details: [
      {
        titre: 'La partie',
        lignes: [
          'Un seul faussaire se cache parmi vous.',
          'Il y a deux nuits et deux débats.',
          'Personne n’est éliminé.',
          'Un seul téléphone suffit : pas de cartes, pas de matériel.',
        ],
      },
      {
        titre: 'Les télégrammes',
        lignes: [
          ...CE_QUE_DIT_UN_TELEGRAMME,
          'Chaque nuit, un seul télégramme est faux. Chaque matin, le téléphone le rappelle.',
          'La première nuit, le téléphone le choisit au hasard.',
          'Le faussaire, lui, lit toujours la vérité.',
        ],
      },
      {
        titre: 'Le prénom touché la nuit',
        lignes: [
          ...LE_MEME_GESTE,
          'Le faussaire, lui, truque. L’honnête qu’il touche lira un télégramme faux la nuit suivante.',
          DERNIERE_NUIT,
        ],
      },
      {
        titre: 'Le débat et l’accusation',
        lignes: [...PENDANT_LE_DEBAT, EGALITE_AU_DOIGT, LE_RECIT],
      },
    ],
  };
}

function reglesADeux({ vote }: Format): ReglesDuJeu {
  const auDoigt = vote === 'doigt';
  return {
    but: 'Les honnêtes doivent démasquer les deux faussaires, et les faussaires doivent faire accuser deux honnêtes.',
    etapes: [
      ...laNuitEtLeJour('un honnête au moins'),
      auDoigt
        ? 'Après le débat, tous ensemble, chacun montre un autre joueur du doigt. Le téléphone révèle le camp de la personne la plus montrée. Puis une nouvelle nuit commence.'
        : 'Après le débat, chacun vote en secret contre un autre joueur. Le téléphone révèle le camp de la personne qui a le plus de voix. Puis une nouvelle nuit commence.',
      'Dès que deux faussaires sont démasqués, les honnêtes gagnent. Dès que les votes ont désigné deux honnêtes, les faussaires gagnent.',
    ],
    details: [
      {
        titre: 'La partie',
        lignes: [
          'Les deux faussaires se connaissent.',
          'Personne n’est éliminé.',
          'Un seul téléphone suffit : pas de cartes, pas de matériel.',
          'Il y a trois nuits et trois votes au plus. Le troisième vote désigne toujours un vainqueur.',
        ],
      },
      {
        titre: 'Les télégrammes',
        lignes: [
          ...CE_QUE_DIT_UN_TELEGRAMME,
          auDoigt
            ? 'La première nuit, un seul télégramme est faux d’avance.'
            : 'La première nuit, un ou deux télégrammes sont faux d’avance.',
          ...ANNONCE_DU_MATIN,
          'Les faussaires, eux, lisent toujours la vérité.',
        ],
      },
      {
        titre: 'Le prénom touché la nuit',
        lignes: [
          ...LE_MEME_GESTE,
          'Un faussaire, lui, truque. L’honnête qu’il touche lira un télégramme faux la nuit suivante.',
          'S’il touche l’autre faussaire, le téléphone truque un honnête au hasard.',
          'Le second faussaire lit sous son télégramme qui son complice a déjà truqué. À lui d’en choisir un autre, ou le même.',
          'Si les deux faussaires touchent le même honnête, un seul télégramme est faux.',
          DERNIERE_NUIT,
        ],
      },
      {
        titre: 'Le débat et le vote',
        lignes: [
          ...PENDANT_LE_DEBAT,
          auDoigt
            ? EGALITE_AU_DOIGT
            : 'En cas d’égalité, la table tranche à main levée, sans les faussaires démasqués. Encore une égalité : l’écran nomme la personne qui tranche.',
        ],
      },
      {
        titre: 'Après le vote',
        lignes: [
          'Accuser un honnête, c’est une erreur. La première ne fait pas perdre, et cet honnête reste en jeu.',
          'Un faussaire démasqué parle toujours. Il ne vote plus et ne truque plus rien. Son dernier truquage est annulé.',
          'Un joueur révélé a un camp connu de tous. On ne l’accuse plus, et plus aucun télégramme ne parle de lui.',
          LE_RECIT,
        ],
      },
    ],
  };
}

/** Une partie racontée pas à pas, affichée sous les règles : à 4, à 5, ou à 6 et plus. */
export function exempleDePartie(nombreJoueurs: number): ExempleDePartie {
  const { nombreDeFaussaires, vote } = formatDe(nombreJoueurs);
  const { intro, etapes } =
    nombreDeFaussaires === 1 ? EXEMPLE_A_QUATRE : vote === 'doigt' ? EXEMPLE_A_CINQ : EXEMPLE_A_SIX;
  return { intro: avecInsecables(intro), etapes: etapes.map(avecInsecables) };
}

const EXEMPLE_A_QUATRE: ExempleDePartie = {
  intro: 'Alice, Bruno, Chloé et David jouent. Chloé est faussaire.',
  etapes: [
    'Nuit 1. David lit « Alice est faussaire » : c’est faux, mais il n’en sait rien. Alice lit « Bruno est honnête » : c’est vrai. En secret, Chloé touche le prénom d’Alice.',
    'Jour 1. Le téléphone annonce : « Cette nuit, un honnête a lu un faux télégramme. » David accuse Alice, de bonne foi. Chloé invente : « Moi aussi, j’ai lu qu’Alice est faussaire. » Personne n’est encore désigné.',
    'Nuit 2, la dernière. Alice, truquée par Chloé, lit « Chloé est honnête » : c’est faux. David lit « Chloé est faussaire » : c’est vrai.',
    'Jour 2. Encore un faux télégramme cette nuit. Alice défend Chloé, David l’accuse, et aucun des deux ne ment. Qui a lu le faux ?',
    'La table repense au jour 1 : David et Chloé disaient avoir lu la même chose. Or un seul télégramme était faux. Si Alice est honnête, l’un des deux a menti.',
    'Chacun montre un joueur du doigt. Chloé est la plus montrée. Elle est faussaire : les honnêtes gagnent.',
  ],
};

const EXEMPLE_A_CINQ: ExempleDePartie = {
  intro: 'Alice, Bruno, Chloé, David et Emma jouent. Chloé et Emma sont les deux faussaires.',
  etapes: [
    'Nuit 1. David lit « Alice est faussaire » : c’est faux, mais il n’en sait rien. Bruno lit « Emma est faussaire » : c’est vrai. En secret, Chloé et Emma touchent le prénom de Bruno.',
    'Jour 1. Le téléphone annonce : « Cette nuit, un honnête a lu un faux télégramme. » David accuse Alice, de bonne foi. Bruno accuse Emma. Chloé invente : « Moi, j’ai lu que Bruno est faussaire. »',
    'Chacun montre un joueur du doigt. Alice est la plus montrée. Alice est honnête : première erreur.',
    'Nuit 2. Bruno, truqué, lit « David est faussaire » : c’est faux. David lit « Emma est faussaire » : c’est vrai. Chloé touche encore le prénom de Bruno. Emma, prévenue par l’écran, touche le prénom de David.',
    'Jour 2. Le téléphone annonce : « Cette nuit, un ou deux honnêtes ont lu un faux télégramme. » David s’est trompé hier, mais il accuse Emma, comme Bruno la veille. Emma est la plus montrée : elle est faussaire. Son truquage sur David est annulé.',
    'Nuit 3, la dernière. Alice, que tout le monde sait honnête, lit « Chloé est faussaire ». Bruno, encore truqué, lit « Chloé est honnête ».',
    'Jour 3. Un seul honnête a lu un faux. Alice et Bruno se contredisent, et aucun des deux ne ment. Qui croire ?',
    'Chloé est la plus montrée. Les deux faussaires sont démasqués : les honnêtes gagnent.',
  ],
};

const EXEMPLE_A_SIX: ExempleDePartie = {
  intro:
    'Alice, Bruno, Chloé, David, Emma et Farid jouent. Chloé et Farid sont les deux faussaires.',
  etapes: [
    'Nuit 1. David lit « Alice est faussaire » : c’est faux, mais il n’en sait rien. Emma lit « Farid est faussaire » : c’est vrai. En secret, Chloé et Farid touchent le prénom d’Emma.',
    'Jour 1. Le téléphone annonce : « Cette nuit, un ou deux honnêtes ont lu un faux télégramme. » David accuse Alice, de bonne foi. Emma accuse Farid. Chloé invente : « Moi, j’ai lu qu’Emma est faussaire. »',
    'Vote : Alice 3 voix, Farid 2, Emma 1. Alice est honnête : première erreur.',
    'Nuit 2. Emma lit « Bruno est faussaire » : faux, truqué par Chloé et Farid. David lit « Farid est faussaire » : vrai. Chloé touche encore le prénom d’Emma. Farid, prévenu par l’écran, touche le prénom de David.',
    'Jour 2. David s’est trompé hier, mais il accuse Farid à son tour, comme Emma la veille. Farid s’étonne : « Vous croyez encore David ? »',
    'Vote : Farid 4 voix, David 2. Farid est faussaire : il parle encore, mais ne vote plus. Son truquage sur David est annulé.',
    'Nuit 3, la dernière. Alice, que tout le monde sait honnête, lit « Chloé est faussaire ». Emma, truquée une seconde fois, lit « Chloé est honnête ».',
    'Jour 3. Un seul honnête a lu un faux. Alice et Emma se contredisent, et aucune des deux ne ment. Qui croire ?',
    'Vote : Chloé 3 voix, Bruno 2. Les deux faussaires sont démasqués : les honnêtes gagnent.',
  ],
};

/** Sous le titre du jeu, avant de lancer la partie. */
export function chapeauConfiguration(nombreJoueurs: number): string {
  const faussaires =
    formatDe(nombreJoueurs).nombreDeFaussaires === 1
      ? 'un faussaire en truque'
      : 'deux faussaires en truquent';
  return `Chaque nuit, un télégramme te livre le camp de quelqu’un. Mais ${faussaires}.`;
}

/** Une durée estimée, avec les débats proposés par défaut. */
export function aideDuree(nombreJoueurs: number): string {
  const { nombreDeFaussaires, vote } = formatDe(nombreJoueurs);
  const duree =
    nombreDeFaussaires === 1
      ? 'dix minutes'
      : vote === 'doigt'
        ? 'un quart d’heure'
        : 'une demi-heure';
  return `Compte ${duree} pour une partie. Le minuteur n’empêche jamais de continuer à parler.`;
}

export function messageJoueursManquants(): string {
  return `${messageConfiguration('PAS_ASSEZ_DE_JOUEURS')} Ajoute ceux qui manquent.`;
}

export function messageConfiguration(code: CodeErreur): string {
  switch (code) {
    case 'PAS_ASSEZ_DE_JOUEURS':
      return `Il faut au moins ${JOUEURS_MINIMUM} joueurs pour jouer aux Faussaires.`;
    case 'TROP_DE_JOUEURS':
      return `Les faussaires se jouent à ${JOUEURS_MAXIMUM} joueurs au plus.`;
    case 'PRENOM_VIDE':
      return 'Un joueur n’a pas de prénom.';
    case 'PRENOM_EN_DOUBLE':
      return 'Deux joueurs portent le même prénom.';
    case 'DISCUSSION_INVALIDE':
      return 'Choisis 3, 4 ou 5 minutes de débat.';
    case 'CHOIX_INVALIDE':
      return 'Touche un des prénoms proposés.';
  }
}

export function descriptionSons(): string {
  return 'Deux notes quand un camp est révélé, un bip à la fin du débat, et deux notes à la fin de la partie.';
}

export function descriptionVibrations(): string {
  return 'Le téléphone vibre quand ta carte s’ouvre et quand un camp est révélé.';
}

export const libelleNuit = (numero: number): string => `Nuit ${numero}`;

export const libelleJour = (numero: number): string => `Jour ${numero}`;

export function titrePassage(prenom: string): string {
  return `Passe le téléphone à ${prenom}`;
}

export function chapeauLecture(): string {
  return 'Cache bien l’écran aux autres.';
}

export function consigneLecture(mode: ModeAffichageMot, visible: boolean): string {
  return consigne(mode, visible, 'ton télégramme');
}

export function consigneConfirmation(mode: ModeAffichageMot, visible: boolean): string {
  return consigne(mode, visible, 'son effet');
}

function consigne(mode: ModeAffichageMot, visible: boolean, secret: string): string {
  if (mode === 'toucher') {
    return visible ? `Touche encore pour cacher ${secret}` : `Touche ici pour lire ${secret}`;
  }
  return visible ? `Relâche pour cacher ${secret}` : `Maintiens ici pour lire ${secret}`;
}

/** `seul` : l'autre faussaire a été démasqué. */
export function texteDuCamp(camp: Camp, complice: string | null, seul: boolean): string {
  if (camp === 'honnete') {
    return 'Tu es honnête';
  }
  return seul || complice === null
    ? 'Tu es faussaire, et seul'
    : `Tu es faussaire, avec ${complice}`;
}

export function texteDuTelegramme(sujet: string, dit: Camp): string {
  return `${sujet} est ${libelleCamp(dit)}`;
}

/**
 * Sous le télégramme : s'il est sûr, et ce que fait le choix qui suit. L'écran du choix, lui, est le
 * même pour tous. Les textes ont presque la même longueur : le temps de lecture ne trahit personne.
 * `dejaTruque` : l'honnête que l'autre faussaire vient de truquer, pour en choisir un autre.
 */
export function aideDuChoix(
  camp: Camp,
  derniereNuit: boolean,
  dejaTruque: string | null = null,
): string {
  const fiable = camp === 'honnete' ? 'Peut-être faux.' : 'Toujours vrai.';
  if (derniereNuit) {
    return `${fiable} Dernière nuit.`;
  }
  if (camp === 'honnete') {
    return `${fiable} Ton choix ne change rien.`;
  }
  return dejaTruque === null
    ? `${fiable} Choisis qui lira un faux.`
    : `${fiable} ${dejaTruque} lira déjà du faux.`;
}

export function libelleApresLecture(derniereNuit: boolean, dernier: boolean): string {
  if (!derniereNuit) {
    return 'C’est lu';
  }
  return dernier ? 'Commencer le débat' : 'Joueur suivant';
}

export function titreConfiance(): string {
  return 'À qui fais-tu le plus confiance\u00a0?';
}

export function chapeauConfiance(prenom: string): string {
  return `${prenom}, touche un prénom. Personne ne verra ton choix avant la fin de la partie.`;
}

export function libelleValiderLaConfiance(): string {
  return 'Valider';
}

export function titreConfirmation(): string {
  return 'Ton choix est noté';
}

/**
 * Ce que change le choix, lu sur une carte à maintenir : le même écran et les mêmes gestes pour tous,
 * et des textes de longueur voisine. `victime` : l'honnête qui lira un faux, pour un faussaire.
 * `complice` : le complice qu'il a touché, que la victime remplace.
 */
export function texteDeLaConfirmation(
  victime: string | null,
  complice: string | null,
  { nombreDeFaussaires }: Format,
): string {
  if (victime === null) {
    const caches = nombreDeFaussaires === 1 ? 'le faussaire' : 'les faussaires';
    return `Ton choix ne change rien. Il cache ${caches}.`;
  }
  const effet = `La nuit prochaine, ${victime} lira un faux.`;
  return complice === null ? effet : `${complice} est avec toi. ${effet}`;
}

/** Un conseil avant le débat, pas une règle : chaque camp en lit un, de longueur voisine. */
export function conseilPourLeDebat(camp: Camp): string {
  return avecInsecables(
    camp === 'honnete' ? 'Conseil : demande qui a lu quoi.' : 'Conseil : invente ton télégramme.',
  );
}

export function libelleApresConfirmation(dernier: boolean): string {
  return dernier ? 'Commencer le débat' : 'Joueur suivant';
}

/**
 * La nouvelle du matin, en titre du débat. `null` : une partie enregistrée avant, sans aucun faux cette
 * nuit-là ; l'écran ne dit alors rien de faux.
 */
export function annonceDuMatin(faux: FauxAnnonces | null): string {
  switch (faux) {
    case 'un':
      return 'Cette nuit, un honnête a lu un faux télégramme.';
    case 'un-ou-deux':
      return 'Cette nuit, un ou deux honnêtes ont lu un faux télégramme.';
    case null:
      return 'Le débat';
  }
}

export function chapeauDebat(premier: string): string {
  return `${premier} raconte son télégramme, vrai ou inventé, puis demande à un autre\u00a0: «\u00a0Et toi, tu as lu quoi\u00a0?\u00a0»`;
}

export function ouEnEstLaPartie(
  { demasques, erreurs }: Bilan,
  { nombreDeFaussaires }: Format,
  suite: SuiteDuDebat,
): string {
  if (nombreDeFaussaires === 1) {
    return suite === 'nuit'
      ? 'Un seul faussaire se cache. Vous accuserez après la seconde nuit.'
      : 'Un seul faussaire se cache. Vous n’avez qu’une accusation.';
  }
  if (demasques > 0 && erreurs > 0) {
    return 'Encore un faussaire à démasquer\u00a0: le prochain vote décide de tout.';
  }
  return [
    demasques > 0 ? 'Encore un faussaire à démasquer.' : 'Deux faussaires à démasquer.',
    erreurs > 0 ? 'À la prochaine erreur, ils ont gagné.' : 'Vous avez droit à une seule erreur.',
  ].join(' ');
}

/** « 4:00 » */
export function libelleTempsRestant(secondes: number): string {
  return `${Math.floor(secondes / 60)}:${String(secondes % 60).padStart(2, '0')}`;
}

export function messageFinDuDebat(suite: SuiteDuDebat): string {
  return `Le temps est écoulé, place ${suite === 'vote' ? 'au vote' : 'à la nuit'}.`;
}

export function libelleApresDebat(jour: number, suite: SuiteDuDebat): string {
  return suite === 'vote' ? 'Passer au vote' : libelleCommencerLaNuit(jour + 1);
}

const libelleCommencerLaNuit = (numero: number): string => `Commencer la nuit ${numero}`;

export function titreDesignation(): string {
  return 'Qui est faussaire\u00a0?';
}

/** `demasques` : les faussaires démasqués, qui ne votent plus. */
export function chapeauDesignation(demasques: readonly string[]): string {
  const sauf = demasques.length === 0 ? '' : `, sauf ${listerPrenoms(demasques)}`;
  return `Comptez jusqu’à trois, puis montrez tous un autre joueur du doigt${sauf}. Touchez le plus montré.`;
}

/** `remplacant` : celui qui tranche si l'arbitre est lui-même à égalité. */
export function aideDesignation(arbitre: string, remplacant: string): string {
  return `En cas d’égalité, ${arbitre} tranche. Si ${arbitre} est à égalité, ${remplacant} tranche.`;
}

export function chapeauVote(prenom: string): string {
  return `${prenom}, désigne en secret celui que tu soupçonnes.`;
}

export function libelleApresVote(dernier: boolean): string {
  return dernier ? 'Compter les voix' : 'Joueur suivant';
}

export function titreDepouillement(designe: string): string {
  return `La table désigne ${designe}`;
}

export function chapeauDepouillement(): string {
  return 'Posez le téléphone au milieu de la table, que tout le monde voie.';
}

export function libelleReveler(designe: string): string {
  return `Révéler le camp ${dePrenom(designe)}`;
}

export function libelleVoix(voix: number): string {
  return `${voix} voix`;
}

export function titreEgalite(exAequo: readonly string[]): string {
  return `Égalité entre ${listerPrenoms(exAequo)}`;
}

/** `demasques` : les faussaires démasqués, qui ne votent plus. */
export function chapeauEgalite(
  voix: number,
  arbitre: string,
  demasques: readonly string[],
): string {
  const sauf = demasques.length === 0 ? '' : `, sauf ${listerPrenoms(demasques)}`;
  return `${libelleVoix(voix)} chacun. À trois, montrez tous l’un d’eux du doigt${sauf}, puis touchez celui que la table désigne. S’il y a encore égalité, ${arbitre} tranche.`;
}

export function libelleDesigner(prenom: string | null): string {
  return prenom === null ? 'Touchez un prénom' : libelleReveler(prenom);
}

export function titreRevelation(prenom: string, camp: Camp): string {
  return texteDuTelegramme(prenom, camp);
}

export function texteRevelation(
  prenom: string,
  camp: Camp,
  { demasques, erreurs }: Bilan,
  { nombreDeFaussaires }: Format,
): string {
  if (nombreDeFaussaires === 1) {
    return camp === 'faussaire'
      ? 'Bien vu\u00a0: le faussaire est démasqué.'
      : 'C’est une erreur\u00a0: le faussaire a gagné.';
  }
  if (camp === 'faussaire') {
    return demasques >= 2
      ? 'Bien vu\u00a0: les deux faussaires sont démasqués.'
      : `Bien vu. ${prenom} parle toujours, mais ne vote plus et ne truque plus rien. Son dernier truquage est annulé.`;
  }
  return erreurs >= 2
    ? 'C’est la seconde erreur\u00a0: les faussaires ont gagné.'
    : `C’est une erreur. ${prenom} reste en jeu, et tout le monde connaît désormais son camp.`;
}

export function libelleSuiteRevelation(jour: number, termine: boolean): string {
  return termine ? 'Voir toute l’histoire' : libelleCommencerLaNuit(jour + 1);
}

export function libelleCamp(camp: Camp): string {
  return camp === 'honnete' ? 'honnête' : 'faussaire';
}

export function titreFin(vainqueur: Camp, { nombreDeFaussaires }: Format): string {
  if (vainqueur === 'honnete') {
    return 'Les honnêtes gagnent';
  }
  return nombreDeFaussaires === 1 ? 'Le faussaire gagne' : 'Les faussaires gagnent';
}

export function chapeauFin(faussaires: readonly string[]): string {
  return faussaires.length === 1
    ? `Le faussaire était ${faussaires[0]}.`
    : `Les faussaires étaient ${listerPrenoms(faussaires)}.`;
}

export function texteDuFaux(lecteur: string, sujet: string, dit: Camp): string {
  return `${lecteur} a lu «\u00a0${texteDuTelegramme(sujet, dit)}\u00a0».`;
}

/**
 * `auteurs` : vide la première nuit, où les faux sont tirés par le téléphone. `nuit` : celle où le faux
 * a été lu ; il a été truqué la nuit d'avant.
 */
export function libelleAuteurs(auteurs: readonly string[], nuit: number): string {
  return auteurs.length === 0
    ? 'C’était faux, truqué d’avance par le téléphone.'
    : `C’était faux, truqué par ${listerPrenoms(auteurs)} pendant la nuit ${nuit - 1}.`;
}

/** Au-delà, ce n'est plus une tête d'affiche. */
const PLUS_CRUS_AU_PLUS = 3;

/** À qui les honnêtes se sont le plus fiés ; `null` si leur confiance s'est dispersée. */
export function texteDesPlusCrus(
  plusCrus: readonly { readonly prenom: string; readonly camp: Camp }[],
  fois: number,
  nombreDeFaussaires: number,
): string | null {
  if (fois < 2 || plusCrus.length > PLUS_CRUS_AU_PLUS) {
    return null;
  }
  const debut = `Les honnêtes se sont surtout fiés à ${listerPrenoms(plusCrus.map((joueur) => joueur.prenom))}`;
  if (plusCrus.length > 1) {
    return `${debut} (${fois} fois chacun).`;
  }
  return plusCrus[0].camp === 'faussaire'
    ? `${debut} (${fois} fois)\u00a0: c’était ${nombreDeFaussaires === 1 ? 'le faussaire' : 'un des faussaires'}.`
    : `${debut} (${fois} fois), et ils avaient raison.`;
}
