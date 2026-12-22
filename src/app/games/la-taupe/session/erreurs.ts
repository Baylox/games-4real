export type CodeErreurSession =
  | 'PHASE_INCORRECTE'
  | 'ROLE_PAS_LU'
  | 'PAS_UN_JURE'
  | 'PLUS_DE_QUESTION'
  | 'SUSPECT_INVALIDE';

export class ErreurSession extends Error {
  readonly code: CodeErreurSession;

  constructor(code: CodeErreurSession, detail?: string) {
    super(detail === undefined ? code : `${code} : ${detail}`);
    this.name = 'ErreurSession';
    this.code = code;
  }
}
