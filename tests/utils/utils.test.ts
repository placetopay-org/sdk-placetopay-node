import { describe, expect, it } from 'vitest';
import {
  RedactingLogger,
  asArray,
  asBoolean,
  asInteger,
  asNumber,
  asObject,
  asOptionalNumber,
  asString,
  compact,
  pick,
  redact,
  type Logger,
} from '../../src/index.js';

describe('compact', () => {
  it('removes the empty values keeping false, 0 and "0"', () => {
    expect(
      compact({ a: null, b: undefined, c: '', d: [], e: {}, f: false, g: 0, h: '0', i: 'value', j: [1], k: { x: 1 } }),
    ).toEqual({ f: false, g: 0, h: '0', i: 'value', j: [1], k: { x: 1 } });
  });
});

describe('pick', () => {
  it('keeps only the given keys', () => {
    expect(pick({ token: 'a', subtoken: 'b', cvv: '123' }, ['token', 'subtoken'])).toEqual({
      token: 'a',
      subtoken: 'b',
    });
  });
});

describe('cast', () => {
  it('converts the values received from the services', () => {
    expect(asString(123)).toBe('123');
    expect(asString(null, 'default')).toBe('default');
    expect(asString({ an: 'object' }, 'default')).toBe('default');
    expect(asNumber('1000.50')).toBe(1000.5);
    expect(asNumber('not a number', 7)).toBe(7);
    expect(asOptionalNumber('')).toBeUndefined();
    expect(asInteger('455')).toBe(455);
    expect(asInteger('abc')).toBeUndefined();
    expect(asInteger(3.9)).toBe(3);
    expect(asBoolean('false')).toBe(false);
    expect(asBoolean('TRUE')).toBe(true);
    expect(asBoolean(1)).toBe(true);
    expect(asArray('nope')).toEqual([]);
    expect(asObject([1])).toEqual({});
  });
});

describe('RedactingLogger', () => {
  const recorder = () => {
    const records: [string, string, unknown][] = [];
    const logger: Logger = {
      debug: (message, context) => void records.push(['debug', message, context]),
      warn: (message, context) => void records.push(['warn', message, context]),
    };

    return { records, logger };
  };

  it('prefixes the messages', () => {
    const { records, logger } = recorder();
    new RedactingLogger(logger).warn('BAD_RESPONSE', { status: 401 });

    expect(records).toEqual([['warn', '(PLACETOPAY_SDK) BAD_RESPONSE', { status: 401 }]]);
  });

  it('works with console', () => {
    expect(() => {
      new RedactingLogger({ debug: () => undefined, warn: () => undefined }).debug('REQUEST');
    }).not.toThrow();
  });

  it('does nothing without a logger', () => {
    expect(() => {
      new RedactingLogger().debug('REQUEST');
    }).not.toThrow();
  });

  it('masks the sensitive data without modifying the context', () => {
    const { records, logger } = recorder();
    const context = {
      instrument: {
        card: { number: '4110760000000081', expiration: '12/29', cvv: '123' },
        token: { token: 'a_token', cvv: '456' },
        otp: '987654',
        pin: '1234',
        password: 'secret',
      },
      payer: { name: 'John' },
    };

    new RedactingLogger(logger).debug('REQUEST', context);

    expect(records[0][2]).toEqual({
      instrument: {
        card: { number: '****0081', expiration: '12/29', cvv: '***' },
        token: { token: '****oken', cvv: '***' },
        otp: '***',
        pin: '***',
        password: '***',
      },
      payer: { name: 'John' },
    });
    expect(context.instrument.card.number).toBe('4110760000000081');
  });

  it('masks the instruments nested anywhere', () => {
    const cleaned = redact({ request: { dispersions: [{ instrument: { card: { number: '4110760000000081' } } }] } });

    expect(cleaned.request.dispersions[0].instrument.card.number).toBe('****0081');
    expect(redact('not an object')).toEqual({});
  });

  it('masks the tokens of the responses', () => {
    const cleaned = redact({
      result: {
        data: { token: 'faketoken12f233bd8f5d421', subtoken: 'fakesubtoken00005', lastDigits: '1111' },
        subscription: {
          instrument: [
            { keyword: 'token', value: 'faketoken12f233bd8f5d421' },
            { keyword: 'subtoken', value: 'fakesubtoken00005' },
            { keyword: 'franchise', value: 'visa' },
          ],
        },
      },
    });

    expect(cleaned.result.data).toEqual({ token: '****d421', subtoken: '****0005', lastDigits: '1111' });
    expect(cleaned.result.subscription.instrument).toEqual([
      { keyword: 'token', value: '****d421' },
      { keyword: 'subtoken', value: '****0005' },
      { keyword: 'franchise', value: 'visa' },
    ]);
  });
});
