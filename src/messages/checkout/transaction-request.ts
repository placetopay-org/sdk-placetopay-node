import { AmountBase, type AmountBaseInit } from '../../entities/amount-base.js';
import { Entity, parseEntity, toEntity } from '../../entities/entity.js';
import { isTransactionAction, type TransactionAction } from '../../enums/transaction-action.js';
import { PlacetoPayError } from '../../errors/placetopay-error.js';
import { asInteger } from '../../utils/cast.js';
import { compact, type JsonObject } from '../../utils/object.js';

export interface TransactionRequestInit {
  internalReference: number;
  action: TransactionAction;
  amount?: AmountBase | AmountBaseInit;
}

/**
 * Action over a Checkout transaction (POST api/transaction).
 */
export class TransactionRequest extends Entity {
  readonly internalReference: number;
  readonly action: TransactionAction;
  readonly amount: AmountBase | undefined;

  constructor(init: TransactionRequestInit) {
    super();
    this.internalReference = init.internalReference;
    this.action = init.action;
    this.amount = toEntity(init.amount, AmountBase);
  }

  /**
   * @throws PlacetoPayError without internalReference or action, or with an unknown action
   */
  static fromJSON(data: JsonObject): TransactionRequest {
    const internalReference = asInteger(data.internalReference);

    if (internalReference === undefined || data.action === undefined || data.action === null) {
      throw new PlacetoPayError('The internalReference and the action are required');
    }

    if (!isTransactionAction(data.action)) {
      throw new PlacetoPayError(`Unknown transaction action ${data.action}`);
    }

    return new TransactionRequest({
      internalReference,
      action: data.action,
      amount: parseEntity(data.amount, AmountBase),
    });
  }

  toJSON(): JsonObject {
    return compact({ internalReference: this.internalReference, action: this.action, amount: this.amount?.toJSON() });
  }
}
