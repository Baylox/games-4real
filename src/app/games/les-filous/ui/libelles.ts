import { formaterPoints, listerPrenoms } from '../../../shared/ui/format';
import { avecInsecables, ecrireRegles, type ReglesDuJeu } from '../../../shared/ui/regles/regles';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from '../domaine/configuration';
import { CONTRATS, PLIS_PAR_MANCHE } from '../domaine/contrats';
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
      return 'Ramasse exactement 2 plis.';
    case 'gourmand':
      return 'Ramasse le plus de plis. À égalité en tête, c’est réussi.';
    case 'dernier':
      return 'Ramasse le dernier pli.';
    case 'suiveur':
      return `Ramasse moins de plis que ${voisin ?? 'ton voisin'}. À égalité, c’est raté.`;
    case 'jumeau':
      return 'Ramasse autant de plis qu’un autre joueur. Avec 0 pli, c’est raté.';
  }
}

/** Le même contrat, en quelques mots, quand on parle de celui de quelqu'un d'autre. */
export function contratEnBref(contrat: Contrat, voisin: string): string {
  switch (contrat) {
    case 'discret':
      return '0 ou 1 pli';
    case 'paire':
      return 'Exactement 2 plis';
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

/** Un contrat dans les règles : la consigne de l'écran, puis ce qui prête à dispute. */
function contratExplique(contrat: Contrat): string {
  const consigne = consigneDuContrat(contrat);
  switch (contrat) {
    case 'discret':
      return consigne;
    case 'paire':
      return `${consigne} On compte des plis, pas des cartes pareilles.`;
    case 'gourmand':
      return `${consigne} Alice et Bruno ont 2 plis, les autres 1 : Alice et Bruno réussissent tous les deux.`;
    case 'dernier':
      return `${consigne} C’est le sixième. Les cinq autres n’ont pas d’importance.`;
    case 'suiveur':
      return `${consigne} C’est raté aussi si ton voisin a 0 pli.`;
    case 'jumeau':
      return `${consigne} N’importe quel autre joueur convient.`;
  }
}

/** Les règles affichées sur l'écran de configuration. */
export function reglesDuJeu(): ReglesDuJeu {
  return ecrireRegles({
    but: 'Marque le plus de points : remplis ton contrat secret aux cartes, sans que les autres le devinent.',
    etapes: [
      `Distribuez ${PLIS_PAR_MANCHE} cartes à chacun. Garde les tiennes cachées. Vous les jouerez une par une, en ${PLIS_PAR_MANCHE} tours. Chaque tour s’appelle un pli.`,
      'Passez-vous le téléphone. Il te montre, à toi seul, deux contrats parmi six, par exemple ramasser le dernier pli. Choisis celui que tu veux remplir : c’est ton contrat secret.',
      'Posez le téléphone au milieu. Chacun annonce à voix haute le contrat qu’il dit avoir choisi, et le touche à l’écran. Tu as le droit de mentir.',
      `Jouez les ${PLIS_PAR_MANCHE} plis. Le premier pose une carte, et les autres suivent sa couleur s’ils le peuvent. La plus forte carte de cette couleur ramasse le pli : l’as, puis le roi. Celui qui ramasse touche son prénom et commence le pli suivant.`,
      'Discutez. Puis chacun, en secret sur le téléphone, accuse un seul joueur d’avoir choisi tel contrat. Si c’est juste, l’accusateur marque 1\u00a0point. Si c’est faux, l’accusé marque 1\u00a0point.',
      'Contrat rempli : 1\u00a0point, et 1 de plus si personne ne l’a deviné. Contrat rempli et annonce vraie : encore 1\u00a0point. Contrat raté : aucun de ces points. Rejouez des manches jusqu’à ce qu’un joueur ait 7\u00a0points.',
    ],
    details: [
      {
        titre: 'Avant de jouer',
        lignes: [
          `De ${JOUEURS_MINIMUM} à ${JOUEURS_MAXIMUM} joueurs, avec un vrai jeu de 32 ou de 52 cartes, sans joker.`,
          'Asseyez-vous dans l’ordre affiché. On joue toujours dans cet ordre.',
          'Le premier joueur est tiré au sort. À la manche suivante, c’est son voisin.',
          'Mélangez toutes les cartes avant chaque manche. Les cartes en trop restent cachées.',
        ],
      },
      {
        titre: 'Un pli, en exemple',
        lignes: [
          'Alice commence et pose le 9 de cœur. Tout le monde doit donc jouer du cœur.',
          'Bruno pose le roi de cœur, et Chloé le 10 de cœur.',
          'David n’a pas de cœur. Il pose une autre carte, l’as de pique. Elle ne peut pas gagner.',
          'Le roi est la plus forte carte de cœur : Bruno ramasse les quatre cartes. Cela lui fait 1 pli.',
          'Il pose ce pli en tas devant lui et touche son prénom. Puis il commence le pli suivant, avec la carte de son choix.',
        ],
      },
      {
        titre: 'Les cartes',
        lignes: [
          'Il y a quatre couleurs : cœur, carreau, trèfle et pique.',
          'De la plus faible à la plus forte : du 2 au 10, puis valet, dame, roi et as. Avec 32 cartes, on part du 7.',
          'Il n’y a pas d’atout : aucune couleur n’est plus forte que les autres.',
          'Si tu as la couleur demandée, tu dois la jouer. Sinon, pose la carte que tu veux : elle ne ramasse jamais.',
          'Un joueur n’a pas suivi alors qu’il pouvait ? Vu avant le pli suivant, on rejoue ce pli. Sinon, tant pis.',
          'Un mauvais prénom touché ? « Annuler le dernier pli ». Après le sixième pli, vous pouvez encore corriger.',
        ],
      },
      {
        titre: 'Les six contrats',
        repere: 'contrats',
        lignes: CONTRATS.map((contrat) => ({
          nom: nomDuContrat(contrat),
          texte: contratExplique(contrat),
        })),
      },
      {
        titre: 'Ton voisin',
        lignes: [
          'C’est le joueur juste après toi dans l’ordre affiché. Après le dernier de la liste, on revient au premier.',
          'Il reste le même toute la partie, peu importe qui commence.',
        ],
      },
      {
        titre: 'Le droit de mentir',
        lignes: [
          'Annonce ton vrai contrat, ou n’importe lequel des cinq autres. Chacun doit en annoncer un.',
          'Dire vrai est risqué, mais peut rapporter 1 point de plus.',
          'Plusieurs joueurs peuvent avoir le même contrat, ou faire la même annonce.',
          'On peut tout dire. On ne montre ni ses cartes, ni son contrat.',
          'Tu as oublié ton contrat ? Touche « Relire mon contrat », à l’abri des regards.',
        ],
      },
      {
        titre: 'L’accusation',
        lignes: [
          'Chacun doit accuser une fois. Tu ne peux pas t’accuser toi-même.',
          'Tu devines le contrat choisi, pas s’il est rempli. Le deviner rapporte 1 point, même si ce contrat est raté.',
          'Plusieurs joueurs t’accusent à tort ? Tu marques 1 point en tout, pas plus.',
          'Ton contrat est raté ? Fais croire que tu en as un autre, pour te faire accuser à tort.',
        ],
      },
      {
        titre: 'Les points d’un contrat',
        lignes: [
          'Rempli, et deviné par quelqu’un : 1 point.',
          'Rempli, et deviné par personne : 2 points.',
          'Rempli, avec une annonce vraie : 1 point de plus, même si on l’a deviné.',
          'Raté : 0 point, même si ton annonce était vraie.',
          'Les points de ton accusation, et ceux des accusations contre toi, s’ajoutent.',
        ],
      },
      {
        titre: 'Gagner la partie',
        lignes: [
          'On regarde les totaux à la fin de chaque manche. Dans la partie longue, il faut 10 points au lieu de 7 points.',
          'Plusieurs joueurs ont assez de points ? Celui qui a le plus de points gagne.',
          'Égalité en tête ? Tout le monde garde ses points et joue une manche de plus, jusqu’à ce qu’un joueur soit seul en tête.',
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
      'En secret, Alice choisit La paire, et Bruno Le gourmand. Chloé choisit Le discret, et David Le dernier.',
      'Alice annonce Le jumeau, et Bruno Le suiveur. Ils mentent.',
      'Chloé annonce Le discret : c’est vrai. David annonce aussi Le discret : c’est faux.',
      'Pli 1 : Alice pose l’as de cœur. Bruno pose le 8 de cœur, et Chloé la dame de cœur.',
      'David n’a pas de cœur : il pose le roi de pique. L’as de cœur est le plus fort : Alice ramasse.',
      'Alice ramasse aussi le pli 2. Elle a ses 2 plis : elle évite de gagner les suivants.',
      'David ramasse le pli 3, Chloé le 4, Bruno le 5.',
      'David ramasse le pli 6, le dernier. Il s’écrie : « Zut ! » Alice n’y croit pas.',
      'Bruno n’a qu’un pli : Le gourmand est raté. Il fait croire qu’il a Le suiveur, pour se faire accuser à tort.',
      'Chloé le croit, et l’accuse d’avoir Le suiveur. C’est faux : 1 point pour Bruno.',
      'Alice accuse David d’avoir Le dernier. C’est juste : 1 point pour Alice.',
      'Bruno accuse Alice d’avoir Le jumeau. David l’accuse d’avoir Le gourmand. Ils se trompent : 1 point pour Alice, pas 2.',
      'Alice, Chloé et David ont rempli leur contrat : 1 point chacun.',
      'Personne n’a deviné ceux d’Alice et de Chloé : 1 point de plus chacune.',
      'L’annonce de Chloé était vraie : encore 1 point.',
      'À la fin de la manche : Alice 4 points, Chloé 3, Bruno 1, David 1.',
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
