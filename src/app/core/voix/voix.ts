/** Ce qu'on lit d'une voix de la synthèse vocale du navigateur (`SpeechSynthesisVoice`). */
export type VoixDuNavigateur = Pick<SpeechSynthesisVoice, 'lang' | 'localService' | 'default'>;

const estFrancaise = ({ lang }: VoixDuNavigateur): boolean => /^fr([-_]|$)/i.test(lang);

const estDeFrance = ({ lang }: VoixDuNavigateur): boolean => /^fr[-_]fr/i.test(lang);

/**
 * La voix qui lira le français, ou `null` s'il n'y en a pas sur le téléphone. Les voix en ligne sont
 * écartées : le site se joue sans réseau, et rien de ce qu'il dit ne doit partir ailleurs.
 */
export function choisirLaVoix<V extends VoixDuNavigateur>(voix: readonly V[]): V | null {
  const possibles = voix.filter((candidate) => candidate.localService && estFrancaise(candidate));
  return (
    possibles.find((candidate) => candidate.default) ??
    possibles.find(estDeFrance) ??
    possibles[0] ??
    null
  );
}
