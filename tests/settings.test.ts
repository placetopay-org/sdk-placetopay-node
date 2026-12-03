import { describe, expect, it } from 'vitest';
import { PlacetoPayError, Settings } from '../src/index.js';
import { settings } from './helpers.js';

describe('Settings', () => {
  it('fails if no login provided', () => {
    expect(() => settings({ login: null })).toThrow(PlacetoPayError);
  });

  it('fails if no base url provided', () => {
    expect(() => settings({ baseUrl: null })).toThrow('No service URL provided to use');
    expect(() => settings({ baseUrl: 'not a url' })).toThrow(PlacetoPayError);
  });

  it('rejects an unknown algorithm', () => {
    expect(() => settings({ algorithm: 'md5' })).toThrow('The algorithm must be one of: sha256, sha1');
  });

  it('builds the urls of the endpoints', () => {
    expect(settings().url('api/session')).toBe('https://checkout-test.placetopay.com/api/session');
    expect(settings({ baseUrl: 'https://checkout-test.placetopay.com/' }).url('api/session')).toBe(
      'https://checkout-test.placetopay.com/api/session',
    );
  });

  it('has defaults', () => {
    const defaults = new Settings({ login: 'login', tranKey: 'key', baseUrl: 'https://checkout-test.placetopay.com' });

    expect(defaults.timeout).toBe(15_000);
    expect(defaults.algorithm).toBe('sha256');
    expect(defaults.headers).toEqual({});
    expect(defaults.fetch).toBe(globalThis.fetch);
  });

  it('keeps the tranKey out of the logs and the JSON', () => {
    const value = settings({ tranKey: 'a-secret-tran-key' });

    expect(value.tranKey).toBe('a-secret-tran-key');
    expect(JSON.stringify(value)).not.toContain('a-secret-tran-key');
    expect(Object.keys(value)).not.toContain('tranKey');
  });
});
