/**
 * Credits and installments available for a card (a token works too) and the value of each installment.
 * Use it before process.ts to let the user choose how to pay.
 */
import { gateway, reference } from '../bootstrap.ts';

const card = { number: '4110760000000081', expiration: '12/29', cvv: '123' };
const client = gateway();

// Only the card number is needed to obtain the credits
const information = await client.information({ instrument: { card: { number: card.number } } });

for (const credit of information.credits) {
  console.log(`${credit.description}: ${credit.installments.join(', ')}`);
}

// Value of each installment, only when the card displays interests
const credit = information.credits.at(0)?.toCredit(3);

if (credit && information.displayInterest) {
  const interests = await client.interests({
    instrument: { card, credit },
    payment: { reference: reference(), amount: { currency: 'CLP', total: 15000 } },
  });

  console.log(`Installment: ${interests.installment} Total: ${interests.total}`);
}

console.log(information.toJSON());
