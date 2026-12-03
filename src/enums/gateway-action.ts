/**
 * Actions over a Gateway transaction (POST gateway/transaction).
 */
export const GatewayAction = {
  REVERSE: 'reverse',
  REFUND: 'refund',
  CHECKOUT: 'checkout',
  REAUTHORIZATION: 'reauthorization',
  CONFIRM: 'confirm',
  CANCEL: 'cancel',
} as const;

export type GatewayAction = (typeof GatewayAction)[keyof typeof GatewayAction];

export function isGatewayAction(value: unknown): value is GatewayAction {
  return (Object.values(GatewayAction) as unknown[]).includes(value);
}
