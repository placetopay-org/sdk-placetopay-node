import { gateway } from '../bootstrap.ts';

// Replace it with the internalReference returned by process.ts
const internalReference = 1519104649;

const transaction = await gateway().query(internalReference);

if (transaction.isApproved()) {
  console.log(`${internalReference} PAYMENT APPROVED`);
} else {
  console.log(internalReference, transaction.status.message);
}

console.log(transaction.toJSON());
