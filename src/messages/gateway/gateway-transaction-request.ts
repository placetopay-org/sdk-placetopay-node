import { AmountBase, type AmountBaseInit } from '../../entities/amount-base.js';
import { Entity, parseEntity, toEntity } from '../../entities/entity.js';
import { isGatewayAction, type GatewayAction } from '../../enums/gateway-action.js';
import { PlacetoPayError } from '../../errors/placetopay-error.js';
import { asInteger, asOptionalString } from '../../utils/cast.js';
import { compact, type JsonObject } from '../../utils/object.js';

export interface GatewayTransactionRequestInit {
  internalReference: number;
  action: GatewayAction;
  amount?: AmountBase | AmountBaseInit;
  /**
   * Authorization of the original transaction, the service may require it to match.
   */
  authorization?: string;
  locale?: string;
}

/**
 * Action over a Gateway transaction (POST gateway/transaction), the amount travels inside payment.
 */
export class GatewayTransactionRequest extends Entity {
  readonly internalReference: number;
  readonly action: GatewayAction;
  readonly amount: AmountBase | undefined;
  readonly authorization: string | undefined;
  readonly locale: string | undefined;

  constructor(init: GatewayTransactionRequestInit) {
    super();
    this.internalReference = init.internalReference;
    this.action = init.action;
    this.amount = toEntity(init.amount, AmountBase);
    this.authorization = init.authorization;
    this.locale = init.locale;
  }

  /**
   * @throws PlacetoPayError without internalReference or action, or with an unknown action
   */
  static fromJSON(data: JsonObject): GatewayTransactionRequest {
    const internalReference = asInteger(data.internalReference);

    if (internalReference === undefined || data.action === undefined || data.action === null) {
      throw new PlacetoPayError('The internalReference and the action are required');
    }

    if (!isGatewayAction(data.action)) {
      throw new PlacetoPayError(`Unknown transaction action ${String(data.action)}`);
    }

    return new GatewayTransactionRequest({
      internalReference,
      action: data.action,
      amount: parseEntity(data.amount, AmountBase),
      authorization: asOptionalString(data.authorization),
      locale: asOptionalString(data.locale),
    });
  }

  toJSON(): JsonObject {
    return compact({
      locale: this.locale,
      internalReference: this.internalReference,
      action: this.action,
      authorization: this.authorization,
      payment: this.amount ? { amount: this.amount.toJSON() } : undefined,
    });
  }
}
