import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { lireDernierJeu } from '../../../../core/dernier-jeu/dernier-jeu';
import { HORLOGE } from '../../../../core/horloge.token';
import { CLE_JOUEURS, CLE_JOUEURS_EN_PAUSE } from '../../../../core/joueurs/joueurs';
import { CLE_SONS, lireSons } from '../../../../core/preferences/sons';
import { CLE_VIBRATIONS, lireVibrations } from '../../../../core/preferences/vibrations';
import { SonService } from '../../../../core/son/son.service';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import {
  CLE_FAMILLES_ECARTEES_BOMBE,
  CLE_REGLAGES_BOMBE,
  CLE_SESSION_BOMBE,
  CLE_THEMES_FAMILLE_BOMBE,
} from '../../session/cles';
import { FAMILLES_BOMBE, THEMES_BOMBE } from '../../session/donnees';
import { enregistrerFamillesCochees, lireFamillesCochees } from '../../session/familles-choisies';
import { lireReglages } from '../../session/reglages';
import { demarrerSession } from '../../session/session';
import type { SessionBombe } from '../../session/types';
import { estSessionBombe } from '../../session/validation';
import {
  aideDemiTour,
  aideDerniereMancheExplosive,
  descriptionSons,
  reglesDuJeu,
} from '../libelles';
import { SessionBombeStore } from '../session-bombe.store';
import { ThemesFamilleService } from '../themes-famille.service';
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
  /** Familles de thèmes déjà cochées sur l'appareil ; toutes si absent. */
  readonly familles?: readonly string[];
  /** Familles écartées telles qu'un appareil les a enregistrées, écrites sans conversion. */
  readonly famillesEcarteesBrutes?: readonly string[];
  /** Réglages retenus de la partie précédente ; rien d'enregistré si absent. */
  readonly reglages?: unknown;
  /** Thèmes de la famille déjà écrits, tels qu'enregistrés ; rien d'enregistré si absent. */
  readonly themesFamille?: unknown;
}

async function monter(
  prenoms: readonly string[] = QUATRE_JOUEURS,
  {
    enPause = [],
    vibrations,
    saitVibrer = true,
    sons,
    saitSonner = true,
    session,
    familles,
    famillesEcarteesBrutes,
    reglages,
    themesFamille,
  }: Appareil = {},
): Promise<Montage> {
  const stockage = creerStockageEnMemoire();
  if (familles !== undefined) {
    enregistrerFamillesCochees(stockage, familles);
  }
  if (famillesEcarteesBrutes !== undefined) {
    stockage.ecrire(CLE_FAMILLES_ECARTEES_BOMBE, famillesEcarteesBrutes);
  }
  if (reglages !== undefined) {
    stockage.ecrire(CLE_REGLAGES_BOMBE, reglages);
  }
  if (themesFamille !== undefined) {
    stockage.ecrire(CLE_THEMES_FAMILLE_BOMBE, themesFamille);
  }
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
      expect(
        Array.from(regles.querySelectorAll('[data-testid="regle"]')).map((li) =>
          propre(li.textContent),
        ),
      ).toEqual(reglesDuJeu().etapes.map(propre));
    });

    it('replie les règles à l’arrivée, pour ne pas envahir l’écran', async () => {
      const { racine } = await monter();

      expect(element<HTMLDetailsElement>(racine, 'regles').open).toBe(false);
    });

    it('affiche encore les règles quand il manque des joueurs', async () => {
      const { racine } = await monter(['Alice', 'Bruno']);

      expect(element(racine, 'regles').querySelectorAll('[data-testid="regle"]')).toHaveLength(
        reglesDuJeu().etapes.length,
      );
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

    it('reprend le nombre de manches de la partie précédente', async () => {
      const { racine } = await monter(QUATRE_JOUEURS, { reglages: { manches: 10 } });

      expect(champ(racine, '10 manches').checked).toBe(true);
      expect(champ(racine, '5 manches').checked).toBe(false);
    });

    it('retombe sur 5 manches devant un réglage retenu illisible', async () => {
      const { racine } = await monter(QUATRE_JOUEURS, { reglages: { manches: 7 } });

      expect(champ(racine, '5 manches').checked).toBe(true);
    });

    it('retient les manches choisies et La bombe comme dernier jeu, au lancement', async () => {
      const montage = await monter();
      await choisir(montage, '3 manches');
      expect(lireDernierJeu(montage.stockage)).toBeNull();

      boutonLancer(montage.racine)?.click();
      await montage.fixture.whenStable();

      expect(lireReglages(montage.stockage)).toEqual({
        manches: 3,
        meche: 'normale',
        derniereMancheExplosive: false,
        demiTour: false,
      });
      expect(lireDernierJeu(montage.stockage)).toBe('la-bombe');
    });
  });

  describe('mèche', () => {
    it('propose la mèche normale, cochée par défaut, ou la courte', async () => {
      const { racine } = await monter();

      const titres = Array.from(racine.querySelectorAll('h2')).map((h2) => propre(h2.textContent));
      expect(titres).toContain('La mèche');
      expect(champ(racine, 'Normale').checked).toBe(true);
      expect(champ(racine, 'Courte').checked).toBe(false);
      expect(propre(element(racine, 'aide-manches').textContent)).toBe(
        'Une manche dure de 20 à 60 secondes, le temps que la mèche brûle.',
      );
    });

    it('dit ce que dure une manche avec la mèche courte, dès qu’on la choisit', async () => {
      const montage = await monter();

      await choisir(montage, 'Courte');

      expect(propre(element(montage.racine, 'aide-manches').textContent)).toBe(
        'Une manche dure de 10 à 30 secondes, le temps que la mèche brûle.',
      );
    });

    it('lance une partie avec la mèche courte, et la retient pour la suivante', async () => {
      const montage = await monter();

      await choisir(montage, 'Courte');
      boutonLancer(montage.racine)?.click();
      await montage.fixture.whenStable();

      expect(sessionEnregistree(montage.stockage)?.configuration.meche).toBe('courte');
      expect(lireReglages(montage.stockage)).toEqual({
        manches: 5,
        meche: 'courte',
        derniereMancheExplosive: false,
        demiTour: false,
      });
    });

    it('reprend la mèche de la partie précédente', async () => {
      const { racine } = await monter(QUATRE_JOUEURS, {
        reglages: { manches: 3, meche: 'courte' },
      });

      expect(champ(racine, 'Courte').checked).toBe(true);
      expect(champ(racine, 'Normale').checked).toBe(false);
    });

    it('retombe sur la mèche normale devant un réglage retenu illisible', async () => {
      const { racine } = await monter(QUATRE_JOUEURS, {
        reglages: { manches: 3, meche: 'longue' },
      });

      expect(champ(racine, 'Normale').checked).toBe(true);
      expect(champ(racine, '3 manches').checked).toBe(true);
    });
  });

  describe('dernière manche explosive', () => {
    const caseOption = (racine: HTMLElement): HTMLInputElement => {
      const trouve = element(racine, 'option-derniere-manche-explosive').querySelector('input');
      if (trouve === null) {
        throw new Error('Case « Dernière manche explosive » introuvable');
      }
      return trouve;
    };

    async function cocher(montage: Montage, coche: boolean): Promise<void> {
      const option = caseOption(montage.racine);
      option.checked = coche;
      option.dispatchEvent(new Event('change', { bubbles: true }));
      await montage.fixture.whenStable();
    }

    it('propose l’option décochée par défaut, avec son aide sous la case', async () => {
      const { racine } = await monter();
      const option = element(racine, 'option-derniere-manche-explosive');

      expect(caseOption(racine).type).toBe('checkbox');
      expect(caseOption(racine).checked).toBe(false);
      expect(propre(option.textContent)).toContain('Dernière manche explosive');
      expect(propre(element(racine, 'aide-derniere-manche-explosive').textContent)).toBe(
        aideDerniereMancheExplosive(),
      );
      expect(aideDerniereMancheExplosive()).toBe(
        'La dernière manche rapporte 2 points à chaque joueur épargné au lieu de 1.',
      );
    });

    it('lance la partie avec l’option cochée, et la retient pour la suivante', async () => {
      const montage = await monter();

      await cocher(montage, true);
      boutonLancer(montage.racine)?.click();
      await montage.fixture.whenStable();

      expect(sessionEnregistree(montage.stockage)?.configuration.derniereMancheExplosive).toBe(
        true,
      );
      expect(lireReglages(montage.stockage).derniereMancheExplosive).toBe(true);
    });

    it('lance la partie sans l’option quand on la décoche', async () => {
      const montage = await monter(QUATRE_JOUEURS, {
        reglages: { manches: 3, derniereMancheExplosive: true },
      });

      await cocher(montage, false);
      boutonLancer(montage.racine)?.click();
      await montage.fixture.whenStable();

      expect(sessionEnregistree(montage.stockage)?.configuration.derniereMancheExplosive).toBe(
        false,
      );
    });

    it('reprend l’option de la partie précédente', async () => {
      const { racine } = await monter(QUATRE_JOUEURS, {
        reglages: { manches: 3, derniereMancheExplosive: true },
      });

      expect(caseOption(racine).checked).toBe(true);
    });

    it('la laisse décochée devant un réglage retenu d’avant l’option ou illisible', async () => {
      for (const reglages of [{ manches: 3 }, { manches: 3, derniereMancheExplosive: 'oui' }]) {
        const { racine } = await monter(QUATRE_JOUEURS, { reglages });

        expect(caseOption(racine).checked).toBe(false);
        TestBed.resetTestingModule();
      }
    });
  });

  describe('demi-tour', () => {
    const caseOption = (racine: HTMLElement): HTMLInputElement => {
      const trouve = element(racine, 'option-demi-tour').querySelector('input');
      if (trouve === null) {
        throw new Error('Case « Demi-tour » introuvable');
      }
      return trouve;
    };

    async function cocher(montage: Montage, coche: boolean): Promise<void> {
      const option = caseOption(montage.racine);
      option.checked = coche;
      option.dispatchEvent(new Event('change', { bubbles: true }));
      await montage.fixture.whenStable();
    }

    it('propose l’option décochée par défaut, avec son aide sous la case', async () => {
      const { racine } = await monter();
      const option = element(racine, 'option-demi-tour');

      expect(caseOption(racine).type).toBe('checkbox');
      expect(caseOption(racine).checked).toBe(false);
      expect(propre(option.textContent)).toContain('Demi-tour');
      expect(caseOption(racine).getAttribute('aria-describedby')).toBe('aide-demi-tour');
      expect(propre(element(racine, 'aide-demi-tour').textContent)).toBe(aideDemiTour());
    });

    it('lance la partie avec l’option cochée, et la retient pour la suivante', async () => {
      const montage = await monter();

      await cocher(montage, true);
      boutonLancer(montage.racine)?.click();
      await montage.fixture.whenStable();

      expect(sessionEnregistree(montage.stockage)?.configuration.demiTour).toBe(true);
      expect(lireReglages(montage.stockage).demiTour).toBe(true);
    });

    it('lance la partie sans l’option quand on la décoche', async () => {
      const montage = await monter(QUATRE_JOUEURS, {
        reglages: { manches: 3, demiTour: true },
      });

      await cocher(montage, false);
      boutonLancer(montage.racine)?.click();
      await montage.fixture.whenStable();

      expect(sessionEnregistree(montage.stockage)?.configuration.demiTour).toBe(false);
    });

    it('reprend l’option de la partie précédente', async () => {
      const { racine } = await monter(QUATRE_JOUEURS, {
        reglages: { manches: 3, demiTour: true },
      });

      expect(caseOption(racine).checked).toBe(true);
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
      expect(session?.configuration).toEqual({
        prenoms: QUATRE_JOUEURS,
        manches: 5,
        meche: 'normale',
        derniereMancheExplosive: false,
        demiTour: false,
        familles: FAMILLES_BOMBE.map((famille) => famille.id).filter(
          (id) => id !== 'jeux-de-lettres',
        ),
      });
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

  describe('familles de thèmes', () => {
    const TOUTES = FAMILLES_BOMBE.map((famille) => famille.id);
    const SOUVENIRS = FAMILLES_BOMBE.find((famille) => famille.id === 'souvenirs')?.themes ?? [];

    async function ouvrirLeVolet(montage: Montage): Promise<HTMLDetailsElement> {
      const volet = element<HTMLDetailsElement>(montage.racine, 'volet-themes');
      volet.open = true;
      await montage.fixture.whenStable();
      return volet;
    }

    async function basculer(montage: Montage, nom: string): Promise<void> {
      champ(montage.racine, nom).click();
      await montage.fixture.whenStable();
    }

    function boutonTout(racine: HTMLElement): HTMLButtonElement {
      const trouve = element(racine, 'volet-themes').querySelector<HTMLButtonElement>(
        '[data-testid="tout-cocher"]',
      );
      if (trouve === null) {
        throw new Error('Bouton « Tout cocher » introuvable');
      }
      return trouve;
    }

    it('range les familles dans un volet replié qui résume le choix', async () => {
      const { racine } = await monter();
      const volet = element<HTMLDetailsElement>(racine, 'volet-themes');

      expect(volet.open).toBe(false);
      expect(propre(volet.querySelector('summary')?.textContent)).toBe(
        `Les thèmes ${TOUTES.length - 1} familles`,
      );
    });

    it('propose chaque famille à cocher, toutes cochées par défaut sauf « Jeux de lettres », sans « Pour les petits »', async () => {
      const montage = await monter();
      await ouvrirLeVolet(montage);

      for (const famille of FAMILLES_BOMBE) {
        expect(champ(montage.racine, famille.nom).checked, famille.nom).toBe(
          famille.id !== 'jeux-de-lettres',
        );
      }
      expect(propre(element(montage.racine, 'volet-themes').textContent)).not.toContain('petits');
      expect(propre(boutonTout(montage.racine).textContent)).toBe('Tout cocher');
    });

    it('résume et mémorise le choix quand on décoche une famille', async () => {
      const montage = await monter(QUATRE_JOUEURS, { familles: TOUTES });
      await ouvrirLeVolet(montage);

      await basculer(montage, 'Voyages');

      expect(propre(element(montage.racine, 'resume-themes').textContent)).toBe(
        `${TOUTES.length - 1} familles`,
      );
      expect(lireFamillesCochees(montage.stockage)).toEqual(
        TOUTES.filter((id) => id !== 'voyages'),
      );
      expect(propre(boutonTout(montage.racine).textContent)).toBe('Tout cocher');
    });

    it('relit le choix mémorisé sur l’appareil', async () => {
      const montage = await monter(QUATRE_JOUEURS, { familles: ['souvenirs'] });
      await ouvrirLeVolet(montage);

      expect(propre(element(montage.racine, 'resume-themes').textContent)).toBe('Souvenirs');
      expect(champ(montage.racine, 'Souvenirs').checked).toBe(true);
      expect(champ(montage.racine, 'À table').checked).toBe(false);
    });

    it('décoche tout puis recoche tout', async () => {
      const montage = await monter(QUATRE_JOUEURS, { familles: TOUTES });
      await ouvrirLeVolet(montage);

      boutonTout(montage.racine).click();
      await montage.fixture.whenStable();
      expect(FAMILLES_BOMBE.every((f) => !champ(montage.racine, f.nom).checked)).toBe(true);
      expect(lireFamillesCochees(montage.stockage)).toEqual([]);

      boutonTout(montage.racine).click();
      await montage.fixture.whenStable();
      expect(FAMILLES_BOMBE.every((f) => champ(montage.racine, f.nom).checked)).toBe(true);
      expect(lireFamillesCochees(montage.stockage)).toEqual(TOUTES);
    });

    it('ne lance pas la partie sans aucune famille cochée, et dit pourquoi', async () => {
      const montage = await monter(QUATRE_JOUEURS, { familles: [] });

      const resume = element(montage.racine, 'resume-themes');
      expect(propre(resume.textContent)).toBe('Aucune famille');
      expect(resume.getAttribute('data-etat')).toBe('erreur');
      expect(propre(montage.racine.querySelector('[role="alert"]')?.textContent)).toBe(
        'Coche au moins une famille de thèmes pour lancer la partie.',
      );
      expect(boutonLancer(montage.racine)?.disabled).toBe(true);

      boutonLancer(montage.racine)?.click();
      await montage.fixture.whenStable();
      expect(sessionEnregistree(montage.stockage)).toBeNull();
    });

    it('lance la partie avec la seule famille « Souvenirs » et tire un de ses thèmes', async () => {
      const montage = await monter(QUATRE_JOUEURS, { familles: TOUTES });
      await ouvrirLeVolet(montage);
      boutonTout(montage.racine).click();
      await montage.fixture.whenStable();
      await basculer(montage, 'Souvenirs');

      boutonLancer(montage.racine)?.click();
      await montage.fixture.whenStable();

      const session = sessionEnregistree(montage.stockage);
      expect(session?.configuration.familles).toEqual(['souvenirs']);
      expect(SOUVENIRS).toContain(session?.theme);
    });

    it('coche toutes les familles sur un appareil qui ne gardait que « Pour les petits »', async () => {
      // Ce que l'appareil enregistrait alors : toutes les autres familles, décochées.
      const montage = await monter(QUATRE_JOUEURS, {
        famillesEcarteesBrutes: [
          'a-la-maison',
          'nature-et-animaux',
          'a-table',
          'fetes-et-noel',
          'loisirs-et-culture',
          'voyages',
          'jeux-de-lettres',
        ],
      });

      expect(propre(element(montage.racine, 'resume-themes').textContent)).toBe(
        'Toutes les familles',
      );
      expect(boutonLancer(montage.racine)?.disabled).toBe(false);
    });
  });

  describe('thèmes de la famille', () => {
    const NOM = 'Thèmes de la famille';
    const MANIE = 'Une manie de tonton Gérard';
    const TOUTES = FAMILLES_BOMBE.map((famille) => famille.id);

    async function ouvrirLeVolet(montage: Montage): Promise<void> {
      element<HTMLDetailsElement>(montage.racine, 'volet-themes').open = true;
      await montage.fixture.whenStable();
    }

    const resume = (montage: Montage): string =>
      propre(element(montage.racine, 'resume-themes').textContent);

    const familleAffichee = (montage: Montage): boolean =>
      Array.from(montage.racine.querySelectorAll('label')).some(
        (etiquette) => propre(etiquette.textContent) === NOM,
      );

    it('propose le lien vers l’écran qui gère les thèmes, même sans thème écrit', async () => {
      const montage = await monter();
      await ouvrirLeVolet(montage);

      const lienThemes = element<HTMLAnchorElement>(montage.racine, 'lien-themes-famille');
      expect(propre(lienThemes.textContent)).toBe(NOM);
      expect(lienThemes.getAttribute('href')).toBe('/la-bombe/themes-de-la-famille');
      expect(lien(montage.racine, NOM)).toBe(lienThemes);
    });

    it('ne propose pas la famille tant qu’aucun thème n’est écrit', async () => {
      const montage = await monter(QUATRE_JOUEURS, { themesFamille: [] });
      await ouvrirLeVolet(montage);

      expect(familleAffichee(montage)).toBe(false);
      expect(resume(montage)).toBe(`${TOUTES.length - 1} familles`);
    });

    it('ignore des thèmes enregistrés abîmés', async () => {
      const montage = await monter(QUATRE_JOUEURS, { themesFamille: 'pas une liste' });
      await ouvrirLeVolet(montage);

      expect(familleAffichee(montage)).toBe(false);
    });

    it('propose la famille décochée dès qu’elle a un thème', async () => {
      const montage = await monter(QUATRE_JOUEURS, { themesFamille: [MANIE] });
      await ouvrirLeVolet(montage);

      expect(champ(montage.racine, NOM).checked).toBe(false);
      // « Jeux de lettres » reste décochée par défaut, la famille aussi.
      expect(resume(montage)).toBe(`${TOUTES.length - 1} familles`);
      expect(propre(element(montage.racine, 'tout-cocher').textContent)).toBe('Tout cocher');
    });

    it('la fait apparaître, décochée, quand un thème s’ajoute pendant que l’écran est monté', async () => {
      const montage = await monter();
      await ouvrirLeVolet(montage);
      expect(familleAffichee(montage)).toBe(false);

      expect(TestBed.inject(ThemesFamilleService).ajouter(MANIE)).toBeNull();
      await montage.fixture.whenStable();

      expect(champ(montage.racine, NOM).checked).toBe(false);
    });

    it('se coche, s’enregistre et compte dans le résumé', async () => {
      const montage = await monter(QUATRE_JOUEURS, { themesFamille: [MANIE], familles: [] });
      await ouvrirLeVolet(montage);

      champ(montage.racine, NOM).click();
      await montage.fixture.whenStable();

      expect(resume(montage)).toBe(NOM);
      expect(lireFamillesCochees(montage.stockage)).toEqual(['themes-de-la-famille']);
    });

    it('la coche aussi avec « Tout cocher » : toutes les familles', async () => {
      const montage = await monter(QUATRE_JOUEURS, { themesFamille: [MANIE] });
      await ouvrirLeVolet(montage);

      element<HTMLButtonElement>(montage.racine, 'tout-cocher').click();
      await montage.fixture.whenStable();

      expect(champ(montage.racine, NOM).checked).toBe(true);
      expect(resume(montage)).toBe('Toutes les familles');
      expect(lireFamillesCochees(montage.stockage)).toEqual(['themes-de-la-famille', ...TOUTES]);
    });

    it('lance une partie dont le thème est un thème de la famille quand elle est seule cochée', async () => {
      const montage = await monter(QUATRE_JOUEURS, {
        themesFamille: [MANIE, 'Les cadeaux ratés'],
        familles: ['themes-de-la-famille'],
      });
      vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

      boutonLancer(montage.racine)?.click();
      await montage.fixture.whenStable();

      const session = sessionEnregistree(montage.stockage);
      expect(session?.configuration.familles).toEqual(['themes-de-la-famille']);
      expect([MANIE, 'Les cadeaux ratés']).toContain(session?.theme);
    });

    it('refuse de lancer quand seule cette famille était cochée puis vidée', async () => {
      const montage = await monter(QUATRE_JOUEURS, {
        themesFamille: [],
        familles: ['themes-de-la-famille'],
      });

      expect(resume(montage)).toBe('Aucune famille');
      expect(boutonLancer(montage.racine)?.disabled).toBe(true);
      boutonLancer(montage.racine)?.click();
      await montage.fixture.whenStable();
      expect(sessionEnregistree(montage.stockage)).toBeNull();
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
      expect(titres).toEqual([
        'Les joueurs',
        'Le nombre de manches',
        'La mèche',
        'Les variantes',
        'Les thèmes',
      ]);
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
