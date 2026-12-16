import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { SessionPenduleStore } from './session-pendule.store';

export const partieEnCoursGuard: CanActivateFn = () =>
  inject(SessionPenduleStore).enCours() || inject(Router).createUrlTree(['/la-pendule']);
