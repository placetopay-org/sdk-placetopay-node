import { describe, expect, it } from 'vitest';
import { PlacetoPayError, type InformationRequestInit } from '../../src/index.js';
import { sent } from '../helpers.js';
import { gateway } from './helpers.js';

const DISPERSIONS = [
  { payment: { agreementType: 'MERCHANT', reference: 'MALL_1-1', amount: { currency: 'CLP', total: 500 } } },
  {
    payment: {
      agreement: 12,
      agreementType: 'MERCHANT',
      reference: 'MALL_1-2',
      amount: { currency: 'CLP', total: 1000 },
    },
  },
];

const CARD = { number: '4110760000000081' };

describe('Gateway information and interests', () => {
  it('obtains the information of a card', async () => {
    const response = await gateway().information({ instrument: { card: CARD } });

    expect(sent().instrument).toEqual({ card: CARD });
    expect(response.cardType).toBe('C');
    expect(response.credits[0].installments).toEqual([1, 2, 3, 6, 12]);
  });

  it('calculates the interests', async () => {
    const response = await gateway().interests({
      instrument: { card: CARD, credit: { code: '1', type: '03', groupCode: 'X', installment: 3 } },
      payment: { reference: 'ORDER_1', amount: { currency: 'CLP', total: 15000 } },
    });

    expect(response).toMatchObject({
      provider: 'PAYSTUDIO',
      installment: 5000,
      total: 15000,
      interestQueryCode: 'IQC-123',
    });
  });

  it('requires the payment to calculate the interests', async () => {
    await expect(gateway().interests({ instrument: { card: CARD } })).rejects.toThrow(
      new PlacetoPayError('The payment is required to calculate the interests'),
    );
  });

  it('obtains the credits of each agreement of a dispersion', async () => {
    const response = await gateway().information({
      instrument: { card: CARD },
      payment: { reference: 'MALL_1', amount: { currency: 'CLP', total: 1500 } },
      dispersions: DISPERSIONS,
    });

    expect(sent().dispersions).toEqual(DISPERSIONS);
    expect(response.dispersions).toHaveLength(2);
    expect(response.dispersions[0].agreement).toBeUndefined();
    expect(response.dispersions[1].agreement).toBe(12);
    expect(response.dispersions[1].reference).toBe('MALL_1-2');
    expect(response.dispersions[1].credits[0].kind).toBe('MERCHANT_WITHOUT_INTEREST');
    expect(response.dispersions[1].credits[1].installments).toEqual([5]);
  });

  it('calculates the interests of each agreement of a dispersion', async () => {
    const response = await gateway().interests({
      instrument: { card: CARD },
      payment: { reference: 'MALL_1', amount: { currency: 'CLP', total: 1500 } },
      dispersions: [
        { ...DISPERSIONS[0], credit: { kind: 'ISSUER_UNKNOWN', installment: 5 } },
        { ...DISPERSIONS[1], credit: { kind: 'MERCHANT_WITHOUT_INTEREST', installment: 3 } },
      ],
    });

    expect(sent().dispersions[0].instrument).toEqual({ credit: { installment: 5, kind: 'ISSUER_UNKNOWN' } });
    expect(response.isSuccessful()).toBe(true);
    expect(response.dispersions).toHaveLength(2);
    expect(response.dispersionFor(null)).toMatchObject({ installment: 100, interestQueryCode: 'IQC-MAIN' });
    expect(response.dispersionFor(12)).toMatchObject({ installment: 333.33, total: 1000, reference: 'MALL_1-2' });
    expect(response.dispersionFor(99)).toBeUndefined();
    expect(response.toJSON()).not.toHaveProperty('values');
  });

  it('applies the credit of the parent to the agreements without one', async () => {
    const response = await gateway().interests({
      instrument: { card: CARD, credit: { kind: 'ISSUER_UNKNOWN', installment: 5 } },
      payment: { reference: 'MALL_1', amount: { currency: 'CLP', total: 1500 } },
      dispersions: DISPERSIONS,
    });

    expect(sent().dispersions[1]).not.toHaveProperty('instrument');
    expect(response.dispersionFor(12)?.installment).toBe(200);
  });

  it('requires the payment data of each dispersion', async () => {
    const request = {
      instrument: { card: CARD },
      dispersions: [{ payment: { agreement: 12, amount: { currency: 'CLP', total: 1000 } } }],
    } as InformationRequestInit;

    await expect(gateway().information(request)).rejects.toThrow(
      'Each dispersion requires the agreementType, the reference and the amount of its payment',
    );
  });
});
