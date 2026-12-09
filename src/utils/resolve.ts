import type { FromJSON } from '../entities/entity.js';
import { PlacetoPayError } from '../errors/placetopay-error.js';
import { isPlainObject } from './object.js';

/**
 * The message itself, or parsed from an object with fromJSON() (which converts the types, as the PHP fromArray()).
 * Anything else is rejected with the error given.
 */
export function resolve<T>(value: unknown, message: FromJSON<T>, error: string): T {
  if (value instanceof message) {
    return value;
  }

  if (isPlainObject(value)) {
    return message.fromJSON(value);
  }

  throw new PlacetoPayError(error);
}
