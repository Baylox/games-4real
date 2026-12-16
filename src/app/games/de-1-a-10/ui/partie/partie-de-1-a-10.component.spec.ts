import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ALEA } from '../../../../core/alea.token';
import { CLE_HISTORIQUE, estHistorique } from '../../../../core/historique/historique';
import { HORLOGE } from '../../../../core/horloge.token';
import {
  CLE_MODE_AFFICHAGE_MOT,
  DELAI_MASQUAGE_MS,
  type ModeAffichageMot,
} from '../../../../core/preferences/affichage-mot';
import { ScoresService } from '../../../../core/scores/scores.service';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VeilleService } from '../../../../core/veille/veille.service';
import type { Alea, Configuration } from '../../domaine/types';
import { CLE_SESSION_DE_1_A_10, CLE_THEMES_JOUES_DE_1_A_10 } from '../../session/cles';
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
import { echelleDuTheme } from '../libelles';
import { SessionDe1A10Store } from '../session-de-1-a-10.store';
import { PartieDe1A10Component } from './partie-de-1-a-10.component';

function alea(graine: number): Alea {
  let etat = graine;
  return () => {
    etat = (etat * 16807) % 2147483647;
    return (etat - 1) / 2147483646;
  };
}

const DEBUT = 1_700_000_000_000;
/** Bien après le délai anti double toucher. */
const PLUS_TARD = 5_000;

const CONFIGURATION: Configuration = { prenoms: ['Alice', 'Bruno', 'Chloé', 'David'], manches: 3 };

/** Alice 7, Bruno 2, Chloé 10, David 4 : l'ordre juste est Bruno, David, Alice, Chloé. */
const NUMEROS = [7, 2, 10, 4];
const ORDRE_JUSTE = ['Bruno', 'David', 'Alice', 'Chloé'];

function aLaLecture(configuration = CONFIGURATION): SessionDe1A10 {
  return { ...demarrerSession(configuration, THEMES_DE_1_A_10, [], alea(1)), numeros: NUMEROS };
}

function toutLeMondeALu(session = aLaLecture()): SessionDe1A10 {
  let courante = session;
  while (courante.etape.phase === 'lecture') {
    courante = joueurSuivant(voirNumero(courante));
  }
  return courante;
}

function auRangement(session = aLaLecture()): SessionDe1A10 {
  return passerAuRangement(toutLeMondeALu(session));
}

/** Manche rangée dans l'ordre de la tablée, donc de travers. */
function revelee(session = aLaLecture()): SessionDe1A10 {
  return validerLOrdre(auRangement(session));
}

/** Dernière manche, au rangement : les deux premières ont été rangées dans l'ordre de la tablée. */
function derniereMancheAuRangement(): SessionDe1A10 {
  let session = mancheSuivante(revelee(), THEMES_DE_1_A_10, alea(3));
  session = mancheSuivante(revelee({ ...session, numeros: NUMEROS }), THEMES_DE_1_A_10, alea(4));
  return auRangement({ ...session, numeros: NUMEROS });
}

interface Montage {
  readonly fixture: ComponentFixture<PartieDe1A10Component>;
  readonly racine: HTMLElement;
  readonly store: SessionDe1A10Store;
  readonly stockage: Stockage;
  /** Les appels au verrou de veille, dans l'ordre. */
  readonly veille: readonly string[];
  /** Fait passer du temps : plus que le délai anti double toucher, par défaut. */
  readonly attendre: (millisecondes?: number) => void;
}

interface Appareil {
  readonly mode?: ModeAffichageMot;
  readonly stockage?: Stockage;
}

/** `session` à `null` : on repart du stockage tel qu'il est, comme après un rechargement. */
async function monter(
  session: SessionDe1A10 | null,
  { mode, stockage = creerStockageEnMemoire() }: Appareil = {},
): Promise<Montage> {
  if (session !== null) {
    stockage.ecrire(CLE_SESSION_DE_1_A_10, session);
  }
  if (mode !== undefined) {
    stockage.ecrire(CLE_MODE_AFFICHAGE_MOT, mode);
  }
  let maintenant = DEBUT;
  const veille: string[] = [];
  const doublureVeille: Pick<VeilleService, 'activer' | 'desactiver'> = {
    activer: () => void veille.push('activer'),
    desactiver: () => void veille.push('desactiver'),
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: StockageService, useValue: stockage },
      { provide: ALEA, useValue: alea(7) },
      { provide: HORLOGE, useValue: () => maintenant },
      { provide: VeilleService, useValue: doublureVeille },
      SessionDe1A10Store,
    ],
  });
  const fixture = TestBed.createComponent(PartieDe1A10Component);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return {
    fixture,
    racine: fixture.nativeElement as HTMLElement,
    store: TestBed.inject(SessionDe1A10Store),
    stockage,
    veille,
    attendre: (millisecondes = PLUS_TARD) => {
      maintenant += millisecondes;
    },
  };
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

const propre = (valeur: string | null | undefined): string =>
  valeur?.replace(/[ \t\r\n]+/g, ' ').trim() ?? '';

const texte = (racine: HTMLElement, testId: string): string =>
  propre(element(racine, testId).textContent);

const textes = (racine: HTMLElement, testId: string): string[] =>
  Array.from(racine.querySelectorAll(`[data-testid="${testId}"]`)).map((trouve) =>
    propre(trouve.textContent),
  );

/** Le bouton de l'écran qui porte ce libellé, visible ou réservé au lecteur d'écran. */
function bouton(racine: HTMLElement, libelle: string): HTMLButtonElement {
  const trouve = Array.from(racine.querySelectorAll('button')).find(
    (candidat) =>
      candidat.closest('dialog') === null &&
      (propre(candidat.textContent) === libelle || candidat.getAttribute('aria-label') === libelle),
  );
  if (trouve === undefined) {
    throw new Error(`Bouton « ${libelle} » introuvable`);
  }
  return trouve;
}

async function declencher(montage: Montage, cible: HTMLElement, type: string): Promise<void> {
  cible.dispatchEvent(new Event(type, { bubbles: true }));
  await montage.fixture.whenStable();
}

/** Touche un bouton une fois passé le délai anti double toucher. */
async function toucher(montage: Montage, libelle: string): Promise<void> {
  montage.attendre();
  bouton(montage.racine, libelle).click();
  await montage.fixture.whenStable();
}

/** Lit son numéro en maintenant le bouton, le relâche, et rend le numéro lu. */
async function lireSonNumero(montage: Montage): Promise<string> {
  const zone = element(montage.racine, 'bouton-mot');
  await declencher(montage, zone, 'pointerdown');
  const numero = texte(montage.racine, 'numero');
  await declencher(montage, zone, 'pointerup');
  return numero;
}

/** Range les joueurs comme le ferait le capitaine : uniquement avec les boutons « Monter ». */
async function ranger(montage: Montage, voulu: readonly string[]): Promise<void> {
  for (const [place, prenom] of voulu.entries()) {
    while (textes(montage.racine, 'prenom-a-ranger').indexOf(prenom) > place) {
      bouton(montage.racine, `Monter ${prenom}`).click();
      await montage.fixture.whenStable();
    }
  }
}

function sessionEnregistree(stockage: Stockage): SessionDe1A10 {
  const session = stockage.lire<SessionDe1A10 | null>(
    CLE_SESSION_DE_1_A_10,
    null,
    (valeur): valeur is SessionDe1A10 | null => valeur === null || estSessionDe1A10(valeur),
  );
  if (session === null) {
    throw new Error('Aucune session enregistrée');
  }
  return session;
}

/** Place, prénom, numéro, état et points de chaque ligne de la révélation, dans l'ordre affiché. */
const placesRevelees = (racine: HTMLElement): string[][] =>
  Array.from(racine.querySelectorAll<HTMLElement>('[data-testid="place-revelee"]')).map((ligne) =>
    ['place-prenom', 'place-numero', 'place-etat', 'place-points'].map((testId) =>
      texte(ligne, testId),
    ),
  );

describe('PartieDe1A10Component', () => {
  afterEach(() => {
    vi.useRealTimers();
    TestBed.resetTestingModule();
  });

  describe('lecture du numéro', () => {
    it('donne le téléphone au capitaine, avec le thème et son échelle', async () => {
      const session = aLaLecture();
      const { racine } = await monter(session);

      expect(texte(racine, 'titre-lecture')).toBe('Passe le téléphone à Alice');
      expect(texte(racine, 'manche')).toBe('Manche 1 sur 3');
      expect(texte(racine, 'capitaine')).toBe('Capitaine\u00a0: Alice');
      expect(texte(racine, 'theme')).toBe(session.theme.sujet);
      expect(texte(racine, 'echelle')).toBe(echelleDuTheme(session.theme));
    });

    it('n’affiche le numéro que pendant l’appui, et le retire du DOM dès le relâchement', async () => {
      const montage = await monter(aLaLecture());
      const zone = element(montage.racine, 'bouton-mot');

      for (const relachement of ['pointerup', 'pointercancel', 'pointerleave']) {
        expect(absent(montage.racine, 'numero')).toBe(true);

        await declencher(montage, zone, 'pointerdown');
        expect(texte(montage.racine, 'numero')).toBe('7');

        await declencher(montage, zone, relachement);
        expect(absent(montage.racine, 'numero')).toBe(true);
      }
    });

    it('affiche le numéro dans la papillote, au-dessus du bouton d’appui', async () => {
      const montage = await monter(aLaLecture());
      const zone = element(montage.racine, 'bouton-mot');
      const papillote = element(montage.racine, 'papillote-numero');

      await declencher(montage, zone, 'pointerdown');

      const numero = element(montage.racine, 'numero');
      expect(papillote.contains(numero)).toBe(true);
      expect(zone.contains(numero)).toBe(false);
      expect(papillote.compareDocumentPosition(zone) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(
        0,
      );
    });

    it('ne montre rien quand on appuie sur la papillote', async () => {
      const montage = await monter(aLaLecture());

      await declencher(montage, element(montage.racine, 'papillote-numero'), 'pointerdown');
      await declencher(montage, element(montage.racine, 'papillote-numero'), 'click');

      expect(absent(montage.racine, 'numero')).toBe(true);
      expect(bouton(montage.racine, 'Joueur suivant').disabled).toBe(true);
    });

    it('dit sur le bouton d’appui quoi faire, puis comment cacher le numéro', async () => {
      const montage = await monter(aLaLecture());
      const zone = element<HTMLButtonElement>(montage.racine, 'bouton-mot');
      expect(zone.tagName).toBe('BUTTON');
      expect(propre(zone.textContent)).toBe('Maintiens ici pour lire ton numéro');
      expect(zone.getAttribute('aria-pressed')).toBe('false');

      await declencher(montage, zone, 'pointerdown');

      expect(propre(zone.textContent)).toBe('Relâche pour cacher ton numéro');
      expect(zone.getAttribute('aria-pressed')).toBe('true');
    });

    it('montre aussi le numéro tant qu’Espace est maintenu au clavier', async () => {
      const montage = await monter(aLaLecture());
      const zone = element(montage.racine, 'bouton-mot');

      zone.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
      await montage.fixture.whenStable();
      expect(texte(montage.racine, 'numero')).toBe('7');

      zone.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }));
      await montage.fixture.whenStable();
      expect(absent(montage.racine, 'numero')).toBe(true);
    });

    it('ne laisse pas passer le téléphone tant que le joueur n’a pas vu son numéro', async () => {
      const montage = await monter(aLaLecture());
      expect(bouton(montage.racine, 'Joueur suivant').disabled).toBe(true);

      await lireSonNumero(montage);

      expect(bouton(montage.racine, 'Joueur suivant').disabled).toBe(false);
      expect(sessionEnregistree(montage.stockage).etape).toEqual({
        phase: 'lecture',
        joueur: 0,
        vu: true,
      });
    });

    it('passe au voisin, qui ne voit que son propre numéro', async () => {
      const montage = await monter(aLaLecture());
      expect(await lireSonNumero(montage)).toBe('7');

      await toucher(montage, 'Joueur suivant');

      expect(texte(montage.racine, 'titre-lecture')).toBe('Passe le téléphone à Bruno');
      expect(texte(montage.racine, 'capitaine')).toBe('Capitaine\u00a0: Alice');
      expect(absent(montage.racine, 'numero')).toBe(true);
      expect(bouton(montage.racine, 'Joueur suivant').disabled).toBe(true);
      expect(await lireSonNumero(montage)).toBe('2');
    });

    it('fait lire toute la table, puis laisse la parole', async () => {
      const montage = await monter(aLaLecture());
      const lus: string[] = [];

      for (const suite of ['Joueur suivant', 'Joueur suivant', 'Joueur suivant']) {
        lus.push(await lireSonNumero(montage));
        await toucher(montage, suite);
      }
      expect(texte(montage.racine, 'titre-lecture')).toBe('Passe le téléphone à David');
      lus.push(await lireSonNumero(montage));
      await toucher(montage, 'Tout le monde a lu');

      expect(lus).toEqual(['7', '2', '10', '4']);
      expect(texte(montage.racine, 'titre-reponses')).toBe('À vous de parler');
    });

    describe('réglage « toucher pour afficher »', () => {
      it('affiche le numéro au toucher et le cache au toucher suivant', async () => {
        const montage = await monter(aLaLecture(), { mode: 'toucher' });
        const zone = element(montage.racine, 'bouton-mot');
        expect(propre(zone.textContent)).toBe('Touche ici pour lire ton numéro');

        await declencher(montage, zone, 'pointerdown');
        await declencher(montage, zone, 'pointerup');
        expect(absent(montage.racine, 'numero')).toBe(true);

        await declencher(montage, zone, 'click');
        expect(texte(montage.racine, 'numero')).toBe('7');
        expect(propre(zone.textContent)).toBe('Touche encore pour cacher ton numéro');

        await declencher(montage, zone, 'click');
        expect(absent(montage.racine, 'numero')).toBe(true);
      });

      it('cache le numéro resté affiché quand le téléphone passe au voisin', async () => {
        const montage = await monter(aLaLecture(), { mode: 'toucher' });

        await declencher(montage, element(montage.racine, 'bouton-mot'), 'click');
        await toucher(montage, 'Joueur suivant');

        expect(texte(montage.racine, 'titre-lecture')).toBe('Passe le téléphone à Bruno');
        expect(absent(montage.racine, 'numero')).toBe(true);
      });

      it('cache le numéro tout seul au bout de 10 secondes', async () => {
        const montage = await monter(aLaLecture(), { mode: 'toucher' });
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

        element(montage.racine, 'bouton-mot').click();
        montage.fixture.detectChanges();
        expect(texte(montage.racine, 'numero')).toBe('7');

        vi.advanceTimersByTime(DELAI_MASQUAGE_MS);
        montage.fixture.detectChanges();
        expect(absent(montage.racine, 'numero')).toBe(true);
      });

      it('cache le numéro quand l’écran perd le focus', async () => {
        const montage = await monter(aLaLecture(), { mode: 'toucher' });
        const zone = element(montage.racine, 'bouton-mot');

        await declencher(montage, zone, 'click');
        await declencher(montage, zone, 'blur');

        expect(absent(montage.racine, 'numero')).toBe(true);
      });
    });
  });

  describe('réponses', () => {
    it('rappelle le thème et la consigne, sans aucun numéro', async () => {
      const session = toutLeMondeALu();
      const { racine } = await monter(session);

      expect(texte(racine, 'titre-reponses')).toBe('À vous de parler');
      expect(texte(racine, 'theme')).toBe(session.theme.sujet);
      expect(texte(racine, 'echelle')).toBe(echelleDuTheme(session.theme));
      expect(texte(racine, 'consigne-reponses')).toBe(
        'Chacun donne à voix haute une réponse qui correspond à son numéro, sans jamais dire de chiffre.',
      );
      expect(texte(racine, 'passage-capitaine')).toBe(
        'Quand tout le monde a parlé, passe le téléphone à Alice, qui range les joueurs.',
      );
      expect(absent(racine, 'numero')).toBe(true);
      expect(absent(racine, 'bouton-mot')).toBe(true);
    });

    it('passe au rangement au toucher de « Ranger les joueurs »', async () => {
      const montage = await monter(toutLeMondeALu());

      await toucher(montage, 'Ranger les joueurs');

      expect(texte(montage.racine, 'titre-rangement')).toBe('Alice, range les joueurs');
    });

    it('ignore un toucher trop rapproché de « Tout le monde a lu »', async () => {
      const montage = await monter(toutLeMondeALu());

      bouton(montage.racine, 'Ranger les joueurs').click();
      await montage.fixture.whenStable();

      expect(texte(montage.racine, 'titre-reponses')).toBe('À vous de parler');
    });
  });

  describe('rangement', () => {
    it('présente les joueurs dans l’ordre de la tablée, sans aucun numéro', async () => {
      const { racine } = await monter(auRangement());

      expect(textes(racine, 'prenom-a-ranger')).toEqual(['Alice', 'Bruno', 'Chloé', 'David']);
      expect(textes(racine, 'place-a-ranger')).toEqual(['1', '2', '3', '4']);
      expect(absent(racine, 'numero')).toBe(true);
      expect(absent(racine, 'place-numero')).toBe(true);
      expect(texte(racine, 'consigne-rangement')).toBe(
        'Du plus petit numéro, en haut, au plus grand, en bas. Discutes-en avec la table.',
      );
    });

    it('donne à chaque joueur deux vrais boutons, nommés pour le lecteur d’écran', async () => {
      const { racine } = await monter(auRangement());

      for (const prenom of CONFIGURATION.prenoms) {
        for (const libelle of [`Monter ${prenom}`, `Descendre ${prenom}`]) {
          const trouve = bouton(racine, libelle);
          expect(trouve.tagName).toBe('BUTTON');
          expect(trouve.type).toBe('button');
          expect(trouve.getAttribute('aria-label')).toBe(libelle);
        }
      }
    });

    it('ne laisse pas monter le premier ni descendre le dernier', async () => {
      const { racine } = await monter(auRangement());

      expect(bouton(racine, 'Monter Alice').disabled).toBe(true);
      expect(bouton(racine, 'Descendre Alice').disabled).toBe(false);
      expect(bouton(racine, 'Monter David').disabled).toBe(false);
      expect(bouton(racine, 'Descendre David').disabled).toBe(true);
    });

    it('fait monter et descendre un joueur d’une place, et enregistre l’ordre', async () => {
      const montage = await monter(auRangement());

      bouton(montage.racine, 'Monter Chloé').click();
      await montage.fixture.whenStable();
      expect(textes(montage.racine, 'prenom-a-ranger')).toEqual([
        'Alice',
        'Chloé',
        'Bruno',
        'David',
      ]);

      bouton(montage.racine, 'Descendre Alice').click();
      await montage.fixture.whenStable();
      expect(textes(montage.racine, 'prenom-a-ranger')).toEqual([
        'Chloé',
        'Alice',
        'Bruno',
        'David',
      ]);
      expect(sessionEnregistree(montage.stockage).etape).toEqual({
        phase: 'rangement',
        ordre: [2, 0, 1, 3],
      });
    });

    it('annonce au lecteur d’écran la nouvelle place du joueur déplacé', async () => {
      const montage = await monter(auRangement());
      const annonce = element(montage.racine, 'annonce-rangement');
      expect(annonce.getAttribute('aria-live')).toBe('polite');
      expect(propre(annonce.textContent)).toBe('');

      bouton(montage.racine, 'Monter Chloé').click();
      await montage.fixture.whenStable();

      expect(propre(annonce.textContent)).toBe('Chloé est à la place 2 sur 4.');
    });

    it('garde le focus sur le joueur qu’on déplace, pour continuer au clavier', async () => {
      const montage = await monter(auRangement());
      document.body.appendChild(montage.racine);

      bouton(montage.racine, 'Monter David').focus();
      bouton(montage.racine, 'Monter David').click();
      await montage.fixture.whenStable();
      expect(document.activeElement).toBe(bouton(montage.racine, 'Monter David'));

      // Arrivé tout en haut, « Monter » se désactive : le focus passe à « Descendre ».
      bouton(montage.racine, 'Monter David').click();
      await montage.fixture.whenStable();
      bouton(montage.racine, 'Monter David').click();
      await montage.fixture.whenStable();
      expect(textes(montage.racine, 'prenom-a-ranger')[0]).toBe('David');
      expect(document.activeElement).toBe(bouton(montage.racine, 'Descendre David'));

      montage.racine.remove();
    });

    it('ignore un toucher sur « Valider l’ordre » trop rapproché de l’arrivée sur l’écran', async () => {
      const montage = await monter(toutLeMondeALu());
      await toucher(montage, 'Ranger les joueurs');

      bouton(montage.racine, 'Valider l’ordre').click();
      await montage.fixture.whenStable();
      expect(texte(montage.racine, 'titre-rangement')).toBe('Alice, range les joueurs');

      await toucher(montage, 'Valider l’ordre');
      expect(absent(montage.racine, 'titre-rangement')).toBe(true);
      expect(texte(montage.racine, 'titre-revelation')).toBe('Personne n’est à sa place');
    });
  });

  describe('révélation', () => {
    it('dévoile les numéros dans l’ordre du capitaine et donne 1 point par bonne place', async () => {
      const montage = await monter(auRangement());
      // Bruno et David à leur place, Alice et Chloé échangées.
      await ranger(montage, ['Bruno', 'David', 'Chloé', 'Alice']);

      await toucher(montage, 'Valider l’ordre');

      expect(texte(montage.racine, 'titre-revelation')).toBe('2 joueurs sur 4 à leur place');
      expect(placesRevelees(montage.racine)).toEqual([
        ['Bruno', '2', 'à sa place', '+1 point'],
        ['David', '4', 'à sa place', '+1 point'],
        ['Chloé', '10', 'pas à sa place', '0 point'],
        ['Alice', '7', 'pas à sa place', '0 point'],
      ]);
      expect(texte(montage.racine, 'bonus-capitaine')).toBe(
        'Pas de bonus pour Alice, capitaine\u00a0: il fallait tout l’ordre juste.',
      );
    });

    it('donne 2 points de plus au capitaine quand tout l’ordre est juste', async () => {
      const montage = await monter(auRangement());
      await ranger(montage, ORDRE_JUSTE);

      await toucher(montage, 'Valider l’ordre');

      expect(texte(montage.racine, 'titre-revelation')).toBe('Tout est dans l’ordre\u00a0!');
      expect(placesRevelees(montage.racine)).toEqual([
        ['Bruno', '2', 'à sa place', '+1 point'],
        ['David', '4', 'à sa place', '+1 point'],
        ['Alice', '7', 'à sa place', '+3 points'],
        ['Chloé', '10', 'à sa place', '+1 point'],
      ]);
      expect(texte(montage.racine, 'bonus-capitaine')).toBe(
        'Ordre sans faute\u00a0: Alice, capitaine, marque 2 points de plus.',
      );
    });

    it('annonce le capitaine suivant, qui lit son numéro le premier à la manche suivante', async () => {
      const montage = await monter(revelee());
      expect(texte(montage.racine, 'suite-revelation')).toBe(
        'Bruno sera le capitaine de la manche suivante.',
      );

      await toucher(montage, 'Manche suivante');

      expect(texte(montage.racine, 'titre-lecture')).toBe('Passe le téléphone à Bruno');
      expect(texte(montage.racine, 'manche')).toBe('Manche 2 sur 3');
      expect(texte(montage.racine, 'capitaine')).toBe('Capitaine\u00a0: Bruno');
      expect(absent(montage.racine, 'place-numero')).toBe(true);
    });

    it('ignore un toucher sur « Manche suivante » trop rapproché de « Valider l’ordre »', async () => {
      const montage = await monter(auRangement());
      await toucher(montage, 'Valider l’ordre');

      bouton(montage.racine, 'Manche suivante').click();
      await montage.fixture.whenStable();

      expect(texte(montage.racine, 'titre-revelation')).toBe('Personne n’est à sa place');
    });

    it('garde sur l’appareil les thèmes joués, pour ne pas les rejouer', async () => {
      const session = revelee();
      const montage = await monter(session);

      await toucher(montage, 'Manche suivante');

      const suivante = sessionEnregistree(montage.stockage);
      expect(suivante.themesJoues).toEqual([session.theme.sujet, suivante.theme.sujet]);
      expect(
        montage.stockage.lire<string[]>(CLE_THEMES_JOUES_DE_1_A_10, [], (v): v is string[] =>
          Array.isArray(v),
        ),
      ).toEqual(suivante.themesJoues);
    });
  });

  describe('rechargement de la page', () => {
    it('retrouve chaque écran là où la partie s’était arrêtée', async () => {
      const ecrans: [SessionDe1A10, string][] = [
        [aLaLecture(), 'titre-lecture'],
        [toutLeMondeALu(), 'titre-reponses'],
        [auRangement(), 'titre-rangement'],
        [revelee(), 'titre-revelation'],
      ];
      for (const [session, testId] of ecrans) {
        const stockage = creerStockageEnMemoire();
        stockage.ecrire(CLE_SESSION_DE_1_A_10, JSON.parse(JSON.stringify(session)));

        const { racine } = await monter(null, { stockage });

        expect(absent(racine, testId), testId).toBe(false);
        TestBed.resetTestingModule();
      }
    });

    it('retrouve l’ordre que le capitaine était en train de composer', async () => {
      const stockage = creerStockageEnMemoire();
      const montage = await monter(auRangement(), { stockage });
      await ranger(montage, ['Chloé', 'Alice', 'David', 'Bruno']);
      TestBed.resetTestingModule();

      const { racine } = await monter(null, { stockage });

      expect(textes(racine, 'prenom-a-ranger')).toEqual(['Chloé', 'Alice', 'David', 'Bruno']);
    });

    it('redemande au joueur en cours de lire son numéro, sans l’afficher d’office', async () => {
      const stockage = creerStockageEnMemoire();
      const montage = await monter(aLaLecture(), { stockage });
      await lireSonNumero(montage);
      TestBed.resetTestingModule();

      const { racine } = await monter(null, { stockage });

      expect(texte(racine, 'titre-lecture')).toBe('Passe le téléphone à Alice');
      expect(absent(racine, 'numero')).toBe(true);
      expect(bouton(racine, 'Joueur suivant').disabled).toBe(false);
    });
  });

  describe('fin de partie', () => {
    /** Dernière manche rangée sans faute par Chloé, sa capitaine : 1 point chacun, 3 pour elle. */
    async function jusquALaFin(stockage = creerStockageEnMemoire()): Promise<Montage> {
      const montage = await monter(derniereMancheAuRangement(), { stockage });
      await ranger(montage, ORDRE_JUSTE);
      await toucher(montage, 'Valider l’ordre');
      expect(texte(montage.racine, 'suite-revelation')).toBe('C’était la dernière manche.');
      await toucher(montage, 'Voir les résultats');
      return montage;
    }

    /** Prénom, bonnes places et points de chaque ligne de résultat, dans l'ordre affiché. */
    const resultats = (racine: HTMLElement): string[][] =>
      Array.from(racine.querySelectorAll<HTMLElement>('[data-testid="resultat-joueur"]')).map(
        (ligne) =>
          ['resultat-prenom', 'resultat-places', 'resultat-points'].map((testId) =>
            texte(ligne, testId),
          ),
      );

    it('annonce le gagnant, les bonnes places de chacun et les points gagnés', async () => {
      const { racine } = await jusquALaFin();

      expect(texte(racine, 'titre-fin')).toBe('Chloé gagne la partie');
      expect(texte(racine, 'bilan-fin')).toBe('3 manches jouées.');
      expect(resultats(racine)).toEqual([
        ['Chloé', '1 fois à sa place', '+3 points'],
        ['Alice', '1 fois à sa place', '+1 point'],
        ['Bruno', '1 fois à sa place', '+1 point'],
        ['David', '1 fois à sa place', '+1 point'],
      ]);
    });

    it('ajoute les points au classement de la soirée et l’affiche', async () => {
      const { racine } = await jusquALaFin();

      expect(TestBed.inject(ScoresService).scores()).toEqual([
        { prenom: 'Alice', points: 1 },
        { prenom: 'Bruno', points: 1 },
        { prenom: 'Chloé', points: 3 },
        { prenom: 'David', points: 1 },
      ]);
      const lignes = Array.from(racine.querySelectorAll('[data-testid="ligne-classement"]')).map(
        (ligne) => ligne.textContent?.replace(/\s+/g, '') ?? '',
      );
      expect(lignes).toEqual(['1Chloé3points', '2Alice1point', '2Bruno1point', '2David1point']);
    });

    it('ne compte les points qu’une fois, même après un rechargement sur l’écran de fin', async () => {
      const stockage = creerStockageEnMemoire();
      await jusquALaFin(stockage);
      const attendus = [...TestBed.inject(ScoresService).scores()];

      for (let rechargement = 0; rechargement < 3; rechargement++) {
        TestBed.resetTestingModule();
        const { racine } = await monter(null, { stockage });

        expect(texte(racine, 'titre-fin')).toBe('Chloé gagne la partie');
        expect(TestBed.inject(ScoresService).scores()).toEqual(attendus);
      }
      expect(stockage.lire(CLE_HISTORIQUE, [], estHistorique)).toHaveLength(1);
    });

    it('ajoute la partie à l’historique de la soirée', async () => {
      const { stockage } = await jusquALaFin();

      expect(stockage.lire(CLE_HISTORIQUE, [], estHistorique)).toEqual([
        {
          jeu: 'de-1-a-10',
          vainqueur: 'gagnant',
          joueurs: [
            { prenom: 'Alice', role: 'joueur', tourElimination: null },
            { prenom: 'Bruno', role: 'joueur', tourElimination: null },
            { prenom: 'Chloé', role: 'gagnant', tourElimination: null },
            { prenom: 'David', role: 'joueur', tourElimination: null },
          ],
        },
      ]);
    });

    it('rejoue avec les mêmes réglages, sans recompter les points', async () => {
      const montage = await jusquALaFin();
      const scores = [...TestBed.inject(ScoresService).scores()];

      await toucher(montage, 'Rejouer');

      const session = sessionEnregistree(montage.stockage);
      expect(session.configuration).toEqual(CONFIGURATION);
      expect(session.manche).toBe(1);
      expect(texte(montage.racine, 'titre-lecture')).toBe('Passe le téléphone à Alice');
      expect(TestBed.inject(ScoresService).scores()).toEqual(scores);
    });

    it('revient à l’accueil en oubliant la partie finie', async () => {
      const montage = await jusquALaFin();
      const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

      await toucher(montage, 'Retour à l’accueil');

      expect(naviguer).toHaveBeenCalledWith(['/']);
      expect(montage.store.session()).toBeNull();
    });

    it('ne propose plus d’abandonner une partie finie', async () => {
      const { racine } = await jusquALaFin();

      const boutonsDeLEcran = Array.from(racine.querySelectorAll('button'))
        .filter((candidat) => candidat.closest('dialog') === null)
        .map((candidat) => propre(candidat.textContent));
      expect(boutonsDeLEcran).toEqual(['Rejouer', 'Retour à l’accueil']);
    });
  });

  describe('abandon et veille', () => {
    it('abandonne la partie après confirmation, sans donner de points', async () => {
      const montage = await monter(auRangement());
      const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

      await toucher(montage, 'Abandonner la partie');
      expect(montage.store.session()).not.toBeNull();
      const confirmer = Array.from(montage.racine.querySelectorAll('dialog button')).find(
        (candidat) => propre(candidat.textContent) === 'Abandonner la partie',
      ) as HTMLButtonElement;
      confirmer.click();
      await montage.fixture.whenStable();

      expect(montage.store.session()).toBeNull();
      expect(naviguer).toHaveBeenCalledWith(['/']);
      expect(TestBed.inject(ScoresService).scores()).toEqual([]);
    });

    it('garde l’écran allumé pendant la partie, et rend la main en la quittant', async () => {
      const montage = await monter(aLaLecture());
      expect(montage.veille).toEqual(['activer']);

      montage.fixture.destroy();

      expect(montage.veille).toEqual(['activer', 'desactiver']);
    });
  });
});
