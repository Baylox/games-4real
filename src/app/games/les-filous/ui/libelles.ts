import { formaterPoints, listerPrenoms } from '../../../shared/ui/format';
import { avecInsecables, ecrireRegles, type ReglesDuJeu } from '../../../shared/ui/regles/regles';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from '../domaine/configuration';
import { PLIS_PAR_MANCHE } from '../domaine/contrats';
import type { CodeErreur, Contrat, Gain, Objectif, Verdict } from '../domaine/types';
import { enTete, estTerminee } from '../domaine/verdict';

/** Phrases courtes, une idée à la fois, jamais d'italique ni de capitales : ce jeu se lit sans effort. */

const NOMS: Readonly<Record<Contrat, string>> = {
  discret: 'Le discret',
  paire: 'La paire',
  gourmand: 'Le gourmand',
  dernier: 'Le dernier',
  suiveur: 'Le suiveur',
  jumeau: 'Le jumeau',
};

export function nomDuContrat(contrat: Contrat): string {
  return NOMS[contrat];
}

/** Ce qu'il faut faire. Sans prénom, c'est la liste de tous : on y parle de « ton voisin ». */
export function consigneDuContrat(contrat: Contrat, voisin?: string): string {
  switch (contrat) {
    case 'discret':
      return 'Ramasse 0 ou 1 pli.';
    case 'paire':
      return 'Ramasse 2 plis, pas plus.';
    case 'gourmand':
      return 'Personne ne doit ramasser plus de plis que toi. À égalité, ça compte.';
    case 'dernier':
      return 'Ramasse le dernier pli.';
    case 'suiveur':
      return `Ramasse moins de plis que ${voisin ?? 'ton voisin'}.`;
    case 'jumeau':
      return 'Ramasse autant de plis qu’un autre joueur. Zéro pli, ça ne compte pas.';
  }
}

/** Le même contrat, en quelques mots, quand on parle de celui de quelqu'un d'autre. */
export function contratEnBref(contrat: Contrat, voisin: string): string {
  switch (contrat) {
    case 'discret':
      return '0 ou 1 pli';
    case 'paire':
      return '2 plis, pas plus';
    case 'gourmand':
      return 'Le plus de plis, même à égalité';
    case 'dernier':
      return 'Le dernier pli';
    case 'suiveur':
      return `Moins de plis que ${voisin}`;
    case 'jumeau':
      return 'Autant qu’un autre, zéro exclu';
  }
}

/** Les règles affichées sur l'écran de configuration. */
export function reglesDuJeu(): ReglesDuJeu {
  return ecrireRegles({
    but: 'Remplis ton contrat secret aux cartes, sans que personne le devine.',
    etapes: [
      `Distribuez ${PLIS_PAR_MANCHE} cartes chacun. Regarde les tiennes.`,
      'Sur le téléphone, garde un contrat secret parmi deux.',
      'Chacun annonce un contrat à voix haute. Dis vrai, ou mens.',
      'Jouez six plis. À chaque pli, chacun pose une carte, et la plus forte ramasse tout. Qui ramasse touche son prénom.',
      'Discutez. Puis chacun accuse en secret un seul joueur d’avoir tel contrat. Accusation juste : 1\u00a0point. On t’accuse à tort : 1\u00a0point.',
      'Contrat rempli : 1\u00a0point. Si personne ne l’a deviné : 1\u00a0point de plus. Si ton annonce était vraie : 1\u00a0point de plus.',
    ],
    details: [
      {
        titre: 'Avant de jouer',
        lignes: [
          `De ${JOUEURS_MINIMUM} à ${JOUEURS_MAXIMUM} joueurs, avec un jeu de 32 ou de 52 cartes, sans joker.`,
          'Asseyez-vous dans l’ordre affiché.',
          'Les cartes en trop restent cachées.',
          'Ton voisin, c’est celui qui joue juste après toi.',
        ],
      },
      {
        titre: 'Jouer un pli',
        lignes: [
          'On suit la couleur demandée si on peut.',
          'La plus forte carte de cette couleur ramasse. Il n’y a pas d’atout.',
          'Qui ramasse garde le pli devant lui et rejoue.',
          'Un joueur n’a pas suivi alors qu’il pouvait ? Vu tout de suite, on rejoue le pli. Sinon, tant pis.',
        ],
      },
      {
        titre: 'Le droit de mentir',
        lignes: [
          'Posez le téléphone au milieu. Touchez le contrat que chacun annonce.',
          'On peut tout dire. Dire vrai est permis, et peut rapporter plus.',
          'Plusieurs joueurs peuvent avoir le même contrat.',
          'On ne montre ni ses cartes, ni son contrat.',
        ],
      },
      {
        titre: 'Les points',
        lignes: [
          'Contrat raté ? Il ne rapporte rien, même si ton annonce était vraie.',
          'Deviner un contrat rapporte 1 point, même si ce contrat est raté.',
          'On t’accuse plusieurs fois à tort ? Cela rapporte 1 point, pas plus.',
          'Ton contrat est raté ? Fais-toi accuser à tort.',
          'Tes points de la manche s’ajoutent.',
        ],
      },
      {
        titre: 'Gagner la partie',
        lignes: [
          'Le premier à 7 points gagne, s’il est seul en tête. Dans la partie longue, il faut 10 points.',
          'Égalité en tête ? On joue une manche de plus.',
          'Ces points ne comptent pas pour la soirée.',
        ],
      },
    ],
  });
}

export interface Exemple {
  readonly intro: string;
  readonly etapes: readonly string[];
}

/** Une manche racontée pas à pas, affichée sous les règles : `verdict.test.ts` la vérifie. */
export function exempleDeManche(): Exemple {
  const { intro, etapes } = {
    intro: 'Alice, Bruno, Chloé et David jouent dans cet ordre.',
    etapes: [
      'En secret, Alice garde La paire, et Bruno Le gourmand. Chloé garde Le discret, et David Le dernier.',
      'Alice annonce Le jumeau, et Bruno Le suiveur. Ils mentent.',
      'Chloé annonce Le discret : c’est vrai. David annonce aussi Le discret : c’est faux.',
      'Alice ramasse les plis 1 et 2. Sa paire est faite : elle se fait oublier.',
      'David ramasse le pli 3, Chloé le 4, Bruno le 5.',
      'David ramasse le pli 6. « Zut, le dernier ! » Alice n’y croit pas.',
      'Bruno n’a qu’un pli : son contrat est raté. Il joue les suspects pour se faire accuser.',
      'Chloé croit Bruno, et l’accuse du Suiveur. C’est faux : Bruno gagne 1 point.',
      'Alice accuse David du Dernier. C’est juste : 1 point pour Alice.',
      'Bruno et David accusent Alice à tort. Elle gagne 1 point, pas plus.',
      'Alice, Chloé et David ont rempli leur contrat : 1 point chacun.',
      'Personne n’a deviné ceux d’Alice et de Chloé : 1 point de plus chacune.',
      'Chloé avait dit vrai : encore 1 point.',
      'Au total : Alice 4 points, Chloé 3, Bruno 1, David 1.',
    ],
  };
  return { intro: avecInsecables(intro), etapes: etapes.map(avecInsecables) };
}

export function messageJoueursManquants(): string {
  return `${messageConfiguration('PAS_ASSEZ_DE_JOUEURS')} Ajoute ceux qui manquent.`;
}

export function messageConfiguration(code: CodeErreur): string {
  switch (code) {
    case 'PAS_ASSEZ_DE_JOUEURS':
      return `Il faut au moins ${JOUEURS_MINIMUM} joueurs pour jouer aux Filous.`;
    case 'TROP_DE_JOUEURS':
      return `Les filous se jouent à ${JOUEURS_MAXIMUM} joueurs au plus. Mets quelqu’un en pause, ou passez aux Faussaires.`;
    case 'PRENOM_VIDE':
      return 'Un joueur n’a pas de prénom.';
    case 'PRENOM_EN_DOUBLE':
      return 'Deux joueurs portent le même prénom.';
    case 'OBJECTIF_INVALIDE':
      return 'Choisis une partie en 7 ou en 10 points.';
    case 'CHOIX_INVALIDE':
      return 'Touche un des choix proposés.';
  }
}

export function formaterPlis(nombre: number): string {
  return `${nombre} ${nombre >= 2 ? 'plis' : 'pli'}`;
}

export function libelleAnnonce(annonce: Contrat): string {
  return `Annonce\u00a0: ${nomDuContrat(annonce)}`;
}

/** Au débat : les plis d'un joueur et ce qu'il a annoncé, si le téléphone l'a noté. */
export function plisEtAnnonce(plis: number, annonce: Contrat | null): string {
  return annonce === null
    ? formaterPlis(plis)
    : `${formaterPlis(plis)}. ${libelleAnnonce(annonce)}`;
}

/** L'annonce face au contrat dévoilé. */
export function texteDeLAnnonce(annonce: Contrat, contrat: Contrat): string {
  return `${libelleAnnonce(annonce)}. C’était ${annonce === contrat ? 'vrai' : 'faux'}.`;
}

/** Où en est un joueur au bilan : son total, et ce que la manche vient de lui rapporter. */
export function libelleBilan(points: number, gagnes: number): string {
  const total = formaterPoints(points);
  if (points === gagnes) {
    return total;
  }
  return `${total}, ${gagnes === 0 ? 'rien' : `dont ${gagnes}`} cette manche`;
}

export function libelleVerdict(verdict: Verdict): string {
  switch (verdict) {
    case 'reussi':
      return 'Contrat réussi';
    case 'rate':
      return 'Contrat raté';
    case 'decouvert':
      return 'Contrat découvert';
  }
}

export function texteDuVerdict(verdict: Verdict, devins: readonly string[]): string {
  switch (verdict) {
    case 'reussi':
      return 'Il est rempli, et personne ne l’a deviné.';
    case 'rate':
      return 'Il n’est pas rempli.';
    case 'decouvert':
      return `Il est rempli, mais ${listerPrenoms(devins)} ${devins.length > 1 ? 'l’ont' : 'l’a'} deviné.`;
  }
}

/** À la révélation, un point par ligne et sa raison. Son accusation à lui se compte chez sa cible. */
export function pointsDuJoueur(
  prenom: string,
  { rempli, secret, annonce, leurre }: Gain,
): string[] {
  const lignes = [
    ...(rempli > 0 ? ['Contrat rempli : 1\u00a0point.'] : []),
    ...(secret > 0 ? ['Personne ne l’a deviné : 1\u00a0point.'] : []),
    ...(annonce > 0 ? ['Annonce vraie : 1\u00a0point.'] : []),
    ...(leurre > 0 ? [`On accuse ${prenom} à tort : 1\u00a0point.`] : []),
  ];
  return (lignes.length === 0 ? ['Aucun point.'] : lignes).map(avecInsecables);
}

/** Les points de ceux qui ont deviné ce contrat. */
export function pointsDesDevins(devins: readonly string[]): string[] {
  return devins.map((devin) => avecInsecables(`${devin} a deviné : 1\u00a0point.`));
}

/** Où en est la partie, d'après les points de chacun. */
export function texteDuBilan(points: readonly number[], objectif: Objectif): string {
  if (estTerminee(points, objectif)) {
    return 'La partie est jouée.';
  }
  return Math.max(...points) >= objectif && enTete(points).length > 1
    ? 'Égalité en tête. Le premier seul devant gagne la partie.'
    : `Le premier à ${objectif} points gagne la partie.`;
}
