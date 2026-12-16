import { PlacetoPayServiceError } from '../errors/placetopay-service-error.js';
import type { Settings } from '../settings.js';
import type { JsonObject } from './object.js';
import { DEFAULT_ALGORITHM, type Algorithm } from '../authentication/authentication.js';

/**
 * Sends an authenticated JSON request to the service and returns its response. The responses with an error
 * status (4xx, 5xx) are returned too, they carry the status of the operation.
 *
 * @throws PlacetoPayServiceError when the service can not be reached or its response is not JSON
 */
export async function sendRequest(
  settings: Settings,
  url: string,
  body: JsonObject,
  algorithm: Algorithm = DEFAULT_ALGORITHM,
): Promise<JsonObject> {
  let statusCode: number | undefined;
  let result: string;

  try {
    const data = { ...body, auth: settings.authentication(algorithm).toJSON() };

    settings.logger.debug('REQUEST', data);

    const response = await settings.fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...settings.headers },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(settings.timeout),
    });

    statusCode = response.status;
    result = await response.text();

    if (response.ok) {
      settings.logger.debug('RESPONSE', { result });
    } else {
      settings.logger.warn('BAD_RESPONSE', { status: statusCode, result });
    }
  } catch (error) {
    settings.logger.warn('EXCEPTION_RESPONSE', {
      error: error instanceof Error ? `${error.name}: ${error.message}` : String(error),
    });

    throw PlacetoPayServiceError.unreachable(error);
  }

  let decoded: unknown;
  let reason = 'The response is not a JSON object';

  try {
    decoded = JSON.parse(result);
  } catch (error) {
    reason = error instanceof Error ? error.message : String(error);
  }

  if (typeof decoded !== 'object' || decoded === null) {
    throw PlacetoPayServiceError.invalidResponse(statusCode, reason, result);
  }

  return decoded;
}
