/** Dossier des règles enregistrées, livré avec le site et gardé hors ligne. */
export const DOSSIER_DES_VOIX = 'voix';

/**
 * Le fichier où une phrase est enregistrée. Son nom vient du texte (empreinte FNV-1a sur 32 bits,
 * puis longueur) : changer une phrase demande un nouvel enregistrement, et un test le réclame.
 */
export function fichierDeLaPhrase(phrase: string): string {
  const texte = phrase.replace(/\s+/g, ' ').trim();
  let empreinte = 0x811c9dc5;
  for (let rang = 0; rang < texte.length; rang++) {
    empreinte = Math.imul(empreinte ^ texte.charCodeAt(rang), 0x01000193) >>> 0;
  }
  return `${DOSSIER_DES_VOIX}/${empreinte.toString(16).padStart(8, '0')}-${texte.length}.mp3`;
}
