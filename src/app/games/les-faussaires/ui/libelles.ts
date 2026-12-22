import type { ModeAffichageMot } from '../../../core/preferences/affichage-mot';
import { dePrenom, listerPrenoms } from '../../../shared/ui/format';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from '../domaine/configuration';
import type { Camp, CodeErreur } from '../domaine/types';
import type { Bilan } from '../domaine/vote';

/** Les règles affichées sur l'écran de configuration. */
export function reglesDuJeu(): readonly string[] {
  return [
    'Deux faussaires se cachent parmi vous : démasquez-les tous les deux. À la seconde erreur, ils ont gagné.',
    `De ${JOUEURS_MINIMUM} à ${JOUEURS_MAXIMUM} joueurs présents, toujours deux faussaires, qui se connaissent. La partie dure trois nuits et trois votes au plus, et personne n’est éliminé.`,
    'La nuit, le téléphone fait le tour. Chacun lit en secret son camp et un télégramme : « Paul est honnête » ou « Paul est faussaire ». Le tien ne parle jamais de toi.',
    'Un télégramme peut être faux sans que son lecteur le sache. La première nuit, un ou deux le sont d’avance. Les faussaires, eux, lisent toujours la vérité.',
    'Sa lecture faite, chacun touche le prénom de celui à qui il fait le plus confiance. Le choix d’un honnête ne change rien ; un faussaire, lui, truque : l’honnête qu’il touche lira un télégramme faux la nuit suivante.',
    'Le jour, chacun à son tour raconte son télégramme, vrai ou inventé, puis la table débat. Tout se dit, rien ne se montre ; ni papier ni crayon.',
    'Puis chacun vote en secret, sur le téléphone. En cas d’égalité, la table tranche à main levée.',
    'Le camp du joueur désigné est révélé. Un honnête, c’est une erreur, mais il reste en jeu. Un faussaire démasqué ne vote plus et ne truque plus rien ; il parle toujours. Les télégrammes suivants ne citent plus ni l’un ni l’autre.',
    'Ce jeu ne rapporte aucun point : un camp gagne, et le téléphone raconte à la fin qui a truqué quoi.',
  ].map(avecInsecables);
}

export interface Exemple {
  readonly intro: string;
  readonly etapes: readonly string[];
}

/** Une partie racontée pas à pas, affichée sous les règles. */
export function exempleDePartie(): Exemple {
  const { intro, etapes } = {
    intro:
      'Alice, Bruno, Chloé, David, Emma et Farid jouent. Chloé et Farid sont les deux faussaires.',
    etapes: [
      'Nuit 1. David lit « Alice est faussaire » : c’est faux, mais il n’en sait rien. Emma lit « Farid est faussaire » : c’est vrai. En secret, Chloé touche le prénom d’Emma.',
      'Jour 1. David accuse Alice, de bonne foi. Emma accuse Farid. Chloé invente : « Moi, j’ai lu qu’Emma est faussaire. »',
      'Vote : Alice 3 voix, Farid 2, Emma 1. Alice est honnête : première erreur.',
      'Nuit 2. Emma lit « Bruno est faussaire » : faux, truqué par Chloé. David lit « Farid est faussaire » : vrai.',
      'Jour 2. David s’est trompé hier, mais il accuse Farid à son tour, comme Emma la veille. Farid s’étonne : « Vous croyez encore David ? »',
      'Vote : Farid 4 voix, David 2. Farid est faussaire : il parle encore, mais ne vote plus et ne truque plus rien.',
      'Nuit 3, la dernière. Alice, que tout le monde sait honnête, lit « Chloé est faussaire ». Emma, truquée une seconde fois, lit « Chloé est honnête ».',
      'Jour 3. Alice et Emma se contredisent, et aucune des deux ne ment. Qui a lu un faux ?',
      'Vote : Chloé 3 voix, Bruno 2. Les deux faussaires sont démasqués : les honnêtes gagnent.',
    ],
  };
  return { intro: avecInsecables(intro), etapes: etapes.map(avecInsecables) };
}

/** L'espace insécable avant « : », « ; », « ? », « ! » et à l'intérieur des guillemets. */
function avecInsecables(texte: string): string {
  return texte.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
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
  return 'Le téléphone vibre quand un télégramme apparaît et quand un camp est révélé.';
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
  if (mode === 'toucher') {
    return visible
      ? 'Touche encore pour cacher ton télégramme'
      : 'Touche ici pour lire ton télégramme';
  }
  return visible ? 'Relâche pour cacher ton télégramme' : 'Maintiens ici pour lire ton télégramme';
}

/** `seul` : l'autre faussaire a été démasqué. */
export function texteDuCamp(camp: Camp, complice: string | null, seul: boolean): string {
  if (camp === 'honnete') {
    return 'Tu es honnête';
  }
  return seul || complice === null
    ? 'Tu es faussaire, et seul à présent'
    : `Tu es faussaire, avec ${complice}`;
}

/** Au-dessus du télégramme : ce qu'on peut en penser. */
export function legendeDuTelegramme(camp: Camp): string {
  return camp === 'honnete' ? 'Ton télégramme, vrai ou faux' : 'Ton télégramme, toujours vrai';
}

export function texteDuTelegramme(sujet: string, dit: Camp): string {
  return `${sujet} est ${libelleCamp(dit)}`;
}

/**
 * Sous le télégramme : l'effet du choix qui suit. L'écran du choix, lui, est le même pour tous. Les
 * deux phrases ont presque la même longueur : le temps de lecture ne trahit personne.
 */
export function aideDuChoix(camp: Camp, derniereNuit: boolean): string {
  if (derniereNuit) {
    return 'Dernière nuit\u00a0: plus rien ne se truque.';
  }
  return camp === 'honnete'
    ? 'Le prénom choisi ensuite ne changera rien.'
    : 'Le prénom choisi ensuite lira du faux.';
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

export function libelleApresConfiance(dernier: boolean): string {
  return dernier ? 'Commencer le débat' : 'Joueur suivant';
}

export function chapeauDebat(premier: string): string {
  return `${premier} raconte son télégramme en premier, puis chacun à son tour, vrai ou inventé. Ensuite, débattez.`;
}

export function ouEnEstLaPartie({ demasques, erreurs }: Bilan): string {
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

export function messageFinDuDebat(): string {
  return 'Le temps est écoulé, place au vote.';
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

export function chapeauEgalite(voix: number, arbitre: string): string {
  return `${libelleVoix(voix)} chacun. À trois, montrez tous l’un d’eux du doigt, puis touchez celui que la table désigne. S’il y a encore égalité, ${arbitre} tranche.`;
}

export function libelleDesigner(prenom: string | null): string {
  return prenom === null ? 'Touchez un prénom' : libelleReveler(prenom);
}

export function titreRevelation(prenom: string, camp: Camp): string {
  return texteDuTelegramme(prenom, camp);
}

export function texteRevelation(prenom: string, camp: Camp, { demasques, erreurs }: Bilan): string {
  if (camp === 'faussaire') {
    return demasques >= 2
      ? 'Bien vu\u00a0: les deux faussaires sont démasqués.'
      : `Bien vu. ${prenom} ne vote plus et ne truque plus rien, mais parle toujours.`;
  }
  return erreurs >= 2
    ? 'C’est la seconde erreur\u00a0: les faussaires ont gagné.'
    : `C’est une erreur. ${prenom} reste en jeu, et tout le monde connaît désormais son camp.`;
}

export function libelleSuiteRevelation(jour: number, termine: boolean): string {
  return termine ? 'Voir toute l’histoire' : `Commencer la nuit ${jour + 1}`;
}

export function libelleCamp(camp: Camp): string {
  return camp === 'honnete' ? 'honnête' : 'faussaire';
}

export function titreFin(vainqueur: Camp): string {
  return vainqueur === 'honnete' ? 'Les honnêtes gagnent' : 'Les faussaires gagnent';
}

export function chapeauFin(faussaires: readonly string[]): string {
  return `Les faussaires étaient ${listerPrenoms(faussaires)}.`;
}

export function texteDuFaux(lecteur: string, sujet: string, dit: Camp): string {
  return `${lecteur} a lu «\u00a0${texteDuTelegramme(sujet, dit)}\u00a0».`;
}

/** `auteurs` : vide la première nuit, où les faux sont tirés par le téléphone. */
export function libelleAuteurs(auteurs: readonly string[]): string {
  switch (auteurs.length) {
    case 0:
      return 'C’était faux, truqué d’avance.';
    case 1:
      return `C’était faux, truqué par ${auteurs[0]}.`;
    default:
      return `C’était faux, truqué par ${listerPrenoms(auteurs)} à la fois.`;
  }
}

/** Au-delà, ce n'est plus une tête d'affiche. */
const PLUS_CRUS_AU_PLUS = 3;

/** À qui les honnêtes se sont le plus fiés ; `null` si leur confiance s'est dispersée. */
export function texteDesPlusCrus(
  plusCrus: readonly { readonly prenom: string; readonly camp: Camp }[],
  fois: number,
): string | null {
  if (fois < 2 || plusCrus.length > PLUS_CRUS_AU_PLUS) {
    return null;
  }
  const debut = `Les honnêtes se sont surtout fiés à ${listerPrenoms(plusCrus.map((joueur) => joueur.prenom))}`;
  if (plusCrus.length > 1) {
    return `${debut} (${fois} fois chacun).`;
  }
  return plusCrus[0].camp === 'faussaire'
    ? `${debut} (${fois} fois)\u00a0: c’était un des faussaires.`
    : `${debut} (${fois} fois), et ils avaient raison.`;
}
