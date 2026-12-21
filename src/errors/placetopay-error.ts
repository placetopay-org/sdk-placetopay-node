/**
 * Invalid data given to the SDK, raised before calling the service.
 */
export class PlacetoPayError extends Error {
  readonly code: string = 'ERR_PLACETOPAY';

  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = new.target.name;
  }
}
