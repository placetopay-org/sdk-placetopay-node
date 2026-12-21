import { describe, expect, it } from 'vitest';
import { PlacetoPayServiceError, Settings, sendRequest, type JsonObject, type Logger } from '../../src/index.js';
import { digest } from '../mocks/service-mock.js';

const ENDPOINT = 'https://checkout-test.placetopay.com/api/session';

const settingsWith = (fetch: typeof globalThis.fetch, extra: JsonObject = {}) =>
  new Settings({
    login: 'login',
    tranKey: 'tranKey',
    baseUrl: 'https://checkout-test.placetopay.com',
    fetch,
    ...extra,
  });

describe('sendRequest', () => {
  it('posts the body with the authentication as JSON', async () => {
    const requests: { url: string; init: RequestInit }[] = [];
    const fetch: typeof globalThis.fetch = (url, init) => {
      requests.push({
        url: typeof url === 'string' ? url : url instanceof Request ? url.url : url.href,
        init: init ?? {},
      });
      return Promise.resolve(new Response(JSON.stringify({ status: { status: 'OK' } })));
    };

    const response = await sendRequest(settingsWith(fetch, { headers: { 'X-Custom': '1' } }), ENDPOINT, {
      locale: 'es_CO',
    });

    expect(response).toEqual({ status: { status: 'OK' } });
    expect(requests[0].url).toBe(ENDPOINT);
    expect(requests[0].init.method).toBe('POST');
    expect(requests[0].init.headers).toMatchObject({ 'Content-Type': 'application/json', 'X-Custom': '1' });

    const body = JSON.parse(requests[0].init.body as string) as JsonObject;
    expect(body.locale).toBe('es_CO');
    expect(Object.keys(body.auth as JsonObject)).toEqual(['login', 'tranKey', 'nonce', 'seed', 'additional']);
  });

  it('returns the responses with an error status', async () => {
    const fetch: typeof globalThis.fetch = () =>
      Promise.resolve(new Response(JSON.stringify({ status: { status: 'FAILED', reason: 401 } }), { status: 401 }));
    const messages: string[] = [];
    const logger: Logger = {
      debug: (message) => void messages.push(message),
      warn: (message) => void messages.push(message),
    };

    const response = await sendRequest(settingsWith(fetch, { logger }), ENDPOINT, {});

    expect(response.status.status).toBe('FAILED');
    expect(messages).toEqual(['(PLACETOPAY_SDK) REQUEST', '(PLACETOPAY_SDK) BAD_RESPONSE']);
  });

  it('logs the response with its tokens masked', async () => {
    const token = 'faketoken12f233bd8f5d42138d681bf07ea8295429df07a4af287703e30c891';
    const fetch: typeof globalThis.fetch = () =>
      Promise.resolve(new Response(JSON.stringify({ status: { status: 'OK' }, instrument: { token: { token } } })));
    const records: [string, JsonObject | undefined][] = [];
    const logger: Logger = {
      debug: (message, context) => void records.push([message, context]),
      warn: (message, context) => void records.push([message, context]),
    };

    const response = await sendRequest(settingsWith(fetch, { logger }), ENDPOINT, {});

    expect(response.instrument.token.token).toBe(token);
    expect(JSON.stringify(records)).not.toContain(token);
    expect(records[1]).toEqual([
      '(PLACETOPAY_SDK) RESPONSE',
      { result: { status: { status: 'OK' }, instrument: { token: { token: '****c891' } } } },
    ]);
  });

  it('only describes the responses that are not JSON on the log', async () => {
    const fetch: typeof globalThis.fetch = () =>
      Promise.resolve(new Response('<html>Bad gateway</html>', { status: 502 }));
    const records: [string, JsonObject | undefined][] = [];
    const logger: Logger = {
      debug: (message, context) => void records.push([message, context]),
      warn: (message, context) => void records.push([message, context]),
    };

    await expect(sendRequest(settingsWith(fetch, { logger }), ENDPOINT, {})).rejects.toThrow(PlacetoPayServiceError);
    expect(records[1]).toEqual(['(PLACETOPAY_SDK) BAD_RESPONSE', { status: 502, result: '[not JSON, length: 24]' }]);
  });

  it('rejects with a service error when the service can not be reached', async () => {
    const cause = new TypeError('fetch failed');
    const fetch: typeof globalThis.fetch = () => Promise.reject(cause);

    await expect(sendRequest(settingsWith(fetch), ENDPOINT, {})).rejects.toMatchObject({
      name: 'PlacetoPayServiceError',
      code: 'ERR_PLACETOPAY_SERVICE',
      message: 'Error handling operation',
      cause,
    });
  });

  it('rejects with a service error when the response is not JSON', async () => {
    const fetch: typeof globalThis.fetch = () =>
      Promise.resolve(new Response('<html>Bad gateway</html>', { status: 502 }));

    const request = sendRequest(settingsWith(fetch), ENDPOINT, {});

    await expect(request).rejects.toThrow(PlacetoPayServiceError);
    await expect(request).rejects.toMatchObject({ statusCode: 502 });
  });

  it('digests with sha256 unless the algorithm is given', async () => {
    const bodies: JsonObject[] = [];
    const fetch: typeof globalThis.fetch = (_url, init) => {
      bodies.push(JSON.parse(init?.body as string) as JsonObject);
      return Promise.resolve(new Response('{}'));
    };
    const value = settingsWith(fetch, { algorithm: 'sha1' });

    await sendRequest(value, ENDPOINT, {});
    await sendRequest(value, ENDPOINT, {}, value.algorithm);

    expect(bodies[0].auth.tranKey).toBe(digest('sha256', bodies[0].auth as JsonObject, 'tranKey'));
    expect(bodies[1].auth.tranKey).toBe(digest('sha1', bodies[1].auth as JsonObject, 'tranKey'));
  });
});
