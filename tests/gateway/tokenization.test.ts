import { describe, expect, it } from 'vitest';
import { PlacetoPayError, type ProcessRequestInit, type TokenizeRequestInit } from '../../src/index.js';
import { sent } from '../helpers.js';
import { CARD, gateway, processRequest, recordingLogger, tokenizeRequest } from './helpers.js';

const tokenize = (overrides: Parameters<typeof tokenizeRequest>[0] = {}) =>
  gateway().tokenize(tokenizeRequest(overrides) as TokenizeRequestInit);

describe('Gateway tokenization', () => {
  it('tokenizes a card', async () => {
    const response = await tokenize();

    expect(response.isTokenized()).toBe(true);
    expect(response.status.isSuccessful()).toBe(true);
    expect(response.provider).toBe('PAYSTUDIO');
    expect(response.token).toMatchObject({
      token: 'e07ca9986cf0ecac8a557322ab4c4fe0e2c8d9cbab4f1ab4a0d4c5b5f4c1e6d7',
      franchise: 'visa',
      bin: '411076',
      lastDigits: '0081',
    });

    expect(sent().instrument.card).toEqual({ number: '4110760000000081', expiration: '12/29', cvv: '123' });
    expect(sent().subscription).toEqual({ reference: 'CARD_1', description: 'Testing tokenization' });
    expect(sent().payer.documentType).toBe('CLRUT');
    expect(sent()).not.toHaveProperty('payment');
  });

  it('charges with the token obtained', async () => {
    const token = (await tokenize()).token;

    const response = await gateway().process(
      processRequest({ instrument: { card: null, token: { token: token?.token } } }) as ProcessRequestInit,
    );

    expect(response.isApproved()).toBe(true);
    expect(sent().instrument.token.token).toBe(token?.token);
  });

  it('reads a card that could not be tokenized', async () => {
    const response = await tokenize({ subscription: { reference: 'REJECTED' } });

    expect(response.isTokenized()).toBe(false);
    expect(response.isRejected()).toBe(true);
    expect(response.status.reason).toBe('NV');
    expect(response.token).toBeUndefined();
  });

  it('requires the card number', async () => {
    await expect(gateway().tokenize({ instrument: { token: { token: 'a_token' } } })).rejects.toThrow(
      new PlacetoPayError('The instrument card number is required to tokenize'),
    );
  });

  it('does not log the card data', async () => {
    const logger = recordingLogger();

    await gateway({ logger }).tokenize(tokenizeRequest() as TokenizeRequestInit);

    const logged = JSON.stringify(logger.records);
    expect(logged).not.toContain('4110760000000081');
    expect(logged).not.toContain('"123"');
    expect(logger.records[0][1]?.instrument.card.number).toBe('****0081');
  });

  it('invalidates a token', async () => {
    const token = (await tokenize()).token;

    const response = await gateway().invalidateToken({ instrument: { token } });

    expect(response.isSuccessful()).toBe(true);
    expect(sent().instrument).toEqual({ token: { token: token?.token, subtoken: token?.subtoken } });
  });

  it('invalidates a subtoken', async () => {
    const response = await gateway().invalidateToken({ instrument: { token: { subtoken: '8613420011350081' } } });

    expect(response.isSuccessful()).toBe(true);
    expect(sent().instrument).toEqual({ token: { subtoken: '8613420011350081' } });
  });

  it('reads a token that does not exist', async () => {
    const response = await gateway().invalidateToken({ instrument: { token: { token: 'NOT_FOUND' } } });

    expect(response.isSuccessful()).toBe(false);
    expect(response.status.message).toBe('No se ha encontrado un token con la información provista');
  });

  it('requires the token to invalidate', async () => {
    await expect(gateway().invalidateToken({ instrument: { card: CARD } })).rejects.toThrow(
      'The instrument token or subtoken is required',
    );
  });
});
