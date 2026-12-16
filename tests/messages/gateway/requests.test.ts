import { describe, expect, it } from 'vitest';
import {
  Card,
  Dispersion,
  DispersionPayment,
  GatewayAction,
  GatewayTransactionRequest,
  InformationRequest,
  Instrument,
  Person,
  PlacetoPayError,
  ProcessRequest,
  Subscription,
  Token,
  TokenizeRequest,
  hasCardOrToken,
} from '../../../src/index.js';

const PROCESS = {
  payer: { documentType: 'CLRUT', document: '11.111.111-1', name: 'John', surname: 'Doe', email: 'john@doe.com' },
  instrument: { card: { number: '4110760000000081', expiration: '12/29', cvv: '123' } },
  payment: { reference: 'ORDER_1', description: 'Order', amount: { currency: 'CLP', total: 15000 } },
};

describe('ProcessRequest', () => {
  it('reads and serializes the request', () => {
    const request = ProcessRequest.fromJSON({
      ...PROCESS,
      buyer: { name: 'Jane', email: 'jane@doe.com' },
      action: 'checkin',
      locale: 'es_CL',
      additional: { source: 'app' },
      metadata: { interestQueryCode: 'IQC-123' },
      idempotenceKey: 'IDEMPOTENCE_1',
      notificationURL: 'https://merchant.test/notify',
      ipAddress: '127.0.0.1',
      userAgent: 'Vitest',
    });

    expect(request.payer.name).toBe('John');
    expect(request.buyer?.name).toBe('Jane');
    expect(request.instrument.card?.number).toBe('4110760000000081');
    expect(request.payment.reference).toBe('ORDER_1');
    expect(request.isCheckin).toBe(true);
    expect(request.toJSON()).toMatchObject({
      action: 'checkin',
      locale: 'es_CL',
      idempotenceKey: 'IDEMPOTENCE_1',
      notificationURL: 'https://merchant.test/notify',
      additional: { source: 'app' },
      metadata: { interestQueryCode: 'IQC-123' },
      instrument: PROCESS.instrument,
    });
  });

  it('leaves out the empty fields', () => {
    const request = ProcessRequest.fromJSON(PROCESS);

    expect(Object.keys(request.toJSON())).toEqual(['payer', 'instrument', 'payment']);
    expect(request.isCheckin).toBe(false);
  });

  it('can be built with instances or objects', () => {
    const request = new ProcessRequest({
      payer: new Person({ name: 'John', email: 'john@doe.com' }),
      instrument: new Instrument({ token: new Token({ token: 'a_token' }) }),
      payment: new DispersionPayment({ reference: 'ORDER_1', amount: { currency: 'CLP', total: 15000 } }),
    });
    const fromObjects = new ProcessRequest({
      payer: { name: 'John', email: 'john@doe.com' },
      instrument: { token: { token: 'a_token' } },
      payment: { reference: 'ORDER_1', amount: { currency: 'CLP', total: 15000 } },
    });

    expect(fromObjects.toJSON()).toEqual(request.toJSON());
  });

  it('validates the instrument and the action', () => {
    expect(() => new ProcessRequest({ ...PROCESS, instrument: { card: { expiration: '12/29' } } })).toThrow(
      new PlacetoPayError('The instrument card number or token is required'),
    );
    expect(() => ProcessRequest.fromJSON({ ...PROCESS, action: 'refund' })).toThrow(
      new PlacetoPayError('The only action allowed to process is checkin'),
    );
  });

  it('sends the dispersions with their credit', () => {
    const request = new ProcessRequest({
      ...PROCESS,
      dispersions: [
        new Dispersion({
          payment: { agreement: 12, agreementType: 'MERCHANT', reference: 'B', amount: { currency: 'CLP', total: 10 } },
          credit: { installment: 3 },
        }),
      ],
    });

    expect(request.toJSON().dispersions).toEqual([
      {
        payment: { agreement: 12, agreementType: 'MERCHANT', reference: 'B', amount: { currency: 'CLP', total: 10 } },
        instrument: { credit: { installment: 3 } },
      },
    ]);
  });
});

describe('GatewayTransactionRequest', () => {
  it('accepts the action as text or as the constant', () => {
    expect(GatewayTransactionRequest.fromJSON({ internalReference: 455, action: 'refund' }).action).toBe(
      GatewayAction.REFUND,
    );
    expect(
      GatewayTransactionRequest.fromJSON({ internalReference: '455', action: GatewayAction.CHECKOUT }),
    ).toMatchObject({
      internalReference: 455,
      action: 'checkout',
    });
  });

  it('sends the amount inside the payment', () => {
    const request = new GatewayTransactionRequest({
      internalReference: 455,
      action: GatewayAction.REFUND,
      amount: { currency: 'CLP', total: 3000 },
      authorization: '000000',
      locale: 'es_CL',
    });

    expect(request.toJSON()).toEqual({
      locale: 'es_CL',
      internalReference: 455,
      action: 'refund',
      authorization: '000000',
      payment: { amount: { currency: 'CLP', total: 3000 } },
    });
    expect(new GatewayTransactionRequest({ internalReference: 455, action: 'reverse' }).toJSON()).toEqual({
      internalReference: 455,
      action: 'reverse',
    });
  });

  it.each([
    [{ action: 'reverse' }, 'The internalReference and the action are required'],
    [{ internalReference: 455 }, 'The internalReference and the action are required'],
    [{ internalReference: 455, action: 'void' }, 'Unknown transaction action void'],
  ])('validates %j', (data, message) => {
    expect(() => GatewayTransactionRequest.fromJSON(data)).toThrow(new PlacetoPayError(message));
  });
});

describe('InformationRequest', () => {
  it('reads and serializes the request', () => {
    const request = InformationRequest.fromJSON({
      locale: 'es_CL',
      instrument: { card: { number: '4110760000000081' } },
      payment: { reference: 'ORDER_1', amount: { currency: 'CLP', total: 15000 } },
    });

    expect(request.payment?.reference).toBe('ORDER_1');
    expect(request.toJSON()).toMatchObject({ locale: 'es_CL', instrument: { card: { number: '4110760000000081' } } });
  });

  it('does not require the payment', () => {
    const request = new InformationRequest({ instrument: { token: { token: 'a_token' } } });

    expect(request.payment).toBeUndefined();
    expect(request.toJSON()).toEqual({ instrument: { token: { token: 'a_token' } } });
  });

  it('accepts a card, a token or a subtoken', () => {
    expect(hasCardOrToken(new Instrument({ card: { number: '4110760000000081' } }))).toBe(true);
    expect(hasCardOrToken(new Instrument({ token: { token: 'a_token' } }))).toBe(true);
    expect(hasCardOrToken(new Instrument({ token: { subtoken: '8613420011350081' } }))).toBe(true);
    expect(hasCardOrToken(new Instrument({ pin: '1234' }))).toBe(false);
    expect(() => InformationRequest.fromJSON({ payment: { reference: 'ORDER_1' } })).toThrow(
      'The instrument card number or token is required',
    );
  });
});

describe('TokenizeRequest', () => {
  it('reads and serializes the request', () => {
    const data = {
      locale: 'es_CL',
      payer: { name: 'John', email: 'john@doe.com' },
      instrument: { card: { number: '4110760000000081', expiration: '12/29', cvv: '123' }, otp: '123456' },
      subscription: { reference: 'CARD_1', description: 'Main card' },
      ipAddress: '127.0.0.1',
      userAgent: 'Vitest',
      additional: { source: 'app' },
    };
    const request = TokenizeRequest.fromJSON({
      ...data,
      instrument: { ...data.instrument, card: { ...data.instrument.card, number: '4110 7600 0000 0081' } },
    });

    expect(request.subscription?.reference).toBe('CARD_1');
    expect(request.toJSON()).toEqual(data);
  });

  it('only requires the card number', () => {
    const request = new TokenizeRequest({
      instrument: new Instrument({ card: new Card({ number: '4110760000000081' }) }),
      subscription: new Subscription({ reference: 'CARD_1' }),
    });

    expect(request.payer).toBeUndefined();
    expect(request.toJSON()).toEqual({
      instrument: { card: { number: '4110760000000081' } },
      subscription: { reference: 'CARD_1' },
    });
    expect(() => TokenizeRequest.fromJSON({ instrument: { card: { expiration: '12/29', cvv: '123' } } })).toThrow(
      new PlacetoPayError('The instrument card number is required to tokenize'),
    );
  });
});

describe('Dispersion', () => {
  const payment = { agreementType: 'MERCHANT', reference: 'STORE_A', amount: { currency: 'CLP', total: 500 } };

  it('reads the credit as instrument.credit or as credit', () => {
    expect(Dispersion.fromJSON({ payment, instrument: { credit: { installment: 3 } } }).credit?.installment).toBe(3);
    expect(Dispersion.fromJSON({ payment, credit: { installment: 5 } }).credit?.installment).toBe(5);
  });

  it('exposes the agreement and the interest query code', () => {
    const dispersion = new Dispersion({
      payment: { ...payment, agreement: 12 },
      metadata: { interestQueryCode: 'IQC-12' },
    });

    expect(dispersion.agreement).toBe(12);
    expect(dispersion.agreementType).toBe('MERCHANT');
    expect(dispersion.interestQueryCode).toBe('IQC-12');
    expect(dispersion.toJSON()).toEqual({
      payment: { ...payment, agreement: 12 },
      metadata: { interestQueryCode: 'IQC-12' },
    });
  });

  it('requires the agreement type, reference and amount of its payment', () => {
    expect(() => new Dispersion({ payment: { reference: 'STORE_A', amount: { total: 1 } } })).toThrow(
      'Each dispersion requires the agreementType, the reference and the amount of its payment',
    );
  });
});
