import { parseEntity, toEntity } from '../../entities/entity.js';
import { StatusEntity } from '../../entities/status-entity.js';
import { Status, type StatusInit } from '../../entities/status.js';
import type { JsonObject } from '../../utils/object.js';

/**
 * Response that only carries the status of the operation.
 */
export class StatusResponse extends StatusEntity {
  constructor(status?: Status | StatusInit) {
    super(toEntity(status, Status));
  }

  static fromJSON(data: JsonObject): StatusResponse {
    return new StatusResponse(parseEntity(data.status, Status));
  }

  toJSON(): JsonObject {
    return { status: this.status.toJSON() };
  }
}
