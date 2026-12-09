/**
 * Creates a Checkout session and redirects the user to pay on the processUrl.
 */
import { USER_AGENT, hoursFromNow, placetopay, reference } from '../bootstrap.ts';

const address = {
  street: '703 Dicki Island Apt. 609',
  city: 'North Randallstad',
  state: 'Antioquia',
  postalCode: '46292',
  country: 'US',
  phone: '363-547-1441 x383',
};

const person = {
  name: 'Kellie Gerhold',
  surname: 'Yost',
  email: 'flowe@anderson.com',
  documentType: 'CC',
  document: '1848839248',
  mobile: '3006108300',
  address,
};

const response = await placetopay().request({
  locale: 'es_CO',
  payer: person,
  buyer: person,
  payment: {
    reference: reference(),
    description: 'Iusto sit et voluptatem.',
    amount: {
      taxes: [
        { kind: 'ice', amount: 56.4, base: 470 },
        { kind: 'valueAddedTax', amount: 89.3, base: 470 },
      ],
      details: [
        { kind: 'shipping', amount: 47 },
        { kind: 'tip', amount: 47 },
        { kind: 'subtotal', amount: 940 },
      ],
      currency: 'USD',
      total: 1076.3,
    },
    items: [
      { sku: '26443', name: 'Qui voluptatem excepturi.', category: 'physical', qty: '1', price: '940', tax: '89.3' },
    ],
    shipping: person,
    allowPartial: false,
  },
  expiration: hoursFromNow(1),
  ipAddress: '127.0.0.1',
  userAgent: USER_AGENT,
  returnUrl: 'https://example.com/response',
  cancelUrl: 'https://example.com',
  skipResult: false,
  noBuyerFill: false,
  captureAddress: false,
});

if (response.isSuccessful()) {
  // STORE THE requestId on your DB associated with the order, then redirect the user to the processUrl
  console.log(response.requestId, response.processUrl);
} else {
  // There was some error so check the message
  console.log(response.status.message);
}
