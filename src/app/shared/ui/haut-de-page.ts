import { effect } from '@angular/core';

/**
 * Chaque nouvel écran d'une partie s'affiche depuis le haut, même si le précédent était défilé :
 * la partie change d'écran sans changer d'adresse, le navigateur ne remonte donc pas tout seul.
 * `ecran` rend la clé de l'écran affiché, `null` sans partie. À appeler depuis un constructeur.
 */
export function revenirEnHautAChaqueEcran(ecran: () => string | null): void {
  let precedent: string | null = null;
  effect(() => {
    const cle = ecran();
    if (precedent !== null && cle !== null && cle !== precedent) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    precedent = cle;
  });
}
