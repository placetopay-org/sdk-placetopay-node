import { parseEntity, toEntity } from '../../entities/entity.js';
import { StatusEntity } from '../../entities/status-entity.js';
import { Status, type StatusInit } from '../../entities/status.js';
import { Transaction, type TransactionInit } from '../../entities/transaction.js';
import { compact, type JsonObject } from '../../utils/object.js';

export interface TransactionResponseInit {
  status?: Status | StatusInit;
  payment?: Transaction | TransactionInit;
}

/**
 * Result of an action over a transaction, the new transaction is on payment.
 */
export class TransactionResponse extends StatusEntity {
  readonly payment: Transaction | undefined;

  constructor(init: TransactionResponseInit = {}) {
    super(toEntity(init.status, Status));
    this.payment = toEntity(init.payment, Transaction);
  }

  /**
   * Builds the class it is called on: ReverseResponse.fromJSON() gives a ReverseResponse.
   */
  static fromJSON<T extends typeof TransactionResponse>(this: T, data: JsonObject): InstanceType<T> {
    return new this({
      status: parseEntity(data.status, Status),
      payment: parseEntity(data.payment, Transaction),
    }) as InstanceType<T>;
  }

  toJSON(): JsonObject {
    return compact({ status: this.status.toJSON(), payment: this.payment?.toJSON() });
  }
}

/**
 * Result of a reverse.
 */
export class ReverseResponse extends TransactionResponse {}
