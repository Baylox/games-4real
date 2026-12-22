import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { SessionFilousStore } from './session-filous.store';

export const partieEnCoursGuard: CanActivateFn = () =>
  inject(SessionFilousStore).enCours() || inject(Router).createUrlTree(['/les-filous']);
