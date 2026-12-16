import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { SessionChronoStore } from './session-chrono.store';

export const partieEnCoursGuard: CanActivateFn = () =>
  inject(SessionChronoStore).enCours() || inject(Router).createUrlTree(['/le-chrono']);
