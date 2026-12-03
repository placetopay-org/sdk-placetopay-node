import { createHash } from 'node:crypto';
import { RedirectRequest, Status, StatusType, type JsonObject } from '../../src/index.js';
import { fixture } from './fixtures.js';

class AuthenticationFailed extends Error {}

/**
 * fetch implementation that answers as the PlacetoPay services, with the same responses of the PHP SDK mock.
 * It keeps the body and headers of the last request to check what the SDK sent.
 */
export class RestCarrierMock {
  static readonly TRAN_KEY = 'kXf6FDYdQTH4dhwWs3Ue';

  static #instance: RestCarrierMock | undefined;

  #body: JsonObject = {};
  #headers: Record<string, string> = {};
  #url = new URL('https://checkout-test.placetopay.com');

  static instance(): RestCarrierMock {
    return (RestCarrierMock.#instance ??= new RestCarrierMock());
  }

  /**
   * The fetch to give to the client options.
   */
  static fetch(): typeof globalThis.fetch {
    return (input, init) =>
      RestCarrierMock.instance().handle(input instanceof Request ? input.url : input.toString(), init ?? {});
  }

  /**
   * Body of the last request.
   */
  get body(): JsonObject {
    return this.#body;
  }

  /**
   * Headers of the last request, with their names in lower case.
   */
  get headers(): Record<string, string> {
    return this.#headers;
  }

  response(status: number, body: JsonObject | string): Response {
    return new Response(typeof body === 'string' ? body : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  /**
   * Answers as fetch does: a rejected promise when the request fails.
   */
  handle(url: string, init: RequestInit): Promise<Response> {
    try {
      return Promise.resolve(this.process(url, init));
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  }

  private process(url: string, init: RequestInit): Response {
    this.#url = new URL(url);
    this.#body = JSON.parse(typeof init.body === 'string' ? init.body : '{}') as JsonObject;
    this.#headers = Object.fromEntries(new Headers(init.headers).entries());

    const path = this.#url.pathname;

    try {
      this.authenticate(path);
    } catch (error) {
      if (error instanceof AuthenticationFailed) {
        return this.response(401, { status: Status.quick(StatusType.FAILED, '401', error.message).toJSON() });
      }
      throw error;
    }

    return this.route(path);
  }

  protected route(path: string): Response {
    switch (path) {
      case '/api/session':
        return this.createSession();
      case '/api/transaction':
        return this.transaction();
      case '/api/collect':
        return this.collect();
      case '/api/instrument/invalidate':
        return this.invalidateToken();
      case '/api/gateway/information':
        return this.response(200, fixture('instrument-information'));
      case '/api/gateway/token':
        return this.response(200, fixture('token-information'));
    }

    const cancel = /api\/session\/(\d+)\/cancel/.exec(path);
    if (cancel) {
      return this.cancelSession(Number(cancel[1]));
    }

    const query = /api\/session\/(\d+)/.exec(path);
    if (query) {
      return this.query(Number(query[1]));
    }

    throw new Error(`No path mocked ${path}`);
  }

  private requestIdFor(reference: string): number {
    const match = /_(\d+)$/.exec(reference);

    return match ? Number(match[1]) : Math.floor(Date.now() / 1000);
  }

  private createSession(): Response {
    const request = RedirectRequest.fromJSON(this.body);

    if (request.reference === 'MAKE_EXCEPTION') {
      // As a connection error, fetch rejects
      throw new TypeError('fetch failed', { cause: new Error('Some kind of problem occurred') });
    }

    const requestId = this.requestIdFor(request.reference);

    return this.response(200, {
      status: Status.quick(StatusType.OK, '00', 'La petición se ha creado exitosamente').toJSON(),
      requestId,
      processUrl: `https://${this.#url.host}/session/${requestId}/${createHash('sha1').update(String(requestId)).digest('hex')}`,
    });
  }

  private collect(): Response {
    const request = RedirectRequest.fromJSON(this.body);
    const response = fixture(request.reference === 'PENDING' ? 'collect-pending' : 'collect-approved');

    return this.response(200, { ...response, requestId: this.requestIdFor(request.reference) });
  }

  private query(requestId: number): Response {
    if ([10008, 10009, 10010, 10011].includes(requestId)) {
      return this.response(200, fixture(`query-${requestId}`));
    }

    return this.response(200, {
      status: {
        status: 'FAILED',
        reason: 0,
        message: 'No existe la sesión que busca',
        date: Status.quick('', '').date,
      },
    });
  }

  private transaction(): Response {
    const action = this.body.action as unknown;

    switch (action) {
      case 'reverse':
        return this.reverse();
      case 'checkout':
      case 'reauthorization':
      case 'confirm':
        return this.transactionAction();
      case 'cancel':
        return this.response(200, fixture('cancel-transaction'));
      default:
        throw new Error(`No transaction action mocked ${String(action)}`);
    }
  }

  private transactionAction(): Response {
    const internalReference = this.body.internalReference as number;

    if (internalReference === 404) {
      return this.response(400, {
        status: Status.quick(
          StatusType.FAILED,
          'request_not_valid',
          'No existe la transacción que busca',
          '2025-01-21T21:20:07-05:00',
        ).toJSON(),
      });
    }

    const amount = this.body.amount ?? { currency: 'USD', total: 500 };

    return this.response(200, {
      status: Status.quick(StatusType.APPROVED, '00', 'Aprobada', '2021-11-30T09:36:00-05:00').toJSON(),
      payment: {
        status: Status.quick(StatusType.APPROVED, '00', 'Aprobada', '2021-11-30T09:35:59-05:00').toJSON(),
        internalReference: internalReference + 1,
        paymentMethod: 'visa',
        paymentMethodName: 'Visa',
        issuerName: 'JPMORGAN CHASE BANK, N.A.',
        amount: { from: amount, to: amount, factor: 1 },
        authorization: '550044',
        reference: '1122334455',
        receipt: '499435368733',
        franchise: 'PS_VS',
        refunded: false,
      },
    });
  }

  private cancelSession(requestId: number): Response {
    if (requestId !== 10012) {
      return this.response(400, {
        status: Status.quick(
          StatusType.FAILED,
          'request_not_valid',
          'No existe la sesión que busca',
          '2025-07-11T14:05:44-05:00',
        ).toJSON(),
      });
    }

    return this.response(200, fixture('cancel-session-10012'));
  }

  private invalidateToken(): Response {
    if (this.body.instrument?.token?.token === 'invalid_token') {
      return this.response(400, {
        status: Status.quick(
          StatusType.FAILED,
          'XN',
          'El token usado es inválido',
          '2022-07-27T14:51:27-05:00',
        ).toJSON(),
      });
    }

    return this.response(200, {
      status: Status.quick(
        StatusType.OK,
        '00',
        'La petición se ha procesado correctamente',
        '2022-07-27T14:51:27-05:00',
      ).toJSON(),
    });
  }

  private reverse(): Response {
    if (!this.body.internalReference) {
      return this.response(400, {
        status: {
          status: 'FAILED',
          reason: 0,
          message: 'Referencia inválida, debe ser de 1 a 32 caracteres',
          date: '2021-09-14T21:26:22-05:00',
        },
      });
    }

    return this.response(200, fixture('reverse'));
  }

  private authenticate(path: string): void {
    const auth = this.body.auth as JsonObject | undefined;

    if (!auth?.login || !auth.tranKey || !auth.seed || !auth.nonce) {
      throw new AuthenticationFailed('Autenticación fallida 106');
    }

    if (auth.additional?.['testing-auth'] === 'ERROR-200') {
      throw new AuthenticationFailed('Autenticación fallida 200');
    }

    if (auth.login === 'failed_login') {
      throw new AuthenticationFailed('Autenticación fallida 101');
    }

    const algorithms =
      path.startsWith('/api/gateway/') || path.startsWith('/gateway/') ? ['sha256'] : ['sha1', 'sha256'];
    const digests = algorithms.map((algorithm) => digest(algorithm, auth));

    if (!digests.includes(auth.tranKey as string)) {
      throw new AuthenticationFailed('Autenticación fallida 102');
    }
  }
}

/**
 * The tranKey the service expects for the authentication received.
 */
export function digest(algorithm: string, auth: JsonObject, tranKey: string = RestCarrierMock.TRAN_KEY): string {
  return createHash(algorithm)
    .update(Buffer.from(auth.nonce as string, 'base64').toString() + (auth.seed as string) + tranKey)
    .digest('base64');
}
