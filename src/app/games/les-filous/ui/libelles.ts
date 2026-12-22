import { listerPrenoms } from '../../../shared/ui/format';
import { avecInsecables, ecrireRegles, type ReglesDuJeu } from '../../../shared/ui/regles/regles';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from '../domaine/configuration';
import { PLIS_PAR_MANCHE } from '../domaine/contrats';
import type { CodeErreur, Contrat, Objectif, Verdict } from '../domaine/types';
import { estTerminee, gagnants, mancheLaPlusLongue } from '../domaine/verdict';

/** Phrases courtes, une idée à la fois, jamais d'italique ni de capitales : ce jeu se lit sans effort. */

const NOMS: Readonly<Record<Contrat, string>> = {
  discret: 'Le discret',
  paire: 'La paire',
  gourmand: 'Le gourmand',
  dernier: 'Le dernier',
  double: 'Le doublé',
  suiveur: 'Le suiveur',
  genereux: 'Le généreux',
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
      return 'Personne ne doit ramasser plus de plis que toi.';
    case 'dernier':
      return 'Ramasse le dernier pli.';
    case 'double':
      return 'Ramasse deux plis de suite.';
    case 'suiveur':
      return `Ramasse moins de plis que ${voisin ?? 'ton voisin'}.`;
    case 'genereux':
      return `${voisin ?? 'Ton voisin'} doit ramasser au moins 2 plis.`;
    case 'jumeau':
      return 'Ramasse au moins un pli, et autant qu’un autre joueur.';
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
      return 'Personne n’a plus de plis';
    case 'dernier':
      return 'Le dernier pli';
    case 'double':
      return 'Deux plis de suite';
    case 'suiveur':
      return `Moins de plis que ${voisin}`;
    case 'genereux':
      return `${voisin} a au moins 2 plis`;
    case 'jumeau':
      return 'Au moins un pli, autant qu’un autre';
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
      'Jouez les plis. Qui ramasse touche son prénom.',
      'Discutez. Puis chacun accuse en secret un seul joueur d’avoir tel contrat.',
      'Ta manche est réussie si ton contrat est rempli et que personne ne l’a deviné.',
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
        lignes: ['On peut tout dire.', 'On ne montre ni ses cartes, ni son contrat.'],
      },
      {
        titre: 'Gagner la partie',
        lignes: [
          'Il faut 2 manches réussies et être seul en tête. Dans la partie longue, il en faut 3.',
          `La partie s’arrête à la manche ${mancheLaPlusLongue(2)}, ou ${mancheLaPlusLongue(3)} dans la partie longue. Les joueurs en tête gagnent.`,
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
      'En secret, Alice garde Le doublé, et Bruno Le généreux. Chloé garde Le discret, et David Le dernier.',
      'Alice annonce : « Moi, c’est La paire. » David annonce : « Le discret, promis. »',
      'Alice ramasse les plis 1 et 2. Son doublé est fait : elle se fait oublier.',
      'David ramasse le pli 3, Chloé le 4, Bruno le 5.',
      'David ramasse le pli 6. « Zut, le dernier ! » Alice n’y croit pas.',
      'Alice accuse David du Dernier : c’est juste. Le contrat de David est découvert.',
      'Bruno accuse Alice de La paire. C’est faux : l’annonce d’Alice l’a trompé.',
      'Personne n’a accusé Chloé, et elle n’a qu’un pli. Son contrat est réussi.',
      'Bruno voulait deux plis pour Chloé. Son contrat est raté.',
      'Alice et Chloé ont une manche réussie chacune.',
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
      return 'Choisis 2 ou 3 manches à réussir.';
    case 'CHOIX_INVALIDE':
      return 'Touche un des choix proposés.';
  }
}

export function formaterPlis(nombre: number): string {
  return `${nombre} ${nombre >= 2 ? 'plis' : 'pli'}`;
}

export function libelleManchesReussies(nombre: number): string {
  if (nombre === 0) {
    return 'Aucune manche réussie';
  }
  return nombre === 1 ? '1 manche réussie' : `${nombre} manches réussies`;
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

/** Où en est la partie, après `manchesJouees` manches. */
export function texteDuBilan(
  reussies: readonly number[],
  objectif: Objectif,
  manchesJouees: number,
): string {
  if (estTerminee(reussies, manchesJouees, objectif)) {
    return 'La partie est jouée.';
  }
  if (manchesJouees === mancheLaPlusLongue(objectif) - 1) {
    return 'La prochaine manche est la dernière.';
  }
  return Math.max(...reussies) >= objectif && gagnants(reussies).length > 1
    ? 'Égalité en tête. Le premier seul devant gagne la partie.'
    : `Il faut ${objectif} manches réussies pour gagner.`;
}

export function titreFin(prenoms: readonly string[]): string {
  switch (prenoms.length) {
    case 0:
      return 'Personne ne gagne';
    case 1:
      return `${prenoms[0]} gagne la partie`;
    default:
      return `${listerPrenoms(prenoms)} gagnent ensemble`;
  }
}
