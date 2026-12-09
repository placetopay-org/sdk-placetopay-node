/**
 * Session where the user stores a card or account, query it later to obtain the token.
 */
import { USER_AGENT, hoursFromNow, placetopay, reference } from '../bootstrap.ts';

const subscription = reference();

const response = await placetopay().request({
  buyer: { name: 'John', surname: 'Doe', email: 'john.doe@example.com' },
  subscription: { reference: subscription, description: 'Testing subscription' },
  expiration: hoursFromNow(48),
  returnUrl: `https://example.com/response?reference=${subscription}`,
  ipAddress: '127.0.0.1',
  userAgent: USER_AGENT,
});

if (response.isSuccessful()) {
  // Redirect the user to the processUrl, then query the requestId (see information.ts) to obtain the token
  console.log(response.requestId, response.processUrl);
} else {
  console.log(response.status.message);
}
