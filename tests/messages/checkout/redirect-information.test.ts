import { describe, expect, it } from 'vitest';
import { RedirectInformation, StatusType, Token } from '../../../src/index.js';
import { fixture } from '../../mocks/fixtures.js';

const information = (name: string) => RedirectInformation.fromJSON(fixture(`redirect-information-it-parses-${name}`));

describe('RedirectInformation', () => {
  it('reads an updated session', () => {
    const response = information('a-rest-updated-response');

    expect(response.requestId).toBe(371);
    expect(response.status.type).toBe(StatusType.PENDING);
    expect(response.isSuccessful()).toBe(true);
    expect(response.isApproved()).toBe(false);
    expect(response.request?.payment?.reference).toBe('TEST_20170517_205552');
    expect(response.request?.buyer?.document).toBe('1040035000');
    expect(response.lastApprovedTransaction()).toBeUndefined();
    expect(response.lastTransaction()?.receipt).toBe('1495054597');
    expect(response.lastAuthorization).toBe('');
  });

  it('reads a created session', () => {
    const response = information('a-rest-created-response');

    expect(response.requestId).toBe(368);
    expect(response.status.type).toBe(StatusType.PENDING);
    expect(response.request?.payment?.reference).toBe('TEST_20170517_144129');
    expect(response.lastApprovedTransaction()).toBeUndefined();
    expect(response.lastTransaction()).toBeUndefined();
    expect(response.lastAuthorization).toBe('');
    expect(response.toJSON()).toHaveProperty('requestId');
  });

  it('reads a finished session', () => {
    const response = information('a-rest-finished-response');

    expect(response.requestId).toBe(360);
    expect(response.status.type).toBe(StatusType.APPROVED);
    expect(response.isApproved()).toBe(true);
    expect(response.request?.payment?.reference).toBe('TEST_20170516_154231');
    expect(response.request?.payer).toMatchObject({ name: 'Leilani', surname: 'Zulauf', email: 'dcallem88@msn.com' });
    expect(response.request?.payment?.amount).toMatchObject({ currency: 'USD', total: 0.3 });
    expect(response.lastAuthorization).toBe('2DG26929XX8381738');
    expect(response.lastTransaction()?.receipt).toBe('1447466623');
    expect(response.lastTransaction()?.franchise).toBe('PYPAL');
    expect(response.lastTransaction()?.additionalData).toEqual({ trazabilyCode: 'PAY-9BU08130ME378305MLENR4CI' });
  });

  it('reads a subscription', () => {
    const response = information('a-subscription-rest-response');

    expect(response.requestId).toBe(372);
    expect(response.isApproved()).toBe(true);
    expect(response.request?.subscription?.reference).toBe('TEST_20170517_205952');
    expect(response.request?.payer).toMatchObject({ name: 'Ulises', surname: 'Bosco', email: 'dcallem88@msn.com' });

    const token = response.subscription?.parseInstrument() as Token;
    expect(token).toBeInstanceOf(Token);
    expect(token.expiration).toBe('12/20');
    expect(token.toJSON()).toEqual({
      token: '4b85ecd661bd6b2e1e69dbd42473c52ed9209c17f5157ede301fde94f66c5a2a',
      subtoken: '0751944147051111',
      franchise: 'CR_VS',
      franchiseName: 'VISA',
      lastDigits: '1111',
      validUntil: '2020-12-15',
      installments: 1,
    });
  });

  it('reads a cancelled subscription', () => {
    const response = information('a-cancelled-subscription-rest-response');

    expect(response.requestId).toBe(373);
    expect(response.status.type).toBe(StatusType.REJECTED);
    expect(response.isSuccessful()).toBe(true);
    expect(response.isApproved()).toBe(false);
    expect(response.request?.subscription?.reference).toBe('TEST_20170517_211300');
    expect(response.subscription).toBeUndefined();
  });

  it('reads a response from SOAP', () => {
    const response = information('a-response-from-soap');

    expect(response.requestId).toBe(1847725);
    expect(typeof response.toJSON()).toBe('object');
  });
});
