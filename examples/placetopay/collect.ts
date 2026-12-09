/**
 * Charges a token obtained on a subscription session, without redirecting the user.
 */
import { placetopay, reference } from '../bootstrap.ts';

const response = await placetopay().collect({
  payer: {
    name: 'John',
    surname: 'Doe',
    email: 'john.doe@example.com',
    document: '1040035000',
    documentType: 'CC',
    mobile: '3006108300',
  },
  payment: {
    reference: reference(),
    description: 'Testing payment',
    amount: { currency: 'COP', total: 12000 },
  },
  instrument: {
    token: { token: 'YOUR_TOKEN_HERE' },
  },
});

if (!response.isSuccessful()) {
  // There was some error so check the message
  console.log(response.status.message);
} else if (response.isApproved()) {
  // Store the requestId associated with the order, it is needed to query it later
  console.log(`${response.requestId} PAYMENT APPROVED`, response.lastApprovedTransaction()?.toJSON());
} else if (response.isRejected()) {
  console.log(response.status.message);
} else {
  // It is pending, query it later (see information.ts)
  console.log(`${response.requestId} PAYMENT PENDING`);
}
