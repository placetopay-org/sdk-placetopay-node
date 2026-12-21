import { AmountBase, type AmountBaseInit } from './entities/amount-base.js';
import { parseEntity } from './entities/entity.js';
import { TransactionAction } from './enums/transaction-action.js';
import { CancelSessionResponse } from './messages/checkout/cancel-session-response.js';
import { CollectRequest, type CollectRequestInit } from './messages/checkout/collect-request.js';
import { InstrumentInformation } from './messages/checkout/instrument-information.js';
import { InstrumentRequest, type InstrumentRequestInit } from './messages/checkout/instrument-request.js';
import { Notification } from './messages/checkout/notification.js';
import { RedirectInformation } from './messages/checkout/redirect-information.js';
import { RedirectRequest, type RedirectRequestInit } from './messages/checkout/redirect-request.js';
import { RedirectResponse } from './messages/checkout/redirect-response.js';
import { StatusResponse } from './messages/checkout/status-response.js';
import { TokenInformation } from './messages/checkout/token-information.js';
import { TransactionRequest, type TransactionRequestInit } from './messages/checkout/transaction-request.js';
import { ReverseResponse, TransactionResponse } from './messages/checkout/transaction-response.js';
import { Settings, type PlacetoPayOptions } from './settings.js';
import type { JsonObject } from './utils/object.js';
import { resolve } from './utils/resolve.js';
import { sendRequest } from './utils/send-request.js';

/**
 * Client of the Checkout API: payment sessions with redirection, collect and transaction actions.
 *
 * Every operation that calls the service returns a Promise. They reject with a PlacetoPayError when the data
 * is invalid, and with a PlacetoPayServiceError when the service can not be reached.
 */
export class PlacetoPay {
  readonly #settings: Settings;

  /**
   * @throws PlacetoPayError with invalid options
   */
  constructor(options: PlacetoPayOptions) {
    this.#settings = new Settings(options);
  }

  /**
   * Creates a payment, subscription or preauthorization (type checkin) session.
   */
  async request(request: RedirectRequest | RedirectRequestInit): Promise<RedirectResponse> {
    const redirectRequest = resolve(request, RedirectRequest, 'Wrong class request');

    return RedirectResponse.fromJSON(await this.#send('api/session', redirectRequest.toJSON()));
  }

  async query(requestId: number): Promise<RedirectInformation> {
    return RedirectInformation.fromJSON(await this.#send(`api/session/${requestId}`, {}));
  }

  async cancelSession(requestId: number): Promise<CancelSessionResponse> {
    return CancelSessionResponse.fromJSON(await this.#send(`api/session/${requestId}/cancel`, {}));
  }

  /**
   * Charges a token without the user, the payer is required.
   */
  async collect(request: CollectRequest | CollectRequestInit): Promise<RedirectInformation> {
    const collectRequest = resolve(request, CollectRequest, 'Wrong collect request');

    return RedirectInformation.fromJSON(await this.#send('api/collect', collectRequest.toJSON()));
  }

  /**
   * Reverses the transaction, without an amount the whole transaction is reversed.
   */
  async reverse(internalReference: number, amount?: AmountBase | AmountBaseInit): Promise<ReverseResponse> {
    const request = new TransactionRequest({
      internalReference,
      action: TransactionAction.REVERSE,
      amount: parseEntity(amount, AmountBase),
    });

    return ReverseResponse.fromJSON(await this.#send('api/transaction', request.toJSON()));
  }

  async transaction(request: TransactionRequest | TransactionRequestInit): Promise<TransactionResponse> {
    const transactionRequest = resolve(request, TransactionRequest, 'Wrong transaction request');

    return TransactionResponse.fromJSON(await this.#send('api/transaction', transactionRequest.toJSON()));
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
    const instrumentRequest = resolve(request, InstrumentRequest, 'Wrong instrument request');

    return StatusResponse.fromJSON(await this.#send('api/instrument/invalidate', instrumentRequest.toJSON()));
  }

  /**
   * Card type, requirements and credits available for a token.
   */
  async instrumentInformation(request: InstrumentRequest | InstrumentRequestInit): Promise<InstrumentInformation> {
    const instrumentRequest = resolve(request, InstrumentRequest, 'Wrong instrument request');

    return InstrumentInformation.fromJSON(
      await this.#sendGateway('api/gateway/information', instrumentRequest.toJSON()),
    );
  }

  /**
   * Franchise, last digits, bin, expiration and owner of a token.
   */
  async tokenInformation(request: InstrumentRequest | InstrumentRequestInit): Promise<TokenInformation> {
    const instrumentRequest = resolve(request, InstrumentRequest, 'Wrong instrument request');

    return TokenInformation.fromJSON(await this.#sendGateway('api/gateway/token', instrumentRequest.toJSON()));
  }

  /**
   * Reads the notification sent by PlacetoPay. Check notification.isValid() before trusting it.
   */
  readNotification(data: JsonObject): Notification {
    return Notification.fromJSON(data, this.#settings.tranKey);
  }

  /**
   * Checkout request, digested with the algorithm of the settings.
   */
  #send(endpoint: string, body: JsonObject): Promise<JsonObject> {
    return sendRequest(this.#settings, this.#settings.url(endpoint), body, this.#settings.algorithm);
  }

  /**
   * api/gateway/* request, always digested with sha256 (the default), the service rejects sha1 there.
   */
  #sendGateway(endpoint: string, body: JsonObject): Promise<JsonObject> {
    return sendRequest(this.#settings, this.#settings.url(endpoint), body);
  }
}
