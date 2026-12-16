import { describe, expect, it } from 'vitest';
import { AmountBase, ReverseResponse, StatusType } from '../../src/index.js';
import { placetopay, sent } from '../helpers.js';

describe('PlacetoPay.reverse()', () => {
  it('reverses a transaction', async () => {
    const response = await placetopay().reverse(1519097768);

    expect(response.toJSON()).toEqual({
      status: { status: 'APPROVED', reason: '00', message: 'Aprobada', date: '2021-09-14T21:20:06-05:00' },
      payment: {
        status: { status: 'APPROVED', reason: '00', message: 'Aprobada', date: '2021-09-14T21:20:06-05:00' },
        internalReference: 1519102359,
        paymentMethod: 'master',
        paymentMethodName: 'Master',
        issuerName: 'Banco del Pacifico, S.A.',
        // The totals sent as strings ('2009000.00') are numbers
        amount: { from: { currency: 'COP', total: 2009000 }, to: { currency: 'COP', total: 2009000 }, factor: 1 },
        authorization: '000000',
        reference: '800166551',
        receipt: '72406',
        franchise: 'RM_MC',
        refunded: false,
      },
    });
  });

  it('reads an error', async () => {
    const response = await placetopay().reverse(0);

    expect(response.isSuccessful()).toBe(false);
    expect(response.status.type).toBe(StatusType.FAILED);
    expect(response.payment).toBeUndefined();
  });

  it('reverses the whole transaction without an amount', async () => {
    await placetopay().reverse(1519097768);

    expect(sent()).toEqual({ internalReference: 1519097768, action: 'reverse' });
  });

  it('reverses part of the transaction', async () => {
    const response = await placetopay().reverse(1519097768, { currency: 'COP', total: 3000 });

    expect(sent()).toEqual({
      internalReference: 1519097768,
      action: 'reverse',
      amount: { currency: 'COP', total: 3000 },
    });
    expect(response).toBeInstanceOf(ReverseResponse);
    expect(response.isApproved()).toBe(true);
  });

  it('accepts the amount as an entity', async () => {
    await placetopay().reverse(1519097768, new AmountBase({ currency: 'USD', total: 12.5 }));

    expect(sent().amount).toEqual({ currency: 'USD', total: 12.5 });
  });
});
