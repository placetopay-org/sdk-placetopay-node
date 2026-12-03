import { parseEntity, toEntity } from '../../entities/entity.js';
import { StatusEntity } from '../../entities/status-entity.js';
import { Status, type StatusInit } from '../../entities/status.js';
import { asInteger, asOptionalString } from '../../utils/cast.js';
import { compact, type JsonObject } from '../../utils/object.js';

export interface RedirectResponseInit {
  status?: Status | StatusInit;
  requestId?: number;
  processUrl?: string;
}

/**
 * Session created: send the user to processUrl, and keep the requestId to query it later.
 */
export class RedirectResponse extends StatusEntity {
  readonly requestId: number | undefined;
  readonly processUrl: string | undefined;

  constructor(init: RedirectResponseInit = {}) {
    super(toEntity(init.status, Status));
    this.requestId = init.requestId;
    this.processUrl = init.processUrl;
  }

  static fromJSON(data: JsonObject): RedirectResponse {
    return new RedirectResponse({
      status: parseEntity(data.status, Status),
      requestId: asInteger(data.requestId),
      processUrl: asOptionalString(data.processUrl),
    });
  }

  toJSON(): JsonObject {
    return compact({ status: this.status.toJSON(), requestId: this.requestId, processUrl: this.processUrl });
  }
}
