import type { Carrier } from './carriers/carrier.js';
import { RestCarrier } from './carriers/rest-carrier.js';
import { AmountBase, type AmountBaseInit } from './entities/amount-base.js';
import { parseEntity, type FromJSON } from './entities/entity.js';
import { TransactionAction } from './enums/transaction-action.js';
import { PlacetoPayError } from './errors/placetopay-error.js';
import type { CancelSessionResponse } from './messages/checkout/cancel-session-response.js';
import { CollectRequest, type CollectRequestInit } from './messages/checkout/collect-request.js';
import type { InstrumentInformation } from './messages/checkout/instrument-information.js';
import { InstrumentRequest, type InstrumentRequestInit } from './messages/checkout/instrument-request.js';
import { Notification } from './messages/checkout/notification.js';
import type { RedirectInformation } from './messages/checkout/redirect-information.js';
import { RedirectRequest, type RedirectRequestInit } from './messages/checkout/redirect-request.js';
import type { RedirectResponse } from './messages/checkout/redirect-response.js';
import type { StatusResponse } from './messages/checkout/status-response.js';
import type { TokenInformation } from './messages/checkout/token-information.js';
import { TransactionRequest, type TransactionRequestInit } from './messages/checkout/transaction-request.js';
import type { ReverseResponse, TransactionResponse } from './messages/checkout/transaction-response.js';
import { Settings, type PlacetoPayOptions } from './settings.js';
import { isPlainObject, type JsonObject } from './utils/object.js';

/**
 * Client of the Checkout API: payment sessions with redirection, collect and transaction actions.
 *
 * Every operation that calls the service returns a Promise. They reject with a PlacetoPayError when the data
 * is invalid, and with a PlacetoPayServiceError when the service can not be reached.
 */
export class PlacetoPay {
  readonly #settings: Settings;
  readonly #carrier: Carrier;

  /**
   * @throws PlacetoPayError with invalid options
   */
  constructor(options: PlacetoPayOptions) {
    this.#settings = new Settings(options);
    this.#carrier = new RestCarrier(this.#settings);
  }

  /**
   * Creates a payment, subscription or preauthorization (type checkin) session.
   */
  async request(request: RedirectRequest | RedirectRequestInit): Promise<RedirectResponse> {
    return this.#carrier.request(resolve(request, RedirectRequest, 'Wrong class request'));
  }

  async query(requestId: number): Promise<RedirectInformation> {
    return this.#carrier.query(requestId);
  }

  async cancelSession(requestId: number): Promise<CancelSessionResponse> {
    return this.#carrier.cancelSession(requestId);
  }

  /**
   * Charges a token without the user, the payer is required.
   */
  async collect(request: CollectRequest | CollectRequestInit): Promise<RedirectInformation> {
    return this.#carrier.collect(resolve(request, CollectRequest, 'Wrong collect request'));
  }

  /**
   * Reverses the transaction, without an amount the whole transaction is reversed.
   */
  async reverse(internalReference: number, amount?: AmountBase | AmountBaseInit): Promise<ReverseResponse> {
    return this.#carrier.reverse(internalReference, parseEntity(amount, AmountBase));
  }

  async transaction(request: TransactionRequest | TransactionRequestInit): Promise<TransactionResponse> {
    return this.#carrier.transaction(resolve(request, TransactionRequest, 'Wrong transaction request'));
  }

  /**
   * Captures a preauthorization, a total of 0 releases the held funds.
   */
  async checkout(internalReference: number, amount?: AmountBase | AmountBaseInit): Promise<TransactionResponse> {
    return this.transaction({ internalReference, action: TransactionAction.CHECKOUT, amount });
  }

  async reauthorize(internalReference: number, amount: AmountBase | AmountBaseInit): Promise<TransactionResponse> {
    return this.transaction({ internalReference, action: TransactionAction.REAUTHORIZATION, amount });
  }

  async confirm(internalReference: number): Promise<TransactionResponse> {
    return this.transaction({ internalReference, action: TransactionAction.CONFIRM });
  }

  async cancelTransaction(internalReference: number): Promise<TransactionResponse> {
    return this.transaction({ internalReference, action: TransactionAction.CANCEL });
  }

  async invalidateToken(request: InstrumentRequest | InstrumentRequestInit): Promise<StatusResponse> {
    return this.#carrier.invalidateToken(resolve(request, InstrumentRequest, 'Wrong instrument request'));
  }

  /**
   * Card type, requirements and credits available for a token.
   */
  async instrumentInformation(request: InstrumentRequest | InstrumentRequestInit): Promise<InstrumentInformation> {
    return this.#carrier.instrumentInformation(resolve(request, InstrumentRequest, 'Wrong instrument request'));
  }

  /**
   * Franchise, last digits, bin, expiration and owner of a token.
   */
  async tokenInformation(request: InstrumentRequest | InstrumentRequestInit): Promise<TokenInformation> {
    return this.#carrier.tokenInformation(resolve(request, InstrumentRequest, 'Wrong instrument request'));
  }

  /**
   * Reads the notification sent by PlacetoPay. Check notification.isValid() before trusting it.
   */
  readNotification(data: JsonObject): Notification {
    return Notification.fromJSON(data, this.#settings.tranKey);
  }
}

/**
 * The message itself, or parsed from an object with fromJSON() (which converts the types, as the PHP fromArray()).
 * Anything else is rejected.
 */
function resolve<T>(value: unknown, message: FromJSON<T>, error: string): T {
  if (value instanceof message) {
    return value;
  }

  if (isPlainObject(value)) {
    return message.fromJSON(value);
  }

  throw new PlacetoPayError(error);
}
