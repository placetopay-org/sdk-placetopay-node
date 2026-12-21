import { PlacetoPayError } from './placetopay-error.js';

/**
 * The service could not be reached or its response could not be read. The original error is on cause.
 * The operations rejected by the service are not errors, they come as a response with its status.
 */
export class PlacetoPayServiceError extends PlacetoPayError {
  override readonly code: string = 'ERR_PLACETOPAY_SERVICE';
  readonly statusCode: number | undefined;

  constructor(message: string, options?: ErrorOptions & { statusCode?: number }) {
    super(message, options);
    this.statusCode = options?.statusCode;
  }

  static unreachable(cause: unknown): PlacetoPayServiceError {
    return new PlacetoPayServiceError('Error handling operation', { cause });
  }

  static invalidResponse(statusCode: number | undefined, reason: string, body: string): PlacetoPayServiceError {
    return new PlacetoPayServiceError(
      `Invalid response from service [status: ${statusCode ?? 'unknown'}] [error: ${reason}] [length: ${Buffer.byteLength(body)}]`,
      { statusCode },
    );
  }
}
