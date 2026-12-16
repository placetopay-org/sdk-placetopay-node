import { describe, expect, it } from 'vitest';
import { Credit, CreditOption } from '../../src/index.js';

describe('Credit', () => {
  it('handles a credit without all its data', () => {
    const credit = Credit.fromJSON({ installment: 3 });

    expect(credit.code).toBeUndefined();
    expect(credit.toJSON()).toEqual({ installment: 3 });
  });

  it('charges a single installment by default', () => {
    expect(Credit.fromJSON({ code: '1', type: '02', groupCode: 'C' }).installment).toBe(1);
  });

  it('creates a single installment credit', () => {
    expect(Credit.oneInstallment().toJSON()).toEqual({ installment: 1 });
    expect(Credit.oneInstallment({ code: '1', type: '02', groupCode: 'C' }).toJSON()).toEqual({
      code: '1',
      type: '02',
      groupCode: 'C',
      installment: 1,
    });
  });

  it('sends the kind of the credit', () => {
    const credit = Credit.fromJSON({ kind: 'MERCHANT_WITHOUT_INTEREST', installment: 3 });

    expect(credit.kind).toBe('MERCHANT_WITHOUT_INTEREST');
    expect(credit.toJSON()).toEqual({ installment: 3, kind: 'MERCHANT_WITHOUT_INTEREST' });
  });
});

describe('CreditOption', () => {
  it('reads the options identified by kind', () => {
    const option = CreditOption.fromJSON({
      installment: 3,
      description: 'Sin interés',
      kind: 'MERCHANT_WITHOUT_INTEREST',
    });

    expect(option.installments).toEqual([3]);
    expect(option.kind).toBe('MERCHANT_WITHOUT_INTEREST');
    expect(option.toCredit(3).toJSON()).toEqual({ installment: 3, kind: 'MERCHANT_WITHOUT_INTEREST' });
  });

  it('keeps the options with codes', () => {
    const option = CreditOption.fromJSON({ code: '1', type: '02', groupCode: 'C', installments: ['1', '3'] });

    expect(option.installments).toEqual([1, 3]);
    expect(option.toCredit(3).toJSON()).toEqual({ code: '1', type: '02', groupCode: 'C', installment: 3 });
  });

  it('does not send the empty codes on the credit', () => {
    expect(new CreditOption({ code: '', type: '', kind: 'X' }).toCredit(2).toJSON()).toEqual({
      installment: 2,
      kind: 'X',
    });
  });
});
