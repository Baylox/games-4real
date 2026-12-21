import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { ConfirmationComponent } from '../../../../shared/ui/confirmation/confirmation.component';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import {
  annonceDepouillement,
  chapeauPassageVote,
  libelleVoix,
  libelleVoteContre,
  titreBulletin,
} from '../libelles';
import type { EtatVoteSecretAffiche, JoueurAffiche } from '../vue-partie';

type EtapeAffichee = EtatVoteSecretAffiche['etape'];

function etapeDe<E extends EtapeAffichee>(
  etat: EtatVoteSecretAffiche,
  etape: E,
): Extract<EtatVoteSecretAffiche, { readonly etape: E }> | null {
  return etat.etape === etape
    ? (etat as Extract<EtatVoteSecretAffiche, { readonly etape: E }>)
    : null;
}

/**
 * Le vote secret, une fois la discussion finie : « Passe le téléphone à … », « C’est moi », le
 * bulletin du votant, puis le dépouillement. Aucun vote déjà donné n'apparaît avant le
 * dépouillement, qui ne montre que le nombre de voix de chacun.
 */
@Component({
  selector: 'app-vote-secret',
  imports: [ConfirmationComponent, PapilloteComponent],
  templateUrl: './vote-secret.component.html',
  styleUrl: '../vote/vote.component.scss',
  host: { class: 'ecran' },
})
export class VoteSecretComponent {
  readonly etat =
    input.required<Exclude<EtatVoteSecretAffiche, { readonly etape: 'discussion' }>>();

  readonly cEstMoi = output<void>();
  /** L'id du joueur pour qui le votant en cours vote. */
  readonly voter = output<number>();
  readonly revoter = output<void>();
  readonly eliminer = output<void>();

  /** Le candidat touché, en attente de confirmation. Oublié quand le téléphone change de mains. */
  protected readonly selection = linkedSignal<unknown, JoueurAffiche | null>({
    source: () => this.etat(),
    computation: () => null,
  });
  protected readonly libelleVote = computed(() =>
    libelleVoteContre(this.selection()?.prenom ?? ''),
  );
  protected readonly titreConfirmation = computed(() => `${this.libelleVote()}\u00a0?`);

  protected readonly chapeauPassageVote = chapeauPassageVote;
  protected readonly titreBulletin = titreBulletin;
  protected readonly libelleVoix = libelleVoix;

  protected readonly passage = computed(() => etapeDe(this.etat(), 'passage'));
  protected readonly bulletin = computed(() => etapeDe(this.etat(), 'bulletin'));
  protected readonly depouillement = computed(() => etapeDe(this.etat(), 'depouillement'));

  protected readonly annonce = computed(() => {
    const resultat = this.depouillement();
    return resultat === null
      ? ''
      : annonceDepouillement(
          resultat.designe?.prenom ?? null,
          resultat.exAequo.map((joueur) => joueur.prenom),
        );
  });

  protected confirmer(): void {
    const joueur = this.selection();
    this.selection.set(null);
    if (joueur !== null) {
      this.voter.emit(joueur.id);
    }
  }
}
