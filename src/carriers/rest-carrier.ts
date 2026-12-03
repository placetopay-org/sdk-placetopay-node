import type { AmountBase } from '../entities/amount-base.js';
import { TransactionAction } from '../enums/transaction-action.js';
import { CancelSessionResponse } from '../messages/checkout/cancel-session-response.js';
import type { CollectRequest } from '../messages/checkout/collect-request.js';
import { InstrumentInformation } from '../messages/checkout/instrument-information.js';
import type { InstrumentRequest } from '../messages/checkout/instrument-request.js';
import { RedirectInformation } from '../messages/checkout/redirect-information.js';
import type { RedirectRequest } from '../messages/checkout/redirect-request.js';
import { RedirectResponse } from '../messages/checkout/redirect-response.js';
import { StatusResponse } from '../messages/checkout/status-response.js';
import { TokenInformation } from '../messages/checkout/token-information.js';
import { TransactionRequest } from '../messages/checkout/transaction-request.js';
import { ReverseResponse, TransactionResponse } from '../messages/checkout/transaction-response.js';
import type { Settings } from '../settings.js';
import type { JsonObject } from '../utils/object.js';
import type { Carrier } from './carrier.js';
import { sendRequest } from './send-request.js';

/**
 * REST carrier of the Checkout API. The Checkout operations digest with the algorithm of the settings,
 * the api/gateway/* ones always with sha256 (the default).
 */
export class RestCarrier implements Carrier {
  constructor(private readonly settings: Settings) {}

  async request(redirectRequest: RedirectRequest): Promise<RedirectResponse> {
    return RedirectResponse.fromJSON(await this.send('api/session', redirectRequest.toJSON()));
  }

  async query(requestId: number): Promise<RedirectInformation> {
    return RedirectInformation.fromJSON(await this.send(`api/session/${requestId}`, {}));
  }

  async cancelSession(requestId: number): Promise<CancelSessionResponse> {
    return CancelSessionResponse.fromJSON(await this.send(`api/session/${requestId}/cancel`, {}));
  }

  async collect(collectRequest: CollectRequest): Promise<RedirectInformation> {
    return RedirectInformation.fromJSON(await this.send('api/collect', collectRequest.toJSON()));
  }

  async reverse(internalReference: number, amount?: AmountBase): Promise<ReverseResponse> {
    const request = new TransactionRequest({ internalReference, action: TransactionAction.REVERSE, amount });

    return ReverseResponse.fromJSON(await this.send('api/transaction', request.toJSON()));
  }

  async transaction(transactionRequest: TransactionRequest): Promise<TransactionResponse> {
    return TransactionResponse.fromJSON(await this.send('api/transaction', transactionRequest.toJSON()));
  }

  async invalidateToken(instrumentRequest: InstrumentRequest): Promise<StatusResponse> {
    return StatusResponse.fromJSON(await this.send('api/instrument/invalidate', instrumentRequest.toJSON()));
  }

  async instrumentInformation(instrumentRequest: InstrumentRequest): Promise<InstrumentInformation> {
    return InstrumentInformation.fromJSON(
      await sendRequest(this.settings, this.settings.url('api/gateway/information'), instrumentRequest.toJSON()),
    );
  }

  async tokenInformation(instrumentRequest: InstrumentRequest): Promise<TokenInformation> {
    return TokenInformation.fromJSON(
      await sendRequest(this.settings, this.settings.url('api/gateway/token'), instrumentRequest.toJSON()),
    );
  }

  /**
   * Checkout request, digested with the algorithm of the settings.
   */
  private send(endpoint: string, body: JsonObject): Promise<JsonObject> {
    return sendRequest(this.settings, this.settings.url(endpoint), body, this.settings.algorithm);
  }
}
