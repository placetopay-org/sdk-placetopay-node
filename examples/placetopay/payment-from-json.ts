/**
 * Creates the session from the JSON of another system, the amounts that come as text are converted by fromJSON().
 */
import { RedirectRequest } from '@placetopay/sdk-placetopay-node';
import { hoursFromNow, placetopay } from '../bootstrap.ts';

const json = `{
  "locale": "es_CO",
  "buyer": {
    "name": "Isabella",
    "surname": "Caro",
    "email": "isabella.caro@example.com",
    "address": { "street": "Carrera 6 # 45 - 09", "city": "Bogota", "phone": "3206515736", "country": "CO" },
    "mobile": null
  },
  "payment": {
    "reference": "300038996",
    "description": "Pago en PlacetoPay",
    "amount": {
      "taxes": [{ "kind": "valueAddedTax", "amount": "42635.0000", "base": 224397 }],
      "details": [
        { "kind": "subtotal", "amount": "224397.0000" },
        { "kind": "discount", "amount": 0 },
        { "kind": "shipping", "amount": "0.0000" }
      ],
      "currency": "COP",
      "total": "267032.0000"
    }
  },
  "returnUrl": "https://example.com/response?reference=300038996",
  "ipAddress": "190.249.138.19",
  "userAgent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
}`;

const request = RedirectRequest.fromJSON({ ...JSON.parse(json), expiration: hoursFromNow(48) });
console.log(request.payment?.amount?.total); // 267032, a number

const response = await placetopay().request(request);

if (response.isSuccessful()) {
  console.log(response.requestId, response.processUrl);
} else {
  console.log(response.status.message);
}
