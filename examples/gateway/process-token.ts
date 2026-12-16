/**
 * Direct payment with a token obtained on tokenize.ts, without the card data and without redirecting the user.
 * The token only works with the credentials of the site that tokenized the card.
 */
import { USER_AGENT, gateway, reference } from '../bootstrap.ts';

// Replace it with the token returned by tokenize.ts
const token = 'e07ca9986cf0ecac8a557322ab4c4fe0e2c8d9cbab4f1ab4a0d4c5b5f4c1e6d7';
const payment = reference();
const client = gateway();

// Credits and installments available for the token, the same as with the card number
const information = await client.information({ instrument: { token: { token } } });

const transaction = await client.process({
  payer: {
    documentType: 'CLRUT',
    document: '11.111.111-1',
    name: 'John',
    surname: 'Doe',
    email: 'john.doe@example.com',
  },
  instrument: {
    token: {
      token,
      // cvv: '123', // Only when the service requires it
    },
    credit: information.credits.at(0)?.toCredit(1),
  },
  payment: {
    reference: payment,
    description: 'Testing payment with a token',
    amount: { currency: 'CLP', total: 15000 },
  },
  // Add action: 'checkin' to only hold the funds and capture them later with checkout()
  ipAddress: '127.0.0.1',
  userAgent: USER_AGENT,
});

if (transaction.processUrl) {
  // The payment needs the user to continue on another page (3DS, OTP...), redirect them there
}

if (transaction.isApproved()) {
  // STORE THE internalReference AND THE authorization, they are needed to query, refund or reverse it
  console.log(`${payment} PAYMENT APPROVED`);
  console.log('internalReference:', transaction.internalReference);
  console.log('authorization:', transaction.authorization);
} else {
  console.log(payment, transaction.status.message);
}

console.log(transaction.toJSON());
