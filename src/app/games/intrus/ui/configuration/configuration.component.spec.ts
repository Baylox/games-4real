import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { lireDernierJeu } from '../../../../core/dernier-jeu/dernier-jeu';
import { CLE_JOUEURS, CLE_JOUEURS_EN_PAUSE } from '../../../../core/joueurs/joueurs';
import {
  CLE_MODE_AFFICHAGE_MOT,
  type ModeAffichageMot,
} from '../../../../core/preferences/affichage-mot';
import { CLE_SONS, lireSons } from '../../../../core/preferences/sons';
import { CLE_VIBRATIONS, lireVibrations } from '../../../../core/preferences/vibrations';
import { SonService } from '../../../../core/son/son.service';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { demarrer } from '../../session/aides-test';
import {
  CLE_MOTS_FAMILLE_INTRUS,
  CLE_REGLAGES_INTRUS,
  CLE_SESSION_INTRUS,
} from '../../session/cles';
import { DONNEES_INTRUS } from '../../session/donnees';
import { ID_CATEGORIE_FAMILLE } from '../../session/mots-famille';
import { lireReglages } from '../../session/reglages';
import {
  descriptionContrainteDuTour,
  descriptionIntrusLeSait,
  descriptionMinuteurDeDiscussion,
  descriptionRoleEnOption,
  descriptionSons,
  descriptionVoteSecret,
  descriptionIndicesChronometres,
  conditionEnqueteur,
} from '../libelles';
import { SessionIntrusStore } from '../session-intrus.store';
import { ConfigurationComponent } from './configuration.component';

const HUIT_JOUEURS = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma', 'Farid', 'Gaëlle', 'Hugo'];
const TROIS_JOUEURS = HUIT_JOUEURS.slice(0, 3);
const CINQ_JOUEURS = HUIT_JOUEURS.slice(0, 5);
const SIX_JOUEURS = HUIT_JOUEURS.slice(0, 6);

type Volet = 'roles' | 'variantes' | 'mots' | 'affichage';

interface Montage {
  readonly fixture: ComponentFixture<ConfigurationComponent>;
  readonly racine: HTMLElement;
  readonly stockage: Stockage;
}

interface Appareil {
  /** Réglage déjà mémorisé ; rien d'enregistré si absent. */
  readonly vibrations?: boolean;
  /** Faux pour un appareil qui ne sait pas vibrer (iPhone notamment). */
  readonly saitVibrer?: boolean;
  /** Réglage « Sons » déjà mémorisé ; rien d'enregistré si absent. */
  readonly sons?: boolean;
  /** Faux pour un appareil sans Web Audio. */
  readonly saitSonner?: boolean;
  /** Ce que l'appareil garde sous la clé des mots de la famille ; rien si absent. */
  readonly motsFamille?: unknown;
  /** Partie déjà enregistrée sur l'appareil ; aucune si absente. */
  readonly session?: unknown;
  /** Réglages retenus de la partie précédente ; rien d'enregistré si absent. */
  readonly reglages?: unknown;
}

async function monter(
  prenoms: readonly string[] = HUIT_JOUEURS,
  mode: ModeAffichageMot = 'maintenir',
  enPause: readonly string[] = [],
  {
    vibrations,
    saitVibrer = true,
    sons,
    saitSonner = true,
    motsFamille,
    session,
    reglages,
  }: Appareil = {},
): Promise<Montage> {
  const stockage = creerStockageEnMemoire();
  stockage.ecrire(CLE_JOUEURS, prenoms);
  stockage.ecrire(CLE_JOUEURS_EN_PAUSE, enPause);
  stockage.ecrire(CLE_MODE_AFFICHAGE_MOT, mode);
  if (vibrations !== undefined) {
    stockage.ecrire(CLE_VIBRATIONS, vibrations);
  }
  if (motsFamille !== undefined) {
    stockage.ecrire(CLE_MOTS_FAMILLE_INTRUS, motsFamille);
  }
  if (session !== undefined) {
    stockage.ecrire(CLE_SESSION_INTRUS, session);
  }
  if (reglages !== undefined) {
    stockage.ecrire(CLE_REGLAGES_INTRUS, reglages);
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
      provideRouter([{ path: 'intrus/partie', children: [] }]),
      { provide: StockageService, useValue: stockage },
      { provide: VibrationService, useValue: doublureVibration },
      { provide: SonService, useValue: doublureSon },
      SessionIntrusStore,
    ],
  });
  const fixture = TestBed.createComponent(ConfigurationComponent);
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

const volet = (racine: HTMLElement, nom: Volet): HTMLDetailsElement =>
  element<HTMLDetailsElement>(racine, `volet-${nom}`);

const resume = (racine: HTMLElement, nom: Volet): HTMLElement => element(racine, `resume-${nom}`);

const texte = (noeud: Element): string => noeud.textContent?.replace(/\s+/g, ' ').trim() ?? '';

/** Case à cocher ou bouton radio dont le libellé commence par le texte donné. */
function champ(racine: HTMLElement, libelle: string): HTMLInputElement {
  const etiquette = Array.from(racine.querySelectorAll('label')).find((candidate) =>
    texte(candidate).startsWith(libelle),
  );
  const trouve = etiquette?.querySelector('input');
  if (!trouve) {
    throw new Error(`Champ « ${libelle} » introuvable`);
  }
  return trouve;
}

/** Rangée entière d'une option : son libellé et les explications affichées dessous. */
function rangee(racine: HTMLElement, libelle: string): string {
  return texte(champ(racine, libelle).closest('label') ?? racine);
}

function bouton(racine: HTMLElement, libelle: string): HTMLButtonElement {
  const trouve = Array.from(racine.querySelectorAll('button')).find(
    (candidat) => texte(candidat) === libelle,
  );
  if (trouve === undefined) {
    throw new Error(`Bouton « ${libelle} » introuvable`);
  }
  return trouve;
}

async function basculer(montage: Montage, libelle: string): Promise<void> {
  const cible = champ(montage.racine, libelle);
  cible.checked = cible.type === 'radio' ? true : !cible.checked;
  cible.dispatchEvent(new Event('change', { bubbles: true }));
  await montage.fixture.whenStable();
}

async function cliquer(montage: Montage, libelle: string): Promise<void> {
  bouton(montage.racine, libelle).click();
  await montage.fixture.whenStable();
}

describe('ConfigurationComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  describe('à l’arrivée sur l’écran', () => {
    it('range les réglages dans quatre volets : les rôles, les variantes, les mots, l’affichage du mot', async () => {
      const { racine } = await monter();

      const titres = Array.from(racine.querySelectorAll('[data-testid^="volet-"] summary h2'));
      expect(titres.map(texte)).toEqual([
        'Les rôles',
        'Les variantes',
        'Les mots',
        'Affichage du mot',
      ]);
    });

    it('présente les trois volets repliés', async () => {
      const { racine } = await monter();

      expect(volet(racine, 'roles').open).toBe(false);
      expect(volet(racine, 'variantes').open).toBe(false);
      expect(volet(racine, 'mots').open).toBe(false);
      expect(volet(racine, 'affichage').open).toBe(false);
    });

    it('affiche le réglage actuel de chaque volet replié', async () => {
      const { racine } = await monter();

      expect(texte(resume(racine, 'roles'))).toBe('1 intrus');
      expect(texte(resume(racine, 'mots'))).toBe('Toutes les catégories');
      expect(texte(resume(racine, 'affichage'))).toBe('Maintenir appuyé');
    });

    it('place chaque résumé dans l’en-tête cliquable de son volet', async () => {
      const { racine } = await monter();

      for (const nom of ['roles', 'mots', 'affichage'] as const) {
        expect(resume(racine, nom).closest('summary')).toBe(
          volet(racine, nom).querySelector('summary'),
        );
      }
    });

    it('permet de lancer la partie sans ouvrir de volet', async () => {
      const { racine } = await monter();

      expect(bouton(racine, 'Lancer la partie').disabled).toBe(false);
      expect(racine.querySelector('[role="alert"]')).toBeNull();
    });
  });

  describe('partie déjà enregistrée', () => {
    const lienDeReprise = (racine: HTMLElement): HTMLAnchorElement | undefined =>
      Array.from(racine.querySelectorAll('a')).find(
        (candidat) => texte(candidat) === 'Reprendre la partie',
      );

    it('prévient qu’une partie est en cours et propose de la reprendre', async () => {
      const { racine } = await monter(HUIT_JOUEURS, 'maintenir', [], { session: demarrer() });

      expect(texte(element(racine, 'partie-en-cours'))).toContain(
        'Une partie est déjà en cours. En lancer une nouvelle la remplacera.',
      );
      expect(lienDeReprise(racine)?.getAttribute('href')).toBe('/intrus/partie');
    });

    it('ne parle plus de partie en cours quand elle est terminée', async () => {
      const session = demarrer();
      const partie = { ...session.partie, statut: 'terminee', vainqueur: 'civils' };
      const terminee = { ...session, partie, etape: { phase: 'fin' } };
      const { racine } = await monter(HUIT_JOUEURS, 'maintenir', [], { session: terminee });

      expect(racine.querySelector('[data-testid="partie-en-cours"]')).toBeNull();
      expect(lienDeReprise(racine)).toBeUndefined();
    });

    it('ne parle pas de partie en cours quand il n’y en a pas', async () => {
      const { racine } = await monter();

      expect(racine.querySelector('[data-testid="partie-en-cours"]')).toBeNull();
    });
  });

  describe('joueurs en pause', () => {
    const QUATRE_JOUEURS = HUIT_JOUEURS.slice(0, 4);

    it('les laisse dans la liste des joueurs, avec la mention « en pause », sans les compter', async () => {
      const { racine } = await monter(QUATRE_JOUEURS, 'maintenir', ['Bruno']);

      const tablee = racine.querySelector('app-tablee');
      expect(tablee === null ? '' : texte(tablee)).toBe(
        '3 joueurs : Alice, Bruno (en pause), Chloé et David',
      );
    });

    it('ne leur distribue pas de mot dans la partie qu’on lance', async () => {
      const montage = await monter(QUATRE_JOUEURS, 'maintenir', ['Bruno']);

      await cliquer(montage, 'Lancer la partie');

      const session = TestBed.inject(SessionIntrusStore).session();
      expect(session?.configuration.prenoms).toEqual(['Alice', 'Chloé', 'David']);
    });

    it('ne les compte pas pour atteindre le minimum du jeu, et le dit', async () => {
      const { racine } = await monter(TROIS_JOUEURS, 'maintenir', ['Bruno']);

      expect(texte(racine)).toContain('Il faut au moins 3 joueurs pour jouer à L’intrus.');
      expect(texte(racine)).toContain('Les joueurs en pause ne comptent pas.');
      expect(
        Array.from(racine.querySelectorAll('button')).some(
          (candidat) => texte(candidat) === 'Lancer la partie',
        ),
      ).toBe(false);
    });

    it('ne parle pas de pause quand il manque simplement des joueurs', async () => {
      const { racine } = await monter(TROIS_JOUEURS.slice(0, 2));

      expect(texte(racine)).toContain('Il faut au moins 3 joueurs');
      expect(texte(racine)).not.toContain('en pause');
    });

    it('ne les compte pas pour les options de rôles', async () => {
      const { racine } = await monter(HUIT_JOUEURS, 'maintenir', HUIT_JOUEURS.slice(3));

      expect(champ(racine, '2 intrus').disabled).toBe(true);
      expect(champ(racine, 'Ajouter un provocateur').disabled).toBe(true);
    });
  });

  describe('volet des rôles', () => {
    it('contient le nombre d’intrus, le joueur sans mot, le provocateur et les inséparables', async () => {
      const { racine } = await monter();
      const roles = volet(racine, 'roles');

      expect(roles.contains(champ(racine, '1 intrus'))).toBe(true);
      expect(roles.contains(champ(racine, 'Ajouter un joueur sans mot'))).toBe(true);
      expect(roles.contains(champ(racine, 'Ajouter un provocateur'))).toBe(true);
      expect(roles.contains(champ(racine, 'Ajouter des inséparables'))).toBe(true);
    });

    it('résume les rôles ajoutés à mesure qu’on les choisit', async () => {
      const montage = await monter();

      await basculer(montage, '2 intrus');
      expect(texte(resume(montage.racine, 'roles'))).toBe('2 intrus');

      await basculer(montage, 'Ajouter un joueur sans mot');
      await basculer(montage, 'Ajouter un provocateur');
      expect(texte(resume(montage.racine, 'roles'))).toBe(
        '2 intrus · joueur sans mot · provocateur',
      );

      await basculer(montage, '1 intrus');
      await basculer(montage, 'Ajouter des inséparables');
      expect(texte(resume(montage.racine, 'roles'))).toBe(
        '1 intrus · joueur sans mot · provocateur · inséparables',
      );
    });

    it('retire du résumé un rôle qu’on décoche', async () => {
      const montage = await monter();
      await basculer(montage, 'Ajouter un provocateur');

      await basculer(montage, 'Ajouter un provocateur');

      expect(texte(resume(montage.racine, 'roles'))).toBe('1 intrus');
    });

    it('explique dans le volet pourquoi une option est indisponible', async () => {
      const { racine } = await monter(TROIS_JOUEURS);

      expect(champ(racine, '2 intrus').disabled).toBe(true);
      expect(texte(volet(racine, 'roles'))).toMatch(
        /Possible à partir de \d+ joueurs avec 2 intrus\./,
      );
    });
  });

  describe('inséparables', () => {
    const OPTION = 'Ajouter des inséparables';
    const configuration = () => TestBed.inject(SessionIntrusStore).session()?.configuration;
    const lies = () =>
      TestBed.inject(SessionIntrusStore)
        .session()
        ?.partie.joueurs.filter((joueur) => joueur.inseparable !== undefined) ?? [];

    it('sont proposés à partir de 6 joueurs, décochés', async () => {
      const { racine } = await monter(SIX_JOUEURS);

      expect(champ(racine, OPTION).disabled).toBe(false);
      expect(champ(racine, OPTION).checked).toBe(false);
      expect(rangee(racine, OPTION)).not.toContain('Possible à partir de');
    });

    it('se comptent sur les joueurs présents : grisés à 6 inscrits dont un en pause', async () => {
      const { racine } = await monter(SIX_JOUEURS, 'maintenir', [SIX_JOUEURS[0]]);

      expect(champ(racine, OPTION).disabled).toBe(true);
      expect(rangee(racine, OPTION)).toContain('Possible à partir de 6 joueurs avec 1 intrus.');
    });

    it('sont grisés à 5 joueurs, avec le nombre de joueurs qu’il faut', async () => {
      const { racine } = await monter(CINQ_JOUEURS);

      expect(champ(racine, OPTION).disabled).toBe(true);
      expect(rangee(racine, OPTION)).toContain('Possible à partir de 6 joueurs avec 1 intrus.');
    });

    it('demandent un joueur de plus quand le joueur sans mot et le provocateur sont déjà choisis', async () => {
      const montage = await monter(SIX_JOUEURS);
      await basculer(montage, 'Ajouter un joueur sans mot');
      await basculer(montage, 'Ajouter un provocateur');

      expect(champ(montage.racine, OPTION).disabled).toBe(true);
      expect(rangee(montage.racine, OPTION)).toContain(
        'Possible à partir de 7 joueurs avec 1 intrus, un joueur sans mot et un provocateur.',
      );
    });

    it('lancent la partie sans inséparables par défaut', async () => {
      const montage = await monter(SIX_JOUEURS);

      await cliquer(montage, 'Lancer la partie');

      expect(configuration()?.inseparables).toBe(false);
      expect(lies()).toHaveLength(0);
    });

    it('lancent la partie avec deux civils liés quand l’option est cochée', async () => {
      const montage = await monter(SIX_JOUEURS);
      await basculer(montage, OPTION);
      expect(texte(resume(montage.racine, 'roles'))).toBe('1 intrus · inséparables');

      await cliquer(montage, 'Lancer la partie');

      expect(configuration()?.inseparables).toBe(true);
      expect(lies().map((joueur) => joueur.role)).toEqual(['civil', 'civil']);
    });

    it('retirent l’option, sans bloquer le lancement, quand un autre rôle choisi ensuite la rend impossible', async () => {
      const montage = await monter(SIX_JOUEURS);
      await basculer(montage, OPTION);
      await basculer(montage, 'Ajouter un joueur sans mot');
      await basculer(montage, 'Ajouter un provocateur');

      expect(texte(resume(montage.racine, 'roles'))).toBe(
        '1 intrus · joueur sans mot · provocateur',
      );
      await cliquer(montage, 'Lancer la partie');

      expect(configuration()?.inseparables).toBe(false);
      expect(lies()).toHaveLength(0);
    });
  });

  describe('explication des rôles en option', () => {
    const ROLES = [
      ['Ajouter un joueur sans mot', descriptionRoleEnOption('sans-mot').replace('\u00a0', ' ')],
      ['Ajouter un provocateur', descriptionRoleEnOption('dindon')],
      ['Ajouter des inséparables', descriptionRoleEnOption('inseparables')],
    ] as const;

    for (const [libelle, description] of ROLES) {
      it(`décrit le rôle sous « ${libelle} » quand l’option est disponible`, async () => {
        const { racine } = await monter();

        expect(champ(racine, libelle).disabled).toBe(false);
        expect(rangee(racine, libelle)).toContain(description);
        expect(rangee(racine, libelle)).not.toContain('Possible à partir de');
      });

      it(`garde la description du rôle sous « ${libelle} » quand l’option est grisée`, async () => {
        const { racine } = await monter(TROIS_JOUEURS);

        expect(champ(racine, libelle).disabled).toBe(true);
        expect(rangee(racine, libelle)).toContain(description);
      });

      it(`ajoute sous « ${libelle} » grisée, après la description, le nombre de joueurs qu’il faut`, async () => {
        const { racine } = await monter(TROIS_JOUEURS);

        const contenu = rangee(racine, libelle);
        expect(contenu).toContain(description);
        const condition = contenu.search(/Possible à partir de \d+ joueurs/);
        expect(condition).toBeGreaterThan(contenu.indexOf(description));
      });
    }
  });

  describe('règles du jeu', () => {
    const regles = (racine: HTMLElement): HTMLElement => element(racine, 'regles');

    it('reste repliées à l’arrivée, sous le titre « Les règles du jeu »', async () => {
      const { racine } = await monter();

      expect(element<HTMLDetailsElement>(racine, 'regles').open).toBe(false);
      expect(texte(regles(racine).querySelector('summary') ?? racine)).toBe('Les règles du jeu');
    });

    it('dit d’emblée que l’intrus ne sait pas qu’il est l’intrus, sauf avec la variante', async () => {
      const { racine } = await monter();

      const principe = texte(element(racine, 'regles-principe'));
      expect(principe).toContain('sauf l’intrus');
      expect(principe).toContain(
        'l’intrus ne sait pas qu’il est l’intrus, sauf avec la variante « L’intrus le sait ».',
      );
    });

    it('explique qui sont les civils avant de parler de leur victoire', async () => {
      const { racine } = await monter();

      const contenu = texte(regles(racine));
      const definition = contenu.indexOf('sont les civils');
      expect(definition).toBeGreaterThan(-1);
      expect(contenu.indexOf('Les civils gagnent')).toBeGreaterThan(definition);
    });

    it('déroule la partie en cinq étapes, dans l’ordre du jeu', async () => {
      const { racine } = await monter();

      const etapes = Array.from(element(racine, 'regles-etapes').querySelectorAll('li')).map(texte);
      expect(etapes).toHaveLength(5);
      expect(etapes[0]).toBe('Chacun lit son mot en secret sur sa carte, puis passe le téléphone.');
      expect(etapes[1]).toContain('un seul mot qui évoque le sien');
      expect(etapes[2]).toContain('Vous votez');
      expect(etapes[3]).toBe(
        'Un intrus éliminé a une dernière chance : s’il écrit le mot des civils sans faute, son camp gagne.',
      );
      expect(etapes[4]).toContain('Les civils gagnent');
    });

    it('dit que les civils doivent aussi éliminer le joueur sans mot, que le provocateur compte parmi les civils restants, et que le joueur sans mot gagne seul s’il survit aux intrus', async () => {
      const { racine } = await monter();

      const etapes = Array.from(element(racine, 'regles-etapes').querySelectorAll('li')).map(texte);
      expect(etapes[4]).toBe(
        'Les civils gagnent s’ils éliminent tous les intrus, et le joueur sans mot s’il y en a un. Les intrus gagnent s’il ne reste plus qu’un joueur avec le mot des civils, le provocateur compris. Si tous les intrus sont déjà éliminés à ce moment-là, le joueur sans mot gagne seul.',
      );
    });

    it('interdit de donner son mot ou un mot de la même famille en indice', async () => {
      const { racine } = await monter();

      const etapes = Array.from(element(racine, 'regles-etapes').querySelectorAll('li')).map(texte);
      expect(etapes[1]).toBe(
        'À tour de rôle, chacun dit un seul mot qui évoque le sien : jamais le mot lui-même, ni un mot de la même famille. Avec la variante « Indices chronométrés », chacun a 10 secondes.',
      );
    });

    it('dit quoi faire en cas d’égalité au vote', async () => {
      const { racine } = await monter();

      const etapes = Array.from(element(racine, 'regles-etapes').querySelectorAll('li')).map(texte);
      expect(etapes[2]).toBe(
        'Vous votez à main levée pour éliminer un joueur, dont le rôle est révélé, ou chacun à son tour sur le téléphone avec la variante « Vote secret ». En cas d’égalité, vous revotez entre les ex æquo.',
      );
    });

    it('présente à part les rôles en option, avec les mêmes mots que sous les options', async () => {
      const { racine } = await monter();

      const options = texte(element(racine, 'regles-options'));
      expect(options).toContain(
        `Le joueur sans mot : ${descriptionRoleEnOption('sans-mot').replace('\u00a0', ' ')}`,
      );
      expect(options).toContain(`Le provocateur : ${descriptionRoleEnOption('dindon')}`);
      expect(options).toContain(`Les inséparables : ${descriptionRoleEnOption('inseparables')}`);
    });

    const variantes = (racine: HTMLElement): string[] =>
      Array.from(element(racine, 'regles-variantes').querySelectorAll('li')).map(texte);

    it('présente la contrainte du tour parmi les variantes, avec les mêmes mots que sous l’option', async () => {
      const { racine } = await monter();

      expect(variantes(racine)).toContain(
        `La contrainte du tour : ${descriptionContrainteDuTour().replace('\u00a0', ' ')}`,
      );
    });

    it('présente « L’intrus le sait » parmi les variantes, avec les mêmes mots que sous l’option', async () => {
      const { racine } = await monter();

      expect(variantes(racine)).toContain(
        `L’intrus le sait : ${descriptionIntrusLeSait().replaceAll('\u00a0', ' ')}`,
      );
    });

    it('présente le minuteur de discussion parmi les variantes, avec les mêmes mots que sous l’option', async () => {
      const { racine } = await monter();

      expect(variantes(racine)).toEqual([
        `L’intrus le sait : ${descriptionIntrusLeSait().replaceAll('\u00a0', ' ')}`,
        `La contrainte du tour : ${descriptionContrainteDuTour().replace('\u00a0', ' ')}`,
        `Les indices chronométrés : ${descriptionIndicesChronometres().replace('\u00a0', ' ')}`,
        `Le minuteur de discussion : ${descriptionMinuteurDeDiscussion().replace('\u00a0', ' ')}`,
        `Le vote secret : ${descriptionVoteSecret()}`,
      ]);
    });

    it('présente l’enquêteur parmi les rôles en option, avec les mêmes mots que sous l’option', async () => {
      const { racine } = await monter();

      expect(texte(element(racine, 'regles-options'))).toContain(
        `L’enquêteur : ${descriptionRoleEnOption('enqueteur').replace('\u00a0', ' ')}`,
      );
    });

    it('range les inséparables en dernier dans les rôles en option', async () => {
      const { racine } = await monter();

      const options = Array.from(element(racine, 'regles-options').querySelectorAll('li')).map(
        texte,
      );
      expect(options.map((option) => option.split(' : ')[0])).toEqual([
        'Le joueur sans mot',
        'Le provocateur',
        'Les inséparables',
        'L’enquêteur',
      ]);
    });

    it('donne les points sur une ligne à part, dindon compris', async () => {
      const { racine } = await monter();

      expect(texte(element(racine, 'regles-points'))).toBe(
        '2 par civil gagnant, enquêteur compris, 6 par intrus gagnant, 8 pour le joueur sans mot s’il gagne seul ou s’il est encore en jeu à la victoire des intrus, 6 pour le provocateur s’il se fait éliminer.',
      );
    });

    it('dit d’où viennent les mots, et que l’on peut ajouter les siens', async () => {
      const { racine } = await monter();

      expect(texte(element(racine, 'regles-mots'))).toBe(
        'Le mot est tiré au sort dans les catégories cochées. Tu peux y ajouter tes propres paires, les mots de la famille : prénoms, lieux de vacances, blagues maison.',
      );
    });
  });

  describe('volet des variantes', () => {
    const OPTION = 'Jouer avec la contrainte du tour';

    it('propose la contrainte du tour, décochée et expliquée', async () => {
      const { racine } = await monter();

      expect(volet(racine, 'variantes').contains(champ(racine, OPTION))).toBe(true);
      expect(champ(racine, OPTION).checked).toBe(false);
      expect(rangee(racine, OPTION)).toContain(
        descriptionContrainteDuTour().replace('\u00a0', ' '),
      );
      expect(texte(resume(racine, 'variantes'))).toBe('Aucune');
    });

    it('résume la variante choisie', async () => {
      const montage = await monter();

      await basculer(montage, OPTION);

      expect(texte(resume(montage.racine, 'variantes'))).toBe('Contrainte du tour');
    });

    it('lance la partie sans la variante par défaut', async () => {
      const montage = await monter();

      await cliquer(montage, 'Lancer la partie');

      expect(TestBed.inject(SessionIntrusStore).session()?.configuration.contrainteDuTour).toBe(
        false,
      );
    });

    it('lance la partie avec la variante quand elle est cochée', async () => {
      const montage = await monter();
      await basculer(montage, OPTION);

      await cliquer(montage, 'Lancer la partie');

      expect(TestBed.inject(SessionIntrusStore).session()?.configuration.contrainteDuTour).toBe(
        true,
      );
    });
  });

  describe('variante « L’intrus le sait »', () => {
    const OPTION = 'L’intrus le sait';
    const configuration = () => TestBed.inject(SessionIntrusStore).session()?.configuration;

    it('se coche dans le volet des variantes, décochée par défaut et expliquée', async () => {
      const { racine } = await monter();

      expect(volet(racine, 'variantes').contains(champ(racine, OPTION))).toBe(true);
      expect(champ(racine, OPTION).checked).toBe(false);
      expect(rangee(racine, OPTION)).toContain(descriptionIntrusLeSait().replaceAll('\u00a0', ' '));
    });

    it('résume la variante choisie', async () => {
      const montage = await monter();

      await basculer(montage, OPTION);

      expect(texte(resume(montage.racine, 'variantes'))).toBe('L’intrus le sait');
    });

    it('lance la partie sans la variante par défaut', async () => {
      const montage = await monter();

      await cliquer(montage, 'Lancer la partie');

      expect(configuration()?.intrusLeSait).toBe(false);
    });

    it('lance la partie avec la variante quand elle est cochée', async () => {
      const montage = await monter();
      await basculer(montage, OPTION);

      await cliquer(montage, 'Lancer la partie');

      expect(configuration()?.intrusLeSait).toBe(true);
    });
  });

  describe('variante « Indices chronométrés »', () => {
    const OPTION = 'Indices chronométrés';
    const configuration = () => TestBed.inject(SessionIntrusStore).session()?.configuration;

    it('se coche dans le volet des variantes, décochée par défaut et expliquée', async () => {
      const { racine } = await monter();

      expect(volet(racine, 'variantes').contains(champ(racine, OPTION))).toBe(true);
      expect(champ(racine, OPTION).checked).toBe(false);
      expect(rangee(racine, OPTION)).toContain(
        descriptionIndicesChronometres().replace('\u00a0', ' '),
      );
    });

    it('résume la variante choisie', async () => {
      const montage = await monter();

      await basculer(montage, OPTION);

      expect(texte(resume(montage.racine, 'variantes'))).toBe('Indices chronométrés');
    });

    it('lance la partie sans chrono par défaut', async () => {
      const montage = await monter();

      await cliquer(montage, 'Lancer la partie');

      expect(configuration()?.indicesChronometres).toBe(false);
    });

    it('lance la partie avec le chrono quand il est coché, et le retient sur l’appareil', async () => {
      const montage = await monter();
      await basculer(montage, OPTION);

      await cliquer(montage, 'Lancer la partie');

      expect(configuration()?.indicesChronometres).toBe(true);
      expect(lireReglages(montage.stockage).indicesChronometres).toBe(true);
    });

    it('reprend les indices chronométrés retenus de la partie précédente', async () => {
      const { racine } = await monter(HUIT_JOUEURS, 'maintenir', [], {
        reglages: { indicesChronometres: true },
      });

      expect(champ(racine, OPTION).checked).toBe(true);
    });
  });

  describe('rôle de l’enquêteur', () => {
    const OPTION = 'Ajouter un enquêteur';
    const configuration = () => TestBed.inject(SessionIntrusStore).session()?.configuration;

    it('se coche dans le volet des rôles, décoché par défaut et expliqué', async () => {
      const { racine } = await monter();

      expect(volet(racine, 'roles').contains(champ(racine, OPTION))).toBe(true);
      expect(champ(racine, OPTION).checked).toBe(false);
      expect(rangee(racine, OPTION)).toContain(
        descriptionRoleEnOption('enqueteur').replace('\u00a0', ' '),
      );
    });

    it('reste indisponible tant que le vote secret n’est pas coché, et dit pourquoi', async () => {
      const montage = await monter();

      expect(champ(montage.racine, OPTION).disabled).toBe(true);
      expect(rangee(montage.racine, OPTION)).toContain(conditionEnqueteur().replace('\u00a0', ' '));

      await basculer(montage, 'Vote secret');

      expect(champ(montage.racine, OPTION).disabled).toBe(false);
      expect(rangee(montage.racine, OPTION)).not.toContain(
        conditionEnqueteur().replace('\u00a0', ' '),
      );
    });

    it('demande au moins 5 joueurs, comme le disent les autres rôles', async () => {
      const montage = await monter(TROIS_JOUEURS);
      await basculer(montage, 'Vote secret');

      expect(champ(montage.racine, OPTION).disabled).toBe(true);
      expect(rangee(montage.racine, OPTION)).toContain(
        'Possible à partir de 5 joueurs avec 1 intrus.',
      );
    });

    it('lance la partie avec un enquêteur, résumé dans le volet des rôles', async () => {
      const montage = await monter();
      await basculer(montage, 'Vote secret');
      await basculer(montage, OPTION);

      expect(texte(resume(montage.racine, 'roles'))).toBe('1 intrus · enquêteur');
      await cliquer(montage, 'Lancer la partie');

      expect(configuration()?.enqueteur).toBe(true);
      expect(lireReglages(montage.stockage).enqueteur).toBe(true);
    });

    it('retire l’enquêteur quand on décoche le vote secret', async () => {
      const montage = await monter();
      await basculer(montage, 'Vote secret');
      await basculer(montage, OPTION);
      await basculer(montage, 'Vote secret');

      expect(champ(montage.racine, OPTION).checked).toBe(false);
      await cliquer(montage, 'Lancer la partie');

      expect(configuration()?.enqueteur).toBe(false);
    });

    it('reprend l’enquêteur retenu avec le vote secret', async () => {
      const { racine } = await monter(HUIT_JOUEURS, 'maintenir', [], {
        reglages: { enqueteur: true, voteSecret: true },
      });

      expect(champ(racine, OPTION).checked).toBe(true);
    });
  });

  describe('variante « Vote secret »', () => {
    const OPTION = 'Vote secret';
    const configuration = () => TestBed.inject(SessionIntrusStore).session()?.configuration;

    it('se coche dans le volet des variantes, décochée par défaut et expliquée', async () => {
      const { racine } = await monter();

      expect(volet(racine, 'variantes').contains(champ(racine, OPTION))).toBe(true);
      expect(champ(racine, OPTION).checked).toBe(false);
      expect(rangee(racine, OPTION)).toContain(descriptionVoteSecret());
    });

    it('résume la variante choisie', async () => {
      const montage = await monter();

      await basculer(montage, OPTION);

      expect(texte(resume(montage.racine, 'variantes'))).toBe('Vote secret');
    });

    it('lance la partie à main levée par défaut', async () => {
      const montage = await monter();

      await cliquer(montage, 'Lancer la partie');

      expect(configuration()?.voteSecret).toBe(false);
    });

    it('lance la partie avec le vote secret quand il est coché, et le retient sur l’appareil', async () => {
      const montage = await monter();
      await basculer(montage, OPTION);

      await cliquer(montage, 'Lancer la partie');

      expect(configuration()?.voteSecret).toBe(true);
      expect(lireReglages(montage.stockage).voteSecret).toBe(true);
    });

    it('reprend le vote secret retenu de la partie précédente', async () => {
      const { racine } = await monter(HUIT_JOUEURS, 'maintenir', [], {
        reglages: { voteSecret: true },
      });

      expect(champ(racine, OPTION).checked).toBe(true);
      expect(texte(resume(racine, 'variantes'))).toBe('Vote secret');
    });
  });

  describe('minuteur de discussion', () => {
    const reglage = (racine: HTMLElement): HTMLFieldSetElement =>
      element<HTMLFieldSetElement>(racine, 'reglage-minuteur');

    const minuteurLance = (): unknown =>
      TestBed.inject(SessionIntrusStore).session()?.configuration.minuteurDiscussion;

    it('se règle dans le volet des variantes, sous son nom et avec son explication', async () => {
      const { racine } = await monter();

      expect(volet(racine, 'variantes').contains(reglage(racine))).toBe(true);
      expect(texte(reglage(racine).querySelector('legend') ?? racine)).toBe(
        'Minuteur de discussion',
      );
      expect(texte(reglage(racine))).toContain(
        descriptionMinuteurDeDiscussion().replace('\u00a0', ' '),
      );
    });

    it('propose de jouer sans minuteur, ou avec 1, 2 ou 3 minutes', async () => {
      const { racine } = await monter();

      expect(Array.from(reglage(racine).querySelectorAll('label')).map(texte)).toEqual([
        'Aucun',
        '1 min',
        '2 min',
        '3 min',
      ]);
    });

    it('est désactivé par défaut', async () => {
      const { racine } = await monter();

      expect(champ(racine, 'Aucun').checked).toBe(true);
      expect(champ(racine, '2 min').checked).toBe(false);
      expect(texte(resume(racine, 'variantes'))).toBe('Aucune');
    });

    it('résume la durée choisie, à côté de la contrainte du tour', async () => {
      const montage = await monter();
      volet(montage.racine, 'variantes').open = true;

      await basculer(montage, '2 min');
      expect(champ(montage.racine, '2 min').checked).toBe(true);
      expect(champ(montage.racine, 'Aucun').checked).toBe(false);
      expect(texte(resume(montage.racine, 'variantes'))).toBe('Minuteur de 2 min');

      await basculer(montage, 'Jouer avec la contrainte du tour');
      expect(texte(resume(montage.racine, 'variantes'))).toBe(
        'Contrainte du tour · minuteur de 2 min',
      );
    });

    it('lance la partie sans minuteur par défaut', async () => {
      const montage = await monter();

      await cliquer(montage, 'Lancer la partie');

      expect(TestBed.inject(SessionIntrusStore).session()).not.toBeNull();
      expect(minuteurLance()).toBeUndefined();
    });

    it('lance la partie avec la durée choisie', async () => {
      const montage = await monter();
      volet(montage.racine, 'variantes').open = true;
      await basculer(montage, '3 min');

      await cliquer(montage, 'Lancer la partie');

      expect(minuteurLance()).toBe(3);
    });

    it('revient à une partie sans minuteur quand on le désactive', async () => {
      const montage = await monter();
      volet(montage.racine, 'variantes').open = true;
      await basculer(montage, '1 min');
      await basculer(montage, 'Aucun');

      await cliquer(montage, 'Lancer la partie');

      expect(minuteurLance()).toBeUndefined();
    });
  });

  describe('volet des mots', () => {
    it('range les catégories en deux familles, celles pour tout le monde d’abord', async () => {
      const { racine } = await monter();

      const familles = Array.from(volet(racine, 'mots').querySelectorAll('fieldset')).map(
        (famille) => [
          texte(famille.querySelector('legend') ?? famille),
          famille.querySelectorAll('input[type="checkbox"]').length,
        ],
      );
      expect(familles).toEqual([
        ['Pour tout le monde', 9],
        ['Pour les fans', 3],
      ]);
    });

    it('ne propose plus de mots « Pour les petits » : on joue entre adultes', async () => {
      const { racine } = await monter();

      expect(texte(volet(racine, 'mots'))).not.toContain('petits');
    });

    it('coche toutes les catégories du jeu quand les réglages retenus ne gardaient que « Pour les petits »', async () => {
      const { racine } = await monter(HUIT_JOUEURS, 'maintenir', [], {
        reglages: { categories: ['pour-les-petits'] },
      });

      expect(texte(resume(racine, 'mots'))).toBe('Toutes les catégories');
      expect(champ(racine, 'Boulot et paperasse').checked).toBe(true);
    });

    it('range Star Wars avec les univers pour les fans', async () => {
      const { racine } = await monter();

      const famille = champ(racine, 'Star Wars').closest('fieldset');
      expect(texte(famille?.querySelector('legend') ?? racine)).toBe('Pour les fans');
    });

    it('compte les catégories restantes quand on en décoche une', async () => {
      const montage = await monter();

      await basculer(montage, 'Star Wars');

      expect(texte(resume(montage.racine, 'mots'))).toBe('11 catégories sur 12');
    });

    it('nomme la catégorie quand il n’en reste qu’une', async () => {
      const montage = await monter();
      await cliquer(montage, 'Tout décocher');

      await basculer(montage, 'À table');

      expect(texte(resume(montage.racine, 'mots'))).toBe('À table');
    });

    it('signale en erreur, sur le volet replié, qu’aucune catégorie n’est cochée', async () => {
      const montage = await monter();

      await cliquer(montage, 'Tout décocher');

      const resumeMots = resume(montage.racine, 'mots');
      expect(texte(resumeMots)).toBe('Aucune catégorie');
      expect(resumeMots.dataset['etat']).toBe('erreur');
    });

    it('garde le message d’erreur près du bouton, hors des volets, et bloque le lancement', async () => {
      const montage = await monter();

      await cliquer(montage, 'Tout décocher');

      const alerte = montage.racine.querySelector('[role="alert"]');
      expect(alerte && texte(alerte)).toBe('Coche au moins une catégorie.');
      expect(alerte?.closest('details')).toBeNull();
      expect(bouton(montage.racine, 'Lancer la partie').disabled).toBe(true);
    });

    it('revient à un résumé sans erreur quand on recoche tout', async () => {
      const montage = await monter();
      await cliquer(montage, 'Tout décocher');

      await cliquer(montage, 'Tout cocher');

      const resumeMots = resume(montage.racine, 'mots');
      expect(texte(resumeMots)).toBe('Toutes les catégories');
      expect(resumeMots.dataset['etat']).toBeUndefined();
    });
  });

  describe('mots de la famille', () => {
    const MAMIE = ['Mamie Jeanne', 'Tata Odile'];
    const avecMotsFamille = (motsFamille: unknown = [MAMIE]): Promise<Montage> =>
      monter(TROIS_JOUEURS, 'maintenir', [], { motsFamille });

    const familles = (racine: HTMLElement): [string, number][] =>
      Array.from(volet(racine, 'mots').querySelectorAll('fieldset')).map((famille) => [
        texte(famille.querySelector('legend') ?? famille),
        famille.querySelectorAll('input[type="checkbox"]').length,
      ]);

    it('ouvre l’écran « Mots de la famille » depuis un lien du volet des mots', async () => {
      const { racine } = await monter();

      const lien = element<HTMLAnchorElement>(racine, 'lien-mots-famille');
      expect(texte(lien)).toBe('Mots de la famille');
      expect(lien.getAttribute('href')).toBe('/intrus/mots-de-la-famille');
      expect(lien.closest('details')).toBe(volet(racine, 'mots'));
    });

    it('ne propose pas la catégorie tant qu’aucune paire n’est écrite', async () => {
      const { racine } = await avecMotsFamille([]);

      expect(familles(racine).map(([titre]) => titre)).toEqual([
        'Pour tout le monde',
        'Pour les fans',
      ]);
      expect(texte(resume(racine, 'mots'))).toBe('Toutes les catégories');
    });

    it('ne propose pas la catégorie quand les paires gardées sont illisibles', async () => {
      const { racine } = await avecMotsFamille('cassé');

      expect(familles(racine)).toHaveLength(2);
    });

    it('propose la catégorie dans sa propre famille, en premier, dès la première paire', async () => {
      const { racine } = await avecMotsFamille();

      expect(familles(racine)).toEqual([
        ['Mots de la famille', 1],
        ['Pour tout le monde', 9],
        ['Pour les fans', 3],
      ]);
    });

    it('la laisse décochée par défaut', async () => {
      const montage = await avecMotsFamille();

      expect(champ(montage.racine, 'Mots de la famille').checked).toBe(false);
      expect(texte(resume(montage.racine, 'mots'))).toBe('12 catégories sur 13');

      await cliquer(montage, 'Lancer la partie');
      const session = TestBed.inject(SessionIntrusStore).session();
      expect(session?.configuration.categories).not.toContain(ID_CATEGORIE_FAMILLE);
    });

    it('se coche comme les autres catégories', async () => {
      const montage = await avecMotsFamille();

      await basculer(montage, 'Mots de la famille');

      expect(champ(montage.racine, 'Mots de la famille').checked).toBe(true);
      expect(texte(resume(montage.racine, 'mots'))).toBe('Toutes les catégories');
    });

    it('se coche et se décoche avec « Tout cocher » et « Tout décocher »', async () => {
      const montage = await avecMotsFamille();

      await cliquer(montage, 'Tout cocher');
      expect(champ(montage.racine, 'Mots de la famille').checked).toBe(true);

      await cliquer(montage, 'Tout décocher');
      expect(champ(montage.racine, 'Mots de la famille').checked).toBe(false);
      expect(texte(resume(montage.racine, 'mots'))).toBe('Aucune catégorie');
    });

    it('lance une partie sur une paire de la famille quand elle est seule cochée', async () => {
      const montage = await avecMotsFamille();
      await cliquer(montage, 'Tout cocher');
      await cliquer(montage, 'Tout décocher');

      await basculer(montage, 'Mots de la famille');
      expect(texte(resume(montage.racine, 'mots'))).toBe('Mots de la famille');
      await cliquer(montage, 'Lancer la partie');

      const session = TestBed.inject(SessionIntrusStore).session();
      expect(session?.configuration.categories).toEqual([ID_CATEGORIE_FAMILLE]);
      expect(session?.partie.paire.idCategorie).toBe(ID_CATEGORIE_FAMILLE);
      expect([session?.partie.paire.motCivil, session?.partie.paire.motIntrus].sort()).toEqual(
        MAMIE,
      );
    });
  });

  describe('volet de l’affichage du mot', () => {
    it('reprend le mode mémorisé dans son résumé', async () => {
      const { racine } = await monter(HUIT_JOUEURS, 'toucher');

      expect(texte(resume(racine, 'affichage'))).toBe('Toucher pour afficher');
    });

    it('met son résumé à jour quand on change de mode', async () => {
      const montage = await monter();

      await basculer(montage, 'Toucher pour afficher, toucher pour cacher');

      expect(texte(resume(montage.racine, 'affichage'))).toBe('Toucher pour afficher');
    });
  });

  describe('réglage des sons', () => {
    const OPTION = 'Sons';

    function ouvrirLeVolet(racine: HTMLElement): void {
      volet(racine, 'affichage').open = true;
    }

    it('est proposé à côté du réglage « Vibrations », coché par défaut et expliqué', async () => {
      const { racine } = await monter();
      ouvrirLeVolet(racine);

      expect(volet(racine, 'affichage').contains(champ(racine, OPTION))).toBe(true);
      expect(champ(racine, OPTION).closest('fieldset')).toBe(
        champ(racine, 'Vibrations').closest('fieldset'),
      );
      expect(champ(racine, OPTION).type).toBe('checkbox');
      expect(champ(racine, OPTION).checked).toBe(true);
      expect(rangee(racine, OPTION)).toContain(
        texte({ textContent: descriptionSons() } as Element),
      );
    });

    it('reprend le réglage mémorisé', async () => {
      const { racine } = await monter(HUIT_JOUEURS, 'maintenir', [], { sons: false });
      ouvrirLeVolet(racine);

      expect(champ(racine, OPTION).checked).toBe(false);
    });

    it('mémorise le réglage dès qu’on le change, sans toucher aux vibrations', async () => {
      const montage = await monter();
      ouvrirLeVolet(montage.racine);

      await basculer(montage, OPTION);
      expect(champ(montage.racine, OPTION).checked).toBe(false);
      expect(lireSons(montage.stockage)).toBe(false);
      expect(lireVibrations(montage.stockage)).toBe(true);

      await basculer(montage, OPTION);
      expect(champ(montage.racine, OPTION).checked).toBe(true);
      expect(lireSons(montage.stockage)).toBe(true);
    });

    it('n’est pas proposé sur un appareil sans Web Audio', async () => {
      const { racine } = await monter(HUIT_JOUEURS, 'maintenir', [], { saitSonner: false });
      ouvrirLeVolet(racine);

      expect(() => champ(racine, OPTION)).toThrow();
      expect(() => champ(racine, 'Vibrations')).not.toThrow();
    });

    it('reste proposé sur un appareil qui ne sait pas vibrer', async () => {
      const { racine } = await monter(HUIT_JOUEURS, 'maintenir', [], { saitVibrer: false });
      ouvrirLeVolet(racine);

      expect(champ(racine, OPTION).checked).toBe(true);
    });
  });

  describe('réglage des vibrations', () => {
    const OPTION = 'Vibrations';

    function ouvrirLeVolet(racine: HTMLElement): void {
      volet(racine, 'affichage').open = true;
    }

    it('est proposé à côté de l’affichage du mot, coché par défaut et expliqué', async () => {
      const { racine } = await monter();
      ouvrirLeVolet(racine);

      expect(volet(racine, 'affichage').contains(champ(racine, OPTION))).toBe(true);
      expect(champ(racine, OPTION).type).toBe('checkbox');
      expect(champ(racine, OPTION).checked).toBe(true);
      expect(rangee(racine, OPTION)).toContain(
        'Le téléphone vibre quand ton mot apparaît et à chaque révélation.',
      );
    });

    it('reprend le réglage mémorisé', async () => {
      const { racine } = await monter(HUIT_JOUEURS, 'maintenir', [], { vibrations: false });
      ouvrirLeVolet(racine);

      expect(champ(racine, OPTION).checked).toBe(false);
    });

    it('mémorise le réglage dès qu’on le change', async () => {
      const montage = await monter();
      ouvrirLeVolet(montage.racine);

      await basculer(montage, OPTION);
      expect(champ(montage.racine, OPTION).checked).toBe(false);
      expect(lireVibrations(montage.stockage)).toBe(false);

      await basculer(montage, OPTION);
      expect(champ(montage.racine, OPTION).checked).toBe(true);
      expect(lireVibrations(montage.stockage)).toBe(true);
    });

    it('n’est pas proposé sur un appareil qui ne sait pas vibrer', async () => {
      const { racine } = await monter(HUIT_JOUEURS, 'maintenir', [], { saitVibrer: false });
      ouvrirLeVolet(racine);

      expect(() => champ(racine, OPTION)).toThrow();
      expect(texte(volet(racine, 'affichage'))).not.toContain('Vibrations');
      expect(() => champ(racine, 'Maintenir appuyé')).not.toThrow();
    });
  });

  describe('ouverture des volets', () => {
    it('laisse plusieurs volets ouverts à la fois', async () => {
      const { racine } = await monter();

      // Des <details> qui partagent un attribut name se referment les uns les autres.
      for (const nom of ['roles', 'mots', 'affichage'] as const) {
        expect(volet(racine, nom).hasAttribute('name')).toBe(false);
      }
    });
  });

  describe('réglages retenus de la partie précédente', () => {
    const [, DEUXIEME] = DONNEES_INTRUS.categories.map((categorie) => categorie.id);
    const configuration = () => TestBed.inject(SessionIntrusStore).session()?.configuration;
    const RETENUS = {
      nombreIntrus: 2,
      joueurSansMot: true,
      dindon: true,
      inseparables: false,
      intrusLeSait: true,
      contrainteDuTour: true,
      minuteurDiscussion: 2,
      categories: [DEUXIEME],
    };

    it('reprend les rôles, les variantes et les catégories retenus', async () => {
      const montage = await monter(HUIT_JOUEURS, 'maintenir', [], { reglages: RETENUS });

      expect(texte(resume(montage.racine, 'roles'))).toBe(
        '2 intrus · joueur sans mot · provocateur',
      );
      expect(texte(resume(montage.racine, 'variantes'))).toBe(
        'L’intrus le sait · contrainte du tour · minuteur de 2 min',
      );
      await cliquer(montage, 'Lancer la partie');

      expect(configuration()).toEqual({
        prenoms: HUIT_JOUEURS,
        nombreIntrus: 2,
        joueurSansMot: true,
        dindon: true,
        inseparables: false,
        intrusLeSait: true,
        contrainteDuTour: true,
        minuteurDiscussion: 2,
        voteSecret: false,
        indicesChronometres: false,
        enqueteur: false,
        categories: [DEUXIEME],
      });
    });

    it('retombe sans erreur sur la valeur par défaut d’un rôle devenu impossible', async () => {
      const montage = await monter(CINQ_JOUEURS, 'maintenir', [], { reglages: RETENUS });

      expect(texte(resume(montage.racine, 'roles'))).toBe('1 intrus · joueur sans mot');
      await cliquer(montage, 'Lancer la partie');

      expect(configuration()).toMatchObject({
        nombreIntrus: 1,
        joueurSansMot: true,
        dindon: false,
        contrainteDuTour: true,
      });
    });

    it('oublie une catégorie qui n’existe plus, et coche les mots du jeu s’il n’en reste aucune', async () => {
      const montage = await monter(HUIT_JOUEURS, 'maintenir', [], {
        reglages: { ...RETENUS, categories: ['disparue', ID_CATEGORIE_FAMILLE] },
      });
      await cliquer(montage, 'Lancer la partie');

      expect(configuration()?.categories).toEqual(
        DONNEES_INTRUS.categories.map((categorie) => categorie.id),
      );
    });

    it('retient les réglages et L’intrus comme dernier jeu, au lancement', async () => {
      const montage = await monter();
      await basculer(montage, 'Ajouter un joueur sans mot');
      expect(lireDernierJeu(montage.stockage)).toBeNull();

      await cliquer(montage, 'Lancer la partie');

      expect(lireReglages(montage.stockage)).toMatchObject({
        nombreIntrus: 1,
        joueurSansMot: true,
        dindon: false,
      });
      expect(lireDernierJeu(montage.stockage)).toBe('intrus');
    });
  });
});
