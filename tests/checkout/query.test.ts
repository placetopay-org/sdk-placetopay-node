import { describe, expect, it } from 'vitest';
import { Account, Discount, PaymentModifier, StatusType } from '../../src/index.js';
import { placetopay } from '../helpers.js';

describe('PlacetoPay.query()', () => {
  it('reads a partial payment', async () => {
    const response = await placetopay().query(10008);

    expect(response.requestId).toBe(10008);
    expect(response.payment).toHaveLength(3);
    expect(response.request).toBeDefined();
  });

  it('reads a non existent session', async () => {
    const response = await placetopay().query(99999);

    expect(response.requestId).toBeUndefined();
    expect(response.status.type).toBe(StatusType.FAILED);
    expect(response.request).toBeUndefined();
  });

  it('reads the custom processor fields', async () => {
    const response = await placetopay().query(10010);

    expect(response.lastTransaction()?.additionalData).toEqual({
      merchantCode: '1065152',
      terminalNumber: '00990099',
      credit: { code: 1, type: '03', groupCode: 'X', installments: 9 },
      totalAmount: 3809000,
      interestAmount: 0,
      installmentAmount: 423205.13,
      iceAmount: 0,
      bin: '365454',
      expiration: '1122',
      lastDigits: '0008',
    });
  });

  it('reads a bank account subscription', async () => {
    const response = await placetopay().query(10009);

    expect(response.status.isApproved()).toBe(true);
    expect(response.subscription?.type).toBe('account');

    const account = response.subscription?.parseInstrument() as Account;
    expect(account).toBeInstanceOf(Account);
    expect(account).toMatchObject({
      bankCode: '007',
      bankName: 'Bancolombia',
      accountNumber: '00849514000',
      accountType: 'A',
      type: 'account',
      lastDigits: '4000',
    });
    expect(account.toJSON()).toHaveProperty('bankCode');
    expect(response.subscription?.instrument).not.toEqual([]);
    expect(response.subscription?.toJSON().type).toBe('account');
  });

  it('reads the federal government discount', async () => {
    const response = await placetopay().query(10011);

    expect(response.status.isApproved()).toBe(true);
    const discount = response.payment[0].discount;
    expect(discount).toBeInstanceOf(Discount);
    expect(discount).toMatchObject({
      code: '17934',
      type: PaymentModifier.TYPE_FEDERAL_GOVERNMENT,
      amount: 9950,
      base: 199000,
      percent: 5,
    });
    expect(response.request?.payment?.modifiers).toHaveLength(1);
  });
});
