import { GatewayCarrier } from './carriers/gateway-carrier.js';
import { AmountBase, type AmountBaseInit } from './entities/amount-base.js';
import { parseEntity } from './entities/entity.js';
import { GatewayAction } from './enums/gateway-action.js';
import { PlacetoPayError } from './errors/placetopay-error.js';
import type { InstrumentInformation } from './messages/checkout/instrument-information.js';
import { InstrumentRequest, type InstrumentRequestInit } from './messages/checkout/instrument-request.js';
import type { StatusResponse } from './messages/checkout/status-response.js';
import {
  GatewayTransactionRequest,
  type GatewayTransactionRequestInit,
} from './messages/gateway/gateway-transaction-request.js';
import { InformationRequest, type InformationRequestInit } from './messages/gateway/information-request.js';
import type { InterestsResponse } from './messages/gateway/interests-response.js';
import { ProcessRequest, type ProcessRequestInit } from './messages/gateway/process-request.js';
import type { SearchResponse } from './messages/gateway/search-response.js';
import { TokenizeRequest, type TokenizeRequestInit } from './messages/gateway/tokenize-request.js';
import type { TokenizeResponse } from './messages/gateway/tokenize-response.js';
import type { TransactionInformation } from './messages/gateway/transaction-information.js';
import { Settings, type PlacetoPayOptions } from './settings.js';
import { resolve } from './utils/resolve.js';

/**
 * The same options of PlacetoPay, with the baseUrl of the Gateway and the credentials of a site enabled for it.
 */
export type GatewayOptions = PlacetoPayOptions;

export interface TransactionActionOptions {
  amount?: AmountBase | AmountBaseInit;
  /**
   * Authorization of the original transaction, the service may require it to match.
   */
  authorization?: string;
}

/**
 * Client of the Gateway API: direct card or token payments without redirection. Its requests are always digested
 * with sha256, and sending card data requires the merchant to be PCI DSS compliant.
 *
 * Every operation returns a Promise. They reject with a PlacetoPayError when the data is invalid, and with a
 * PlacetoPayServiceError when the service can not be reached.
 */
export class Gateway {
  readonly #carrier: GatewayCarrier;

  /**
   * @throws PlacetoPayError with invalid options
   */
  constructor(options: GatewayOptions) {
    this.#carrier = new GatewayCarrier(new Settings(options));
  }

  /**
   * Card type, credits and installments available for a card number or a token, and for each agreement of the
   * dispersions given.
   */
  async information(request: InformationRequest | InformationRequestInit): Promise<InstrumentInformation> {
    return this.#carrier.information(resolve(request, InformationRequest, 'Wrong information request'));
  }

  /**
   * Installment value and interests for the credit and amount chosen, and for each agreement of the dispersions.
   */
  async interests(request: InformationRequest | InformationRequestInit): Promise<InterestsResponse> {
    const information = resolve(request, InformationRequest, 'Wrong information request');

    if (!information.payment) {
      throw new PlacetoPayError('The payment is required to calculate the interests');
    }

    return this.#carrier.interests(information);
  }

  /**
   * Charges the card or token, with action checkin the funds are only held.
   */
  async process(request: ProcessRequest | ProcessRequestInit): Promise<TransactionInformation> {
    return this.#carrier.process(resolve(request, ProcessRequest, 'Wrong process request'));
  }

  /**
   * Stores the card and returns a token to charge it later with process(), without charging it now.
   */
  async tokenize(request: TokenizeRequest | TokenizeRequestInit): Promise<TokenizeResponse> {
    return this.#carrier.tokenize(resolve(request, TokenizeRequest, 'Wrong tokenize request'));
  }

  /**
   * Deletes the token (or subtoken) so it can no longer be used, the status is FAILED when it does not exist.
   */
  async invalidateToken(request: InstrumentRequest | InstrumentRequestInit): Promise<StatusResponse> {
    return this.#carrier.invalidateToken(resolve(request, InstrumentRequest, 'Wrong instrument request'));
  }

  async query(internalReference: number): Promise<TransactionInformation> {
    return this.#carrier.query(internalReference);
  }

  /**
   * Finds the transactions by the merchant reference and amount, useful when the internalReference was lost.
   */
  async search(reference: string, amount: AmountBase | AmountBaseInit): Promise<SearchResponse> {
    return this.#carrier.search(reference, parseEntity(amount, AmountBase) ?? new AmountBase());
  }

  async transaction(
    request: GatewayTransactionRequest | GatewayTransactionRequestInit,
  ): Promise<TransactionInformation> {
    return this.#carrier.transaction(resolve(request, GatewayTransactionRequest, 'Wrong transaction request'));
  }

  /**
   * Reverses the transaction the same day it was made.
   */
  async reverse(
    internalReference: number,
    options: Pick<TransactionActionOptions, 'authorization'> = {},
  ): Promise<TransactionInformation> {
    return this.action(internalReference, GatewayAction.REVERSE, options);
  }

  /**
   * Refunds the transaction, without an amount the whole transaction is refunded.
   */
  async refund(internalReference: number, options: TransactionActionOptions = {}): Promise<TransactionInformation> {
    return this.action(internalReference, GatewayAction.REFUND, options);
  }

  /**
   * Captures a checkin, a total of 0 releases the held funds.
   */
  async checkout(internalReference: number, options: TransactionActionOptions = {}): Promise<TransactionInformation> {
    return this.action(internalReference, GatewayAction.CHECKOUT, options);
  }

  /**
   * Changes the amount held by a checkin.
   */
  async reauthorize(
    internalReference: number,
    options: TransactionActionOptions & Required<Pick<TransactionActionOptions, 'amount'>>,
  ): Promise<TransactionInformation> {
    return this.action(internalReference, GatewayAction.REAUTHORIZATION, options);
  }

  async confirm(internalReference: number): Promise<TransactionInformation> {
    return this.action(internalReference, GatewayAction.CONFIRM);
  }

  async cancel(internalReference: number): Promise<TransactionInformation> {
    return this.action(internalReference, GatewayAction.CANCEL);
  }

  private action(
    internalReference: number,
    action: GatewayAction,
    options: TransactionActionOptions = {},
  ): Promise<TransactionInformation> {
    return this.transaction({
      internalReference,
      action,
      amount: options.amount,
      authorization: options.authorization,
    });
  }
}
