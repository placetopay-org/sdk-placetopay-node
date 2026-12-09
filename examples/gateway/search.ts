/**
 * Finds the transactions by your reference and amount, useful when the internalReference was lost
 * (for example a timeout on process.ts).
 */
import { gateway } from '../bootstrap.ts';

// Replace it with the reference sent on process.ts
const reference = 'TEST_1733155200';

// The amount has to be the same sent on process.ts
const response = await gateway().search(reference, { currency: 'CLP', total: 15000 });
const transaction = response.lastApprovedTransaction();

if (transaction) {
  console.log(`${reference} APPROVED with internalReference ${transaction.internalReference}`);
} else {
  console.log(`${reference} has ${response.transactions.length} transactions, none approved`);
}

console.log(response.toJSON());
