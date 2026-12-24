import { DestroyRef, DOCUMENT, inject, Injectable, signal } from '@angular/core';
import { fichierDeLaPhrase } from './enregistrements';
import { choisirLaVoix } from './voix';

/**
 * Lit un texte à voix haute, sans réseau : avec les enregistrements livrés avec le site, sinon avec
 * la synthèse vocale du navigateur. Sert aux règles du jeu, jamais à un secret : toute la table entend.
 */
@Injectable({ providedIn: 'root' })
export class VoixService {
  private readonly fenetre = inject(DOCUMENT).defaultView;
  private readonly synthese = this.fenetre?.speechSynthesis;
  private readonly voix = signal<SpeechSynthesisVoice | null>(null);
  private readonly parle = signal(false);
  /** Change à chaque lecture : la fin d'une lecture interrompue ne touche pas la suivante. */
  private lecture = 0;

  /** L'adresse en mémoire de chaque phrase enregistrée déjà chargée. */
  private readonly enregistrements = signal<ReadonlyMap<string, string>>(new Map());
  private lecteur: HTMLAudioElement | null = null;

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

  /** Vrai quand les textes sont enregistrés, ou que le téléphone a une voix française. */
  peutLire(textes: readonly string[]): boolean {
    return this.voix() !== null || this.estEnregistre(textes);
  }

  estEnregistre(textes: readonly string[]): boolean {
    return textes.length > 0 && textes.every((texte) => this.enregistrements().has(texte));
  }

  /**
   * Charge les enregistrements en entier, avant qu'on touche « Écouter » : Safari refuse un son que
   * le cache hors ligne lui sert d'un bloc, et une lecture qui ne suit pas aussitôt le toucher.
   */
  async preparer(textes: readonly string[]): Promise<void> {
    const fenetre = this.fenetre;
    const manquants = textes.filter((texte) => !this.enregistrements().has(texte));
    const charger = async (texte: string): Promise<[string, string] | null> => {
      try {
        const reponse = await fenetre?.fetch(fichierDeLaPhrase(texte));
        return fenetre && reponse?.ok
          ? [texte, fenetre.URL.createObjectURL(await reponse.blob())]
          : null;
      } catch {
        // Pas de réseau, ou pas encore en cache : la voix du téléphone prend le relais.
        return null;
      }
    };
    const charges = (await Promise.all(manquants.map(charger))).filter((charge) => charge !== null);
    if (charges.length > 0) {
      this.enregistrements.update((deja) => new Map([...deja, ...charges]));
    }
  }

  lire(textes: readonly string[]): void {
    if (this.estEnregistre(textes)) {
      this.lireLesEnregistrements(textes);
    } else {
      this.lireParLeTelephone(textes);
    }
  }

  /** Un seul lecteur pour toutes les phrases : le toucher d'« Écouter » l'autorise jusqu'au bout. */
  private lireLesEnregistrements(textes: readonly string[]): void {
    const fenetre = this.fenetre as (Window & typeof globalThis) | null;
    if (fenetre === null) {
      return;
    }
    this.arreter();
    const lecture = this.lecture;
    const lecteur = new fenetre.Audio();
    this.lecteur = lecteur;
    let rang = 0;
    const renoncer = (): void => {
      if (lecture === this.lecture) {
        this.lireParLeTelephone(textes.slice(rang));
      }
    };
    const jouer = (): void => {
      lecteur.src = this.enregistrements().get(textes[rang]) ?? '';
      lecteur.play().catch(renoncer);
    };
    lecteur.addEventListener('ended', () => {
      if (lecture !== this.lecture) {
        return;
      }
      rang++;
      if (rang < textes.length) {
        jouer();
      } else {
        this.parle.set(false);
      }
    });
    this.parle.set(true);
    jouer();
  }

  /** Un énoncé par texte : certains navigateurs coupent un énoncé trop long. */
  private lireParLeTelephone(textes: readonly string[]): void {
    const voix = this.voix();
    const Enonce = this.fenetre?.SpeechSynthesisUtterance;
    if (this.synthese === undefined || Enonce === undefined || voix === null) {
      this.arreter();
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
    this.lecteur?.pause();
    this.lecteur = null;
    this.synthese?.cancel();
    this.parle.set(false);
  }
}
