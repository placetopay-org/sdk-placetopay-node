import { Authentication, DEFAULT_ALGORITHM, type Algorithm } from './authentication/authentication.js';
import { PlacetoPayError } from './errors/placetopay-error.js';
import { RedactingLogger, type Logger } from './utils/logger.js';
import type { JsonObject } from './utils/object.js';

export const ALGORITHMS: readonly Algorithm[] = ['sha256', 'sha1'];

export interface PlacetoPayOptions {
  login: string;
  tranKey: string;
  baseUrl: string;
  /**
   * Milliseconds to wait for the service, 15000 by default.
   */
  timeout?: number;
  headers?: Record<string, string>;
  authAdditional?: JsonObject;
  /**
   * tranKey digest, sha256 by default. Checkout still accepts sha1.
   */
  algorithm?: Algorithm;
  /**
   * fetch implementation, the global one by default. Useful to set a proxy or TLS options
   * (with an undici dispatcher) or to mock the service.
   */
  fetch?: typeof globalThis.fetch;
  /**
   * Logger with debug() and warn(), such as console or winston. Nothing is logged by default.
   */
  logger?: Logger;
}

/**
 * The options of a client, validated.
 */
export class Settings {
  readonly baseUrl: string;
  readonly timeout: number;
  readonly login: string;
  readonly headers: Record<string, string>;
  readonly algorithm: Algorithm;
  readonly fetch: typeof globalThis.fetch;
  readonly logger: RedactingLogger;
  readonly #tranKey: string;
  readonly #authAdditional: JsonObject;

  constructor(options: PlacetoPayOptions) {
    if (!options.login || !options.tranKey) {
      throw new PlacetoPayError('No login or tranKey provided');
    }

    if (typeof options.baseUrl !== 'string' || !URL.canParse(options.baseUrl)) {
      throw new PlacetoPayError('No service URL provided to use');
    }

    const algorithm = options.algorithm ?? DEFAULT_ALGORITHM;
    if (!ALGORITHMS.includes(algorithm)) {
      throw new PlacetoPayError(`The algorithm must be one of: ${ALGORITHMS.join(', ')}`);
    }

    this.baseUrl = options.baseUrl.endsWith('/') ? options.baseUrl : `${options.baseUrl}/`;
    this.timeout = options.timeout ?? 15_000;
    this.login = options.login;
    this.#tranKey = options.tranKey;
    this.headers = options.headers ?? {};
    this.#authAdditional = options.authAdditional ?? {};
    this.algorithm = algorithm;
    this.fetch = options.fetch ?? globalThis.fetch;
    this.logger = new RedactingLogger(options.logger);
  }

  /**
   * Kept private so it does not show up when the settings are logged.
   */
  get tranKey(): string {
    return this.#tranKey;
  }

  /**
   * URL of an endpoint of the service.
   */
  url(endpoint = ''): string {
    return this.baseUrl + endpoint;
  }

  authentication(algorithm: Algorithm = this.algorithm): Authentication {
    return new Authentication({
      login: this.login,
      tranKey: this.#tranKey,
      additional: this.#authAdditional,
      algorithm,
    });
  }
}
