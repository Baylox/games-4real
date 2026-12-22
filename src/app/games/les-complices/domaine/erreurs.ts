import type { CodeErreur } from './types';

export class ErreurJeu extends Error {
  readonly code: CodeErreur;

  constructor(code: CodeErreur) {
    super(code);
    this.name = 'ErreurJeu';
    this.code = code;
  }
}
