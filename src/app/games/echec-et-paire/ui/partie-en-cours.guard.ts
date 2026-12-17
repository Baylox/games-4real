import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { SessionPaireStore } from './session-paire.store';

export const partieEnCoursGuard: CanActivateFn = () =>
  inject(SessionPaireStore).enCours() || inject(Router).createUrlTree(['/echec-et-paire']);
