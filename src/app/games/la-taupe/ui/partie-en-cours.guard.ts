import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { SessionTaupeStore } from './session-taupe.store';

export const partieEnCoursGuard: CanActivateFn = () =>
  inject(SessionTaupeStore).enCours() || inject(Router).createUrlTree(['/la-taupe']);
