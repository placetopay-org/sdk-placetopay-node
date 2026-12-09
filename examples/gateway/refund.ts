/**
 * Refunds part of an approved transaction. Without an amount the whole transaction is refunded,
 * use reverse() instead to cancel it the same day it was made.
 */
import { gateway } from '../bootstrap.ts';

// Replace them with the internalReference and authorization returned by process.ts
const internalReference = 1519104649;
const authorization = '000000';

// The authorization of the original transaction is optional, send it when the service requires it to match
const refund = await gateway().refund(internalReference, {
  amount: { currency: 'CLP', total: 5000 },
  authorization,
});
// await gateway().reverse(internalReference, { authorization });

if (refund.isApproved()) {
  console.log(`${internalReference} REFUNDED with internalReference ${refund.internalReference}`);
} else {
  console.log(internalReference, refund.status.message);
}

console.log(refund.toJSON());
