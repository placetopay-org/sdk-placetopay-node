import { describe, expect, it } from 'vitest';
import { CreditOption, InstrumentInformation, InstrumentRequest, StatusType } from '../../src/index.js';
import { placetopay, sent } from '../helpers.js';

const TOKEN = 'faketoken12f233bd8f5d42138d681bf07ea8295429df07a4af287703e30c891';

describe('PlacetoPay instrument operations', () => {
  it('invalidates a token', async () => {
    const response = await placetopay().invalidateToken({ locale: 'en_US', instrument: { token: { token: TOKEN } } });

    expect(sent()).toEqual({ instrument: { token: { token: TOKEN } }, locale: 'en_US' });
    expect(response.isSuccessful()).toBe(true);
    expect(response.status.type).toBe(StatusType.OK);
  });

  it('invalidates a subtoken', async () => {
    await placetopay().invalidateToken({ instrument: { token: { subtoken: '8740257204881112' } } });

    expect(sent()).toEqual({ instrument: { token: { subtoken: '8740257204881112' } } });
  });

  it('reads an invalid token', async () => {
    const response = await placetopay().invalidateToken({ instrument: { token: { token: 'invalid_token' } } });

    expect(response.isSuccessful()).toBe(false);
    expect(response.status.reason).toBe('XN');
  });

  it('obtains the instrument information', async () => {
    const response = await placetopay().instrumentInformation(
      new InstrumentRequest({ instrument: { token: { token: TOKEN } } }),
    );

    expect(response.isSuccessful()).toBe(true);
    expect(response).toMatchObject({
      provider: 'CREDIBANCO',
      serviceCode: 'CR_VS',
      cardType: 'C',
      cardTypes: ['C', 'R', 'P'],
      threeDS: 'optional',
      requireCvv2: true,
      requireOtp: false,
      requirePin: false,
    });

    const credit = response.credits[0];
    expect(credit).toBeInstanceOf(CreditOption);
    expect(credit.description).toBe('Cuotas');
    expect(credit.installments).toEqual([1, 2, 3, 6, 12]);
    expect(credit.toCredit(6).toJSON()).toEqual({ code: '0', type: '00', groupCode: 'C', installment: 6 });
  });

  it('reads the requirements as spelled by the specification', () => {
    const information = InstrumentInformation.fromJSON({
      status: { status: 'OK', reason: '00' },
      requiereOtp: true,
      requiereCvv2: 'false',
    });

    expect(information.requireOtp).toBe(true);
    expect(information.requireCvv2).toBe(false);
    expect(information.toJSON()).toMatchObject({ requireOtp: true, requireCvv2: false });
  });

  it('obtains the token information', async () => {
    const response = await placetopay().tokenInformation({ instrument: { token: { token: TOKEN } } });

    expect(response.isSuccessful()).toBe(true);
    expect(response.id).toBe(1);
    expect(response.type).toBe('card');
    expect(response.token).toMatchObject({
      token: TOKEN,
      subtoken: 'fakesubtoken00005',
      bin: '411111',
      lastDigits: '1111',
      owner: 'John Doe',
      validUntil: '12/29',
    });
    expect(response.toJSON().data.type).toBe('card');
  });

  it('requires a token or subtoken', async () => {
    await expect(placetopay().tokenInformation({ instrument: { token: {} } })).rejects.toThrow(
      'The instrument token or subtoken is required',
    );
    await expect(placetopay().invalidateToken({} as never)).rejects.toThrow(
      'The instrument token or subtoken is required',
    );
  });

  it('rejects anything but a request or its object', async () => {
    await expect(placetopay().instrumentInformation('token' as never)).rejects.toThrow('Wrong instrument request');
  });
});
