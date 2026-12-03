import { StatusType, toStatusType } from '../enums/status-type.js';
import { asString } from '../utils/cast.js';
import { isoDate } from '../utils/date.js';
import type { JsonObject } from '../utils/object.js';
import type { LooseString } from '../utils/types.js';
import { Entity } from './entity.js';

export interface StatusInit {
  status?: LooseString<StatusType>;
  reason?: string;
  message?: string;
  date?: string;
}

/**
 * Status of an operation as the services return it.
 */
export class Status extends Entity {
  readonly status: string;
  readonly reason: string;
  readonly message: string;
  readonly date: string;

  constructor(init: StatusInit = {}) {
    super();
    this.status = init.status ?? StatusType.ERROR;
    this.reason = init.reason ?? '';
    this.message = init.message ?? '';
    this.date = init.date ?? '';
  }

  static fromJSON(data: JsonObject): Status {
    return new Status({
      status: asString(data.status, StatusType.ERROR),
      reason: asString(data.reason),
      message: asString(data.message),
      date: asString(data.date),
    });
  }

  /**
   * Status with the current date when none is given.
   */
  static quick(status: LooseString<StatusType>, reason: string, message = '', date = ''): Status {
    return new Status({ status, reason, message, date: date || isoDate() });
  }

  /**
   * The status as a StatusType, UNKNOWN for the values not recognized.
   */
  get type(): StatusType {
    return toStatusType(this.status);
  }

  isSuccessful(): boolean {
    return this.type === StatusType.OK;
  }

  isApproved(): boolean {
    return this.type === StatusType.APPROVED;
  }

  isRejected(): boolean {
    return this.type === StatusType.REJECTED;
  }

  isError(): boolean {
    return this.type === StatusType.ERROR;
  }

  toJSON(): JsonObject {
    return { status: this.status, reason: this.reason, message: this.message, date: this.date };
  }
}
