import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ALEA } from '../../../../core/alea.token';
import { HORLOGE } from '../../../../core/horloge.token';
import { CLE_JOUEURS, CLE_JOUEURS_EN_PAUSE } from '../../../../core/joueurs/joueurs';
import {
  CLE_MODE_AFFICHAGE_MOT,
  lireModeAffichageMot,
  type ModeAffichageMot,
} from '../../../../core/preferences/affichage-mot';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { CLE_SESSION_DE_1_A_10 } from '../../session/cles';
import { THEMES_DE_1_A_10 } from '../../session/donnees';
import {
  demarrerSession,
  joueurSuivant,
  mancheSuivante,
  passerAuRangement,
  validerLOrdre,
  voirNumero,
} from '../../session/session';
import type { SessionDe1A10 } from '../../session/types';
import { estSessionDe1A10 } from '../../session/validation';
import { reglesDuJeu } from '../libelles';
import { SessionDe1A10Store } from '../session-de-1-a-10.store';
import { ConfigurationDe1A10Component } from './configuration-de-1-a-10.component';

const QUATRE_JOUEURS = ['Alice', 'Bruno', 'Chloé', 'David'];
const ONZE_JOUEURS = [
  ...QUATRE_JOUEURS,
  'Emma',
  'Fanny',
  'Gabin',
  'Hugo',
  'Inès',
  'Jules',
  'Katia',
];

interface Montage {
  readonly fixture: ComponentFixture<ConfigurationDe1A10Component>;
  readonly racine: HTMLElement;
  readonly stockage: Stockage;
}

interface Appareil {
  readonly enPause?: readonly string[];
  /** Réglage déjà mémorisé ; rien d'enregistré si absent. */
  readonly mode?: ModeAffichageMot;
  /** Partie déjà enregistrée sur l'appareil. */
  readonly session?: SessionDe1A10;
}

async function monter(
  prenoms: readonly string[] = QUATRE_JOUEURS,
  { enPause = [], mode, session }: Appareil = {},
): Promise<Montage> {
  const stockage = creerStockageEnMemoire();
  stockage.ecrire(CLE_JOUEURS, prenoms);
  stockage.ecrire(CLE_JOUEURS_EN_PAUSE, enPause);
  if (mode !== undefined) {
    stockage.ecrire(CLE_MODE_AFFICHAGE_MOT, mode);
  }
  if (session !== undefined) {
    stockage.ecrire(CLE_SESSION_DE_1_A_10, session);
  }
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'de-1-a-10/partie', children: [] }]),
      { provide: StockageService, useValue: stockage },
      { provide: ALEA, useValue: () => 0.5 },
      { provide: HORLOGE, useValue: () => 1_700_000_000_000 },
      SessionDe1A10Store,
    ],
  });
  const fixture = TestBed.createComponent(ConfigurationDe1A10Component);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return { fixture, racine: fixture.nativeElement as HTMLElement, stockage };
}

function element<T extends HTMLElement>(racine: HTMLElement, testId: string): T {
  const trouve = racine.querySelector<T>(`[data-testid="${testId}"]`);
  if (trouve === null) {
    throw new Error(`Élément ${testId} introuvable`);
  }
  return trouve;
}

const absent = (racine: HTMLElement, testId: string): boolean =>
  racine.querySelector(`[data-testid="${testId}"]`) === null;

const propre = (texte: string | null | undefined): string =>
  texte?.replace(/[ \t\r\n]+/g, ' ').trim() ?? '';

/** Le champ dont le libellé est exactement celui-ci. */
function champ(racine: HTMLElement, libelle: string): HTMLInputElement {
  const etiquette = Array.from(racine.querySelectorAll('label')).find(
    (candidat) => propre(candidat.textContent) === libelle,
  );
  const trouve = etiquette?.querySelector('input');
  if (trouve === null || trouve === undefined) {
    throw new Error(`Champ « ${libelle} » introuvable`);
  }
  return trouve;
}

function boutonLancer(racine: HTMLElement): HTMLButtonElement | undefined {
  return Array.from(racine.querySelectorAll('button')).find(
    (candidat) => propre(candidat.textContent) === 'Lancer la partie',
  );
}

function lien(racine: HTMLElement, libelle: string): HTMLAnchorElement | undefined {
  return Array.from(racine.querySelectorAll('a')).find(
    (candidat) => propre(candidat.textContent) === libelle,
  );
}

async function choisir(montage: Montage, libelle: string): Promise<void> {
  const radio = champ(montage.racine, libelle);
  radio.checked = true;
  radio.dispatchEvent(new Event('change', { bubbles: true }));
  await montage.fixture.whenStable();
}

function sessionEnregistree(stockage: Stockage): SessionDe1A10 | null {
  return stockage.lire<SessionDe1A10 | null>(
    CLE_SESSION_DE_1_A_10,
    null,
    (valeur): valeur is SessionDe1A10 | null => valeur === null || estSessionDe1A10(valeur),
  );
}

function partieEnCours(): SessionDe1A10 {
  return demarrerSession({ prenoms: QUATRE_JOUEURS, manches: 3 }, THEMES_DE_1_A_10, [], () => 0.5);
}

function partieFinie(): SessionDe1A10 {
  let session = partieEnCours();
  while (session.etape.phase !== 'fin') {
    while (session.etape.phase === 'lecture') {
      session = joueurSuivant(voirNumero(session));
    }
    session = mancheSuivante(
      validerLOrdre(passerAuRangement(session)),
      THEMES_DE_1_A_10,
      () => 0.5,
    );
  }
  return session;
}

describe('ConfigurationDe1A10Component', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  describe('règles du jeu', () => {
    it('affiche toutes les règles du jeu, dans l’ordre', async () => {
      const { racine } = await monter();
      const regles = element(racine, 'regles');

      expect(propre(regles.querySelector('summary')?.textContent)).toBe('Les règles du jeu');
      expect(Array.from(regles.querySelectorAll('li')).map((li) => propre(li.textContent))).toEqual(
        reglesDuJeu().map(propre),
      );
    });

    it('montre les règles sans qu’on ait à les déplier', async () => {
      const { racine } = await monter();

      expect(element<HTMLDetailsElement>(racine, 'regles').open).toBe(true);
    });

    it('affiche encore les règles quand il manque des joueurs', async () => {
      const { racine } = await monter(['Alice', 'Bruno']);

      expect(element(racine, 'regles').querySelectorAll('li')).toHaveLength(reglesDuJeu().length);
    });

    it('donne au réglage de lecture le nom que citent les règles', async () => {
      const { racine } = await monter();

      expect(propre(element(racine, 'reglage-lecture').querySelector('h2')?.textContent)).toBe(
        'Lecture du numéro',
      );
      expect(reglesDuJeu().join(' ')).toContain('«\u00a0Lecture du numéro\u00a0»');
    });
  });

  describe('nombre de manches', () => {
    it('propose 3 ou 5 manches, 3 par défaut', async () => {
      const { racine } = await monter();

      expect(champ(racine, '3 manches').checked).toBe(true);
      expect(champ(racine, '5 manches').checked).toBe(false);
    });

    it('lance la partie avec le nombre de manches choisi', async () => {
      const montage = await monter();

      await choisir(montage, '5 manches');
      boutonLancer(montage.racine)?.click();
      await montage.fixture.whenStable();

      expect(sessionEnregistree(montage.stockage)?.configuration.manches).toBe(5);
    });
  });

  describe('joueurs', () => {
    it('affiche la tablée des joueurs présents', async () => {
      const { racine } = await monter();

      expect(propre(element(racine, 'tablee').textContent)).toBe(
        '4 joueurs\u00a0: Alice, Bruno, Chloé et David',
      );
    });

    it('signale les joueurs en pause, qui ne jouent pas', async () => {
      const montage = await monter(['Alice', 'Bruno', 'Chloé', 'David', 'Emma'], {
        enPause: ['Bruno'],
      });

      expect(propre(element(montage.racine, 'tablee').textContent)).toBe(
        '4 joueurs\u00a0: Alice, Bruno (en pause), Chloé, David et Emma',
      );
      boutonLancer(montage.racine)?.click();
      await montage.fixture.whenStable();

      expect(sessionEnregistree(montage.stockage)?.configuration.prenoms).toEqual([
        'Alice',
        'Chloé',
        'David',
        'Emma',
      ]);
    });

    it('dit clairement qu’il manque des joueurs, et ne propose pas de lancer la partie', async () => {
      const { racine } = await monter(['Alice', 'Bruno']);

      expect(propre(element(racine, 'joueurs-manquants').textContent)).toContain(
        'Il faut au moins 3 joueurs pour jouer à De 1 à 10. Ajoute ceux qui manquent.',
      );
      expect(lien(racine, 'Ajouter des joueurs')).toBeDefined();
      expect(boutonLancer(racine)).toBeUndefined();
      expect(absent(racine, 'tablee')).toBe(true);
    });

    it('rappelle que les joueurs en pause ne comptent pas quand ils manquent à l’appel', async () => {
      const { racine } = await monter(['Alice', 'Bruno', 'Chloé'], { enPause: ['Chloé'] });

      expect(propre(element(racine, 'joueurs-manquants').textContent)).toContain(
        'Les joueurs en pause ne comptent pas. Fais-les reprendre depuis la liste des joueurs.',
      );
    });

    it('refuse de lancer la partie à plus de 10 joueurs présents, et dit quoi faire', async () => {
      const { racine } = await monter(ONZE_JOUEURS);

      expect(propre(racine.querySelector('[role="alert"]')?.textContent)).toBe(
        'De 1 à 10 se joue à 10 joueurs au plus\u00a0: mets des joueurs en pause depuis la liste des joueurs.',
      );
      expect(boutonLancer(racine)?.disabled).toBe(true);
    });

    it('accepte 10 joueurs présents quand le onzième est en pause', async () => {
      const { racine } = await monter(ONZE_JOUEURS, { enPause: ['Katia'] });

      expect(racine.querySelector('[role="alert"]')).toBeNull();
      expect(boutonLancer(racine)?.disabled).toBe(false);
    });
  });

  describe('lancement', () => {
    it('lance une partie à la première manche et ouvre l’écran de jeu', async () => {
      const montage = await monter();
      const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

      boutonLancer(montage.racine)?.click();
      await montage.fixture.whenStable();

      const session = sessionEnregistree(montage.stockage);
      expect(session?.configuration).toEqual({ prenoms: QUATRE_JOUEURS, manches: 3 });
      expect(session?.manche).toBe(1);
      expect(session?.etape).toEqual({ phase: 'lecture', joueur: 0, vu: false });
      expect(naviguer).toHaveBeenCalledWith(['/de-1-a-10/partie']);
    });

    it('prévient qu’une partie est en cours et propose de la reprendre', async () => {
      const { racine } = await monter(QUATRE_JOUEURS, { session: partieEnCours() });

      expect(propre(element(racine, 'partie-en-cours').textContent)).toContain(
        'Une partie est déjà en cours. En lancer une nouvelle la remplacera.',
      );
      expect(lien(racine, 'Reprendre la partie')?.getAttribute('href')).toBe('/de-1-a-10/partie');
    });

    it('ne parle pas de partie en cours quand il n’y en a pas', async () => {
      const { racine } = await monter();

      expect(absent(racine, 'partie-en-cours')).toBe(true);
    });

    it('ne propose pas de reprendre une partie terminée', async () => {
      const { racine } = await monter(QUATRE_JOUEURS, { session: partieFinie() });

      expect(absent(racine, 'partie-en-cours')).toBe(true);
      expect(lien(racine, 'Reprendre la partie')).toBeUndefined();
    });
  });

  describe('lecture du numéro', () => {
    it('propose de maintenir appuyé, par défaut, ou de toucher', async () => {
      const { racine } = await monter();

      expect(champ(racine, 'Maintenir appuyé').checked).toBe(true);
      expect(
        champ(
          racine,
          'Toucher pour afficher, toucher pour cacher Le numéro se cache tout seul après 10 secondes.',
        ).checked,
      ).toBe(false);
    });

    it('mémorise le choix, partagé avec l’affichage du mot de L’intrus', async () => {
      const montage = await monter();

      await choisir(
        montage,
        'Toucher pour afficher, toucher pour cacher Le numéro se cache tout seul après 10 secondes.',
      );

      expect(lireModeAffichageMot(montage.stockage)).toBe('toucher');
    });

    it('relit le réglage mémorisé', async () => {
      const { racine } = await monter(QUATRE_JOUEURS, { mode: 'toucher' });

      expect(champ(racine, 'Maintenir appuyé').checked).toBe(false);
    });
  });
});
