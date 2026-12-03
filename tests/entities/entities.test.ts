import { describe, expect, it } from 'vitest';
import {
  Account,
  Address,
  Card,
  Instrument,
  Payment,
  Person,
  Status,
  SubscriptionInformation,
  Token,
} from '../../src/index.js';

describe('Address', () => {
  it('reads and serializes its data', () => {
    const data = {
      street: '707 Evergreen',
      city: 'Medellín',
      country: 'CO',
      state: 'Antioquia',
      postalCode: '050012',
      phone: '4442310',
    };
    const address = Address.fromJSON(data);

    expect(address).toMatchObject(data);
    expect(address.toJSON()).toEqual(data);
  });

  it('allows empty instantiation', () => {
    expect(new Address().street).toBeUndefined();
    expect(new Address().toJSON()).toEqual({});
  });
});

describe('Person', () => {
  const data = {
    name: 'John',
    surname: 'Doe',
    email: 'johndoe@example.com',
    document: '1040035000',
    documentType: 'CC',
    company: 'Acme S.A.S.',
    address: { street: '707 Evergreen', city: 'Medellín', country: 'CO' },
  };

  it('reads and serializes its data', () => {
    const person = Person.fromJSON(data);

    expect(person).toMatchObject({ ...data, address: expect.any(Address) });
    expect(person.toJSON()).toEqual(data);
  });

  it('allows empty instantiation', () => {
    expect(new Person().name).toBeUndefined();
  });

  it('keeps the accents', () => {
    expect(Person.fromJSON({ name: 'ASSUNÇÃO', surname: 'DoÑe' }).name).toBe('ASSUNÇÃO');
  });

  it('accepts the address as an object', () => {
    const person = new Person({ ...data, address: { city: 'Medellín' } });

    expect(person.address).toBeInstanceOf(Address);
    expect(person.address?.city).toBe('Medellín');
  });

  it('knows the business documents', () => {
    expect(new Person({ documentType: 'RUC' }).isBusiness).toBe(true);
    expect(new Person({ documentType: 'NOT_EXISTS' }).isBusiness).toBe(false);
    expect(new Person().isBusiness).toBe(false);
  });
});

describe('Payment validations', () => {
  it('reads all the entities', () => {
    const data = {
      reference: '1234567890',
      description: 'Testing payment',
      amount: { currency: 'COP', total: 1000 },
      recurring: { periodicity: 'D', interval: 4, nextPayment: '2020-01-01', maxPeriods: 4, dueDate: '2022-01-01' },
      shipping: {
        name: 'James',
        email: 'james@example.com',
        address: {
          street: '706 Evergreen',
          city: 'Villa de Nuestra Señora de la Candelaria de Medellín',
          country: 'CO',
        },
      },
      fields: [{ displayOn: 'both', keyword: 'testing', value: 'Testing value' }],
      allowPartial: true,
    };
    const payment = Payment.fromJSON(data);

    expect(payment.amount?.total).toBe(1000);
    expect(payment.recurring?.periodicity).toBe('D');
    expect(payment.shipping?.address?.street).toBe('706 Evergreen');
    expect(payment.toJSON()).toEqual(data);
  });

  it('allows empty instantiation', () => {
    expect(new Payment().amount).toBeUndefined();
  });
});

describe('Card', () => {
  it('keeps only the digits of the number', () => {
    const card = Card.fromJSON({ number: '4110 7600 0000 0081', expiration: '12/29', cvv: 123 });

    expect(card.number).toBe('4110760000000081');
    expect(card.bin).toBe('411076');
    expect(card.lastDigits).toBe('0081');
    expect(card.toJSON()).toEqual({ number: '4110760000000081', expiration: '12/29', cvv: '123' });
  });
});

describe('Token', () => {
  it('reads the token and its expiration', () => {
    const token = Token.fromJSON({ token: 'a_token', validUntil: '2029-12-31', installments: '3' });

    expect(token.installments).toBe(3);
    expect(token.expiration).toBe('12/29');
    expect(new Token().expiration).toBe('');
  });
});

describe('Instrument', () => {
  it('reads its nested entities', () => {
    const data = {
      card: { number: '4110760000000081', expiration: '12/29' },
      token: { token: 'a_token' },
      credit: { installment: 3, kind: 'ISSUER_UNKNOWN' },
      otp: '123456',
      pocket: 1,
    };
    const instrument = Instrument.fromJSON(data);

    expect(instrument.card?.number).toBe('4110760000000081');
    expect(instrument.token?.token).toBe('a_token');
    expect(instrument.credit?.installment).toBe(3);
    expect(instrument.toJSON()).toEqual({ ...data, pocket: '1' });
  });

  it('accepts its nested entities as objects', () => {
    const instrument = new Instrument({ token: { token: 'a_token' }, credit: { installment: 2 } });

    expect(instrument.token).toBeInstanceOf(Token);
    expect(instrument.toJSON()).toEqual({ token: { token: 'a_token' }, credit: { installment: 2 } });
  });
});

describe('SubscriptionInformation', () => {
  const status = { status: 'OK', reason: '00', message: 'Stored', date: '2021-09-15T00:16:45Z' };

  it('parses a token', () => {
    const information = SubscriptionInformation.fromJSON({
      type: 'token',
      status,
      instrument: [
        { keyword: 'token', value: 'a_token', displayOn: 'none' },
        { keyword: 'installments', value: 3, displayOn: 'none' },
      ],
    });
    const token = information.parseInstrument();

    expect(token).toBeInstanceOf(Token);
    expect((token as Token).token).toBe('a_token');
    expect((token as Token).installments).toBe(3);
  });

  it('parses an account with the subscription status', () => {
    const information = SubscriptionInformation.fromJSON({
      type: 'account',
      status,
      instrument: {
        item: [
          { keyword: 'bankCode', value: '007' },
          { keyword: 'accountNumber', value: '00849514000' },
        ],
      },
    });
    const account = information.parseInstrument() as Account;

    expect(account).toBeInstanceOf(Account);
    expect(account.type).toBe('account');
    expect(account.lastDigits).toBe('4000');
    expect(account.status).toBeInstanceOf(Status);
    expect(account.isSuccessful()).toBe(true);
    expect(account.toJSON()).toEqual({ status, bankCode: '007', accountNumber: '00849514000' });
  });

  it('has no instrument when none was provided or the type is unknown', () => {
    expect(SubscriptionInformation.fromJSON({ type: 'token', status }).parseInstrument()).toBeUndefined();
    expect(
      SubscriptionInformation.fromJSON({
        type: 'other',
        status,
        instrument: [{ keyword: 'a', value: 'b' }],
      }).parseInstrument(),
    ).toBeUndefined();
  });
});
