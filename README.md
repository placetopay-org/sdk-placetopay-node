# PlacetoPay Node.js SDK

Connect with the PlacetoPay Checkout service (payments with redirection) and the Gateway API (direct payments) from
Node.js, with TypeScript types included.

To see more comprehensive examples of how it works refer to the [examples](examples).

## Installation

Requires Node.js 24 or higher.

```sh
npm install @placetopay/sdk-placetopay-node
```

It works with ES modules and CommonJS:

```ts
import { PlacetoPay, Gateway } from '@placetopay/sdk-placetopay-node';
// const { PlacetoPay, Gateway } = require('@placetopay/sdk-placetopay-node');
```

## Usage

Create a client with the configuration required for that instance.

```ts
const placetopay = new PlacetoPay({
  login: 'YOUR_LOGIN', // Provided by PlacetoPay
  tranKey: 'YOUR_TRANSACTIONAL_KEY', // Provided by PlacetoPay
  baseUrl: 'https://THE_BASE_URL_TO_POINT_AT',
  timeout: 10000, // (optional) milliseconds, 15000 by default
  algorithm: 'sha256', // (optional) tranKey digest, sha256 by default as documented, sha1 is still accepted by Checkout
  logger: console, // (optional) any object with debug() and warn(), nothing is logged by default
});
```

The `api/gateway/*` operations (`tokenInformation()`, `instrumentInformation()`) always digest with sha256, the service
rejects sha1 there.

Every operation returns a Promise. The requests take plain objects, as in the examples below, or the instances of the
request classes (`new RedirectRequest({...})`, `RedirectRequest.fromJSON(data)`). The responses expose their data as
properties and can be turned back into JSON with `toJSON()` (or `JSON.stringify()`).

### Errors

- `PlacetoPayError` (`code` `ERR_PLACETOPAY`): the request is not valid, for example a payment without the required
  data. Nothing was sent.
- `PlacetoPayServiceError` (`code` `ERR_PLACETOPAY_SERVICE`): the service could not be reached, took longer than the
  `timeout` or answered something unexpected. `statusCode` has the HTTP status, when there is one, and `cause` the
  original error.

A response with a `FAILED` or `REJECTED` status is not an error, check it with `isSuccessful()`, `isApproved()` or
`isRejected()`.

```ts
try {
  const response = await placetopay.query(requestId);
} catch (error) {
  if (error instanceof PlacetoPayServiceError) {
    // Try again later
  }
}
```

### Creating a new Payment Request to obtain a Session Payment URL

Just provide the information of the payment and you will get a process url if it is successful. This example uses the
MINIMUM INFORMATION, to see the full structure refer to the documentation or to
[examples/placetopay/payment.ts](examples/placetopay/payment.ts).

```ts
const reference = 'COULD_BE_THE_PAYMENT_ORDER_ID';

const response = await placetopay.request({
  payment: {
    reference,
    description: 'Testing payment',
    amount: { currency: 'USD', total: 120 },
  },
  expiration: new Date(Date.now() + 2 * 24 * 3_600_000).toISOString(), // (optional) one day by default
  returnUrl: `https://example.com/response?reference=${reference}`,
  ipAddress: '127.0.0.1',
  userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
});

if (response.isSuccessful()) {
  // STORE THE response.requestId and response.processUrl on your DB associated with the payment order
  // Redirect the client to the processUrl or display it on the JS extension
  response.processUrl;
} else {
  // There was some error so check the message and log it
  response.status.message;
}
```

### Obtain information about a previously created session

```ts
const response = await placetopay.query(requestId);

if (response.isApproved()) {
  // The payment has been approved
  response.lastApprovedTransaction()?.authorization;
} else {
  response.status.status; // PENDING, REJECTED...
}
```

### Notifications

PlacetoPay notifies the status changes of a session to the `notificationUrl`. Pass the JSON body to
`readNotification()` and check the signature before trusting it, see
[examples/placetopay/notification.ts](examples/placetopay/notification.ts).

```ts
const notification = placetopay.readNotification(body);

if (notification.isValid() && notification.isApproved()) {
  // Release the product of notification.reference
}
```

### Refund a transaction

Without an amount the whole transaction is refunded, with one only that part.

```ts
await placetopay.reverse(internalReference);
await placetopay.reverse(internalReference, { currency: 'COP', total: 3000 });
```

### Cancel a session

Cancels a session the user has not completed, its status changes to `REJECTED`.

```ts
const response = await placetopay.cancelSession(requestId);

if (response.isSuccessful()) {
  response.session?.status.status; // REJECTED
}
```

### Preauthorization (checkin, reauthorization and checkout)

Create the session with `type` set to `checkin`; once approved, the funds are held and the transaction can be adjusted
or captured with its `internalReference`.

```ts
await placetopay.request({
  type: 'checkin',
  payment: { reference, description: 'Hotel', amount: { currency: 'USD', total: 500 } },
  // returnUrl, ipAddress, userAgent...
});

// Adjust the held amount
await placetopay.reauthorize(internalReference, { currency: 'USD', total: 700 });

// Capture it, a total of 0 releases the held funds
const response = await placetopay.checkout(internalReference, { currency: 'USD', total: 650 });
response.isApproved();
response.payment; // The resulting transaction
```

### Confirm or cancel a transaction

Sessions created with `metadata: { requiresConfirmation: true }` leave the transaction in `PENDING_CONFIRMATION` until
the merchant decides.

```ts
await placetopay.confirm(internalReference);
await placetopay.cancelTransaction(internalReference);
```

Every transaction action, including `reverse`, can also be sent with
`placetopay.transaction({ internalReference: 123, action: TransactionAction.CHECKOUT, amount: {...} })`.

### Tokens

Use the token (or subtoken) obtained in a subscription session.

```ts
const instrument = { instrument: { token: { token } } };

// Franchise, last digits, bin, expiration and owner
const { token: information } = await placetopay.tokenInformation(instrument);
information?.bin;

// Card type, credits and installments available to pay with the token
const { credits } = await placetopay.instrumentInformation(instrument);
credits[0].installments; // [1, 2, 3, ...]

// Charge with the chosen credit and installments, without them a single installment is charged
await placetopay.collect({
  // payer, payment, ipAddress, userAgent...
  instrument: { token: { token }, credit: credits[0].toCredit(3) },
});

// The token can no longer be used
(await placetopay.invalidateToken(instrument)).isSuccessful();
```

## Gateway: direct payments

`Gateway` charges a card or a token without redirecting the user. It takes the same options, with the `baseUrl` of the
Gateway API (not Checkout) and the credentials of a site enabled for it. Its requests are always digested with sha256.

Sending the card data requires the merchant to be PCI DSS compliant. The cvv, pin, otp and password are masked on the
logs, on the requests and on the responses; the card number and the tokens keep only their last 4 characters.

```ts
const gateway = new Gateway({
  login: 'YOUR_LOGIN',
  tranKey: 'YOUR_TRANSACTIONAL_KEY',
  baseUrl: 'https://THE_GATEWAY_URL',
});

const card = { number: '4110760000000081', expiration: '12/29', cvv: '123' };

// Credits and installments available for the card (a token works too)
const credit = (await gateway.information({ instrument: { card } })).credits[0].toCredit(3);

// Value of each installment
const { installment } = await gateway.interests({
  instrument: { card, credit },
  payment: { reference, amount: { currency: 'CLP', total: 15000 } },
});

// Charge it, with action: 'checkin' the funds are only held
const transaction = await gateway.process({
  payer: { documentType: 'CLRUT', document: '11.111.111-1', name: 'John', surname: 'Doe', email: 'john@doe.com' },
  instrument: { card, credit },
  payment: { reference, description: 'Order', amount: { currency: 'CLP', total: 15000 } },
  ipAddress: '127.0.0.1',
  userAgent: 'Mozilla/5.0 ...',
});

transaction.isApproved();
transaction.internalReference; // Store it to operate the transaction later
transaction.processUrl; // When the payment needs the user on another page (3DS, OTP...)
```

### Mall (dispersion)

Send the agreements on `dispersions`, each one comes back with its own credits and interests. The credit of each
agreement goes on its own `credit`, without one the credit of the parent applies.

```ts
const payment = { reference, amount: { currency: 'CLP', total: 1500 } };
const principal = {
  payment: { agreementType: 'MERCHANT', reference: `${reference}-1`, amount: { currency: 'CLP', total: 500 } },
};
const store = {
  payment: {
    agreement: 12,
    agreementType: 'MERCHANT',
    reference: `${reference}-2`,
    amount: { currency: 'CLP', total: 1000 },
  },
};

// DispersionInformation per agreement
const information = await gateway.information({ instrument: { card }, payment, dispersions: [principal, store] });
const withCredit = { ...store, credit: information.dispersions[1].credits[0].toCredit(3) };

// undefined (or null) for the principal merchant
const interests = await gateway.interests({ instrument: { card }, payment, dispersions: [principal, withCredit] });
interests.dispersionFor(12)?.installment;

// Charge each store with the installments queried: same reference, amount and credit, plus the interestQueryCode of
// its query, the Gateway signs the code with them
const transaction = await gateway.process({
  payer,
  instrument: { card },
  payment,
  dispersions: [
    principal,
    { ...withCredit, metadata: { interestQueryCode: interests.dispersionFor(12)?.interestQueryCode } },
  ],
});
transaction.dispersionFor(12)?.isApproved();
```

Split the charge with `dispersions` or with the legacy `payment.dispersion`, not both. Each one comes back on
`transaction.dispersion` or `transaction.dispersionFor(agreement)`.

### Tokenize a card

Store the card on the Gateway and charge it later with the token, without charging it now. The
`subscription.reference` identifies the card on your side.

```ts
const response = await gateway.tokenize({
  payer: { name: 'John', surname: 'Doe', email: 'john@doe.com' },
  instrument: { card },
  subscription: { reference: 'CUSTOMER_1_CARD', description: 'Main card' },
  ipAddress: '127.0.0.1',
  userAgent: 'Mozilla/5.0 ...',
});

if (response.isTokenized()) {
  response.token?.token; // Store it, also franchise, lastDigits and validUntil
} else {
  response.status.message; // REJECTED when the card could not be validated
}

await gateway.process({ /* payer, payment... */ instrument: { token: { token: response.token?.token } } });

// The token can no longer be used, the subtoken works too. FAILED when the token does not exist
(await gateway.invalidateToken({ instrument: { token: { token } } })).isSuccessful();
```

### Operate a transaction

```ts
await gateway.query(internalReference);
// When the internalReference was lost
(await gateway.search(reference, { currency: 'CLP', total: 15000 })).transactions;

// The authorization of the original transaction is optional, send it when the service requires it to match
await gateway.reverse(internalReference, { authorization });
// Without an amount, the whole transaction
await gateway.refund(internalReference, { amount: { currency: 'CLP', total: 5000 }, authorization });
// Capture a checkin
await gateway.checkout(internalReference, { amount: { currency: 'CLP', total: 12000 }, authorization });
await gateway.reauthorize(internalReference, { amount: { currency: 'CLP', total: 20000 }, authorization });
await gateway.confirm(internalReference);
await gateway.cancel(internalReference);
```

Every action can also be sent with
`gateway.transaction({ internalReference, action: GatewayAction.REFUND, amount, authorization })`.

## Advanced options

- `fetch`: the `fetch` implementation, the global one by default. Pass your own to use a proxy or custom TLS options
  (with an [undici](https://undici.nodejs.org) dispatcher) or to mock the service on your tests.
- `headers`: additional headers sent on every request.
- `authAdditional`: additional data sent on the `auth` of every request.

```ts
const placetopay = new PlacetoPay({
  login,
  tranKey,
  baseUrl,
  fetch: async () => Response.json({ status: { status: 'OK' } }),
});
```

## Examples

The [examples](examples) are TypeScript files that Node.js runs directly. Copy `.env.example` to `.env` with your
credentials, build the package and run the one you need:

```sh
npm install
npm run build
cp .env.example .env
node --env-file=.env examples/gateway/process.ts
```

- Checkout, [examples/placetopay](examples/placetopay): [payment.ts](examples/placetopay/payment.ts),
  [payment-from-json.ts](examples/placetopay/payment-from-json.ts), [subscription.ts](examples/placetopay/subscription.ts),
  [recurring.ts](examples/placetopay/recurring.ts), [information.ts](examples/placetopay/information.ts),
  [collect.ts](examples/placetopay/collect.ts) and [notification.ts](examples/placetopay/notification.ts).
- Gateway, [examples/gateway](examples/gateway): [information.ts](examples/gateway/information.ts),
  [process.ts](examples/gateway/process.ts), [process-token.ts](examples/gateway/process-token.ts),
  [query.ts](examples/gateway/query.ts), [search.ts](examples/gateway/search.ts), [refund.ts](examples/gateway/refund.ts),
  [tokenize.ts](examples/gateway/tokenize.ts) and [invalidate-token.ts](examples/gateway/invalidate-token.ts).
- Portal, [examples/portal](examples/portal): a local page to try every Checkout and Gateway operation from the
  browser, with a menu for each one. Run
  `node --env-file=.env examples/portal/server.ts` and open `http://127.0.0.1:8090` (add `--use-system-ca` when the url
  is a local site whose certificate is on the system keychain, as Herd's `*.test`).

## Differences with the PHP SDK

This SDK follows the [PHP SDK](https://github.com/placetopay-org/sdk-placetopay-php) with the conventions of Node.js:

| PHP                                              | Node.js                                                      |
| ------------------------------------------------ | ------------------------------------------------------------ |
| `$response->status()->message()`                 | `response.status.message`                                    |
| `Person::fromArray($data)`, `toArray()`          | `Person.fromJSON(data)`, `toJSON()`                          |
| `new Person(name: 'John')`                       | `new Person({ name: 'John' })`                               |
| `null`                                           | `undefined`                                                  |
| `StatusType::APPROVED` enum                      | `StatusType.APPROVED`, a constant object with its union type |
| `PlacetoPayException`                            | `PlacetoPayError` (`code` `ERR_PLACETOPAY`)                  |
| `PlacetoPayServiceException`                     | `PlacetoPayServiceError` (`code` `ERR_PLACETOPAY_SERVICE`)   |
| `'timeout' => 15` seconds                        | `timeout: 15_000` milliseconds                               |
| PSR-3 logger                                     | any object with `debug()` and `warn()`, such as `console`    |
| `Message\Gateway\TransactionRequest`             | `GatewayTransactionRequest`                                  |
| `$gateway->refund($ir, $amount, $authorization)` | `gateway.refund(ir, { amount, authorization })`              |

## Development

```sh
npm run check         # types, lint, code style and tests, as the CI does
npm test              # tests
npm run test:coverage # tests with coverage
npm run lint:fix      # fixes the lint errors that can be fixed automatically
npm run format        # formats the code with Prettier
npm run build         # compiles to dist/esm and dist/cjs
```

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

## License

The MIT License (MIT), see [LICENSE](LICENSE).
