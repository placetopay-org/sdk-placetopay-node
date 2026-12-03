import { describe, expect, it } from 'vitest';
import { Authentication, PlacetoPayError, type AuthenticationOptions } from '../../src/index.js';
import { digest } from '../mocks/rest-carrier-mock.js';

const FIXED = { seed: '2016-10-26T21:37:00+00:00', nonce: 'ifYEPnAcJbpDVR1t' };

describe('Authentication', () => {
  it('requires the login and tranKey', () => {
    expect(() => new Authentication({} as AuthenticationOptions)).toThrow(PlacetoPayError);
  });

  it('generates new authentications', () => {
    const generated = new Authentication({ login: 'login_here', tranKey: 'ABCD1234' }).toJSON();

    expect(generated.login).toBe('login_here');
    expect(generated.tranKey).not.toBe('ABCD1234');
    expect(generated.seed).not.toBe('');
    expect(generated.nonce).not.toBe('');
    expect(generated.additional).toEqual({});
  });

  it('gives the same digests of the PHP SDK', () => {
    const auth = new Authentication({ login: 'login', tranKey: 'ABCD1234', auth: FIXED });

    expect(auth.toJSON()).toEqual({
      login: 'login',
      seed: '2016-10-26T21:37:00+00:00',
      nonce: 'aWZZRVBuQWNKYnBEVlIxdA==',
      tranKey: 'NDlpEEAIe8sbKZ6mGWQrZwbyBB62J1LcyP/a/o7LRqY=',
      additional: {},
    });
    expect(new Authentication({ login: 'login', tranKey: 'ABCD1234', algorithm: 'sha1', auth: FIXED }).digest()).toBe(
      'Xi5xrRwrqPU21WE2JI4hyMaCvQ8=',
    );
  });

  it('sends a nonce the service can decode to verify the digest', () => {
    const data = new Authentication({ login: 'login', tranKey: 'ABCD1234', algorithm: 'sha1' }).toJSON();

    expect(digest('sha1', data, 'ABCD1234')).toBe(data.tranKey);
  });

  it('sends the additional authentication data', () => {
    expect(
      new Authentication({ login: 'login', tranKey: 'key', additional: { site: 'A' } }).toJSON().additional,
    ).toEqual({
      site: 'A',
    });
  });

  it('keeps the tranKey out of the JSON', () => {
    expect(JSON.stringify(new Authentication({ login: 'login', tranKey: 'a-secret' }))).not.toContain('a-secret');
  });
});
