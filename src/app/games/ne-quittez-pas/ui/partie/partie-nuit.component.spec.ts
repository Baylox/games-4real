import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ALEA } from '../../../../core/alea.token';
import { CLE_HISTORIQUE, estHistorique } from '../../../../core/historique/historique';
import { HORLOGE } from '../../../../core/horloge.token';
import { CLE_MODE_AFFICHAGE_MOT } from '../../../../core/preferences/affichage-mot';
import { ScoresService } from '../../../../core/scores/scores.service';
import { SonService } from '../../../../core/son/son.service';
import { sonDuMoment, type Son } from '../../../../core/son/sons';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { DELAI_ENTRE_DEUX_TOUCHERS } from '../../../../core/toucher/toucher';
import { VeilleService } from '../../../../core/veille/veille.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import {
  ALICE,
  ancienne,
  BRUNO,
  CHLOE,
  DAVID,
  demarrer,
  demarrerSansVol,
  direLeTuyau,
  EMMA,
  faireSonnerChez,
  finir,
  lireLesCartes,
  passerALAccusation,
  passerAuCompte,
  passerLaNuit,
  tenirLAppel,
} from '../../session/aides-test';
import { CLE_SESSION_NUIT } from '../../session/cles';
import { lireDejaVus } from '../../session/deja-vus';
import {
  commencerLaNuit,
  decrocher,
  passerALaDesignation,
  passerAuxAccuses,
  passerLaCarte,
  voirLaCarte,
} from '../../session/session';
import type { SessionNuit } from '../../session/types';
import { SessionNuitStore } from '../session-nuit.store';
import { PartieNuitComponent } from './partie-nuit.component';

interface Montage {
  readonly fixture: ComponentFixture<PartieNuitComponent>;
  readonly racine: HTMLElement;
  readonly stockage: Stockage;
  readonly sons: readonly Son[];
  readonly attendre: (millisecondes?: number) => void;
}

/** `session` à `null` : on repart du stockage tel qu'il est, comme après un rechargement. */
async function monter(
  session: SessionNuit | null,
  stockage: Stockage = creerStockageEnMemoire(),
): Promise<Montage> {
  if (session !== null) {
    stockage.ecrire(CLE_SESSION_NUIT, session);
  }
  let maintenant = 1_700_000_000_000;
  const sons: Son[] = [];
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: StockageService, useValue: stockage },
      { provide: ALEA, useValue: () => 0.4 },
      { provide: HORLOGE, useValue: () => maintenant },
      {
        provide: SonService,
        useValue: { disponible: true, jouer: (son: Son) => void sons.push(son) },
      },
      { provide: VibrationService, useValue: { disponible: true, vibrer: () => undefined } },
      {
        provide: VeilleService,
        useValue: { activer: () => undefined, desactiver: () => undefined },
      },
      SessionNuitStore,
    ],
  });
  const fixture = TestBed.createComponent(PartieNuitComponent);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return {
    fixture,
    racine: fixture.nativeElement as HTMLElement,
    stockage,
    sons,
    attendre: (millisecondes = 1_000) => {
      maintenant += millisecondes;
    },
  };
}

const elements = (racine: HTMLElement, testId: string): HTMLElement[] =>
  Array.from(racine.querySelectorAll<HTMLElement>(`[data-testid="${testId}"]`));

function element(racine: HTMLElement, testId: string): HTMLElement {
  const [trouve] = elements(racine, testId);
  if (trouve === undefined) {
    throw new Error(`Élément ${testId} introuvable`);
  }
  return trouve;
}

const propre = (texte: string | null | undefined): string =>
  texte?.replace(/\s+/g, ' ').trim() ?? '';

const textes = (racine: HTMLElement, testId: string): string[] =>
  elements(racine, testId).map((trouve) => propre(trouve.textContent));

function bouton(racine: HTMLElement, libelle: string): HTMLButtonElement {
  const trouve = Array.from(racine.querySelectorAll('button')).find(
    (candidat) => propre(candidat.textContent) === libelle,
  );
  if (trouve === undefined) {
    throw new Error(`Bouton « ${libelle} » introuvable`);
  }
  return trouve;
}

const titre = (racine: HTMLElement): string => propre(racine.querySelector('h1')?.textContent);

async function declencher({ fixture }: Montage, cible: HTMLElement, type: string): Promise<void> {
  cible.dispatchEvent(new Event(type, { bubbles: true }));
  await fixture.whenStable();
}

/** Un toucher, un peu après l'arrivée de l'écran. */
async function toucher(montage: Montage, cible: HTMLElement): Promise<void> {
  montage.attendre();
  cible.click();
  await montage.fixture.whenStable();
}

/**
 * Le joueur maintient le bouton sous la carte, un peu après l'arrivée de l'écran, puis le relâche :
 * chaque ligne de la carte.
 */
async function lire(montage: Montage): Promise<string[]> {
  montage.attendre();
  const appui = element(montage.racine, 'bouton-mot');
  await declencher(montage, appui, 'pointerdown');
  const lignes = Array.from(element(montage.racine, 'carte').children).map((ligne) =>
    propre(ligne.textContent),
  );
  await declencher(montage, appui, 'pointerup');
  return lignes;
}

function choix(racine: HTMLElement, prenom: string): HTMLElement {
  const trouve = elements(racine, 'choix').find((c) => propre(c.textContent).startsWith(prenom));
  if (trouve === undefined) {
    throw new Error(`Prénom ${prenom} introuvable`);
  }
  return trouve;
}

/** L'écran tel qu'on le voit par-dessus l'épaule, prénoms mis à part. */
const squelette = (racine: HTMLElement): string =>
  propre(racine.textContent)
    .replace(/Alice|Bruno|Chloé|David|Emma/g, '…')
    .replace(/\s/g, '');

const sonnerie = (): SessionNuit => commencerLaNuit(lireLesCartes());
const enPleinAppel = (premier = ALICE): SessionNuit =>
  decrocher(commencerLaNuit(lireLesCartes({ ...demarrer(), premier })), () => 0.4);

describe('PartieNuitComponent', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  describe('les cartes', () => {
    it('ne montrent le camp que pendant l’appui, avec le nom du complice', async () => {
      const montage = await monter(passerLaCarte(voirLaCarte(demarrer())));
      expect(titre(montage.racine)).toBe('Passe le téléphone à Bruno');
      expect(await lire(montage)).toEqual([
        'Voleur',
        'Avec Emma',
        'Tu as le droit de mentir. Conseil : essaie de décrocher, toi aussi.',
      ]);
      expect(elements(montage.racine, 'carte')).toHaveLength(0);
      expect(montage.racine.textContent).not.toContain('Emma');
    });

    it('un honnête lit combien de voleurs se cachent, jamais lesquels', async () => {
      expect(await lire(await monter(demarrer()))).toEqual([
        'Honnête',
        'Deux voleurs se cachent.',
        'Dis toujours la vérité. Conseil : méfie-toi de qui veut décrocher.',
      ]);
    });

    it('en mode toucher, la carte reste ouverte le temps qu’il faut', async () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_MODE_AFFICHAGE_MOT, 'toucher');
      const montage = await monter(demarrer(), stockage);
      montage.attendre();
      vi.useFakeTimers();
      try {
        element(montage.racine, 'bouton-mot').click();
        vi.advanceTimersByTime(60_000);
        montage.fixture.detectChanges();
        expect(elements(montage.racine, 'carte')).toHaveLength(1);
      } finally {
        vi.useRealTimers();
      }
    });

    it('se relisent pendant un débat, sans perdre le fil', async () => {
      const montage = await monter(passerLaNuit([]));
      const { racine } = montage;
      await toucher(montage, bouton(racine, 'Relire une carte'));
      expect(titre(racine)).toBe('Qui veut relire sa carte ?');
      await toucher(montage, choix(racine, 'Emma'));
      await toucher(montage, bouton(racine, 'Relire cette carte'));
      expect(titre(racine)).toBe('Passe le téléphone à Emma');
      expect(await lire(montage)).toContain('Avec Bruno');
      await toucher(montage, bouton(racine, 'Reprendre la partie'));
      expect(titre(racine)).toBe('Qui décroche ?');
    });
  });

  describe('l’appel', () => {
    it('sonne chez quelqu’un, au son du réglage « Sons »', async () => {
      const montage = await monter(lireLesCartes());
      const { racine } = montage;
      expect(elements(racine, 'annonce').length).toBe(5);
      await toucher(montage, bouton(racine, 'Commencer la nuit'));
      expect(titre(racine)).toBe('Le téléphone sonne');
      expect(textes(racine, 'appele')).toEqual(['Alice décroche.']);
      expect(textes(racine, 'moment')).toEqual(['Appel 1 sur 4']);
      expect(montage.sons).toEqual([sonDuMoment('sonnerie', true)]);
    });

    it('montre un téléphone décoratif pendant la sonnerie, et plus une fois décroché', async () => {
      const montage = await monter(sonnerie());
      const { racine } = montage;
      const [telephone] = elements(racine, 'telephone');
      expect(telephone?.getAttribute('aria-hidden')).toBe('true');
      const images = [...(telephone?.querySelectorAll('img') ?? [])];
      expect(images.map((image) => image.getAttribute('src'))).toEqual([
        'objets/telephone-corps.webp',
        'objets/telephone-combine.webp',
      ]);
      expect(images.map((image) => image.getAttribute('alt'))).toEqual(['', '']);
      await toucher(montage, bouton(racine, 'Décrocher'));
      expect(elements(racine, 'telephone')).toHaveLength(0);
    });

    it('avance question après question, jusqu’au récit', async () => {
      const montage = await monter(sonnerie());
      const { racine } = montage;
      await toucher(montage, bouton(racine, 'Décrocher'));
      const questions = [textes(racine, 'question')[0]];
      await toucher(montage, bouton(racine, 'J’ai répondu'));
      questions.push(textes(racine, 'question')[0]);
      await toucher(montage, bouton(racine, 'J’ai répondu'));
      const [tuyau] = textes(racine, 'tuyau');
      expect(tuyau).toMatch(/ et .*(= ?Même camp|≠ ?Camps opposés)/);
      expect(tuyau).not.toContain('Alice');
      await toucher(montage, bouton(racine, 'J’ai lu'));
      questions.push(textes(racine, 'question')[0]);
      await toucher(montage, bouton(racine, 'J’ai répondu'));
      expect(textes(racine, 'tuyau')).toEqual([tuyau]);
      expect(new Set(questions).size).toBe(3);
      await toucher(montage, bouton(racine, 'Raccrocher'));
      expect(titre(racine)).toBe('Alice raconte');
      expect(elements(racine, 'tuyau')).toHaveLength(0);
    });

    it('montre les mêmes écrans à un voleur et à un honnête', async () => {
      const parcourir = async (premier: number): Promise<string[]> => {
        const montage = await monter(enPleinAppel(premier));
        await toucher(montage, bouton(montage.racine, 'Reprendre l’appel'));
        const ecrans: string[] = [];
        for (const libelle of ['J’ai répondu', 'J’ai répondu', 'J’ai lu', 'J’ai répondu']) {
          ecrans.push(squelette(montage.racine));
          await toucher(montage, bouton(montage.racine, libelle));
        }
        ecrans.push(squelette(montage.racine));
        TestBed.resetTestingModule();
        return ecrans.map((ecran) =>
          ecran
            .replace(/=Mêmecamp|≠Campsopposés/, '?')
            .replace(
              /Tupeuxmodifierlecampoulesprénoms\.|Tudoisrespecterlecampetlesprénoms\./,
              'aide',
            ),
        );
      };
      const voleur = await parcourir(BRUNO);
      expect(voleur).toEqual(await parcourir(ALICE));
      expect(voleur.at(-1)).toContain('aide');
    });

    it('ne presse jamais : l’écran attend celui qui tient le téléphone', async () => {
      const montage = await monter(enPleinAppel());
      await toucher(montage, bouton(montage.racine, 'Reprendre l’appel'));
      const [question] = textes(montage.racine, 'question');
      vi.useFakeTimers();
      try {
        vi.advanceTimersByTime(600_000);
        montage.fixture.detectChanges();
        expect(textes(montage.racine, 'question')).toEqual([question]);
      } finally {
        vi.useRealTimers();
      }
    });

    it('se cache après un rechargement ou en arrière-plan, puis reprend au même endroit', async () => {
      const montage = await monter(enPleinAppel());
      const { racine } = montage;
      expect(titre(racine)).toBe('Passe le téléphone à Alice');
      expect(elements(racine, 'question')).toHaveLength(0);
      await toucher(montage, bouton(racine, 'Reprendre l’appel'));
      const [question] = textes(racine, 'question');
      document.dispatchEvent(new Event('visibilitychange'));
      await montage.fixture.whenStable();
      expect(elements(racine, 'question')).toHaveLength(0);
      await toucher(montage, bouton(racine, 'Reprendre l’appel'));
      expect(textes(racine, 'question')).toEqual([question]);
    });

    it('se cache quand on quitte l’écran de partie, puis rend le même tuyau', async () => {
      const montage = await monter(sonnerie());
      await toucher(montage, bouton(montage.racine, 'Décrocher'));
      await toucher(montage, bouton(montage.racine, 'J’ai répondu'));
      await toucher(montage, bouton(montage.racine, 'J’ai répondu'));
      const tuyau = textes(montage.racine, 'tuyau');
      expect(tuyau).toHaveLength(1);

      // Le store survit à l'écran, comme quand on revient par la navigation.
      montage.fixture.destroy();
      const fixture = TestBed.createComponent(PartieNuitComponent);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      const retour: Montage = { ...montage, fixture, racine: fixture.nativeElement as HTMLElement };
      expect(titre(retour.racine)).toBe('Passe le téléphone à Alice');
      expect(elements(retour.racine, 'tuyau')).toHaveLength(0);
      await toucher(retour, bouton(retour.racine, 'Reprendre l’appel'));
      expect(textes(retour.racine, 'tuyau')).toEqual(tuyau);
    });
  });

  describe('le récit', () => {
    it('attend deux prénoms et un camp, puis reste affiché', async () => {
      const montage = await monter(tenirLAppel(sonnerie()));
      const { racine } = montage;
      expect(elements(racine, 'choix')).toHaveLength(4);
      const valider = bouton(racine, 'Valider mon récit');
      await toucher(montage, choix(racine, 'Bruno'));
      await toucher(montage, choix(racine, 'Chloé'));
      expect(valider.disabled).toBe(true);
      await toucher(montage, bouton(racine, 'Camps opposés'));
      expect(valider.disabled).toBe(false);
      await toucher(montage, valider);
      expect(titre(racine)).toBe('Qui décroche ?');
      expect(textes(racine, 'recit').map((texte) => texte.replace(/\s/g, ''))).toEqual([
        'Aliceadit:BrunoetChloé≠Campsopposés',
      ]);
    });

    it('laisse relire le tuyau, une fois le téléphone repris en main', async () => {
      const montage = await monter(tenirLAppel(sonnerie()));
      const { racine } = montage;
      await toucher(montage, bouton(racine, 'Relire mon indice'));
      expect(elements(racine, 'tuyau')).toHaveLength(0);
      await toucher(montage, bouton(racine, 'Reprendre l’appel'));
      expect(elements(racine, 'tuyau')).toHaveLength(1);
      await toucher(montage, bouton(racine, 'Raccrocher'));
      expect(titre(racine)).toBe('Alice raconte');
    });

    it('explique quand deux prénoms ont déjà été dits ensemble', async () => {
      const dit = { paire: [BRUNO, EMMA], memeCamp: true } as const;
      const suite = direLeTuyau(tenirLAppel(sonnerie()), dit);
      const montage = await monter(tenirLAppel(faireSonnerChez(suite, DAVID)));
      const { racine } = montage;
      await toucher(montage, choix(racine, 'Emma'));
      await toucher(montage, choix(racine, 'Bruno'));
      await toucher(montage, bouton(racine, 'Même camp'));
      expect(propre(racine.querySelector('[role="alert"]')?.textContent)).toContain('déjà');
      expect(bouton(racine, 'Valider mon récit').disabled).toBe(true);
    });
  });

  describe('qui décroche', () => {
    it('se touche, se corrige, et sonne', async () => {
      const montage = await monter(passerLaNuit([]));
      const { racine } = montage;
      await toucher(montage, bouton(racine, 'Choisir qui décroche'));
      expect(elements(racine, 'choix')).toHaveLength(4);
      await toucher(montage, choix(racine, 'Bruno'));
      await toucher(montage, choix(racine, 'David'));
      await toucher(montage, bouton(racine, 'Faire sonner'));
      expect(textes(racine, 'appele')).toEqual(['David décroche.']);
      await toucher(montage, bouton(racine, 'Choisir quelqu’un d’autre'));
      expect(titre(racine)).toBe('Qui est le plus pointé ?');
    });

    it('en cas d’égalité, celui qui vient de raccrocher choisit à voix haute', async () => {
      const montage = await monter(passerLaNuit([BRUNO]));
      const { racine } = montage;
      await toucher(montage, bouton(racine, 'Choisir qui décroche'));
      expect(textes(racine, 'egalite')).toEqual([
        'En cas d’égalité, Bruno choisit à voix haute entre les plus pointés.',
      ]);
      expect(racine.textContent).not.toMatch(/tir\S+ au sort/);
    });

    it('propose des questions à celui qui vient de raccrocher, et rappelle de ne pas se pointer', async () => {
      const { racine } = await monter(passerLaNuit([BRUNO]));
      expect(propre(element(racine, 'question-de-table').textContent)).toContain(
        'Une question à Bruno',
      );
      expect(textes(racine, 'question-proposee')).toHaveLength(3);
      expect(textes(racine, 'pointer')[0]).toContain('Jamais soi-même.');
      TestBed.resetTestingModule();
      const premier = await monter(passerLaNuit([]));
      expect(textes(premier.racine, 'question-proposee')).toHaveLength(2);
    });

    it('une partie commencée avec trois appels annonce trois appels', async () => {
      const { racine } = await monter(lireLesCartes(ancienne(demarrer())));
      expect(textes(racine, 'annonce').join(' ')).toContain('trois fois');
    });
  });

  describe('au clavier ou au lecteur d’écran, le focus suit le titre', () => {
    /** Le bouton activé au clavier : il a le focus avant d'être touché. */
    async function activer(montage: Montage, libelle: string): Promise<void> {
      const cible = bouton(montage.racine, libelle);
      cible.focus();
      await toucher(montage, cible);
    }

    const titreFocalise = (racine: HTMLElement): void => {
      expect(document.activeElement).toBe(racine.querySelector('h1'));
    };

    it('après « Reprendre l’appel »', async () => {
      const montage = await monter(enPleinAppel());
      await activer(montage, 'Reprendre l’appel');
      expect(elements(montage.racine, 'question')).toHaveLength(1);
      titreFocalise(montage.racine);
    });
  });

  describe('l’aube', () => {
    it('compte les tableaux quand toute la table regarde', async () => {
      const montage = await monter(passerLaNuit([BRUNO, EMMA, CHLOE]));
      const { racine } = montage;
      expect(titre(racine)).toBe('C’est l’aube');
      expect(racine.textContent).not.toContain('disparu.');
      await toucher(montage, bouton(racine, 'Compter les tableaux'));
      expect(titre(racine)).toBe('Deux tableaux ont disparu.');
      const consigne = 'Accusez deux personnes parmi Alice, Bruno, Emma et Chloé.';
      expect(textes(racine, 'accusables')).toEqual([consigne]);
      await toucher(montage, bouton(racine, 'Chercher les voleurs'));
      expect(titre(racine)).toBe('Qui a volé ?');
      expect(textes(racine, 'accusables')).toEqual([consigne]);
      expect(elements(racine, 'recit')).toHaveLength(4);
    });

    it('nomme les seules personnes qu’on peut accuser', async () => {
      const { racine } = await monter(passerAuCompte([BRUNO, CHLOE, DAVID]));
      expect(titre(racine)).toBe('Un tableau a disparu.');
      expect(textes(racine, 'accusables')).toEqual([
        'Accusez une personne : Alice, Bruno, Chloé ou David.',
      ]);
    });

    it('demande autant de personnes que de tableaux, parmi celles qui ont décroché', async () => {
      const montage = await monter(passerAuxAccuses(passerALAccusation([BRUNO, EMMA, CHLOE])));
      const { racine } = montage;
      expect(elements(racine, 'choix')).toHaveLength(4);
      await toucher(montage, choix(racine, 'Bruno'));
      expect(bouton(racine, 'Accuser').disabled).toBe(true);
      await toucher(montage, choix(racine, 'Emma'));
      await toucher(montage, bouton(racine, 'Accuser'));
      expect(titre(racine)).toBe('Alice a décroché');
    });

    it('se rejoue sur une égalité, puis les voleurs s’échappent', async () => {
      const montage = await monter(passerAuxAccuses(passerALAccusation([BRUNO, CHLOE, DAVID])));
      const { racine } = montage;
      await toucher(montage, bouton(racine, 'Il y a égalité'));
      expect(textes(racine, 'moment')).toEqual(['Égalité : dernier essai']);
      await toucher(montage, bouton(racine, 'Désigner l’accusé'));
      await toucher(montage, bouton(racine, 'Encore une égalité'));
      for (const libelle of [...Array<string>(3).fill('Appel suivant'), 'Qui a gagné ?']) {
        await toucher(montage, bouton(racine, libelle));
      }
      expect(titre(racine)).toBe('Les voleurs gagnent');
      expect(textes(racine, 'chapeau-fin')).toEqual([
        'La table n’a pas su choisir. Les voleurs se sont échappés.',
      ]);
      expect(montage.sons).toEqual([sonDuMoment('fin', true)]);
    });

    it('passe au récit de la nuit quand rien n’a disparu', async () => {
      const montage = await monter(passerAuCompte([CHLOE, DAVID], demarrerSansVol()));
      await toucher(montage, bouton(montage.racine, 'Revoir la nuit'));
      expect(titre(montage.racine)).toBe('Alice a décroché');
      expect(textes(montage.racine, 'vol')).toEqual(['Rien n’a disparu.']);
    });
  });

  describe('la fin', () => {
    it('rejoue chaque appel : questions, vrai tuyau, récit, vol', async () => {
      const montage = await monter(passerAuxAccuses(passerALAccusation([BRUNO, CHLOE, DAVID])));
      const { racine } = montage;
      await toucher(montage, choix(racine, 'Bruno'));
      await toucher(montage, bouton(racine, 'Accuser'));
      expect(elements(racine, 'question-posee')).toHaveLength(3);
      expect(textes(racine, 'jugement')).toEqual(['C’était bien son indice.']);
      expect(textes(racine, 'vol')).toEqual(['Rien n’a disparu.']);
      await toucher(montage, bouton(racine, 'Appel suivant'));
      expect(titre(racine)).toBe('Bruno a décroché');
      expect(textes(racine, 'vol')).toEqual(['Un tableau a disparu.']);
    });

    it('donne le vainqueur, les voleurs et les accusés', async () => {
      const { racine, sons } = await monter(finir([BRUNO, CHLOE, DAVID], [BRUNO]));
      expect(titre(racine)).toBe('Les honnêtes gagnent');
      expect(textes(racine, 'chapeau-fin')).toEqual(['La table a trouvé le voleur.']);
      expect(textes(racine, 'voleur')).toEqual(['Bruno', 'Emma']);
      expect(textes(racine, 'accuse')).toEqual(['Bruno']);
      expect(elements(racine, 'appel-raconte')).toHaveLength(4);
      // Réafficher une partie déjà finie ne rejoue pas le son.
      expect(sons).toEqual([]);
    });

    it('ne touche ni au classement ni à l’historique', async () => {
      const montage = await monter(finir([BRUNO, CHLOE, DAVID], [CHLOE]));
      expect(titre(montage.racine)).toBe('Les voleurs gagnent');
      expect(TestBed.inject(ScoresService).classement()).toEqual([]);
      expect(montage.stockage.lire(CLE_HISTORIQUE, [], estHistorique)).toEqual([]);
    });

    it('« Rejouer » distribue une nouvelle nuit et retient les questions', async () => {
      const montage = await monter(finir([BRUNO, CHLOE, DAVID], [BRUNO]));
      await toucher(montage, bouton(montage.racine, 'Rejouer'));
      expect(titre(montage.racine)).toBe('Passe le téléphone à Alice');
      expect(lireDejaVus(montage.stockage).questions).toHaveLength(8);
    });

    it('un double toucher sur « Rejouer » n’ouvre pas la carte du premier joueur', async () => {
      const montage = await monter(finir([BRUNO, CHLOE, DAVID], [BRUNO]));
      const vibrer = vi.spyOn(TestBed.inject(VibrationService), 'vibrer');
      await toucher(montage, bouton(montage.racine, 'Rejouer'));
      expect(titre(montage.racine)).toBe('Passe le téléphone à Alice');

      const appui = element(montage.racine, 'bouton-mot');
      await declencher(montage, appui, 'pointerdown');

      expect(elements(montage.racine, 'carte')).toHaveLength(0);
      expect(vibrer).not.toHaveBeenCalled();
      await declencher(montage, appui, 'pointerup');
      expect(bouton(montage.racine, 'Joueur suivant').disabled).toBe(true);

      montage.attendre(DELAI_ENTRE_DEUX_TOUCHERS);
      await declencher(montage, appui, 'pointerdown');

      expect(elements(montage.racine, 'carte')).toHaveLength(1);
      expect(vibrer).toHaveBeenCalledTimes(1);
      await declencher(montage, appui, 'pointerup');
      expect(bouton(montage.racine, 'Joueur suivant').disabled).toBe(false);
    });

    it('« Retour à l’accueil » quitte la partie', async () => {
      const montage = await monter(finir([BRUNO, CHLOE, DAVID], [BRUNO]));
      const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      await toucher(montage, bouton(montage.racine, 'Retour à l’accueil'));
      expect(naviguer).toHaveBeenCalledWith(['/']);
      expect(TestBed.inject(SessionNuitStore).enCours()).toBe(false);
    });
  });

  it('ignore un double toucher à l’arrivée d’un écran', async () => {
    const montage = await monter(sonnerie());
    montage.attendre();
    bouton(montage.racine, 'Décrocher').click();
    await montage.fixture.whenStable();
    const [question] = textes(montage.racine, 'question');
    bouton(montage.racine, 'J’ai répondu').click();
    await montage.fixture.whenStable();
    expect(textes(montage.racine, 'question')).toEqual([question]);
  });

  it('un prénom ne va jamais sans la couleur de son joueur', async () => {
    for (const session of [
      demarrer(),
      sonnerie(),
      enPleinAppel(),
      tenirLAppel(sonnerie()),
      passerLaNuit([BRUNO]),
      passerALaDesignation(passerLaNuit([BRUNO])),
      passerAuCompte([BRUNO, CHLOE, DAVID]),
      passerALAccusation([BRUNO, EMMA, CHLOE]),
      finir([BRUNO, CHLOE, DAVID], [BRUNO]),
    ]) {
      const { racine } = await monter(session);
      const parcours = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
      for (let noeud = parcours.nextNode(); noeud !== null; noeud = parcours.nextNode()) {
        if (/Alice|Bruno|Chloé|David|Emma/.test(noeud.textContent ?? '')) {
          const repere = noeud.parentElement?.closest('app-prenom')?.querySelector('app-carte');
          expect(repere, noeud.textContent ?? '').toBeTruthy();
        }
      }
      TestBed.resetTestingModule();
    }
  });
});
