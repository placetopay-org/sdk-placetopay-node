import { isPlainObject, type JsonObject } from '../utils/object.js';

/**
 * Every entity and message serializes as the service representation, so JSON.stringify() gives what is sent.
 */
export abstract class Entity {
  abstract toJSON(): JsonObject;
}

export interface FromJSON<T> {
  new (...args: any[]): T;
  fromJSON(data: JsonObject): T;
}

/**
 * Entity from the data of a service: an instance is kept, a non empty object is parsed with fromJSON().
 */
export function parseEntity<T>(value: unknown, entity: FromJSON<T>): T | undefined {
  if (value instanceof entity) {
    return value;
  }

  return isPlainObject(value) && Object.keys(value).length > 0 ? entity.fromJSON(value) : undefined;
}

/**
 * Entity from what a constructor receives: an instance is kept, an object is passed to the constructor.
 */
export function toEntity<T, I extends object>(
  value: T | I | null | undefined,
  entity: new (init: I) => T,
): T | undefined {
  if (value instanceof entity) {
    return value;
  }

  return isPlainObject(value) ? new entity(value) : undefined;
}

/**
 * Entities from a list of instances or objects, anything else is ignored.
 */
export function toEntities<T>(values: unknown, entity: new (init: never) => T): T[] {
  return (Array.isArray(values) ? values : [])
    .map((value) => toEntity(value, entity as new (init: object) => T))
    .filter((value): value is T => value !== undefined);
}

/**
 * Entities from the list of a service, anything else is ignored.
 */
export function parseEntities<T>(values: unknown, entity: FromJSON<T>): T[] {
  return (Array.isArray(values) ? values : [])
    .map((value) => parseEntity(value, entity))
    .filter((value): value is T => value !== undefined);
}
