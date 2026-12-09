import { createHash } from 'node:crypto';
import { RedirectRequest, Status, StatusType, asArray, compact, type JsonObject } from '../../src/index.js';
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
      case '/gateway/information':
        return this.gatewayInformation();
      case '/gateway/interests':
        return this.gatewayInterests();
      case '/gateway/process':
        return this.gatewayProcess();
      case '/gateway/query':
        return this.gatewayQuery();
      case '/gateway/search':
        return this.gatewaySearch();
      case '/gateway/transaction':
        return this.gatewayTransaction();
      case '/gateway/tokenize':
        return this.gatewayTokenize();
      case '/gateway/invalidate':
        return this.gatewayInvalidate();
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

  private gatewayInformation(): Response {
    const response = fixture('instrument-information');
    const dispersions = asArray<JsonObject>(this.body.dispersions);

    if (dispersions.length > 0) {
      response.dispersions = dispersions.map((dispersion) => ({
        agreementType: dispersion.payment.agreementType,
        agreement: dispersion.payment.agreement ?? null,
        reference: dispersion.payment.reference,
        credits: [
          { description: 'Cuotas sin interés', kind: 'MERCHANT_WITHOUT_INTEREST', installment: 3 },
          { description: 'Cuotas', kind: 'ISSUER_UNKNOWN', installment: 5 },
        ],
      }));
    }

    return this.response(200, response);
  }

  private gatewayInterests(): Response {
    const ok = Status.quick(
      StatusType.OK,
      '00',
      'La petición se ha procesado correctamente',
      '2021-09-22T16:08:19-05:00',
    );
    const dispersions = asArray<JsonObject>(this.body.dispersions);

    if (dispersions.length > 0) {
      const parentCredit = this.body.instrument?.credit as JsonObject | undefined;

      return this.response(200, {
        status: ok.toJSON(),
        dispersions: dispersions.map((dispersion) => {
          const credit = (dispersion.instrument?.credit as JsonObject | undefined) ?? parentCredit;
          const child = {
            agreementType: dispersion.payment.agreementType,
            agreement: dispersion.payment.agreement ?? null,
            reference: dispersion.payment.reference,
            provider: 'PAYSTUDIO',
          };

          if (!credit) {
            return {
              status: Status.quick(StatusType.FAILED, 'BR', 'No se ha provisto un tipo de crédito válido').toJSON(),
              ...child,
            };
          }

          const total = dispersion.payment.amount.total as number;

          return {
            status: ok.toJSON(),
            ...child,
            values: {
              original: total,
              installment: Math.round((total / (credit.installment as number)) * 100) / 100,
              interest: 0,
              total,
            },
            conversion: null,
            additional: { interestQueryCode: `IQC-${String(dispersion.payment.agreement ?? 'MAIN')}` },
          };
        }),
      });
    }

    const total = (this.body.payment?.amount?.total as number | undefined) ?? 0;
    const installments = (this.body.instrument?.credit?.installment as number | undefined) ?? 1;

    return this.response(200, {
      status: ok.toJSON(),
      provider: 'PAYSTUDIO',
      values: { original: total, installment: total / installments, interest: 0, total },
      conversion: null,
      additional: { interestQueryCode: 'IQC-123' },
    });
  }

  private gatewayProcess(): Response {
    const payment = (this.body.payment as JsonObject | undefined) ?? {};
    const approved = Status.quick(StatusType.APPROVED, '00', 'Aprobada', '2021-09-20T21:56:29-05:00').toJSON();
    const overrides: JsonObject = {
      reference: payment.reference ?? '',
      amount: payment.amount ?? { currency: 'USD', total: 3714 },
    };

    if (payment.reference === 'REJECTED') {
      overrides.status = Status.quick(StatusType.REJECTED, '05', 'Rechazada', '2021-09-20T21:56:29-05:00').toJSON();
      overrides.authorization = '';
    }

    if (this.body.action === 'checkin') {
      overrides.type = 'CHECKIN';
    }

    const dispersions = asArray<JsonObject>(this.body.dispersions);
    if (dispersions.length > 0) {
      overrides.dispersion = dispersions.map((child, index) => {
        const invalidCode = child.metadata?.interestQueryCode === 'INVALID';

        return {
          status: invalidCode
            ? Status.quick(StatusType.REJECTED, 'XN', 'El código de consulta de intereses no es válido').toJSON()
            : approved,
          type: 'AUTH_ONLY',
          agreement: child.payment.agreement ?? null,
          agreementType: child.payment.agreementType,
          reference: child.payment.reference,
          authorization: invalidCode ? '' : `00000${String(index)}`,
          receipt: String(456 + index),
          amount: child.payment.amount,
          refunded: false,
          paymentMethod: 'CR_VS',
          additional: compact({ installments: child.instrument?.credit?.installment }),
        };
      });
    }

    const dispersion = asArray<JsonObject>(payment.dispersion);
    if (dispersion.length > 0) {
      overrides.dispersion = dispersion.map((item, index) => ({
        status: approved,
        type: 'AUTH_ONLY',
        agreement: item.agreement ?? null,
        agreementType: item.agreementType ?? 'MERCHANT',
        authorization: `00000${String(index)}`,
        receipt: String(456 + index),
        amount: item.amount,
        refunded: false,
        paymentMethod: 'CR_VS',
      }));
    }

    return this.response(200, gatewayTransactionData(overrides));
  }

  private gatewayQuery(): Response {
    const internalReference = this.body.internalReference as number | undefined;

    if (internalReference === 404) {
      return this.response(400, {
        status: Status.quick(
          StatusType.FAILED,
          'X3',
          'No existe la transacción que busca',
          '2021-09-20T21:56:29-05:00',
        ).toJSON(),
      });
    }

    return this.response(200, gatewayTransactionData({ internalReference: String(internalReference) }));
  }

  private gatewaySearch(): Response {
    const reference = (this.body.reference as string | undefined) ?? '';

    if (reference === 'NOT_FOUND') {
      return this.response(200, {
        status: Status.quick(
          StatusType.FAILED,
          'X3',
          'No se encontraron transacciones',
          '2021-09-20T21:51:59-05:00',
        ).toJSON(),
        transactions: [],
      });
    }

    return this.response(200, {
      status: Status.quick(
        StatusType.OK,
        '00',
        'La petición se ha procesado correctamente',
        '2021-09-20T21:51:59-05:00',
      ).toJSON(),
      transactions: [
        gatewayTransactionData({
          internalReference: 453,
          reference,
          status: Status.quick(StatusType.REJECTED, '05', 'Rechazada', '2021-09-20T21:51:59-05:00').toJSON(),
        }),
        gatewayTransactionData({ internalReference: 454, reference }),
      ],
    });
  }

  private gatewayTransaction(): Response {
    const internalReference = this.body.internalReference as number;

    if (internalReference === 404) {
      return this.response(400, {
        status: Status.quick(
          StatusType.FAILED,
          'X3',
          'No existe la transacción que busca',
          '2021-09-20T21:56:29-05:00',
        ).toJSON(),
      });
    }

    const types: Record<string, string> = {
      reverse: 'REFUND',
      refund: 'REFUND',
      checkout: 'CHECKOUT',
      reauthorization: 'REAUTHORIZATION',
      confirm: 'AUTH_CONFIRM',
      cancel: 'AUTH_CANCEL',
    };
    const action = this.body.action as string;
    const type = types[action] as string | undefined;

    if (!type) {
      throw new Error(`No gateway transaction action mocked ${action}`);
    }

    return this.response(
      200,
      gatewayTransactionData(
        compact({ internalReference: internalReference + 1, type, amount: this.body.payment?.amount }),
      ),
    );
  }

  private gatewayTokenize(): Response {
    const number = (this.body.instrument?.card?.number as string | undefined) ?? '';

    if (this.body.subscription?.reference === 'REJECTED') {
      return this.response(200, {
        status: Status.quick(
          StatusType.REJECTED,
          'NV',
          'La tarjeta no pudo ser validada',
          '2021-09-22T16:08:19-05:00',
        ).toJSON(),
        provider: 'PAYSTUDIO',
      });
    }

    return this.response(200, {
      status: Status.quick(StatusType.OK, '00', 'Proceso satisfactorio', '2021-09-22T16:08:19-05:00').toJSON(),
      provider: 'PAYSTUDIO',
      instrument: {
        token: {
          token: 'e07ca9986cf0ecac8a557322ab4c4fe0e2c8d9cbab4f1ab4a0d4c5b5f4c1e6d7',
          subtoken: '8613420011350081',
          franchise: 'visa',
          franchiseName: 'Visa',
          issuerName: 'BANCO DE PRUEBAS',
          lastDigits: number.slice(-4),
          validUntil: '2029-12-31',
          bin: number.slice(0, 6),
        },
      },
    });
  }

  private gatewayInvalidate(): Response {
    const token = (this.body.instrument?.token as JsonObject | undefined) ?? {};

    if ((token.token ?? token.subtoken) === 'NOT_FOUND') {
      return this.response(400, {
        status: Status.quick(
          StatusType.FAILED,
          'XN',
          'No se ha encontrado un token con la información provista',
          '2021-09-22T16:08:19-05:00',
        ).toJSON(),
      });
    }

    return this.response(200, {
      status: Status.quick(
        StatusType.OK,
        '00',
        'La petición se ha procesado correctamente',
        '2021-09-22T16:08:19-05:00',
      ).toJSON(),
    });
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

/**
 * A transaction as the Gateway returns it, with the overrides given.
 */
export function gatewayTransactionData(overrides: JsonObject = {}): JsonObject {
  return {
    status: Status.quick(StatusType.APPROVED, '00', 'Aprobada', '2021-09-20T21:56:29-05:00').toJSON(),
    date: '2021-09-20T21:56:29-05:00',
    transactionDate: '2021-09-20T21:56:29-05:00',
    internalReference: 455,
    reference: '1945768',
    paymentMethod: 'CR_VS',
    franchise: 'visa',
    franchiseName: 'Visa',
    issuerName: 'Testing Bank',
    amount: { currency: 'USD', total: 3714 },
    conversion: { from: { currency: 'USD', total: 3714 }, to: { currency: 'USD', total: 3714 }, factor: 1 },
    authorization: '000000',
    receipt: 455,
    type: 'AUTH_ONLY',
    refunded: 'false',
    lastDigits: '0008',
    provider: 'CREDIBANCO',
    discount: null,
    processorFields: { id: 'f4ec45ea4c83039384b189df2c1a6891', b24: '000' },
    additional: {
      bin: '411076',
      expiration: '1228',
      credit: { code: '1', type: '03', groupCode: 'X', installments: 3 },
    },
    ...overrides,
  };
}
