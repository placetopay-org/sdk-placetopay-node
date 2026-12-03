import { parseEntities, parseEntity, toEntities, toEntity } from '../../entities/entity.js';
import { StatusEntity } from '../../entities/status-entity.js';
import { Status, type StatusInit } from '../../entities/status.js';
import { SubscriptionInformation, type SubscriptionInformationInit } from '../../entities/subscription-information.js';
import { Transaction, type TransactionInit } from '../../entities/transaction.js';
import { asInteger } from '../../utils/cast.js';
import { compact, isPlainObject, type JsonObject } from '../../utils/object.js';
import { RedirectRequest, type RedirectRequestInit } from './redirect-request.js';

export interface RedirectInformationInit {
  status?: Status | StatusInit;
  requestId?: number;
  request?: RedirectRequest | RedirectRequestInit;
  payment?: (Transaction | TransactionInit)[];
  subscription?: SubscriptionInformation | SubscriptionInformationInit;
}

/**
 * State of a session, with its request, transactions and subscription.
 */
export class RedirectInformation extends StatusEntity {
  readonly requestId: number | undefined;
  readonly request: RedirectRequest | undefined;
  /**
   * The transactions of the session, the most recent first.
   */
  readonly payment: Transaction[];
  readonly subscription: SubscriptionInformation | undefined;

  constructor(init: RedirectInformationInit = {}) {
    super(toEntity(init.status, Status));
    this.requestId = init.requestId;
    this.request = toEntity(init.request, RedirectRequest);
    this.payment = toEntities(init.payment, Transaction);
    this.subscription = toEntity(init.subscription, SubscriptionInformation);
  }

  /**
   * The payment can come as a list or, from SOAP, as { transaction: [...] }.
   */
  static fromJSON(data: JsonObject): RedirectInformation {
    const payment = isPlainObject(data.payment) ? data.payment.transaction : data.payment;

    return new RedirectInformation({
      status: parseEntity(data.status, Status),
      requestId: asInteger(data.requestId),
      request: parseEntity(data.request, RedirectRequest),
      payment: parseEntities(payment, Transaction),
      subscription: parseEntity(data.subscription, SubscriptionInformation),
    });
  }

  /**
   * The most recent transaction, or the most recent approved one.
   */
  lastTransaction(approved = false): Transaction | undefined {
    return this.payment.find((transaction) => !approved || transaction.isApproved());
  }

  lastApprovedTransaction(): Transaction | undefined {
    return this.lastTransaction(true);
  }

  /**
   * Authorization of the last approved transaction, empty when there is none.
   */
  get lastAuthorization(): string {
    return this.lastApprovedTransaction()?.authorization ?? '';
  }

  toJSON(): JsonObject {
    return compact({
      requestId: this.requestId,
      status: this.status.toJSON(),
      request: this.request?.toJSON(),
      payment: this.payment.map((transaction) => transaction.toJSON()),
      subscription: this.subscription?.toJSON(),
    });
  }
}
