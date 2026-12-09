import { describe, expect, it } from 'vitest';
import {
  InterestsResponse,
  SearchResponse,
  Status,
  StatusType,
  TokenizeResponse,
  TransactionInformation,
  type JsonObject,
} from '../../../src/index.js';
import { gatewayTransactionData } from '../../mocks/rest-carrier-mock.js';

describe('TransactionInformation', () => {
  it('reads the transaction', () => {
    const transaction = TransactionInformation.fromJSON(gatewayTransactionData());

    expect(transaction.isApproved()).toBe(true);
    expect(transaction).toMatchObject({
      internalReference: 455,
      reference: '1945768',
      franchise: 'visa',
      franchiseName: 'Visa',
      authorization: '000000',
      receipt: '455',
      type: 'AUTH_ONLY',
      provider: 'CREDIBANCO',
      processorFields: { id: 'f4ec45ea4c83039384b189df2c1a6891', b24: '000' },
    });
    expect(transaction.amount?.total).toBe(3714);
    expect(transaction.conversion?.factor).toBe(1);
    expect(transaction.discount).toBeUndefined();
  });

  it('normalizes the values sent as text', () => {
    const transaction = TransactionInformation.fromJSON(
      gatewayTransactionData({ internalReference: '455', refunded: 'true', agreement: '30' }),
    );

    expect(transaction.internalReference).toBe(455);
    expect(transaction.refunded).toBe(true);
    expect(transaction.agreement).toBe(30);
    expect(TransactionInformation.fromJSON(gatewayTransactionData({ refunded: 'false' })).refunded).toBe(false);
    expect(
      TransactionInformation.fromJSON(gatewayTransactionData({ internalReference: null })).internalReference,
    ).toBeUndefined();
  });

  it('reads the installments from the additional data', () => {
    expect(TransactionInformation.fromJSON(gatewayTransactionData()).installments).toBe(3);
    expect(
      TransactionInformation.fromJSON(gatewayTransactionData({ additional: { installments: '6' } })).installments,
    ).toBe(6);
    expect(TransactionInformation.fromJSON(gatewayTransactionData({ additional: {} })).installments).toBeUndefined();
  });

  it('reads the process url', () => {
    const transaction = TransactionInformation.fromJSON(
      gatewayTransactionData({
        status: { status: 'PENDING', reason: 'PT', message: 'Pendiente', date: '2021-09-20T21:56:29-05:00' },
        redirection: { processURL: 'https://gateway-test.placetopay.com/3ds/455' },
      }),
    );

    expect(transaction.status.type).toBe(StatusType.PENDING);
    expect(transaction.processUrl).toBe('https://gateway-test.placetopay.com/3ds/455');
    expect(TransactionInformation.fromJSON(gatewayTransactionData()).processUrl).toBe('');
  });

  it('reads the dispersion and finds the item of each agreement', () => {
    const transaction = TransactionInformation.fromJSON(
      gatewayTransactionData({
        dispersion: [
          gatewayTransactionData({ agreement: null, agreementType: 'MERCHANT', internalReference: 456 }),
          'not a transaction',
          gatewayTransactionData({
            agreement: 31,
            agreementType: 'MERCHANT',
            internalReference: 457,
            amount: { currency: 'CLP', total: 5000 },
          }),
          gatewayTransactionData({ agreement: 31, agreementType: 'AIRLINE', internalReference: 458 }),
        ],
      }),
    );

    expect(transaction.dispersion).toHaveLength(3);
    expect(transaction.dispersionFor(null)?.internalReference).toBe(456);
    expect(transaction.dispersionFor(undefined)?.internalReference).toBe(456);
    expect(transaction.dispersionFor(31)?.amount?.total).toBe(5000);
    expect(transaction.dispersionFor(31, 'AIRLINE')?.internalReference).toBe(458);
    expect(transaction.dispersionFor(99)).toBeUndefined();
  });

  it('serializes back the transaction', () => {
    const data = gatewayTransactionData({ dispersion: [gatewayTransactionData({ agreement: 30 })] });
    const json = TransactionInformation.fromJSON(data).toJSON();

    expect(json.status).toEqual(data.status);
    expect(json.internalReference).toBe(455);
    expect(json.amount).toEqual({ currency: 'USD', total: 3714 });
    expect(json.additional).toEqual(data.additional);
    expect(json.dispersion[0].agreement).toBe(30);
    expect(json).not.toHaveProperty('discount');
    // false is kept, only the empty values are left out
    expect(json.refunded).toBe(false);
  });

  it('defaults the status when it is missing', () => {
    const transaction = TransactionInformation.fromJSON({});

    expect(transaction.status.type).toBe(StatusType.ERROR);
    expect(transaction.internalReference).toBeUndefined();
    expect(transaction.dispersion).toEqual([]);
  });
});

describe('InterestsResponse', () => {
  const DATA = {
    status: {
      status: 'OK',
      reason: '00',
      message: 'La petición se ha procesado correctamente',
      date: '2021-09-22T16:08:19-05:00',
    },
    provider: 'PAYSTUDIO',
    values: { original: 15000, installment: '5150.50', interest: 451.5, total: 15451.5 },
    conversion: { from: { currency: 'CLP', total: 15000 }, to: { currency: 'CLP', total: 15000 }, factor: 1 },
    additional: { interestQueryCode: 'IQC-123' },
  };

  it('reads the values', () => {
    const response = InterestsResponse.fromJSON(DATA);

    expect(response.isSuccessful()).toBe(true);
    expect(response).toMatchObject({
      provider: 'PAYSTUDIO',
      original: 15000,
      installment: 5150.5,
      interest: 451.5,
      total: 15451.5,
      interestQueryCode: 'IQC-123',
    });
    expect(response.conversion?.factor).toBe(1);
  });

  it('serializes back the values', () => {
    const json = InterestsResponse.fromJSON(DATA).toJSON();

    expect(json.values).toEqual({ original: 15000, installment: 5150.5, interest: 451.5, total: 15451.5 });
    expect(json.additional).toEqual({ interestQueryCode: 'IQC-123' });
  });

  it('reads a response without values', () => {
    const response = InterestsResponse.fromJSON({ status: { status: 'FAILED', reason: 'XN', message: 'Error' } });

    expect(response.isSuccessful()).toBe(false);
    expect(response.total).toBe(0);
    expect(response.conversion).toBeUndefined();
    expect(response.interestQueryCode).toBeUndefined();
    expect(response.toJSON()).not.toHaveProperty('additional');
  });

  it('finds the interests of each agreement', () => {
    const response = InterestsResponse.fromJSON({
      status: DATA.status,
      dispersions: [
        { ...DATA, agreementType: 'MERCHANT', agreement: null, reference: 'STORE_A' },
        { ...DATA, agreementType: 'MERCHANT', agreement: '12', reference: 'STORE_B' },
        'ignored',
      ],
    });

    expect(response.dispersions).toHaveLength(2);
    expect(response.dispersionFor(null)?.reference).toBe('STORE_A');
    expect(response.dispersionFor(12)?.reference).toBe('STORE_B');
    expect(response.dispersionFor(12, 'AIRLINE')).toBeUndefined();
    expect(response.toJSON()).not.toHaveProperty('values');
  });
});

describe('SearchResponse', () => {
  const transaction = (internalReference: number, status: StatusType = StatusType.APPROVED): JsonObject =>
    gatewayTransactionData({ internalReference, status: Status.quick(status, '00', 'Message').toJSON() });

  it('reads the transactions and finds the first approved', () => {
    const response = SearchResponse.fromJSON({
      status: { status: 'OK', reason: '00', message: 'OK' },
      transactions: [transaction(453, StatusType.REJECTED), 'not a transaction', transaction(454), transaction(455)],
    });

    expect(response.isSuccessful()).toBe(true);
    expect(response.transactions).toHaveLength(3);
    expect(response.lastApprovedTransaction()?.internalReference).toBe(454);
    expect(response.toJSON().transactions[1].internalReference).toBe(454);
  });

  it('reads a response without approved transactions', () => {
    expect(
      SearchResponse.fromJSON({
        status: { status: 'OK' },
        transactions: [transaction(453, StatusType.REJECTED)],
      }).lastApprovedTransaction(),
    ).toBeUndefined();
    expect(SearchResponse.fromJSON({ status: { status: 'OK' } }).transactions).toEqual([]);
  });
});

describe('TokenizeResponse', () => {
  const TOKEN = {
    token: 'e07ca9986cf0ecac8a557322ab4c4fe0e2c8d9cbab4f1ab4a0d4c5b5f4c1e6d7',
    subtoken: '8613420011350081',
    franchise: 'visa',
    franchiseName: 'Visa',
    lastDigits: '0081',
    validUntil: '2029-12-31',
    bin: '411076',
    installments: 3,
  };
  const OK = { status: 'OK', reason: '00', message: 'Proceso satisfactorio', date: '2021-09-22T16:08:19-05:00' };

  it('reads the token', () => {
    const response = TokenizeResponse.fromJSON({
      status: OK,
      provider: 'PAYSTUDIO',
      instrument: { token: TOKEN, otp: 'OTP_SIGNATURE' },
      additional: { bin: '411076' },
    });

    expect(response.isTokenized()).toBe(true);
    expect(response.provider).toBe('PAYSTUDIO');
    expect(response.token).toMatchObject({
      token: TOKEN.token,
      subtoken: TOKEN.subtoken,
      installments: 3,
      expiration: '12/29',
    });
    expect(response.otp).toBe('OTP_SIGNATURE');
    expect(response.additional).toEqual({ bin: '411076' });
  });

  it('is not tokenized when the card was rejected or without a token', () => {
    const rejected = TokenizeResponse.fromJSON({
      status: { status: 'REJECTED', reason: 'NV', message: 'La tarjeta no pudo ser validada' },
      provider: 'PAYSTUDIO',
    });

    expect(rejected.isTokenized()).toBe(false);
    expect(rejected.isRejected()).toBe(true);
    expect(rejected.token).toBeUndefined();
    expect(TokenizeResponse.fromJSON({ status: OK }).isTokenized()).toBe(false);
    expect(
      TokenizeResponse.fromJSON({ status: OK, instrument: { token: { subtoken: '8613420011350081' } } }).isTokenized(),
    ).toBe(false);
  });

  it('serializes back the response', () => {
    const json = TokenizeResponse.fromJSON({
      status: OK,
      provider: 'PAYSTUDIO',
      instrument: { token: TOKEN },
    }).toJSON();

    expect(json.status).toEqual(OK);
    expect(json.instrument.token.token).toBe(TOKEN.token);
    expect(json.instrument).not.toHaveProperty('otp');
    expect(json).not.toHaveProperty('additional');
    expect(TokenizeResponse.fromJSON({ status: { status: 'REJECTED' } }).toJSON()).not.toHaveProperty('instrument');
  });
});
