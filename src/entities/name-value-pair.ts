import { asString } from '../utils/cast.js';
import { isPlainObject, type JsonObject } from '../utils/object.js';
import { Entity, parseEntities, toEntities } from './entity.js';

export interface NameValuePairInit {
  keyword?: string;
  value?: unknown;
  displayOn?: string;
}

export type NameValuePairList = (NameValuePair | NameValuePairInit)[] | { item: (NameValuePair | NameValuePairInit)[] };

export class NameValuePair extends Entity {
  readonly keyword: string;
  readonly value: any;
  readonly displayOn: string;

  constructor(init: NameValuePairInit = {}) {
    super();
    this.keyword = init.keyword ?? '';
    this.value = init.value ?? null;
    this.displayOn = init.displayOn ?? 'none';
  }

  static fromJSON(data: JsonObject): NameValuePair {
    return new NameValuePair({
      keyword: asString(data.keyword),
      value: data.value ?? null,
      displayOn: asString(data.displayOn, 'none'),
    });
  }

  toJSON(): JsonObject {
    return { keyword: this.keyword, value: this.value, displayOn: this.displayOn };
  }
}

/**
 * The list, or the SOAP like { item: [...] }, of NameValuePair or their objects. Anything else is ignored.
 */
export function toNameValuePairs(fields: unknown): NameValuePair[] {
  const list = isPlainObject(fields) && Array.isArray(fields.item) ? fields.item : fields;

  return toEntities(list, NameValuePair);
}

/**
 * The same as toNameValuePairs() for the data of a service.
 */
export function parseNameValuePairs(fields: unknown): NameValuePair[] {
  const list = isPlainObject(fields) && Array.isArray(fields.item) ? fields.item : fields;

  return parseEntities(list, NameValuePair);
}

/**
 * The pairs as a { keyword: value } object.
 */
export function toKeyValue(fields: readonly NameValuePair[]): JsonObject {
  return Object.fromEntries(fields.map((field) => [field.keyword, field.value]));
}
