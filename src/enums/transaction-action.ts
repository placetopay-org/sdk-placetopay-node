/**
 * Actions over a Checkout transaction (POST api/transaction).
 */
export const TransactionAction = {
  CHECKOUT: 'checkout',
  REAUTHORIZATION: 'reauthorization',
  REVERSE: 'reverse',
  CONFIRM: 'confirm',
  CANCEL: 'cancel',
} as const;

export type TransactionAction = (typeof TransactionAction)[keyof typeof TransactionAction];

export function isTransactionAction(value: unknown): value is TransactionAction {
  return (Object.values(TransactionAction) as unknown[]).includes(value);
}
