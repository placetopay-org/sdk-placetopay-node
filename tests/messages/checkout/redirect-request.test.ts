import { describe, expect, it } from 'vitest';
import { Amount, DispersionPayment, PaymentModifier, RedirectRequest } from '../../../src/index.js';
import { baseRequest } from '../../helpers.js';
import { fixture } from '../../mocks/fixtures.js';

const address = (street: string, city: string, state: string, postalCode: string, phone: string) => ({
  street,
  city,
  state,
  postalCode,
  country: 'CO',
  phone,
});

describe('RedirectRequest', () => {
  it('reads and serializes a payment request', () => {
    const data = {
      locale: 'en_US',
      payer: {
        name: 'Diego',
        surname: 'Calle',
        email: 'diego@testing.com',
        documentType: 'CC',
        document: '123456789',
        mobile: '3006108300',
        address: address('Fake street 123', 'Medellin', 'Antioquia', '050012', '4442310'),
      },
      buyer: {
        name: 'Johan',
        surname: 'Arango',
        email: 'joahn@testing.com',
        documentType: 'CC',
        document: '987654321',
        mobile: '3006108301',
        address: address('Fake street 321', 'Bogota', 'Bogota', '010012', '4442311'),
      },
      payment: {
        reference: 'Testing_2017',
        description: 'Testing payment for PHPUnit',
        amount: {
          taxes: [{ kind: 'valueAddedTax', amount: 1.2, base: 8 }],
          details: [
            { kind: 'tip', amount: 1 },
            { kind: 'insurance', amount: 0.1 },
          ],
          currency: 'USD',
          total: 10.283,
        },
        recurring: {
          periodicity: 'D',
          interval: 7,
          nextPayment: '2017-06-01',
          maxPeriods: 4,
          notificationUrl: 'http://recurring-notification.com/hello',
        },
        shipping: {
          name: 'Freddy',
          surname: 'Mendivelso',
          email: 'freddy@testing.com',
          documentType: 'CC',
          document: '918273645',
          mobile: '3006108302',
          address: address('Fake street 213', 'Medellin', 'Antioquia', '050012', '4442312'),
        },
        allowPartial: true,
        subscribe: true,
      },
      expiration: '2018-05-18T21:42:21+00:00',
      ipAddress: '127.0.0.1',
      userAgent: 'PHPUnit',
      returnUrl: 'http://your-return-url.com',
      cancelUrl: 'http://your-cancel-url.com',
      skipResult: true,
      noBuyerFill: true,
      captureAddress: true,
      paymentMethod: 'CR_VS,_ATH_',
      metadata: { initiatorIndicator: 'AGENT' },
    };
    const request = RedirectRequest.fromJSON(data);

    expect(request.locale).toBe('en_US');
    expect(request.language).toBe('EN');
    expect(request.reference).toBe('Testing_2017');
    expect(request.payment?.allowPartial).toBe(true);
    expect(request.returnUrl).toBe(data.returnUrl);
    expect(request.cancelUrl).toBe(data.cancelUrl);
    expect(request.metadata).toEqual(data.metadata);
    expect(request.toJSON()).toEqual(data);
  });

  it('can be modified after created', () => {
    const request = RedirectRequest.fromJSON({
      buyer: { name: 'Johan', surname: 'Arango', email: 'joahn@testing.com' },
      subscription: { reference: 'Testing_S_2017', description: 'Testing payment for PHPUnit' },
      ipAddress: '127.0.0.1',
      userAgent: 'PHPUnit',
    });

    request.returnUrl = 'http://your-return-url.com';
    request.ipAddress = '127.0.0.12';
    request.expiration = '2018-05-18T21:42:21+00:00';
    request.cancelUrl = 'http://your-cancel-url.com';

    expect(request.reference).toBe('Testing_S_2017');
    expect(request.toJSON()).toMatchObject({
      returnUrl: 'http://your-return-url.com',
      ipAddress: '127.0.0.12',
      expiration: '2018-05-18T21:42:21+00:00',
      cancelUrl: 'http://your-cancel-url.com',
    });
  });

  it('reads a dispersion request', () => {
    const request = RedirectRequest.fromJSON(fixture('redirect-request-it-handles-a-dispersion-request'));

    expect(request.payment?.dispersion[0].agreement).toBe(30);
    expect(request.payment?.dispersion[1].agreement).toBeUndefined();
  });

  it('reads a payment request with modifiers', () => {
    const payment = {
      reference: 'Testing_2022',
      description: 'Testing payment with modifiers',
      amount: { currency: 'USD', total: 10.283 },
      modifiers: [{ type: PaymentModifier.TYPE_FEDERAL_GOVERNMENT, code: '17934', additional: { invoice: '12545' } }],
    };
    const request = RedirectRequest.fromJSON(baseRequest({ payment }));

    expect(request.payment?.modifiers).toHaveLength(1);
    expect(request.payment?.modifiers[0]).toBeInstanceOf(PaymentModifier);
    expect(request.toJSON().payment).toEqual(payment);
  });

  it('sends the session type of a preauthorization', () => {
    const request = RedirectRequest.fromJSON(
      baseRequest({ type: 'checkin', metadata: { requiresConfirmation: true } }),
    );

    expect(request.type).toBe('checkin');
    expect(request.toJSON()).toMatchObject({ type: 'checkin', metadata: { requiresConfirmation: true } });
    expect(RedirectRequest.fromJSON(baseRequest()).toJSON()).not.toHaveProperty('type');
  });

  it('expires in a day by default', () => {
    const expiration = Date.parse(new RedirectRequest().expiration);

    expect(expiration - Date.now()).toBeGreaterThan(23 * 60 * 60 * 1000);
    expect(expiration - Date.now()).toBeLessThanOrEqual(24 * 60 * 60 * 1000);
  });

  it('builds the same request from the constructor and from JSON', () => {
    const data = {
      payment: { reference: 'REF_001', description: 'Testing payment', amount: { currency: 'USD', total: 120 } },
      expiration: '2030-01-01T00:00:00+00:00',
      returnUrl: 'https://example.com/return',
      ipAddress: '127.0.0.1',
      userAgent: 'Testing',
    };
    const request = new RedirectRequest({
      returnUrl: 'https://example.com/return',
      ipAddress: '127.0.0.1',
      userAgent: 'Testing',
      payment: new DispersionPayment({
        reference: 'REF_001',
        description: 'Testing payment',
        amount: new Amount({ currency: 'USD', total: 120 }),
      }),
      expiration: '2030-01-01T00:00:00+00:00',
    });

    expect(request.toJSON()).toEqual(RedirectRequest.fromJSON(data).toJSON());
    expect(new RedirectRequest(data).toJSON()).toEqual(request.toJSON());
  });

  it('gives the dispersion the reference and description of the payment', () => {
    const request = RedirectRequest.fromJSON({
      buyer: { name: 'Diego', email: 'diego.calle@placetopay.com' },
      payment: {
        reference: 'TEST_3',
        description: 'Testing Payment',
        amount: { currency: 'COP', total: 243590 },
        dispersion: [
          {
            agreement: 29,
            agreementType: 'AIRLINE',
            amount: { taxes: [{ kind: 'valueAddedTax', amount: 30590 }], currency: 'COP', total: 207890 },
          },
          { agreement: null, agreementType: 'MERCHANT', amount: { currency: 'COP', total: 35700 } },
        ],
      },
      expiration: '2030-01-01T00:00:00+00:00',
      returnUrl: 'https://dnetix.co/ping/rtest',
      ipAddress: '127.0.0.1',
      userAgent: 'Testing',
    });

    expect(request.toJSON()).toEqual({
      buyer: { name: 'Diego', email: 'diego.calle@placetopay.com' },
      payment: {
        reference: 'TEST_3',
        description: 'Testing Payment',
        amount: { currency: 'COP', total: 243590 },
        dispersion: [
          {
            reference: 'TEST_3',
            description: 'Testing Payment',
            agreement: 29,
            agreementType: 'AIRLINE',
            amount: { taxes: [{ kind: 'valueAddedTax', amount: 30590 }], currency: 'COP', total: 207890 },
          },
          {
            reference: 'TEST_3',
            description: 'Testing Payment',
            agreementType: 'MERCHANT',
            amount: { currency: 'COP', total: 35700 },
          },
        ],
      },
      expiration: '2030-01-01T00:00:00+00:00',
      returnUrl: 'https://dnetix.co/ping/rtest',
      ipAddress: '127.0.0.1',
      userAgent: 'Testing',
      locale: 'es_CO',
      captureAddress: false,
      skipResult: false,
      noBuyerFill: false,
    });
  });
});
