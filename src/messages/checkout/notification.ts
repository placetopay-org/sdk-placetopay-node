import { createHash, timingSafeEqual } from 'node:crypto';
import { parseEntity, toEntity } from '../../entities/entity.js';
import { StatusEntity } from '../../entities/status-entity.js';
import { Status, type StatusInit } from '../../entities/status.js';
import { asInteger, asString } from '../../utils/cast.js';
import type { JsonObject } from '../../utils/object.js';

const SHA256_PREFIX = 'sha256:';

export interface NotificationInit {
  status?: Status | StatusInit;
  requestId?: number;
  reference?: string;
  signature?: string;
}

/**
 * Notification sent by PlacetoPay when a session changes its status. Check isValid() before trusting it.
 */
export class Notification extends StatusEntity {
  readonly requestId: number;
  readonly reference: string;
  readonly signature: string;
  readonly #tranKey: string;

  constructor(init: NotificationInit, tranKey: string) {
    super(toEntity(init.status, Status));
    this.requestId = init.requestId ?? 0;
    this.reference = init.reference ?? '';
    this.signature = init.signature ?? '';
    this.#tranKey = tranKey;
  }

  static fromJSON(data: JsonObject, tranKey: string): Notification {
    return new Notification(
      {
        status: parseEntity(data.status, Status),
        requestId: asInteger(data.requestId),
        reference: asString(data.reference),
        signature: asString(data.signature),
      },
      tranKey,
    );
  }

  /**
   * sha1 of requestId + status + date + tranKey, or sha256 prefixed with "sha256:" when the signature received uses it.
   */
  expectedSignature(): string {
    const data = `${this.requestId}${this.status.status}${this.status.date}${this.#tranKey}`;

    return this.signature.startsWith(SHA256_PREFIX)
      ? SHA256_PREFIX + createHash('sha256').update(data).digest('hex')
      : createHash('sha1').update(data).digest('hex');
  }

  /**
   * The signature matches, so the notification comes from PlacetoPay.
   */
  isValid(): boolean {
    const expected = Buffer.from(this.expectedSignature());
    const received = Buffer.from(this.signature);

    return expected.length === received.length && timingSafeEqual(expected, received);
  }

  toJSON(): JsonObject {
    return {
      status: this.status.toJSON(),
      requestId: this.requestId,
      reference: this.reference,
      signature: this.signature,
    };
  }
}
