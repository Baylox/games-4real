import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ALEA } from '../../../../core/alea.token';
import { CLE_HISTORIQUE, estHistorique } from '../../../../core/historique/historique';
import { HORLOGE } from '../../../../core/horloge.token';
import { ScoresService } from '../../../../core/scores/scores.service';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VeilleService } from '../../../../core/veille/veille.service';
import {
  accuserTous,
  avecLesContrats,
  choisirTous,
  demarrer,
  distribuer,
  jouerLesPlis,
  MAINTENANT,
  mancheRacontee,
  partieFinie,
  sansAnnonces,
} from '../../session/aides-test';
import { CLE_SESSION_FILOUS } from '../../session/cles';
import {
  commencerLaManche,
  commencerLesPlis,
  confirmerLeCompte,
  mancheEnCours,
  ouvrirLesAccusations,
} from '../../session/session';
import type { SessionFilous } from '../../session/types';
import { SessionFilousStore } from '../session-filous.store';
import { PartieFilousComponent } from './partie-filous.component';

interface Montage {
  readonly fixture: ComponentFixture<PartieFilousComponent>;
  readonly racine: HTMLElement;
  readonly stockage: Stockage;
  /** Avance l'horloge simulée, d'une seconde par défaut. */
  readonly attendre: (millisecondes?: number) => void;
}

async function monter(session: SessionFilous): Promise<Montage> {
  const stockage = creerStockageEnMemoire();
  stockage.ecrire(CLE_SESSION_FILOUS, session);
  let maintenant = MAINTENANT;
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: StockageService, useValue: stockage },
      { provide: ALEA, useValue: () => 0.4 },
      { provide: HORLOGE, useValue: () => maintenant },
      {
        provide: VeilleService,
        useValue: { activer: () => undefined, desactiver: () => undefined },
      },
      SessionFilousStore,
    ],
  });
  const fixture = TestBed.createComponent(PartieFilousComponent);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return {
    fixture,
    racine: fixture.nativeElement as HTMLElement,
    stockage,
    attendre: (millisecondes = 1_000) => {
      maintenant += millisecondes;
    },
  };
}

const propre = (texte: string | null | undefined): string =>
  texte?.replace(/\s+/g, ' ').trim() ?? '';

const titre = (racine: HTMLElement): string => propre(racine.querySelector('h1')?.textContent);

const elements = (racine: HTMLElement, testId: string): HTMLElement[] =>
  Array.from(racine.querySelectorAll<HTMLElement>(`[data-testid="${testId}"]`));

function bouton(racine: HTMLElement, libelle: string): HTMLButtonElement {
  const trouve = Array.from(racine.querySelectorAll('button')).find((element) =>
    propre(element.textContent).startsWith(libelle),
  );
  if (trouve === undefined) {
    throw new Error(`Pas de bouton « ${libelle} »`);
  }
  return trouve;
}

async function toucher({ fixture, racine, attendre }: Montage, libelle: string): Promise<void> {
  attendre();
  bouton(racine, libelle).click();
  await fixture.whenStable();
}

/** Dans la fenêtre de relecture : les prénoms sont aussi sur l'écran derrière elle. */
async function choisirLeLecteur(montage: Montage, id: number): Promise<void> {
  montage.attendre();
  elements(montage.racine, 'lecteur')[id].click();
  await montage.fixture.whenStable();
}

const enregistree = (montage: Montage): SessionFilous =>
  montage.stockage.lire(
    CLE_SESSION_FILOUS,
    null as unknown as SessionFilous,
    (valeur): valeur is SessionFilous => typeof valeur === 'object',
  );

const auChoix = (): SessionFilous => commencerLaManche(avecLesContrats(demarrer()));
const aLAccusation = (): SessionFilous => ouvrirLesAccusations(confirmerLeCompte(jouerLesPlis()));

describe('PartieFilousComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('ne montre les deux contrats qu’à la demande, et n’en garde un qu’après un choix', async () => {
    const montage = await monter(auChoix());
    const { racine } = montage;
    expect(titre(racine)).toBe('Passe le téléphone à Alice');
    expect(racine.textContent).not.toContain('La paire');

    await toucher(montage, 'C’est moi');
    expect(titre(racine)).toBe('Choisis ton contrat');
    expect(elements(racine, 'offre').map((offre) => propre(offre.textContent))).toEqual([
      'La paire Ramasse exactement 2 plis.',
      'Le jumeau Ramasse autant de plis qu’un autre joueur. Avec 0 pli, c’est raté.',
    ]);
    expect(bouton(racine, 'Garder ce contrat').disabled).toBe(true);

    await toucher(montage, 'La paire');
    await toucher(montage, 'Garder ce contrat');
    expect(titre(racine)).toBe('Passe le téléphone à Bruno');
    expect(racine.textContent).not.toContain('La paire');
    expect(mancheEnCours(enregistree(montage)).contrats[0]).toBe('paire');
  });

  it('nomme le voisin dans un contrat secret', async () => {
    const montage = await monter(
      commencerLaManche(avecLesContrats(demarrer(), ['suiveur', 'gourmand', 'discret', 'dernier'])),
    );
    await toucher(montage, 'C’est moi');
    expect(montage.racine.textContent).toContain('Ramasse moins de plis que Bruno.');
  });

  it('ignore un second toucher qui suit de trop près', async () => {
    const montage = await monter(commencerLesPlis(distribuer()));
    montage.attendre();
    bouton(montage.racine, 'Alice').click();
    await montage.fixture.whenStable();
    bouton(montage.racine, 'Alice').click();
    await montage.fixture.whenStable();
    expect(mancheEnCours(enregistree(montage)).plis).toEqual([0]);
  });

  it('ne dévoile pas les contrats du suivant sur un double toucher de « Garder ce contrat »', async () => {
    const montage = await monter(auChoix());
    const { fixture, racine } = montage;
    await toucher(montage, 'C’est moi');
    await toucher(montage, 'La paire');
    await toucher(montage, 'Garder ce contrat');
    bouton(racine, 'C’est moi').click();
    await fixture.whenStable();
    expect(titre(racine)).toBe('Passe le téléphone à Bruno');
    expect(elements(racine, 'offre')).toEqual([]);

    await toucher(montage, 'C’est moi');
    expect(titre(racine)).toBe('Choisis ton contrat');
  });

  it('n’ouvre pas l’accusation du suivant sur un double toucher de « Accuser »', async () => {
    const montage = await monter(aLAccusation());
    const { fixture, racine } = montage;
    await toucher(montage, 'C’est moi');
    await toucher(montage, 'David');
    await toucher(montage, 'Le dernier');
    await toucher(montage, 'Accuser');
    bouton(racine, 'C’est moi').click();
    await fixture.whenStable();
    expect(titre(racine)).toBe('Passe le téléphone à Bruno');
    expect(elements(racine, 'cible')).toEqual([]);

    await toucher(montage, 'C’est moi');
    expect(titre(racine)).toBe('Qui accuses-tu ?');
  });

  it('note les plis d’un toucher, et annule le dernier', async () => {
    const montage = await monter(commencerLesPlis(distribuer()));
    const { racine } = montage;
    expect(titre(racine)).toBe('Pli 1 sur 6');
    expect(bouton(racine, 'Annuler le dernier pli').disabled).toBe(true);

    await toucher(montage, 'Chloé');
    expect(titre(racine)).toBe('Pli 2 sur 6');
    expect(propre(elements(racine, 'dernier-pli')[0].textContent)).toBe('Pli 1 : Chloé.');
    await toucher(montage, 'Annuler le dernier pli');
    expect(titre(racine)).toBe('Pli 1 sur 6');
  });

  it('corrige un pli depuis le compte', async () => {
    const montage = await monter(jouerLesPlis());
    const { racine } = montage;
    expect(titre(racine)).toBe('Vérifiez les plis');
    expect(elements(racine, 'compte').map((ligne) => propre(ligne.textContent))).toEqual([
      'Alice 2 plis',
      'Bruno 1 pli',
      'Chloé 1 pli',
      'David 2 plis',
    ]);
    await toucher(montage, 'Pli 3');
    expect(propre(elements(racine, 'question-correction')[0].textContent)).toBe(
      'Qui a ramassé le pli 3 ?',
    );
    montage.attendre();
    elements(racine, 'corriger')[1].click();
    await montage.fixture.whenStable();
    expect(mancheEnCours(enregistree(montage)).plis).toEqual([0, 0, 1, 2, 1, 3]);
    expect(propre(elements(racine, 'compte')[1].textContent)).toBe('Bruno 2 plis');
  });

  it('un double toucher sur un pli ne le donne à personne', async () => {
    const montage = await monter(jouerLesPlis());
    const { fixture, racine } = montage;
    const avant = mancheEnCours(enregistree(montage)).plis;
    await toucher(montage, 'Pli 3');
    elements(racine, 'corriger')[1].click();
    await fixture.whenStable();
    expect(mancheEnCours(enregistree(montage)).plis).toEqual(avant);
    expect(propre(elements(racine, 'question-correction')[0]?.textContent)).toBe(
      'Qui a ramassé le pli 3 ?',
    );
  });

  it('laisse relire son contrat, et le referme', async () => {
    const montage = await monter(distribuer());
    const { racine } = montage;
    await toucher(montage, 'Relire mon contrat');
    expect(racine.textContent).not.toContain('Ramasse le dernier pli.');
    await choisirLeLecteur(montage, 3);
    expect(elements(racine, 'contrat-relu')).toHaveLength(0);
    await toucher(montage, 'Voir mon contrat');
    expect(propre(elements(racine, 'contrat-relu')[0].textContent)).toContain(
      'Le dernier Ramasse le dernier pli.',
    );
    await toucher(montage, 'Cacher mon contrat');
    expect(elements(racine, 'contrat-relu')).toHaveLength(0);
  });

  it('rouvre « Relire mon contrat » sur les prénoms, sans aucun contrat, après chaque fermeture', async () => {
    const montage = await monter(distribuer());
    const { fixture, racine } = montage;
    // Chaque fenêtre a son « Fermer » : seul celui de la relecture compte ici.
    const fermerLaRelecture = async (): Promise<void> => {
      montage.attendre();
      bouton(racine.querySelector<HTMLElement>('app-relecture')!, 'Fermer').click();
      await fixture.whenStable();
    };
    for (const fermerLeContrat of [
      () => toucher(montage, 'Cacher mon contrat'),
      fermerLaRelecture,
    ]) {
      await toucher(montage, 'Relire mon contrat');
      await choisirLeLecteur(montage, 3);
      await toucher(montage, 'Voir mon contrat');
      expect(elements(racine, 'contrat-relu')).toHaveLength(1);
      await fermerLeContrat();

      await toucher(montage, 'Relire mon contrat');
      expect(elements(racine, 'lecteur')).toHaveLength(4);
      expect(elements(racine, 'contrat-relu')).toHaveLength(0);
      await choisirLeLecteur(montage, 1);
      expect(elements(racine, 'contrat-relu')).toHaveLength(0);
      expect(bouton(racine, 'Voir mon contrat')).toBeDefined();
      await fermerLaRelecture();
    }
  });

  it('ne dévoile pas le contrat sur un double toucher du prénom', async () => {
    const montage = await monter(distribuer());
    const { fixture, racine, attendre } = montage;
    await toucher(montage, 'Relire mon contrat');
    await choisirLeLecteur(montage, 3);
    attendre(100);
    bouton(racine, 'Voir mon contrat').click();
    await fixture.whenStable();
    expect(elements(racine, 'contrat-relu')).toHaveLength(0);

    attendre(500);
    bouton(racine, 'Voir mon contrat').click();
    await fixture.whenStable();
    expect(elements(racine, 'contrat-relu')).toHaveLength(1);
  });

  it('au clavier, le focus suit chaque étape de la relecture', async () => {
    const montage = await monter(distribuer());
    const { racine } = montage;
    await toucher(montage, 'Relire mon contrat');
    elements(racine, 'lecteur')[3].focus();
    await choisirLeLecteur(montage, 3);
    expect(document.activeElement).toBe(bouton(racine, 'Voir mon contrat'));

    await toucher(montage, 'Voir mon contrat');
    expect(document.activeElement).toBe(elements(racine, 'contrat-relu')[0]);
  });

  it('accuse un seul joueur, d’un contrat parmi les six, même raté', async () => {
    const montage = await monter(aLAccusation());
    const { racine } = montage;
    expect(titre(racine)).toBe('Passe le téléphone à Alice');
    await toucher(montage, 'C’est moi');
    expect(titre(racine)).toBe('Qui accuses-tu ?');
    expect(elements(racine, 'cible').map((cible) => propre(cible.textContent))).toEqual([
      'Bruno Annonce : Le suiveur 1 pli 0 point',
      'Chloé Annonce : Le discret 1 pli 0 point',
      'David Annonce : Le discret 2 plis 0 point',
    ]);
    await toucher(montage, 'Chloé');
    expect(titre(racine)).toBe('Quel est le contrat de Chloé ?');
    expect(elements(racine, 'accusation').map((choix) => propre(choix.textContent))).toEqual([
      'Le discret 0 ou 1 pli',
      'La paire Exactement 2 plis',
      'Le gourmand Le plus de plis, même à égalité',
      'Le dernier Le dernier pli',
      'Le suiveur Moins de plis que David',
      'Le jumeau Autant qu’un autre, zéro exclu',
    ]);

    await toucher(montage, 'Changer de joueur');
    await toucher(montage, 'David');
    expect(bouton(racine, 'Accuser').disabled).toBe(true);
    await toucher(montage, 'Le dernier');
    await toucher(montage, 'Accuser');
    expect(titre(racine)).toBe('Passe le téléphone à Bruno');
    expect(mancheEnCours(enregistree(montage)).accusations[0]).toEqual({
      cible: 3,
      contrat: 'dernier',
    });
  });

  it('oublie le contrat déjà touché quand on change de joueur', async () => {
    const montage = await monter(aLAccusation());
    const { racine } = montage;
    await toucher(montage, 'C’est moi');
    await toucher(montage, 'Chloé');
    await toucher(montage, 'Le discret');
    expect(bouton(racine, 'Accuser').disabled).toBe(false);

    await toucher(montage, 'Changer de joueur');
    await toucher(montage, 'David');
    expect(titre(racine)).toBe('Quel est le contrat de David ?');
    expect(bouton(racine, 'Accuser').disabled).toBe(true);
    expect(
      elements(racine, 'accusation').filter(
        (choix) => choix.getAttribute('aria-pressed') === 'true',
      ),
    ).toHaveLength(0);
  });

  it('dévoile un joueur à la fois, le plus accusé en dernier, puis le bilan', async () => {
    const montage = await monter(accuserTous());
    const { racine } = montage;
    const textes = (testId: string): string[] =>
      elements(racine, testId).map((element) => propre(element.textContent));

    expect(titre(racine)).toBe('Que cachait Chloé ?');
    expect(textes('sans-soupcon')).toEqual(['Personne n’a accusé Chloé.']);
    expect(propre(racine.querySelector('.chapeau')?.textContent)).toBe('Annonce : Le discret');
    await toucher(montage, 'Voir son contrat');
    expect(titre(racine)).toBe('Chloé avait Le discret');
    expect(textes('verdict')).toEqual(['Contrat réussi']);
    expect(textes('gain')).toEqual([
      'Contrat rempli : 1 point.',
      'Personne ne l’a deviné : 1 point.',
      'Annonce vraie : 1 point.',
    ]);
    expect(textes('annonce-devoilee')).toEqual(['Annonce : Le discret. C’était vrai.']);

    await toucher(montage, 'Joueur suivant');
    expect(titre(racine)).toBe('Que cachait Bruno ?');
    expect(textes('soupcon')).toEqual(['Le suiveur Selon Chloé']);
    await toucher(montage, 'Voir son contrat');
    expect(textes('verdict')).toEqual(['Contrat raté']);
    expect(textes('gain')).toEqual(['On accuse Bruno à tort : 1 point.']);

    await toucher(montage, 'Joueur suivant');
    await toucher(montage, 'Voir son contrat');
    expect(textes('verdict')).toEqual(['Contrat découvert']);
    expect(textes('gain')).toEqual(['Contrat rempli : 1 point.', 'Alice a deviné : 1 point.']);

    await toucher(montage, 'Joueur suivant');
    expect(titre(racine)).toBe('Que cachait Alice ?');
    expect(textes('soupcon')).toEqual(['Le gourmand Selon David', 'Le jumeau Selon Bruno']);
    await toucher(montage, 'Voir son contrat');
    await toucher(montage, 'Voir le bilan');
    expect(titre(racine)).toBe('Bilan de la manche 1');
    expect(textes('points')).toEqual([
      'Alice 4 points',
      'Chloé 3 points',
      'Bruno 1 point',
      'David 1 point',
    ]);
    await toucher(montage, 'Manche suivante');
    expect(titre(racine)).toBe('Manche 2');
  });

  it('note chaque annonce d’un seul toucher, puis laisse corriger', async () => {
    const montage = await monter(choisirTous());
    const { racine } = montage;
    expect(titre(racine)).toBe('Qu’annonce Alice ?');
    expect(propre(elements(racine, 'rappel-annonce')[0].textContent)).toBe(
      'Annonce vraie, contrat rempli : 1 point de plus.',
    );
    expect(elements(racine, 'annonce')).toHaveLength(6);
    await toucher(montage, 'Le jumeau');
    expect(titre(racine)).toBe('Qu’annonce Bruno ?');
    await toucher(montage, 'Le suiveur');
    await toucher(montage, 'Le discret');
    await toucher(montage, 'Le discret');

    expect(titre(racine)).toBe('Les annonces');
    expect(elements(racine, 'annonce-notee').map((ligne) => propre(ligne.textContent))).toEqual([
      'Alice Annonce : Le jumeau',
      'Bruno Annonce : Le suiveur',
      'Chloé Annonce : Le discret',
      'David Annonce : Le discret',
    ]);
    await toucher(montage, 'Bruno');
    montage.attendre();
    elements(racine, 'corriger-annonce')[1].click();
    await montage.fixture.whenStable();
    expect(elements(racine, 'corriger-annonce')).toHaveLength(0);
    expect(mancheEnCours(enregistree(montage)).annonces).toEqual([
      'jumeau',
      'paire',
      'discret',
      'discret',
    ]);
    await toucher(montage, 'Jouer les plis');
    expect(titre(racine)).toBe('Pli 1 sur 6');
  });

  it('aux annonces, le focus passe au titre à chaque nouveau joueur, puis à la liste', async () => {
    const montage = await monter(choisirTous());
    const { racine } = montage;
    /** Un vrai toucher pose le focus sur la tuile avant le clic. */
    const toucherAvecFocus = async (libelle: string): Promise<void> => {
      montage.attendre();
      const tuile = bouton(racine, libelle);
      tuile.focus();
      tuile.click();
      await montage.fixture.whenStable();
    };
    // Le titre est prêt à recevoir le focus dès l’affichage, sans le prendre au premier joueur.
    expect(racine.querySelector('h1')?.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement).not.toBe(racine.querySelector('h1'));
    await toucherAvecFocus('Le jumeau');
    expect(titre(racine)).toBe('Qu’annonce Bruno ?');
    expect(document.activeElement).toBe(racine.querySelector('h1'));
    await toucherAvecFocus('Le suiveur');
    expect(titre(racine)).toBe('Qu’annonce Chloé ?');
    expect(document.activeElement).toBe(racine.querySelector('h1'));
    await toucherAvecFocus('Le discret');
    await toucherAvecFocus('Le discret');
    expect(titre(racine)).toBe('Les annonces');
    expect(document.activeElement).toBe(racine.querySelector('h1'));
  });

  it('un double toucher ne note pas l’annonce du suivant, et ne corrige rien', async () => {
    const montage = await monter(choisirTous());
    const { fixture, racine } = montage;
    await toucher(montage, 'Le jumeau');
    bouton(racine, 'Le jumeau').click();
    await fixture.whenStable();
    expect(titre(racine)).toBe('Qu’annonce Bruno ?');
    for (let id = 1; id < 4; id += 1) {
      await toucher(montage, 'Le discret');
    }
    elements(racine, 'annonce-notee')[3].click();
    await fixture.whenStable();
    expect(elements(racine, 'corriger-annonce')).toHaveLength(0);

    await toucher(montage, 'David');
    elements(racine, 'corriger-annonce')[0].click();
    await fixture.whenStable();
    expect(mancheEnCours(enregistree(montage)).annonces?.[3]).toBe('discret');
    expect(elements(racine, 'corriger-annonce')).toHaveLength(6);
  });

  it('rappelle les annonces au débat et à l’accusation', async () => {
    const montage = await monter(confirmerLeCompte(jouerLesPlis()));
    const { racine } = montage;
    expect(propre(elements(racine, 'compte')[0].textContent)).toBe(
      'Alice 2 plis. Annonce : Le jumeau',
    );
    await toucher(montage, 'Passer aux accusations');
    await toucher(montage, 'C’est moi');
    await toucher(montage, 'Bruno');
    expect(propre(elements(racine, 'annonce-de-la-cible')[0].textContent)).toBe(
      'Annonce : Le suiveur',
    );
  });

  it('termine comme avant une partie enregistrée sans annonces', async () => {
    const montage = await monter(sansAnnonces(confirmerLeCompte(jouerLesPlis())));
    const { racine } = montage;
    expect(racine.textContent).not.toContain('Annonce');
    await toucher(montage, 'Passer aux accusations');
    await toucher(montage, 'C’est moi');
    expect(propre(elements(racine, 'cible')[0].textContent)).toBe('Bruno 1 pli 0 point');
    TestBed.resetTestingModule();

    const suite = await monter(sansAnnonces(accuserTous()));
    expect(propre(suite.racine.textContent)).toContain('Rappelez d’abord son annonce');
    await toucher(suite, 'Voir son contrat');
    expect(elements(suite.racine, 'annonce-devoilee')).toHaveLength(0);
    expect(elements(suite.racine, 'gain').map((gain) => propre(gain.textContent))).toEqual([
      'Contrat rempli : 1 point.',
      'Personne ne l’a deviné : 1 point.',
    ]);
  });

  it('ne saute pas un contrat sur un double toucher de « Voir son contrat »', async () => {
    const montage = await monter(accuserTous());
    await toucher(montage, 'Voir son contrat');
    bouton(montage.racine, 'Joueur suivant').click();
    await montage.fixture.whenStable();
    expect(titre(montage.racine)).toBe('Chloé avait Le discret');
  });

  it('dit qui gagne, raconte la partie, et n’ajoute rien au classement', async () => {
    const ajouter = vi.spyOn(ScoresService.prototype, 'ajouter');
    const montage = await monter(partieFinie());
    const { racine, stockage } = montage;
    expect(titre(racine)).toBe('Alice gagne la partie');
    expect(elements(racine, 'manche')).toHaveLength(2);
    expect(propre(racine.textContent)).toContain('A accusé David : Le dernier. C’était juste.');
    expect(ajouter).not.toHaveBeenCalled();
    expect(stockage.lire(CLE_HISTORIQUE, [], estHistorique)).toEqual([]);

    await toucher(montage, 'Rejouer');
    expect(titre(racine)).toBe('Manche 1');
    ajouter.mockRestore();
  });

  it('garde la liste des contrats sous la main à chaque étape, jamais marquée', async () => {
    for (const session of [
      demarrer(),
      auChoix(),
      choisirTous(),
      distribuer(),
      jouerLesPlis(),
      aLAccusation(),
      accuserTous(),
      mancheRacontee(),
    ]) {
      const montage = await monter(session);
      await toucher(montage, 'Les 6 contrats');
      const contrats = elements(montage.racine, 'contrat').map((element) =>
        propre(element.textContent),
      );
      expect(contrats, session.etape.phase).toHaveLength(6);
      expect(contrats[4]).toBe(
        'Le suiveur Ramasse moins de plis que ton voisin. À égalité, c’est raté.',
      );
      TestBed.resetTestingModule();
    }
  });
});
