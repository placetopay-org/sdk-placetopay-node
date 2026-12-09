import { describe, expect, it } from 'vitest';
import { GatewayAction, StatusType, type ProcessRequestInit, type TokenizeRequestInit } from '../../src/index.js';
import { sent } from '../helpers.js';
import { gateway, processRequest, tokenizeRequest } from './helpers.js';

describe('Gateway transaction actions', () => {
  it('holds the funds and captures them', async () => {
    const client = gateway();

    const response = await client.process(processRequest({ action: 'checkin' }) as ProcessRequestInit);
    expect(sent().action).toBe('checkin');
    expect(response.type).toBe('CHECKIN');

    const capture = await client.checkout(response.internalReference ?? 0, {
      amount: { currency: 'CLP', total: 12000 },
    });
    expect(sent()).toEqual({
      internalReference: 455,
      action: 'checkout',
      payment: { amount: { currency: 'CLP', total: 12000 } },
    });
    expect(capture.isApproved()).toBe(true);
    expect(capture.type).toBe('CHECKOUT');
    expect(capture.internalReference).toBe(456);

    await client.reauthorize(455, { amount: { currency: 'CLP', total: 20000 } });
    expect(sent().action).toBe('reauthorization');
    expect(sent()).not.toHaveProperty('authorization');
  });

  it('holds the funds with a token', async () => {
    const client = gateway();
    const token = (await client.tokenize(tokenizeRequest() as TokenizeRequestInit)).token;

    const response = await client.process(
      processRequest({
        action: 'checkin',
        instrument: { card: null, token: { token: token?.token } },
      }) as ProcessRequestInit,
    );

    expect(sent().action).toBe('checkin');
    expect(sent().instrument).toEqual({ token: { token: token?.token } });
    expect(response.type).toBe('CHECKIN');
    expect(
      (
        await client.checkout(response.internalReference ?? 0, { amount: { currency: 'CLP', total: 12000 } })
      ).isApproved(),
    ).toBe(true);
  });

  it('sends the authorization of the original transaction', async () => {
    const client = gateway();
    const amount = { currency: 'CLP', total: 3000 };

    await client.reverse(455, { authorization: '000000' });
    expect(sent()).toEqual({ internalReference: 455, action: 'reverse', authorization: '000000' });

    await client.refund(455, { amount, authorization: '000001' });
    expect(sent()).toMatchObject({ authorization: '000001', payment: { amount } });

    await client.refund(455, { authorization: '000002' });
    expect(sent().authorization).toBe('000002');
    expect(sent()).not.toHaveProperty('payment');

    await client.checkout(455, { amount, authorization: '000003' });
    expect(sent()).toEqual({
      internalReference: 455,
      action: 'checkout',
      authorization: '000003',
      payment: { amount },
    });

    await client.reauthorize(455, { amount, authorization: '000004' });
    expect(sent().authorization).toBe('000004');
  });

  it('reverses and refunds transactions', async () => {
    const client = gateway();

    expect((await client.reverse(455)).isApproved()).toBe(true);
    expect(sent()).toEqual({ internalReference: 455, action: 'reverse' });

    expect((await client.refund(455, { amount: { currency: 'CLP', total: 3000 } })).isApproved()).toBe(true);
    expect(sent()).toMatchObject({ action: 'refund', payment: { amount: { total: 3000 } } });

    await client.confirm(455);
    expect(sent().action).toBe('confirm');
    await client.cancel(455);
    expect(sent().action).toBe('cancel');
  });

  it('accepts a transaction request', async () => {
    await gateway().transaction({ internalReference: 455, action: GatewayAction.REFUND });

    expect(sent()).toEqual({ internalReference: 455, action: 'refund' });
  });

  it('reads a failed action', async () => {
    const response = await gateway().reverse(404);

    expect(response.isSuccessful()).toBe(false);
    expect(response.status.type).toBe(StatusType.FAILED);
  });
});
