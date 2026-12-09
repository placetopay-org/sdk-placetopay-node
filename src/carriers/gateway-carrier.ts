import type { AmountBase } from '../entities/amount-base.js';
import { InstrumentInformation } from '../messages/checkout/instrument-information.js';
import type { InstrumentRequest } from '../messages/checkout/instrument-request.js';
import { StatusResponse } from '../messages/checkout/status-response.js';
import type { GatewayTransactionRequest } from '../messages/gateway/gateway-transaction-request.js';
import type { InformationRequest } from '../messages/gateway/information-request.js';
import { InterestsResponse } from '../messages/gateway/interests-response.js';
import type { ProcessRequest } from '../messages/gateway/process-request.js';
import { SearchResponse } from '../messages/gateway/search-response.js';
import type { TokenizeRequest } from '../messages/gateway/tokenize-request.js';
import { TokenizeResponse } from '../messages/gateway/tokenize-response.js';
import { TransactionInformation } from '../messages/gateway/transaction-information.js';
import type { Settings } from '../settings.js';
import type { JsonObject } from '../utils/object.js';
import { sendRequest } from './send-request.js';

/**
 * REST carrier of the Gateway API, it always digests the tranKey with sha256 (the default).
 */
export class GatewayCarrier {
  constructor(private readonly settings: Settings) {}

  async information(request: InformationRequest): Promise<InstrumentInformation> {
    return InstrumentInformation.fromJSON(await this.send('gateway/information', request.toJSON()));
  }

  async interests(request: InformationRequest): Promise<InterestsResponse> {
    return InterestsResponse.fromJSON(await this.send('gateway/interests', request.toJSON()));
  }

  async process(request: ProcessRequest): Promise<TransactionInformation> {
    return TransactionInformation.fromJSON(await this.send('gateway/process', request.toJSON()));
  }

  async query(internalReference: number): Promise<TransactionInformation> {
    return TransactionInformation.fromJSON(await this.send('gateway/query', { internalReference }));
  }

  async search(reference: string, amount: AmountBase): Promise<SearchResponse> {
    return SearchResponse.fromJSON(await this.send('gateway/search', { reference, amount: amount.toJSON() }));
  }

  async transaction(request: GatewayTransactionRequest): Promise<TransactionInformation> {
    return TransactionInformation.fromJSON(await this.send('gateway/transaction', request.toJSON()));
  }

  async tokenize(request: TokenizeRequest): Promise<TokenizeResponse> {
    return TokenizeResponse.fromJSON(await this.send('gateway/tokenize', request.toJSON()));
  }

  async invalidateToken(request: InstrumentRequest): Promise<StatusResponse> {
    return StatusResponse.fromJSON(await this.send('gateway/invalidate', request.toJSON()));
  }

  private send(endpoint: string, body: JsonObject): Promise<JsonObject> {
    return sendRequest(this.settings, this.settings.url(endpoint), body);
  }
}
