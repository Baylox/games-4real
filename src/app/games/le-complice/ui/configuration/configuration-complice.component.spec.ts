import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { lireDernierJeu } from '../../../../core/dernier-jeu/dernier-jeu';
import { CLE_JOUEURS, CLE_JOUEURS_EN_PAUSE } from '../../../../core/joueurs/joueurs';
import { lireSons } from '../../../../core/preferences/sons';
import { SonService } from '../../../../core/son/son.service';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import {
  CLE_FAMILLES_ECARTEES_COMPLICE,
  CLE_REGLAGES_COMPLICE,
  CLE_SESSION_COMPLICE,
} from '../../session/cles';
import { FAMILLES_COMPLICE, QUESTIONS_COMPLICE } from '../../session/donnees';
import { enregistrerFamillesCochees, lireFamillesCochees } from '../../session/familles-choisies';
import { lireReglages } from '../../session/reglages';
import { demarrerSession } from '../../session/session';
import type { SessionComplice } from '../../session/types';
import { estSessionComplice } from '../../session/validation';
import {
  aideCompliceDemasqueRuine,
  descriptionSons,
  descriptionVibrations,
  exempleDeManche,
  reglesDuJeu,
} from '../libelles';
import { SessionCompliceStore } from '../session-complice.store';
import { ConfigurationCompliceComponent } from './configuration-complice.component';

const QUATRE_JOUEURS = ['Alice', 'Bruno', 'Chloé', 'David'];

interface Montage {
  readonly fixture: ComponentFixture<ConfigurationCompliceComponent>;
  readonly racine: HTMLElement;
  readonly stockage: Stockage;
}

interface Appareil {
  readonly enPause?: readonly string[];
  readonly session?: SessionComplice;
  readonly saitSonner?: boolean;
  readonly saitVibrer?: boolean;
  /** Familles de questions déjà cochées sur l'appareil ; toutes si absent. */
  readonly familles?: readonly string[];
  /** Familles écartées telles qu'une ancienne version les a enregistrées. */
  readonly famillesEcartees?: unknown;
  /** Réglages retenus de la partie précédente ; rien d'enregistré si absent. */
  readonly reglages?: unknown;
}

async function monter(
  prenoms: readonly string[] = QUATRE_JOUEURS,
  {
    enPause = [],
    session,
    saitSonner = true,
    saitVibrer = true,
    familles,
    famillesEcartees,
    reglages,
  }: Appareil = {},
): Promise<Montage> {
  const stockage = creerStockageEnMemoire();
  stockage.ecrire(CLE_JOUEURS, prenoms);
  stockage.ecrire(CLE_JOUEURS_EN_PAUSE, enPause);
  if (reglages !== undefined) {
    stockage.ecrire(CLE_REGLAGES_COMPLICE, reglages);
  }
  if (session !== undefined) {
    stockage.ecrire(CLE_SESSION_COMPLICE, session);
  }
  if (familles !== undefined) {
    enregistrerFamillesCochees(stockage, familles);
  }
  if (famillesEcartees !== undefined) {
    stockage.ecrire(CLE_FAMILLES_ECARTEES_COMPLICE, famillesEcartees);
  }
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'le-complice/partie', children: [] }]),
      { provide: StockageService, useValue: stockage },
      { provide: SonService, useValue: { disponible: saitSonner, jouer: () => undefined } },
      { provide: VibrationService, useValue: { disponible: saitVibrer, vibrer: () => undefined } },
      SessionCompliceStore,
    ],
  });
  const fixture = TestBed.createComponent(ConfigurationCompliceComponent);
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

function sessionEnregistree(stockage: Stockage): SessionComplice | null {
  return stockage.lire<SessionComplice | null>(
    CLE_SESSION_COMPLICE,
    null,
    (valeur): valeur is SessionComplice | null => valeur === null || estSessionComplice(valeur),
  );
}

describe('ConfigurationCompliceComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  describe('règles du jeu', () => {
    it('range toutes les règles, dans l’ordre, dans un volet replié à l’arrivée', async () => {
      const { racine } = await monter();
      const regles = element<HTMLDetailsElement>(racine, 'regles');

      expect(regles.open).toBe(false);
      expect(propre(regles.querySelector('summary')?.textContent)).toBe('Les règles du jeu');
      expect(
        Array.from(regles.querySelectorAll('[data-testid="regle"]')).map((li) =>
          propre(li.textContent),
        ),
      ).toEqual(reglesDuJeu().map(propre));
    });

    it('raconte une manche en exemple, sous les règles', async () => {
      const { racine } = await monter();
      const exemple = element(racine, 'exemple');
      const attendu = exempleDeManche();

      expect(element(racine, 'regles').contains(exemple)).toBe(true);
      expect(propre(exemple.querySelector('p')?.textContent)).toBe(
        `Une manche, en exemple : ${attendu.intro}`,
      );
      expect(
        Array.from(exemple.querySelectorAll('li')).map((li) => propre(li.textContent)),
      ).toEqual(attendu.etapes.map(propre));
    });

    it('affiche encore les règles quand il manque des joueurs', async () => {
      const { racine } = await monter(['Alice', 'Bruno', 'Chloé']);

      expect(element(racine, 'regles').querySelectorAll('[data-testid="regle"]')).toHaveLength(
        reglesDuJeu().length,
      );
    });
  });

  describe('nombre de manches', () => {
    it('propose 3 ou 5 manches, 3 par défaut, et lance la partie avec le nombre choisi', async () => {
      const montage = await monter();

      expect(champ(montage.racine, '3 manches').checked).toBe(true);
      expect(champ(montage.racine, '5 manches').checked).toBe(false);

      const cinq = champ(montage.racine, '5 manches');
      cinq.checked = true;
      cinq.dispatchEvent(new Event('change', { bubbles: true }));
      await montage.fixture.whenStable();
      boutonLancer(montage.racine)?.click();
      await montage.fixture.whenStable();

      expect(sessionEnregistree(montage.stockage)?.configuration.manches).toBe(5);
    });
  });

  describe('joueurs', () => {
    it('affiche la tablée et ne fait jouer que les joueurs présents', async () => {
      const montage = await monter([...QUATRE_JOUEURS, 'Emma'], { enPause: ['Bruno'] });

      expect(propre(element(montage.racine, 'tablee').textContent)).toBe(
        '4 joueurs : Alice, Bruno (en pause), Chloé, David et Emma',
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

    it('dit clairement qu’il faut 4 joueurs, et ne propose pas de lancer la partie', async () => {
      const { racine } = await monter(['Alice', 'Bruno', 'Chloé']);

      expect(propre(element(racine, 'joueurs-manquants').textContent)).toContain(
        'Il faut au moins 4 joueurs pour jouer au Complice. Ajoute ceux qui manquent.',
      );
      expect(boutonLancer(racine)).toBeUndefined();
    });
  });

  describe('lancement', () => {
    it('lance une partie au tour des rôles et ouvre l’écran de jeu', async () => {
      const montage = await monter();
      const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

      boutonLancer(montage.racine)?.click();
      await montage.fixture.whenStable();

      const session = sessionEnregistree(montage.stockage);
      expect(session?.configuration).toEqual({
        prenoms: QUATRE_JOUEURS,
        manches: 3,
        compliceDemasqueRuine: false,
        familles: FAMILLES_COMPLICE.map((famille) => famille.id),
      });
      expect(session?.etape).toEqual({ phase: 'roles', joueur: 0, vu: false });
      expect(naviguer).toHaveBeenCalledWith(['/le-complice/partie']);
    });

    it('propose de reprendre une partie arrêtée en chemin', async () => {
      const session = demarrerSession(
        { prenoms: QUATRE_JOUEURS, manches: 3 },
        QUESTIONS_COMPLICE,
        [],
        () => 0.5,
      );
      const { racine } = await monter(QUATRE_JOUEURS, { session });

      expect(propre(element(racine, 'partie-en-cours').textContent)).toContain(
        'Une partie est déjà en cours. En lancer une nouvelle la remplacera.',
      );
    });

    it('ne parle pas de partie en cours quand il n’y en a pas', async () => {
      const { racine } = await monter();

      expect(absent(racine, 'partie-en-cours')).toBe(true);
    });
  });

  describe('familles de questions', () => {
    const TOUTES = FAMILLES_COMPLICE.map((famille) => famille.id);
    const GEOGRAPHIE = (
      FAMILLES_COMPLICE.find((famille) => famille.id === 'geographie')?.questions ?? []
    ).map((question) => question.question);

    async function ouvrirLeVolet(montage: Montage): Promise<HTMLDetailsElement> {
      const volet = element<HTMLDetailsElement>(montage.racine, 'volet-questions');
      volet.open = true;
      await montage.fixture.whenStable();
      return volet;
    }

    async function basculer(montage: Montage, nom: string): Promise<void> {
      champ(montage.racine, nom).click();
      await montage.fixture.whenStable();
    }

    function boutonTout(racine: HTMLElement): HTMLButtonElement {
      const trouve = element(racine, 'volet-questions').querySelector<HTMLButtonElement>(
        '[data-testid="tout-cocher"]',
      );
      if (trouve === null) {
        throw new Error('Bouton « Tout cocher » introuvable');
      }
      return trouve;
    }

    it('range les familles dans un volet replié qui résume le choix', async () => {
      const { racine } = await monter();
      const volet = element<HTMLDetailsElement>(racine, 'volet-questions');

      expect(volet.open).toBe(false);
      expect(propre(volet.querySelector('summary')?.textContent)).toBe(
        'Les questions Toutes les familles',
      );
    });

    it('propose des familles pour adultes, toutes cochées par défaut, sans « Pour les petits »', async () => {
      const montage = await monter();
      await ouvrirLeVolet(montage);

      expect(FAMILLES_COMPLICE.map((famille) => famille.nom)).toEqual([
        'Nature et sciences',
        'Géographie',
        'Histoire et culture',
        'Chiffres et jeux',
      ]);
      for (const famille of FAMILLES_COMPLICE) {
        expect(champ(montage.racine, famille.nom).checked, famille.nom).toBe(true);
      }
      expect(propre(element(montage.racine, 'volet-questions').textContent)).not.toContain(
        'petits',
      );
      expect(propre(boutonTout(montage.racine).textContent)).toBe('Tout décocher');
    });

    it('résume et mémorise le choix quand on décoche une famille', async () => {
      const montage = await monter();
      await ouvrirLeVolet(montage);

      await basculer(montage, 'Géographie');

      expect(propre(element(montage.racine, 'resume-questions').textContent)).toBe('3 familles');
      expect(lireFamillesCochees(montage.stockage)).toEqual(
        TOUTES.filter((id) => id !== 'geographie'),
      );
      expect(propre(boutonTout(montage.racine).textContent)).toBe('Tout cocher');
    });

    it('relit le choix mémorisé sur l’appareil', async () => {
      const montage = await monter(QUATRE_JOUEURS, { familles: ['geographie'] });
      await ouvrirLeVolet(montage);

      expect(propre(element(montage.racine, 'resume-questions').textContent)).toBe('Géographie');
      expect(champ(montage.racine, 'Géographie').checked).toBe(true);
      expect(champ(montage.racine, 'Nature et sciences').checked).toBe(false);
    });

    it('coche toutes les familles sur un appareil qui ne gardait que « Pour les petits »', async () => {
      const montage = await monter(QUATRE_JOUEURS, { famillesEcartees: ['pour-tout-le-monde'] });
      await ouvrirLeVolet(montage);

      expect(propre(element(montage.racine, 'resume-questions').textContent)).toBe(
        'Toutes les familles',
      );
      expect(FAMILLES_COMPLICE.every((f) => champ(montage.racine, f.nom).checked)).toBe(true);
      expect(boutonLancer(montage.racine)?.disabled).toBe(false);
    });

    it('décoche tout puis recoche tout', async () => {
      const montage = await monter();
      await ouvrirLeVolet(montage);

      boutonTout(montage.racine).click();
      await montage.fixture.whenStable();
      expect(FAMILLES_COMPLICE.every((f) => !champ(montage.racine, f.nom).checked)).toBe(true);
      expect(lireFamillesCochees(montage.stockage)).toEqual([]);

      boutonTout(montage.racine).click();
      await montage.fixture.whenStable();
      expect(FAMILLES_COMPLICE.every((f) => champ(montage.racine, f.nom).checked)).toBe(true);
      expect(lireFamillesCochees(montage.stockage)).toEqual(TOUTES);
    });

    it('ne lance pas la partie sans aucune famille cochée, et dit pourquoi', async () => {
      const montage = await monter(QUATRE_JOUEURS, { familles: [] });

      const resume = element(montage.racine, 'resume-questions');
      expect(propre(resume.textContent)).toBe('Aucune famille');
      expect(resume.getAttribute('data-etat')).toBe('erreur');
      expect(propre(montage.racine.querySelector('[role="alert"]')?.textContent)).toBe(
        'Coche au moins une famille de questions pour lancer la partie.',
      );
      expect(boutonLancer(montage.racine)?.disabled).toBe(true);

      boutonLancer(montage.racine)?.click();
      await montage.fixture.whenStable();
      expect(sessionEnregistree(montage.stockage)).toBeNull();
    });

    it('lance la partie avec la seule famille « Géographie » et tire ses questions', async () => {
      const montage = await monter();
      vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      await ouvrirLeVolet(montage);
      boutonTout(montage.racine).click();
      await montage.fixture.whenStable();
      await basculer(montage, 'Géographie');

      boutonLancer(montage.racine)?.click();
      await montage.fixture.whenStable();

      const session = sessionEnregistree(montage.stockage);
      expect(session?.configuration.familles).toEqual(['geographie']);
      expect(session?.questions).toHaveLength(5);
      for (const posee of session?.questions ?? []) {
        expect(GEOGRAPHIE).toContain(posee.question);
      }
    });
  });

  describe('réglages du téléphone', () => {
    it('propose les sons et les vibrations, et dit quand ils se font entendre ou sentir', async () => {
      const montage = await monter();

      expect(propre(element(montage.racine, 'reglage-sons').textContent)).toContain(
        propre(descriptionSons()),
      );
      expect(propre(element(montage.racine, 'reglage-vibrations').textContent)).toContain(
        propre(descriptionVibrations()),
      );

      const sons = element(montage.racine, 'reglage-sons').querySelector('input');
      sons!.checked = false;
      sons!.dispatchEvent(new Event('change', { bubbles: true }));
      await montage.fixture.whenStable();
      expect(lireSons(montage.stockage)).toBe(false);
    });

    it('ne propose que ce que l’appareil sait faire', async () => {
      const { racine } = await monter(QUATRE_JOUEURS, { saitSonner: false, saitVibrer: false });

      expect(absent(racine, 'reglage-sons')).toBe(true);
      expect(absent(racine, 'reglage-vibrations')).toBe(true);
    });
  });

  describe('« Complice démasqué, complice ruiné »', () => {
    const caseRuine = (racine: HTMLElement): HTMLInputElement =>
      element<HTMLElement>(racine, 'option-complice-ruine').querySelector(
        'input',
      ) as HTMLInputElement;

    it('propose l’option, décochée par défaut, avec son aide sous la case', async () => {
      const { racine } = await monter();

      const option = element(racine, 'option-complice-ruine');
      expect(propre(option.textContent)).toContain('Complice démasqué, complice ruiné');
      expect(caseRuine(racine).type).toBe('checkbox');
      expect(caseRuine(racine).checked).toBe(false);
      const aide = element(racine, 'aide-complice-ruine');
      expect(propre(aide.textContent)).toBe(aideCompliceDemasqueRuine());
      expect(caseRuine(racine).getAttribute('aria-describedby')).toBe(aide.id);
    });

    it('lance la partie avec l’option cochée, et la retient pour la suivante', async () => {
      const { fixture, racine, stockage } = await monter();
      const coche = caseRuine(racine);
      coche.checked = true;
      coche.dispatchEvent(new Event('change', { bubbles: true }));
      await fixture.whenStable();

      boutonLancer(racine)?.click();
      await fixture.whenStable();

      expect(sessionEnregistree(stockage)?.configuration.compliceDemasqueRuine).toBe(true);
      expect(lireReglages(stockage)).toEqual({ manches: 3, compliceDemasqueRuine: true });
    });

    it('lance la partie sans l’option quand elle reste décochée', async () => {
      const { fixture, racine, stockage } = await monter();

      boutonLancer(racine)?.click();
      await fixture.whenStable();

      expect(sessionEnregistree(stockage)?.configuration.compliceDemasqueRuine).toBe(false);
    });

    it('reprend l’option retenue de la partie précédente', async () => {
      const { racine } = await monter(QUATRE_JOUEURS, {
        reglages: { manches: 3, compliceDemasqueRuine: true },
      });

      expect(caseRuine(racine).checked).toBe(true);
    });
  });

  describe('réglages retenus', () => {
    it('reprend le nombre de manches de la partie précédente', async () => {
      const { racine } = await monter(QUATRE_JOUEURS, { reglages: { manches: 5 } });

      expect(champ(racine, '5 manches').checked).toBe(true);
      expect(champ(racine, '3 manches').checked).toBe(false);
    });

    it('retombe sur 3 manches devant un réglage retenu illisible', async () => {
      const { racine } = await monter(QUATRE_JOUEURS, { reglages: { manches: 10 } });

      expect(champ(racine, '3 manches').checked).toBe(true);
    });

    it('retient les manches choisies et le jeu, au lancement', async () => {
      const { fixture, racine, stockage } = await monter();
      const cinq = champ(racine, '5 manches');
      cinq.checked = true;
      cinq.dispatchEvent(new Event('change', { bubbles: true }));
      await fixture.whenStable();

      boutonLancer(racine)?.click();
      await fixture.whenStable();

      expect(lireReglages(stockage)).toEqual({ manches: 5, compliceDemasqueRuine: false });
      expect(lireDernierJeu(stockage)).toBe('le-complice');
    });
  });
});
