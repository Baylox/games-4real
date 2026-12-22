import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { HORLOGE } from '../../../../core/horloge.token';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import { tempsDeParole } from '../../domaine/chrono-indice';
import {
  consigneParole,
  libelleLancerLeChrono,
  libellePasserLaParole,
  libelleTempsDeParole,
  rappelDeLaPartie,
  type RolesEnJeu,
} from '../libelles';
import type { JoueurAffiche, ParoleAffichee } from '../vue-partie';

/** Bien plus court qu'une seconde : l'affichage ne saute aucune seconde, même si un battement tarde. */
const BATTEMENT_EN_MS = 250;

@Component({
  selector: 'app-indices',
  imports: [CarteComponent],
  templateUrl: './indices.component.html',
  styleUrl: './indices.component.scss',
  host: { class: 'ecran' },
})
export class IndicesComponent {
  private readonly horloge = inject(HORLOGE);

  readonly tour = input.required<number>();
  readonly ordre = input.required<readonly JoueurAffiche[]>();
  readonly rappel = input.required<RolesEnJeu | null>();
  readonly contrainte = input.required<string | null>();
  /** Indices chronométrés : qui parle et depuis quand, `null` sans la variante. */
  readonly parole = input<ParoleAffichee | null>(null);
  /** Indices chronométrés : rien ne court encore, la table lit l'écran. */
  readonly chronoALancer = input(false);

  readonly voter = output<void>();
  readonly lancerLeChrono = output<void>();
  readonly passerLaParole = output<void>();
  /** Émis une fois quand le temps de celui qui parle s'écoule sous les yeux de la table. */
  readonly tempsEcoule = output<void>();

  protected readonly lignesDuRappel = computed(() => {
    const roles = this.rappel();
    // Une fois le chrono lancé, l'écran ne garde que ce qui sert à parler.
    return roles === null || this.parole() !== null ? [] : rappelDeLaPartie(roles);
  });

  /** Heure relue à chaque battement : le temps restant se déduit toujours du départ du chrono. */
  private readonly maintenant = signal(this.horloge());
  private readonly temps = computed(() => {
    const debut = this.parole()?.debut ?? null;
    return debut === null ? null : tempsDeParole(debut, () => this.maintenant());
  });
  protected readonly libelleTemps = computed(() => {
    const temps = this.temps();
    return temps === null ? null : libelleTempsDeParole(temps);
  });
  protected readonly tempsFini = computed(() => this.temps()?.restantes === 0);
  protected readonly consigne = computed(() => {
    const parole = this.parole();
    return parole === null ? null : consigneParole(parole.joueur.prenom);
  });
  protected readonly libelleSuivant = computed(() => {
    const suivant = this.parole()?.suivant ?? null;
    if (this.chronoALancer()) {
      return libelleLancerLeChrono(this.ordre()[0].prenom);
    }
    return suivant === null ? 'Passer au vote' : libellePasserLaParole(suivant.prenom);
  });

  /** Lance le premier chrono, passe la parole au suivant, ou au vote quand tout le monde a parlé. */
  protected avancer(): void {
    if (this.chronoALancer()) {
      this.lancerLeChrono.emit();
    } else if ((this.parole()?.suivant ?? null) === null) {
      this.voter.emit();
    } else {
      this.passerLaParole.emit();
    }
  }

  constructor() {
    effect((nettoyer) => {
      if (this.parole()?.debut == null) {
        return;
      }
      this.maintenant.set(this.horloge());
      const battement = setInterval(() => this.maintenant.set(this.horloge()), BATTEMENT_EN_MS);
      nettoyer(() => clearInterval(battement));
    });

    // Le bip ne salue que le passage à zéro vu à l'écran : un écran rechargé après la fin du temps
    // reste silencieux, et chaque joueur a son propre chrono.
    let precedent: { readonly debut: number; readonly restantes: number } | null = null;
    effect(() => {
      const debut = this.parole()?.debut ?? null;
      const restantes = this.temps()?.restantes ?? null;
      if (debut === null || restantes === null) {
        precedent = null;
        return;
      }
      if (precedent?.debut === debut && precedent.restantes > 0 && restantes === 0) {
        this.tempsEcoule.emit();
      }
      precedent = { debut, restantes };
    });
  }
}
