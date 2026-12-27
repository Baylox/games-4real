/**
 * Lecture et contrôle de la politique de sécurité du contenu (CSP) d'une page HTML.
 *
 * GitHub Pages n'envoie pas d'en-tête CSP : la politique vit dans une balise meta de
 * `src/index.html`. Ces fonctions servent au test de cette page, au contrôle du build
 * (`scripts/verifier-csp.ts`) et au scénario Playwright sur le site construit.
 */
import { createHash } from 'node:crypto';

const BALISE_META = /<meta\s[^>]*http-equiv=["']Content-Security-Policy["'][^>]*>/i;
const CONTENU = /\scontent=(["'])(.*?)\1/is;
const SCRIPT_EN_LIGNE = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi;
const SCRIPT_OU_STYLE = /<script[\s>]|<style[\s>]|<link\s[^>]*rel=["']?stylesheet/i;

/** Mots interdits dans `script-src` : ils rouvriraient la porte aux scripts injectés. */
const INTERDITS_DANS_LES_SCRIPTS = ["'unsafe-inline'", "'unsafe-eval'", 'https:', 'http:', 'data:'];

/** Directives exigées, avec leur seule valeur admise. */
const DIRECTIVES_FIXES: readonly (readonly [string, string])[] = [
  ['default-src', "'self'"],
  ['object-src', "'none'"],
  ['base-uri', "'self'"],
  ['form-action', "'none'"],
];

export type Politique = ReadonlyMap<string, readonly string[]>;

/** La politique de la balise meta, directive par directive ; `null` si la page n'en a pas. */
export function lirePolitique(html: string): Politique | null {
  const balise = BALISE_META.exec(html)?.[0];
  const contenu = balise === undefined ? undefined : CONTENU.exec(balise)?.[2];
  if (contenu === undefined) {
    return null;
  }
  const politique = new Map<string, readonly string[]>();
  for (const morceau of contenu.split(';')) {
    const [nom, ...valeurs] = morceau.trim().split(/\s+/);
    if (nom !== undefined && nom !== '' && !politique.has(nom.toLowerCase())) {
      politique.set(nom.toLowerCase(), valeurs);
    }
  }
  return politique;
}

/** L'empreinte `'sha256-…'` de chaque script écrit dans la page (pas ceux chargés par `src`). */
export function empreintesDesScriptsEnLigne(html: string): string[] {
  return [...html.matchAll(SCRIPT_EN_LIGNE)]
    .filter(([, attributs = '']) => !/\ssrc=/i.test(` ${attributs}`))
    .map(([, , code = '']) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`);
}

/** Ce qui manque pour que la page ait une politique stricte ; vide si tout va bien. */
export function fautesDeLaPolitique(html: string): string[] {
  const politique = lirePolitique(html);
  if (politique === null) {
    return ['aucune balise meta Content-Security-Policy'];
  }
  const fautes: string[] = [];
  const positionMeta = html.search(BALISE_META);
  const positionRessource = html.search(SCRIPT_OU_STYLE);
  if (positionRessource !== -1 && positionRessource < positionMeta) {
    fautes.push('la balise meta Content-Security-Policy doit précéder les scripts et les styles');
  }
  for (const [directive, valeur] of DIRECTIVES_FIXES) {
    const valeurs = politique.get(directive);
    if (valeurs?.length !== 1 || valeurs[0] !== valeur) {
      fautes.push(`${directive} doit valoir ${valeur}`);
    }
  }
  const scripts = politique.get('script-src') ?? politique.get('default-src') ?? [];
  for (const mot of INTERDITS_DANS_LES_SCRIPTS) {
    if (scripts.includes(mot)) {
      fautes.push(`script-src ne doit pas contenir ${mot}`);
    }
  }
  for (const empreinte of empreintesDesScriptsEnLigne(html)) {
    if (!scripts.includes(empreinte)) {
      fautes.push(`script en ligne sans empreinte dans script-src : ${empreinte}`);
    }
  }
  return fautes;
}
