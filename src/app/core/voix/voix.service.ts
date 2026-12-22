import { computed, DestroyRef, DOCUMENT, inject, Injectable, signal } from '@angular/core';
import { choisirLaVoix } from './voix';

/**
 * Lit un texte à voix haute avec la synthèse vocale du navigateur, sans réseau. Sert aux règles du
 * jeu, jamais à un secret : toute la table entend.
 */
@Injectable({ providedIn: 'root' })
export class VoixService {
  private readonly fenetre = inject(DOCUMENT).defaultView;
  private readonly synthese = this.fenetre?.speechSynthesis;
  private readonly voix = signal<SpeechSynthesisVoice | null>(null);
  private readonly parle = signal(false);
  /** Change à chaque lecture : la fin d'une lecture interrompue ne touche pas la suivante. */
  private lecture = 0;

  /** Vrai quand le téléphone a une voix française installée. La liste peut arriver après la page. */
  readonly disponible = computed(() => this.voix() !== null);
  readonly enLecture = this.parle.asReadonly();

  constructor() {
    const synthese = this.synthese;
    if (synthese === undefined || this.fenetre?.SpeechSynthesisUtterance === undefined) {
      return;
    }
    const chercher = (): void => {
      this.voix.set(choisirLaVoix(synthese.getVoices()));
    };
    chercher();
    // Safari n'a longtemps pas su s'abonner à cet évènement : la première recherche suffit alors.
    synthese.addEventListener?.('voiceschanged', chercher);
    inject(DestroyRef).onDestroy(() => {
      synthese.removeEventListener?.('voiceschanged', chercher);
      this.arreter();
    });
  }

  /** Un énoncé par texte : certains navigateurs coupent un énoncé trop long. */
  lire(textes: readonly string[]): void {
    const voix = this.voix();
    const Enonce = this.fenetre?.SpeechSynthesisUtterance;
    if (this.synthese === undefined || Enonce === undefined || voix === null) {
      return;
    }
    this.arreter();
    const lecture = this.lecture;
    const finir = (): void => {
      if (lecture === this.lecture) {
        this.parle.set(false);
      }
    };
    textes.forEach((texte, rang) => {
      const enonce = new Enonce(texte);
      enonce.voice = voix;
      enonce.lang = voix.lang;
      enonce.addEventListener('error', finir);
      if (rang === textes.length - 1) {
        enonce.addEventListener('end', finir);
      }
      this.synthese?.speak(enonce);
    });
    this.parle.set(textes.length > 0);
  }

  arreter(): void {
    this.lecture++;
    this.synthese?.cancel();
    this.parle.set(false);
  }
}
