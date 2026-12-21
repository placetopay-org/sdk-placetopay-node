import { isPlainObject, type JsonObject } from './object.js';

/**
 * Any logger with debug() and warn(), such as console or winston.
 */
export interface Logger {
  debug(message: string, context?: JsonObject): void;
  warn(message: string, context?: JsonObject): void;
}

// Values replaced completely
const SECRET_KEYS = new Set(['cvv', 'pin', 'otp', 'password']);

// Values that only keep their last 4 characters, enough to tell them apart: the tokens charge as the card does
const PARTIAL_KEYS = new Set(['token', 'subtoken']);

/**
 * Prefixes the messages and masks the sensitive data (card number, tokens, cvv, pin, otp and password)
 * before passing them to the logger given. Without a logger it does nothing.
 */
export class RedactingLogger {
  readonly #logger: Logger | undefined;

  constructor(logger?: Logger) {
    this.#logger = logger;
  }

  debug(message: string, context: JsonObject = {}): void {
    this.#logger?.debug(`(PLACETOPAY_SDK) ${message}`, redact(context));
  }

  warn(message: string, context: JsonObject = {}): void {
    this.#logger?.warn(`(PLACETOPAY_SDK) ${message}`, redact(context));
  }
}

/**
 * Masked copy of the context, wherever the sensitive data is: requests, responses and the instruments stored as
 * { keyword, value } pairs. The context given is never modified.
 */
export function redact(context: unknown): JsonObject {
  return isPlainObject(context) ? (redactValue(context) as JsonObject) : {};
}

function redactValue(value: unknown, key = '', parent = ''): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item, key, parent));
  }

  if (isPlainObject(value)) {
    const masked = Object.fromEntries(
      Object.entries(value).map(([name, item]) => [name, redactValue(item, name, key)]),
    );

    // { keyword: 'token', value: '...' }, as the subscriptions return the instrument stored
    if (typeof masked.keyword === 'string' && 'value' in masked) {
      masked.value = maskValue(masked.keyword, masked.value);
    }

    return masked;
  }

  if (key === 'number' && parent === 'card') {
    return maskPartial(value);
  }

  return maskValue(key, value);
}

function maskValue(key: string, value: unknown): unknown {
  if (value === undefined || value === null || typeof value === 'object') {
    return value;
  }

  if (SECRET_KEYS.has(key)) {
    return '***';
  }

  return PARTIAL_KEYS.has(key) ? maskPartial(value) : value;
}

function maskPartial(value: unknown): unknown {
  return typeof value === 'string' || typeof value === 'number' ? `****${String(value).slice(-4)}` : value;
}
