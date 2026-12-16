import { createHash, randomBytes } from 'node:crypto';
import { PlacetoPayError } from '../errors/placetopay-error.js';
import { isoDate } from '../utils/date.js';
import type { JsonObject } from '../utils/object.js';

export type Algorithm = 'sha256' | 'sha1';

export const DEFAULT_ALGORITHM: Algorithm = 'sha256';

export interface AuthenticationOptions {
  login: string;
  tranKey: string;
  /**
   * sha256 by default.
   */
  algorithm?: Algorithm;
  additional?: JsonObject;
  /**
   * Fixed seed and nonce (the nonce as plain text), otherwise they are generated.
   */
  auth?: { seed: string; nonce: string };
}

/**
 * Generates the authentication sent with every request: login, tranKey digest, nonce and seed.
 */
export class Authentication {
  readonly login: string;
  readonly additional: JsonObject;
  readonly algorithm: Algorithm;
  readonly #tranKey: string;
  readonly #auth: { seed: string; nonce: string };

  constructor(options: AuthenticationOptions) {
    if (!options.login || !options.tranKey) {
      throw new PlacetoPayError('No login or tranKey provided on authentication');
    }

    this.login = options.login;
    this.#tranKey = options.tranKey;
    this.algorithm = options.algorithm ?? DEFAULT_ALGORITHM;
    this.additional = options.additional ?? {};
    // As in the PHP SDK, the generated nonce is kept encoded, the service decodes the one received once
    this.#auth = options.auth ?? { seed: isoDate(), nonce: encode(randomBytes(16).toString('hex')) };
  }

  /**
   * The nonce as it is sent (base64), or as it is digested.
   */
  nonce(encoded = true): string {
    return encoded ? encode(this.#auth.nonce) : this.#auth.nonce;
  }

  seed(): string {
    return this.#auth.seed;
  }

  /**
   * Digest of nonce + seed + tranKey with the algorithm, base64 encoded.
   */
  digest(): string {
    return createHash(this.algorithm)
      .update(this.nonce(false) + this.seed() + this.#tranKey)
      .digest('base64');
  }

  toJSON(): JsonObject {
    return {
      login: this.login,
      tranKey: this.digest(),
      nonce: this.nonce(),
      seed: this.seed(),
      additional: this.additional,
    };
  }
}

function encode(value: string): string {
  return Buffer.from(value).toString('base64');
}
