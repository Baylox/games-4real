import { formatDe } from './format';
import type { Alea, Camp, Nuit, Telegramme } from './types';

/**
 * Chance que la première nuit ne compte qu'un télégramme truqué, et non deux. La table sait seulement
 * « un ou deux ». Réglée par simulation pour que les deux camps gagnent à peu près aussi souvent à
 * toutes les tables : à une petite table, deux faux télégrammes sur quatre honnêtes noient tout. À 4 et
 * à 5, il n'y en a toujours qu'un, et la table le sait.
 */
const CHANCE_D_UN_SEUL_FAUX: Readonly<Record<number, number>> = {
  4: 1,
  5: 1,
  6: 0.8,
  7: 0.75,
  8: 0.55,
  9: 0.45,
  10: 0.25,
};

/** Tirages comparés pour que la nuit parle de tout le monde à peu près autant. */
const ESSAIS_DE_REPARTITION = 12;

const tousLesJoueurs = (nombre: number): number[] => Array.from({ length: nombre }, (_, id) => id);

function piocher(parmi: readonly number[], alea: Alea): number {
  return parmi[Math.floor(alea() * parmi.length)];
}

function piocherPlusieurs(parmi: readonly number[], combien: number, alea: Alea): number[] {
  const restants = [...parmi];
  return Array.from(
    { length: combien },
    () => restants.splice(Math.floor(alea() * restants.length), 1)[0],
  ).sort((a, b) => a - b);
}

export function tirerFaussaires(nombreJoueurs: number, alea: Alea): number[] {
  return piocherPlusieurs(
    tousLesJoueurs(nombreJoueurs),
    formatDe(nombreJoueurs).nombreDeFaussaires,
    alea,
  );
}

export function campDe(faussaires: readonly number[], joueur: number): Camp {
  return faussaires.includes(joueur) ? 'faussaire' : 'honnete';
}

/** La première nuit, personne n'a encore rien pu truquer : un ou deux télégrammes le sont d'avance. */
export function premiereNuit(
  nombreJoueurs: number,
  faussaires: readonly number[],
  alea: Alea,
): Nuit {
  const honnetes = tousLesJoueurs(nombreJoueurs).filter((id) => !faussaires.includes(id));
  const combien = alea() < CHANCE_D_UN_SEUL_FAUX[nombreJoueurs] ? 1 : 2;
  const truques = new Map(
    piocherPlusieurs(honnetes, combien, alea).map((id) => [id, [] as number[]]),
  );
  return ecrireLaNuit(nombreJoueurs, faussaires, [], truques, alea);
}

/**
 * Les nuits suivantes, un télégramme est truqué quand un faussaire pas encore démasqué a touché le
 * prénom de son lecteur la nuit d'avant. Toucher l'autre faussaire ne truque rien.
 * `reveles` : les joueurs déjà désignés par la table, dont le camp est connu.
 */
export function nuitSuivante(
  nombreJoueurs: number,
  faussaires: readonly number[],
  reveles: readonly number[],
  confiances: readonly (number | null)[],
  alea: Alea,
): Nuit {
  const truques = new Map<number, number[]>();
  for (const faussaire of faussaires) {
    const cible = confiances[faussaire];
    if (reveles.includes(faussaire) || cible === null || faussaires.includes(cible)) {
      continue;
    }
    truques.set(cible, [...(truques.get(cible) ?? []), faussaire]);
  }
  return ecrireLaNuit(nombreJoueurs, faussaires, reveles, truques, alea);
}

function ecrireLaNuit(
  nombreJoueurs: number,
  faussaires: readonly number[],
  reveles: readonly number[],
  truques: ReadonlyMap<number, readonly number[]>,
  alea: Alea,
): Nuit {
  const joueurs = tousLesJoueurs(nombreJoueurs);
  const lecteurs = joueurs.filter((id) => !(faussaires.includes(id) && reveles.includes(id)));
  const inconnus = joueurs.filter((id) => !reveles.includes(id));
  const sujets = repartirLesSujets(lecteurs, inconnus, alea);
  return {
    telegrammes: lecteurs.map((lecteur, rang): Telegramme => {
      const sujet = sujets[rang];
      const truque = truques.has(lecteur);
      const camp = campDe(faussaires, sujet);
      return {
        lecteur,
        sujet,
        dit: truque ? contraire(camp) : camp,
        truque,
        par: truques.get(lecteur) ?? [],
      };
    }),
    confiances: joueurs.map(() => null),
  };
}

const contraire = (camp: Camp): Camp => (camp === 'honnete' ? 'faussaire' : 'honnete');

/** De qui parle le télégramme de chaque lecteur : jamais de lui, et de tous à peu près autant. */
function repartirLesSujets(
  lecteurs: readonly number[],
  inconnus: readonly number[],
  alea: Alea,
): number[] {
  let meilleurs: number[] = [];
  let moindreEcart = Infinity;
  for (let essai = 0; essai < ESSAIS_DE_REPARTITION; essai++) {
    const sujets = lecteurs.map((lecteur) =>
      piocher(
        inconnus.filter((id) => id !== lecteur),
        alea,
      ),
    );
    const ecart = inconnus
      .map((id) => sujets.filter((sujet) => sujet === id).length)
      .reduce((somme, citations) => somme + citations ** 2, 0);
    if (ecart < moindreEcart) {
      meilleurs = sujets;
      moindreEcart = ecart;
    }
  }
  return meilleurs;
}
