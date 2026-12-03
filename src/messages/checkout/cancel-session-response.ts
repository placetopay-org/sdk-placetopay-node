import { parseEntity, toEntity } from '../../entities/entity.js';
import { StatusEntity } from '../../entities/status-entity.js';
import { Status, type StatusInit } from '../../entities/status.js';
import { compact, type JsonObject } from '../../utils/object.js';
import { RedirectInformation, type RedirectInformationInit } from './redirect-information.js';

export interface CancelSessionResponseInit {
  status?: Status | StatusInit;
  session?: RedirectInformation | RedirectInformationInit;
}

/**
 * Result of cancelling a session, with the session as it was left.
 */
export class CancelSessionResponse extends StatusEntity {
  readonly session: RedirectInformation | undefined;

  constructor(init: CancelSessionResponseInit = {}) {
    super(toEntity(init.status, Status));
    this.session = toEntity(init.session, RedirectInformation);
  }

  static fromJSON(data: JsonObject): CancelSessionResponse {
    return new CancelSessionResponse({
      status: parseEntity(data.status, Status),
      session: parseEntity(data.session, RedirectInformation),
    });
  }

  toJSON(): JsonObject {
    return compact({ status: this.status.toJSON(), session: this.session?.toJSON() });
  }
}
