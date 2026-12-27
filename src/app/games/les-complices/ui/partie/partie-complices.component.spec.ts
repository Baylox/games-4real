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
  demarrer,
  ancienDebat,
  demarrerAncienne,
  FAUSSE,
  jouer,
  JUSTE,
  lireLesCartes,
  passerAuDebat,
  passerAuVote,
  toutLeMondeVote,
} from '../../session/aides-test';
import { CLE_SESSION_COMPLICES } from '../../session/cles';
import { lireDejaVus } from '../../session/deja-vus';
import { passerLaCarte, voirLaCarte, voter } from '../../session/session';
import type { SessionComplices } from '../../session/types';
import { SessionComplicesStore } from '../session-complices.store';
import { PartieComplicesComponent } from './partie-complices.component';

interface Montage {
  readonly fixture: ComponentFixture<PartieComplicesComponent>;
  readonly racine: HTMLElement;
  readonly stockage: Stockage;
  readonly sons: readonly Son[];
  readonly attendre: (millisecondes?: number) => void;
}

/** `session` à `null` : on repart du stockage tel qu'il est, comme après un rechargement. */
async function monter(
  session: SessionComplices | null,
  stockage: Stockage = creerStockageEnMemoire(),
): Promise<Montage> {
  if (session !== null) {
    stockage.ecrire(CLE_SESSION_COMPLICES, session);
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
      SessionComplicesStore,
    ],
  });
  const fixture = TestBed.createComponent(PartieComplicesComponent);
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
 * Un double toucher : un bouton touché un peu après l'arrivée de l'écran, puis, sans laisser passer
 * de temps, ce qui se trouve au même endroit sur l'écran suivant.
 */
async function toucherDeuxFois(
  montage: Montage,
  premier: HTMLElement,
  second: () => HTMLElement,
): Promise<void> {
  await toucher(montage, premier);
  second().click();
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

const choisis = (racine: HTMLElement): string[] =>
  elements(racine, 'choix')
    .filter((c) => c.getAttribute('aria-pressed') === 'true')
    .map((c) => propre(c.querySelector('app-prenom')?.textContent));

/** L'écran tel qu'on le voit par-dessus l'épaule, prénoms mis à part. */
const squelette = (racine: HTMLElement): string =>
  propre(racine.textContent)
    .replace(/Alice|Bruno|Chloé|David|Emma/g, '…')
    .replace(/\(toi\)/, '')
    .replace(/\s/g, '');

const chezBruno = (): SessionComplices => passerLaCarte(voirLaCarte(demarrer()));

describe('PartieComplicesComponent', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  describe('les cartes', () => {
    it('ne montrent le camp et l’alibi que pendant l’appui', async () => {
      const montage = await monter(chezBruno());
      expect(titre(montage.racine)).toBe('Passe le téléphone à Bruno');
      expect(montage.racine.textContent).not.toContain('casino');
      expect(await lire(montage)).toEqual([
        'Complice',
        'Vous étiez',
        'au casino',
        'Trouve l’autre complice. Conseil : méfie-toi des innocents, ils te piègent.',
      ]);
      expect(elements(montage.racine, 'carte')).toHaveLength(0);
      expect(montage.racine.textContent).not.toContain('casino');
    });

    it('un innocent lit le sien, et sa mission', async () => {
      expect(await lire(await monter(demarrer()))).toEqual([
        'Innocent',
        'Tu étais',
        'au zoo',
        'Trouve les deux complices. Conseil : fais semblant d’en être un, ils se tromperont.',
      ]);
    });

    it('montrent le même écran à tous, hors de la carte', async () => {
      const innocent = squelette((await monter(demarrer())).racine);
      TestBed.resetTestingModule();
      expect(squelette((await monter(chezBruno())).racine)).toBe(innocent);
    });

    it('se relisent autant qu’on veut avant de passer le téléphone', async () => {
      const montage = await monter(demarrer());
      expect(bouton(montage.racine, 'Joueur suivant').disabled).toBe(true);
      const lu = await lire(montage);
      expect(await lire(montage)).toEqual(lu);
      await toucher(montage, bouton(montage.racine, 'Joueur suivant'));
      expect(titre(montage.racine)).toBe('Passe le téléphone à Bruno');
    });

    it('en mode toucher, la carte reste ouverte le temps qu’il faut', async () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_MODE_AFFICHAGE_MOT, 'toucher');
      const montage = await monter(demarrer(), stockage);
      const appui = element(montage.racine, 'bouton-mot');
      montage.attendre();
      vi.useFakeTimers();
      try {
        appui.click();
        vi.advanceTimersByTime(60_000);
        montage.fixture.detectChanges();
        expect(elements(montage.racine, 'carte')).toHaveLength(1);
        appui.click();
        montage.fixture.detectChanges();
        expect(elements(montage.racine, 'carte')).toHaveLength(0);
      } finally {
        vi.useRealTimers();
      }
    });

    it('se cachent quand la page passe en arrière-plan', async () => {
      const montage = await monter(demarrer());
      await declencher(montage, element(montage.racine, 'bouton-mot'), 'pointerdown');
      document.dispatchEvent(new Event('visibilitychange'));
      await montage.fixture.whenStable();
      expect(elements(montage.racine, 'carte')).toHaveLength(0);
    });
  });

  describe('la discussion', () => {
    it('demande deux mots, ouvre la discussion, demande le dernier, puis mène au vote', async () => {
      const montage = await monter(lireLesCartes());
      const { racine } = montage;
      expect(titre(racine)).toBe('Un bruit');
      expect(textes(racine, 'moment')).toEqual(['Mot 1 sur 3']);
      expect(textes(racine, 'premier')).toEqual(['Chloé répond en premier.']);
      expect(propre(racine.textContent)).toContain(
        'Pense à ton alibi. Chacun dit un seul mot. Mentir est permis.',
      );
      await toucher(montage, bouton(racine, 'Mot suivant'));
      expect(titre(racine)).toBe('Une couleur');
      expect(textes(racine, 'premier')).toEqual(['Alice répond en premier.']);
      await toucher(montage, bouton(racine, 'Ouvrir la discussion'));
      expect(titre(racine)).toBe('Qui sont les deux complices ?');
      expect(textes(racine, 'moment')).toEqual(['Première discussion']);
      expect(propre(racine.textContent)).toContain(
        'Vous pouvez dire où vous étiez, en vrai ou en faux. Personne n’est obligé de répondre.',
      );
      await toucher(montage, bouton(racine, 'Dernier mot'));
      expect(titre(racine)).toBe('Un souvenir à rapporter');
      expect(textes(racine, 'moment')).toEqual(['Mot 3 sur 3']);
      expect(textes(racine, 'premier')).toEqual(['David répond en premier.']);
      expect(propre(racine.textContent)).toContain(
        'Chacun redit ses deux premiers mots, puis ajoute le nouveau.',
      );
      await toucher(montage, bouton(racine, 'Dernière discussion'));
      expect(titre(racine)).toBe('Qui sont les deux complices ?');
      expect(textes(racine, 'moment')).toEqual(['Dernière discussion']);
      await toucher(montage, bouton(racine, 'Passer au vote'));
      expect(titre(racine)).toBe('Passe le téléphone à Alice');
    });

    it('termine une partie enregistrée avec les deux questions d’avant', async () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_SESSION_COMPLICES, lireLesCartes(demarrerAncienne()));
      const montage = await monter(null, stockage);
      const { racine } = montage;
      expect(titre(racine)).toBe('Qu’est-ce qui sentait fort ?');
      expect(textes(racine, 'moment')).toEqual(['Mot 1 sur 2']);
      await toucher(montage, bouton(racine, 'Mot suivant'));
      await toucher(montage, bouton(racine, 'Dernière discussion'));
      await toucher(montage, bouton(racine, 'Passer au vote'));
      for (const suite of [...Array<string>(4).fill('Joueur suivant'), 'Finir le vote']) {
        await toucher(montage, choix(racine, 'Bruno'));
        await toucher(montage, choix(racine, 'Emma'));
        await toucher(montage, bouton(racine, suite));
      }
      await toucher(montage, bouton(racine, 'Voir la vérité'));
      expect(textes(racine, 'verdict')).toEqual(['Trois contre deux : les innocents gagnent.']);
    });

    it('mène au vote une partie enregistrée au débat, dans l’ancien ordre', async () => {
      const montage = await monter(ancienDebat());
      await toucher(montage, bouton(montage.racine, 'Passer au vote'));
      expect(titre(montage.racine)).toBe('Passe le téléphone à Alice');
    });

    it('laisse relire une carte sans perdre le fil', async () => {
      const montage = await monter(passerAuDebat());
      const { racine } = montage;
      await toucher(montage, bouton(racine, 'Relire une carte'));
      expect(titre(racine)).toBe('Qui veut relire sa carte ?');
      await toucher(montage, choix(racine, 'Emma'));
      expect(titre(racine)).toBe('Passe le téléphone à Emma');
      expect(racine.textContent).not.toContain('casino');
      expect(await lire(montage)).toContain('au casino');
      await toucher(montage, bouton(racine, 'Reprendre la discussion'));
      expect(titre(racine)).toBe('Qui sont les deux complices ?');
    });

    it('un double toucher sur « Mot suivant » ne saute pas la deuxième question', async () => {
      const montage = await monter(lireLesCartes());
      const { racine } = montage;
      await toucherDeuxFois(montage, bouton(racine, 'Mot suivant'), () =>
        bouton(racine, 'Ouvrir la discussion'),
      );
      expect(titre(racine)).toBe('Une couleur');
      expect(textes(racine, 'moment')).toEqual(['Mot 2 sur 3']);
    });

    it('un double toucher sur « Relire une carte » ne choisit personne', async () => {
      const montage = await monter(passerAuDebat());
      const { racine } = montage;
      await toucherDeuxFois(montage, bouton(racine, 'Relire une carte'), () =>
        choix(racine, 'Alice'),
      );
      expect(titre(racine)).toBe('Qui veut relire sa carte ?');
    });

    describe('au clavier', () => {
      /** Un vrai toucher pose le focus sur le bouton avant le clic. */
      async function toucherAvecFocus(montage: Montage, libelle: string): Promise<void> {
        montage.attendre();
        const cible = bouton(montage.racine, libelle);
        cible.focus();
        cible.click();
        await montage.fixture.whenStable();
      }

      const h1 = (racine: HTMLElement): HTMLElement | null => racine.querySelector('h1');

      it('après « Mot suivant », le focus passe au titre du nouveau mot', async () => {
        const montage = await monter(lireLesCartes());
        const { racine } = montage;
        await toucherAvecFocus(montage, 'Mot suivant');
        expect(titre(racine)).toBe('Une couleur');
        expect(document.activeElement).toBe(h1(racine));
      });

      it('au passage du dernier mot au débat, le focus est aussi sur le titre', async () => {
        const montage = await monter(lireLesCartes());
        const { racine } = montage;
        await toucherAvecFocus(montage, 'Mot suivant');
        await toucherAvecFocus(montage, 'Ouvrir la discussion');
        expect(titre(racine)).toBe('Qui sont les deux complices ?');
        expect(document.activeElement).toBe(h1(racine));
      });

      it('le focus ne bouge pas tant que personne ne touche rien', async () => {
        const montage = await monter(lireLesCartes());
        const { racine } = montage;
        bouton(racine, 'Relire une carte').focus();
        montage.attendre();
        await montage.fixture.whenStable();
        expect(document.activeElement).toBe(bouton(racine, 'Relire une carte'));
      });
    });

    it('laisse renoncer à relire', async () => {
      const montage = await monter(lireLesCartes());
      await toucher(montage, bouton(montage.racine, 'Relire une carte'));
      await toucher(montage, bouton(montage.racine, 'Reprendre la discussion'));
      expect(titre(montage.racine)).toBe('Un bruit');
    });
  });

  describe('le vote', () => {
    it('demande deux prénoms à tout le monde, le sien compris', async () => {
      const montage = await monter(passerAuVote());
      const { racine } = montage;
      expect(elements(racine, 'choix')).toHaveLength(5);
      expect(textes(racine, 'consigne-vote')).toEqual([
        'Touche les deux complices. Si tu en es un, touche ton prénom et celui de l’autre.',
      ]);
      expect(propre(choix(racine, 'Alice').textContent)).toContain('(toi)');
      expect(propre(choix(racine, 'Bruno').textContent)).not.toContain('(toi)');
      expect(bouton(racine, 'Joueur suivant').disabled).toBe(true);
      await toucher(montage, choix(racine, 'Alice'));
      expect(bouton(racine, 'Joueur suivant').disabled).toBe(true);
      await toucher(montage, choix(racine, 'David'));
      expect(choisis(racine)).toEqual(['Alice', 'David']);
      expect(bouton(racine, 'Joueur suivant').disabled).toBe(false);
    });

    it('un prénom retouché s’enlève, un troisième remplace le plus ancien', async () => {
      const montage = await monter(passerAuVote());
      const { racine } = montage;
      await toucher(montage, choix(racine, 'Alice'));
      await toucher(montage, choix(racine, 'Alice'));
      expect(choisis(racine)).toEqual([]);
      for (const prenom of ['Emma', 'Bruno', 'Chloé']) {
        await toucher(montage, choix(racine, prenom));
      }
      expect(choisis(racine)).toEqual(['Bruno', 'Chloé']);
    });

    it('annonce aux lecteurs d’écran chaque choix, chaque retrait et le décompte', async () => {
      const montage = await monter(passerAuVote());
      const { racine } = montage;
      const annonce = (): string => propre(element(racine, 'annonce-vote').textContent);
      expect(element(racine, 'annonce-vote').getAttribute('role')).toBe('status');
      expect(annonce()).toBe('');
      await toucher(montage, choix(racine, 'Emma'));
      expect(annonce()).toBe('Tu choisis Emma. 1 choix sur 2.');
      await toucher(montage, choix(racine, 'Bruno'));
      await toucher(montage, choix(racine, 'Chloé'));
      expect(annonce()).toBe('Tu enlèves Emma et tu choisis Chloé. 2 choix sur 2.');
      expect(racine.querySelectorAll('[data-testid="choix"][aria-pressed="true"]')).toHaveLength(2);
      await toucher(montage, choix(racine, 'Bruno'));
      expect(annonce()).toBe('Tu enlèves Bruno. 1 choix sur 2.');
    });

    it('vide l’annonce quand le téléphone passe au votant suivant', async () => {
      const montage = await monter(passerAuVote());
      const { racine } = montage;
      await toucher(montage, choix(racine, 'Chloé'));
      await toucher(montage, choix(racine, 'David'));
      await toucher(montage, bouton(racine, 'Joueur suivant'));
      expect(titre(racine)).toBe('Passe le téléphone à Bruno');
      expect(propre(element(racine, 'annonce-vote').textContent)).toBe('');
    });

    it('passe au suivant sans garder trace du vote, sur le même écran pour tous', async () => {
      const montage = await monter(passerAuVote());
      const { racine } = montage;
      const innocent = squelette(racine);
      await toucher(montage, choix(racine, 'Chloé'));
      await toucher(montage, choix(racine, 'David'));
      await toucher(montage, bouton(racine, 'Joueur suivant'));
      expect(titre(racine)).toBe('Passe le téléphone à Bruno');
      expect(choisis(racine)).toEqual([]);
      expect(squelette(racine)).toBe(innocent);
    });

    it('ignore un double toucher à l’arrivée d’un écran', async () => {
      const montage = await monter(passerAuVote());
      const { racine, fixture } = montage;
      montage.attendre();
      for (let fois = 0; fois < 2; fois++) {
        choix(racine, 'Bruno').click();
        choix(racine, 'Emma').click();
        await fixture.whenStable();
        bouton(racine, 'Joueur suivant').click();
        await fixture.whenStable();
      }
      expect(titre(racine)).toBe('Passe le téléphone à Bruno');
    });

    it('reprend au même votant après un rechargement, rien de touché d’avance', async () => {
      const { stockage } = await monter(voter(passerAuVote(), JUSTE));
      TestBed.resetTestingModule();
      const { racine } = await monter(null, stockage);
      expect(titre(racine)).toBe('Passe le téléphone à Bruno');
      expect(choisis(racine)).toEqual([]);
    });
  });

  describe('la fin', () => {
    it('attend que toute la table regarde', async () => {
      const montage = await monter(toutLeMondeVote([JUSTE, JUSTE, FAUSSE, FAUSSE, JUSTE]));
      const { racine } = montage;
      expect(titre(racine)).toBe('Tout le monde a voté');
      expect(racine.textContent).not.toContain('casino');
      await toucher(montage, bouton(racine, 'Voir la vérité'));
      expect(titre(racine)).toBe('Bruno et Emma étaient complices');
      expect(montage.sons).toEqual([sonDuMoment('fin', true)]);
    });

    it('dit les complices et leur lieu, puis le compte en noms', async () => {
      const { racine, sons } = await monter(jouer([JUSTE, JUSTE, [0, 3], [0, 1], JUSTE]));
      expect(titre(racine)).toBe('Bruno et Emma étaient complices');
      expect(textes(racine, 'alibi-commun')).toEqual(['Leur alibi : au casino.']);
      expect(textes(racine, 'piege')).toEqual([]);
      expect(textes(racine, 'compte')).toEqual([
        'Ont trouvé la paire : Bruno et Emma chez les complices, Alice chez les innocents.',
      ]);
      expect(textes(racine, 'verdict')).toEqual(['Deux contre un : les complices gagnent.']);
      expect(textes(racine, 'alibi')).toEqual([
        'Alice au zoo',
        'Bruno au casino',
        'Chloé au bowling',
        'David dans un phare',
        'Emma au casino',
      ]);
      // Réafficher une partie déjà finie ne rejoue pas le son.
      expect(sons).toEqual([]);
    });

    it('met le piège avant le compte, avec le vrai lieu de celui qui a menti', async () => {
      const { racine } = await monter(jouer([JUSTE, [1, 2], FAUSSE, FAUSSE, JUSTE]));
      expect(textes(racine, 'piege')).toEqual([
        'Bruno a pris Chloé pour l’autre complice. Chloé était au bowling.',
      ]);
      expect(textes(racine, 'compte')).toEqual([
        'Ont trouvé la paire : Emma chez les complices, Alice chez les innocents.',
      ]);
      expect(textes(racine, 'verdict')).toEqual(['Un partout : les innocents gagnent.']);
      const ordre = Array.from(
        racine.querySelectorAll<HTMLElement>('h1, [data-testid]'),
        (e) => e.dataset['testid'] ?? 'complices',
      ).filter((nom) => ['complices', 'alibi-commun', 'piege', 'compte', 'verdict'].includes(nom));
      expect(ordre).toEqual(['complices', 'alibi-commun', 'piege', 'compte', 'verdict']);
    });

    it('nomme les deux complices trompés par le même innocent', async () => {
      const { racine } = await monter(jouer([JUSTE, [1, 2], JUSTE, JUSTE, [2, 4]]));
      expect(textes(racine, 'piege')).toEqual([
        'Bruno et Emma ont pris Chloé pour l’autre complice. Chloé était au bowling.',
      ]);
      expect(textes(racine, 'compte')).toEqual([
        'Ont trouvé la paire : Alice, Chloé et David chez les innocents, aucun complice.',
      ]);
    });

    it('dit quand aucun innocent, ou personne, n’a trouvé', async () => {
      const complices = await monter(jouer([FAUSSE, JUSTE, FAUSSE, FAUSSE, FAUSSE]));
      expect(textes(complices.racine, 'compte')).toEqual([
        'Ont trouvé la paire : Bruno chez les complices, aucun innocent.',
      ]);
      TestBed.resetTestingModule();
      const personne = await monter(jouer([FAUSSE, FAUSSE, FAUSSE, FAUSSE, FAUSSE]));
      expect(textes(personne.racine, 'compte')).toEqual(['Personne n’a trouvé la paire.']);
      expect(textes(personne.racine, 'verdict')).toEqual(['Zéro partout : les innocents gagnent.']);
    });

    it('ne touche ni au classement ni à l’historique', async () => {
      const montage = await monter(toutLeMondeVote([JUSTE, JUSTE, JUSTE, JUSTE, JUSTE]));
      await toucher(montage, bouton(montage.racine, 'Voir la vérité'));
      expect(TestBed.inject(ScoresService).classement()).toEqual([]);
      expect(montage.stockage.lire(CLE_HISTORIQUE, [], estHistorique)).toEqual([]);
    });

    it('« Rejouer » distribue une nouvelle partie et retient ce qui est passé', async () => {
      const montage = await monter(jouer([JUSTE, JUSTE, JUSTE, JUSTE, JUSTE]));
      await toucher(montage, bouton(montage.racine, 'Rejouer'));
      expect(titre(montage.racine)).toBe('Passe le téléphone à Alice');
      expect(lireDejaVus(montage.stockage).alibis).toHaveLength(4);
      expect(lireDejaVus(montage.stockage).questions).toHaveLength(2);
      expect(lireDejaVus(montage.stockage).relances).toHaveLength(1);
    });

    it('un double toucher sur « Rejouer » n’ouvre pas la carte du premier joueur', async () => {
      const montage = await monter(jouer([JUSTE, JUSTE, JUSTE, JUSTE, JUSTE]));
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

    it('un double toucher sur « Finir le vote » ne dévoile pas la vérité', async () => {
      const montage = await monter(toutLeMondeVote([JUSTE, JUSTE, JUSTE, JUSTE]));
      const { racine } = montage;
      montage.attendre();
      choix(racine, 'Bruno').click();
      choix(racine, 'Emma').click();
      await montage.fixture.whenStable();
      await toucherDeuxFois(montage, bouton(racine, 'Finir le vote'), () =>
        bouton(racine, 'Voir la vérité'),
      );
      expect(titre(racine)).toBe('Tout le monde a voté');
    });

    it('un double toucher sur « Voir la vérité » ne quitte pas l’écran de fin', async () => {
      const montage = await monter(toutLeMondeVote([JUSTE, JUSTE, JUSTE, JUSTE, JUSTE]));
      const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      await toucherDeuxFois(montage, bouton(montage.racine, 'Voir la vérité'), () =>
        bouton(montage.racine, 'Retour à l’accueil'),
      );
      expect(titre(montage.racine)).toBe('Bruno et Emma étaient complices');
      expect(naviguer).not.toHaveBeenCalled();
      expect(TestBed.inject(SessionComplicesStore).enCours()).toBe(true);
    });

    it('« Retour à l’accueil » quitte la partie', async () => {
      const montage = await monter(jouer([JUSTE, JUSTE, JUSTE, JUSTE, JUSTE]));
      const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      await toucher(montage, bouton(montage.racine, 'Retour à l’accueil'));
      expect(naviguer).toHaveBeenCalledWith(['/']);
      expect(TestBed.inject(SessionComplicesStore).enCours()).toBe(false);
    });
  });

  it('un prénom ne va jamais sans la couleur de son joueur', async () => {
    for (const session of [
      demarrer(),
      lireLesCartes(),
      passerAuVote(),
      jouer([FAUSSE, [1, 2], FAUSSE, FAUSSE, [0, 3]]),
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
