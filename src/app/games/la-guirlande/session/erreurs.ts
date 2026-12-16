export type CodeErreurSession = 'PHASE_INCORRECTE' | 'COULEUR_INCONNUE';

export class ErreurSession extends Error {
  readonly code: CodeErreurSession;

  constructor(code: CodeErreurSession, detail?: string) {
    super(detail === undefined ? code : `${code} : ${detail}`);
    this.name = 'ErreurSession';
    this.code = code;
  }
}
