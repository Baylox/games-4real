import type { Paire } from '../../games/intrus/domaine/types';
import {
  lirePairesFamille,
  MAXIMUM_PAIRES_FAMILLE,
  paireEnDouble,
} from '../../games/intrus/session/mots-famille';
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
export const PREFIXE_TRANSFERT = 'PAPILLOTES';
export const VERSION_TRANSFERT = 1;

export interface PreferencesTransferees {
  readonly affichageMot: ModeAffichageMot;
  readonly sons: boolean;
  readonly vibrations: boolean;
  readonly grandTexte: boolean;
  /** `null` : l'autre téléphone n'a rien choisi, le système décide. */
  readonly fortContraste: boolean | null;
}

export interface Reglages {
  readonly joueurs: readonly string[];
  readonly enPause: readonly string[];
  readonly motsFamille: readonly Paire[];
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
  readonly m: readonly Paire[];
  readonly r: {
    readonly a: ModeAffichageMot;
    readonly s: boolean;
    readonly v: boolean;
    readonly g: boolean;
    readonly c: boolean | null;
  };
}

export function encoderReglages(reglages: Reglages): string {
  const { affichageMot, sons, vibrations, grandTexte, fortContraste } = reglages.preferences;
  const contenu: ContenuTransfere = {
    j: reglages.joueurs,
    p: reglages.enPause,
    m: reglages.motsFamille,
    r: { a: affichageMot, s: sons, v: vibrations, g: grandTexte, c: fortContraste },
  };
  const donnees = versBase64Url(JSON.stringify(contenu));
  return `${PREFIXE_TRANSFERT}:${VERSION_TRANSFERT}:${donnees}:${sommeDeControle(donnees)}`;
}

/**
 * Lit un texte collé et vérifie tout avant de rendre quoi que ce soit : un texte refusé ne
 * donne aucun réglage, rien ne peut donc être modifié à moitié.
 */
export function decoderReglages(texte: string): Decodage {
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
  const reglages = valider(lireJson(depuisBase64Url(morceaux[1])));
  return reglages === null ? refus('TEXTE_ABIME') : { ok: true, reglages };
}

export interface FusionDesMots {
  readonly paires: Paire[];
  /** Les paires apportées qui ont trouvé leur place. */
  readonly ajoutees: number;
  /** Les paires apportées que le téléphone avait déjà, même écrites autrement. */
  readonly deja: number;
  /** Les paires apportées qui dépassent le maximum de paires de la famille. */
  readonly enTrop: number;
}

/** Ajoute les paires apportées à celles du téléphone, sans doublon et dans la limite permise. */
export function fusionnerMotsFamille(
  existantes: readonly Paire[],
  apportees: readonly Paire[],
): FusionDesMots {
  const paires = [...existantes];
  let deja = 0;
  let enTrop = 0;
  for (const [premier, second] of apportees) {
    if (paireEnDouble(paires, premier, second) !== null) {
      deja++;
    } else if (paires.length >= MAXIMUM_PAIRES_FAMILLE) {
      enTrop++;
    } else {
      paires.push([premier, second]);
    }
  }
  return { paires, ajoutees: paires.length - existantes.length, deja, enTrop };
}

function refus(erreur: CodeErreurTransfert): Decodage {
  return { ok: false, erreur };
}

/** Chaque donnée passe par la validation de l'écran qui la gère d'habitude. */
function valider(valeur: unknown): Reglages | null {
  if (!estObjet(valeur) || !estObjet(valeur['r'])) {
    return null;
  }
  const { j, p, m, r } = valeur;
  if (!estListeDePrenoms(j) || !estListeDePauses(p) || !Array.isArray(m)) {
    return null;
  }
  const joueurs = j.map(nettoyerPrenom);
  const enPause = lirePauses(joueurs, p);
  const motsFamille = lirePairesFamille(m);
  if (enPause.length !== p.length || motsFamille.length !== m.length) {
    return null;
  }
  const preferences = validerPreferences(r);
  return preferences === null ? null : { joueurs, enPause, motsFamille, preferences };
}

function validerPreferences(r: Record<string, unknown>): PreferencesTransferees | null {
  const { a, s, v, g, c } = r;
  if (
    !estModeAffichageMot(a) ||
    typeof s !== 'boolean' ||
    typeof v !== 'boolean' ||
    typeof g !== 'boolean' ||
    (c !== null && typeof c !== 'boolean')
  ) {
    return null;
  }
  return { affichageMot: a, sons: s, vibrations: v, grandTexte: g, fortContraste: c };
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
