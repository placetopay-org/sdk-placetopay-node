/**
 * Conversions of the values received from the services, which may come as a string or a number.
 */

/**
 * Strings, numbers, booleans and bigints as text, anything else gives the fallback.
 */
export function asString(value: unknown, fallback = ''): string {
  return asOptionalString(value) ?? fallback;
}

export function asOptionalString(value: unknown): string | undefined {
  switch (typeof value) {
    case 'string':
      return value;
    case 'number':
    case 'boolean':
    case 'bigint':
      return String(value);
    default:
      return undefined;
  }
}

export function asNumber(value: unknown, fallback = 0): number {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }

  const number = Number(value);

  return Number.isNaN(number) ? fallback : number;
}

export function asOptionalNumber(value: unknown): number | undefined {
  return value === undefined || value === null || value === '' ? undefined : asNumber(value);
}

/**
 * Integer when the value is numeric, undefined otherwise.
 */
export function asInteger(value: unknown): number | undefined {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? Math.trunc(value) : undefined;
  }

  return typeof value === 'string' && value.trim() !== '' && !Number.isNaN(Number(value))
    ? Math.trunc(Number(value))
    : undefined;
}

/**
 * Accepts the booleans and their string representations ('true', '1', 'yes', 'on').
 */
export function asBoolean(value: unknown): boolean {
  if (typeof value === 'string') {
    return ['1', 'true', 'yes', 'on'].includes(value.trim().toLowerCase());
  }

  return Boolean(value);
}

export function asArray<T = unknown>(value: unknown): T[] {
  return Array.isArray(value) ? value : [];
}

export function asObject(value: unknown): Record<string, any> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? { ...value } : {};
}
