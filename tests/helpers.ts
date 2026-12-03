import { PlacetoPay, Settings, type JsonObject, type PlacetoPayOptions } from '../src/index.js';
import { RestCarrierMock } from './mocks/rest-carrier-mock.js';

type Overrides = Partial<Record<keyof PlacetoPayOptions, unknown>>;

/**
 * Client options pointing to the mocked service.
 */
export function options(overrides: Overrides = {}): PlacetoPayOptions {
  return {
    fetch: RestCarrierMock.fetch(),
    login: 'not_the_real_login_obviously',
    tranKey: RestCarrierMock.TRAN_KEY,
    baseUrl: 'https://checkout-test.placetopay.com',
    ...overrides,
  } as PlacetoPayOptions;
}

export function settings(overrides: Overrides = {}): Settings {
  return new Settings(options(overrides));
}

export function placetopay(overrides: Overrides = {}): PlacetoPay {
  return new PlacetoPay(options(overrides));
}

/**
 * A valid session request, with the overrides merged.
 */
export function baseRequest(overrides: JsonObject = {}): JsonObject {
  return merge(
    {
      payment: {
        reference: 'TEST_20210913_120000',
        amount: { total: 12844, currency: 'COP' },
      },
      returnUrl: 'https://dnetix.co/ping/example',
      ipAddress: '127.0.0.1',
      userAgent:
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_11_2) AppleWebKit/601.3.9 (KHTML, like Gecko) Version/9.0.2 Safari/601.3.9',
    },
    overrides,
  );
}

/**
 * Deep merge of plain objects, anything else (lists included) is replaced.
 */
export function merge(base: JsonObject, overrides: JsonObject): JsonObject {
  const isObject = (item: unknown): item is JsonObject =>
    typeof item === 'object' && item !== null && Object.getPrototypeOf(item) === Object.prototype;
  const result: JsonObject = { ...base };

  for (const [key, value] of Object.entries(overrides)) {
    const current = result[key];
    result[key] = isObject(current) && isObject(value) ? merge(current, value) : value;
  }

  return result;
}

/**
 * Body received by the mocked service on the last request, without the authentication.
 */
export function sent(): JsonObject {
  const { auth: _auth, ...body } = RestCarrierMock.instance().body;

  return body;
}
