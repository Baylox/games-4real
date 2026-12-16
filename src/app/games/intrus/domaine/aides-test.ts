import { resoudreDevinette } from './devinette';
import { eliminerJoueur } from './elimination';
import type {
  Alea,
  CodeErreur,
  Configuration,
  DonneesPaires,
  Horloge,
  Elimination,
  Joueur,
  Partie,
  Role,
  StatutPartie,
  Vainqueur,
} from './types';

export function mulberry32(graine: number): Alea {
  let etat = graine >>> 0;
  return () => {
    etat = (etat + 0x6d2b79f5) >>> 0;
    let t = etat;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Horloge arrêtée à l'instant donné, en millisecondes. */
export function horlogeFigee(instant = 0): Horloge {
  return () => instant;
}

export const GRAINES: readonly number[] = Array.from({ length: 300 }, (_, i) => i * 7919 + 1);

export function pourChaqueGraine(verification: (alea: Alea, graine: number) => void): void {
  for (const graine of GRAINES) {
    verification(mulberry32(graine), graine);
  }
}

export function figer<T>(valeur: T): T {
  if (valeur !== null && typeof valeur === 'object' && !Object.isFrozen(valeur)) {
    Object.freeze(valeur);
    for (const cle of Object.keys(valeur)) {
      figer((valeur as Record<string, unknown>)[cle]);
    }
  }
  return valeur;
}

export function copieProfonde<T>(valeur: T): T {
  return JSON.parse(JSON.stringify(valeur)) as T;
}

export function erreurDeCode(code: CodeErreur): (erreur: unknown) => boolean {
  return (erreur) =>
    erreur instanceof Error && (erreur as { code?: unknown }).code === code;
}

export const PRENOMS: readonly string[] = [
  'Alice', 'Bruno', 'Chloé', 'David', 'Emma', 'Fanny',
  'Gabin', 'Hugo', 'Inès', 'Jules', 'Katia', 'Léo', 'Manon',
];

export function prenoms(nombre: number): string[] {
  return PRENOMS.slice(0, nombre);
}

export const DONNEES: DonneesPaires = figer({
  categories: [
    {
      id: 'noel',
      nom: 'Noël',
      paires: [
        ['Sapin', 'Guirlande'],
        ['Bûche', 'Gâteau'],
        ['Renne', 'Traîneau'],
      ],
    },
    {
      id: 'cuisine',
      nom: 'Cuisine',
      paires: [
        ['Fourchette', 'Cuillère'],
        ['Poêle', 'Casserole'],
      ],
    },
    { id: 'vide', nom: 'Vide', paires: [] },
  ],
});

export function configuration(surcharge: Partial<Configuration> = {}): Configuration {
  return {
    prenoms: prenoms(5),
    nombreIntrus: 1,
    joueurSansMot: false,
    categories: ['noel'],
    ...surcharge,
  };
}

export const PAIRE_TEST = {
  identifiant: 'noel:Sapin/Guirlande',
  idCategorie: 'noel',
  motCivil: 'Sapin',
  motIntrus: 'Guirlande',
} as const;

export interface DescriptionPartie {
  readonly roles: readonly Role[];
  readonly elimines?: readonly number[];
  /** Les deux joueurs liés : si l'un est éliminé, l'autre sort avec lui. */
  readonly inseparables?: readonly [number, number];
  readonly statut?: StatutPartie;
  readonly vainqueur?: Vainqueur | null;
}

export function construirePartie(description: DescriptionPartie): Partie {
  const elimines = description.elimines ?? [];
  const lies: readonly number[] = description.inseparables ?? [];
  const inseparableDe = (id: number): { inseparable?: number } =>
    lies.includes(id) ? { inseparable: lies.find((autre) => autre !== id) } : {};
  const joueurs: Joueur[] = description.roles.map((role, id) => ({
    id,
    prenom: PRENOMS[id],
    role,
    mot: role === 'civil' || role === 'dindon' ? PAIRE_TEST.motCivil : role === 'intrus' ? PAIRE_TEST.motIntrus : null,
    elimine: elimines.includes(id),
    ...inseparableDe(id),
  }));
  const eliminations: Elimination[] = elimines.map((id) => ({ joueur: id, role: description.roles[id] }));
  return figer({
    joueurs,
    paire: { ...PAIRE_TEST },
    statut: description.statut ?? 'en-cours',
    vainqueur: description.vainqueur ?? null,
    eliminations,
  });
}

export function idsEnJeu(partie: Partie): number[] {
  return partie.joueurs.filter((j) => !j.elimine).map((j) => j.id);
}

export function idsDeRole(partie: Partie, role: Role): number[] {
  return partie.joueurs.filter((j) => j.role === role).map((j) => j.id);
}

/** Élimine des joueurs au hasard jusqu'à la fin, en tranchant chaque devinette au hasard. */
export function jouerAuHasard(partie: Partie, alea: Alea): Partie[] {
  const etapes = [partie];
  let courante = partie;
  while (courante.statut !== 'terminee') {
    if (courante.statut === 'attente-devinette') {
      courante = resoudreDevinette(courante, alea() < 0.5);
    } else {
      const enJeu = idsEnJeu(courante);
      courante = eliminerJoueur(courante, enJeu[Math.floor(alea() * enJeu.length)]);
    }
    etapes.push(courante);
  }
  return etapes;
}
