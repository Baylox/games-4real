import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { SessionNuitStore } from './session-nuit.store';

export const partieEnCoursGuard: CanActivateFn = () =>
  inject(SessionNuitStore).enCours() || inject(Router).createUrlTree(['/ne-quittez-pas']);
