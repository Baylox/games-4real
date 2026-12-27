import {
  estListeDePauses,
  estListeDePrenoms,
  lirePauses,
  nettoyerPrenom,
} from '../joueurs/joueurs';
import { estModeAffichageMot, type ModeAffichageMot } from '../preferences/affichage-mot';

/**
 * Emporter ses réglages sur un autre téléphone, sans serveur : tout tient dans un texte court
 * qu'on copie ou partage, puis qu'on colle sur l'autre appareil. Ni les scores ni les parties en
 * cours ne voyagent.
 *
 * Forme du texte : `PAPILLOTES:<version>:<données>:<contrôle>`, où les données sont le JSON des
 * réglages en base64url et le contrôle une somme FNV-1a de 32 bits en hexadécimal, qui repère un
 * texte abîmé ou tronqué en route.
 */
/** Ancien nom du site, gardé tel quel : un texte copié sur une version plus ancienne doit rester lisible. */
export const PREFIXE_TRANSFERT = 'PAPILLOTES';
export const VERSION_TRANSFERT = 1;

/** Une paire de mots de la famille, telle qu'elle voyage d'un téléphone à l'autre. */
export type PaireDeMots = readonly [string, string];

export interface FusionDesMots {
  readonly paires: PaireDeMots[];
  /** Les paires apportées qui ont trouvé leur place. */
  readonly ajoutees: number;
  /** Les paires apportées que le téléphone avait déjà, même écrites autrement. */
  readonly deja: number;
  /** Les paires apportées qui dépassent le maximum permis. */
  readonly enTrop: number;
  /** Le nombre de paires que le jeu garde au plus. */
  readonly maximum: number;
}

/**
 * Les mots de la famille vus du transfert. Leurs règles appartiennent au jeu qui les gère : le
 * cœur de l'application ne connaît aucun jeu, c'est le jeu qui fournit cette abstraction.
 */
export interface MotsAEmporter {
  /** Les paires de ce téléphone. */
  paires(): readonly PaireDeMots[];
  /** Relit des paires venues d'ailleurs : celles qui ne respectent pas les règles sont écartées. */
  lire(valeur: unknown): readonly PaireDeMots[];
  /** Ajoute les paires apportées à celles du téléphone, sans doublon, et les enregistre. */
  fusionner(apportees: readonly PaireDeMots[]): FusionDesMots;
}

export type LireMots = MotsAEmporter['lire'];

export interface FusionDesThemes {
  readonly themes: string[];
  /** Les thèmes apportés qui ont trouvé leur place. */
  readonly ajoutes: number;
  /** Les thèmes apportés que le téléphone avait déjà, même écrits autrement. */
  readonly deja: number;
  /** Les thèmes apportés qui dépassent le maximum permis. */
  readonly enTrop: number;
  /** Le nombre de thèmes que le jeu garde au plus. */
  readonly maximum: number;
}

/**
 * Les thèmes écrits par la famille, vus du transfert. Comme pour les mots, leurs règles
 * appartiennent au jeu qui les gère, qui fournit cette abstraction.
 */
export interface ThemesAEmporter {
  /** Les thèmes de ce téléphone. */
  themes(): readonly string[];
  /** Relit des thèmes venus d'ailleurs : ceux qui ne respectent pas les règles sont écartés. */
  lire(valeur: unknown): readonly string[];
  /** Ajoute les thèmes apportés à ceux du téléphone, sans doublon, et les enregistre. */
  fusionner(apportes: readonly string[]): FusionDesThemes;
}

export type LireThemes = ThemesAEmporter['lire'];

export interface FusionDesAlibis {
  readonly alibis: string[];
  /** Les alibis apportés qui ont trouvé leur place. */
  readonly ajoutes: number;
  /** Les alibis apportés que le téléphone avait déjà, même écrits autrement. */
  readonly deja: number;
  /** Les alibis apportés qui dépassent le maximum permis. */
  readonly enTrop: number;
  /** Le nombre d'alibis que le jeu garde au plus. */
  readonly maximum: number;
}

/**
 * Les alibis écrits par la famille, vus du transfert. Comme pour les mots et les thèmes, leurs
 * règles appartiennent au jeu qui les gère, qui fournit cette abstraction.
 */
export interface AlibisAEmporter {
  /** Les alibis de ce téléphone. */
  alibis(): readonly string[];
  /** Relit des alibis venus d'ailleurs : ceux qui ne respectent pas les règles sont écartés. */
  lire(valeur: unknown): readonly string[];
  /** Ajoute les alibis apportés à ceux du téléphone, sans doublon, et les enregistre. */
  fusionner(apportes: readonly string[]): FusionDesAlibis;
}

export type LireAlibis = AlibisAEmporter['lire'];

/** Ce qui relit, selon les règles de chaque jeu, les contenus de la famille d'un texte collé. */
export interface LecteursDeContenus {
  readonly mots: LireMots;
  readonly themes: LireThemes;
  readonly alibis: LireAlibis;
}

/**
 * Le bilan d'une reprise ; `themes` ou `alibis` est `null` quand le texte collé n'en disait
 * rien.
 */
export interface BilanDeReprise {
  readonly mots: FusionDesMots;
  readonly themes: FusionDesThemes | null;
  readonly alibis: FusionDesAlibis | null;
}

export interface PreferencesTransferees {
  readonly affichageMot: ModeAffichageMot;
  readonly sons: boolean;
  readonly vibrations: boolean;
  readonly grandTexte: boolean;
  /** `null` : l'autre téléphone n'a rien choisi, le système décide. */
  readonly fortContraste: boolean | null;
  /** Absent d'un texte copié avant ce réglage : le téléphone garde alors le sien. */
  readonly lectureFacile?: boolean;
}

export interface Reglages {
  readonly joueurs: readonly string[];
  readonly enPause: readonly string[];
  readonly motsFamille: readonly PaireDeMots[];
  /** Absent d'un texte copié avant les thèmes : le téléphone garde alors les siens tels quels. */
  readonly themesFamille?: readonly string[];
  /** Absent d'un texte copié avant les alibis : le téléphone garde alors les siens tels quels. */
  readonly alibisFamille?: readonly string[];
  readonly preferences: PreferencesTransferees;
}

export type CodeErreurTransfert =
  | 'TEXTE_VIDE'
  | 'TEXTE_INCONNU'
  | 'VERSION_INCONNUE'
  | 'TEXTE_ABIME';

export type Decodage =
  | { readonly ok: true; readonly reglages: Reglages }
  | { readonly ok: false; readonly erreur: CodeErreurTransfert };

/** Les clés sont courtes pour garder un texte court. */
interface ContenuTransfere {
  readonly j: readonly string[];
  readonly p: readonly string[];
  readonly m: readonly PaireDeMots[];
  /** Facultatif : une version qui ignore les thèmes ne lit pas cette clé. */
  readonly t?: readonly string[];
  /** Facultatif de même : les alibis de la famille des Complices. */
  readonly a?: readonly string[];
  readonly r: {
    readonly a: ModeAffichageMot;
    readonly s: boolean;
    readonly v: boolean;
    readonly g: boolean;
    readonly c: boolean | null;
    readonly l?: boolean;
  };
}

export function encoderReglages(reglages: Reglages): string {
  const { affichageMot, sons, vibrations, grandTexte, fortContraste, lectureFacile } =
    reglages.preferences;
  const contenu: ContenuTransfere = {
    j: reglages.joueurs,
    p: reglages.enPause,
    m: reglages.motsFamille,
    t: reglages.themesFamille,
    a: reglages.alibisFamille,
    r: {
      a: affichageMot,
      s: sons,
      v: vibrations,
      g: grandTexte,
      c: fortContraste,
      l: lectureFacile,
    },
  };
  const donnees = versBase64Url(JSON.stringify(contenu));
  return `${PREFIXE_TRANSFERT}:${VERSION_TRANSFERT}:${donnees}:${sommeDeControle(donnees)}`;
}

/**
 * Lit un texte collé et vérifie tout avant de rendre quoi que ce soit : un texte refusé ne
 * donne aucun réglage, rien ne peut donc être modifié à moitié. Les mots, les thèmes et les
 * alibis de la famille sont relus par `lecteurs`, selon les règles du jeu qui les gère.
 */
export function decoderReglages(texte: string, lecteurs: LecteursDeContenus): Decodage {
  // Une messagerie peut couper le texte en plusieurs lignes ou l'entourer d'un message.
  const compact = texte.replace(/\s+/g, '');
  if (compact === '') {
    return refus('TEXTE_VIDE');
  }
  const debut = compact.indexOf(`${PREFIXE_TRANSFERT}:`);
  if (debut === -1) {
    return refus('TEXTE_INCONNU');
  }
  const reste = compact.slice(debut + PREFIXE_TRANSFERT.length + 1);
  const version = /^(\d+):/.exec(reste);
  if (version === null) {
    return refus('TEXTE_ABIME');
  }
  if (Number(version[1]) !== VERSION_TRANSFERT) {
    return refus('VERSION_INCONNUE');
  }
  const morceaux = /^([A-Za-z0-9_-]+):([0-9a-f]{8})/.exec(reste.slice(version[0].length));
  if (morceaux === null || sommeDeControle(morceaux[1]) !== morceaux[2]) {
    return refus('TEXTE_ABIME');
  }
  const reglages = valider(lireJson(depuisBase64Url(morceaux[1])), lecteurs);
  return reglages === null ? refus('TEXTE_ABIME') : { ok: true, reglages };
}

function refus(erreur: CodeErreurTransfert): Decodage {
  return { ok: false, erreur };
}

/** Chaque donnée passe par la validation de l'écran qui la gère d'habitude. */
function valider(valeur: unknown, lecteurs: LecteursDeContenus): Reglages | null {
  if (!estObjet(valeur) || !estObjet(valeur['r'])) {
    return null;
  }
  const { j, p, m, t, a, r } = valeur;
  if (!estListeDePrenoms(j) || !estListeDePauses(p) || !Array.isArray(m)) {
    return null;
  }
  const joueurs = j.map(nettoyerPrenom);
  const enPause = lirePauses(joueurs, p);
  const motsFamille = lecteurs.mots(m);
  if (enPause.length !== p.length || motsFamille.length !== m.length) {
    return null;
  }
  const themesFamille = validerListeFacultative(t, lecteurs.themes);
  const alibisFamille = validerListeFacultative(a, lecteurs.alibis);
  const preferences = validerPreferences(r);
  if (themesFamille === null || alibisFamille === null || preferences === null) {
    return null;
  }
  return {
    joueurs,
    enPause,
    motsFamille,
    ...(themesFamille === undefined ? {} : { themesFamille }),
    ...(alibisFamille === undefined ? {} : { alibisFamille }),
    preferences,
  };
}

/**
 * Une liste facultative du texte, thèmes (`t`) ou alibis (`a`), relue par le jeu qui la gère.
 * Clé absente (`undefined`) : un texte d'avant cette liste, qui n'apporte rien ni ne retire rien.
 * Une liste abîmée, ou dont le jeu écarte une seule entrée, fait refuser le texte (`null`).
 */
function validerListeFacultative(
  valeur: unknown,
  lire: (valeur: unknown) => readonly string[],
): readonly string[] | undefined | null {
  if (valeur === undefined) {
    return undefined;
  }
  if (!Array.isArray(valeur)) {
    return null;
  }
  const lues = lire(valeur);
  return lues.length === valeur.length ? lues : null;
}

function validerPreferences(r: Record<string, unknown>): PreferencesTransferees | null {
  const { a, s, v, g, c, l } = r;
  if (
    !estModeAffichageMot(a) ||
    typeof s !== 'boolean' ||
    typeof v !== 'boolean' ||
    typeof g !== 'boolean' ||
    (c !== null && typeof c !== 'boolean') ||
    (l !== undefined && typeof l !== 'boolean')
  ) {
    return null;
  }
  return {
    affichageMot: a,
    sons: s,
    vibrations: v,
    grandTexte: g,
    fortContraste: c,
    ...(l === undefined ? {} : { lectureFacile: l }),
  };
}

function estObjet(valeur: unknown): valeur is Record<string, unknown> {
  return typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
}

function lireJson(texte: string | null): unknown {
  if (texte === null) {
    return null;
  }
  try {
    return JSON.parse(texte) as unknown;
  } catch {
    return null;
  }
}

function versBase64Url(texte: string): string {
  let binaire = '';
  for (const octet of new TextEncoder().encode(texte)) {
    binaire += String.fromCharCode(octet);
  }
  return btoa(binaire).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function depuisBase64Url(donnees: string): string | null {
  try {
    const binaire = atob(donnees.replace(/-/g, '+').replace(/_/g, '/'));
    const octets = Uint8Array.from(binaire, (caractere) => caractere.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true }).decode(octets);
  } catch {
    return null;
  }
}

/** FNV-1a sur 32 bits : pas une protection, seulement de quoi repérer un texte abîmé. */
function sommeDeControle(texte: string): string {
  let somme = 0x811c9dc5;
  for (let i = 0; i < texte.length; i++) {
    somme ^= texte.charCodeAt(i);
    somme = Math.imul(somme, 0x01000193) >>> 0;
  }
  return somme.toString(16).padStart(8, '0');
}
