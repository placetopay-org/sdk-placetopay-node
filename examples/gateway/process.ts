/**
 * Direct payment with the card data, without redirecting the user (requires PCI DSS compliance).
 * To pay with a token send instrument: { token: { token } } instead of the card, see process-token.ts.
 */
import { PlacetoPayServiceError } from '@placetopay/sdk-placetopay-node';
import { USER_AGENT, gateway, reference } from '../bootstrap.ts';

const payment = reference();

try {
  const transaction = await gateway().process({
    payer: {
      documentType: 'CLRUT',
      document: '11.111.111-1',
      name: 'John',
      surname: 'Doe',
      email: 'john.doe@example.com',
    },
    instrument: {
      card: { number: '4110760000000081', expiration: '12/29', cvv: '123' },
      // Credit and installment chosen on information.ts, without it a single installment is charged
      // credit: { code: '1', type: '03', groupCode: 'X', installment: 3 },
    },
    payment: {
      reference: payment,
      description: 'Testing direct payment',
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
} catch (error) {
  if (error instanceof PlacetoPayServiceError) {
    // The service could not be reached or answered something unexpected, the payment may have been made:
    // search it by its reference (see search.ts) before trying again
    console.log(error.message, error.statusCode);
  } else {
    throw error;
  }
}
