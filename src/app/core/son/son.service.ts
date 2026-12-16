import { DestroyRef, DOCUMENT, inject, Injectable } from '@angular/core';
import type { FormeDOnde, Note, Son } from './sons';

type FabriqueDeContexte = new () => AudioContext;

/** Les gestes qui autorisent un navigateur à émettre du son. */
const GESTES = ['pointerdown', 'touchend', 'click', 'keydown'] as const;

const FORMES: Readonly<Record<Exclude<FormeDOnde, 'bruit'>, OscillatorType>> = {
  sinus: 'sine',
  carre: 'square',
  triangle: 'triangle',
  scie: 'sawtooth',
};

/** Volume d'où part et où retombe chaque note : presque rien, pour éviter les claquements. */
const SILENCE = 0.0001;
const ATTAQUE_EN_S = 0.005;

/**
 * Joue les sons décrits dans `sons.ts` avec Web Audio, sans aucun fichier. Le contexte audio n'est
 * ouvert qu'au premier geste du joueur, comme l'exigent les navigateurs : avant, rien ne joue.
 * Sans Web Audio, rien ne se passe et rien ne casse.
 */
@Injectable({ providedIn: 'root' })
export class SonService {
  private readonly document = inject(DOCUMENT);
  private readonly fabrique = this.trouverLaFabrique();
  private contexte: AudioContext | null = null;

  /** Faux quand le navigateur ne sait pas fabriquer de son : le réglage n'a pas à être proposé. */
  readonly disponible = this.fabrique !== null;

  constructor() {
    if (this.fabrique === null) {
      return;
    }
    const reveiller = (): void => this.reveiller();
    for (const geste of GESTES) {
      this.document.addEventListener(geste, reveiller, { capture: true, passive: true });
    }
    inject(DestroyRef).onDestroy(() => {
      for (const geste of GESTES) {
        this.document.removeEventListener(geste, reveiller, { capture: true });
      }
    });
  }

  jouer(son: Son): void {
    const contexte = this.contexte;
    if (contexte === null) {
      return;
    }
    try {
      for (const note of son) {
        this.jouerLaNote(contexte, note);
      }
    } catch {
      // Un navigateur qui refuse de jouer un son ne doit pas gêner la partie.
    }
  }

  private trouverLaFabrique(): FabriqueDeContexte | null {
    const fenetre = this.document.defaultView as
      | (Window & { AudioContext?: FabriqueDeContexte; webkitAudioContext?: FabriqueDeContexte })
      | null;
    return fenetre?.AudioContext ?? fenetre?.webkitAudioContext ?? null;
  }

  /** À chaque geste : ouvre le contexte audio s'il manque, le relance si le navigateur l'a mis en pause. */
  private reveiller(): void {
    try {
      if (this.contexte === null && this.fabrique !== null) {
        this.contexte = new this.fabrique();
      }
      if (this.contexte !== null && this.contexte.state !== 'running') {
        void this.contexte.resume().catch(() => undefined);
      }
    } catch {
      // Sans contexte audio, la partie se joue en silence.
    }
  }

  private jouerLaNote(contexte: AudioContext, note: Note): void {
    const debut = contexte.currentTime + note.debutEnMs / 1000;
    const duree = note.dureeEnMs / 1000;
    const fin = debut + duree;

    const volume = contexte.createGain();
    volume.gain.setValueAtTime(SILENCE, debut);
    volume.gain.linearRampToValueAtTime(note.volume, debut + Math.min(ATTAQUE_EN_S, duree / 2));
    volume.gain.exponentialRampToValueAtTime(SILENCE, fin);
    volume.connect(contexte.destination);

    if (note.forme === 'bruit') {
      const souffle = contexte.createBufferSource();
      souffle.buffer = this.bruit(contexte, duree);
      const filtre = contexte.createBiquadFilter();
      filtre.type = 'lowpass';
      this.reglerLaHauteur(filtre.frequency, note, debut, fin);
      souffle.connect(filtre);
      filtre.connect(volume);
      souffle.start(debut);
      souffle.stop(fin);
      return;
    }

    const oscillateur = contexte.createOscillator();
    oscillateur.type = FORMES[note.forme];
    this.reglerLaHauteur(oscillateur.frequency, note, debut, fin);
    oscillateur.connect(volume);
    oscillateur.start(debut);
    oscillateur.stop(fin);
  }

  private reglerLaHauteur(parametre: AudioParam, note: Note, debut: number, fin: number): void {
    parametre.setValueAtTime(note.frequence, debut);
    if (note.frequenceFinale !== undefined) {
      parametre.exponentialRampToValueAtTime(note.frequenceFinale, fin);
    }
  }

  private bruit(contexte: AudioContext, duree: number): AudioBuffer {
    const longueur = Math.max(1, Math.ceil(contexte.sampleRate * duree));
    const tampon = contexte.createBuffer(1, longueur, contexte.sampleRate);
    const echantillons = tampon.getChannelData(0);
    for (let rang = 0; rang < longueur; rang++) {
      echantillons[rang] = Math.random() * 2 - 1;
    }
    return tampon;
  }
}
