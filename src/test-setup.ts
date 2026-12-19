// jsdom n'implémente pas encore les méthodes modales de <dialog>. Ce substitut imite ce que
// font les navigateurs pour le focus : tant qu'une modale est ouverte, le reste de la page est
// inerte et ne peut pas prendre le focus ; à la fermeture, le focus revient à l'élément qui
// l'avait à l'ouverture, s'il est encore dans la page.
if (typeof HTMLDialogElement.prototype.showModal !== 'function') {
  const focusAvantOuverture = new WeakMap<HTMLDialogElement, Element | null>();
  const modalesOuvertes = new Set<HTMLDialogElement>();
  const focusNatif = HTMLElement.prototype.focus;

  HTMLElement.prototype.focus = function (this: HTMLElement, options?: FocusOptions): void {
    // Une modale retirée de la page sans être fermée (composant détruit) ne compte plus.
    const inerte = Array.from(modalesOuvertes).some(
      (modale) => modale.isConnected && modale.open && !modale.contains(this),
    );
    if (!inerte) {
      focusNatif.call(this, options);
    }
  };

  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement): void {
    focusAvantOuverture.set(this, document.activeElement);
    modalesOuvertes.add(this);
    this.open = true;
  };

  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement): void {
    const etaitModale = modalesOuvertes.delete(this);
    this.open = false;
    const precedent = focusAvantOuverture.get(this);
    focusAvantOuverture.delete(this);
    if (etaitModale && precedent instanceof HTMLElement && precedent.isConnected) {
      precedent.focus();
    } else if (
      document.activeElement instanceof HTMLElement &&
      this.contains(document.activeElement)
    ) {
      // Une modale fermée est masquée : le focus qu'elle contenait retombe sur la page.
      document.activeElement.blur();
    }
    this.dispatchEvent(new Event('close'));
  };
}
