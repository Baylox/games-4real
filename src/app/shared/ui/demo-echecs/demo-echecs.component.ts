import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  type ElementRef,
  inject,
  Injector,
  input,
  signal,
  viewChild,
} from '@angular/core';
import {
  decrireLaPosition,
  decrireLeCoup,
  decrireLesTemps,
  positionsDeLaDemo,
  type DemoEchecs,
  type EtapeDeDemo,
  type TempsDeDemo,
} from './demo';
import { COLONNES, RANGEES, type CampAuxEchecs, type Case } from './echiquier';
import { SILHOUETTES } from './pieces';

interface Carreau {
  readonly nom: Case;
  /** Le coin en haut à gauche ; une case fait 100 de côté, les blancs en bas. */
  readonly x: number;
  readonly y: number;
  readonly foncee: boolean;
}

const CARREAUX: readonly Carreau[] = RANGEES.flatMap((rangee, y) =>
  COLONNES.map((colonne, x) => ({
    nom: `${colonne}${rangee}` as const,
    x: x * 100,
    y: y * 100,
    foncee: (x + y) % 2 === 1,
  })),
);

const carreau = (nom: Case): Carreau => CARREAUX.find((candidat) => candidat.nom === nom)!;

let demosCreees = 0;

/**
 * « Voir une démo », près des règles : un petit échiquier qu'on parcourt pas à pas, avec ce que
 * fait le téléphone à chaque étape. Rien n'avance tout seul. Chaque jeu fournit ses données.
 */
@Component({
  selector: 'app-demo-echecs',
  imports: [NgTemplateOutlet],
  templateUrl: './demo-echecs.component.html',
  styleUrl: './demo-echecs.component.scss',
})
export class DemoEchecsComponent {
  readonly demo = input.required<DemoEchecs>();

  protected readonly silhouettes = SILHOUETTES;
  protected readonly carreaux = CARREAUX;
  protected readonly idPosition = `position-demo-${(demosCreees += 1)}`;

  private readonly injector = inject(Injector);
  private readonly volet = viewChild.required<ElementRef<HTMLElement>>('volet');

  protected readonly ouverte = signal(false);
  protected readonly rang = signal(0);
  /** La pièce ne glisse qu'en avançant : en arrière, la position d'avant revient d'un coup. */
  private readonly enAvant = signal(false);

  protected readonly etape = computed(() => this.demo().etapes[this.rang()]);
  protected readonly derniere = computed(() => this.rang() === this.demo().etapes.length - 1);
  private readonly positions = computed(() => positionsDeLaDemo(this.demo()));
  protected readonly description = computed(() => decrireLeCoup(this.demo(), this.rang()));
  protected readonly position = computed(() => decrireLaPosition(this.positions()[this.rang()]));
  /** Les temps de l'étape en toutes lettres, si la démo montre une pendule. */
  protected readonly tempsDecrits = computed(() => decrireLesTemps(this.etape()));

  /** Les cases du coup, puis celles dont parle l'étape. */
  protected readonly montrees = computed(() => {
    const { coup = [], cases = [] } = this.etape();
    return [
      ...coup.map((nom) => ({ ...carreau(nom), visee: false })),
      ...cases.map((nom) => ({ ...carreau(nom), visee: true })),
    ];
  });

  protected readonly pieces = computed(() => {
    const { coup } = this.etape();
    const position = this.positions()[this.rang()];
    const pieces = CARREAUX.flatMap(({ nom, x, y }) => {
      const piece = position[nom];
      if (piece === undefined) {
        return [];
      }
      const depart = coup?.[1] === nom ? carreau(coup[0]) : null;
      const glisse = depart !== null && this.enAvant();
      return [
        {
          ...piece,
          x,
          y,
          glisse,
          dx: (depart?.x ?? x) - x,
          dy: (depart?.y ?? y) - y,
          // Une clé par étape pour la pièce qui bouge : son animation repart à chaque coup.
          cle: glisse ? `${nom}-${this.rang()}` : nom,
        },
      ];
    });
    // La pièce qui bouge se dessine en dernier : elle passe au-dessus des autres.
    return pieces.sort((a, b) => Number(a.glisse) - Number(b.glisse));
  });

  protected joueursDe(camp: CampAuxEchecs): readonly string[] {
    return this.demo().camps[camp];
  }

  protected secretDe({ secrets }: EtapeDeDemo, camp: CampAuxEchecs): string | null {
    return secrets?.[camp] ?? null;
  }

  protected tempsDe({ temps }: EtapeDeDemo, camp: CampAuxEchecs): TempsDeDemo | null {
    return temps?.[camp] ?? null;
  }

  /** À l'ouverture, la démo vient en haut de l'écran : l'échiquier et les boutons se voient ensemble. */
  protected surBascule(evenement: Event): void {
    const { open } = evenement.target as HTMLDetailsElement;
    const vientDeSOuvrir = open && !this.ouverte();
    this.ouverte.set(open);
    if (vientDeSOuvrir) {
      afterNextRender(
        { write: () => this.volet().nativeElement.scrollIntoView({ block: 'start' }) },
        { injector: this.injector },
      );
    }
  }

  /** Au bout, on repart du début. */
  protected avancer(): void {
    this.enAvant.set(!this.derniere());
    this.rang.update((rang) => (rang + 1) % this.demo().etapes.length);
  }

  protected reculer(): void {
    this.enAvant.set(false);
    this.rang.update((rang) => Math.max(0, rang - 1));
  }
}
