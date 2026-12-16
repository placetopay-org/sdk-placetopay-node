import { Gateway, type JsonObject, type Logger } from '../../src/index.js';
import { merge, options } from '../helpers.js';

export const PAYER = {
  documentType: 'CLRUT',
  document: '11.111.111-1',
  name: 'Cassie',
  surname: 'Walsh',
  email: 'lance04@lockman.com',
};

export const CARD = { number: '4110 7600 0000 0081', expiration: '12/29', cvv: '123' };

/**
 * Gateway client pointing to the mocked service.
 */
export function gateway(overrides: JsonObject = {}): Gateway {
  return new Gateway(options({ baseUrl: 'https://gateway-test.placetopay.com', ...overrides }));
}

export function processRequest(overrides: JsonObject = {}): JsonObject {
  return merge(
    {
      payer: PAYER,
      instrument: { card: CARD },
      payment: {
        reference: 'ORDER_1',
        description: 'Testing direct payment',
        amount: { currency: 'CLP', total: 15000 },
      },
      ipAddress: '127.0.0.1',
      userAgent: 'Vitest',
    },
    overrides,
  );
}

export function tokenizeRequest(overrides: JsonObject = {}): JsonObject {
  return merge(
    {
      payer: PAYER,
      instrument: { card: CARD },
      subscription: { reference: 'CARD_1', description: 'Testing tokenization' },
      ipAddress: '127.0.0.1',
      userAgent: 'Vitest',
    },
    overrides,
  );
}

/**
 * Logger that keeps the records to check what was written.
 */
export function recordingLogger(): Logger & { records: [string, JsonObject | undefined][] } {
  const records: [string, JsonObject | undefined][] = [];

  return {
    records,
    debug: (message, context) => void records.push([message, context]),
    warn: (message, context) => void records.push([message, context]),
  };
}
