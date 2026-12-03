import { describe, expect, it } from 'vitest';
import { Amount, AmountDetail, TaxDetail } from '../../src/index.js';

describe('Amount', () => {
  it('works with taxes', () => {
    const taxes = [
      { kind: 'valueAddedTax', amount: 100, base: 10 },
      { kind: 'exciseDuty', amount: 200, base: 20 },
      { kind: 'ice', amount: 300, base: 30 },
      { kind: 'airportTax', amount: 400, base: 40 },
      { kind: 'stateTax', amount: 500, base: 50 },
      { kind: 'municipalTax', amount: 600, base: 60 },
      { kind: 'reducedStateTax', amount: 700, base: 70 },
    ];
    const amount = Amount.fromJSON({ taxes });

    expect(amount.taxes).toHaveLength(7);
    taxes.forEach((tax, i) => {
      expect(amount.taxes[i]).toBeInstanceOf(TaxDetail);
      expect(amount.taxes[i]).toMatchObject(tax);
    });
  });

  it('works with details', () => {
    const details = [
      { kind: 'discount', amount: 10 },
      { kind: 'additional', amount: 20 },
      { kind: 'vatDevolutionBase', amount: 30 },
      { kind: 'shipping', amount: 40 },
      { kind: 'handlingFee', amount: 50 },
      { kind: 'insurance', amount: 60 },
      { kind: 'giftWrap', amount: 70 },
      { kind: 'subtotal', amount: 80 },
      { kind: 'fee', amount: 90 },
      { kind: 'tip', amount: 100 },
      { kind: 'airline', amount: 110 },
      { kind: 'interest', amount: 120 },
    ];
    const amount = Amount.fromJSON({ details });

    expect(amount.details).toHaveLength(12);
    details.forEach((detail, i) => {
      expect(amount.details[i]).toBeInstanceOf(AmountDetail);
      expect(amount.details[i]).toMatchObject(detail);
    });
    expect(amount.detail('shipping')).toBe(40);
    expect(amount.detail('unknown')).toBeUndefined();
  });

  it('accepts tax detail instances and objects', () => {
    const amount = new Amount({
      currency: 'COP',
      total: 1190,
      taxes: [new TaxDetail({ kind: 'valueAddedTax', amount: 190 }), { kind: 'ice', amount: 10 }],
    });

    expect(amount.taxes).toHaveLength(2);
    amount.taxes.forEach((tax) => {
      expect(tax).toBeInstanceOf(TaxDetail);
    });
    expect(amount.taxes[0].amount).toBe(190);
  });

  it('reads the totals sent as strings', () => {
    const amount = Amount.fromJSON({
      currency: 'COP',
      total: '1000000.00',
      taxes: [{ kind: 'valueAddedTax', amount: '190.5' }],
    });

    expect(amount.total).toBe(1000000);
    expect(amount.taxes[0].amount).toBe(190.5);
    expect(amount.toJSON()).toEqual({
      taxes: [{ kind: 'valueAddedTax', amount: 190.5 }],
      currency: 'COP',
      total: 1000000,
    });
  });

  it('serializes with JSON.stringify', () => {
    expect(JSON.parse(JSON.stringify(new Amount({ currency: 'USD', total: 10 })))).toEqual({
      currency: 'USD',
      total: 10,
    });
  });
});
