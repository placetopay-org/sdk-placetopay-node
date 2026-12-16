/**
 * Queries a session, for example when the user comes back to the returnUrl.
 */
import { placetopay } from '../bootstrap.ts';

// Replace it with the requestId of the session created on payment.ts
const requestId = 371;

const response = await placetopay().query(requestId);

if (response.isApproved()) {
  // The payment has been approved, this is the transaction
  console.log(`${requestId} PAYMENT APPROVED`, response.lastApprovedTransaction()?.toJSON());
} else if (response.isSuccessful()) {
  // PENDING, REJECTED...
  console.log(requestId, response.status.status, response.status.message);
} else {
  // There was some error so check the message
  console.log(response.status.message);
}

// The subscription of a subscription.ts session, with the token of the stored card
console.log(response.subscription?.toJSON());
