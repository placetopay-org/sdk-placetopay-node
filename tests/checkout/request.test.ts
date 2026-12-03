import { describe, expect, it } from 'vitest';
import {
  PaymentModifier,
  PlacetoPayError,
  PlacetoPayServiceError,
  RedirectRequest,
  StatusType,
} from '../../src/index.js';
import { baseRequest, placetopay, sent } from '../helpers.js';
import { RestCarrierMock } from '../mocks/rest-carrier-mock.js';

describe('PlacetoPay.request()', () => {
  it('sends the headers given', async () => {
    await placetopay({ headers: { 'X-TEST-HEADER': 'SOME_VALUE' } }).request(baseRequest());

    expect(RestCarrierMock.instance().headers['x-test-header']).toBe('SOME_VALUE');
  });

  it('rejects anything but a request or its object', async () => {
    class NotARequest {
      readonly kind = 'other';
    }

    await expect(placetopay().request(new NotARequest() as never)).rejects.toThrow(
      new PlacetoPayError('Wrong class request'),
    );
  });

  it('creates a basic session', async () => {
    const response = await placetopay().request(baseRequest());

    expect(response.status.type).toBe(StatusType.OK);
    expect(response.status.isSuccessful()).toBe(true);
    expect(response.requestId).toBe(120000);
    expect(response.toJSON().requestId).toBe(120000);
    expect(response.processUrl).toMatch(/^https:\/\/checkout-test\.placetopay\.com\/session\/120000\//);
  });

  it('accepts a RedirectRequest', async () => {
    const response = await placetopay().request(new RedirectRequest(baseRequest()));

    expect(response.requestId).toBe(120000);
  });

  it('rejects with a service error when the service can not be reached', async () => {
    await expect(placetopay().request(baseRequest({ payment: { reference: 'MAKE_EXCEPTION' } }))).rejects.toThrow(
      PlacetoPayServiceError,
    );
  });

  it('creates a subscription session', async () => {
    const response = await placetopay().request(
      baseRequest({
        payment: null,
        subscription: {
          reference: 'SOME_REFERENCE',
          description: 'Testing subscription',
          fields: [{ keyword: 'no_empty', value: 'no_empty_value', displayOn: 'none' }],
        },
      }),
    );

    expect(response.status.isSuccessful()).toBe(true);
    expect(sent().subscription.reference).toBe('SOME_REFERENCE');
    expect(sent()).not.toHaveProperty('payment');
  });

  it('sends the payment modifiers', async () => {
    const response = await placetopay().request(
      baseRequest({
        payment: {
          modifiers: [{ type: PaymentModifier.TYPE_FEDERAL_GOVERNMENT, code: 17934, additional: { invoice: '12545' } }],
        },
      }),
    );

    expect(response.status.isSuccessful()).toBe(true);
    expect(sent().payment.modifiers).toEqual([
      { type: 'FEDERAL_GOVERNMENT', code: '17934', additional: { invoice: '12545' } },
    ]);
  });
});
