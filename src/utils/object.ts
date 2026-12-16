/**
 * A JSON object, as the services send and receive it.
 */
export type JsonObject = Record<string, any>;

export function isPlainObject(value: unknown): value is JsonObject {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) === Object.prototype
  );
}

/**
 * undefined, null, '', empty arrays and empty objects are empty. false, 0 and '0' are not.
 */
export function isEmpty(value: unknown): boolean {
  if (value === undefined || value === null || value === '') {
    return true;
  }

  if (Array.isArray(value)) {
    return value.length === 0;
  }

  return isPlainObject(value) && Object.keys(value).length === 0;
}

/**
 * Removes the empty values, so they are not sent to the services.
 */
export function compact(data: JsonObject): JsonObject {
  return Object.fromEntries(Object.entries(data).filter(([, value]) => !isEmpty(value)));
}

/**
 * Only the given keys of the object.
 */
export function pick(data: JsonObject, keys: readonly string[]): JsonObject {
  return Object.fromEntries(Object.entries(data).filter(([key]) => keys.includes(key)));
}
