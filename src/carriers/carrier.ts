import type { AmountBase } from '../entities/amount-base.js';
import type { CancelSessionResponse } from '../messages/checkout/cancel-session-response.js';
import type { CollectRequest } from '../messages/checkout/collect-request.js';
import type { InstrumentInformation } from '../messages/checkout/instrument-information.js';
import type { InstrumentRequest } from '../messages/checkout/instrument-request.js';
import type { RedirectInformation } from '../messages/checkout/redirect-information.js';
import type { RedirectRequest } from '../messages/checkout/redirect-request.js';
import type { RedirectResponse } from '../messages/checkout/redirect-response.js';
import type { StatusResponse } from '../messages/checkout/status-response.js';
import type { TokenInformation } from '../messages/checkout/token-information.js';
import type { TransactionRequest } from '../messages/checkout/transaction-request.js';
import type { ReverseResponse, TransactionResponse } from '../messages/checkout/transaction-response.js';

/**
 * Operations of the Checkout API, implemented by RestCarrier.
 */
export interface Carrier {
  request(redirectRequest: RedirectRequest): Promise<RedirectResponse>;
  query(requestId: number): Promise<RedirectInformation>;
  cancelSession(requestId: number): Promise<CancelSessionResponse>;
  collect(collectRequest: CollectRequest): Promise<RedirectInformation>;
  reverse(internalReference: number, amount?: AmountBase): Promise<ReverseResponse>;
  transaction(transactionRequest: TransactionRequest): Promise<TransactionResponse>;
  invalidateToken(instrumentRequest: InstrumentRequest): Promise<StatusResponse>;
  instrumentInformation(instrumentRequest: InstrumentRequest): Promise<InstrumentInformation>;
  tokenInformation(instrumentRequest: InstrumentRequest): Promise<TokenInformation>;
}
