/**
 * Session that charges the payment and schedules the next ones automatically (recurring payments),
 * the payer with a Chilean RUT.
 */
import { USER_AGENT, hoursFromNow, placetopay, reference } from '../bootstrap.ts';

const payment = reference();
const nextMonth = new Date();
nextMonth.setMonth(nextMonth.getMonth() + 1);

const response = await placetopay().request({
  payer: {
    documentType: 'CLRUT',
    document: '11.111.111-1',
    name: 'John',
    surname: 'Doe',
    email: 'john.doe@example.com',
    mobile: '+56912345678',
  },
  payment: {
    reference: payment,
    description: 'Monthly plan',
    amount: { currency: 'CLP', total: 9990 },
    recurring: {
      periodicity: 'M', // D, M or Y
      interval: 1,
      nextPayment: nextMonth.toISOString().slice(0, 10),
      maxPeriods: 12, // -1 for no limit
      notificationUrl: 'https://example.com/recurring/notification',
    },
  },
  expiration: hoursFromNow(48),
  returnUrl: `https://example.com/response?reference=${payment}`,
  ipAddress: '127.0.0.1',
  userAgent: USER_AGENT,
});

if (response.isSuccessful()) {
  // Redirect the user to the processUrl, then query the requestId when it comes back
  console.log(response.requestId, response.processUrl);
} else {
  console.log(response.status.message);
}
