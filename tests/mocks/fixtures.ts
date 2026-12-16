import { readFileSync } from 'node:fs';
import type { JsonObject } from '../../src/index.js';

/**
 * Reads a JSON file of tests/mocks/fixtures: responses and data taken from the PHP SDK tests.
 */
export function fixture(name: string): JsonObject {
  return JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8')) as JsonObject;
}
