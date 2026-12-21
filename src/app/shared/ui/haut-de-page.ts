import { afterNextRender, effect, ElementRef, inject, Injector } from '@angular/core';

/**
 * Chaque nouvel écran d'une partie s'affiche depuis le haut, même si le précédent était défilé :
 * la partie change d'écran sans changer d'adresse, le navigateur ne remonte donc pas tout seul.
 * `ecran` rend la clé de l'écran affiché, `null` sans partie. À appeler depuis un constructeur.
 *
 * Le bouton qu'on vient d'activer disparaît souvent avec l'ancien écran, et le focus retombe sur
 * `<body>` : il va alors sur le titre `h1` du nouvel écran, que le lecteur d'écran annonce et d'où
 * la tabulation repart. Il en va de même quand ce bouton reste dans la page mais désactivé (« Joueur
 * suivant » attend que le joueur suivant ait lu son rôle) : le navigateur le lâcherait aussitôt.
 * Un focus déjà posé sur un élément actif de la page (par l'écran lui-même) reste.
 */
export function revenirEnHautAChaqueEcran(ecran: () => string | null): void {
  const injector = inject(Injector);
  const hote = inject(ElementRef, { optional: true })?.nativeElement as HTMLElement | undefined;
  let precedent: string | null = null;
  effect(() => {
    const cle = ecran();
    if (precedent !== null && cle !== null && cle !== precedent) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      // Phase de lecture, la dernière : les écrans qui placent eux-mêmes le focus l'ont déjà fait.
      afterNextRender({ read: () => rattraperLeFocus(hote ?? document.body) }, { injector });
    }
    precedent = cle;
  });
}

/**
 * Si le focus est perdu (sur `<body>`, sur un élément retiré du document ou désactivé), le pose sur
 * le premier titre `h1` de `racine`, rendu focalisable par programme. Un focus déjà posé sur un
 * élément actif de la page reste où il est.
 */
export function rattraperLeFocus(racine: HTMLElement): void {
  const actif = document.activeElement;
  if (actif && actif !== document.body && actif.isConnected && !actif.matches(':disabled')) return;
  const titre = racine.querySelector<HTMLElement>('h1');
  if (!titre) return;
  if (!titre.hasAttribute('tabindex')) titre.setAttribute('tabindex', '-1');
  titre.focus();
}
