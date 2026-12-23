import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ALEA } from '../../../../core/alea.token';
import {
  CLE_HISTORIQUE,
  estHistorique,
  HISTORIQUE_VIDE,
} from '../../../../core/historique/historique';
import { HORLOGE_MONOTONE } from '../../../../core/horloge-monotone.token';
import { motifDeVibration } from '../../../../core/preferences/vibrations';
import { ScoresService } from '../../../../core/scores/scores.service';
import { SonService } from '../../../../core/son/son.service';
import { sonDuMoment, type Son } from '../../../../core/son/sons';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { CLE_SESSION_GRAIN } from '../../session/cles';
import {
  annoncer,
  cEstMoi,
  comparerLesAnnonces,
  continuer,
  demarrerSession,
  finirLEssai,
  arreter,
  joueurSuivant,
  partir,
  passerAuVote,
  passerLeTelephone,
  voirEcart,
  voirRole,
  voter,
} from '../../session/session';
import type { SessionGrain } from '../../session/types';
import { estSessionGrain } from '../../session/validation';
import { SessionGrainStore } from '../session-grain.store';
import { PartieGrainComponent } from './partie-grain.component';

const DEBUT = 1_000_000;
const PRENOMS = ['Alice', 'Bruno', 'Chloé', 'David'];
const QUESTIONS = Array.from({ length: 12 }, (_, id) => `Qui de nous fait ${id}\u00a0?`);

/** Chloé (position 2 sur 4) sabote. */
const debut = (): SessionGrain => demarrerSession({ prenoms: PRENOMS }, QUESTIONS, [], () => 0.6);

function auPremierPassage(): SessionGrain {
  let session = debut();
  while (session.etape.phase === 'roles') {
    session = joueurSuivant(voirRole(session));
  }
  return session;
}

/** Une manche entière, jusqu'aux annonces ou au bilan d'une manche propre. */
function essais(session: SessionGrain, ecarts: readonly number[]): SessionGrain {
  return ecarts.reduce((courante, ecart) => {
    const cible = 4_000 * (courante.manche + 1);
    const arrete = arreter(partir(cEstMoi(courante), 0), cible + ecart * 500);
    return passerLeTelephone(voirEcart(finirLEssai(arrete, cible + 3_000)));
  }, session);
}

const auxAnnonces = (): SessionGrain => essais(auPremierPassage(), [1, 1, 6, 2]);

function auVote(): SessionGrain {
  let session = auPremierPassage();
  for (let manche = 0; manche < 3; manche += 1) {
    session = essais(session, [1, 1, 6, 2]);
    PRENOMS.forEach(() => {
      session = annoncer(session, session.joueur === 3 ? 2 : 1);
    });
    session = continuer(comparerLesAnnonces(session));
  }
  return passerAuVote(session);
}

interface Montage {
  readonly fixture: ComponentFixture<PartieGrainComponent>;
  readonly racine: HTMLElement;
  readonly stockage: Stockage;
  readonly sons: readonly Son[];
  readonly vibrations: readonly (readonly number[])[];
  readonly attendre: (millisecondes?: number) => Promise<void>;
}

async function monter(session: SessionGrain): Promise<Montage> {
  const stockage = creerStockageEnMemoire();
  stockage.ecrire(CLE_SESSION_GRAIN, session);
  let maintenant = DEBUT;
  const sons: Son[] = [];
  const vibrations: (readonly number[])[] = [];
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: StockageService, useValue: stockage },
      { provide: HORLOGE_MONOTONE, useValue: () => maintenant },
      { provide: ALEA, useValue: () => 0.1 },
      {
        provide: SonService,
        useValue: { disponible: true, jouer: (son: Son) => void sons.push(son) },
      },
      {
        provide: VibrationService,
        useValue: { disponible: true, vibrer: (motif: number[]) => void vibrations.push(motif) },
      },
      SessionGrainStore,
    ],
  });
  const fixture = TestBed.createComponent(PartieGrainComponent);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return {
    fixture,
    racine: fixture.nativeElement as HTMLElement,
    stockage,
    sons,
    vibrations,
    attendre: async (millisecondes = 1_000) => {
      for (let reste = millisecondes; reste > 0; reste -= 10) {
        const pas = Math.min(10, reste);
        maintenant += pas;
        vi.advanceTimersByTime(pas);
      }
      await fixture.whenStable();
    },
  };
}

const propre = (texte: string | null | undefined): string =>
  texte?.replace(/[ \t\r\n\u00a0]+/g, ' ').trim() ?? '';

const present = (racine: HTMLElement, testId: string): boolean =>
  racine.querySelector(`[data-testid="${testId}"]`) !== null;

/** Le texte d'un élément, une espace entre deux morceaux que la mise en page sépare. */
function lisible(element: Element): string {
  const morceaux: string[] = [];
  const parcours = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  for (let noeud = parcours.nextNode(); noeud !== null; noeud = parcours.nextNode()) {
    morceaux.push(propre(noeud.textContent));
  }
  return morceaux.filter((morceau) => morceau !== '').join(' ');
}

const textes = (racine: HTMLElement, testId: string): string[] =>
  Array.from(racine.querySelectorAll(`[data-testid="${testId}"]`), lisible);

const texte = (racine: HTMLElement, testId: string): string => {
  const [premier] = textes(racine, testId);
  if (premier === undefined) {
    throw new Error(`Élément ${testId} introuvable`);
  }
  return premier;
};

const titre = (racine: HTMLElement): string => propre(racine.querySelector('h1')?.textContent);

function bouton(racine: HTMLElement, libelle: string | RegExp): HTMLButtonElement {
  const trouve = Array.from(racine.querySelectorAll('button')).find((candidat) => {
    const contenu = lisible(candidat);
    return typeof libelle === 'string' ? contenu === libelle : libelle.test(contenu);
  });
  if (trouve === undefined) {
    throw new Error(`Bouton « ${String(libelle)} » introuvable`);
  }
  return trouve;
}

async function toucher(montage: Montage, libelle: string | RegExp): Promise<void> {
  await montage.attendre();
  bouton(montage.racine, libelle).click();
  await montage.fixture.whenStable();
}

async function appuyer(montage: Montage, evenement: 'pointerdown' | 'pointerup'): Promise<void> {
  montage.racine
    .querySelector('[data-testid="bouton-lecture"]')
    ?.dispatchEvent(new Event(evenement));
  await montage.fixture.whenStable();
}

/** Lit le secret, puis passe le téléphone. Rend ce qui s'affichait pendant l'appui. */
async function lireEtPasser(montage: Montage, suite: string): Promise<string> {
  await appuyer(montage, 'pointerdown');
  const secret = texte(montage.racine, 'secret');
  await appuyer(montage, 'pointerup');
  await toucher(montage, suite);
  return secret;
}

const enregistree = (stockage: Stockage): SessionGrain =>
  stockage.lire<SessionGrain>(CLE_SESSION_GRAIN, debut(), estSessionGrain);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('les rôles', () => {
  it('n’existent dans la page que pendant l’appui, et un seul joueur sabote', async () => {
    const montage = await monter(debut());
    const lus: string[] = [];
    for (const prenom of PRENOMS) {
      expect(titre(montage.racine)).toBe(`Passe le téléphone à ${prenom}`);
      expect(present(montage.racine, 'secret')).toBe(false);
      lus.push(
        await lireEtPasser(montage, prenom === 'David' ? 'Commencer la manche' : 'Joueur suivant'),
      );
    }

    expect(lus).toEqual([
      'Tu joues avec la table',
      'Tu joues avec la table',
      'Tu sabotes la partie',
      'Tu joues avec la table',
    ]);
    expect(titre(montage.racine)).toBe('Passe le téléphone à Alice');
  });

  it('donnent le même écran, au rôle près, à celui qui sabote et aux autres', async () => {
    const vues: string[] = [];
    for (const position of [0, 2]) {
      TestBed.resetTestingModule();
      const montage = await monter({ ...debut(), saboteur: position });
      await appuyer(montage, 'pointerdown');
      const secret = texte(montage.racine, 'secret');
      vues.push(
        (montage.racine.querySelector('app-lecture-secrete')?.innerHTML ?? '')
          .replace(secret, 'SECRET')
          .replace(/--lettres: \d+/, 'LETTRES'),
      );
      // Relire ne vibre pas : rien n'annonce qu'on prend son temps.
      await appuyer(montage, 'pointerup');
      await appuyer(montage, 'pointerdown');
      expect(texte(montage.racine, 'secret')).toBe(secret);
      expect(montage.vibrations).toEqual([motifDeVibration('mot', true)]);
    }

    expect(vues[0]).toBe(vues[1]);
  });

  it('se cachent quand la page passe en arrière-plan', async () => {
    const montage = await monter(debut());
    await appuyer(montage, 'pointerdown');
    expect(present(montage.racine, 'secret')).toBe(true);
    document.dispatchEvent(new Event('visibilitychange'));
    await montage.fixture.whenStable();

    expect(present(montage.racine, 'secret')).toBe(false);
  });
});

describe('un essai', () => {
  async function auChrono(): Promise<Montage> {
    const montage = await monter(auPremierPassage());
    await toucher(montage, 'C’est moi');
    await toucher(montage, 'Partir');
    return montage;
  }

  it('commence par une question à lire à la table', async () => {
    const montage = await monter(auPremierPassage());

    expect(texte(montage.racine, 'question')).toMatch(/^Qui de nous fait \d+ \?$/);
    expect(texte(montage.racine, 'consigne-passage')).toContain('sans dire un seul nombre');
    await toucher(montage, 'C’est moi');
    expect(texte(montage.racine, 'cible')).toBe('Cible : 8 secondes');
  });

  it('pose le focus sur « Stop » dès « Partir », sans prendre une touche maintenue pour un appui', async () => {
    const montage = await auChrono();
    const stop = bouton(montage.racine, 'Stop');
    expect(document.activeElement).toBe(stop);
    const appui = (repeat: boolean): boolean =>
      stop.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', repeat, bubbles: true, cancelable: true }),
      );

    expect(appui(true)).toBe(false);
    expect(appui(false)).toBe(true);
  });

  it('cache le chrono après 3 secondes, puis plus rien ne bouge à l’écran', async () => {
    const montage = await auChrono();
    expect(texte(montage.racine, 'cadran')).toMatch(/^0,\d\d s$/);
    await montage.attendre(3_010);
    const cache = montage.racine.innerHTML;
    expect(texte(montage.racine, 'cadran')).toBe('Chrono caché');
    await montage.attendre(4_000);

    expect(montage.racine.innerHTML).toBe(cache);
  });

  it('finit au même moment que « Stop » soit touché ou non, sans son ni vibration', async () => {
    for (const stop of [null, 5_000, 8_000]) {
      TestBed.resetTestingModule();
      const montage = await auChrono();
      if (stop !== null) {
        await montage.attendre(stop);
        bouton(montage.racine, 'Stop').click();
        await montage.fixture.whenStable();
        expect(bouton(montage.racine, 'Stop').getAttribute('aria-disabled')).toBe('true');
        expect(document.activeElement).toBe(bouton(montage.racine, 'Stop'));
      }
      await montage.attendre(10_990 - (stop ?? 0));
      expect(present(montage.racine, 'cadran')).toBe(true);
      await montage.attendre(100);
      expect(present(montage.racine, 'cadran')).toBe(false);
      expect(titre(montage.racine)).toBe('À toi, Alice');
      expect(montage.sons).toEqual([]);
      expect(montage.vibrations).toEqual([]);
      const secret = await lireEtPasser(montage, 'Joueur suivant');
      expect(secret).toBe(stop === 8_000 ? '0 s' : '3 s');
      expect(montage.vibrations).toEqual([]);
      expect(titre(montage.racine)).toBe('Passe le téléphone à Bruno');
    }
  });

  it('recommence s’il est coupé avant « Stop »', async () => {
    const montage = await auChrono();
    await montage.attendre(4_000);
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    await montage.fixture.whenStable();
    vi.restoreAllMocks();

    expect(texte(montage.racine, 'essai-interrompu')).toContain('annulé');
    expect(bouton(montage.racine, 'Partir').disabled).toBe(false);
  });

  it('garde son écart s’il est coupé après « Stop »', async () => {
    const montage = await auChrono();
    await montage.attendre(8_500);
    bouton(montage.racine, 'Stop').click();
    montage.fixture.destroy();

    const { etape, ecarts } = enregistree(montage.stockage);
    expect(etape).toEqual({ phase: 'ecart', vu: false });
    expect(ecarts[0]).toBe(1);
  });
});

describe('les annonces', () => {
  it('notent l’écart que chacun réclame, se corrigent, puis se comparent', async () => {
    const montage = await monter(auxAnnonces());
    expect(titre(montage.racine)).toBe('Alice, quel écart est le tien ?');
    expect(textes(montage.racine, 'ecart-de-la-liste')).toEqual([
      '0,5 s 2 sur la liste',
      '1 s 1 sur la liste',
      '3 s 1 sur la liste',
    ]);
    await toucher(montage, /^3 s/);
    expect(titre(montage.racine)).toBe('Bruno, quel écart est le tien ?');
    await toucher(montage, 'Corriger la dernière annonce');
    for (const ecart of [/^0,5 s/, /^0,5 s/, /^0,5 s/, /^1 s/]) {
      await toucher(montage, ecart);
    }
    expect(titre(montage.racine)).toBe('Tout le monde a parlé');
    await toucher(montage, 'Comparer');

    expect(titre(montage.racine)).toBe('1 grain de sable');
    expect(texte(montage.racine, 'texte-bilan')).toContain('Quelqu’un ment');
    expect(textes(montage.racine, 'ligne-bilan')).toEqual([
      '0,5 s 2 sur la liste, 3 annoncés Alice, Bruno et Chloé',
      '1 s 1 sur la liste, 1 annoncé David',
      '3 s 1 sur la liste, personne ne l’avoue',
    ]);
    await toucher(montage, 'Manche suivante');
    expect(texte(montage.racine, 'manche')).toBe('Manche 2 sur 3');
  });

  it('n’en notent qu’une sur un double toucher', async () => {
    const montage = await monter(auxAnnonces());
    await montage.attendre();
    bouton(montage.racine, /^0,5 s/).click();
    await montage.attendre(200);
    bouton(montage.racine, /^0,5 s/).click();
    await montage.fixture.whenStable();

    expect(enregistree(montage.stockage).annonces).toEqual([1, null, null, null]);
  });

  /** Touche un bouton comme au clavier : il prend le focus, puis s'active. */
  async function toucherAuClavier(montage: Montage, libelle: string | RegExp): Promise<void> {
    await montage.attendre();
    const cible = bouton(montage.racine, libelle);
    cible.focus();
    cible.click();
    await montage.fixture.whenStable();
  }

  it('posent le focus sur « Comparer » après la dernière annonce', async () => {
    const montage = await monter(auxAnnonces());
    for (const ecart of [/^0,5 s/, /^0,5 s/, /^1 s/, /^3 s/]) {
      await toucherAuClavier(montage, ecart);
    }

    expect(titre(montage.racine)).toBe('Tout le monde a parlé');
    expect(document.activeElement).toBe(bouton(montage.racine, 'Comparer'));
  });

  it('posent le focus sur le premier écart quand la correction efface la seule annonce', async () => {
    const montage = await monter(auxAnnonces());
    await toucherAuClavier(montage, /^3 s/);
    await toucherAuClavier(montage, 'Corriger la dernière annonce');

    const [premier] = Array.from(
      montage.racine.querySelectorAll<HTMLButtonElement>('[data-testid="ecart-de-la-liste"]'),
    );
    expect(premier?.disabled).toBe(false);
    expect(document.activeElement).toBe(premier);
  });

  it('laissent le focus sur « Corriger » tant qu’il reste une annonce à corriger', async () => {
    const montage = await monter(auxAnnonces());
    await toucherAuClavier(montage, /^3 s/);
    await toucherAuClavier(montage, /^1 s/);
    await toucherAuClavier(montage, 'Corriger la dernière annonce');

    expect(document.activeElement).toBe(bouton(montage.racine, 'Corriger la dernière annonce'));
  });
});

describe('le vote et la fin', () => {
  it('dévoilent le saboteur une seule fois en musique, sans toucher au classement', async () => {
    const montage = await monter([2, 2, 1].reduce((s, suspect) => voter(s, suspect), auVote()));
    expect(titre(montage.racine)).toBe('Passe le téléphone à David');
    await toucher(montage, 'Bruno');
    expect(montage.sons).toEqual([]);
    await toucher(montage, 'Désigner Bruno');

    expect(titre(montage.racine)).toBe('Chloé s’échappe et gagne');
    expect(texte(montage.racine, 'texte-fin')).toBe(
      'Chloé sabotait la partie : 3 grains de sable posés, et 2 voix ne suffisent pas.',
    );
    expect(textes(montage.racine, 'joueur-devoile')[2]).toBe(
      'Chloé 2 voix 3 s (annoncé 0,5 s) · 3 s (annoncé 0,5 s) · 3 s (annoncé 0,5 s)',
    );
    expect(montage.sons).toEqual([sonDuMoment('elimination', true)]);
    expect(montage.vibrations).toEqual([motifDeVibration('revelation', true)]);
    expect(TestBed.inject(ScoresService).scores()).toEqual([]);
    expect(montage.stockage.lire(CLE_HISTORIQUE, HISTORIQUE_VIDE, estHistorique)).toEqual([]);
  });

  it('proposent de rejouer avec les mêmes joueurs', async () => {
    const montage = await monter([2, 2, 1, 2].reduce((s, suspect) => voter(s, suspect), auVote()));
    expect(titre(montage.racine)).toBe('La table gagne');
    await toucher(montage, 'Rejouer');

    expect(titre(montage.racine)).toBe('Passe le téléphone à Alice');
    expect(enregistree(montage.stockage).saboteur).toBe(0);
  });
});

describe('abandonner', () => {
  it('demande confirmation, puis oublie la partie', async () => {
    const montage = await monter(auPremierPassage());
    const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    await toucher(montage, 'Abandonner la partie');
    const dialogue = montage.racine.querySelector('dialog[open]');
    bouton(dialogue as HTMLElement, 'Abandonner la partie').click();
    await montage.fixture.whenStable();

    expect(naviguer).toHaveBeenCalledWith(['/']);
    expect(TestBed.inject(SessionGrainStore).enCours()).toBe(false);
  });
});
