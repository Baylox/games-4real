import { memePrenom } from '../../core/joueurs/joueurs';
import type { IssueDuPartage } from '../../core/partage/partage';
import type {
  CodeErreurTransfert,
  FusionDesAlibis,
  FusionDesMots,
  FusionDesThemes,
  Reglages,
} from '../../core/transfert/transfert';
import { formaterJoueurs, listerPrenoms } from '../../shared/ui/format';

const RIEN_N_A_CHANGE = 'Rien n’a changé sur ce téléphone.';

function nombreDeJoueurs(nombre: number): string {
  return nombre === 0 ? 'aucun joueur' : formaterJoueurs(nombre);
}

function nombreDePaires(nombre: number, adjectif = ''): string {
  if (nombre === 0) {
    return `aucune ${adjectif}paire de mots`;
  }
  const accord = nombre > 1 ? 's' : '';
  return `${nombre} ${adjectif.replace(' ', `${accord} `)}paire${accord} de mots`;
}

function nombreDeThemes(nombre: number, adjectif = ''): string {
  if (nombre === 0) {
    return `aucun ${adjectif}thème`;
  }
  const accord = nombre > 1 ? 's' : '';
  return `${nombre} ${adjectif.replace('eau', nombre > 1 ? 'eaux' : 'eau')}thème${accord}`;
}

function nombreDAlibis(nombre: number): string {
  if (nombre === 0) {
    return 'aucun alibi';
  }
  return `${nombre} alibi${nombre > 1 ? 's' : ''}`;
}

/** Ce que le texte collé apporte : « 6 joueurs, 12 paires de mots, 8 thèmes, 3 alibis ». */
export function apercuDesReglages(reglages: Reglages): string {
  const parties = [
    nombreDeJoueurs(reglages.joueurs.length),
    nombreDePaires(reglages.motsFamille.length),
  ];
  if (reglages.themesFamille !== undefined) {
    parties.push(nombreDeThemes(reglages.themesFamille.length));
  }
  if (reglages.alibisFamille !== undefined) {
    parties.push(nombreDAlibis(reglages.alibisFamille.length));
  }
  return parties.join(', ');
}

export function messageErreurTransfert(code: CodeErreurTransfert): string {
  switch (code) {
    case 'TEXTE_VIDE':
      return 'Colle d’abord le texte copié sur l’autre téléphone.';
    case 'TEXTE_INCONNU':
      return `Ce texte ne vient pas de La Veillée. Sur l’autre téléphone, touche « Copier mes réglages ». ${RIEN_N_A_CHANGE}`;
    case 'VERSION_INCONNUE':
      return `Ce texte vient d’une autre version de La Veillée. Mets le site à jour sur les deux téléphones, puis recopie-le. ${RIEN_N_A_CHANGE}`;
    case 'TEXTE_ABIME':
      return `Ce texte est abîmé ou incomplet. Recopie-le en entier, sans rien y changer. ${RIEN_N_A_CHANGE}`;
  }
}

/** Ce qu'on dit après « Copier mes réglages », ou `null` s'il n'y a rien à dire. */
export function messageDeCopie(issue: IssueDuPartage): string | null {
  switch (issue) {
    case 'copie':
      return 'Réglages copiés. Sur l’autre téléphone, colle-les dans ce même volet.';
    case 'partage':
      return 'Réglages envoyés. Sur l’autre téléphone, colle-les dans ce même volet.';
    case 'annule':
      return null;
    case 'indisponible':
      return 'Ce téléphone ne sait pas copier tout seul. Copie le texte ci-dessous à la main.';
  }
}

/** Le texte de la confirmation, quand des joueurs sont déjà inscrits sur ce téléphone. */
export function texteDeConfirmation(
  actuels: readonly string[],
  reglages: Pick<Reglages, 'joueurs' | 'themesFamille' | 'alibisFamille'>,
): string {
  const contenus = [
    'Les mots',
    ...(reglages.themesFamille === undefined ? [] : ['les thèmes']),
    ...(reglages.alibisFamille === undefined ? [] : ['les alibis']),
  ];
  const ajouts =
    contenus.length === 1
      ? contenus[0]
      : `${contenus.slice(0, -1).join(', ')} et ${contenus[contenus.length - 1]}`;
  const remplacement = `Les joueurs collés remplacent ceux de ce téléphone. ${ajouts} de la famille s’ajoutent à ceux déjà là.`;
  const partants = actuels.filter(
    (prenom) => !reglages.joueurs.some((autre) => memePrenom(autre, prenom)),
  );
  if (partants.length === 0) {
    return remplacement;
  }
  const verbe = partants.length > 1 ? 'quittent' : 'quitte';
  return `${remplacement} ${listerPrenoms(partants)} ${verbe} aussi le classement.`;
}

/** Le message une fois les réglages repris. */
export function bilanDeLaReprise(
  joueurs: number,
  bilan: {
    readonly mots: Pick<FusionDesMots, 'ajoutees' | 'deja' | 'enTrop' | 'maximum'>;
    readonly themes: Pick<FusionDesThemes, 'ajoutes' | 'deja' | 'enTrop' | 'maximum'> | null;
    readonly alibis: Pick<FusionDesAlibis, 'ajoutes' | 'deja' | 'enTrop' | 'maximum'> | null;
  },
): string {
  const { mots, themes, alibis } = bilan;
  const dejaLes = (nombre: number): string => (nombre > 0 ? ` (${nombre} déjà là)` : '');
  let texte = `C’est repris : ${nombreDeJoueurs(joueurs)}, ${nombreDePaires(mots.ajoutees, 'nouvelle ')}${dejaLes(mots.deja)}`;
  if (themes !== null) {
    texte += `, ${nombreDeThemes(themes.ajoutes, 'nouveau ')}${dejaLes(themes.deja)}`;
  }
  texte += '.';
  // Une phrase à part : la première resterait sinon trop longue à lire d'une traite. Rien à dire
  // quand le texte n'apportait aucun alibi, pour ne pas allonger le bilan d'une famille qui n'en
  // écrit pas.
  if (alibis !== null && alibis.ajoutes + alibis.deja + alibis.enTrop > 0) {
    const nouveaux =
      alibis.ajoutes === 0
        ? 'aucun nouveau'
        : `${alibis.ajoutes} nouveau${alibis.ajoutes > 1 ? 'x' : ''}`;
    texte += ` Alibis de la famille : ${nouveaux}${dejaLes(alibis.deja)}.`;
  }
  if (mots.enTrop > 0) {
    const pluriel = mots.enTrop > 1;
    texte += ` ${mots.enTrop} paire${pluriel ? 's' : ''} n’${pluriel ? 'ont' : 'a'} pas trouvé de place : ${mots.maximum} paires au plus.`;
  }
  if (themes !== null && themes.enTrop > 0) {
    const pluriel = themes.enTrop > 1;
    texte += ` ${themes.enTrop} thème${pluriel ? 's' : ''} n’${pluriel ? 'ont' : 'a'} pas trouvé de place : ${themes.maximum} thèmes au plus.`;
  }
  if (alibis !== null && alibis.enTrop > 0) {
    const pluriel = alibis.enTrop > 1;
    texte += ` ${alibis.enTrop} alibi${pluriel ? 's' : ''} n’${pluriel ? 'ont' : 'a'} pas trouvé de place : ${alibis.maximum} alibis au plus.`;
  }
  return texte;
}
