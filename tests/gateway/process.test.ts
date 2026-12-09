import { describe, expect, it } from 'vitest';
import { PlacetoPayError, TransactionInformation, type ProcessRequestInit } from '../../src/index.js';
import { sent } from '../helpers.js';
import { CARD, gateway, processRequest, recordingLogger } from './helpers.js';

const process = (overrides: Parameters<typeof processRequest>[0] = {}) =>
  gateway().process(processRequest(overrides) as ProcessRequestInit);

describe('Gateway.process()', () => {
  it('charges a card', async () => {
    const response = await process({
      instrument: { credit: { code: '1', type: '03', groupCode: 'X', installment: 3 } },
    });

    expect(response.isApproved()).toBe(true);
    expect(response).toMatchObject({
      internalReference: 455,
      reference: 'ORDER_1',
      authorization: '000000',
      lastDigits: '0008',
      installments: 3,
      refunded: false,
    });
    expect(response.amount?.total).toBe(15000);

    expect(sent().instrument.card).toEqual({ number: '4110760000000081', expiration: '12/29', cvv: '123' });
    expect(sent().instrument.credit.installment).toBe(3);
    expect(sent().payer.documentType).toBe('CLRUT');
    expect(sent()).not.toHaveProperty('action');
  });

  it('charges a token', async () => {
    const response = await process({
      instrument: {
        card: null,
        token: { token: 'cbdfb8e3304270a8ef107eeb19729f397a1fe1e045bf2e704e4f62c5242e91b6', cvv: '123' },
      },
    });

    expect(response.isApproved()).toBe(true);
    expect(sent().instrument).not.toHaveProperty('card');
    expect(sent().instrument.token.cvv).toBe('123');
  });

  it('reads a rejected payment', async () => {
    const response = await process({ payment: { reference: 'REJECTED' } });

    expect(response.isSuccessful()).toBe(true);
    expect(response.isApproved()).toBe(false);
    expect(response.isRejected()).toBe(true);
    expect(response.status.reason).toBe('05');
  });

  it('splits the payment with payment.dispersion', async () => {
    const response = await process({
      payment: {
        amount: { currency: 'CLP', total: 15000 },
        dispersion: [
          { agreement: 30, agreementType: 'MERCHANT', amount: { currency: 'CLP', total: 10000 } },
          { agreement: 31, agreementType: 'MERCHANT', amount: { currency: 'CLP', total: 5000 } },
        ],
      },
    });

    expect(sent().payment.dispersion).toHaveLength(2);
    expect(response.dispersion).toHaveLength(2);
    response.dispersion.forEach((item) => {
      expect(item).toBeInstanceOf(TransactionInformation);
    });

    const child = response.dispersionFor(31);
    expect(child?.isApproved()).toBe(true);
    expect(child?.amount?.total).toBe(5000);
    expect(child?.authorization).toBe('000001');
    expect(response.dispersionFor(99)).toBeUndefined();
  });

  it('charges each store of a mall with the installments queried', async () => {
    const mall = {
      payment: { reference: 'MALL_1', description: 'Mall', amount: { currency: 'CLP', total: 1500 } },
      dispersions: [
        {
          payment: { agreementType: 'MERCHANT', reference: 'STORE_A', amount: { currency: 'CLP', total: 500 } },
          instrument: { credit: { kind: 'ISSUER_UNKNOWN', installment: 5 } },
        },
        {
          payment: {
            agreement: 12,
            agreementType: 'MERCHANT',
            reference: 'STORE_B',
            amount: { currency: 'CLP', total: 1000 },
          },
          instrument: { credit: { kind: 'MERCHANT_WITHOUT_INTEREST', installment: 3 } },
        },
      ],
    };

    const interests = await gateway().interests({ instrument: { card: CARD }, ...mall });
    const response = await process({
      ...mall,
      dispersions: [
        { ...mall.dispersions[0], metadata: { interestQueryCode: interests.dispersionFor(null)?.interestQueryCode } },
        mall.dispersions[1],
      ],
    });

    expect(sent().payment).not.toHaveProperty('dispersion');
    expect(sent().dispersions[0].metadata).toEqual({ interestQueryCode: 'IQC-MAIN' });
    expect(sent().dispersions[1].instrument).toEqual({ credit: { installment: 3, kind: 'MERCHANT_WITHOUT_INTEREST' } });
    expect(sent().dispersions[1]).not.toHaveProperty('metadata');
    expect(response.isApproved()).toBe(true);
    expect(response.dispersionFor(undefined)?.reference).toBe('STORE_A');
    expect(response.dispersionFor(12)?.reference).toBe('STORE_B');
    expect(response.dispersionFor(12)?.additional.installments).toBe(3);
  });

  it.each([
    ['without payer', { payer: null }, 'The payer is required to process'],
    ['without payment', { payment: null }, 'The payment is required to process'],
    ['without card or token', { instrument: { pin: '1234' } }, 'The instrument card number or token is required'],
    ['with an unknown action', { action: 'checkout' }, 'The only action allowed to process is checkin'],
    [
      'with both dispersion formats',
      {
        payment: {
          dispersion: [{ agreement: 31, agreementType: 'MERCHANT', amount: { currency: 'CLP', total: 15000 } }],
        },
        dispersions: [
          { payment: { agreementType: 'MERCHANT', reference: 'STORE_A', amount: { currency: 'CLP', total: 15000 } } },
        ],
      },
      'Send the dispersion on dispersions or on payment.dispersion, not on both',
    ],
  ])('validates the request %s', async (_name, overrides, message) => {
    const request = Object.fromEntries(
      Object.entries({ ...processRequest(), ...overrides }).filter(([, value]) => value !== null),
    );

    await expect(gateway().process(request as ProcessRequestInit)).rejects.toThrow(new PlacetoPayError(message));
  });

  it('does not log the sensitive card data', async () => {
    const logger = recordingLogger();

    await gateway({ logger }).process(
      processRequest({ instrument: { otp: '987654', pin: '1234' } }) as ProcessRequestInit,
    );

    const logged = JSON.stringify(logger.records);
    expect(logged).not.toContain('4110760000000081');
    expect(logged).not.toContain('"123"');
    expect(logged).not.toContain('987654');
    expect(logger.records[0][1]?.instrument).toMatchObject({
      card: { number: '****0081', cvv: '***', expiration: '12/29' },
      otp: '***',
      pin: '***',
    });

    // The request sent to the service keeps the real data
    expect(sent().instrument.card.number).toBe('4110760000000081');
  });
});
