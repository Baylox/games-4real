import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HORLOGE } from '../../../../core/horloge.token';
import { CLE_JOUEURS, CLE_JOUEURS_EN_PAUSE } from '../../../../core/joueurs/joueurs';
import { CLE_SONS, lireSons } from '../../../../core/preferences/sons';
import { CLE_VIBRATIONS, lireVibrations } from '../../../../core/preferences/vibrations';
import { SonService } from '../../../../core/son/son.service';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { CLE_SESSION_BOMBE } from '../../session/cles';
import { THEMES_BOMBE } from '../../session/donnees';
import { demarrerSession } from '../../session/session';
import type { SessionBombe } from '../../session/types';
import { estSessionBombe } from '../../session/validation';
import { descriptionSons, reglesDuJeu } from '../libelles';
import { SessionBombeStore } from '../session-bombe.store';
import { ConfigurationBombeComponent } from './configuration-bombe.component';

const QUATRE_JOUEURS = ['Alice', 'Bruno', 'Chloé', 'David'];
const MAINTENANT = 1_700_000_000_000;

interface Montage {
  readonly fixture: ComponentFixture<ConfigurationBombeComponent>;
  readonly racine: HTMLElement;
  readonly stockage: Stockage;
}

interface Appareil {
  readonly enPause?: readonly string[];
  /** Réglage déjà mémorisé ; rien d'enregistré si absent. */
  readonly vibrations?: boolean;
  /** Faux pour un appareil qui ne sait pas vibrer (iPhone notamment). */
  readonly saitVibrer?: boolean;
  /** Réglage « Sons » déjà mémorisé ; rien d'enregistré si absent. */
  readonly sons?: boolean;
  /** Faux pour un appareil sans Web Audio. */
  readonly saitSonner?: boolean;
  /** Partie déjà enregistrée sur l'appareil. */
  readonly session?: SessionBombe;
}

async function monter(
  prenoms: readonly string[] = QUATRE_JOUEURS,
  { enPause = [], vibrations, saitVibrer = true, sons, saitSonner = true, session }: Appareil = {},
): Promise<Montage> {
  const stockage = creerStockageEnMemoire();
  stockage.ecrire(CLE_JOUEURS, prenoms);
  stockage.ecrire(CLE_JOUEURS_EN_PAUSE, enPause);
  if (vibrations !== undefined) {
    stockage.ecrire(CLE_VIBRATIONS, vibrations);
  }
  if (session !== undefined) {
    stockage.ecrire(CLE_SESSION_BOMBE, session);
  }
  if (sons !== undefined) {
    stockage.ecrire(CLE_SONS, sons);
  }
  const doublureSon: Pick<SonService, 'disponible' | 'jouer'> = {
    disponible: saitSonner,
    jouer: () => undefined,
  };
  const doublureVibration: Pick<VibrationService, 'disponible' | 'vibrer'> = {
    disponible: saitVibrer,
    vibrer: () => undefined,
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'la-bombe/partie', children: [] }]),
      { provide: StockageService, useValue: stockage },
      { provide: HORLOGE, useValue: () => MAINTENANT },
      { provide: VibrationService, useValue: doublureVibration },
      { provide: SonService, useValue: doublureSon },
      SessionBombeStore,
    ],
  });
  const fixture = TestBed.createComponent(ConfigurationBombeComponent);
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

function sessionEnregistree(stockage: Stockage): SessionBombe | null {
  return stockage.lire<SessionBombe | null>(
    CLE_SESSION_BOMBE,
    null,
    (valeur): valeur is SessionBombe | null => valeur === null || estSessionBombe(valeur),
  );
}

describe('ConfigurationBombeComponent', () => {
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
  });

  describe('nombre de manches', () => {
    it('propose 3, 5 ou 10 manches, 5 par défaut', async () => {
      const { racine } = await monter();

      expect(champ(racine, '3 manches').checked).toBe(false);
      expect(champ(racine, '5 manches').checked).toBe(true);
      expect(champ(racine, '10 manches').checked).toBe(false);
    });

    it('lance la partie avec le nombre de manches choisi', async () => {
      const montage = await monter();

      await choisir(montage, '10 manches');
      boutonLancer(montage.racine)?.click();
      await montage.fixture.whenStable();

      expect(sessionEnregistree(montage.stockage)?.configuration.manches).toBe(10);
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
        'Il faut au moins 3 joueurs pour jouer à La bombe. Ajoute ceux qui manquent.',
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

    it('ne parle pas de pause quand personne n’est en pause', async () => {
      const { racine } = await monter(['Alice', 'Bruno']);

      expect(element(racine, 'joueurs-manquants').textContent).not.toContain('en pause');
    });
  });

  describe('lancement', () => {
    it('lance une partie à la première manche et ouvre l’écran de jeu', async () => {
      const montage = await monter();
      const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

      boutonLancer(montage.racine)?.click();
      await montage.fixture.whenStable();

      const session = sessionEnregistree(montage.stockage);
      expect(session?.configuration).toEqual({ prenoms: QUATRE_JOUEURS, manches: 5 });
      expect(session?.manche).toBe(1);
      expect(session?.etape).toEqual({ phase: 'passage' });
      expect(session?.dernierGeste).toBe(MAINTENANT);
      expect(naviguer).toHaveBeenCalledWith(['/la-bombe/partie']);
    });

    it('prévient qu’une partie est en cours et propose de la reprendre', async () => {
      const session = demarrerSession(
        { prenoms: QUATRE_JOUEURS, manches: 3 },
        THEMES_BOMBE,
        [],
        () => 0.5,
        () => MAINTENANT,
      );
      const { racine } = await monter(QUATRE_JOUEURS, { session });

      expect(propre(element(racine, 'partie-en-cours').textContent)).toContain(
        'Une partie est déjà en cours. En lancer une nouvelle la remplacera.',
      );
      expect(lien(racine, 'Reprendre la partie')?.getAttribute('href')).toBe('/la-bombe/partie');
    });

    it('ne parle pas de partie en cours quand il n’y en a pas', async () => {
      const { racine } = await monter();

      expect(absent(racine, 'partie-en-cours')).toBe(true);
    });
  });

  describe('sons', () => {
    const caseSons = (racine: HTMLElement): HTMLInputElement => {
      const trouvee = element(racine, 'reglage-sons').querySelector('input');
      if (trouvee === null) {
        throw new Error('Case « Sons » introuvable');
      }
      return trouvee;
    };

    it('propose le réglage « Sons », activé par défaut, et dit ce qu’on entend', async () => {
      const { racine } = await monter();
      const reglage = element(racine, 'reglage-sons');

      expect(caseSons(racine).checked).toBe(true);
      expect(reglage.textContent).toContain('Sons');
      expect(propre(reglage.textContent)).toContain(propre(descriptionSons()));
    });

    it('place le réglage « Sons » à côté du réglage « Vibrations »', async () => {
      const { racine } = await monter();

      expect(element(racine, 'reglage-sons').parentElement).toBe(
        element(racine, 'reglage-vibrations').parentElement,
      );
    });

    it('mémorise le réglage quand on le coupe, puis quand on le remet', async () => {
      const montage = await monter();

      for (const actifs of [false, true]) {
        const case_ = caseSons(montage.racine);
        case_.checked = actifs;
        case_.dispatchEvent(new Event('change', { bubbles: true }));
        await montage.fixture.whenStable();

        expect(lireSons(montage.stockage)).toBe(actifs);
        expect(caseSons(montage.racine).checked).toBe(actifs);
      }
    });

    it('relit le réglage mémorisé', async () => {
      const { racine } = await monter(QUATRE_JOUEURS, { sons: false });

      expect(caseSons(racine).checked).toBe(false);
    });

    it('ne touche pas au réglage « Vibrations » quand on coupe les sons', async () => {
      const montage = await monter();
      const case_ = caseSons(montage.racine);

      case_.checked = false;
      case_.dispatchEvent(new Event('change', { bubbles: true }));
      await montage.fixture.whenStable();

      expect(lireVibrations(montage.stockage)).toBe(true);
    });

    it('ne propose pas le réglage sur un appareil sans Web Audio', async () => {
      const { racine } = await monter(QUATRE_JOUEURS, { saitSonner: false });

      expect(absent(racine, 'reglage-sons')).toBe(true);
      expect(absent(racine, 'reglage-vibrations')).toBe(false);
    });

    it('propose encore les sons sur un appareil qui ne sait pas vibrer', async () => {
      const { racine } = await monter(QUATRE_JOUEURS, { saitVibrer: false });

      expect(absent(racine, 'reglage-vibrations')).toBe(true);
      expect(caseSons(racine).checked).toBe(true);
    });

    it('ne montre pas la section « Le téléphone » quand l’appareil ne sait ni sonner ni vibrer', async () => {
      const { racine } = await monter(QUATRE_JOUEURS, { saitSonner: false, saitVibrer: false });

      const titres = Array.from(racine.querySelectorAll('h2')).map((h2) => h2.textContent?.trim());
      expect(titres).toEqual(['Les joueurs', 'Le nombre de manches']);
    });
  });

  describe('vibrations', () => {
    it('propose le réglage « Vibrations », activé par défaut, et dit quand le téléphone vibre', async () => {
      const { racine } = await monter();
      const reglage = element(racine, 'reglage-vibrations');

      expect(reglage.querySelector<HTMLInputElement>('input')?.checked).toBe(true);
      expect(reglage.textContent).toContain('Vibrations');
      expect(reglage.textContent).toContain('Le téléphone vibre quand la bombe explose.');
    });

    it('mémorise le réglage quand on le coupe', async () => {
      const montage = await monter();
      const case_ = element(montage.racine, 'reglage-vibrations').querySelector('input');

      case_!.checked = false;
      case_!.dispatchEvent(new Event('change', { bubbles: true }));
      await montage.fixture.whenStable();

      expect(lireVibrations(montage.stockage)).toBe(false);
    });

    it('relit le réglage mémorisé', async () => {
      const { racine } = await monter(QUATRE_JOUEURS, { vibrations: false });

      expect(
        element(racine, 'reglage-vibrations').querySelector<HTMLInputElement>('input')?.checked,
      ).toBe(false);
    });

    it('ne propose pas le réglage sur un appareil qui ne sait pas vibrer', async () => {
      const { racine } = await monter(QUATRE_JOUEURS, { saitVibrer: false });

      expect(absent(racine, 'reglage-vibrations')).toBe(true);
    });
  });
});
