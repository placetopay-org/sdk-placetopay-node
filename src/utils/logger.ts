import { isPlainObject, type JsonObject } from './object.js';

/**
 * Any logger with debug() and warn(), such as console or winston.
 */
export interface Logger {
  debug(message: string, context?: JsonObject): void;
  warn(message: string, context?: JsonObject): void;
}

const MASKED_PATHS = [['card', 'cvv'], ['token', 'cvv'], ['pin'], ['otp'], ['password']];

/**
 * Prefixes the messages and masks the sensitive instrument data (card number, cvv, pin, otp and password)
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
 * Masked copy of the context, the instruments are masked wherever they are. The context given is never modified.
 */
export function redact(context: unknown): JsonObject {
  if (!isPlainObject(context)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(context).map(([key, value]) => {
      if (isPlainObject(value)) {
        return [key, key === 'instrument' ? maskInstrument(value) : redact(value)];
      }

      return [key, Array.isArray(value) ? value.map((item) => (isPlainObject(item) ? redact(item) : item)) : value];
    }),
  );
}

function maskInstrument(instrument: JsonObject): JsonObject {
  const masked: JsonObject = structuredClone(instrument);

  if (masked.card?.number !== undefined && masked.card?.number !== null) {
    masked.card.number = `****${String(masked.card.number).slice(-4)}`;
  }

  for (const path of MASKED_PATHS) {
    const last = path[path.length - 1];
    let target: unknown = masked;

    for (const segment of path.slice(0, -1)) {
      target = isPlainObject(target) ? target[segment] : undefined;
    }

    if (isPlainObject(target) && last in target) {
      target[last] = '***';
    }
  }

  return masked;
}
