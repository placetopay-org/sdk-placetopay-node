/**
 * Stores the card to charge it later with the token, without charging it now (requires PCI DSS compliance).
 */
import { USER_AGENT, gateway, reference } from '../bootstrap.ts';

// It identifies the card on your side
const card = reference('CARD');

const response = await gateway().tokenize({
  payer: { name: 'John', surname: 'Doe', email: 'john.doe@example.com' },
  instrument: {
    card: { number: '4110760000000081', expiration: '12/29', cvv: '123' },
  },
  subscription: { reference: card, description: 'Main card' },
  ipAddress: '127.0.0.1',
  userAgent: USER_AGENT,
});

if (response.isTokenized()) {
  // STORE THE token, charge it with process-token.ts
  console.log(`${card} CARD TOKENIZED`);
  console.log('token:', response.token?.token);
  console.log(`${response.token?.franchiseName} ****${response.token?.lastDigits}`);
} else {
  // REJECTED when the card could not be validated
  console.log(card, response.status.message);
}

console.log(response.toJSON());
