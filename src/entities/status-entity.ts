import { StatusType } from '../enums/status-type.js';
import { Entity } from './entity.js';
import { Status } from './status.js';

/**
 * Entity with the status of an operation.
 */
export abstract class StatusEntity extends Entity {
  readonly status: Status;

  protected constructor(status: Status | undefined) {
    super();
    this.status = status ?? new Status();
  }

  isApproved(): boolean {
    return this.status.isApproved();
  }

  /**
   * The operation was processed, whatever its result. False only for ERROR and FAILED.
   */
  isSuccessful(): boolean {
    return this.status.type !== StatusType.ERROR && this.status.type !== StatusType.FAILED;
  }

  isRejected(): boolean {
    return this.status.isRejected();
  }
}
