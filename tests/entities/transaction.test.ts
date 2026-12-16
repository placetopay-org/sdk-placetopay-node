import { describe, expect, it } from 'vitest';
import { StatusType, Transaction } from '../../src/index.js';

const DATA = {
  status: { status: 'APPROVED', reason: '00', message: 'Aprobada', date: '2021-09-10T14:30:21-05:00' },
  internalReference: 1518816265,
  paymentMethod: 'visa',
  paymentMethodName: 'Visa',
  issuerName: 'BANCO DE BOGOTA',
  amount: { from: { currency: 'COP', total: 40000 }, to: { currency: 'COP', total: 40000 }, factor: 1 },
  authorization: '007102',
  reference: 649999,
  receipt: '141344408',
  franchise: 'CR_VS',
  refunded: false,
  processorFields: [
    { keyword: 'merchantCode', value: '012044569', displayOn: 'none' },
    { keyword: 'terminalNumber', value: '00031000', displayOn: 'none' },
    { keyword: 'bin', value: '459918', displayOn: 'none' },
    { keyword: 'expiration', value: '0323', displayOn: 'none' },
    { keyword: 'installments', value: 1, displayOn: 'none' },
    { keyword: 'lastDigits', value: '4442', displayOn: 'none' },
  ],
};

describe('Transaction', () => {
  it('parses the data correctly', () => {
    const transaction = Transaction.fromJSON(DATA);

    expect(transaction.status.type).toBe(StatusType.APPROVED);
    expect(transaction.isSuccessful()).toBe(true);
    expect(transaction.isApproved()).toBe(true);
    expect(transaction.internalReference).toBe(1518816265);
    expect(transaction.paymentMethod).toBe('visa');
    expect(transaction.paymentMethodName).toBe('Visa');
    expect(transaction.franchise).toBe('CR_VS');
    expect(transaction.issuerName).toBe('BANCO DE BOGOTA');
    expect(transaction.authorization).toBe('007102');
    expect(transaction.reference).toBe('649999');
    expect(transaction.receipt).toBe('141344408');
    expect(transaction.refunded).toBe(false);
    expect(transaction.amount?.to?.total).toBe(40000);
    expect(transaction.amount?.from?.currency).toBe('COP');
    expect(transaction.amount?.factor).toBe(1);
    expect(transaction.additionalData).toEqual({
      merchantCode: '012044569',
      terminalNumber: '00031000',
      bin: '459918',
      expiration: '0323',
      lastDigits: '4442',
      installments: 1,
    });
    // The reference is always a string
    expect(transaction.toJSON()).toEqual({ ...DATA, reference: '649999' });
  });

  it('reads the values sent as strings and the SOAP like processor fields', () => {
    const transaction = Transaction.fromJSON({
      ...DATA,
      internalReference: '230192',
      refunded: 'true',
      processorFields: { item: DATA.processorFields },
    });

    expect(transaction.internalReference).toBe(230192);
    expect(transaction.refunded).toBe(true);
    expect(transaction.processorFields).toHaveLength(6);
  });

  it('is not successful without a status', () => {
    expect(Transaction.fromJSON({}).isSuccessful()).toBe(false);
  });
});
