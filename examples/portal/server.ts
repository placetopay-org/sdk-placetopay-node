/**
 * Local portal to try the Checkout (PlacetoPay) and Gateway operations from the browser against the sandbox.
 *
 * node --env-file=.env examples/portal/server.ts
 * (add --use-system-ca when the url is a local site with a certificate of the system keychain, as Herd's *.test)
 * Open http://127.0.0.1:8090
 */
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import {
  PlacetoPayError,
  PlacetoPayServiceError,
  type Gateway,
  type JsonObject,
  type PlacetoPay,
  type RedirectRequestInit,
} from '@placetopay/sdk-placetopay-node';
import { USER_AGENT, gateway, placetopay, reference } from '../bootstrap.ts';

const PORT = Number(process.env.PORT ?? 8090);
const PORTAL_URL = `http://127.0.0.1:${PORT}`;

// Only this page may use the portal: the hosts and origins it is served on
const HOSTS = new Set([`127.0.0.1:${PORT}`, `localhost:${PORT}`]);
const ORIGINS = new Set([...HOSTS].map((host) => `http://${host}`));
const MAX_BODY = 1_000_000;

// requestId of each session created, by the key of its returnUrl. In memory, so it is lost when the server restarts
const sessions = new Map<string, number>();

type Body = Record<string, string | undefined>;

// The clients are created on the first use, so the portal starts with only one of them configured on the .env
let checkoutClient: PlacetoPay | undefined;
let gatewayClient: Gateway | undefined;
const checkout = (): PlacetoPay => (checkoutClient ??= placetopay());
const gw = (): Gateway => (gatewayClient ??= gateway());

const card = (body: Body) => ({
  number: body.cardNumber ?? '4110760000000081',
  expiration: body.expiration ?? '12/29',
  cvv: body.cvv ?? '123',
});

const gatewayPayer = (body: Body) => ({
  documentType: body.documentType ?? 'CLRUT',
  document: body.document ?? '11.111.111-1',
  name: body.name ?? 'John',
  surname: body.surname ?? 'Doe',
  email: body.email ?? 'john.doe@example.com',
});

const gatewayPayment = (body: Body) => ({
  reference: body.reference ?? reference(),
  description: body.description ?? 'Testing direct payment',
  amount: { currency: body.currency ?? 'CLP', total: Number(body.amount ?? 15000) },
});

// Value of the form, only when it was filled
const filled = (value: string | undefined) => (value === '' ? undefined : value);

// Amount of the form, only when it was filled, for the actions where it is optional
const optionalAmount = (body: Body, currency: string) =>
  body.amount ? { currency: body.currency ?? currency, total: Number(body.amount) } : undefined;

// collect() charges without the user, so the payer is sent by the merchant
const collectPayer = (body: Body) => ({
  name: body.name ?? 'Test',
  surname: body.surname ?? 'Buyer',
  email: body.email ?? 'test@example.com',
  document: body.document ?? '1040035000',
  documentType: body.documentType ?? 'CC',
});

// The user comes back to /return/{key}, which shows the result of the session (and its token)
const session = async (init: Omit<RedirectRequestInit, 'returnUrl'>) => {
  const key = randomUUID();
  const response = await checkout().request({
    returnUrl: `${PORTAL_URL}/return/${key}`,
    ipAddress: '127.0.0.1',
    userAgent: USER_AGENT,
    ...init,
  });

  if (response.requestId) sessions.set(key, response.requestId);

  return response;
};

const sessionPayment = (body: Body, description: string) => ({
  reference: reference('DEMO'),
  description: body.description ?? description,
  amount: { currency: body.currency ?? 'COP', total: Number(body.amount ?? 50000) },
});

const routes: Record<string, (body: Body) => Promise<unknown>> = {
  // PlacetoPay (Checkout)
  '/api/placetopay/create': (body) =>
    session({
      payment: sessionPayment(body, 'Demo session'),
      // The transaction stays on PENDING_CONFIRMATION until it is confirmed or cancelled
      metadata: body.requiresConfirmation ? { requiresConfirmation: true } : undefined,
    }),

  '/api/placetopay/create-dispersion': (body) => {
    const currency = body.currency ?? 'COP';
    const principal = Number(body.principalAmount ?? 30000);
    const agreement = Number(body.agreementAmount ?? 20000);

    return session({
      payment: {
        reference: reference('DISPERSION'),
        description: body.description ?? 'Demo dispersion',
        amount: { currency, total: principal + agreement },
        dispersion: [
          { agreementType: 'MERCHANT', amount: { currency, total: principal } },
          {
            agreement: Number(body.agreement),
            agreementType: body.agreementType ?? 'MERCHANT',
            amount: { currency, total: agreement },
          },
        ],
      },
      // The transaction stays on PENDING_CONFIRMATION until it is confirmed or cancelled
      metadata: body.requiresConfirmation ? { requiresConfirmation: true } : undefined,
    });
  },

  '/api/placetopay/create-preauthorization': (body) =>
    session({ type: 'checkin', payment: sessionPayment(body, 'Demo preauthorization') }),

  // Holds the funds with a token, without redirecting the user
  '/api/placetopay/create-preauthorization-token': (body) =>
    checkout().collect({
      type: 'checkin',
      payer: collectPayer(body),
      payment: sessionPayment(body, 'Demo preauthorization with token'),
      instrument: { token: { token: body.token ?? '' } },
      ipAddress: '127.0.0.1',
      userAgent: USER_AGENT,
    }),

  '/api/placetopay/create-subscription': (body) =>
    session({
      subscription: {
        reference: body.reference ?? reference('SUB'),
        description: body.description ?? 'Demo subscription',
      },
    }),

  '/api/placetopay/query': (body) => checkout().query(Number(body.requestId)),

  '/api/placetopay/cancel': (body) => checkout().cancelSession(Number(body.requestId)),

  '/api/placetopay/collect': (body) =>
    checkout().collect({
      payer: collectPayer(body),
      payment: {
        reference: reference('COLLECT'),
        description: 'Collect via token',
        amount: { currency: body.currency ?? 'COP', total: Number(body.amount ?? 10000) },
      },
      instrument: { token: { token: body.token ?? '' } },
    }),

  '/api/placetopay/reverse': (body) => checkout().reverse(Number(body.internalReference), optionalAmount(body, 'COP')),

  '/api/placetopay/checkout': (body) =>
    checkout().checkout(Number(body.internalReference), optionalAmount(body, 'COP')),

  '/api/placetopay/reauthorize': (body) =>
    checkout().reauthorize(Number(body.internalReference), {
      currency: body.currency ?? 'COP',
      total: Number(body.amount),
    }),

  '/api/placetopay/confirm': (body) => checkout().confirm(Number(body.internalReference)),

  '/api/placetopay/cancel-transaction': (body) => checkout().cancelTransaction(Number(body.internalReference)),

  '/api/placetopay/token-information': (body) =>
    checkout().tokenInformation({ instrument: { token: { token: body.token ?? '' } } }),

  '/api/placetopay/instrument-information': (body) =>
    checkout().instrumentInformation({ instrument: { token: { token: body.token ?? '' } } }),

  '/api/placetopay/invalidate': (body) =>
    checkout().invalidateToken({ instrument: { token: { token: body.token ?? '' } } }),

  // Gateway
  '/api/gateway/information': (body) => gw().information({ instrument: { card: { number: card(body).number } } }),

  '/api/gateway/interests': (body) =>
    gw().interests({
      instrument: {
        card: card(body),
        credit: {
          installment: Number(body.installment ?? 1),
          code: filled(body.creditCode),
          type: filled(body.creditType),
          groupCode: filled(body.groupCode),
          kind: filled(body.creditKind),
        },
      },
      payment: gatewayPayment(body),
    }),

  '/api/gateway/process': (body) =>
    gw().process({
      payer: gatewayPayer(body),
      instrument: { card: card(body) },
      payment: gatewayPayment(body),
      // The transaction stays on PENDING_CONFIRMATION until it is confirmed or cancelled
      metadata: body.requiresConfirmation ? { requiresConfirmation: true } : undefined,
      ipAddress: '127.0.0.1',
      userAgent: USER_AGENT,
    }),

  '/api/gateway/process-dispersion': (body) => {
    const payment = gatewayPayment(body);
    const currency = payment.amount.currency;
    const principal = Number(body.principalAmount ?? 5000);
    const agreement = Number(body.agreementAmount ?? 10000);

    return gw().process({
      payer: gatewayPayer(body),
      instrument: { card: card(body) },
      payment: { ...payment, amount: { currency, total: principal + agreement } },
      dispersions: [
        {
          payment: {
            agreementType: 'MERCHANT',
            reference: `${payment.reference}-1`,
            amount: { currency, total: principal },
          },
        },
        {
          payment: {
            agreement: Number(body.agreement),
            agreementType: body.agreementType ?? 'MERCHANT',
            reference: `${payment.reference}-2`,
            amount: { currency, total: agreement },
          },
        },
      ],
      // The transaction stays on PENDING_CONFIRMATION until it is confirmed or cancelled
      metadata: body.requiresConfirmation ? { requiresConfirmation: true } : undefined,
      ipAddress: '127.0.0.1',
      userAgent: USER_AGENT,
    });
  },

  // Only holds the funds, capture them with checkout
  '/api/gateway/preauthorize': (body) =>
    gw().process({
      action: 'checkin',
      payer: gatewayPayer(body),
      instrument: { card: card(body) },
      payment: gatewayPayment(body),
      ipAddress: '127.0.0.1',
      userAgent: USER_AGENT,
    }),

  // Holds the funds with a token of Tokenize, without the card data
  '/api/gateway/preauthorize-token': (body) =>
    gw().process({
      action: 'checkin',
      payer: gatewayPayer(body),
      instrument: { token: { token: body.token ?? '' } },
      payment: gatewayPayment(body),
      ipAddress: '127.0.0.1',
      userAgent: USER_AGENT,
    }),

  '/api/gateway/process-token': (body) =>
    gw().process({
      payer: gatewayPayer(body),
      instrument: { token: { token: body.token ?? '' } },
      payment: gatewayPayment(body),
      ipAddress: '127.0.0.1',
      userAgent: USER_AGENT,
    }),

  '/api/gateway/tokenize': (body) =>
    gw().tokenize({
      payer: gatewayPayer(body),
      instrument: { card: card(body) },
      subscription: { reference: reference('CARD'), description: 'Main card' },
      ipAddress: '127.0.0.1',
      userAgent: USER_AGENT,
    }),

  '/api/gateway/query': (body) => gw().query(Number(body.internalReference)),

  '/api/gateway/search': (body) =>
    gw().search(body.reference ?? '', { currency: body.currency ?? 'CLP', total: Number(body.amount ?? 15000) }),

  '/api/gateway/refund': (body) =>
    gw().refund(Number(body.internalReference), {
      amount: optionalAmount(body, 'CLP'),
      authorization: body.authorization,
    }),

  '/api/gateway/checkout': (body) =>
    gw().checkout(Number(body.internalReference), {
      amount: optionalAmount(body, 'CLP'),
      authorization: body.authorization,
    }),

  '/api/gateway/reauthorize': (body) =>
    gw().reauthorize(Number(body.internalReference), {
      amount: { currency: body.currency ?? 'CLP', total: Number(body.amount) },
      authorization: body.authorization,
    }),

  '/api/gateway/confirm': (body) => gw().confirm(Number(body.internalReference)),

  '/api/gateway/cancel': (body) => gw().cancel(Number(body.internalReference)),

  '/api/gateway/reverse': (body) => gw().reverse(Number(body.internalReference), { authorization: body.authorization }),

  '/api/gateway/invalidate': (body) => gw().invalidateToken({ instrument: { token: { token: body.token ?? '' } } }),
};

// Free JSON request: the JSON goes as it is to the method of the SDK chosen
const jsonMethods: Record<string, (data: never) => Promise<unknown>> = {
  'placetopay.request': (data) => checkout().request(data),
  'placetopay.collect': (data) => checkout().collect(data),
  'placetopay.transaction': (data) => checkout().transaction(data),
  'placetopay.tokenInformation': (data) => checkout().tokenInformation(data),
  'placetopay.instrumentInformation': (data) => checkout().instrumentInformation(data),
  'placetopay.invalidateToken': (data) => checkout().invalidateToken(data),
  'gateway.process': (data) => gw().process(data),
  'gateway.information': (data) => gw().information(data),
  'gateway.interests': (data) => gw().interests(data),
  'gateway.tokenize': (data) => gw().tokenize(data),
  'gateway.transaction': (data) => gw().transaction(data),
  'gateway.invalidateToken': (data) => gw().invalidateToken(data),
};

routes['/api/json'] = (body) => {
  const method = body.method ?? '';
  if (!Object.hasOwn(jsonMethods, method)) throw new PlacetoPayError(`Unknown method ${method}`);

  return jsonMethods[method](parseJson(body.payload) as never);
};

function parseJson(value: string | undefined): JsonObject {
  try {
    return JSON.parse(value ?? '') as JsonObject;
  } catch {
    throw new PlacetoPayError('The JSON is not valid');
  }
}

function describeCause(cause: unknown): string | undefined {
  if (!(cause instanceof Error)) return undefined;
  const inner = cause.cause instanceof Error ? cause.cause : undefined;
  const code = inner && 'code' in inner ? String(inner.code) : undefined;

  return [cause.message, inner?.message, code].filter(Boolean).join(' · ');
}

async function readBody(req: IncomingMessage): Promise<Body> {
  let raw = '';
  for await (const chunk of req) {
    raw += String(chunk);
    if (raw.length > MAX_BODY) throw new PlacetoPayError('The request is too large');
  }

  try {
    return raw ? (JSON.parse(raw) as Body) : {};
  } catch {
    throw new PlacetoPayError('The request is not valid JSON');
  }
}

/**
 * The portal uses the credentials of the .env, so it rejects what does not come from its own page:
 * - Host: another domain that resolves to 127.0.0.1 (DNS rebinding) could read the responses.
 * - Origin: any page open on the browser could send a POST to the portal.
 * - Content-Type: application/json makes the browser ask first (preflight) on cross-origin requests, which the
 *   portal never allows.
 */
function rejection(req: IncomingMessage): string | undefined {
  if (!HOSTS.has(req.headers.host ?? '')) return 'Unknown host, open the portal on ' + PORTAL_URL;
  if (req.headers.origin !== undefined && !ORIGINS.has(req.headers.origin)) return 'Origin not allowed';
  if (req.method === 'POST' && !req.headers['content-type']?.startsWith('application/json')) {
    return 'The requests must be application/json';
  }

  return undefined;
}

function send(res: ServerResponse, status: number, payload: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload, null, 2));
}

const server = createServer((req, res) => {
  void (async () => {
    const rejected = rejection(req);
    if (rejected) {
      send(res, 403, { error: 'Forbidden', message: rejected });
      return;
    }

    const path = new URL(req.url ?? '/', 'http://localhost').pathname;

    if (req.method === 'GET' && path.startsWith('/return/')) {
      const requestId = sessions.get(path.slice('/return/'.length));
      res.writeHead(302, { Location: requestId ? `/?requestId=${requestId}#p2p-query` : '/?expired=1#p2p-query' });
      res.end();
      return;
    }

    if (req.method === 'GET' && path === '/') {
      // No other page may frame the portal to make the user click on it
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Frame-Options': 'DENY',
        'Content-Security-Policy': "frame-ancestors 'none'",
      });
      res.end(await readFile(new URL('index.html', import.meta.url)));
      return;
    }

    const handler = req.method === 'POST' ? routes[path] : undefined;
    if (!handler) {
      send(res, 404, { error: 'Not found' });
      return;
    }

    try {
      send(res, 200, await handler(await readBody(req)));
    } catch (error) {
      if (error instanceof PlacetoPayServiceError) {
        send(res, 502, {
          error: error.name,
          message: error.message,
          statusCode: error.statusCode,
          // The original error, for example a certificate or DNS problem
          cause: describeCause(error.cause),
        });
      } else if (error instanceof PlacetoPayError) {
        send(res, 400, { error: error.name, message: error.message });
      } else {
        // For example a missing variable on the .env
        send(res, 500, { error: 'Error', message: error instanceof Error ? error.message : String(error) });
      }
    }
  })();
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Portal running on http://127.0.0.1:${PORT}`);
});
