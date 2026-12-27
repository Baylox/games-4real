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
import { VeilleService } from '../../../../core/veille/veille.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { DELAI_ENTRE_DEUX_TOUCHERS } from '../../domaine/toucher';
import { CLE_SESSION_FAUSSAIRES } from '../../session/cles';
import {
  BRUNO,
  confier,
  continuer,
  demarrer,
  demarrerA4,
  demarrerA5,
  EMMA,
  horloge,
  jouer,
  jouerA4,
  jouerLaJournee,
  jusquAuSecondDebatA4,
  MAINTENANT,
  passerLaNuit,
  toutLeMondeVote,
} from '../../session/aides-test';
import { passerAuVote, poserLaCarte, voirTelegramme, voter } from '../../session/session';
import type { SessionFaussaires } from '../../session/types';
import { SessionFaussairesStore } from '../session-faussaires.store';
import { PartieFaussairesComponent } from './partie-faussaires.component';

interface Montage {
  readonly fixture: ComponentFixture<PartieFaussairesComponent>;
  readonly racine: HTMLElement;
  readonly stockage: Stockage;
  readonly sons: readonly Son[];
  readonly attendre: (millisecondes?: number) => void;
}

/** `session` à `null` : on repart du stockage tel qu'il est, comme après un rechargement. */
async function monter(
  session: SessionFaussaires | null,
  stockage: Stockage = creerStockageEnMemoire(),
): Promise<Montage> {
  if (session !== null) {
    stockage.ecrire(CLE_SESSION_FAUSSAIRES, session);
  }
  let maintenant = MAINTENANT;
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
      SessionFaussairesStore,
    ],
  });
  const fixture = TestBed.createComponent(PartieFaussairesComponent);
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
  texte?.replace(/[ \t\r\n]+/g, ' ').trim() ?? '';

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

/** Les textes d'une rangée, séparés d'une espace comme à l'écran. */
const morceaux = (rangee: HTMLElement): string =>
  Array.from(rangee.children)
    .map((enfant) => propre(enfant.textContent))
    .filter((morceau) => morceau !== '')
    .join(' ');

const prenoms = (racine: HTMLElement): string[] =>
  elements(racine, 'choix').map((choix) => propre(choix.textContent));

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

/** Le joueur maintient le bouton sous la carte, un peu après l'arrivée de l'écran, puis le relâche. */
async function lire(montage: Montage): Promise<string> {
  montage.attendre();
  const appui = element(montage.racine, 'bouton-mot');
  await declencher(montage, appui, 'pointerdown');
  const lu = propre(element(montage.racine, 'telegramme').textContent);
  await declencher(montage, appui, 'pointerup');
  return lu;
}

async function choisir(montage: Montage, prenom: string, libelle: string): Promise<void> {
  const choix = elements(montage.racine, 'choix').find((c) => propre(c.textContent) === prenom);
  if (choix === undefined) {
    throw new Error(`Prénom ${prenom} introuvable`);
  }
  await toucher(montage, choix);
  await toucher(montage, bouton(montage.racine, libelle));
}

/** Un vrai toucher : le focus se pose sur le bouton avant le clic. */
async function toucherAuFocus(montage: Montage, cible: HTMLElement): Promise<void> {
  montage.attendre();
  cible.focus();
  cible.click();
  await montage.fixture.whenStable();
}

async function choisirAuFocus(montage: Montage, prenom: string, libelle: string): Promise<void> {
  const choix = elements(montage.racine, 'choix').find((c) => propre(c.textContent) === prenom);
  if (choix === undefined) {
    throw new Error(`Prénom ${prenom} introuvable`);
  }
  await toucherAuFocus(montage, choix);
  await toucherAuFocus(montage, bouton(montage.racine, libelle));
}

/** L'écran tel qu'on le voit par-dessus l'épaule, prénoms mis à part. */
const squelette = (racine: HTMLElement): string =>
  propre(racine.textContent).replace(/Alice|Bruno|Chloé|David|Emma|Fanny/g, '…');

const chezBruno = (): SessionFaussaires =>
  confier(poserLaCarte(voirTelegramme(demarrer()), horloge), 2);

/** Après le choix : la confirmation, à lire comme un télégramme, puis le téléphone passe. */
async function confirmer(montage: Montage, libelle = 'Joueur suivant'): Promise<string> {
  expect(titre(montage.racine)).toBe('Ton choix est noté');
  montage.attendre();
  const appui = element(montage.racine, 'bouton-mot');
  await declencher(montage, appui, 'pointerdown');
  const lu = propre(element(montage.racine, 'effet').textContent);
  await declencher(montage, appui, 'pointerup');
  await toucher(montage, bouton(montage.racine, libelle));
  return lu;
}

describe('PartieFaussairesComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  describe('la nuit', () => {
    it('ne met le camp et le télégramme dans la page que pendant l’appui', async () => {
      const montage = await monter(chezBruno());

      expect(titre(montage.racine)).toBe('Passe le téléphone à Bruno');
      expect(montage.racine.textContent).not.toContain('faussaire');
      expect(await lire(montage)).toMatch(/^Tu es faussaire, avec Emma.* est (honnête|faussaire)/);
      expect(elements(montage.racine, 'telegramme')).toHaveLength(0);
      expect(montage.racine.textContent).not.toContain('faussaire');
    });

    it('un honnête lit qu’il est honnête, et que son télégramme peut être faux', async () => {
      const montage = await monter(demarrer());

      const lu = await lire(montage);
      expect(lu).toContain('Tu es honnête');
      expect(lu).toContain('Peut-être faux.');
    });

    it('le second faussaire lit sur sa carte qui est déjà truqué, sur le même écran que tous', async () => {
      const honnete = await monter(demarrer());
      const ecran = squelette(honnete.racine);
      expect(await lire(honnete)).not.toContain('déjà');
      TestBed.resetTestingModule();

      const premier = await monter(chezBruno());
      expect(await lire(premier)).toContain('Choisis qui lira un faux.');
      TestBed.resetTestingModule();

      const passer = (session: SessionFaussaires, choix: number): SessionFaussaires =>
        confier(poserLaCarte(voirTelegramme(session), horloge), choix);
      const second = await monter(passer(passer(passer(chezBruno(), 3), 0), 0));
      expect(squelette(second.racine)).toBe(ecran);
      expect(await lire(second)).toContain('Toujours vrai. David lira déjà du faux.');
    });

    it('attend que le télégramme soit lu', async () => {
      const montage = await monter(demarrer());

      expect(bouton(montage.racine, 'C’est lu').disabled).toBe(true);
      await lire(montage);
      expect(bouton(montage.racine, 'C’est lu').disabled).toBe(false);
    });

    it('montre à un honnête et à un faussaire le même écran, hors de la carte', async () => {
      const honnete = await monter(demarrer());
      const lectureHonnete = squelette(honnete.racine);
      await lire(honnete);
      await toucher(honnete, bouton(honnete.racine, 'C’est lu'));
      const choixHonnete = squelette(honnete.racine);
      TestBed.resetTestingModule();

      const faussaire = await monter(chezBruno());
      expect(squelette(faussaire.racine)).toBe(lectureHonnete);
      await lire(faussaire);
      await toucher(faussaire, bouton(faussaire.racine, 'C’est lu'));
      expect(squelette(faussaire.racine)).toBe(choixHonnete);
    });

    it('fait toucher un prénom, puis passe au suivant sans garder trace du choix', async () => {
      const montage = await monter(demarrer());
      await lire(montage);
      await toucher(montage, bouton(montage.racine, 'C’est lu'));

      expect(titre(montage.racine)).toBe('À qui fais-tu le plus confiance\u00a0?');
      expect(prenoms(montage.racine)).toEqual(['Bruno', 'Chloé', 'David', 'Emma', 'Fanny']);
      expect(bouton(montage.racine, 'Valider').disabled).toBe(true);
      await choisir(montage, 'David', 'Valider');
      await confirmer(montage);

      expect(titre(montage.racine)).toBe('Passe le téléphone à Bruno');
      expect(montage.racine.textContent).not.toContain('David');
    });

    it('confirme le choix en secret, sur le même écran pour un honnête et un faussaire', async () => {
      const confirmation = async (session: SessionFaussaires, prenom: string) => {
        TestBed.resetTestingModule();
        const montage = await monter(session);
        await lire(montage);
        await toucher(montage, bouton(montage.racine, 'C’est lu'));
        await choisir(montage, prenom, 'Valider');
        const ecran = squelette(montage.racine);
        expect(bouton(montage.racine, 'Joueur suivant').disabled).toBe(true);
        expect(elements(montage.racine, 'confirmation')).toHaveLength(0);
        return { ecran, lu: await confirmer(montage), apres: titre(montage.racine) };
      };

      const honnete = await confirmation(demarrer(), 'David');
      expect(honnete.lu).toBe('Ton choix ne change rien. Il cache les faussaires.');
      expect(honnete.apres).toBe('Passe le téléphone à Bruno');
      const faussaire = await confirmation(chezBruno(), 'David');
      expect(faussaire.lu).toBe('La nuit prochaine, David lira un faux.');
      const complice = await confirmation(chezBruno(), 'Emma');
      expect(complice.lu).toMatch(
        /^Emma est avec toi\. La nuit prochaine, (Alice|Chloé|David|Fanny) lira un faux\.$/,
      );
      expect(faussaire.ecran).toBe(honnete.ecran);
      expect(complice.ecran).toBe(honnete.ecran);
    });

    it('ignore un double toucher à l’arrivée d’un écran', async () => {
      const montage = await monter(demarrer());
      await lire(montage);
      await toucher(montage, bouton(montage.racine, 'C’est lu'));
      elements(montage.racine, 'choix')[0].click();
      await montage.fixture.whenStable();
      bouton(montage.racine, 'Valider').click();
      await montage.fixture.whenStable();

      expect(titre(montage.racine)).toBe('À qui fais-tu le plus confiance\u00a0?');
    });

    it('ne dévoile pas le télégramme du suivant sur un double toucher de « Joueur suivant »', async () => {
      const montage = await monter(demarrer());
      await lire(montage);
      await toucher(montage, bouton(montage.racine, 'C’est lu'));
      await choisir(montage, 'David', 'Valider');
      await confirmer(montage);
      const appui = element(montage.racine, 'bouton-mot');
      await declencher(montage, appui, 'pointerdown');
      await declencher(montage, appui, 'click');

      expect(titre(montage.racine)).toBe('Passe le téléphone à Bruno');
      expect(elements(montage.racine, 'telegramme')).toHaveLength(0);
      expect(bouton(montage.racine, 'C’est lu').disabled).toBe(true);
    });

    it('en mode toucher, ignore un double toucher de « Joueur suivant » sur la carte du suivant', async () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_MODE_AFFICHAGE_MOT, 'toucher');
      const montage = await monter(demarrer(), stockage);
      await toucher(montage, element(montage.racine, 'bouton-mot'));
      await toucher(montage, bouton(montage.racine, 'C’est lu'));
      await choisir(montage, 'David', 'Valider');
      await toucher(montage, element(montage.racine, 'bouton-mot'));
      expect(elements(montage.racine, 'confirmation')).toHaveLength(1);
      await toucher(montage, bouton(montage.racine, 'Joueur suivant'));
      await declencher(montage, element(montage.racine, 'bouton-mot'), 'click');

      expect(elements(montage.racine, 'telegramme')).toHaveLength(0);
      expect(bouton(montage.racine, 'C’est lu').disabled).toBe(true);
    });

    it('ouvre le télégramme du suivant dès que le délai est passé', async () => {
      const montage = await monter(demarrer());
      await lire(montage);
      await toucher(montage, bouton(montage.racine, 'C’est lu'));
      await choisir(montage, 'David', 'Valider');
      await confirmer(montage);
      montage.attendre(DELAI_ENTRE_DEUX_TOUCHERS);
      await declencher(montage, element(montage.racine, 'bouton-mot'), 'pointerdown');

      expect(elements(montage.racine, 'telegramme')).toHaveLength(1);
      expect(bouton(montage.racine, 'C’est lu').disabled).toBe(false);
    });

    it('en mode toucher, un toucher ouvre la carte et le suivant la ferme', async () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_MODE_AFFICHAGE_MOT, 'toucher');
      const montage = await monter(demarrer(), stockage);
      const appui = element(montage.racine, 'bouton-mot');

      await toucher(montage, appui);
      expect(elements(montage.racine, 'telegramme')).toHaveLength(1);
      await toucher(montage, appui);
      expect(elements(montage.racine, 'telegramme')).toHaveLength(0);
    });

    it('cache le télégramme quand la page passe en arrière-plan', async () => {
      const montage = await monter(demarrer());
      montage.attendre();
      await declencher(montage, element(montage.racine, 'bouton-mot'), 'pointerdown');
      expect(elements(montage.racine, 'telegramme')).toHaveLength(1);
      document.dispatchEvent(new Event('visibilitychange'));
      await montage.fixture.whenStable();

      expect(elements(montage.racine, 'telegramme')).toHaveLength(0);
    });

    it('reprend carte fermée après un rechargement', async () => {
      const { stockage } = await monter(voirTelegramme(chezBruno()));
      TestBed.resetTestingModule();
      const { racine } = await monter(null, stockage);

      expect(titre(racine)).toBe('Passe le téléphone à Bruno');
      expect(racine.textContent).not.toContain('faussaire');
    });
  });

  describe('le focus', () => {
    const surLeTitre = (racine: HTMLElement): void => {
      expect(racine.querySelector('h1')).not.toBeNull();
      expect(document.activeElement).toBe(racine.querySelector('h1'));
    };

    it('la nuit, suit le joueur suivant après « Joueur suivant »', async () => {
      const montage = await monter(demarrer());
      document.body.append(montage.racine);
      await lire(montage);
      await toucher(montage, bouton(montage.racine, 'C’est lu'));
      await choisir(montage, 'David', 'Valider');
      montage.attendre();
      const appui = element(montage.racine, 'bouton-mot');
      await declencher(montage, appui, 'pointerdown');
      await declencher(montage, appui, 'pointerup');
      await toucherAuFocus(montage, bouton(montage.racine, 'Joueur suivant'));

      expect(titre(montage.racine)).toBe('Passe le téléphone à Bruno');
      surLeTitre(montage.racine);
    });

    it('au vote, suit le votant suivant après la validation', async () => {
      const montage = await monter(passerAuVote(passerLaNuit()));
      document.body.append(montage.racine);
      const premier = titre(montage.racine);
      await choisirAuFocus(montage, 'Bruno', 'Joueur suivant');

      expect(titre(montage.racine)).not.toBe(premier);
      expect(titre(montage.racine)).toMatch(/^Passe le téléphone à /);
      surLeTitre(montage.racine);
    });

    it('au dernier vote, arrive sur le titre du dépouillement', async () => {
      let session = passerAuVote(passerLaNuit());
      for (const suspect of [1, 0, 1, 1, 1]) {
        session = voter(session, suspect);
      }
      const montage = await monter(session);
      document.body.append(montage.racine);
      await choisirAuFocus(montage, 'Bruno', 'Compter les voix');

      expect(titre(montage.racine)).toBe('La table désigne Bruno');
      surLeTitre(montage.racine);
    });
  });

  describe('le débat', () => {
    it('ouvre sur le nombre de faux possibles, puis dit comment la parole passe', async () => {
      const { racine } = await monter(passerLaNuit(demarrerA5()));

      expect(titre(racine)).toBe('Cette nuit, un honnête a lu un faux télégramme.');
      expect(propre(element(racine, 'chapeau-debat').textContent)).toContain(
        'Et toi, tu as lu quoi\u00a0?',
      );
    });

    it('à la deuxième nuit, ne dit pas s’il y a un faux ou deux', async () => {
      const { racine } = await monter(passerLaNuit(jouer([0], undefined, demarrerA5())));
      expect(titre(racine)).toBe('Cette nuit, un ou deux honnêtes ont lu un faux télégramme.');
    });

    it('décompte le temps, puis invite au vote sans rien bloquer', async () => {
      vi.useFakeTimers();
      try {
        const montage = await monter(passerLaNuit(demarrer()));
        const { racine, fixture } = montage;
        expect(propre(element(racine, 'temps-restant').textContent)).toBe('4:00');

        montage.attendre(61_000);
        await vi.advanceTimersByTimeAsync(300);
        fixture.detectChanges();
        expect(propre(element(racine, 'temps-restant').textContent)).toBe('2:59');

        montage.attendre(180_000);
        await vi.advanceTimersByTimeAsync(300);
        fixture.detectChanges();
        expect(propre(element(racine, 'fin-debat').textContent)).toBe(
          'Le temps est écoulé, place au vote.',
        );
        expect(montage.sons).toEqual([sonDuMoment('bip', true)]);

        await vi.advanceTimersByTimeAsync(2_000);
        expect(montage.sons).toHaveLength(1);
      } finally {
        vi.useRealTimers();
      }
    });

    it('rappelle les camps déjà révélés et l’enjeu du vote', async () => {
      const { racine } = await monter(passerLaNuit(jouer([0, BRUNO])));

      expect(propre(element(racine, 'enjeu').textContent)).toBe(
        'Encore un faussaire à démasquer\u00a0: le prochain vote décide de tout.',
      );
      expect(elements(racine, 'revele').map(morceaux)).toEqual([
        'Alice honnête',
        'Bruno faussaire',
      ]);
    });
  });

  describe('le vote', () => {
    it('fait voter chacun, compte les voix, puis révèle le camp devant toute la table', async () => {
      let session = passerAuVote(passerLaNuit());
      for (const suspect of [1, 0, 1, 1, 1]) {
        session = voter(session, suspect);
      }
      const montage = await monter(session);
      expect(titre(montage.racine)).toBe('Passe le téléphone à Fanny');
      await choisir(montage, 'Bruno', 'Compter les voix');

      expect(titre(montage.racine)).toBe('La table désigne Bruno');
      expect(montage.racine.textContent).not.toContain('faussaire');
      expect(elements(montage.racine, 'voix').map(morceaux)).toEqual([
        'Bruno 5 voix',
        'Alice 1 voix',
      ]);

      await toucher(montage, bouton(montage.racine, 'Révéler le camp de Bruno'));
      expect(titre(montage.racine)).toBe('Bruno est faussaire');
      expect(montage.sons).toEqual([sonDuMoment('elimination', true)]);
      await toucher(montage, bouton(montage.racine, 'Commencer la nuit 2'));
      expect(titre(montage.racine)).toBe('Passe le téléphone à Alice');
    });

    it('fait départager les ex æquo par la table', async () => {
      let session = passerAuVote(passerLaNuit());
      for (const suspect of [1, 0, 1, 1, 0, 0]) {
        session = voter(session, suspect);
      }
      const montage = await monter(session);

      expect(titre(montage.racine)).toBe('Égalité entre Alice et Bruno');
      expect(propre(montage.racine.textContent)).toMatch(/S’il y a encore égalité, \S+ tranche\./);
      expect(montage.racine.textContent).not.toContain('sauf');
      expect(prenoms(montage.racine)).toEqual(['Alice', 'Bruno']);
      await choisir(montage, 'Alice', 'Révéler le camp d’Alice');
      expect(titre(montage.racine)).toBe('Alice est honnête');
    });

    it('à égalité, le faussaire démasqué ne montre plus personne du doigt', async () => {
      const debut: SessionFaussaires = { ...demarrer(), premierAParler: 0 };
      let session = passerAuVote(passerLaNuit(continuer(jouerLaJournee(debut, BRUNO))));
      for (const suspect of [2, 0, 2, 0, 3]) {
        session = voter(session, suspect);
      }
      const { racine } = await monter(session);

      expect(titre(racine)).toBe('Égalité entre Alice et Chloé');
      expect(propre(racine.textContent)).toContain(
        'montrez tous l’un d’eux du doigt, sauf Bruno, puis touchez',
      );
    });
  });

  describe('la fin', () => {
    const avantLaFin = (): SessionFaussaires =>
      toutLeMondeVote(passerLaNuit(jouer([0, BRUNO], (joueur) => (joueur === 3 ? 0 : 3))), EMMA);

    it('raconte la partie, sans rien ajouter au classement ni à l’historique', async () => {
      const montage = await monter(avantLaFin());
      const ajouter = vi.spyOn(TestBed.inject(ScoresService), 'ajouter');
      await toucher(montage, bouton(montage.racine, 'Révéler le camp d’Emma'));
      await toucher(montage, bouton(montage.racine, 'Voir toute l’histoire'));

      const { racine } = montage;
      expect(titre(racine)).toBe('Les honnêtes gagnent');
      expect(propre(racine.textContent)).toContain('Les faussaires étaient Bruno et Emma.');
      expect(elements(racine, 'journee')).toHaveLength(3);
      expect(propre(elements(racine, 'journee')[1].textContent)).toContain(
        'C’était faux, truqué par Bruno et Emma pendant la nuit 1.',
      );
      expect(propre(elements(racine, 'journee')[0].textContent)).toContain('truqué d’avance');
      expect(ajouter).not.toHaveBeenCalled();
      expect(racine.textContent).not.toMatch(/\d points?/);
      expect(montage.stockage.lire(CLE_HISTORIQUE, [], estHistorique)).toEqual([]);
    });

    it('rejoue avec les mêmes joueurs', async () => {
      const montage = await monter(jouer([0, 2]));
      expect(titre(montage.racine)).toBe('Les faussaires gagnent');
      await toucher(montage, bouton(montage.racine, 'Rejouer'));
      expect(titre(montage.racine)).toBe('Passe le téléphone à Alice');
    });
  });

  describe('à une petite table', () => {
    it('à 5, la table touche une fois le joueur le plus montré, et son camp est révélé', async () => {
      const montage = await monter(passerLaNuit(demarrerA5()));
      await toucher(montage, bouton(montage.racine, 'Passer au vote'));

      expect(titre(montage.racine)).toBe('Qui est faussaire\u00a0?');
      expect(propre(montage.racine.textContent)).toMatch(
        /En cas d’égalité, (\S+) tranche\. Si \1 est à égalité, \S+ tranche\./,
      );
      expect(montage.racine.textContent).not.toContain('sauf');
      expect(prenoms(montage.racine)).toEqual(['Alice', 'Bruno', 'Chloé', 'David', 'Emma']);
      await choisir(montage, 'Bruno', 'Révéler le camp de Bruno');

      expect(titre(montage.racine)).toBe('Bruno est faussaire');
      expect(montage.sons).toEqual([sonDuMoment('elimination', true)]);
      await toucher(montage, bouton(montage.racine, 'Commencer la nuit 2'));
      expect(titre(montage.racine)).toBe('Passe le téléphone à Alice');
    });

    it('à 5, le faussaire démasqué ne montre plus personne du doigt', async () => {
      const debut: SessionFaussaires = { ...demarrerA5(), premierAParler: 0 };
      const lendemain = passerLaNuit(continuer(jouerLaJournee(debut, BRUNO)));
      const { racine } = await monter(passerAuVote(lendemain));

      expect(titre(racine)).toBe('Qui est faussaire\u00a0?');
      const texte = propre(racine.textContent);
      expect(texte).toContain('montrez tous un autre joueur du doigt, sauf Bruno.');
      expect(texte).toContain(
        'En cas d’égalité, Chloé tranche. Si Chloé est à égalité, David tranche.',
      );
    });

    it('à 5, le récit de la fin ne liste aucun vote', async () => {
      const { racine } = await monter(jouer([0, BRUNO, EMMA], undefined, demarrerA5()));
      expect(titre(racine)).toBe('Les honnêtes gagnent');
      expect(elements(racine, 'journee')).toHaveLength(3);
      expect(racine.textContent).not.toContain('a voté contre');
      expect(racine.textContent).not.toContain('et les votes');
      expect(racine.querySelector('[aria-label="Les votes"]')).toBeNull();
    });

    it('à 4, le premier débat mène à la seconde nuit', async () => {
      const montage = await monter(passerLaNuit(demarrerA4()));
      expect(propre(element(montage.racine, 'enjeu').textContent)).toBe(
        'Un seul faussaire se cache. Vous accuserez après la seconde nuit.',
      );
      await toucher(montage, bouton(montage.racine, 'Commencer la nuit 2'));
      expect(titre(montage.racine)).toBe('Passe le téléphone à Alice');
      expect(propre(element(montage.racine, 'moment').textContent)).toBe('Nuit 2');
    });

    it('à 4, une seule accusation, puis toute l’histoire', async () => {
      const montage = await monter(jusquAuSecondDebatA4());
      await toucher(montage, bouton(montage.racine, 'Passer au vote'));
      await choisir(montage, 'Chloé', 'Révéler le camp de Chloé');
      expect(propre(element(montage.racine, 'texte-revelation').textContent)).toBe(
        'C’est une erreur\u00a0: le faussaire a gagné.',
      );
      await toucher(montage, bouton(montage.racine, 'Voir toute l’histoire'));

      const { racine } = montage;
      expect(titre(racine)).toBe('Le faussaire gagne');
      expect(propre(element(racine, 'chapeau-fin').textContent)).toBe('Le faussaire était Bruno.');
      const [premiere, seconde] = elements(racine, 'journee').map((j) => propre(j.textContent));
      expect(premiere).toContain('truqué d’avance');
      expect(premiere).not.toContain('La table a désigné');
      expect(seconde).toContain('truqué par Bruno pendant la nuit 1');
      expect(seconde).toContain('La table a désigné Chloé\u00a0: honnête.');
    });

    it('à 4, rejoue', async () => {
      const montage = await monter(jouerA4(BRUNO));
      await toucher(montage, bouton(montage.racine, 'Rejouer'));
      expect(titre(montage.racine)).toBe('Passe le téléphone à Alice');
    });
  });

  it('abandonne après confirmation et revient à l’accueil', async () => {
    const montage = await monter(demarrer());
    const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    await toucher(montage, bouton(montage.racine, 'Abandonner la partie'));
    const dialogue = montage.racine.querySelector('dialog');
    expect(propre(dialogue?.textContent)).toContain('aucun camp ne gagne');
    await toucher(montage, bouton(dialogue as HTMLElement, 'Abandonner la partie'));

    expect(naviguer).toHaveBeenCalledWith(['/']);
    expect(TestBed.inject(SessionFaussairesStore).enCours()).toBe(false);
  });
});
