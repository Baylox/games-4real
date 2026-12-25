import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ALEA } from '../../../../core/alea.token';
import { CLE_HISTORIQUE, estHistorique } from '../../../../core/historique/historique';
import { CLE_JOUEURS } from '../../../../core/joueurs/joueurs';
import { HORLOGE } from '../../../../core/horloge.token';
import {
  CLE_MODE_AFFICHAGE_MOT,
  type ModeAffichageMot,
} from '../../../../core/preferences/affichage-mot';
import { CLE_SONS } from '../../../../core/preferences/sons';
import { CLE_VIBRATIONS, motifDeVibration } from '../../../../core/preferences/vibrations';
import { SonService } from '../../../../core/son/son.service';
import { sonDuMoment, type Son } from '../../../../core/son/sons';
import { ScoresService } from '../../../../core/scores/scores.service';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { dePrenom } from '../../../../shared/ui/format';
import type { Alea, Configuration, Horloge, Role } from '../../domaine/types';
import { CLE_SESSION_INTRUS } from '../../session/cles';
import { DONNEES_INTRUS } from '../../session/donnees';
import { contrainteDuTour } from '../../session/lecture';
import {
  arriverSurLEcran,
  continuerApresRevelation,
  DELAI_ENTRE_DEUX_TOUCHERS,
  demarrerSession,
  direLaReponse,
  eliminer,
  passerAuJoueurSuivant,
  passerAuVote,
  lancerLeChrono,
  passerLaParole,
  trancherDevinette,
  voirMot,
} from '../../session/session';
import type { SessionIntrus } from '../../session/types';
import {
  commencerVoteSecret,
  eliminerLeDesigne,
  enqueter,
  prendreLeTelephone,
  votants,
  voterEnSecret,
} from '../../session/vote-secret';
import { estSessionIntrus } from '../../session/validation';
import { texteContrainte, regleDuMotJuste } from '../libelles';
import { SessionIntrusStore } from '../session-intrus.store';
import { PartieIntrusComponent } from './partie-intrus.component';

function alea(graine: number): Alea {
  let etat = graine;
  return () => {
    etat = (etat * 16807) % 2147483647;
    return (etat - 1) / 2147483646;
  };
}

const CONFIGURATION: Configuration = {
  prenoms: ['Alice', 'Bruno', 'Chloé', 'David', 'Emma'],
  nombreIntrus: 1,
  joueurSansMot: false,
  categories: DONNEES_INTRUS.categories.map((categorie) => categorie.id),
};

function nouvelleSession(graine = 1, configuration = CONFIGURATION): SessionIntrus {
  return demarrerSession(configuration, DONNEES_INTRUS, [], alea(graine));
}

const AVEC_DINDON: Configuration = { ...CONFIGURATION, dindon: true };

const AVEC_SANS_MOT: Configuration = { ...CONFIGURATION, joueurSansMot: true };

const INTRUS_LE_SAIT: Configuration = {
  ...CONFIGURATION,
  prenoms: [...CONFIGURATION.prenoms, 'Farid', 'Gaston', 'Hugo'],
  nombreIntrus: 2,
  joueurSansMot: true,
  intrusLeSait: true,
};

const AVEC_INSEPARABLES: Configuration = {
  ...CONFIGURATION,
  prenoms: [...CONFIGURATION.prenoms, 'Farid'],
  inseparables: true,
};

function idsDesInseparables(session: SessionIntrus): number[] {
  return session.partie.joueurs.filter((j) => j.inseparable !== undefined).map((j) => j.id);
}

const AVEC_CONTRAINTE: Configuration = { ...CONFIGURATION, contrainteDuTour: true };

const AVEC_MINUTEUR: Configuration = { ...CONFIGURATION, minuteurDiscussion: 2 };

const DEBUT_DU_VOTE = 1_700_000_000_000;

const AVEC_CHRONO: Configuration = { ...CONFIGURATION, indicesChronometres: true };

const AVEC_VOTE_SECRET: Configuration = { ...CONFIGURATION, voteSecret: true };

const AVEC_ENQUETEUR: Configuration = { ...AVEC_VOTE_SECRET, enqueteur: true };

function idDeLEnqueteur(session: SessionIntrus): number {
  const joueur = session.partie.joueurs.find((j) => j.enqueteur === true);
  if (joueur === undefined) {
    throw new Error('Aucun enquêteur en jeu');
  }
  return joueur.id;
}

function horlogeFigee(instant = 0): Horloge {
  return () => instant;
}

function auTourDe(session: SessionIntrus, joueur: number): SessionIntrus {
  return { ...session, etape: { phase: 'distribution', joueur, motVu: false } };
}

function enIndices(session: SessionIntrus): SessionIntrus {
  let courante = session;
  while (courante.etape.phase === 'distribution') {
    courante = passerAuJoueurSuivant(voirMot(courante), alea(2));
  }
  return courante;
}

function enVote(session: SessionIntrus): SessionIntrus {
  return passerAuVote(enIndices(session), horlogeFigee());
}

function idDeRole(session: SessionIntrus, role: Role): number {
  const joueur = session.partie.joueurs.find((j) => j.role === role && !j.elimine);
  if (joueur === undefined) {
    throw new Error(`Aucun ${role} en jeu`);
  }
  return joueur.id;
}

interface Montage {
  readonly fixture: ComponentFixture<PartieIntrusComponent>;
  readonly racine: HTMLElement;
  readonly store: SessionIntrusStore;
  /** Les motifs envoyés au téléphone, dans l'ordre. */
  readonly vibrations: readonly (readonly number[])[];
  /** Les sons joués, dans l'ordre. */
  readonly sons: readonly Son[];
  readonly stockage: Stockage;
  /** Fait passer le temps sur l'horloge du téléphone. */
  avancer(ms: number): void;
}

/** Le joueur à la devinette dit sa réponse à voix haute, puis on touche « C’est ça » ou « Ce n’est pas ça ». */
function deviner(devinette: SessionIntrus, motTrouve: boolean, aleatoire: Alea): SessionIntrus {
  return trancherDevinette(direLaReponse(devinette), motTrouve, aleatoire);
}

async function monter(
  session: SessionIntrus,
  mode: ModeAffichageMot = 'maintenir',
  horloge: Horloge = horlogeFigee(),
  vibrationsActives?: boolean,
  stockage: Stockage = creerStockageEnMemoire(),
  sonsActifs?: boolean,
): Promise<Montage> {
  stockage.ecrire(CLE_SESSION_INTRUS, session);
  stockage.ecrire(CLE_MODE_AFFICHAGE_MOT, mode);
  if (vibrationsActives !== undefined) {
    stockage.ecrire(CLE_VIBRATIONS, vibrationsActives);
  }
  if (sonsActifs !== undefined) {
    stockage.ecrire(CLE_SONS, sonsActifs);
  }
  const sons: Son[] = [];
  const doublureSon: Pick<SonService, 'disponible' | 'jouer'> = {
    disponible: true,
    jouer: (son) => {
      sons.push(son);
    },
  };
  let decalage = 0;
  const horlogeDuTest: Horloge = () => horloge() + decalage;
  const vibrations: (readonly number[])[] = [];
  const doublureVibration: Pick<VibrationService, 'disponible' | 'vibrer'> = {
    disponible: true,
    vibrer: (motif) => {
      vibrations.push(motif);
    },
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: StockageService, useValue: stockage },
      { provide: ALEA, useValue: alea(3) },
      { provide: HORLOGE, useValue: horlogeDuTest },
      { provide: VibrationService, useValue: doublureVibration },
      { provide: SonService, useValue: doublureSon },
      SessionIntrusStore,
    ],
  });
  const fixture = TestBed.createComponent(PartieIntrusComponent);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return {
    fixture,
    racine: fixture.nativeElement as HTMLElement,
    store: TestBed.inject(SessionIntrusStore),
    vibrations,
    sons,
    stockage,
    avancer: (ms) => {
      decalage += ms;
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

function bouton(racine: HTMLElement, libelle: string): HTMLButtonElement {
  const trouve = Array.from(racine.querySelectorAll('button')).find(
    (candidat) => candidat.textContent?.trim() === libelle,
  );
  if (trouve === undefined) {
    throw new Error(`Bouton « ${libelle} » introuvable`);
  }
  return trouve;
}

/** Vrai si `second` vient après `premier` dans la page, donc plus bas à l'écran. */
function suit(premier: Element, second: Element): boolean {
  return (premier.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

/** Un geste du pouce, assez longtemps après le précédent pour ne pas passer pour un double toucher. */
async function appuyer(montage: Montage, libelle: string): Promise<void> {
  montage.avancer(DELAI_ENTRE_DEUX_TOUCHERS);
  bouton(montage.racine, libelle).click();
  await montage.fixture.whenStable();
}

async function declencher(montage: Montage, cible: HTMLElement, type: string): Promise<void> {
  cible.dispatchEvent(new Event(type, { bubbles: true }));
  await montage.fixture.whenStable();
}

describe('PartieIntrusComponent', () => {
  describe('double toucher', () => {
    it('garde l’écran des indices après « Passer aux indices » puis « Passer au vote » au même instant', async () => {
      const dernier = auTourDe(
        nouvelleSession(1, AVEC_CONTRAINTE),
        CONFIGURATION.prenoms.length - 1,
      );
      const montage = await monter(voirMot(dernier), 'maintenir', horlogeFigee(DEBUT_DU_VOTE));
      const { racine } = montage;

      bouton(racine, 'Passer aux indices').click();
      await montage.fixture.whenStable();
      bouton(racine, 'Passer au vote').click();
      await montage.fixture.whenStable();

      expect(racine.querySelector('h1')?.textContent).toContain('Les indices du tour 1');
      expect(element(racine, 'contrainte-du-tour')).toBeTruthy();

      montage.avancer(DELAI_ENTRE_DEUX_TOUCHERS);
      bouton(racine, 'Passer au vote').click();
      await montage.fixture.whenStable();

      expect(racine.querySelector('h1')?.textContent).toContain('Le vote du tour 1');
    });

    describe('« Rejouer » puis le bouton du mot, au même endroit', () => {
      function partieFinie(): SessionIntrus {
        const vote = enVote(nouvelleSession());
        return deviner(
          continuerApresRevelation(eliminer(vote, idDeRole(vote, 'intrus')), alea(5)),
          false,
          alea(5),
        );
      }

      const MOTIF_MOT = motifDeVibration('mot', true);

      it('en mode maintenir, ne montre pas le mot du premier joueur au second toucher', async () => {
        const montage = await monter(partieFinie(), 'maintenir');
        const { racine } = montage;
        await appuyer(montage, 'Rejouer');
        expect(montage.store.session()?.etape.phase).toBe('distribution');

        const zone = element(racine, 'bouton-mot');
        await declencher(montage, zone, 'pointerdown');

        expect(racine.querySelector('[data-testid="mot"]')).toBeNull();
        expect(montage.vibrations).toEqual([]);
        await declencher(montage, zone, 'pointerup');
        expect(bouton(racine, 'Joueur suivant').disabled).toBe(true);

        montage.avancer(DELAI_ENTRE_DEUX_TOUCHERS);
        await declencher(montage, zone, 'pointerdown');

        expect(element(racine, 'mot')).toBeTruthy();
        expect(montage.vibrations).toEqual([MOTIF_MOT]);
        await declencher(montage, zone, 'pointerup');
        expect(bouton(racine, 'Joueur suivant').disabled).toBe(false);
      });

      it('en mode toucher, ne montre pas le mot du premier joueur au second toucher', async () => {
        const montage = await monter(partieFinie(), 'toucher');
        const { racine } = montage;
        await appuyer(montage, 'Rejouer');
        expect(montage.store.session()?.etape.phase).toBe('distribution');

        const zone = element(racine, 'bouton-mot');
        zone.click();
        await montage.fixture.whenStable();

        expect(racine.querySelector('[data-testid="mot"]')).toBeNull();
        expect(montage.vibrations).toEqual([]);
        expect(bouton(racine, 'Joueur suivant').disabled).toBe(true);

        montage.avancer(DELAI_ENTRE_DEUX_TOUCHERS);
        zone.click();
        await montage.fixture.whenStable();

        expect(element(racine, 'mot')).toBeTruthy();
        expect(montage.vibrations).toEqual([MOTIF_MOT]);
        expect(bouton(racine, 'Joueur suivant').disabled).toBe(false);
      });
    });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  describe('distribution', () => {
    it('n’affiche le mot que pendant l’appui, et le retire du DOM dès le relâchement', async () => {
      const session = nouvelleSession();
      const mot = session.partie.joueurs[0].mot ?? '';
      const montage = await monter(session);
      const { racine } = montage;
      const zone = element(racine, 'bouton-mot');

      for (const relachement of ['pointerup', 'pointercancel', 'pointerleave']) {
        expect(racine.querySelector('[data-testid="mot"]')).toBeNull();
        expect(racine.textContent).not.toContain(mot);

        await declencher(montage, zone, 'pointerdown');
        expect(element(racine, 'mot').textContent?.trim()).toBe(mot);

        await declencher(montage, zone, relachement);
        expect(racine.querySelector('[data-testid="mot"]')).toBeNull();
        expect(racine.textContent).not.toContain(mot);
      }
    });

    it('affiche le mot sur la carte, au-dessus du bouton d’appui et jamais sous le doigt', async () => {
      const montage = await monter(nouvelleSession());
      const { racine } = montage;
      const boutonMot = element(racine, 'bouton-mot');
      const carte = element(racine, 'carte-mot');

      await declencher(montage, boutonMot, 'pointerdown');

      const mot = element(racine, 'mot');
      expect(carte.contains(mot)).toBe(true);
      expect(boutonMot.contains(mot)).toBe(false);
      expect(boutonMot.contains(carte)).toBe(false);
      expect(suit(carte, boutonMot)).toBe(true);
      expect(suit(boutonMot, bouton(racine, 'Joueur suivant'))).toBe(true);
    });

    it('ne montre pas le mot quand on appuie sur la carte elle-même', async () => {
      const montage = await monter(nouvelleSession());
      const carte = element(montage.racine, 'carte-mot');

      await declencher(montage, carte, 'pointerdown');

      expect(montage.racine.querySelector('[data-testid="mot"]')).toBeNull();
      expect(bouton(montage.racine, 'Joueur suivant').disabled).toBe(true);
    });

    it('dit sur le bouton d’appui quoi faire, puis comment cacher le mot', async () => {
      const montage = await monter(nouvelleSession());
      const boutonMot = element<HTMLButtonElement>(montage.racine, 'bouton-mot');
      expect(boutonMot.tagName).toBe('BUTTON');
      expect(boutonMot.textContent?.trim()).toBe('Maintiens ici pour lire ton mot');
      expect(boutonMot.getAttribute('aria-pressed')).toBe('false');

      await declencher(montage, boutonMot, 'pointerdown');

      expect(boutonMot.textContent?.trim()).toBe('Relâche pour cacher ton mot');
      expect(boutonMot.getAttribute('aria-pressed')).toBe('true');
    });

    it('montre aussi le mot tant qu’Espace est maintenu au clavier', async () => {
      const session = nouvelleSession();
      const montage = await monter(session);
      const zone = element(montage.racine, 'bouton-mot');

      zone.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
      await montage.fixture.whenStable();
      expect(element(montage.racine, 'mot').textContent?.trim()).toBe(
        session.partie.joueurs[0].mot,
      );

      zone.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }));
      await montage.fixture.whenStable();
      expect(montage.racine.querySelector('[data-testid="mot"]')).toBeNull();
    });

    it('n’active « Joueur suivant » qu’après avoir vu son mot', async () => {
      const montage = await monter(nouvelleSession());
      expect(bouton(montage.racine, 'Joueur suivant').disabled).toBe(true);

      const zone = element(montage.racine, 'bouton-mot');
      await declencher(montage, zone, 'pointerdown');
      await declencher(montage, zone, 'pointerup');

      expect(bouton(montage.racine, 'Joueur suivant').disabled).toBe(false);
      bouton(montage.racine, 'Joueur suivant').click();
      await montage.fixture.whenStable();
      expect(montage.racine.querySelector('h1')?.textContent).toContain('Bruno');
    });

    it('met le focus sur le titre du joueur suivant, et non sur « Joueur suivant » désactivé', async () => {
      const montage = await monter(nouvelleSession());
      const zone = element(montage.racine, 'bouton-mot');
      await declencher(montage, zone, 'pointerdown');
      await declencher(montage, zone, 'pointerup');

      const suivant = bouton(montage.racine, 'Joueur suivant');
      suivant.focus();
      suivant.click();
      await montage.fixture.whenStable();

      const titre = montage.racine.querySelector('h1');
      expect(titre?.textContent).toContain('Bruno');
      expect(document.activeElement).toBe(titre);
    });

    it('affiche exactement le même écran à un civil et à un intrus, hormis le mot', async () => {
      let session = nouvelleSession();
      for (let graine = 2; idDeRole(session, 'intrus') === 4; graine++) {
        session = nouvelleSession(graine);
      }
      const civil = session.partie.joueurs.find((j) => j.role === 'civil' && j.id < 4);
      const intrus = session.partie.joueurs[idDeRole(session, 'intrus')];
      const rendus: string[] = [];
      for (const joueur of [civil, intrus]) {
        const montage = await monter(auTourDe(session, joueur?.id ?? -1));
        await declencher(montage, element(montage.racine, 'bouton-mot'), 'pointerdown');
        const ecran = montage.racine.querySelector('app-distribution')?.innerHTML ?? '';
        rendus.push(
          ecran
            .replaceAll(joueur?.prenom ?? '', 'PRENOM')
            .replaceAll(joueur?.mot ?? '', 'MOT')
            .replace(/--lettres:\s*\d+/, '--lettres: N')
            .replace(/data-teinte="[a-z]+"/, 'data-teinte="TEINTE"'),
        );
        TestBed.resetTestingModule();
      }
      expect(rendus[0]).toContain('MOT');
      expect(rendus[0]).toBe(rendus[1]);
    });
  });

  describe('distribution avec « L’intrus le sait »', () => {
    it('écrit « Tu es l’intrus » sous le mot de chaque intrus, pendant que son mot est affiché', async () => {
      const session = nouvelleSession(1, INTRUS_LE_SAIT);
      const intrus = session.partie.joueurs.filter((j) => j.role === 'intrus');
      expect(intrus).toHaveLength(2);
      for (const joueur of intrus) {
        const montage = await monter(auTourDe(session, joueur.id));
        const zone = element(montage.racine, 'bouton-mot');
        expect(montage.racine.querySelector('[data-testid="intrus"]')).toBeNull();

        await declencher(montage, zone, 'pointerdown');
        expect(element(montage.racine, 'mot').textContent?.trim()).toBe(
          session.partie.paire.motIntrus,
        );
        expect(element(montage.racine, 'intrus').textContent?.trim()).toBe(
          'Tu es l’intrus\u00a0: bluffe pour ne pas te faire repérer.',
        );
        expect(montage.racine.textContent).not.toContain(
          intrus.find((autre) => autre.id !== joueur.id)?.prenom,
        );

        await declencher(montage, zone, 'pointerup');
        expect(montage.racine.querySelector('[data-testid="intrus"]')).toBeNull();
        TestBed.resetTestingModule();
      }
    });

    it('n’écrit rien de plus aux civils ni au joueur sans mot', async () => {
      const session = nouvelleSession(1, INTRUS_LE_SAIT);
      for (const joueur of session.partie.joueurs.filter((j) => j.role !== 'intrus')) {
        const montage = await monter(auTourDe(session, joueur.id));
        await declencher(montage, element(montage.racine, 'bouton-mot'), 'pointerdown');
        expect(montage.racine.querySelector('[data-testid="mot"]')).not.toBeNull();
        expect(montage.racine.querySelector('[data-testid="intrus"]')).toBeNull();
        TestBed.resetTestingModule();
      }
    });

    it('sans l’option, ne dit à personne qu’il est l’intrus', async () => {
      const session = nouvelleSession(1, { ...INTRUS_LE_SAIT, intrusLeSait: false });
      for (const joueur of session.partie.joueurs) {
        const montage = await monter(auTourDe(session, joueur.id));
        await declencher(montage, element(montage.racine, 'bouton-mot'), 'pointerdown');
        expect(montage.racine.querySelector('[data-testid="intrus"]')).toBeNull();
        TestBed.resetTestingModule();
      }
    });
  });

  describe('distribution avec un dindon', () => {
    it('n’affiche la ligne du dindon qu’au dindon, et seulement pendant que son mot est affiché', async () => {
      const session = nouvelleSession(1, AVEC_DINDON);
      const idDindon = idDeRole(session, 'dindon');
      const montage = await monter(auTourDe(session, idDindon));
      const { racine } = montage;
      const zone = element(racine, 'bouton-mot');

      for (const relachement of ['pointerup', 'pointercancel', 'pointerleave']) {
        expect(racine.querySelector('[data-testid="dindon"]')).toBeNull();
        expect(racine.textContent).not.toContain('dindon');

        await declencher(montage, zone, 'pointerdown');
        expect(element(racine, 'mot').textContent?.trim()).toBe(session.partie.paire.motCivil);
        expect(element(racine, 'dindon').textContent?.trim()).toBe(
          'Tu es le dindon\u00a0: fais-toi éliminer pour gagner.',
        );

        await declencher(montage, zone, relachement);
        expect(racine.querySelector('[data-testid="dindon"]')).toBeNull();
        expect(racine.textContent).not.toContain('dindon');
      }
    });

    it('retire aussi la ligne du dindon du DOM en mode toucher, au second toucher', async () => {
      const session = nouvelleSession(1, AVEC_DINDON);
      const montage = await monter(auTourDe(session, idDeRole(session, 'dindon')), 'toucher');
      const zone = element(montage.racine, 'bouton-mot');

      zone.click();
      await montage.fixture.whenStable();
      expect(montage.racine.querySelector('[data-testid="dindon"]')).not.toBeNull();
      zone.click();
      await montage.fixture.whenStable();
      expect(montage.racine.querySelector('[data-testid="dindon"]')).toBeNull();
    });

    it('n’affiche pas la ligne du dindon aux autres joueurs', async () => {
      const session = nouvelleSession(1, AVEC_DINDON);
      for (const joueur of session.partie.joueurs.filter((j) => j.role !== 'dindon')) {
        const montage = await monter(auTourDe(session, joueur.id));
        await declencher(montage, element(montage.racine, 'bouton-mot'), 'pointerdown');
        expect(montage.racine.querySelector('[data-testid="mot"]')).not.toBeNull();
        expect(montage.racine.querySelector('[data-testid="dindon"]')).toBeNull();
        TestBed.resetTestingModule();
      }
    });

    it('affiche toujours le même écran à un civil et à un intrus, hormis le mot', async () => {
      let session = nouvelleSession(1, AVEC_DINDON);
      const avantLeDernier = (s: SessionIntrus, role: Role): boolean =>
        s.partie.joueurs.some((j) => j.role === role && j.id < 4);
      for (
        let graine = 2;
        !avantLeDernier(session, 'civil') || !avantLeDernier(session, 'intrus');
        graine++
      ) {
        session = nouvelleSession(graine, AVEC_DINDON);
      }
      const civil = session.partie.joueurs.find((j) => j.role === 'civil' && j.id < 4);
      const intrus = session.partie.joueurs.find((j) => j.role === 'intrus' && j.id < 4);
      const rendus: string[] = [];
      for (const joueur of [civil, intrus]) {
        const montage = await monter(auTourDe(session, joueur?.id ?? -1));
        await declencher(montage, element(montage.racine, 'bouton-mot'), 'pointerdown');
        const ecran = montage.racine.querySelector('app-distribution')?.innerHTML ?? '';
        rendus.push(
          ecran
            .replaceAll(joueur?.prenom ?? '', 'PRENOM')
            .replaceAll(joueur?.mot ?? '', 'MOT')
            .replace(/--lettres:\s*\d+/, '--lettres: N')
            .replace(/data-teinte="[a-z]+"/, 'data-teinte="TEINTE"'),
        );
        TestBed.resetTestingModule();
      }
      expect(rendus[0]).toContain('MOT');
      expect(rendus[0]).not.toContain('dindon');
      expect(rendus[0]).toBe(rendus[1]);
    });
  });

  describe('distribution avec des inséparables', () => {
    it('n’affiche le prénom de l’inséparable qu’aux deux inséparables, et seulement pendant que le mot est affiché', async () => {
      const session = nouvelleSession(1, AVEC_INSEPARABLES);
      const [premier, second] = idsDesInseparables(session);
      for (const [id, autre] of [
        [premier, second],
        [second, premier],
      ]) {
        const montage = await monter(auTourDe(session, id));
        const { racine } = montage;
        const zone = element(racine, 'bouton-mot');
        const prenomAutre = session.partie.joueurs[autre].prenom;

        for (const relachement of ['pointerup', 'pointercancel', 'pointerleave']) {
          expect(racine.querySelector('[data-testid="inseparable"]')).toBeNull();
          expect(racine.textContent).not.toContain('inséparable');
          expect(racine.textContent).not.toContain(prenomAutre);

          await declencher(montage, zone, 'pointerdown');
          expect(element(racine, 'mot').textContent?.trim()).toBe(session.partie.paire.motCivil);
          expect(element(racine, 'inseparable').textContent?.trim()).toBe(
            `Ton inséparable\u00a0: ${prenomAutre}. Vous sortez ensemble.`,
          );
          expect(suit(element(racine, 'mot'), element(racine, 'inseparable'))).toBe(true);

          await declencher(montage, zone, relachement);
          expect(racine.querySelector('[data-testid="inseparable"]')).toBeNull();
          expect(racine.textContent).not.toContain(prenomAutre);
        }
        TestBed.resetTestingModule();
      }
    });

    it('retire aussi le prénom de l’inséparable du DOM en mode toucher, au second toucher', async () => {
      const session = nouvelleSession(1, AVEC_INSEPARABLES);
      const montage = await monter(auTourDe(session, idsDesInseparables(session)[0]), 'toucher');
      const zone = element(montage.racine, 'bouton-mot');

      zone.click();
      await montage.fixture.whenStable();
      expect(montage.racine.querySelector('[data-testid="inseparable"]')).not.toBeNull();
      zone.click();
      await montage.fixture.whenStable();
      expect(montage.racine.querySelector('[data-testid="inseparable"]')).toBeNull();
    });

    it('n’affiche aucun inséparable aux autres joueurs', async () => {
      const session = nouvelleSession(1, AVEC_INSEPARABLES);
      for (const joueur of session.partie.joueurs.filter((j) => j.inseparable === undefined)) {
        const montage = await monter(auTourDe(session, joueur.id));
        await declencher(montage, element(montage.racine, 'bouton-mot'), 'pointerdown');
        expect(montage.racine.querySelector('[data-testid="mot"]')).not.toBeNull();
        expect(montage.racine.querySelector('[data-testid="inseparable"]')).toBeNull();
        TestBed.resetTestingModule();
      }
    });

    it('affiche toujours le même écran à un civil ordinaire et à un intrus, hormis le mot', async () => {
      let session = nouvelleSession(1, AVEC_INSEPARABLES);
      const avantLeDernier = (s: SessionIntrus, role: Role): number | undefined =>
        s.partie.joueurs.find((j) => j.role === role && j.inseparable === undefined && j.id < 5)
          ?.id;
      for (
        let graine = 2;
        avantLeDernier(session, 'civil') === undefined ||
        avantLeDernier(session, 'intrus') === undefined;
        graine++
      ) {
        session = nouvelleSession(graine, AVEC_INSEPARABLES);
      }
      const rendus: string[] = [];
      for (const role of ['civil', 'intrus'] as const) {
        const joueur = session.partie.joueurs[avantLeDernier(session, role) ?? -1];
        const montage = await monter(auTourDe(session, joueur.id));
        await declencher(montage, element(montage.racine, 'bouton-mot'), 'pointerdown');
        const ecran = montage.racine.querySelector('app-distribution')?.innerHTML ?? '';
        rendus.push(
          ecran
            .replaceAll(joueur.prenom, 'PRENOM')
            .replaceAll(joueur.mot ?? '', 'MOT')
            .replace(/--lettres:\s*\d+/, '--lettres: N')
            .replace(/data-teinte="[a-z]+"/, 'data-teinte="TEINTE"'),
        );
        TestBed.resetTestingModule();
      }
      expect(rendus[0]).toContain('MOT');
      expect(rendus[0]).not.toContain('inséparable');
      expect(rendus[0]).toBe(rendus[1]);
    });
  });

  describe('distribution, mode toucher', () => {
    it('affiche le mot au premier toucher et le retire du DOM au second', async () => {
      const session = nouvelleSession();
      const mot = session.partie.joueurs[0].mot ?? '';
      const montage = await monter(session, 'toucher');
      const zone = element(montage.racine, 'bouton-mot');
      expect(zone.textContent).toContain('Touche ici pour lire ton mot');

      await declencher(montage, zone, 'pointerdown');
      await declencher(montage, zone, 'pointerup');
      expect(montage.racine.querySelector('[data-testid="mot"]')).toBeNull();

      zone.click();
      await montage.fixture.whenStable();
      expect(element(montage.racine, 'mot').textContent?.trim()).toBe(mot);
      await declencher(montage, zone, 'pointerleave');
      expect(element(montage.racine, 'mot').textContent?.trim()).toBe(mot);

      zone.click();
      await montage.fixture.whenStable();
      expect(montage.racine.querySelector('[data-testid="mot"]')).toBeNull();
      expect(montage.racine.textContent).not.toContain(mot);
    });

    it('ne montre pas le mot quand on touche la carte elle-même', async () => {
      const montage = await monter(nouvelleSession(), 'toucher');

      element(montage.racine, 'carte-mot').click();
      await montage.fixture.whenStable();

      expect(montage.racine.querySelector('[data-testid="mot"]')).toBeNull();
    });

    it('cache le mot quand on passe au joueur suivant ou que la page passe en arrière-plan', async () => {
      const montage = await monter(nouvelleSession(), 'toucher');
      const zone = element(montage.racine, 'bouton-mot');

      zone.click();
      await montage.fixture.whenStable();
      expect(montage.racine.querySelector('[data-testid="mot"]')).not.toBeNull();
      document.dispatchEvent(new Event('visibilitychange'));
      await montage.fixture.whenStable();
      expect(montage.racine.querySelector('[data-testid="mot"]')).toBeNull();

      zone.click();
      await montage.fixture.whenStable();
      expect(montage.racine.querySelector('[data-testid="mot"]')).not.toBeNull();
      bouton(montage.racine, 'Joueur suivant').click();
      await montage.fixture.whenStable();
      expect(montage.racine.querySelector('h1')?.textContent).toContain('Bruno');
      expect(montage.racine.querySelector('[data-testid="mot"]')).toBeNull();
      expect(bouton(montage.racine, 'Joueur suivant').disabled).toBe(true);
    });
  });

  describe('vibrations', () => {
    const MOTIF_MOT = motifDeVibration('mot', true);
    const MOTIF_REVELATION = motifDeVibration('revelation', true);

    it('vibre à la première apparition du mot seulement : rien n’annonce qu’on relit', async () => {
      const montage = await monter(nouvelleSession());
      const zone = element(montage.racine, 'bouton-mot');
      expect(montage.vibrations).toEqual([]);

      await declencher(montage, zone, 'pointerdown');
      expect(montage.vibrations).toEqual([MOTIF_MOT]);

      // Un appui répété sans relâchement ne fait pas réapparaître le mot.
      await declencher(montage, zone, 'pointerdown');
      await declencher(montage, zone, 'pointerup');
      expect(montage.vibrations).toEqual([MOTIF_MOT]);

      await declencher(montage, zone, 'pointerdown');
      expect(montage.vibrations).toEqual([MOTIF_MOT]);
    });

    it('en mode toucher, vibre quand le mot apparaît et pas quand il se cache', async () => {
      const montage = await monter(nouvelleSession(), 'toucher');
      const zone = element(montage.racine, 'bouton-mot');

      zone.click();
      await montage.fixture.whenStable();
      expect(montage.vibrations).toEqual([MOTIF_MOT]);

      zone.click();
      await montage.fixture.whenStable();
      expect(montage.vibrations).toEqual([MOTIF_MOT]);
    });

    it('ne trahit aucun rôle : le même motif pour le civil, l’intrus, le dindon et le joueur sans mot', async () => {
      for (const configuration of [CONFIGURATION, AVEC_DINDON, AVEC_SANS_MOT]) {
        const session = nouvelleSession(1, configuration);
        for (const joueur of session.partie.joueurs) {
          const montage = await monter(auTourDe(session, joueur.id));

          await declencher(montage, element(montage.racine, 'bouton-mot'), 'pointerdown');

          expect(montage.vibrations, joueur.role).toEqual([MOTIF_MOT]);
          TestBed.resetTestingModule();
        }
      }
    });

    it('vibre une fois, plus fort, à la révélation du rôle du joueur éliminé', async () => {
      const vote = enVote(nouvelleSession());
      const montage = await monter(eliminer(vote, idDeRole(vote, 'civil')));

      expect(montage.vibrations).toEqual([MOTIF_REVELATION]);

      montage.fixture.detectChanges();
      await montage.fixture.whenStable();
      expect(montage.vibrations).toEqual([MOTIF_REVELATION]);
    });

    it('donne la même vibration à la révélation quel que soit le rôle révélé', async () => {
      const vote = enVote(nouvelleSession());
      const montage = await monter(eliminer(vote, idDeRole(vote, 'intrus')));

      expect(montage.vibrations).toEqual([MOTIF_REVELATION]);
    });

    it('ne vibre jamais quand le réglage est coupé', async () => {
      const distribution = await monter(nouvelleSession(), 'maintenir', horlogeFigee(), false);
      await declencher(distribution, element(distribution.racine, 'bouton-mot'), 'pointerdown');
      expect(element(distribution.racine, 'mot')).toBeTruthy();
      expect(distribution.vibrations).toEqual([]);
      TestBed.resetTestingModule();

      const vote = enVote(nouvelleSession());
      const revelation = await monter(
        eliminer(vote, idDeRole(vote, 'civil')),
        'maintenir',
        horlogeFigee(),
        false,
      );
      expect(element(revelation.racine, 'role-revele')).toBeTruthy();
      expect(revelation.vibrations).toEqual([]);
    });
  });

  describe('sons', () => {
    const SON_ELIMINATION = sonDuMoment('elimination', true);
    const SON_DE_FIN = sonDuMoment('fin', true);

    function finDePartie(): SessionIntrus {
      const vote = enVote(nouvelleSession());
      return deviner(
        continuerApresRevelation(eliminer(vote, idDeRole(vote, 'intrus')), alea(5)),
        false,
        alea(5),
      );
    }

    it('ne joue aucun son pendant la distribution des mots', async () => {
      const montage = await monter(nouvelleSession());

      await declencher(montage, element(montage.racine, 'bouton-mot'), 'pointerdown');
      await declencher(montage, element(montage.racine, 'bouton-mot'), 'pointerup');

      expect(montage.sons).toEqual([]);
    });

    it('joue un son court, une seule fois, à la révélation d’un éliminé', async () => {
      const vote = enVote(nouvelleSession());
      const montage = await monter(eliminer(vote, idDeRole(vote, 'civil')));

      expect(montage.sons).toEqual([SON_ELIMINATION]);

      montage.fixture.detectChanges();
      await montage.fixture.whenStable();
      expect(montage.sons).toEqual([SON_ELIMINATION]);
    });

    it('ne trahit aucun rôle : le même son pour un civil et pour un intrus éliminés', async () => {
      const vote = enVote(nouvelleSession());
      const montage = await monter(eliminer(vote, idDeRole(vote, 'intrus')));

      expect(montage.sons).toEqual([SON_ELIMINATION]);
    });

    it('joue le son à chaque nouvelle élimination', async () => {
      const montage = await monter(enVote(nouvelleSession()));
      const idCivil = idDeRole(montage.store.session() as SessionIntrus, 'civil');

      montage.store.eliminer(idCivil);
      await montage.fixture.whenStable();

      expect(element(montage.racine, 'role-revele')).toBeTruthy();
      expect(montage.sons).toEqual([SON_ELIMINATION]);
    });

    it('joue un signal discret, une seule fois, quand l’écran de fin arrive', async () => {
      const vote = enVote(nouvelleSession());
      const montage = await monter(eliminer(vote, idDeRole(vote, 'intrus')));
      await appuyer(montage, 'Passer à la devinette');
      expect(montage.sons).toEqual([SON_ELIMINATION]);

      await appuyer(montage, 'J’ai dit mon mot');
      expect(montage.sons).toEqual([SON_ELIMINATION]);

      await appuyer(montage, 'Ce n’est pas ça');
      expect(element(montage.racine, 'titre-fin')).toBeTruthy();
      expect(montage.sons).toEqual([SON_ELIMINATION, SON_DE_FIN]);

      montage.fixture.detectChanges();
      await montage.fixture.whenStable();
      expect(montage.sons).toEqual([SON_ELIMINATION, SON_DE_FIN]);
    });

    /** Le seul intrus sort et se trompe (ou trouve) à la devinette : la partie s’arrête là. */
    async function terminerParLaDevinette(montage: Montage, motTrouve: boolean): Promise<void> {
      await appuyer(montage, 'J’ai dit mon mot');
      await appuyer(montage, motTrouve ? 'C’est ça' : 'Ce n’est pas ça');
    }

    function aLaDevinette(): SessionIntrus {
      const vote = enVote(nouvelleSession());
      return continuerApresRevelation(eliminer(vote, idDeRole(vote, 'intrus')), alea(5));
    }

    /** Les civils sortent un à un : la dernière révélation donne la partie à l’intrus. */
    function aLaDerniereRevelation(): SessionIntrus {
      let session = enVote(nouvelleSession());
      for (;;) {
        session = eliminer(session, idDeRole(session, 'civil'));
        if (session.partie.statut === 'terminee') {
          return session;
        }
        session = passerAuVote(continuerApresRevelation(session, alea(5)), horlogeFigee());
      }
    }

    it('joue le même signal quel que soit le camp qui gagne, en terminant la partie', async () => {
      const civils = await monter(aLaDevinette());
      expect(civils.sons).toEqual([]);
      await terminerParLaDevinette(civils, false);
      expect(element(civils.racine, 'titre-fin').textContent?.trim()).toBe('Les civils gagnent');
      expect(civils.sons).toEqual([SON_DE_FIN]);
      TestBed.resetTestingModule();

      const intrus = await monter(aLaDevinette());
      await terminerParLaDevinette(intrus, true);
      expect(element(intrus.racine, 'titre-fin').textContent?.trim()).toBe('L’intrus gagne');
      expect(intrus.sons).toEqual([SON_DE_FIN]);
    });

    it('joue le signal de fin une fois quand la dernière révélation mène à l’écran de fin', async () => {
      const montage = await monter(aLaDerniereRevelation());
      expect(montage.sons).toEqual([SON_ELIMINATION]);

      await appuyer(montage, 'Voir les résultats');
      expect(element(montage.racine, 'titre-fin').textContent?.trim()).toBe('L’intrus gagne');
      expect(montage.sons).toEqual([SON_ELIMINATION, SON_DE_FIN]);

      montage.fixture.detectChanges();
      await montage.fixture.whenStable();
      expect(montage.sons).toEqual([SON_ELIMINATION, SON_DE_FIN]);
    });

    it('ignore « Retour à l’accueil » touché aussitôt après « Voir les résultats »', async () => {
      const montage = await monter(aLaDerniereRevelation());
      const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      await appuyer(montage, 'Voir les résultats');

      // Le second toucher d'un double toucher tombe sur le bouton du dessous, au même instant.
      bouton(montage.racine, 'Retour à l’accueil').click();
      await montage.fixture.whenStable();

      expect(element(montage.racine, 'titre-fin').textContent?.trim()).toBe('L’intrus gagne');
      expect(naviguer).not.toHaveBeenCalled();
      const enregistree = montage.stockage.lire<SessionIntrus | null>(
        CLE_SESSION_INTRUS,
        null,
        (valeur): valeur is SessionIntrus | null => valeur === null || estSessionIntrus(valeur),
      );
      expect(enregistree?.etape.phase).toBe('fin');

      await appuyer(montage, 'Retour à l’accueil');

      expect(naviguer).toHaveBeenCalledWith(['/']);
      expect(montage.store.session()).toBeNull();
    });

    it('ne joue pas le signal de fin en affichant une partie déjà finie', async () => {
      const montage = await monter(finDePartie());

      expect(element(montage.racine, 'titre-fin')).toBeTruthy();
      expect(montage.sons).toEqual([]);
    });

    it('ne rejoue pas le signal de fin en réaffichant l’écran de fin d’une partie déjà saluée', async () => {
      const premier = await monter(aLaDevinette());
      await terminerParLaDevinette(premier, false);
      expect(premier.sons).toEqual([SON_DE_FIN]);
      const partieFinie = premier.store.session();
      if (partieFinie === null) {
        throw new Error('Session introuvable');
      }
      premier.fixture.destroy();
      TestBed.resetTestingModule();

      const second = await monter(
        partieFinie,
        'maintenir',
        horlogeFigee(),
        undefined,
        premier.stockage,
      );
      expect(element(second.racine, 'titre-fin').textContent?.trim()).toBe('Les civils gagnent');
      expect(second.sons).toEqual([]);
    });

    it('ne rejoue pas le signal de fin en relançant une partie', async () => {
      const montage = await monter(aLaDevinette());
      await terminerParLaDevinette(montage, false);
      expect(montage.sons).toEqual([SON_DE_FIN]);

      await appuyer(montage, 'Rejouer');

      expect(montage.store.session()?.etape.phase).toBe('distribution');
      expect(montage.sons).toEqual([SON_DE_FIN]);
    });

    it('ne joue aucun son quand le réglage « Sons » est coupé, mais vibre encore', async () => {
      const vote = enVote(nouvelleSession());
      const revelation = await monter(
        eliminer(vote, idDeRole(vote, 'civil')),
        'maintenir',
        horlogeFigee(),
        undefined,
        creerStockageEnMemoire(),
        false,
      );
      expect(element(revelation.racine, 'role-revele')).toBeTruthy();
      expect(revelation.sons).toEqual([]);
      expect(revelation.vibrations).toEqual([motifDeVibration('revelation', true)]);
      TestBed.resetTestingModule();

      const fin = await monter(
        aLaDevinette(),
        'maintenir',
        horlogeFigee(),
        undefined,
        creerStockageEnMemoire(),
        false,
      );
      await terminerParLaDevinette(fin, false);
      expect(element(fin.racine, 'titre-fin')).toBeTruthy();
      expect(fin.sons).toEqual([]);
    });
  });

  describe('indices', () => {
    const rappel = (racine: HTMLElement): string[] =>
      Array.from(element(racine, 'rappel-regles').querySelectorAll('li')).map(
        (ligne) => ligne.textContent?.trim() ?? '',
      );

    it('rappelle le principe du jeu au premier tour, quand toute la table regarde l’écran', async () => {
      const { racine } = await monter(enIndices(nouvelleSession()));

      expect(racine.querySelector('h1')?.textContent).toContain('tour 1');
      expect(rappel(racine)).toEqual([
        'Tout le monde a le même mot, sauf l’intrus. Il ne sait pas qu’il l’est.',
        'Un intrus éliminé a un seul essai pour dire le mot des civils et gagner.',
      ]);
    });

    it('rappelle aussi le dindon quand la partie en compte un', async () => {
      const { racine } = await monter(enIndices(nouvelleSession(1, AVEC_DINDON)));

      expect(rappel(racine)).toEqual([
        'Tout le monde a le même mot, sauf l’intrus. Il ne sait pas qu’il l’est.',
        'Un intrus éliminé a un seul essai pour dire le mot des civils et gagner.',
        'Le dindon a le mot des civils. Il veut se faire éliminer.',
      ]);
    });

    it('rappelle aussi les inséparables quand la partie en compte', async () => {
      const { racine } = await monter(enIndices(nouvelleSession(1, AVEC_INSEPARABLES)));

      expect(rappel(racine)).toEqual([
        'Tout le monde a le même mot, sauf l’intrus. Il ne sait pas qu’il l’est.',
        'Un intrus éliminé a un seul essai pour dire le mot des civils et gagner.',
        'Deux civils sont inséparables. Si l’un est éliminé, l’autre sort avec lui.',
      ]);
    });

    it('rappelle la durée de la discussion quand le minuteur est choisi', async () => {
      const { racine } = await monter(enIndices(nouvelleSession(1, AVEC_MINUTEUR)));

      expect(rappel(racine)).toEqual([
        'Tout le monde a le même mot, sauf l’intrus. Il ne sait pas qu’il l’est.',
        'Un intrus éliminé a un seul essai pour dire le mot des civils et gagner.',
        'Avant chaque vote, vous avez 2 minutes pour discuter.',
      ]);
    });

    it('ne désigne aucun joueur dans le rappel', async () => {
      const session = enIndices(nouvelleSession(1, AVEC_DINDON));
      const { racine } = await monter(session);

      const contenu = element(racine, 'rappel-regles').textContent ?? '';
      for (const joueur of session.partie.joueurs) {
        expect(contenu).not.toContain(joueur.prenom);
      }
    });

    it('n’affiche aucune contrainte quand la variante n’est pas choisie', async () => {
      const { racine } = await monter(enIndices(nouvelleSession()));

      expect(racine.querySelector('[data-testid="contrainte-du-tour"]')).toBeNull();
    });

    it('affiche la contrainte du tour à toute la table quand la variante est choisie', async () => {
      const session = enIndices(nouvelleSession(1, AVEC_CONTRAINTE));
      const tiree = contrainteDuTour(session);
      const { racine } = await monter(session);

      const bloc = element(racine, 'contrainte-du-tour');
      expect(bloc.querySelector('h2')?.textContent?.trim()).toBe('La contrainte du tour');
      expect(bloc.querySelector('p')?.textContent?.trim()).toBe(
        tiree === null ? '' : texteContrainte(tiree),
      );
    });

    it('affiche une autre contrainte au tour suivant', async () => {
      const vote = enVote(nouvelleSession(1, AVEC_CONTRAINTE));
      const tour2 = continuerApresRevelation(eliminer(vote, idDeRole(vote, 'civil')), alea(4));
      const { racine } = await monter(tour2);

      const premiere = vote.contraintes?.[0];
      expect(premiere).toBeDefined();
      expect(
        element(racine, 'contrainte-du-tour').querySelector('p')?.textContent?.trim(),
      ).not.toBe(premiere === undefined ? '' : texteContrainte(premiere));
    });

    it('ne rappelle plus rien à partir du deuxième tour', async () => {
      const vote = enVote(nouvelleSession());
      const tour2 = continuerApresRevelation(eliminer(vote, idDeRole(vote, 'civil')), alea(4));
      const { racine } = await monter(tour2);

      expect(racine.querySelector('h1')?.textContent).toContain('tour 2');
      expect(racine.querySelector('[data-testid="rappel-regles"]')).toBeNull();
    });
  });

  describe('révélation', () => {
    it('retourne la carte du joueur éliminé, dont la face porte son rôle', async () => {
      const vote = enVote(nouvelleSession());
      const idCivil = idDeRole(vote, 'civil');
      const montage = await monter(eliminer(vote, idCivil));

      expect(element(montage.racine, 'titre-revelation').textContent).toContain(
        `${vote.partie.joueurs[idCivil].prenom} avait le mot des civils`,
      );
      expect(element(montage.racine, 'role-revele').textContent?.trim()).toBe('Civil');
      expect(montage.racine.querySelector('app-carte')?.classList).toContain('carte--ouverte');
    });
  });

  describe('révélation du dindon', () => {
    it('révèle le dindon, annonce sa victoire et laisse la partie continuer', async () => {
      const vote = enVote(nouvelleSession(1, AVEC_DINDON));
      const idDindon = idDeRole(vote, 'dindon');
      const montage = await monter(eliminer(vote, idDindon));
      const { racine } = montage;

      expect(element(racine, 'titre-revelation').textContent?.trim()).toBe(
        `${vote.partie.joueurs[idDindon].prenom} était le dindon`,
      );
      expect(element(racine, 'role-revele').textContent?.trim()).toBe('Dindon');
      expect(racine.textContent).toContain('Le dindon a réussi son coup : il gagne.');
      expect(racine.textContent).toContain('La partie continue.');
      bouton(racine, 'Commencer le tour suivant').click();
      await montage.fixture.whenStable();
      expect(montage.store.session()?.etape.phase).toBe('indices');
    });
  });

  describe('révélation des inséparables', () => {
    it('annonce les deux sorties, les deux prénoms et leur rôle, puis laisse la partie continuer sans eux', async () => {
      const vote = enVote(nouvelleSession(1, AVEC_INSEPARABLES));
      const [idElimine, idEmporte] = idsDesInseparables(vote);
      const elimine = vote.partie.joueurs[idElimine].prenom;
      const emporte = vote.partie.joueurs[idEmporte].prenom;
      const montage = await monter(eliminer(vote, idElimine));
      const { racine } = montage;

      expect(element(racine, 'titre-revelation').textContent?.trim()).toBe(
        `${elimine} et ${emporte} avaient le mot des civils`,
      );
      expect(element(racine, 'role-revele').textContent?.trim()).toBe('Civils');
      expect(racine.textContent).toContain(
        `${elimine} et ${emporte} étaient inséparables\u00a0: ${emporte} sort aussi. La partie continue.`,
      );

      bouton(racine, 'Commencer le tour suivant').click();
      await montage.fixture.whenStable();
      const session = montage.store.session();
      expect(session?.etape.phase).toBe('indices');
      const ordre = Array.from(racine.querySelectorAll('app-indices li')).map(
        (ligne) => ligne.textContent ?? '',
      );
      expect(ordre.some((ligne) => ligne.includes(elimine) || ligne.includes(emporte))).toBe(false);
      expect(session?.partie.joueurs.filter((j) => j.elimine).map((j) => j.id)).toEqual(
        [idElimine, idEmporte].sort((a, b) => a - b),
      );
    });

    it('ne change rien à la révélation d’un civil sans inséparable', async () => {
      const vote = enVote(nouvelleSession(1, AVEC_INSEPARABLES));
      const seul = vote.partie.joueurs.find(
        (j) => j.role === 'civil' && j.inseparable === undefined,
      );
      const montage = await monter(eliminer(vote, seul?.id ?? -1));

      expect(element(montage.racine, 'titre-revelation').textContent?.trim()).toBe(
        `${seul?.prenom} avait le mot des civils`,
      );
      expect(element(montage.racine, 'role-revele').textContent?.trim()).toBe('Civil');
      expect(montage.racine.textContent).not.toContain('inséparables');
    });
  });

  describe('dernière chance de l’intrus', () => {
    async function intrusElimine(): Promise<{ montage: Montage; prenom: string }> {
      const vote = enVote(nouvelleSession());
      const idIntrus = idDeRole(vote, 'intrus');
      const montage = await monter(eliminer(vote, idIntrus));
      return { montage, prenom: vote.partie.joueurs[idIntrus].prenom };
    }

    it('annonce à l’intrus éliminé sa dernière chance au lieu de finir la partie', async () => {
      const { montage, prenom } = await intrusElimine();

      expect(element(montage.racine, 'titre-revelation').textContent?.trim()).toBe(
        `${prenom} avait le mot de l’intrus`,
      );
      expect(montage.racine.textContent).toContain(
        `Dernière chance pour ${prenom} : deviner le mot des civils.`,
      );
      await appuyer(montage, 'Passer à la devinette');
      expect(montage.racine.querySelector('h1')?.textContent).toContain(
        `La devinette ${dePrenom(prenom)}`,
      );
      expect(montage.racine.querySelector('[data-testid="mot-civils"]')).toBeNull();
    });

    async function enDevinette(): Promise<{ montage: Montage; motCivil: string }> {
      const { montage } = await intrusElimine();
      await appuyer(montage, 'Passer à la devinette');
      return { montage, motCivil: montage.store.session()?.partie.paire.motCivil ?? '' };
    }

    /** Un des deux intrus sort : la partie peut continuer, le mot doit rester secret. */
    async function enDevinetteSecrete(
      mode: ModeAffichageMot = 'maintenir',
    ): Promise<{ montage: Montage; motCivil: string }> {
      const vote = enVote(nouvelleSession(1, INTRUS_LE_SAIT));
      const session = continuerApresRevelation(eliminer(vote, idDeRole(vote, 'intrus')), alea(5));
      return { montage: await monter(session, mode), motCivil: session.partie.paire.motCivil };
    }

    it('fait dire le mot à voix haute, une seule fois, sans rien à écrire ni montrer le mot', async () => {
      const { montage, motCivil } = await enDevinette();

      expect(element(montage.racine, 'enjeu-devinette').textContent?.trim()).toBe(
        'Si c’est le bon mot, le camp des intrus gagne la partie.',
      );
      expect(montage.racine.textContent).toContain('à voix haute');
      expect(montage.racine.textContent).toContain('un seul essai');
      expect(montage.racine.querySelector('input')).toBeNull();
      expect(montage.racine.textContent).not.toContain(motCivil);
      expect(montage.racine.textContent).not.toContain('C’est ça');
    });

    it('dit la même chose avant la réponse, que la partie puisse continuer ou non', async () => {
      const { montage } = await enDevinette();
      const chapeau = (racine: HTMLElement) =>
        racine
          .querySelector('.chapeau')
          ?.textContent?.replace(/^\s*\S+,/, '')
          .trim();
      const attendu = chapeau(montage.racine);
      TestBed.resetTestingModule();

      const { montage: secrete } = await enDevinetteSecrete();
      expect(chapeau(secrete.racine)).toBe(attendu);
    });

    it('montre ensuite le mot à la table, qui tranche avec la règle des cas limites', async () => {
      const { montage, motCivil } = await enDevinette();
      await appuyer(montage, 'J’ai dit mon mot');

      expect(element(montage.racine, 'mot-civils').textContent?.trim()).toBe(motCivil);
      expect(element(montage.racine, 'regle-mot-juste').textContent?.trim()).toBe(
        regleDuMotJuste(),
      );
      expect(montage.racine.textContent).not.toContain('J’ai dit mon mot');
      await appuyer(montage, 'C’est ça');
      expect(element(montage.racine, 'titre-fin').textContent?.trim()).toBe('L’intrus gagne');
    });

    it('fait gagner les civils quand la table touche « Ce n’est pas ça »', async () => {
      const { montage } = await enDevinette();
      await appuyer(montage, 'J’ai dit mon mot');
      await appuyer(montage, 'Ce n’est pas ça');
      expect(element(montage.racine, 'titre-fin').textContent?.trim()).toBe('Les civils gagnent');
    });

    it('ignore un verdict touché au même instant que « J’ai dit mon mot »', async () => {
      const { montage } = await enDevinette();
      await appuyer(montage, 'J’ai dit mon mot');
      bouton(montage.racine, 'C’est ça').click();
      await montage.fixture.whenStable();
      expect(montage.store.session()?.etape.phase).toBe('devinette');
    });

    it('cache le mot à la table si la partie peut continuer : l’éliminé le vérifie en secret', async () => {
      const { montage, motCivil } = await enDevinetteSecrete();
      await appuyer(montage, 'J’ai dit mon mot');

      expect(montage.racine.textContent).toContain('garde l’écran pour toi');
      expect(montage.racine.textContent).not.toContain(motCivil);
      expect(bouton(montage.racine, 'C’est ça').disabled).toBe(true);
      expect(bouton(montage.racine, 'Ce n’est pas ça').disabled).toBe(true);

      await declencher(montage, element(montage.racine, 'bouton-mot'), 'pointerdown');
      expect(element(montage.racine, 'mot-civils').textContent?.trim()).toBe(motCivil);
      await declencher(montage, element(montage.racine, 'bouton-mot'), 'pointerup');
      expect(montage.racine.textContent).not.toContain(motCivil);

      await appuyer(montage, 'Ce n’est pas ça');
      expect(montage.store.session()?.etape.phase).toBe('indices');
      expect(montage.racine.textContent).not.toContain(motCivil);
    });

    it('suit le réglage « toucher pour afficher » pour la vérification secrète', async () => {
      const { montage, motCivil } = await enDevinetteSecrete('toucher');
      await appuyer(montage, 'J’ai dit mon mot');
      element(montage.racine, 'bouton-mot').click();
      await montage.fixture.whenStable();
      expect(element(montage.racine, 'mot-civils').textContent?.trim()).toBe(motCivil);
      await appuyer(montage, 'C’est ça');
      expect(element(montage.racine, 'titre-fin').textContent?.trim()).toBe('Les intrus gagnent');
    });

    /** Recharge la page : un nouvel écran relit la session enregistrée sur le téléphone. */
    async function recharger(montage: Montage): Promise<Montage> {
      const enregistree = montage.stockage.lire<SessionIntrus | null>(
        CLE_SESSION_INTRUS,
        null,
        (valeur): valeur is SessionIntrus | null => valeur === null || estSessionIntrus(valeur),
      );
      if (enregistree === null) {
        throw new Error('Session introuvable');
      }
      montage.fixture.destroy();
      TestBed.resetTestingModule();
      return monter(enregistree, 'maintenir', horlogeFigee(), undefined, montage.stockage);
    }

    it('reprend là où elle en était quand on recharge la page, avant comme après la réponse', async () => {
      const { montage, motCivil } = await enDevinette();

      const avant = await recharger(montage);
      expect(avant.racine.textContent).not.toContain(motCivil);
      // Le rechargement a lieu un peu plus tard : l’horloge du téléphone a continué d’avancer.
      avant.avancer(60_000);
      await appuyer(avant, 'J’ai dit mon mot');

      const apres = await recharger(avant);
      apres.avancer(120_000);
      expect(element(apres.racine, 'mot-civils').textContent?.trim()).toBe(motCivil);
      expect(apres.racine.textContent).not.toContain('J’ai dit mon mot');
      await appuyer(apres, 'Ce n’est pas ça');
      expect(element(apres.racine, 'titre-fin').textContent?.trim()).toBe('Les civils gagnent');
    });
  });

  describe('vote', () => {
    it('ne propose que les joueurs encore en jeu et demande une confirmation', async () => {
      const premierVote = enVote(nouvelleSession());
      const idCivil = idDeRole(premierVote, 'civil');
      const elimine = premierVote.partie.joueurs[idCivil].prenom;
      const secondVote = passerAuVote(
        continuerApresRevelation(eliminer(premierVote, idCivil), alea(4)),
        horlogeFigee(),
      );
      const montage = await monter(secondVote);

      const choix = Array.from(montage.racine.querySelectorAll('[data-testid="choix-vote"]'));
      const proposes = choix.map((candidat) => candidat.textContent?.trim());
      expect(proposes).toHaveLength(4);
      expect(proposes).not.toContain(elimine);

      const cible = choix[0] as HTMLButtonElement;
      const prenomCible = cible.textContent?.trim() ?? '';
      cible.click();
      await montage.fixture.whenStable();
      expect(montage.store.session()?.etape.phase).toBe('vote');
      expect(montage.racine.querySelector('dialog h2')?.textContent?.trim()).toBe(
        `Éliminer ${prenomCible}\u00a0?`,
      );

      bouton(montage.racine, `Éliminer ${prenomCible}`).click();
      await montage.fixture.whenStable();
      expect(montage.store.session()?.etape.phase).toBe('revelation');
    });
  });

  describe('indices chronométrés', () => {
    const DEBUT = 1_700_000_000_000;
    const BIP = sonDuMoment('bip', true);

    /** L'écran des indices du premier tour, chrono pas encore lancé. */
    const avantLeChrono = (configuration = AVEC_CHRONO): SessionIntrus =>
      arriverSurLEcran(enIndices(nouvelleSession(1, configuration)), horlogeFigee(DEBUT - 60_000));

    /** Le chrono du premier joueur est parti à DEBUT. */
    const auxIndices = (): SessionIntrus =>
      arriverSurLEcran(lancerLeChrono(avantLeChrono()), horlogeFigee(DEBUT));

    const ordre = (session: SessionIntrus): string[] =>
      session.etape.phase === 'indices'
        ? session.etape.ordre.map((id) => session.partie.joueurs[id].prenom)
        : [];

    const chrono = (racine: HTMLElement): string =>
      element(racine, 'chrono-indice').textContent?.trim() ?? '';

    afterEach(() => {
      vi.useRealTimers();
    });

    it('laisse la table tout lire avant de lancer le chrono, puis n’affiche plus rien de nouveau', async () => {
      const session = avantLeChrono({ ...AVEC_CHRONO, contrainteDuTour: true });
      const [premier] = ordre(session);
      const montage = await monter(session, 'maintenir', horlogeFigee(DEBUT));

      expect(montage.racine.querySelector('[data-testid="chrono-indice"]')).toBeNull();
      expect(element(montage.racine, 'rappel-regles')).toBeTruthy();
      const contrainte = element(montage.racine, 'contrainte-du-tour').textContent;

      await appuyer(montage, `Lancer le chrono de ${premier}`.replace(/de (?=[AE])/, 'd’'));

      expect(chrono(montage.racine)).toBe('10 s');
      expect(element(montage.racine, 'contrainte-du-tour').textContent).toBe(contrainte);
      expect(montage.racine.querySelector('[data-testid="rappel-regles"]')).toBeNull();
      expect(montage.racine.querySelector('[data-testid="consigne-indices"]')).toBeNull();
    });

    it('donne la parole au premier de l’ordre, avec 10 secondes et le bouton pour passer au suivant', async () => {
      const session = auxIndices();
      const [premier, second] = ordre(session);
      const { racine } = await monter(session, 'maintenir', horlogeFigee(DEBUT));

      expect(element(racine, 'consigne-parole').textContent?.trim()).toBe(
        `À toi, ${premier}\u00a0: ton indice en 10 secondes.`,
      );
      expect(chrono(racine)).toBe('10 s');
      expect(bouton(racine, `Au tour de ${second}`)).toBeTruthy();
      expect(() => bouton(racine, 'Passer au vote')).toThrow();
      const enCours = racine.querySelector('[data-testid="ordre-joueur"][aria-current="true"]');
      expect(enCours?.textContent).toContain(premier);
    });

    it('décompte les secondes, puis affiche le dépassement sans rien bloquer', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      let maintenant = DEBUT;
      const session = auxIndices();
      const montage = await monter(session, 'maintenir', () => maintenant);

      maintenant += 3_000;
      vi.advanceTimersByTime(1_000);
      await montage.fixture.whenStable();
      expect(chrono(montage.racine)).toBe('7 s');

      maintenant += 7_000;
      vi.advanceTimersByTime(1_000);
      await montage.fixture.whenStable();
      expect(chrono(montage.racine)).toBe('Temps écoulé');

      maintenant += 4_000;
      vi.advanceTimersByTime(1_000);
      await montage.fixture.whenStable();
      expect(chrono(montage.racine)).toBe('Temps dépassé de 4 s');
      expect(bouton(montage.racine, `Au tour de ${ordre(session)[1]}`).disabled).toBe(false);
    });

    it('passe la parole au suivant, dont le chrono repart de 10 secondes', async () => {
      const session = auxIndices();
      const [, second, troisieme] = ordre(session);
      const montage = await monter(session, 'maintenir', horlogeFigee(DEBUT + 15_000));
      expect(chrono(montage.racine)).toBe('Temps dépassé de 5 s');

      await appuyer(montage, `Au tour de ${second}`);

      expect(element(montage.racine, 'consigne-parole').textContent).toContain(second);
      expect(chrono(montage.racine)).toBe('10 s');
      expect(bouton(montage.racine, `Au tour de ${troisieme}`)).toBeTruthy();
    });

    it('propose de passer au vote une fois le dernier joueur à la parole', async () => {
      let session = auxIndices();
      for (let rang = 1; rang < ordre(session).length; rang++) {
        session = passerLaParole(session);
      }
      const { racine } = await monter(session, 'maintenir', horlogeFigee(DEBUT));

      expect(bouton(racine, 'Passer au vote')).toBeTruthy();
      expect(element(racine, 'consigne-parole').textContent).toContain(ordre(session).at(-1));
    });

    it('garde le focus sur le bouton du pouce jusqu’à « Passer au vote »', async () => {
      const session = auxIndices();
      const prenoms = ordre(session);
      const montage = await monter(session, 'maintenir', horlogeFigee(DEBUT));

      bouton(montage.racine, `Au tour de ${prenoms[1]}`).focus();
      for (const suivant of prenoms.slice(1)) {
        await appuyer(montage, `Au tour de ${suivant}`);
      }

      expect(document.activeElement).toBe(bouton(montage.racine, 'Passer au vote'));
    });

    it('annonce une seule fois la fin du temps, sans annoncer le décompte', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      let maintenant = DEBUT;
      const montage = await monter(auxIndices(), 'maintenir', () => maintenant);
      const annonces = (): string[] =>
        Array.from(montage.racine.querySelectorAll('[role="alert"], [role="status"]')).map(
          (zone) => zone.textContent?.trim() ?? '',
        );

      expect(annonces()).toEqual([]);
      expect(element(montage.racine, 'chrono-indice').getAttribute('aria-live')).not.toBe('polite');

      maintenant += 10_000;
      vi.advanceTimersByTime(1_000);
      await montage.fixture.whenStable();
      expect(annonces()).toEqual(['Temps écoulé']);

      maintenant += 3_000;
      vi.advanceTimersByTime(3_000);
      await montage.fixture.whenStable();
      expect(annonces()).toEqual(['Temps écoulé']);
      expect(chrono(montage.racine)).toBe('Temps dépassé de 3 s');
    });

    it('reprend le chrono où il en était après un rechargement', async () => {
      const { racine } = await monter(auxIndices(), 'maintenir', horlogeFigee(DEBUT + 4_200));

      expect(chrono(racine)).toBe('6 s');
    });

    it('fait un bip, une seule fois, quand le temps est écoulé, si les sons sont activés', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      let maintenant = DEBUT + 9_000;
      const montage = await monter(
        auxIndices(),
        'maintenir',
        () => maintenant,
        undefined,
        undefined,
        true,
      );
      expect(montage.sons).toEqual([]);

      maintenant += 1_000;
      vi.advanceTimersByTime(1_000);
      await montage.fixture.whenStable();
      maintenant += 3_000;
      vi.advanceTimersByTime(3_000);
      await montage.fixture.whenStable();

      expect(montage.sons).toEqual([BIP]);
    });

    it('ne fait aucun bip quand les sons sont coupés', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      let maintenant = DEBUT + 9_000;
      const montage = await monter(
        auxIndices(),
        'maintenir',
        () => maintenant,
        undefined,
        undefined,
        false,
      );

      maintenant += 2_000;
      vi.advanceTimersByTime(1_000);
      await montage.fixture.whenStable();

      expect(montage.sons).toEqual([]);
    });

    it('ne refait pas le bip en rechargeant un écran dont le temps était déjà écoulé', async () => {
      const montage = await monter(
        auxIndices(),
        'maintenir',
        horlogeFigee(DEBUT + 20_000),
        undefined,
        undefined,
        true,
      );

      expect(montage.sons).toEqual([]);
    });

    it('n’affiche aucun chrono sans la variante', async () => {
      const { racine } = await monter(enIndices(nouvelleSession()));

      expect(racine.querySelector('[data-testid="chrono-indice"]')).toBeNull();
      expect(bouton(racine, 'Passer au vote')).toBeTruthy();
    });
  });

  describe('enquêteur', () => {
    /** Le téléphone fait le tour jusqu'à l'enquêteur, qui tient le téléphone devant son bulletin. */
    function bulletinDeLEnqueteur(session: SessionIntrus): SessionIntrus {
      const enqueteur = idDeLEnqueteur(session);
      let courante = commencerVoteSecret(session);
      for (const votant of votants(courante)) {
        courante = prendreLeTelephone(courante);
        if (votant === enqueteur) {
          return courante;
        }
        const cible = votants(courante).find((id) => id !== votant && id !== enqueteur) ?? -1;
        courante = voterEnSecret(courante, cible);
      }
      throw new Error('Enquêteur introuvable');
    }

    const auVote = (): SessionIntrus => enVote(nouvelleSession(1, AVEC_ENQUETEUR));

    it('dit à l’enquêteur son rôle sous son mot, et à lui seul, pendant que le mot est affiché', async () => {
      const session = nouvelleSession(1, AVEC_ENQUETEUR);
      const enqueteur = idDeLEnqueteur(session);
      for (const joueur of session.partie.joueurs) {
        const montage = await monter(auTourDe(session, joueur.id));
        const { racine } = montage;
        const zone = element(racine, 'bouton-mot');
        expect(racine.querySelector('[data-testid="enqueteur"]')).toBeNull();

        await declencher(montage, zone, 'pointerdown');
        if (joueur.id === enqueteur) {
          expect(element(racine, 'enqueteur').textContent?.trim()).toBe(
            'Tu es l’enquêteur\u00a0: en votant, tu pourras enquêter une fois.',
          );
          expect(suit(element(racine, 'mot'), element(racine, 'enqueteur'))).toBe(true);
        } else {
          expect(racine.querySelector('[data-testid="enqueteur"]')).toBeNull();
        }

        await declencher(montage, zone, 'pointerup');
        expect(racine.querySelector('[data-testid="enqueteur"]')).toBeNull();
        TestBed.resetTestingModule();
      }
    });

    it('ne propose l’enquête que sur le bulletin de l’enquêteur', async () => {
      const session = auVote();
      const enqueteur = idDeLEnqueteur(session);
      let courante = prendreLeTelephone(commencerVoteSecret(session));
      if (votants(courante)[0] === enqueteur) {
        courante = prendreLeTelephone(voterEnSecret(courante, votants(courante)[1]));
      }

      const { racine } = await monter(courante);
      expect(racine.querySelectorAll('[data-testid="choix-vote"]')).toHaveLength(4);

      expect(racine.textContent).not.toContain('Enquêter');
      expect(racine.textContent).not.toContain('enquêteur');
    });

    it('laisse l’enquêteur enquêter sur un joueur, lui montre la réponse, puis voter', async () => {
      const session = bulletinDeLEnqueteur(auVote());
      const enqueteur = idDeLEnqueteur(session);
      const intrus = idDeRole(session, 'intrus');
      const prenomIntrus = session.partie.joueurs[intrus].prenom;
      const montage = await monter(session);

      await appuyer(montage, 'Enquêter avant de voter');
      const choix = Array.from(
        montage.racine.querySelectorAll('[data-testid="choix-enquete"]'),
      ).map((bouton) => bouton.textContent?.trim());
      expect(choix).toHaveLength(4);
      expect(choix).not.toContain(session.partie.joueurs[enqueteur].prenom);
      expect(montage.racine.querySelectorAll('[data-testid="choix-vote"]')).toHaveLength(0);

      const cible = Array.from(
        montage.racine.querySelectorAll<HTMLButtonElement>('[data-testid="choix-enquete"]'),
      ).find((bouton) => bouton.textContent?.trim() === prenomIntrus);
      cible?.click();
      await montage.fixture.whenStable();
      expect(montage.racine.querySelector('dialog h2')?.textContent?.trim()).toBe(
        `Enquêter sur ${prenomIntrus}\u00a0?`,
      );
      bouton(montage.racine, `Enquêter sur ${prenomIntrus}`).click();
      await montage.fixture.whenStable();

      expect(element(montage.racine, 'resultat-enquete').textContent?.trim()).toBe(
        `${prenomIntrus} n’a pas le mot des civils.`,
      );
      expect(montage.store.session()?.enquete).toEqual({ cible: intrus });
      expect(montage.racine.querySelectorAll('[data-testid="choix-vote"]')).toHaveLength(4);
      expect(montage.racine.textContent).not.toContain('Enquêter avant de voter');
    });

    it('garde la réponse de l’enquête après un rechargement', async () => {
      const bulletin = bulletinDeLEnqueteur(auVote());
      const civil = bulletin.partie.joueurs.find(
        (joueur) => joueur.role === 'civil' && joueur.enqueteur !== true,
      );
      if (civil === undefined) {
        throw new Error('Aucun civil');
      }
      const { racine } = await monter(enqueter(bulletin, civil.id));

      expect(element(racine, 'resultat-enquete').textContent?.trim()).toBe(
        `${civil.prenom} a le mot des civils.`,
      );
      expect(racine.textContent).not.toContain('Enquêter avant de voter');
    });

    it('annonce l’enquêteur à la fin de la partie', async () => {
      const vote = auVote();
      const intrus = idDeRole(vote, 'intrus');
      const voix = votants(vote).map((votant) =>
        votant === intrus ? (votants(vote).find((id) => id !== intrus) ?? -1) : intrus,
      );
      const depouille = voix.reduce(
        (courante, cible) => voterEnSecret(prendreLeTelephone(courante), cible),
        commencerVoteSecret(vote),
      );
      const fin = deviner(
        continuerApresRevelation(eliminerLeDesigne(depouille), alea(5)),
        false,
        alea(5),
      );
      const { racine } = await monter(fin);

      expect(element(racine, 'annonce-enqueteur').textContent?.trim()).toBe(
        `L’enquêteur était ${fin.partie.joueurs[idDeLEnqueteur(fin)].prenom}`,
      );
    });
  });

  describe('vote secret', () => {
    const auVote = (configuration = AVEC_VOTE_SECRET): SessionIntrus =>
      enVote(nouvelleSession(1, configuration));

    /** Les votants, dans l'ordre de la table, votent chacun pour le joueur indiqué. */
    const apresLesVotes = (session: SessionIntrus, voix: readonly number[]): SessionIntrus =>
      voix.reduce(
        (courante, cible) => voterEnSecret(prendreLeTelephone(courante), cible),
        commencerVoteSecret(session),
      );

    const titre = (racine: HTMLElement): string =>
      racine
        .querySelector('h1')
        ?.textContent?.replace(/[ \n]+/g, ' ')
        .trim() ?? '';

    const prenomsProposes = (racine: HTMLElement): string[] =>
      Array.from(racine.querySelectorAll('[data-testid="choix-vote"]')).map(
        (choix) => choix.textContent?.trim() ?? '',
      );

    it('laisse d’abord la table discuter, sans liste de joueurs à éliminer', async () => {
      const { racine } = await monter(auVote());

      expect(titre(racine)).toBe('Le vote du tour 1');
      expect(prenomsProposes(racine)).toEqual([]);
      expect(bouton(racine, 'Commencer le vote secret')).toBeTruthy();
    });

    it('garde le minuteur de discussion avant le vote secret', async () => {
      const { racine } = await monter(
        passerAuVote(
          enIndices(nouvelleSession(1, { ...AVEC_VOTE_SECRET, minuteurDiscussion: 2 })),
          horlogeFigee(DEBUT_DU_VOTE),
        ),
        'maintenir',
        horlogeFigee(DEBUT_DU_VOTE),
      );

      expect(element(racine, 'temps-restant').textContent?.trim()).toBe('2:00');
      expect(bouton(racine, 'Commencer le vote secret')).toBeTruthy();
    });

    it('passe le téléphone au premier votant, qui ne voit rien avant « C’est moi »', async () => {
      const montage = await monter(auVote());

      await appuyer(montage, 'Commencer le vote secret');

      expect(titre(montage.racine)).toBe('Passe le téléphone à Alice');
      expect(element(montage.racine, 'chapeau-passage').textContent?.trim()).toBe(
        'Vote 1 sur 5. Alice, garde l’écran pour toi\u00a0: ton vote reste secret.',
      );
      expect(prenomsProposes(montage.racine)).toEqual([]);
      const boutons = Array.from(montage.racine.querySelectorAll('button')).filter(
        (candidat) => candidat.closest('dialog') === null,
      );
      expect(boutons.map((candidat) => candidat.textContent?.trim())).toEqual([
        'Abandonner la partie',
        'C’est moi',
      ]);
    });

    it('après « C’est moi », propose les autres joueurs, demande confirmation, puis passe au suivant', async () => {
      const montage = await monter(commencerVoteSecret(auVote()));

      await appuyer(montage, 'C’est moi');
      expect(titre(montage.racine)).toBe('Alice, pour qui votes-tu\u00a0?');
      expect(prenomsProposes(montage.racine)).toEqual(['Bruno', 'Chloé', 'David', 'Emma']);

      bouton(montage.racine, 'Chloé').click();
      await montage.fixture.whenStable();
      expect(montage.racine.querySelector('dialog h2')?.textContent?.trim()).toBe(
        'Voter contre Chloé\u00a0?',
      );
      bouton(montage.racine, 'Voter contre Chloé').click();
      await montage.fixture.whenStable();

      expect(titre(montage.racine)).toBe('Passe le téléphone à Bruno');
      expect(montage.racine.textContent).not.toContain('Chloé');
    });

    it('ignore « C’est moi » touché aussitôt après le vote précédent', async () => {
      const montage = await monter(prendreLeTelephone(commencerVoteSecret(auVote())));

      montage.avancer(DELAI_ENTRE_DEUX_TOUCHERS);
      bouton(montage.racine, 'Bruno').click();
      await montage.fixture.whenStable();
      bouton(montage.racine, 'Voter contre Bruno').click();
      await montage.fixture.whenStable();
      bouton(montage.racine, 'C’est moi').click();
      await montage.fixture.whenStable();

      expect(titre(montage.racine)).toBe('Passe le téléphone à Bruno');
    });

    it('reprend au même votant après un rechargement, sans montrer aucun vote déjà donné', async () => {
      const { racine, store } = await monter(apresLesVotes(auVote(), [2, 2]));

      expect(store.session()?.etape.phase).toBe('vote');
      expect(titre(racine)).toBe('Passe le téléphone à Chloé');
      expect(racine.textContent).not.toContain('voix');
    });

    it('révèle le décompte et l’éliminé une fois que tout le monde a voté, puis son rôle', async () => {
      const montage = await monter(apresLesVotes(auVote(), [2, 2, 0, 2, 0]));

      expect(titre(montage.racine)).toBe('Le résultat du vote');
      const lignes = Array.from(montage.racine.querySelectorAll('[data-testid="decompte"] li')).map(
        (ligne) =>
          ['decompte-prenom', 'decompte-voix']
            .map((id) => ligne.querySelector(`[data-testid="${id}"]`)?.textContent?.trim())
            .join(' '),
      );
      expect(lignes).toEqual([
        'Chloé 3 voix',
        'Alice 2 voix',
        'Bruno aucune voix',
        'David aucune voix',
        'Emma aucune voix',
      ]);
      expect(element(montage.racine, 'annonce-depouillement').textContent?.trim()).toBe(
        'Chloé a reçu le plus de voix.',
      );

      await appuyer(montage, 'Révéler le rôle de Chloé');

      expect(montage.store.session()?.etape).toEqual({ phase: 'revelation', joueur: 2 });
    });

    it('fait revoter en secret entre les ex æquo en cas d’égalité', async () => {
      const montage = await monter(apresLesVotes(auVote(), [3, 3, 1, 1, 0]));

      expect(element(montage.racine, 'annonce-depouillement').textContent?.trim()).toBe(
        'Égalité entre Bruno et David\u00a0: revotez en secret entre les ex æquo.',
      );
      await appuyer(montage, 'Revoter entre les ex æquo');
      expect(titre(montage.racine)).toBe('Passe le téléphone à Alice');
      await appuyer(montage, 'C’est moi');

      expect(prenomsProposes(montage.racine)).toEqual(['Bruno', 'David']);
    });
  });

  describe('minuteur de discussion', () => {
    const voteAvecMinuteur = (): SessionIntrus =>
      passerAuVote(enIndices(nouvelleSession(1, AVEC_MINUTEUR)), horlogeFigee(DEBUT_DU_VOTE));

    const absent = (racine: HTMLElement, testId: string): boolean =>
      racine.querySelector(`[data-testid="${testId}"]`) === null;

    afterEach(() => {
      vi.useRealTimers();
    });

    it('n’affiche aucun minuteur au vote quand la variante n’est pas choisie', async () => {
      const { racine } = await monter(enVote(nouvelleSession()));

      expect(absent(racine, 'minuteur')).toBe(true);
    });

    it('garde l’heure de fin dans la session en passant au vote, et lance le compte à rebours', async () => {
      const montage = await monter(
        enIndices(nouvelleSession(1, AVEC_MINUTEUR)),
        'maintenir',
        horlogeFigee(DEBUT_DU_VOTE),
      );

      bouton(montage.racine, 'Passer au vote').click();
      await montage.fixture.whenStable();

      expect(montage.store.session()?.etape).toEqual({
        phase: 'vote',
        finDiscussion: DEBUT_DU_VOTE + 120_000,
      });
      expect(element(montage.racine, 'temps-restant').textContent?.trim()).toBe('2:00');
    });

    it('reprend le compte à rebours où il en était après un rechargement de la page', async () => {
      const { racine } = await monter(
        voteAvecMinuteur(),
        'maintenir',
        horlogeFigee(DEBUT_DU_VOTE + 30_000),
      );

      expect(element(racine, 'temps-restant').textContent?.trim()).toBe('1:30');
      expect(absent(racine, 'fin-discussion')).toBe(true);
    });

    it('décompte les secondes tant que l’écran du vote est affiché', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      let maintenant = DEBUT_DU_VOTE;
      const montage = await monter(voteAvecMinuteur(), 'maintenir', () => maintenant);
      expect(element(montage.racine, 'temps-restant').textContent?.trim()).toBe('2:00');

      maintenant += 1_000;
      vi.advanceTimersByTime(1_000);
      await montage.fixture.whenStable();
      expect(element(montage.racine, 'temps-restant').textContent?.trim()).toBe('1:59');

      maintenant += 59_000;
      vi.advanceTimersByTime(1_000);
      await montage.fixture.whenStable();
      expect(element(montage.racine, 'temps-restant').textContent?.trim()).toBe('1:00');
    });

    it('invite à voter quand le temps est écoulé', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      let maintenant = DEBUT_DU_VOTE + 119_000;
      const montage = await monter(voteAvecMinuteur(), 'maintenir', () => maintenant);
      expect(element(montage.racine, 'temps-restant').textContent?.trim()).toBe('0:01');

      maintenant += 1_000;
      vi.advanceTimersByTime(1_000);
      await montage.fixture.whenStable();

      expect(element(montage.racine, 'fin-discussion').textContent?.trim()).toBe(
        'Fin de la discussion, place au vote.',
      );
      expect(absent(montage.racine, 'temps-restant')).toBe(true);
    });

    it('affiche la fin de la discussion dès l’arrivée si le temps est déjà écoulé', async () => {
      const { racine } = await monter(
        voteAvecMinuteur(),
        'maintenir',
        horlogeFigee(DEBUT_DU_VOTE + 3_600_000),
      );

      expect(element(racine, 'fin-discussion').textContent?.trim()).toBe(
        'Fin de la discussion, place au vote.',
      );
    });

    it.each([
      ['avant la fin de la discussion', DEBUT_DU_VOTE + 10_000],
      ['après la fin de la discussion', DEBUT_DU_VOTE + 500_000],
    ])('laisse la table voter %s', async (_moment, maintenant) => {
      const montage = await monter(voteAvecMinuteur(), 'maintenir', horlogeFigee(maintenant));

      const choix = Array.from(
        montage.racine.querySelectorAll<HTMLButtonElement>('[data-testid="choix-vote"]'),
      );
      expect(choix).toHaveLength(5);
      expect(choix.every((candidat) => !candidat.disabled)).toBe(true);

      const prenom = choix[0].textContent?.trim() ?? '';
      choix[0].click();
      await montage.fixture.whenStable();
      bouton(montage.racine, `Éliminer ${prenom}`).click();
      await montage.fixture.whenStable();

      expect(montage.store.session()?.etape.phase).toBe('revelation');
    });
  });

  describe('fin', () => {
    it('annonce le camp gagnant et l’intrus, puis donne les deux mots, et qui gagne', async () => {
      const vote = enVote(nouvelleSession());
      const idIntrus = idDeRole(vote, 'intrus');
      const fin = deviner(
        continuerApresRevelation(eliminer(vote, idIntrus), alea(5)),
        false,
        alea(5),
      );
      const montage = await monter(fin);
      const { racine } = montage;

      expect(element(racine, 'titre-fin').textContent?.trim()).toBe('Les civils gagnent');
      expect(element(racine, 'annonce-intrus').textContent?.trim()).toBe(
        `L’intrus était ${fin.partie.joueurs[idIntrus].prenom}`,
      );
      expect(element(racine, 'mot-civils').textContent).toContain(fin.partie.paire.motCivil);
      expect(element(racine, 'mot-intrus').textContent).toContain(fin.partie.paire.motIntrus);

      const lignes = Array.from(racine.querySelectorAll('[data-testid="resultat-joueur"]'));
      expect(lignes).toHaveLength(5);
      expect(lignes[0].textContent).toContain(fin.partie.joueurs[idIntrus].prenom);
      expect(lignes[0].textContent).toContain('Intrus');
      for (const joueur of fin.partie.joueurs) {
        const ligne = lignes.find((candidat) => candidat.textContent?.includes(joueur.prenom));
        expect(ligne?.textContent).toContain(joueur.role === 'civil' ? 'Gagne' : 'Perd');
        expect(ligne?.textContent?.includes('hors jeu')).toBe(joueur.elimine);
      }
      expect(racine.textContent).not.toMatch(/points?|classement/);
    });

    it('annonce le dindon, qui gagne lui aussi s’il s’est fait éliminer', async () => {
      const vote = enVote(nouvelleSession(1, AVEC_DINDON));
      const idDindon = idDeRole(vote, 'dindon');
      const tour2 = continuerApresRevelation(eliminer(vote, idDindon), alea(6));
      const secondVote = passerAuVote(tour2, horlogeFigee());
      const idIntrus = idDeRole(secondVote, 'intrus');
      const fin = deviner(
        continuerApresRevelation(eliminer(secondVote, idIntrus), alea(7)),
        false,
        alea(7),
      );
      const montage = await monter(fin);
      const { racine } = montage;
      const prenomDindon = fin.partie.joueurs[idDindon].prenom;

      expect(element(racine, 'titre-fin').textContent?.trim()).toBe('Les civils gagnent');
      expect(element(racine, 'annonce-dindon').textContent?.trim()).toBe(
        `Le dindon était ${prenomDindon}, qui s’est fait éliminer`,
      );
      const lignes = Array.from(racine.querySelectorAll('[data-testid="resultat-joueur"]'));
      expect(lignes).toHaveLength(5);
      expect(lignes[0].textContent).toContain(fin.partie.joueurs[idIntrus].prenom);
      expect(lignes[1].textContent).toContain(prenomDindon);
      expect(lignes[1].textContent).toContain('Dindon');
      expect(lignes[1].textContent).toContain('Gagne');
      expect(lignes[1].querySelector('[data-role="dindon"]')).not.toBeNull();
      for (const ligne of lignes.slice(2)) {
        expect(ligne.textContent).toContain('Gagne');
      }
    });
    it('dit qui étaient les inséparables, qui gagnent avec les civils', async () => {
      const vote = enVote(nouvelleSession(1, AVEC_INSEPARABLES));
      const fin = deviner(
        continuerApresRevelation(eliminer(vote, idDeRole(vote, 'intrus')), alea(5)),
        false,
        alea(5),
      );
      const { racine } = await monter(fin);
      const prenoms = idsDesInseparables(fin).map((id) => fin.partie.joueurs[id].prenom);

      expect(element(racine, 'titre-fin').textContent?.trim()).toBe('Les civils gagnent');
      expect(element(racine, 'annonce-inseparables').textContent?.trim()).toBe(
        `Les inséparables étaient ${prenoms[0]} et ${prenoms[1]}`,
      );
      expect(element(racine, 'annonce-inseparables').querySelectorAll('app-carte')).toHaveLength(2);
      const lignes = Array.from(racine.querySelectorAll('[data-testid="resultat-joueur"]'));
      for (const prenom of prenoms) {
        const ligne = lignes.find((candidat) => candidat.textContent?.includes(prenom));
        expect(ligne?.textContent).toContain('Civil');
        expect(ligne?.textContent).toContain('Gagne');
      }
    });

    it('n’annonce aucun inséparable quand la partie n’en avait pas', async () => {
      const vote = enVote(nouvelleSession());
      const fin = deviner(
        continuerApresRevelation(eliminer(vote, idDeRole(vote, 'intrus')), alea(5)),
        false,
        alea(5),
      );
      const { racine } = await monter(fin);

      expect(racine.querySelector('[data-testid="annonce-inseparables"]')).toBeNull();
    });
  });

  describe('historique de la soirée', () => {
    const partiesEnregistrees = (stockage: Stockage) =>
      stockage.lire(CLE_HISTORIQUE, [], estHistorique);

    /** Le seul intrus sort au premier vote : la partie se joue sur sa devinette. */
    async function devinetteDeLIntrus(): Promise<{ montage: Montage; session: SessionIntrus }> {
      const vote = enVote(nouvelleSession());
      const session = continuerApresRevelation(eliminer(vote, idDeRole(vote, 'intrus')), alea(5));
      return { montage: await monter(session), session };
    }

    it('n’enregistre rien tant que la partie n’est pas finie', async () => {
      const { montage } = await devinetteDeLIntrus();

      expect(partiesEnregistrees(montage.stockage)).toEqual([]);
    });

    it('enregistre la partie finie : rôle de chacun, tour d’élimination et vainqueur', async () => {
      const { montage, session } = await devinetteDeLIntrus();

      montage.store.direLaReponse();
      montage.avancer(DELAI_ENTRE_DEUX_TOUCHERS);
      montage.store.trancherDevinette(false);

      expect(partiesEnregistrees(montage.stockage)).toEqual([
        {
          jeu: 'intrus',
          vainqueur: 'civils',
          joueurs: session.partie.joueurs.map((joueur) => ({
            prenom: joueur.prenom,
            role: joueur.role,
            tourElimination: joueur.role === 'intrus' ? 1 : null,
          })),
        },
      ]);
    });

    it('n’enregistre la partie qu’une fois, même après un rechargement sur l’écran de fin', async () => {
      const { montage } = await devinetteDeLIntrus();
      montage.store.direLaReponse();
      montage.avancer(DELAI_ENTRE_DEUX_TOUCHERS);
      montage.store.trancherDevinette(true);
      const fin = montage.store.session();
      if (fin === null) {
        throw new Error('Session introuvable');
      }
      expect(fin.etape.phase).toBe('fin');

      TestBed.resetTestingModule();
      const recharge = await monter(fin, 'maintenir', horlogeFigee(), undefined, montage.stockage);

      expect(element(recharge.racine, 'titre-fin').textContent?.trim()).toBe('L’intrus gagne');
      expect(partiesEnregistrees(recharge.stockage).map((partie) => partie.vainqueur)).toEqual([
        'intrus',
      ]);
    });

    it('ne réenregistre pas la partie finie quand on rejoue', async () => {
      const { montage } = await devinetteDeLIntrus();
      montage.store.direLaReponse();
      montage.avancer(DELAI_ENTRE_DEUX_TOUCHERS);
      montage.store.trancherDevinette(false);
      montage.avancer(DELAI_ENTRE_DEUX_TOUCHERS);
      montage.store.rejouer();

      expect(partiesEnregistrees(montage.stockage)).toHaveLength(1);
    });
  });

  describe('classement de la soirée', () => {
    const classement = () => TestBed.inject(ScoresService).scores();

    /** Les prénoms de la partie sont inscrits : le classement ignore les autres. */
    function stockageAvecInscrits(session: SessionIntrus): Stockage {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(
        CLE_JOUEURS,
        session.partie.joueurs.map((joueur) => joueur.prenom),
      );
      return stockage;
    }

    function pointsAttendus(
      session: SessionIntrus,
      pointsDuRole: Partial<Record<Role, number>>,
    ): { prenom: string; points: number }[] {
      return session.partie.joueurs.map((joueur) => ({
        prenom: joueur.prenom,
        points: pointsDuRole[joueur.role] ?? 0,
      }));
    }

    /** Le seul intrus sort au premier vote : la partie se joue sur sa devinette. */
    async function devinetteDeLIntrus(): Promise<{ montage: Montage; session: SessionIntrus }> {
      const vote = enVote(nouvelleSession());
      const session = continuerApresRevelation(eliminer(vote, idDeRole(vote, 'intrus')), alea(5));
      return {
        montage: await monter(
          session,
          'maintenir',
          horlogeFigee(),
          undefined,
          stockageAvecInscrits(session),
        ),
        session,
      };
    }

    function rateLaDevinette(montage: Montage): void {
      montage.store.direLaReponse();
      montage.avancer(DELAI_ENTRE_DEUX_TOUCHERS);
      montage.store.trancherDevinette(false);
    }

    it('ne verse aucun point tant que l’intrus n’a pas tenté sa devinette', async () => {
      const { montage } = await devinetteDeLIntrus();

      montage.store.direLaReponse();

      expect(montage.store.session()?.etape.phase).not.toBe('fin');
      expect(classement()).toEqual([]);
    });

    it('verse 2 points à chaque civil et aucun à l’intrus après « Ce n’est pas ça »', async () => {
      const { montage, session } = await devinetteDeLIntrus();

      rateLaDevinette(montage);

      expect(montage.store.session()?.etape.phase).toBe('fin');
      expect(classement()).toEqual(pointsAttendus(session, { civil: 2 }));
    });

    it('ne recompte pas les points après plusieurs rechargements sur l’écran de fin', async () => {
      const { montage, session } = await devinetteDeLIntrus();
      rateLaDevinette(montage);
      const fin = montage.store.session();
      if (fin === null) {
        throw new Error('Session introuvable');
      }

      for (let rechargement = 0; rechargement < 2; rechargement += 1) {
        TestBed.resetTestingModule();
        const recharge = await monter(
          fin,
          'maintenir',
          horlogeFigee(),
          undefined,
          montage.stockage,
        );
        expect(element(recharge.racine, 'titre-fin').textContent?.trim()).toBe(
          'Les civils gagnent',
        );
        expect(classement()).toEqual(pointsAttendus(session, { civil: 2 }));
      }
    });

    it('ne recompte pas les points de la partie finie quand on rejoue', async () => {
      const { montage, session } = await devinetteDeLIntrus();
      rateLaDevinette(montage);
      montage.avancer(DELAI_ENTRE_DEUX_TOUCHERS);

      montage.store.rejouer();

      expect(montage.store.session()?.etape.phase).not.toBe('fin');
      expect(classement()).toEqual(pointsAttendus(session, { civil: 2 }));
    });

    it('verse 6 points au dindon éliminé, sans les 2 points des civils', async () => {
      const premierVote = enVote(nouvelleSession(1, AVEC_DINDON));
      const tourSuivant = continuerApresRevelation(
        eliminer(premierVote, idDeRole(premierVote, 'dindon')),
        alea(5),
      );
      const secondVote = passerAuVote(tourSuivant, horlogeFigee());
      const session = continuerApresRevelation(
        eliminer(secondVote, idDeRole(secondVote, 'intrus')),
        alea(5),
      );
      const montage = await monter(
        session,
        'maintenir',
        horlogeFigee(),
        undefined,
        stockageAvecInscrits(session),
      );

      rateLaDevinette(montage);

      expect(montage.store.session()?.partie.vainqueur).toBe('civils');
      expect(classement()).toEqual(pointsAttendus(session, { civil: 2, dindon: 6 }));
    });
  });
});
