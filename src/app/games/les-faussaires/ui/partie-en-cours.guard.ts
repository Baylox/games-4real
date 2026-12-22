import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { SessionFaussairesStore } from './session-faussaires.store';

export const partieEnCoursGuard: CanActivateFn = () =>
  inject(SessionFaussairesStore).enCours() || inject(Router).createUrlTree(['/les-faussaires']);
